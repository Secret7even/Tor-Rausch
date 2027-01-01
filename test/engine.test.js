const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const play = require('./bot.js');
const R = E.RULES;

const target = (kind, x, y) => ({ id: 1, kind, cx: x, cy: y, r: 0.4, ax: 0, ay: 0, w: 1, ph: 0, x, y });
const block = (type, x, z) => ({ id: 2, type, z, cx: x, ax: 0, w: 1, ph: 0, x, y: 1.5, half: 0.36, top: 1.9, r: 0.33 });
// Hängt Ziele ins Tor, schießt einmal und gibt die Ereignisse zurück.
function shoot(g, x, y, { targets = [target('shot', 0, 1)], blocks = [], bend = 0 } = {}) {
  while (g.state.wait > 0 || g.state.pull) g.step(1 / 120);
  Object.assign(g.state, { targets, blocks, dist: 16, high: 100, body: 100 }); for (const k in g.state.fx) g.state.fx[k] = 0;
  assert.ok(g.shoot(x, y, bend, 0.6));
  const out = []; while (g.state.shot) out.push(...g.step(1 / 120));
  return out;
}

test('Treffer zählt, Volltreffer doppelt', () => {
  const g = E.create(1);
  shoot(g, 0.35, 1); assert.equal(g.state.score, 100);
  shoot(g, 0, 1); assert.equal(g.state.score, 300); assert.equal(g.state.bulls, 1);
});
test('alle 3 Treffer steigt der Multiplikator, höchstens auf 8', () => {
  const g = E.create(1);
  for (let i = 0; i < 3; i++) shoot(g, 0.35, 1);
  assert.equal(g.state.multi, 2); assert.equal(g.state.score, 100 + 100 + 200);
  assert.equal(E.multiFor(21), 8); assert.equal(E.multiFor(500), 8);
});
test('jeder Fehlschuss beendet die Serie: Netz, Pfosten, vorbei', () => {
  for (const [x, y, why] of [[1.5, 1, 'netz'], [2.1, 1, 'pfosten'], [0, 2.32, 'pfosten'], [3, 1, 'vorbei'], [0, 3, 'vorbei']]) {
    const g = E.create(1); shoot(g, 0, 1); const before = g.state.score;
    const miss = shoot(g, x, y).find((e) => e.type === 'miss');
    assert.equal(miss.why, why); assert.equal(miss.lost, 1); assert.equal(g.state.streak, 0); assert.equal(g.state.multi, 1); assert.equal(g.state.score, before);
  }
});
test('Hindernis hält den geraden Ball, der angeschnittene kommt vorbei und gibt Bonus', () => {
  const blocks = [block('guard', 0, 4.6)], g = E.create(1);
  assert.equal(shoot(g, 0, 1, { blocks }).find((e) => e.type === 'miss').why, 'guard');
  const hit = shoot(g, 0, 1, { blocks, bend: 1 }).find((e) => e.type === 'hit');
  assert.ok(hit.curl); assert.equal(hit.points, 200 + R.curlBonus);
});
test('jedes Rauschmittel wirkt und kostet Körper, Wasser gibt ihn zurück', () => {
  for (const kind of E.SUBSTANCES) { const g = E.create(1); shoot(g, 0, 1, { targets: [target(kind, 0, 1)] }); assert.ok(g.state.fx[kind] > 0); assert.ok(g.state.body < 100); }
  const g = E.create(1); g.state.targets = [target('water', 0, 1)]; g.state.blocks = []; g.state.body = 40; g.shoot(0, 1, 0, 0.6); while (g.state.shot) g.step(1 / 120);
  assert.ok(g.state.body > 60);
});
test('Mischen belastet stärker als eine Substanz', () => {
  const cost = (mix) => { const g = E.create(1); g.state.targets = [target('shot', 0, 1)]; g.state.blocks = []; if (mix) g.state.fx.pill = g.state.fx.coke = 0.6; g.shoot(0, 1, 0, 0.6); let b = 100; while (g.state.shot) { b = g.state.body; g.step(1 / 120); } return b - g.state.body; };
  assert.ok(cost(true) > cost(false) * 1.2);
});
test('Line ziehen: Bonus nur, wenn sie ganz durchgezogen ist; die Uhr steht so lange', () => {
  const g = E.create(1); shoot(g, 0, 1, { targets: [target('coke', 0, 1)] }); const s = g.state, high = s.high, score = s.score;
  assert.ok(s.pull); g.step(0.5); assert.equal(s.high, high); g.pull(0.6); assert.equal(s.score, score);
  g.pull(1); assert.equal(s.score, score + R.pullBonus); assert.equal(s.pull, null);
});
test('beide Enden: nüchtern ohne Treffer, Absturz ohne Körper', () => {
  const a = E.create(1); while (!a.state.over && a.state.time < 60) a.step(1 / 120); assert.equal(a.state.end, 'nuechtern'); assert.ok(a.state.time > 12);
  const b = E.create(1); b.state.body = -1; b.step(1 / 120); assert.equal(b.state.end, 'absturz');
});
test('jede Aufstellung ist lösbar', () => {
  for (let seed = 1; seed < 30; seed++) for (let n = 0; n < 80; n++) {
    const { targets, blocks } = E.setup(seed, n); assert.ok(targets.length); for (const o of targets.concat(blocks)) E.place(o, 3);
    const free = targets.some((t) => [0, 0.8, -0.8, 1.5, -1.5].some((bend) => !blocks.some((b) => E.blocked({ ax: t.x, ay: t.y, bend, arc: 0.2 }, b.z / E.GOAL.dist, b))));
    assert.ok(free, `Startwert ${seed}, Aufstellung ${n}`);
  }
});
test('gleicher Tag, gleiche Nacht', () => { const s = E.seedFrom('torrausch 2030-01-01'); assert.deepEqual(E.setup(s, 17), E.setup(s, 17)); assert.equal(play(s, 0.1, 0.6, 1).score, play(s, 0.1, 0.6, 1).score); });
test('wer besser zielt, hält länger durch', () => {
  const mid = (...a) => { const t = []; for (let i = 1; i <= 25; i++) t.push(play(i, ...a).time); return t.sort((x, y) => x - y)[12]; };
  const beginner = mid(0.3, 1.1, 0), good = mid(0.13, 0.6, 1), top = mid(0.07, 0.45, 1);
  assert.ok(beginner > 30 && beginner < good && good < top && top < 300, [beginner, good, top].join(' / '));
});

test('Entfernung wechselt nach jedem Treffer und alle vier kommen vor', () => {
  for (const seed of [1, 7, 99, 123456]) {
    const d = Array.from({ length: 60 }, (_, n) => E.setup(seed, n).dist);
    assert.deepEqual(d.slice(0, 2), [16, 16]);
    for (let i = 2; i < 60; i++) assert.notEqual(d[i], d[i - 1], 'Start ' + seed + ', Schuss ' + i);
    assert.equal(new Set(d).size, 4);
  }
});
test('Weitschüsse geben Bonus und fliegen länger', () => {
  const run = (dist) => { const g = E.create(1); Object.assign(g.state, { dist, targets: [target('shot', 0, 1)], blocks: [], high: 100 }); g.shoot(0.35, 1, 0, 0.5); let t = 0; while (g.state.shot) { g.step(1 / 120); t++; } return [g.state.score, t]; };
  const near = run(11), far = run(25); assert.equal(near[0], 100); assert.equal(far[0], 200); assert.ok(far[1] > near[1]);
});
