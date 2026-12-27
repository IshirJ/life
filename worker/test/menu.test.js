import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeEnv, mockFetch, req } from './helpers.js';
import worker from '../src/index.js';
import { rankMenu } from '../src/extras.js';
import { cacheClear } from '../src/util.js';

const d = (name, kcal, protein, o = {}) => ({ name, kcal, protein, fat: 0, carbs: 0, avoid: false, match: false, ...o });

test('rankMenu: fits first, lean protein first, avoided dishes dropped', () => {
  const r = rankMenu([d('Biryani', 1100, 40), d('Tikka', 420, 48, { match: true }), d('Salad', 200, 5, { avoid: true }), d('Soup', 140, 12), d('Nothing', 0, 0)], { kcal: 800, protein: 60 });
  assert.deepEqual(r.map((x) => x.name), ['Tikka', 'Soup', 'Biryani']);
  assert.equal(r[2].fits, false);
});
test('rankMenu: no goal set still ranks', () => {
  assert.equal(rankMenu([d('A', 900, 20), d('B', 500, 45)], {})[0].name, 'B');
});

async function paired() {
  cacheClear(); const env = makeEnv();
  const { key } = await (await worker.fetch(req('/pair', { method: 'POST' }), env)).json();
  return { env, key };
}
test('POST /ai/menu needs the key and some input', async () => {
  const { env, key } = await paired();
  assert.equal((await worker.fetch(req('/ai/menu', { method: 'POST', body: { text: 'x' } }), env)).status, 401);
  assert.equal((await worker.fetch(req('/ai/menu', { method: 'POST', key, body: {} }), env)).status, 400);
  assert.equal((await worker.fetch(req('/ai/menu', { method: 'POST', key, body: { image: 'data:text/html;base64,AA' } }), env)).status, 400);
});
test('POST /ai/menu: text falls back to Workers AI and hostile output is cleaned', async () => {
  const { env, key } = await paired();
  env.AI = { run: async () => ({ response: JSON.stringify({ items: [{ name: 'Tikka', kcal: '430', protein: 1e9, fat: null, carbs: -4, avoid: false, match: true, why: 'x'.repeat(900) }, null, { kcal: 5 }], note: '' }) }) };
  const r = await worker.fetch(req('/ai/menu', { method: 'POST', key, body: { text: 'chicken tikka', kcal: 900, protein: 80 } }), env);
  assert.equal(r.status, 200); const j = await r.json();
  assert.equal(j.via, 'workers-ai'); assert.equal(j.items.length, 1);
  assert.equal(j.items[0].protein, 500); assert.equal(j.items[0].carbs, 0); assert.ok(j.items[0].why.length <= 101);
});
