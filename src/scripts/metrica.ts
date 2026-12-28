import { bindReplayPreferences, replayAllowed } from './replay.ts';

// Queue calls until the asynchronous Yandex tag is ready.
type Ym = ((id: number, method: string, ...args: unknown[]) => void) & {
  a?: IArguments[];
  l?: number;
};
declare global {
  interface Window { ym?: Ym }
}

const counter = Number(import.meta.env.PUBLIC_YANDEX_METRICA_ID ?? '116103328');
let active = false;

function canonicalPath() {
  const canonical = document.querySelector<HTMLLinkElement>('link[rel=canonical]');
  return canonical ? new URL(canonical.href).pathname : '/';
}

function pageUrl() {
  const page = new URL(canonicalPath(), location.origin);
  const query = new URLSearchParams(location.search);
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid']) {
    const value = query.get(key);
    if (value && /^[\w.-]{1,100}$/.test(value)) page.searchParams.set(key, value);
  }
  return page.href;
}

export function initMetrica() {
  if (active || !import.meta.env.PROD || !Number.isSafeInteger(counter) || counter <= 0) return;
  if (!['turoncore.uz', 'www.turoncore.uz'].includes(location.hostname)) return;

  try {
    if (!window.ym) {
      const queue: Ym = function () { (queue.a ??= []).push(arguments); };
      queue.l = Date.now();
      window.ym = queue;
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://mc.yandex.ru/metrika/tag.js';
      script.onerror = () => { active = false; };
      document.head.append(script);
    }
    // Send one filtered page view. External contact URLs are handled as goals.
    window.ym(counter, 'init', {
      defer: true, clickmap: true, accurateTrackBounce: true, trackLinks: false, webvisor: replayAllowed(),
    });
    const referer = document.referrer ? new URL(document.referrer).origin : '';
    window.ym(counter, 'hit', pageUrl(), { referer, params: { language: document.documentElement.lang } });
    active = true;
    bindReplayPreferences();
    return true;
  } catch {
    // Analytics must never prevent the page or contact form from working.
    active = false;
  }
}

export function goal(name: string, params: Record<string, string>) {
  if (!active) return;
  try {
    const page = canonicalPath()
      .replace(/^\/(uz|ru|en)(?=\/|$)/, '').replace(/^\/|\/$/g, '') || 'home';
    const context = { language: document.documentElement.lang, page, ...params };
    // Keep existing goal dimensions and group event-specific fields in session reports.
    window.ym?.(counter, 'reachGoal', name, { ...context, actions: { [name]: context } });
  } catch {
    active = false;
  }
}
