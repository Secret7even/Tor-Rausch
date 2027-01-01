/* Simulierter Spieler. err = Streuung beim Zielen in Metern, wait = Zeit zum Zielen,
   smart = achtet auf den Körper und biegt um Hindernisse. */
const E = require('../js/engine.js');
module.exports = function play(seed, err, wait, smart, max = 900) {
  const g = E.create(seed), s = g.state, dt = 1 / 60;
  let q = seed * 9301 + 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283 * rnd());
  let cool = wait;
  while (!s.over && s.time < max) {
    if (s.pull) { if (rnd() < 0.7) g.pull(1); }
    else if (!s.shot && s.wait <= 0 && (cool -= dt) <= 0) {
      const secs = (0.86 - 0.32 * 0.6) * E.DISTS[s.dist].secs * (1 - 0.2 * s.fx.coke), soon = (o) => { const c = { ...o }; E.place(c, s.clock + secs * s.tempo); return c; };
      const worth = (t) => (t.kind === 'water' ? (s.body < 62 ? 9 : 0) : smart && s.body < 25 ? -E.KINDS[t.kind].body : 1 + E.KINDS[t.kind].points / 100);
      const t = soon(s.targets.slice().sort((a, b) => worth(b) - worth(a))[0]);
      let bend = 0;
      if (smart) for (const b of [0, 0.7, -0.7, 1.2, -1.2]) {
        const shot = { ax: t.x, ay: t.y, bend: b, arc: 0.42 - 0.27 * 0.6 };
        if (!s.blocks.some((o) => { const c = { ...o }; E.place(c, s.clock + secs * o.z / 8 * s.tempo); return E.blocked(shot, o.z / 8, c); })) { bend = b; break; }
      }
      g.shoot(t.x + gauss() * err, t.y + gauss() * err, bend, 0.6); cool = wait * (0.7 + 0.6 * rnd());
    }
    g.step(dt);
  }
  return s;
};
