/* TORRAUSCH – Spiellogik. Kein DOM, kein Zeichnen, damit sie testbar bleibt.
   Koordinaten: x = 0 ist die Mitte, y = 0 die Abschussstelle, y wächst nach oben. */
(function (root) {
  'use strict';

  const RULES = {
    pointsGate: 100,        // Tor getroffen
    pointsPerfect: 200,     // Tor genau in der Mitte getroffen
    perfectZone: 0.3,       // Anteil der halben Torbreite, der als Mitte zählt
    streakPerMulti: 5,      // so viele Tore in Serie je Multiplikator-Stufe
    maxMulti: 8,
    hitsPerLevel: 8,
    energyMax: 100,
    energyGate: 11,
    energyPerfect: 17,
    energyMiss: 18,
    drainBase: 4.5,         // Energieverlust pro Sekunde in Stufe 1
    drainPerLevel: 0.85,
    drainMax: 45,
    slowFactor: 0.35,       // Zeitlupe, solange gehalten wird
    slowDrain: 2.6,         // Energieverlust in Zeitlupe, Vielfaches
    shotSpeed: 1050,
    shotRadius: 7,
    topY: 540,
    fieldHalf: 185,
  };

  const LEVELS = ['Flimmerkeller', 'Gummibahnhof', 'Saal der Nickenden Lampen', 'Hafen ohne Wasser',
    'Kichernde Kuppel', 'Treppenhaus Seitwärts', 'Amt für Funkenflug', 'Rückwärtsgarten', 'Nullpunkt-Revue'];
  const levelName = (n) => LEVELS[Math.min(n, LEVELS.length) - 1];

  const PATTERNS = ['gleiten', 'flitzen', 'stocken', 'atmen', 'hopsen'];
  const SLOTS = [{ y: 325, from: 1 }, { y: 455, from: 3 }, { y: 195, from: 6 }];
  const CLOUDS = [{ y: 390, from: 4 }, { y: 260, from: 7 }];

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seedFrom(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  }
  const multiFor = (streak) => Math.min(RULES.maxMulti, 1 + Math.floor(streak / RULES.streakPerMulti));
  const drainFor = (level) => Math.min(RULES.drainMax, RULES.drainBase + RULES.drainPerLevel * (level - 1));

  function place(g, dt) {
    // phase läuft 0..4 für eine volle Hin- und Herbewegung; 0 und 2 sind die Mitte.
    let rate = g.speed / g.amp;
    if (g.kind === 'stocken') rate *= 0.5 + 1.1 * Math.pow(Math.sin(g.age * 2.6), 2);
    g.age += dt;
    g.phase = (g.phase + rate * dt) % 4;
    const p = g.phase;
    const tri = p < 1 ? p : p < 3 ? 2 - p : p - 4;
    let x = tri;
    if (g.kind === 'gleiten' || g.kind === 'atmen') x = Math.sin(p * Math.PI / 2);
    if (g.kind === 'hopsen') {
      const step = Math.floor(p), f = Math.min(1, (p - step) / 0.35), e = f * f * (3 - 2 * f);
      const at = [0, 1, 0, -1];
      x = at[(step + 3) % 4] + (at[step] - at[(step + 3) % 4]) * e;
    }
    g.x = x * g.amp * g.dir;
    g.w = g.half * (g.kind === 'atmen' ? 0.88 + 0.22 * Math.sin(g.age * 3) : 1);
  }

  function create(seed) {
    // Jede Tor-Ebene hat ihren eigenen Zufall: gleiche Tagesnummer, gleiche Torfolge.
    const dice = SLOTS.map((_, i) => rng(seed + i * 7919));
    const s = {
      time: 0, score: 0, streak: 0, bestStreak: 0, multi: 1, hits: 0, perfects: 0, shots: 0, misses: 0,
      level: 1, energy: RULES.energyMax, slow: false, over: false, gates: [], clouds: [], shot: null,
    };

    function makeGate(i) {
      const r = dice[i], a = r(), b = r(), c = r(), d = r();
      const L = s.level;
      const kinds = Math.min(PATTERNS.length, 1 + Math.floor((L + 1) / 2));
      return {
        slot: i, y: SLOTS[i].y, kind: PATTERNS[Math.floor(a * kinds)],
        half: Math.max(27, 47 - 2.2 * (L - 1)) * (0.94 + 0.12 * b),
        amp: Math.min(150, 105 + 6 * L) * (0.85 + 0.15 * c),
        speed: Math.min(330, 135 + 17 * L) * (0.9 + 0.2 * b),
        phase: d < 0.5 ? 1 : 3, dir: c < 0.5 ? 1 : -1,   // startet immer am Rand, nie in der Schusslinie
        x: 0, w: 0, age: 0, dead: 0,
      };
    }
    function fill() {
      SLOTS.forEach((slot, i) => {
        if (s.level >= slot.from && !s.gates.some((g) => g.slot === i)) {
          const g = makeGate(i); place(g, 0); s.gates.push(g);
        }
      });
      CLOUDS.forEach((c, i) => {
        if (s.level >= c.from && !s.clouds.some((k) => k.slot === i)) {
          s.clouds.push({ slot: i, y: c.y, x: 170, phase: 1, r: 25, speed: 0.8 + 0.25 * i });
        }
      });
    }

    function miss(out, why, x, y) {
      const lost = s.streak;
      s.shot = null; s.streak = 0; s.multi = 1; s.misses++;
      s.energy -= RULES.energyMiss;
      out.push({ type: 'miss', why, x, y, lost });
    }
    // Ein Schuss, der mindestens ein Tor getroffen hat, hält die Serie – egal, was danach passiert.
    function endShot(out, why, x, y) {
      if (s.shot.hits) { out.push({ type: 'end', why, x, y }); s.shot = null; } else miss(out, why, x, y);
    }

    function fire() {
      if (s.over || s.shot) return false;
      s.shot = { x: 0, y: 0, hits: 0 }; s.shots++;
      return true;
    }

    function moveShot(dt, out) {
      const from = s.shot.y, to = from + RULES.shotSpeed * dt;
      const things = s.gates.filter((g) => !g.dead).concat(s.clouds)
        .filter((o) => o.y > from && o.y <= to).sort((a, b) => a.y - b.y);
      for (const o of things) {
        const d = Math.abs(o.x - s.shot.x);
        if (o.r) {
          if (d < o.r) { endShot(out, 'wolke', s.shot.x, o.y); return; }
          continue;
        }
        if (d <= o.w - RULES.shotRadius * 0.5) {
          const perfect = d <= o.w * RULES.perfectZone;
          s.shot.hits++; s.hits++; s.streak++;
          if (perfect) s.perfects++;
          s.bestStreak = Math.max(s.bestStreak, s.streak);
          const before = s.multi;
          s.multi = multiFor(s.streak);
          const points = (perfect ? RULES.pointsPerfect : RULES.pointsGate) * s.multi * s.shot.hits;
          s.score += points;
          s.energy = Math.min(RULES.energyMax, s.energy + (perfect ? RULES.energyPerfect : RULES.energyGate));
          o.dead = 0.38;
          out.push({ type: 'hit', perfect, points, chain: s.shot.hits, streak: s.streak, x: o.x, y: o.y, w: o.w, multiUp: s.multi > before });
          const lv = 1 + Math.floor(s.hits / RULES.hitsPerLevel);
          if (lv > s.level) { s.level = lv; out.push({ type: 'level', level: lv, name: levelName(lv) }); }
        } else if (d < o.w + RULES.shotRadius) { endShot(out, 'rahmen', s.shot.x, o.y); return; }
      }
      s.shot.y = to;
      const open = s.gates.some((g) => !g.dead && g.y > to);
      if (to > RULES.topY || (s.shot.hits && !open)) endShot(out, 'vorbei', s.shot.x, to);
    }

    function step(dt) {
      const out = [];
      if (s.over) return out;
      s.time += dt;
      s.energy -= drainFor(s.level) * (s.slow ? RULES.slowDrain : 1) * dt;
      const w = s.slow ? dt * RULES.slowFactor : dt;
      for (const g of s.gates) { if (g.dead) g.dead = Math.max(0, g.dead - w) || -1; else place(g, w); }
      s.gates = s.gates.filter((g) => g.dead !== -1);
      for (const c of s.clouds) { c.phase += c.speed * w; c.x = 165 * Math.sin(c.phase + Math.PI / 2 * c.slot); }
      if (s.shot) moveShot(dt, out);
      fill();
      if (s.energy <= 0 && !s.shot) { s.energy = 0; s.over = true; out.push({ type: 'over' }); }
      return out;
    }
    fill();
    return { state: s, step, fire, hold(on) { s.slow = on && !s.over; } };
  }

  const api = { RULES, LEVELS, SLOTS, CLOUDS, create, place, levelName, multiFor, drainFor, seedFrom };
  root.TR_ENGINE = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
