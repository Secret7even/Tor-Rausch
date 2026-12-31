/* Simulierter Spieler: schießt, wenn ein Tor beim Eintreffen des Funkens über ihm sein müsste.
   err = Zeitfehler in Sekunden (Standardabweichung), wait = Denkpause nach jedem Schuss. */
const E = require('../js/engine.js');
module.exports = function play(seed, err, wait) {
  const g = E.create(seed), s = g.state; const dt = 1 / 120;
  let q = seed * 9301 + 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283 * rnd());
  let cool = 0.6, due = -1;
  while (!s.over && s.time < 1800) {
    cool -= dt;
    if (due >= 0) { due -= dt; if (due < 0) { g.fire(); cool = wait; } }
    else if (!s.shot && cool <= 0) for (const o of s.gates) {
      if (o.dead || o.age < 0.25) continue;
      const at = (k) => {                                  // wo steht k, wenn der Funke dort ankommt?
        const c = { ...k }; const t = k.y / E.RULES.shotSpeed + 0.12;
        if (k.r) return 165 * Math.sin(k.phase + k.speed * t + Math.PI / 2 * k.slot);
        for (let u = 0; u < t; u += dt) E.place(c, dt);
        return c.x;
      };
      if (Math.abs(at(o)) > o.w * 0.3) continue;
      const blocked = s.gates.some((k) => k !== o && !k.dead && k.y < o.y && Math.abs(Math.abs(at(k)) - k.w) < 14)
        || s.clouds.some((k) => k.y < o.y && Math.abs(at(k)) < k.r + 6);
      if (!blocked) { due = Math.max(0, 0.12 + gauss() * err); break; }
    }
    g.step(dt);
  }
  return s;
};
