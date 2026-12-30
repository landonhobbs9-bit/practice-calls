// Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const calls = require('../buyers.js');
const { buildPrompt, LEVELS, MAX_CHARS } = require('../prompt.js');

const sells = 'x'.repeat(200);

test('every buyer is complete and no two share a title', () => {
  const titles = new Set();
  for (const call of calls) {
    for (const k of ['kind', 'heading', 'rep', 'scene']) assert.ok(call[k], `${call.kind}: ${k}`);
    assert.ok(call.goals.length > 0 && call.goals.every(g => g.name && g.win), call.kind);
    for (const p of call.people) {
      assert.ok(p.title && p.teaser && p.persona, p.title);
      assert.strictEqual(p.secrets.length, 3, p.title);
      assert.ok(!titles.has(p.title), p.title);
      titles.add(p.title);
    }
  }
  assert.strictEqual(titles.size, 63);
});

test('every buyer at every level fits in one paste with nothing missing', () => {
  for (const call of calls) for (const person of call.people) for (const level of Object.keys(LEVELS)) {
    const text = buildPrompt({ call, person, level, sells });
    assert.ok(text.length <= MAX_CHARS, `${person.title}, ${level}: ${text.length}`);
    for (const piece of [person.persona, call.scene, LEVELS[level], ...person.secrets, ...call.goals.map(g => g.win)]) assert.ok(text.includes(piece), piece);
    assert.ok(!/undefined|\[object|\.\.( |$)/m.test(text), person.title);
  }
});

test('a buyer the user describes works for every kind of call', () => {
  for (const call of calls) {
    const text = buildPrompt({ call, own: 'y'.repeat(900), sells, level: 'hard' });
    assert.ok(text.length <= MAX_CHARS, `${call.kind}: ${text.length}`);
    for (const g of call.goals) assert.ok(text.includes(g.win));
  }
});

test('no buyer and no description is refused', () => {
  assert.throws(() => buildPrompt({ call: calls[0], own: '   ', level: 'normal' }), /Pick a buyer/);
});

test('the app never calls a server and holds no key', () => {
  for (const f of ['index.html', 'app.js', 'prompt.js', 'buyers.js', 'face.js']) {
    const text = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|api[_-]?key/i.test(text), f);
    assert.ok(!/<script[^>]+src="https?:|<link[^>]+href="https?:/i.test(text), f);
  }
});
