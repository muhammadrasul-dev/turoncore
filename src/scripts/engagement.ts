import { goal } from './metrica.ts';

// Count a view only after a continuous second in the central viewport.
// Intersection ratios alone miss sections taller than a phone screen.
function observeViews() {
  if (!('IntersectionObserver' in window)) return;
  const pending = new Map<Element, number>();
  const unseen = new Set(document.querySelectorAll('main section[id], main form[id], #portfolio .case'));
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      window.clearTimeout(pending.get(target));
      pending.delete(target);
      if (!isIntersecting || document.hidden || !unseen.has(target)) continue;
      pending.set(target, window.setTimeout(() => {
        pending.delete(target);
        if (document.hidden || !unseen.delete(target)) return;
        observer.unobserve(target);
        if (target instanceof HTMLAnchorElement) {
          goal('project_view', { project: target.pathname.split('/').filter(Boolean).pop()! });
        } else if (target instanceof HTMLFormElement) {
          goal('form_view', { source: target.id === 'audit-form' ? 'audit' : 'contact' });
        } else {
          goal('section_view', { section: target.id });
        }
      }, 1000));
    }
  }, { rootMargin: '-64px 0px -48px' });

  function refresh() {
    observer.disconnect();
    pending.forEach(timer => window.clearTimeout(timer));
    pending.clear();
    if (!document.hidden) unseen.forEach(el => observer.observe(el));
  }
  document.addEventListener('visibilitychange', refresh);
  refresh();
}

function observeReading() {
  const depths = [25, 50, 75, 90, 100];
  let frame = 0;
  window.addEventListener('scroll', () => {
    if (frame || !depths.length || document.hidden) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const range = document.documentElement.scrollHeight - innerHeight;
      if (range <= 0 || document.hidden) return;
      while (depths.length && (scrollY + 1) * 100 >= depths[0] * range) {
        // A jump to a section may cross several thresholds in one second.
        const percent = String(depths.shift());
        goal('scroll_depth_' + percent, { percent });
      }
    });
  }, { passive: true });

  const milestones = [15, 30, 60, 120];
  let elapsed = 0;
  let start = 0;
  let timer = 0;
  function schedule() {
    window.clearTimeout(timer);
    if (!milestones.length || document.hidden) return;
    start = performance.now();
    timer = window.setTimeout(() => {
      elapsed += performance.now() - start;
      if (document.hidden) return;
      const seconds = String(milestones.shift());
      goal('visible_time_' + seconds, { seconds });
      schedule();
    }, Math.max(0, milestones[0] * 1000 - elapsed));
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) elapsed += performance.now() - start;
    schedule();
  });
  schedule();
}

export function initEngagement() {
  observeViews();
  observeReading();
  document.querySelectorAll('main details').forEach((item, index) => {
    item.addEventListener('toggle', () => {
      goal(item.hasAttribute('open') ? 'faq_open' : 'faq_close', { question: String(index + 1) });
    });
  });
  document.querySelectorAll('#mobile-menu-toggle, #contact-toggle-btn, [data-lang-trigger]').forEach(button => {
    const menu = button.id || 'language';
    let expanded = button.getAttribute('aria-expanded');
    new MutationObserver(() => {
      const state = button.getAttribute('aria-expanded');
      if (state === expanded) return;
      expanded = state;
      goal(state === 'true' ? 'menu_open' : 'menu_close', { menu });
    }).observe(button, { attributes: true, attributeFilter: ['aria-expanded'] });
  });
  document.querySelectorAll('#portfolio .gallery, .shots').forEach((row, index) => {
    let previous = row.scrollLeft;
    let timer = 0;
    row.addEventListener('scroll', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const delta = row.scrollLeft - previous;
        if (Math.abs(delta) < 20) return;
        previous = row.scrollLeft;
        goal('gallery_scroll', {
          gallery: row.matches('.gallery') ? 'portfolio' : 'screenshots_' + (index + 1),
          direction: delta > 0 ? 'next' : 'previous',
        });
      }, 250);
    }, { passive: true });
  });
}
