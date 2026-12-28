import { track } from '@vercel/analytics';

import { goal } from './metrica.ts';

let bound = false;

export function trackEvent(name: string, target: string, params: Record<string, string>) {
  goal(target, params);
  try {
    track(name, { page: location.pathname, ...params });
  } catch {
    // A blocked analytics provider must not turn a successful lead into an error.
  }
}

// Name the outbound and contact links that can turn a visitor into a lead
function classify(href: string): string | null {
  if (href.startsWith('tel:')) return 'Phone click';
  if (href.startsWith('mailto:')) return 'Email click';
  if (href.includes('t.me/')) return 'Telegram click';
  if (href.includes('youtube.com/')) return 'YouTube click';
  if (href.includes('instagram.com/')) return 'Instagram click';
  if (href.includes('apps.apple.com/') || href.includes('play.google.com/')) return 'Store link click';
  if (/\/contact\/?(?:$|[?#])|#contact$/.test(href)) return 'Contact CTA click';
  return null;
}

export function initClickTracking() {
  if (bound) return;
  bound = true;

  document.addEventListener(
    'click',
    (event) => {
      const anchor = (event.target as HTMLElement | null)?.closest?.('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const name = classify(anchor.getAttribute('href') ?? '');
      const placement = anchor.closest('section[id], #mobile-menu, header, footer, #floating-contact, dialog');
      const source = placement?.id || placement?.localName || 'page';
      if (name && !anchor.hasAttribute('data-lang-switch')) {
        const target = name.toLowerCase().replaceAll(' ', '_');
        const params: Record<string, string> = { source };
        if (name === 'Store link click') params.store = anchor.hostname === 'apps.apple.com' ? 'apple' : 'google';
        trackEvent(name, target, params);
        return;
      }
      if (anchor.origin !== location.origin) {
        goal('external_click', { source });
        return;
      }
      const [first, ...rest] = anchor.pathname.split('/').filter(Boolean);
      const localized = ['uz', 'ru', 'en'].includes(first);
      if (anchor.hasAttribute('data-lang-switch')) {
        const to = localized ? first : 'uz';
        if (to !== document.documentElement.lang) goal('language_change', { source, to });
        return;
      }
      const [area, item] = localized ? rest : [first, ...rest];
      const events = { projects: 'project_open', services: 'service_open', blog: 'article_open' };
      if (item && Object.hasOwn(events, area) && /^[a-z0-9-]{1,80}$/.test(item)) {
        goal(events[area as keyof typeof events], { source, item });
      } else {
        const section = document.getElementById(anchor.hash.slice(1));
        const destination = section?.id || (['projects', 'services', 'blog'].includes(area) ? area : 'home');
        goal('navigation_click', { source, destination });
      }
    },
    { capture: true },
  );
}
