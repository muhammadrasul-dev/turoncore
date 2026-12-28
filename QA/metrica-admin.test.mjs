import test from 'node:test';
import assert from 'node:assert/strict';
import { goals, plan, configure } from '../scripts/metrica.mjs';

test('22 event goals and three ordered funnels, independent of names', () => {
  assert.equal(goals.filter(g => g.type === 'action').length, 22);
  assert.equal(goals.filter(g => g.type === 'step').length, 3);
  assert.equal(plan(goals.map(g => ({ ...g, name: 'existing' }))).length, 0);
  assert.throws(() => plan([{ ...goals[0], conditions: [] }]));
  assert.throws(() => plan([{ ...goals.at(-1), steps: goals.at(-1).steps.toReversed() }]));
});

test('reject different site before any write', async () => {
  await assert.rejects(configure(async () => ({ counter: { id: 116103328, site: 'example.org' } }), true), /domen/);
});

test('plan is read only, apply preserves settings, rerun is idempotent', async () => {
  const counter = { id: 116103328, site: 'turoncore.uz', code_options: { clickmap: true }, webvisor: { wv_forms: true } };
  const existing = [{ ...goals[0], name: 'Old goal' }];
  let writes = 0;
  async function mock(path, method, body) {
    if (!method) return path === '/goals' ? { goals: existing } : { counter };
    writes++;
    if (method === 'POST') existing.push(body.goal);
    else Object.assign(counter, body.counter);
  }
  assert.equal((await configure(mock)).create.length, 24);
  assert.equal(writes, 0);
  assert.equal((await configure(mock, true)).created, 24);
  assert.equal(counter.code_options.clickmap, true);
  assert.equal(counter.webvisor.wv_forms, false);
  assert.equal(counter.code_options.visor, true);
  assert.equal((await configure(mock, true)).created, 0);
  assert.equal(writes, 25);
});
