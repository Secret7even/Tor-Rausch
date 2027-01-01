/* TORRAUSCH – Spiellogik. Kein DOM, kein Zeichnen, damit sie testbar bleibt.
   Meter: x = 0 ist die Tormitte, y = 0 der Boden. Der Ball startet bei z = 0, die Torlinie liegt bei z = -GOAL.dist. */
(function (root) {
  'use strict';

  const GOAL = { half: 2.1, height: 2.3, dist: 8 };
  const BALL = 0.17;
  const RULES = {
    streakPerMulti: 3, maxMulti: 8,
    bull: 0.42,                    // innerer Anteil des Ziels, der als Volltreffer zählt (Punkte mal 2)
    curlBonus: 100,                // angeschnitten am Hindernis vorbei
    pullBonus: 250, pullSecs: 3,   // Line nachziehen
    hitsPerHour: 6,
    highStart: 75, highHit: 13, highBull: 19, highMiss: 11,
    decayBase: 3.6, decayPerHour: 0.5,
    bodyWater: 26, bodyRest: 0.35, bodyPerHour: 0.075,
    bodyBull: 0.6,                 // sauber getroffen belastet weniger
    mix: 0.2,
    effectSecs: 14, effectHit: 0.55,
  };
  /* body = was ein Treffer den Körper kostet, from = ab welcher Stunde das Ziel vorkommt */
  const KINDS = {
    shot: { name: 'Alkohol', points: 100, body: 4.5, from: 1 },
    pill: { name: 'Ecstasy', points: 150, body: 6.5, from: 1 },
    coke: { name: 'Kokain', points: 250, body: 9, from: 1 },
    joint: { name: 'Cannabis', points: 150, body: 3.5, from: 2 },
    speed: { name: 'Speed', points: 200, body: 8, from: 3 },
    water: { name: 'Wasser', points: 50, body: 0, from: 1 },
  };
  /* Schussentfernung in Metern: weiter weg heißt länger unterwegs und mehr Punkte, die Ziele sind dafür etwas größer */
  const DISTS = { 11: { secs: 0.86, size: 0.94, bonus: 0 }, 16: { secs: 1, size: 1, bonus: 0 }, 20: { secs: 1.1, size: 1.08, bonus: 50 }, 25: { secs: 1.2, size: 1.18, bonus: 100 } };
  const SUBSTANCES = ['shot', 'pill', 'coke', 'joint', 'speed'];

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seedFrom(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const multiFor = (streak) => Math.min(RULES.maxMulti, 1 + Math.floor(streak / RULES.streakPerMulti));
  const hourFor = (hits) => 1 + Math.floor(hits / RULES.hitsPerHour);
  const clockFor = (hour) => ((22 + hour) % 24) + ' Uhr';

  // Je vier Schüsse kommt jede Entfernung einmal dran, in gemischter Folge und nie zweimal hintereinander
  const mix = (seed, block) => { const r = rng(seed + 1013 + block * 6151), l = [11, 16, 20, 25]; for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  function distFor(seed, n) { if (n < 2) return 16; const at = (b) => { const l = mix(seed, b); if (b > 0) { const p = at(b - 1); if (p[3] === l[0]) l.push(l.shift()); } else if (l[2] === 16) [l[2], l[3]] = [l[3], l[2]]; return l; }; return at(Math.floor(n / 4))[n % 4]; }

  /* Aufstellung Nummer n: nur von Startwert und n abhängig. Gleicher Tag, gleiche Nacht. */
  function setup(seed, n) {
    const r = rng(seed + n * 7919), h = hourFor(n), dist = distFor(seed, n), targets = [], blocks = [];
    const count = n < 2 ? 1 : Math.min(3, 1 + Math.floor(r() * (h > 1 ? 2.6 : 1.7)));
    const pool = SUBSTANCES.filter((k) => KINDS[k].from <= h);
    const slots = [-1.35, 0, 1.35].sort(() => r() - 0.5);
    const water = n > 2 && (r() < 0.3 || n % 4 === 3);   // spätestens jede vierte Aufstellung bringt Wasser
    for (let i = 0; i < count + (water ? 1 : 0) && i < 3; i++) {
      const isWater = water && i === 0;
      const kind = isWater ? 'water' : n < 3 ? ['shot', 'pill', 'coke'][n] : pool[Math.floor(r() * pool.length)];
      const moves = h > 1 && r() < Math.min(0.85, 0.25 + h * 0.09);
      const rad = Math.max(0.29, 0.43 - h * 0.013) * DISTS[dist].size;
      const x = n === 0 ? 0 : slots[i] + (r() - 0.5) * 0.3, y = n === 0 ? 1.1 : 0.55 + r() * 1.2;
      const solo = count + (water ? 1 : 0) === 1;
      targets.push({ id: n * 10 + i, kind, cx: x, cy: y, r: rad, ax: moves ? (solo ? 0.9 : 0.24) : 0, ay: moves && r() < 0.5 ? 0.3 : 0, w: 1 + h * 0.13 + r() * 0.6, ph: r() * 6.28, x, y });
    }
    // Hindernisse: ab 0 Uhr, aber immer wieder auch freie Schüsse
    if (h > 1 && r() < Math.min(0.85, 0.42 + h * 0.06)) {
      const many = h > 3 && r() < Math.min(0.6, h * 0.07) ? 2 : 1;
      for (let i = 0; i < many; i++) {
        const x = r(), type = x < 0.45 ? 'guard' : x < 0.78 ? 'dancer' : 'mirrorball';
        const side = many === 2 ? (i ? 1 : -1) : r() < 0.5 ? -1 : 1;
        blocks.push({ id: n * 10 + i, type, z: type === 'mirrorball' ? 5.8 : 4.6 + i * 1.1, cx: side * (0.35 + r() * 0.65), ax: type === 'guard' ? (h > 4 ? 0.5 : 0) : type === 'dancer' ? 0.35 : 1.3, w: type === 'mirrorball' ? 1.7 : 0.9 + h * 0.06, ph: r() * 6.28, x: 0, y: type === 'mirrorball' ? 1.55 : 0, half: type === 'guard' ? 0.36 : 0.27, top: type === 'guard' ? 1.92 : 1.75, r: 0.33 });
      }
    }
    return { targets, blocks, dist };
  }
  function place(o, clock) {
    const a = clock * o.w + o.ph;
    o.x = o.cx + o.ax * Math.sin(a);
    if (o.kind) { o.x = clamp(o.x, -GOAL.half + o.r, GOAL.half - o.r); o.y = clamp(o.cy + o.ay * Math.cos(a), o.r, GOAL.height - o.r); }
  }
  // Ballbahn: u = 0 am Punkt, u = 1 auf der Torlinie. bend biegt die Bahn seitlich, das Ziel bleibt gleich.
  function pathAt(shot, u) {
    const hump = 4 * u * (1 - u);
    return { x: shot.ax * u + shot.bend * hump, y: BALL + (shot.ay - BALL) * u + shot.arc * hump, z: u * GOAL.dist };
  }
  function blocked(shot, u, b) {
    const p = pathAt(shot, u), d = Math.abs(p.x - b.x);
    if (b.type === 'mirrorball') return Math.hypot(p.x - b.x, p.y - b.y) < b.r + BALL * 0.7;
    return d < b.half + BALL * 0.6 && p.y < b.top;
  }

  function create(seed) {
    const s = {
      time: 0, clock: 0, tempo: 1, hour: 1, score: 0, streak: 0, bestStreak: 0, multi: 1, shots: 0, hits: 0, bulls: 0, misses: 0,
      high: RULES.highStart, body: 100, over: false, end: '', crash: 0, pull: null, pulls: 0, shot: null, ball: { x: 0, y: BALL, z: 0 },
      fx: { shot: 0, pill: 0, coke: 0, joint: 0, speed: 0 }, taken: { shot: 0, pill: 0, coke: 0, joint: 0, speed: 0, water: 0 },
      targets: [], blocks: [], round: 0, wait: 0, dist: 16,
    };
    function arrange() { const a = setup(seed, s.round); s.targets = a.targets; s.blocks = a.blocks; s.dist = a.dist; for (const o of s.targets.concat(s.blocks)) place(o, s.clock); }
    const active = () => SUBSTANCES.filter((k) => s.fx[k] > 0.12).length;
    function add(points) { const p = Math.round(points * s.multi); s.score += p; return p; }

    /* aim = Punkt auf der Torebene, bend = Seitenschnitt in Metern, power 0..1 */
    function shoot(x, y, bend, power) {
      if (s.over || s.shot || s.wait > 0 || s.pull) return false;
      const pw = clamp(power, 0, 1);
      s.shots++;
      s.shot = {
        u: 0, ax: clamp(x, -5, 5), ay: clamp(y, BALL, 5), bend: clamp(bend, -1.6, 1.6),
        arc: 0.42 - 0.27 * pw, secs: (0.86 - 0.32 * pw) * (1 - 0.2 * s.fx.coke) * DISTS[s.dist].secs, done: false,
      };
      return true;
    }
    function miss(out, why, p) {
      const lost = s.streak;
      s.streak = 0; s.multi = 1; s.misses++; s.high -= RULES.highMiss;
      out.push({ type: 'miss', why, lost, x: p.x, y: p.y, z: p.z });
      s.shot = null; s.wait = 0.45;
    }
    function hit(out, t, p) {
      const k = KINDS[t.kind], reach = t.r * (1 + 0.25 * s.fx.pill) + BALL * 0.6;
      const bull = Math.hypot(p.x - t.x, p.y - t.y) < reach * RULES.bull, curl = s.blocks.length > 0 && Math.abs(s.shot.bend) > 0.4;
      const before = s.multi;
      s.hits++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); s.multi = multiFor(s.streak); if (bull) s.bulls++;
      const points = add(k.points * (bull ? 2 : 1) + (curl ? RULES.curlBonus : 0) + DISTS[s.dist].bonus);
      s.high = Math.min(100, s.high + (bull ? RULES.highBull : RULES.highHit));
      s.taken[t.kind]++;
      let mix = 0;
      if (t.kind === 'water') s.body = Math.min(100, s.body + RULES.bodyWater);
      else {
        s.fx[t.kind] = Math.min(1, s.fx[t.kind] + RULES.effectHit); mix = Math.max(0, active() - 1);
        s.body -= k.body * (1 + RULES.mix * mix) * (1 + RULES.bodyPerHour * (s.hour - 1)) * (bull ? RULES.bodyBull : 1);
      }
      out.push({ type: 'hit', kind: t.kind, points, bull, curl, mix: mix + 1, x: t.x, y: t.y, r: t.r, id: t.id, streak: s.streak, multiUp: s.multi > before });
      s.shot = null; s.wait = 0.55; s.round++;
      const h = hourFor(s.hits); if (h > s.hour) { s.hour = h; out.push({ type: 'hour', hour: h, name: clockFor(h) }); }
      // Form der Line: erst gerade, später Bogen, Welle und Zickzack
      if ((t.kind === 'coke' || t.kind === 'speed') && s.body > 0) s.pull = { kind: t.kind, shape: Math.min(3, s.hour - 1, s.pulls % 4), left: RULES.pullSecs, done: 0 };
      s.targets = s.targets.filter((o) => o !== t);
    }
    // Line nachziehen: done läuft von 0 bis 1 und wird von der Oberfläche gemeldet
    function pull(done) {
      const out = []; if (!s.pull) return out;
      s.pull.done = Math.max(s.pull.done, done);
      if (s.pull.done >= 1) { out.push({ type: 'pull', kind: s.pull.kind, points: add(RULES.pullBonus) }); s.fx[s.pull.kind] = 1; s.pulls++; s.high = Math.min(100, s.high + 8); s.pull = null; }
      return out;
    }

    function fly(dt, out) {
      const sh = s.shot, from = sh.u, to = Math.min(1, from + dt / sh.secs);
      for (const b of s.blocks.slice().sort((a, c) => a.z - c.z)) {
        const u = b.z / GOAL.dist; if (u > from && u <= to && blocked(sh, u, b)) { s.ball = pathAt(sh, u); miss(out, b.type, s.ball); return; }
      }
      sh.u = to; s.ball = pathAt(sh, to);
      if (to < 1) return;
      const p = s.ball, near = s.targets.map((t) => [Math.hypot(p.x - t.x, p.y - t.y) - t.r * (1 + 0.25 * s.fx.pill), t]).sort((a, b) => a[0] - b[0])[0];
      const inX = GOAL.half - Math.abs(p.x), inY = GOAL.height - p.y;
      if (near && near[0] < BALL * 0.6 && inX > 0 && inY > 0) hit(out, near[1], p);
      else if (inX > BALL * 0.6 && inY > BALL * 0.6) miss(out, 'netz', p);
      else if (inX > -BALL && inY > -BALL) miss(out, 'pfosten', p);
      else miss(out, 'vorbei', p);
    }

    function step(dt) {
      const out = [];
      if (s.over) return out;
      if (s.pull) { s.pull.left -= dt; if (s.pull.left <= 0) s.pull = null; return out; }   // beim Ziehen steht die Welt still
      const f = s.fx;
      s.tempo = 1 + 0.55 * f.speed + 0.15 * f.coke - 0.4 * f.joint;
      s.time += dt; s.clock += dt * s.tempo;
      for (const k of SUBSTANCES) {
        const was = f[k]; f[k] = Math.max(0, was - dt / RULES.effectSecs);
        if ((k === 'coke' || k === 'speed') && was > 0 && !f[k]) { s.crash = 1; out.push({ type: 'crash', kind: k }); }   // nach dem Hoch das Loch
      }
      s.crash = Math.max(0, s.crash - dt / 7);
      s.high -= (RULES.decayBase + RULES.decayPerHour * (s.hour - 1)) * (1 + 0.5 * s.crash) * dt;
      s.body = Math.min(100, s.body + RULES.bodyRest * dt);
      for (const o of s.targets.concat(s.blocks)) place(o, s.clock);
      // Alkohol: die Ziele schaukeln sichtbar
      if (f.shot) for (const o of s.targets) o.x = clamp(o.x + Math.sin(s.time * 1.9 + o.id) * 0.24 * f.shot, -GOAL.half + o.r, GOAL.half - o.r);
      if (s.shot) fly(dt, out);
      else if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) { s.ball = { x: 0, y: BALL, z: 0 }; arrange(); } }
      if (s.body <= 0 || (s.high <= 0 && !s.shot)) { s.end = s.body <= 0 ? 'absturz' : 'nuechtern'; s.body = Math.max(0, s.body); s.high = Math.max(0, s.high); s.pull = null; s.over = true; out.push({ type: 'over', end: s.end }); }
      return out;
    }
    arrange();
    return { state: s, step, shoot, pull };
  }

  const api = { GOAL, BALL, RULES, KINDS, DISTS, SUBSTANCES, create, setup, place, pathAt, blocked, multiFor, hourFor, clockFor, seedFrom };
  root.TR_ENGINE = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
