// npm run build first. Requires Playwright with Chromium. No live analytics or lead requests.
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '../.vercel/output/static');

async function check(browser, host, lang, width) {
  const p = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.setDefaultTimeout(6000);
  let loads = 0, status = 200, received = false;
  await p.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (url.hostname === 'mc.yandex.ru') {
      loads++;
      return route.fulfill({ contentType: 'application/javascript',
        body: 'window.calls=Array.from(window.ym.a,a=>Array.from(a));window.ym=(...a)=>window.calls.push(a)' });
    }
    if (url.hostname !== host) return route.abort();
    if (req.method() === 'POST' && url.pathname === '/api/contact') {
      return route.fulfill({ status, json: { ok: status === 200, received } });
    }
    let file = path.join(root, url.pathname);
    if (fs.statSync(file, { throwIfNoEntry: false })?.isDirectory()) file += '/index.html';
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
  });
  const home = 'https://' + host + (lang === 'uz' ? '/' : '/' + lang);
  await p.goto(home + '?utm_source=telegram&phone=secret&email=private#abc');
  if (host !== 'turoncore.uz') {
    assert.equal(loads, 0);
    await p.close();
    return;
  }
  const waitFor = event => p.waitForFunction(name => window.calls?.some(c => c[2] === name), event);
  await waitFor('section_view');
  assert.equal(await p.evaluate(() => window.calls[0][2].webvisor), false);
  assert.equal(await p.locator('form:not(.ym-hide-content), form :is(input, textarea, select):not(.ym-disable-keys)').count(), 0);
  assert(await p.locator('#replay-preferences').isVisible());
  assert.equal(loads, 1);
  await p.locator('.dock button').first().click();
  await p.keyboard.press('ArrowRight');
  await p.evaluate(() => {
    document.addEventListener('click', e => { if (e.target.closest('a')) e.preventDefault(); });
    for (const selector of ['.showroom .phone','#what-we-do a','[data-lang-switch]:not([aria-current])',
      '#hero a[href="#contact"]','#contact a[href*="t.me"]']) document.querySelector(selector).click();
  });
  await p.locator('#portfolio button').last().click();
  await waitFor('gallery_scroll');
  await waitFor('project_view');
  const faq = p.locator('#faq summary').first();
  await faq.click();
  await waitFor('faq_open');
  await faq.click();
  await waitFor('faq_close');
  await p.click('#contact-form button');
  await waitFor('form_invalid');
  await waitFor('form_view');
  async function send() {
    await p.fill('#name', 'PRIVATE_NAME');
    await p.fill('#phone', '901234567');
    await p.selectOption('#interest', { index: 1 });
    await p.fill('#message', 'PRIVATE_MESSAGE');
    await p.click('#contact-form button');
    await p.waitForFunction(() => !document.querySelector('#contact-form button').disabled);
  }
  await send();
  status = 502;
  await send();
  status = 200;
  received = true;
  await send();
  await waitFor('lead_received');
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.waitForFunction(() => window.calls.some(c => c[3]?.percent === '100'));
  const calls = await p.evaluate(() => window.calls);
  const events = name => calls.filter(c => c[2] === name).map(c => c[3]);
  assert(calls.every(c => c[0] === 116103328));
  assert.equal(calls.filter(c => c[1] === 'hit').length, 1);
  assert.equal(calls[1][2], home + '?utm_source=telegram');
  for (const name of ['telegram_click','project_open','service_open','language_change','contact_cta_click',
    'faq_open','faq_close','form_invalid','form_error','lead_received']) assert.equal(events(name).length, 1, name);
  assert.equal(events('form_submit').length, 3);
  assert.equal(events('form_start').length, 2);
  assert.equal(events('lead_received')[0].interest, 'mobile');
  assert.equal(events('lead_received')[0].language, lang);
  assert.deepEqual(calls.filter(c => c[1] === 'reachGoal' && c[2].startsWith('scroll_depth_')).map(c => c[3].percent), ['25','50','75','90','100']);
  assert.deepEqual(events('showcase_select').map(e => e.method), ['button','keyboard']);
  assert(!/PRIVATE_|901234567|secret|t\.me/.test(JSON.stringify(calls)));
  await p.evaluate(() => window.ym = () => { throw Error('blocked'); });
  await send();
  assert.equal(await p.inputValue('#name'), '');
  if (lang === 'en' && width === 1440) {
    await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await p.goto(home + '/projects/fasgo');
    await p.waitForFunction(() => window.calls.some(c => c[2] === 'visible_time_15'), null, { timeout: 22000 });
    await p.mouse.move(420, 100);
    await p.mouse.move(420, -2);
    await waitFor('modal_view');
    await p.keyboard.press('Escape');
    await waitFor('modal_close');
    assert(await p.evaluate(() => window.calls.some(c => c[3]?.reason === 'escape')));
  }
  if (width === 390) {
    await p.click('[data-replay-allow]');
    assert(await p.locator('[data-replay-allow]').isHidden());
    await p.reload();
    await p.waitForFunction(() => window.calls?.[0][2].webvisor === true);
    await Promise.all([p.waitForEvent('load'), p.click('[data-replay-deny]')]);
    await p.waitForFunction(() => window.calls?.[0][2].webvisor === false);
  }
  assert.deepEqual(errors, []);
  console.log(lang, width, 'OK');
  await p.close();
}

(async () => {
  const browser = await chromium.launch();
  try {
    await check(browser, 'preview.vercel.app', 'en', 1280);
    await Promise.all(['uz','ru','en'].flatMap(lang =>
      [390, 1440].map(width => check(browser, 'turoncore.uz', lang, width))));
  } finally {
    await browser.close();
  }
})();
