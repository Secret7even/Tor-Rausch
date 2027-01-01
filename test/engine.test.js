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
  for (const [x, y, why] of [[1.5, 1, 'netz'], [2.65, 1, 'pfosten'], [0, 2.42, 'pfosten'], [3.4, 1, 'vorbei'], [0, 3, 'vorbei']]) {
    const g = E.create(1); shoot(g, 0, 1); const before = g.state.score;
    const miss = shoot(g, x, y).find((e) => e.type === 'miss');
    assert.equal(miss.why, why); assert.equal(miss.lost, 1); assert.equal(g.state.streak, 0); assert.equal(g.state.multi, 1); assert.equal(g.state.score, before);
  }
});
test('Hindernis hält den geraden Ball, der angeschnittene kommt vorbei und gibt Bonus', () => {
  const blocks = [block('guard', 0, 4.6)], g = E.create(1);
  assert.equal(shoot(g, 0, 1, { blocks }).find((e) => e.type === 'miss').why, 'guard');
  const hit = shoot(g, 0, 1, { blocks, bend: 1 }).find((e) => e.type === 'hit');
  assert.ok(hit.curl); assert.equal(hit.points, 200 + E.STYLES.effet.bonus);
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

test('Entfernung wechselt nach jedem Treffer und alle sechs kommen vor', () => {
  for (const seed of [1, 7, 99, 123456]) {
    const d = Array.from({ length: 60 }, (_, n) => E.setup(seed, n).dist);
    assert.deepEqual(d.slice(0, 2), [16, 16]);
    for (let i = 2; i < 60; i++) assert.notEqual(d[i], d[i - 1], 'Start ' + seed + ', Schuss ' + i);
    assert.equal(new Set(d).size, 6);
  }
});
test('Fernschuss: einmal je Stunde, freie Bahn, füllt den Rausch', () => {
  for (const mod of ['', 'voll', 'weit']) for (let n = 0; n < 60; n++) { const a = E.setup(5, n, mod); assert.equal(a.dist > 25, n % 6 === 3); if (a.dist > 25) { assert.equal(a.blocks.length, 0); const t = a.targets; for (const o of t) assert.ok(Math.abs(o.cx) + o.r <= E.GOAL.half && o.cy + o.r <= E.GOAL.height); if (t.length > 1) assert.ok(Math.abs(t[0].cx - t[1].cx) > t[0].r + t[1].r); } }
  const g = E.create(1); Object.assign(g.state, { dist: 50, targets: [target('shot', 0, 1)], blocks: [], high: 40 }); g.shoot(0, 1, 0, 0.5); const out = []; while (g.state.shot) out.push(...g.step(1 / 120)); assert.ok(out[0].far); assert.equal(g.state.score, 800); assert.ok(g.state.high > 60);
});
test('Weitschüsse geben Bonus und fliegen länger', () => {
  const run = (dist) => { const g = E.create(1); Object.assign(g.state, { dist, targets: [target('shot', 0, 1)], blocks: [], high: 100 }); g.shoot(0.35, 1, 0, 0.5); let t = 0; while (g.state.shot) { g.step(1 / 120); t++; } return [g.state.score, t]; };
  const near = run(11), far = run(25); assert.equal(near[0], 100); assert.equal(far[0], 200); assert.ok(far[1] > near[1]);
});

const styleHit = (style, blocks, bend = 0, x = 0) => { const g = E.create(1); const out = shootAs(g, style, blocks, bend, x); return out.find((e) => e.type === 'hit' || e.type === 'miss'); };
function shootAs(g, style, blocks, bend, x) { Object.assign(g.state, { targets: [target('shot', x, 1)], blocks, dist: 16, high: 100, body: 100 }); g.shoot(x + 0.3, 1, bend, 0.5, style); const out = []; while (g.state.shot) out.push(...g.step(1 / 120)); return out; }
test('Schussarten: Heber über den Türsteher, Aufsetzer unter der Kugel und durch die Beine, Vollspann am schnellsten', () => {
  const man = [block('guard', 0.17, 4.6)], ball = [{ ...block('mirrorball', 0.2, 5.8), y: 1.2 }];
  assert.equal(styleHit('schuss', man).type, 'miss'); assert.equal(styleHit('vollspann', man).type, 'miss');
  const lob = styleHit('heber', man); assert.equal(lob.type, 'hit'); assert.equal(lob.points, 200);
  const legs = styleHit('aufsetzer', man); assert.ok(legs.tunnel); assert.equal(legs.points, 100 + 75 + R.tunnelBonus);
  assert.equal(styleHit('aufsetzer', ball).type, 'hit'); assert.equal(styleHit('flatter', []).points, 200);
  const secs = (st) => { const g = E.create(1); g.shoot(0, 1, 0, 0.5, st); return g.state.shot.secs; };
  assert.ok(secs('vollspann') < secs('schuss') && secs('schuss') < secs('heber'));
});
test('jede Schussart endet genau am Zielpunkt', () => { for (const style of Object.keys(E.STYLES)) { const p = E.pathAt({ ax: 1, ay: 1.4, bend: 1, arc: 0.5, style }, 1); assert.ok(Math.abs(p.x - 1) < 1e-9 && Math.abs(p.y - 1.4) < 1e-9, style); } });
test('Abwechslung gibt Bonus, Wiederholung nicht', () => {
  const g = E.create(1), pts = []; for (const st of ['schuss', 'schuss', 'vollspann']) { while (g.state.wait > 0) g.step(1 / 120); pts.push(shootAs(g, st, [], 0, 0).find((e) => e.type === 'hit')); }
  assert.deepEqual(pts.map((e) => e.swap), [false, false, true]); assert.equal(pts[2].points, (100 + 50 + R.swapBonus) * 2);
});
test('Die Nacht wird messbar schwerer und der Chef steht am Ende jeder Stunde ab 1 Uhr', () => {
  const avg = (h, f) => { let a = 0; for (let seed = 1; seed < 80; seed++) for (let n = (h - 1) * 6; n < h * 6; n++) a += f(E.setup(seed, n)); return a / 79 / 6; };
  const small = (q) => q.targets[0].r, moving = (q) => q.targets.filter((o) => o.ax).length / q.targets.length, walls = (q) => q.blocks.length;
  for (const [a, b] of [[1, 3], [3, 6], [6, 9]]) { assert.ok(avg(a, small) > avg(b, small)); assert.ok(avg(a, moving) < avg(b, moving)); assert.ok(avg(a, walls) < avg(b, walls)); }
  for (let n = 0; n < 60; n++) assert.equal(E.setup(5, n).blocks.some((b) => b.type === 'boss'), n >= 12 && n % 6 === 5);
});
test('Regeln im Wochen-Cup wirken', () => {
  for (let n = 1; n < 40; n++) { assert.ok(E.setup(3, n, 'weit').dist >= 20); assert.ok(E.isFar(n) || E.setup(3, n, 'voll').blocks.length); assert.ok(E.setup(3, n, 'tempo').targets.every((o) => o.ax)); assert.ok(E.setup(3, n, 'klein').targets[0].r < E.setup(3, n).targets[0].r); }
});
