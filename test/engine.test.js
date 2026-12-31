const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const play = require('./bot.js');
const R = E.RULES;

// Stellt ein stehendes Tor an die gewünschte Stelle und schießt einmal.
function shoot(g, gates) {
  g.state.gates = gates.map(([slot, x]) => ({ slot, y: E.SLOTS[slot].y, kind: 'gleiten', half: 45, amp: 1, speed: 0, phase: 1, dir: 1, x, w: 45, age: 1, dead: 0 }));
  g.state.gates.forEach((o) => { o.amp = Math.abs(o.x) || 0.001; o.dir = Math.sign(o.x) || 1; });
  assert.ok(g.fire());
  const out = [];
  while (g.state.shot) out.push(...g.step(1 / 120));
  return out;
}

test('Tor zählt 100, Volltreffer 200', () => {
  const g = E.create(1);
  shoot(g, [[0, 30]]); assert.equal(g.state.score, 100);
  shoot(g, [[0, 0]]); assert.equal(g.state.score, 300);
  assert.equal(g.state.perfects, 1);
});
test('alle 5 Tore steigt der Multiplikator, höchstens auf 8', () => {
  const g = E.create(1);
  for (let i = 0; i < 5; i++) shoot(g, [[0, 30]]);
  assert.equal(g.state.multi, 2);
  assert.equal(g.state.score, 4 * 100 + 200);
  assert.equal(E.multiFor(35), 8); assert.equal(E.multiFor(500), 8);
});
test('Fehlschuss beendet die Serie und kostet Energie, Punkte bleiben', () => {
  const g = E.create(1);
  for (let i = 0; i < 6; i++) shoot(g, [[0, 0]]);
  const before = g.state.score, energy = g.state.energy;
  for (const [x, why] of [[150, 'vorbei'], [46, 'rahmen']]) {
    const miss = shoot(g, [[0, x]]).find((e) => e.type === 'miss');
    assert.equal(miss.why, why); assert.equal(g.state.streak, 0); assert.equal(g.state.multi, 1);
  }
  assert.equal(g.state.score, before); assert.ok(g.state.energy < energy - 2 * R.energyMiss);
});
test('zwei Tore in einem Schuss: das zweite zählt doppelt', () => {
  const g = E.create(1);
  shoot(g, [[0, 30], [1, 30]]); assert.equal(g.state.score, 300);
});
test('ein Treffer hält die Serie, auch wenn danach ein Rahmen im Weg ist', () => {
  const g = E.create(1);
  const out = shoot(g, [[0, 0], [1, 46]]);
  assert.ok(!out.some((e) => e.type === 'miss')); assert.equal(g.state.streak, 1);
});
test('ohne Treffer endet jede Runde', () => {
  const g = E.create(1); while (!g.state.over && g.state.time < 60) g.step(1 / 120);
  assert.ok(g.state.over && g.state.time > 15 && g.state.time < 30);
});
test('gleiche Tagesnummer, gleiche Runde', () => {
  const a = play(E.seedFrom('torrausch 2030-01-01'), 0.05, 0.3), b = play(E.seedFrom('torrausch 2030-01-01'), 0.05, 0.3);
  assert.deepEqual([a.score, a.time], [b.score, b.time]);
});
test('wer besser zielt, hält länger durch', () => {
  const mid = (err, wait) => { const t = []; for (let i = 1; i <= 25; i++) t.push(play(i, err, wait).time); return t.sort((x, y) => x - y)[12]; };
  const beginner = mid(0.13, 0.8), good = mid(0.055, 0.3), top = mid(0.03, 0.15);
  assert.ok(beginner > 30 && beginner < good && good < top && top < 300, [beginner, good, top].join(' / '));
});
