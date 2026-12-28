// node --env-file=.env scripts/metrica.mjs [--apply]
// No access token in client code, CLI arguments, URLs, or logs.
import { pathToFileURL } from 'node:url';

const counterId = 116103328;
const base = 'https://api-metrika.yandex.net/management/v1/counter/' + counterId;
const events = {
  lead_received: '01 · Telegramga yetgan forma',
  telegram_click: '02 · Telegramga o‘tish',
  phone_click: '02 · Telefon',
  email_click: '02 · Email',
  contact_cta_click: '02 · Aloqa tugmasi',
  form_view: '03 · Forma ko‘rindi',
  form_start: '03 · Forma boshlandi',
  interest_select: '03 · Xizmat tanlandi',
  form_submit: '03 · Forma yuborildi',
  form_invalid: '04 · Maydon xatosi',
  form_error: '04 · Yuborish xatosi',
  modal_view: '05 · Aloqa oynasi ochildi',
  modal_close: '05 · Aloqa oynasi yopildi',
  showcase_select: '06 · Ilova tanlandi',
  project_view: '06 · Loyiha kartasi ko‘rindi',
  project_open: '06 · Loyiha havolasi',
  service_open: '06 · Xizmat havolasi',
  store_link_click: '06 · Ilova do‘koni',
  faq_open: '06 · Savol ochildi',
  scroll_depth_50: '07 · 50% surildi',
  scroll_depth_90: '07 · 90% surildi',
  visible_time_30: '07 · 30 soniya ko‘rindi',
};
const funnels = [
  ['Forma → Telegramga yetkazish', 'form_view', 'form_start', 'form_submit', 'lead_received'],
  ['Loyiha → Telegramga o‘tish', 'project_open', 'telegram_click'],
  ['Xizmat → Murojaat', 'service_open', 'form_start', 'lead_received'],
];

export const goals = [
  ...Object.entries(events).map(([url, name]) => ({
    name, type: 'action', conditions: [{ type: 'exact', url }],
  })),
  ...funnels.map(([name, ...keys]) => ({
    name: '08 · ' + name, type: 'step',
    steps: keys.map(url => ({
      name: events[url].slice(5), type: 'url', conditions: [{ type: 'action', url }],
    })),
  })),
];

function signature(g) {
  if (g.type === 'step') return JSON.stringify(g.steps?.map(signature));
  const [c] = g.conditions || [];
  if (g.conditions?.length !== 1) return null;
  if ((g.type === 'action' && c.type === 'exact') || (g.type === 'url' && c.type === 'action')) {
    return c.url;
  }
  return null;
}

export function plan(existing) {
  const missing = goals.filter(goal => !existing.some(g => signature(g) === signature(goal)));
  for (const goal of missing) {
    if (existing.some(g => g.name === goal.name)) throw Error('Nom band, shartlari boshqa: ' + goal.name);
  }
  return missing;
}

export async function configure(request, apply = false) {
  const read = async () => {
    const { counter } = await request('?field=webvisor,code_options');
    if (counter?.id !== counterId || !['turoncore.uz', 'www.turoncore.uz'].includes(counter.site)) {
      throw Error('Hisoblagich ID yoki domen mos emas');
    }
    if (!counter.webvisor || !counter.code_options) throw Error('Webvisor sozlamalari olinmadi');
    const { goals: existing } = await request('/goals');
    if (!Array.isArray(existing)) throw Error('Maqsadlar olinmadi');
    return { missing: plan(existing), counter };
  };
  const ready = c => c.code_options.visor === true && c.webvisor.wv_forms === false && c.webvisor.wv_version === 2;
  const { missing, counter } = await read();
  if (!apply) return { create: missing.map(g => g.name), updateWebvisor: !ready(counter) };
  for (const goal of missing) await request('/goals', 'POST', { goal });
  if (!ready(counter)) {
    await request('', 'PUT', { counter: {
      code_options: { ...counter.code_options, visor: true },
      webvisor: { ...counter.webvisor, wv_forms: false, wv_version: 2 },
    } });
  }
  const result = await read();
  if (result.missing.length || !ready(result.counter)) throw Error('Yakuniy tekshiruvdan o‘tmadi');
  return { verified: goals.length, created: missing.length, webvisor: true, recordFields: false };
}

async function request(path, method = 'GET', body) {
  const token = process.env.YANDEX_METRICA_TOKEN;
  if (!token) throw Error('YANDEX_METRICA_TOKEN topilmadi');
  const response = await fetch(base + path, {
    method, redirect: 'error', signal: AbortSignal.timeout(20000),
    headers: { Authorization: 'OAuth ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw Error(method + ' ' + path + ' HTTP ' + response.status);
  return response.json();
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(await configure(request, process.argv.includes('--apply')));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
