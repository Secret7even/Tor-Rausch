/* TORRAUSCH – Bühne: setzt die gemalte Welt zusammen und bewegt sie. Rechnet in Punkten eines Bildschirms von rund 390 x 620. */
(function (root) {
  'use strict';
  const { TAU, SIGN, INK, TINT, PLACES, lerp, cl, rng, shade, circ, oval, rect, poly, line, lg, glow, text, man, guest, disc, ball } = root.TR_WORLD, E = root.TR_ENGINE, G = E.GOAL;

  const SCENES = [   // Outfits der Spielfigur; die Kennungen stammen noch aus alten Spielständen
    { id: 'keller', name: 'Rotes Trikot', text: 'Rücken frei für die 18.', price: 0, a: '#ff4a62', wear: { shirt: '#d92b3a', ink: '#ffffff', leg: '#23222e', side: '#ffffff', tee: 1, cap: null, skin: '#c98d62', hair: '#2a1a12' } },
    { id: 'halle', name: 'Trainingsanzug', text: 'Knallblau, knistert beim Laufen.', price: 80, a: '#4ea6ff', wear: { shirt: '#2467d6', ink: '#ffffff', leg: '#2467d6', side: '#ffffff', cap: '#ffffff', skin: '#e2b48c', hair: '#5a3a20' } },
    { id: 'morgen', name: 'Hawaiihemd', text: 'Urlaub seit Freitag.', price: 200, a: '#ff9f3d', wear: { shirt: '#f0802b', dots: '#ffe9a8', ink: '#5a1f10', leg: '#efe3cb', tee: 1, skin: '#7a4b31', hair: '#140d0a' } },
    { id: 'saeure', name: 'Neonweste', text: 'Nachts von überall zu sehen.', price: 380, a: '#8dea3f', wear: { shirt: '#b6ec28', stripe: '#eef4f7', ink: '#17111d', leg: '#2b2a3c', side: '#b6ec28', vest: 1, cap: '#17111d', skin: '#a86b46', hair: '#1c120d' } },
  ];
  const BALLS = [
    { id: 'klassik', name: 'Klassiker', text: 'Weiß, schwarz, abgewetzt.', price: 0, base: '#f4f1ea', patch: '#26221f', metal: 0 },
    { id: 'asphalt', name: 'Asphalt', text: 'Hat schon jede Einfahrt gesehen.', price: 60, base: '#4a4a55', patch: '#ef5a35', metal: 0 },
    { id: 'chrom', name: 'Chrom', text: 'Spiegelt alles, auch dich.', price: 220, base: '#d2dbe6', patch: '#7f8da6', metal: 1 },
    { id: 'gold', name: 'Goldrand', text: 'Zu teuer für diesen Laden.', price: 420, base: '#eebf42', patch: '#7a4f0c', metal: 1 },
  ];

  const S0 = 195, K = 1.5;   // Punkte je Meter am Ball; an der Torlinie das 0,4-fache
  let cv, X, W = 390, H = 844, sc = 1, dpr = 1, cap = 2, cx = 195, by = 675, gy = 440, hor = 266, camY = 2.23, V = {};
  let look = { s: SCENES[0], b: BALLS[0] }, baked = [], sprites = {}, bakeT = 0, order = PLACES.map((_, i) => i), at = 0, night = null, place = 0, old = -1, fade = 0;
  let parts = [], waves = [], tail = [], kick = 0, rip = null, cheer = 0, shake = 0, run = 0, spin = 0.35, drop = null, slow = 0, born = new Map(), mood = 'shot', force = 0, count = 8;
  const scaleAt = (z) => S0 / (1 + K * Math.abs(z) / G.dist);
  const P = (x, y, z) => { const s = scaleAt(z); return [cx + x * s, hor + (camY - y) * s, s]; };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'), z = dpr * sc; c.width = Math.max(1, Math.ceil(w * z)); c.height = Math.max(1, Math.ceil(h * z)); const x = c.getContext('2d'); x.scale(z, z); x.lineJoin = x.lineCap = 'round'; draw(x); return { c, w, h }; };
  const stamp = (s, x, y, k = 1, ky = k) => X.drawImage(s.c, x, y, s.w * k, s.h * ky);
  const sprite = (id, w, h, draw) => sprites[id] || (sprites[id] = canvas(w, h, draw));

  function init(el) { cv = el; X = cv.getContext('2d', { alpha: false }); resize(); }
  function setLook(s, b) { look = { s, b }; }
  function resize() {
    const w = innerWidth, h = innerHeight; if (!w || !h || !cv) return;
    sc = Math.min(w / 390, h / 620); W = w / sc; H = h / sc; dpr = Math.min(cap, devicePixelRatio || 1, Math.sqrt(2.6e6 / (w * h)));
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cx = W / 2; by = H * 0.8; gy = H * 0.5 + 18; camY = (by + 26 - gy) / (0.6 * S0); hor = by + 26 - camY * S0; V = { W, H, cx, gy, hor };
    baked = []; sprites = {}; old = -1; fade = 0; count = Math.min(26, Math.ceil(W / 42) + 1); clearTimeout(bakeT); bake(place); later();
  }
  const toScreen = (x, y, z) => { const p = P(x, y, z); return { x: p[0] * sc, y: p[1] * sc }; };
  const rayTo = (px, py, z) => { const s = scaleAt(z); return { x: (px / sc - cx) / s, y: camY - (py / sc - hor) / s }; };

  /* ---------- Vorab malen: ein Ort nach dem anderen, damit im Spiel nichts ruckelt ---------- */
  function later() { const n = order.find((i) => !baked[i]); if (n == null) return; bakeT = setTimeout(() => { bake(n); later(); }, 90); }
  function bake(i) {
    if (baked[i]) return; const pl = PLACES[i];
    const bg = canvas(W, H, (c) => {
      pl.paint(c, V, rng(i + 3)); c.globalAlpha = 1;
      // Linien und Schusspunkt
      c.strokeStyle = '#fffaf0d0'; c.lineWidth = 3; line(c, 3, '#fffaf0d8', 0, gy, W, gy); const q = (x, z) => P(x, 0, z).slice(0, 2); line(c, 2.6, '#fffaf0a8', ...q(-3.1, 8), ...q(-3.1, 5.6), ...q(3.1, 5.6), ...q(3.1, 8)); c.beginPath(); c.ellipse(cx, by + 28, 62, 16, 0, 0, TAU); c.stroke();
      let g = lg(c, 0, 0, 0, 170, '#120a1ab0', '#120a1a00'); rect(c, 0, 0, W, 170, g); g = c.createRadialGradient(cx, H * 0.5, Math.min(W, H) * 0.5, cx, H * 0.5, Math.max(W, H) * 0.78); g.addColorStop(0, '#120a1a00'); g.addColorStop(1, '#120a1a90'); rect(c, 0, 0, W, H, g);
    });
    const fans = [0, 1, 2, 3, 4, 5, 6, 7].map((j) => { const f = { ...guest(i * 3 + j), air: 1 }; return [['', 'hold', 'dance', '', 'up', '', 'smoke', 'dance'][j], 'up'].map((pose, up) => canvas(62, 76, (c) => man(c, 31, 122, 92, { ...f, pose, happy: up || j % 3 === 0, look: j % 2 ? 0.6 : -0.6, stick: ['#7dffb0', '#ff4f9a'][j % 2] }))); });
    const cast = pl.cast.map(([side, k]) => ({ side, s: canvas(110, 132, (c) => man(c, 44, 166, 138, { ...k, air: 1 })) }));
    const board = canvas(W, 34, (c) => { const [a, b] = pl.board; rect(c, 0, 4, W, 28, a); for (let x = cx % 62 - 62, n = 0; x < W + 40; x += 31, n++) if (n % 2) poly(c, [x, 32, x + 15, 4, x + 30, 32], '#ffffff2e'); else { c.beginPath(); c.arc(x + 15, 32, 13, Math.PI, TAU); c.fillStyle = '#0000002e'; c.fill(); } for (const q of W > 700 ? [-2, -1, 0, 1, 2] : [-1, 0, 1]) { const s = q % 2 ? 'WIE LANG NOCH?' : 'TORRAUSCH', x = cx + q * 190; c.font = '20px ' + SIGN; const w = c.measureText(s).width / 2 + 10; rect(c, x - w, 6, w * 2, 24, q % 2 ? INK : b, 2); text(c, s, x, 19, 20, q % 2 ? b : INK); } rect(c, 0, 1, W, 4, lg(c, 0, 1, 0, 5, '#fffdf4', '#a89aa6')); });
    baked[i] = { bg, fans, cast, board };
  }

  /* ---------- Einzelteile ---------- */
  const net = (c, bend) => {
    const [l, bo] = P(-G.half, 0, 8), [r, t] = P(G.half, G.height, 8), d = 13; if (!bend) rect(c, l, t, r - l, bo - t, '#120a1a4a'); c.strokeStyle = '#fffaf08c'; c.lineWidth = 1; c.beginPath();
    for (let i = -7; i <= 26; i++) for (const s of [1, -1]) { let on = 0; for (let j = 0; j <= 7; j++) { const q = s > 0 ? i + j : 26 - i - j, x = lerp(l + d, r - d, q / 26), y = lerp(t + 8, bo - 5, j / 7); if (q < 0 || q > 26) { on = 0; continue; } const e = bend ? bend(x, y) : 0; on ? c.lineTo(x, y - e) : c.moveTo(x, y - e); on = 1; } }
    for (let i = 0; i <= 5; i++) { c.moveTo(l, lerp(t, bo, i / 5)); c.lineTo(l + d, lerp(t + 8, bo - 5, i / 5)); c.moveTo(r, lerp(t, bo, i / 5)); c.lineTo(r - d, lerp(t + 8, bo - 5, i / 5)); } c.stroke();
  };
  function goalFrame(multi, col) {
    const [l, bo] = P(-G.half, 0, 8), [r, t] = P(G.half, G.height, 8); X.lineJoin = 'round'; X.lineCap = 'butt';
    for (const [f, w, o] of [['#3b3046', 10, 1], ['#e9e2ee', 7, 0], ['#ffffff', 2.4, -1.6]]) { X.strokeStyle = f; X.lineWidth = w; X.beginPath(); X.moveTo(l + o, bo + 1); X.lineTo(l + o, t + o); X.lineTo(r + o, t + o); X.lineTo(r + o, bo + 1); X.stroke(); }
    // Acht Lampen über der Latte zeigen den Multiplikator
    if (multi) for (let i = 0; i < 8; i++) { const x = lerp(l + 14, r - 14, i / 7), y = t - 13, on = i < multi; rect(X, x - 2, y, 4, 10, '#3b3046'); circ(X, x, y, 7, INK); if (on) { stamp(halo(col), x - 24, y - 24, 48 / 200); circ(X, x, y, 5, shade(col, 0.45)); circ(X, x - 1.4, y - 1.6, 1.8, '#ffffff'); } else circ(X, x, y, 5, '#5a4d66'); }
  }
  const halo = (f) => sprite('halo' + f, 200, 200, (c) => glow(c, 100, 100, 100, f, 'c0'));
  function target(o, t, grow) {
    const age = Math.min(1, (t - (born.get(o.id) ?? t)) * 3.4), pop = age >= 1 ? 1 : 1 + 2.4 * Math.pow(age - 1, 3) + 1.4 * Math.pow(age - 1, 2), [x, y, s] = P(o.x, o.y, 8), r = Math.max(0.01, o.r * s * grow * pop) * 1.06, top = P(0, G.height, 8)[1];
    line(X, 1.6, '#2a2036c0', x - r * 0.5, top, x - r * 0.45, y - r * 0.8); line(X, 1.6, '#2a2036c0', x + r * 0.5, top, x + r * 0.45, y - r * 0.8);
    const d = sprite('t' + o.kind, 84, 84, (c) => { c.translate(42, 42); c.scale(0.385, 0.385); disc(c, o.kind); }), q = r / 38.9; X.save(); X.translate(x, y); X.rotate(Math.sin(t * 1.7 + o.id) * 0.05); stamp(d, -42 * q, -42 * q, q); X.restore();
  }
  function obstacle(b, t) {
    const [x, y, s] = P(b.x, 0, b.z);
    if (b.type === 'mirrorball') {
      const [, cyy] = P(0, b.y, b.z), r = b.r * s; line(X, 2, '#2a2036', x, -10, x, cyy - r); const d = sprite('disco', 100, 100, (c) => { c.translate(50, 50); circ(c, 0, 0, 48); c.clip(); const R = rng(5); for (let i = -7; i < 7; i++) { const a = i * 48 / 7, h = 48 / 7, w = Math.sqrt(Math.max(0, 2304 - Math.min(a * a, (a + h) ** 2))); for (let j = 0; j < 14; j++) { const p = -w * Math.cos(j / 14 * Math.PI), q = -w * Math.cos((j + 1) / 14 * Math.PI); rect(c, p, a, q - p - 0.7, h - 0.9, ['#ffffff', '#ffd9f0', '#bcd6ff', '#8ea2c8', '#6b7aa6', '#4d587f', '#ffb7dc'][R() * 7 | 0]); } } const g = c.createRadialGradient(-16, -18, 2, 0, 0, 50); g.addColorStop(0, '#ffffff90'); g.addColorStop(0.4, '#ffffff00'); g.addColorStop(1, '#17111dc0'); rect(c, -50, -50, 100, 100, g); });
      oval(X, x, y, r * 0.9, r * 0.2, '#0a061055'); stamp(halo('#ffd9f0'), x - r * 2, cyy - r * 2, r * 4 / 200); stamp(d, x - r * 1.04, cyy - r * 1.04, r * 2.08 / 100); const a = t * 2 % TAU; for (const q of [0, 2.1, 4.2]) star(x + Math.cos(a + q) * r * 0.55, cyy + Math.sin(a * 1.3 + q) * r * 0.55, 5 + Math.sin(t * 6 + q) * 3); return;
    }
    const g = b.type === 'guard', id = b.id % 3, h = b.top * s; if (g) { const d = sprite('guard' + id, 150, 230, (c) => man(c, 75, 222, 208, [{ skin: '#7a4b31', hair: '#140d0a', st: 4, beard: 1 }, { skin: '#d79a70', hair: '#2a1a12', st: 0, shades: 1 }, { skin: '#efc29c', hair: '#8a5a2a', st: 4, shades: 1 }].map((k) => ({ ...k, shirt: '#2f2d3d', leg: '#211f2b', shoe: '#17141d', label: 'SECURITY', pose: 'cross', mad: 1, wd: 1.24, wide: 1 }))[id])); stamp(d, x - 75 * h / 208, y - 222 * h / 208 - Math.abs(Math.sin(t * 2)) * 1.2, h / 208); }
    else man(X, x, y, h, { skin: ['#efc29c', '#7a4b31', '#d79a70'][id], hair: ['#c9408a', '#140d0a', '#1fa6a0'][id], st: [2, 1, 5][id], shirt: ['#ffd23b', '#ff4f9a', '#6d4bd1'][id], dots: id ? null : '#ff4f9a', leg: '#2a2735', side: '#ffffff', pose: Math.sin(t * 3.2 + id) > 0 ? 'up' : 'dance', sway: Math.sin(t * 7) * 4, step: t * 7, hop: Math.abs(Math.sin(t * 7)) * 2.5, a: Math.sin(t * 3.5) * 0.07, happy: 1, high: 1, stick: '#7dffb0' });
  }
  const star = (x, y, r) => { X.fillStyle = '#ffffff'; X.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.2 : r, a = i / 8 * TAU; X.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } X.fill(); };
  const player = () => ({ ...look.s.wear, back: 1, name: 'RAUSCH' });
  function crowd(b, t, beat) {   // Gäste hinter der Bande, sie hüpfen auf den Takt
    const on = cheer > 0; for (let i = 0; i < count; i++) { const f = b.fans[(i * 3 + 1) % 8][on ? 1 : 0], x = cx + (i - (count - 1) / 2) * 41 + Math.sin(i * 9) * 7, up = (on ? 13 : 3.5) * Math.abs(Math.sin(beat * Math.PI * 0.5 + i * 0.9)); stamp(f, x - 31, gy - 98 + (i % 3) * 5 - up); }
    for (const q of b.cast) stamp(q.s, (q.side === 'l' ? cx - 150 : cx + 146) - 44, gy - 150 + Math.sin(t * 1.6 + (q.side === 'l' ? 0 : 2)) * 1.2);
  }

  /* ---------- Ereignisse ---------- */
  const DUST = { shot: ['#ffb84a', '#fff1c9'], pill: ['#ff5fa5', '#ffc2dc'], coke: ['#ffffff', '#e6eef8'], joint: ['#4fc46a', '#c4f0c8'], speed: ['#ffd93b', '#fff3b0'], water: ['#5cbcf2', '#d8f2ff'] };
  function burst(x, y, cols, n, v) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * (0.25 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.45, c: cols[i % cols.length], z: 4 + Math.random() * 8, a: Math.random() * 6, t: 0, l: 0.6 + Math.random() * 0.6, k: i % 4 }); } if (parts.length > 220) parts.splice(0, parts.length - 220); }
  function event(e) {
    if (e.type === 'pull') { kick = 1; waves.push({ x: cx, y: gy - 90, t: 0, r: 330, c: TINT[e.kind] }); burst(cx, by - 80, ['#ffffff', TINT[e.kind]], 60, 340); cheer = 1; }
    if (e.type === 'hit') { const [x, y, s] = P(e.x, e.y, 8); kick = e.bull ? 1 : 0.6; cheer = 1; burst(x, y, DUST[e.kind].concat('#ffffff'), e.bull ? 54 : 32, e.bull ? 330 : 240); waves.push({ x, y, t: 0, r: e.bull ? 190 : 125, c: TINT[e.kind] }); rip = { x, y, t: 1 }; drop = { x, y, s, vx: (Math.random() - 0.5) * 50, vy: -60, floor: gy }; }
    if (e.type === 'miss') { const [x, y, s] = P(e.x, e.y, e.z), hard = e.why !== 'netz' && e.why !== 'vorbei', side = Math.sign(e.x) || 1; shake = hard ? 1 : 0.5; if (e.why === 'netz') rip = { x, y, t: 1 }; if (hard) burst(x, y, ['#fff3e0', '#cbbcd6'], 10, 130); drop = { x, y, s, vx: hard ? (Math.random() - 0.5) * 190 : side * (e.why === 'vorbei' ? 60 : 10), vy: hard ? -150 : -30, floor: P(0, 0, e.z)[1] }; }
  }

  /* ---------- Bild ---------- */
  function choose(s, t) {   // Alle drei Treffer ein neuer Ort, jede Nacht anders gemischt
    if (s !== night) { night = s; if (s) { const now = place; order = order.slice(); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } if (order[0] === now) order.push(order.shift()); } }
    at = (s ? Math.floor(s.hits / 3) : Math.floor(t / 6)) % PLACES.length; const next = order[at]; if (next !== place && baked[next] && fade <= 0) { old = place; place = next; fade = 1; }
  }
  let beatNow = 0;
  function render(dt, t, s, pulse, calm, dim) {
    if (!cv || !W) return; const play = !!s; choose(s, t); if (!baked[place]) bake(place); const b = baked[place]; beatNow += dt * 2.1;
    kick = Math.max(0, kick - dt * 2.4); cheer = Math.max(0, cheer - dt * 1.1); shake = Math.max(0, shake - dt * 3.4); fade = Math.max(0, fade - dt * 2.6);
    X.globalAlpha = 1; X.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0); X.lineCap = X.lineJoin = 'round';
    if (!calm && (kick > 0.05 || shake > 0)) { const z = 1.001 + kick * kick * 0.035 + shake * 0.03; X.translate(cx + Math.sin(shake * 26) * shake * 5, gy - 60); X.scale(z, z); X.translate(-cx, 60 - gy); X.drawImage(b.bg.c, 0, 0, W, H); }
    else { X.setTransform(1, 0, 0, 1, 0, 0); X.drawImage(b.bg.c, 0, 0); X.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0); }
    // Lichtkegel im Club wandern
    const pl = PLACES[place]; if (pl.beams && fade < 0.5) { X.globalCompositeOperation = 'lighter'; pl.beams.forEach((f, i) => { const q = sprite('beam' + f, 120, 420, (c) => { c.fillStyle = lg(c, 0, 0, 0, 420, f + '70', f + '00'); c.beginPath(); c.moveTo(56, 0); c.lineTo(64, 0); c.lineTo(118, 420); c.lineTo(2, 420); c.fill(); }); X.save(); X.translate(cx + (i - 1.5) * 96, 128); X.rotate(Math.sin(t * (0.6 + i * 0.13) + i * 2) * 0.55); X.globalAlpha = 0.6 + (calm ? 0 : pulse * 0.4); stamp(q, -60, 0); X.restore(); }); X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1; }
    crowd(b, t, beatNow); stamp(b.board, 0, gy - 40);
    if (fade > 0 && baked[old]) { X.globalAlpha = fade; X.drawImage(baked[old].bg.c, 0, 0, W, H); stamp(baked[old].board, 0, gy - 40); X.globalAlpha = 1; }

    // Stimmung: das stärkste Mittel färbt den Bildrand
    let top = 'shot'; if (s) for (const k of E.SUBSTANCES) if (s.fx[k] > s.fx[top]) top = k; const want = s ? Math.min(1, s.fx[top] * 1.3) : 0; if (want > 0.1) mood = top; force += (want - force) * Math.min(1, dt * 4);
    const col = play && force > 0.1 ? TINT[mood] : look.s.a;

    if (rip) { rip.t -= dt * 1.7; if (rip.t <= 0) rip = null; } const [nl, nt] = P(-G.half, G.height, 8); if (rip) { rect(X, nl, nt, G.half * 2 * nlScale(), gy - nt, '#120a1a4a'); net(X, (x, y) => Math.max(0, 1 - Math.hypot(x - rip.x, y - rip.y) / 78) * rip.t * 15 * Math.cos((1 - rip.t) * 14)); } else stamp(sprite('net', W, H, (c) => net(c)), 0, 0);

    const list = []; if (play) {
      for (const o of s.targets) if (!born.has(o.id)) born.set(o.id, t); if (born.size > 60) for (const k of born.keys()) { if (born.size < 30) break; born.delete(k); }
      for (const o of s.targets) target(o, t, 1 + 0.25 * s.fx.pill);
    }
    goalFrame(play ? s.multi : 0, col);
    for (const w of waves) { w.t += dt * 2.1; const q = 1 - Math.pow(1 - Math.min(1, w.t), 3); X.globalAlpha = Math.max(0, 1 - w.t) * (calm ? 0.4 : 0.95); circ(X, w.x, w.y, w.r * q + 10); X.lineWidth = 12 * (1 - w.t) + 1; X.strokeStyle = w.c; X.stroke(); X.lineWidth = 3; X.strokeStyle = '#ffffff'; X.stroke(); } X.globalAlpha = 1; waves = waves.filter((w) => w.t < 1);

    // Ball und Hindernisse nach Tiefe
    const sh = s && s.shot, z = s ? s.ball.z : 0;
    if (play) {
      if (sh) { drop = null; spin -= dt * 15; const p = P(s.ball.x, s.ball.y, z); tail.unshift(p); if (tail.length > 13) tail.length = 13; } else if (tail.length) tail.splice(-2);
      if (drop && s.wait <= 0) drop = null;
      const front = (o) => !(sh ? z < o.z : !drop); for (const o of s.blocks) if (!front(o)) list.push(o);
      const back = s.blocks.filter(front); if ((sh || drop) && back.length) drawBall(s, sh, dt, col); back.sort((a, c) => c.z - a.z).forEach((o) => obstacle(o, t)); list.sort((a, c) => c.z - a.z).forEach((o) => obstacle(o, t));
      run += ((sh ? 1 : 0) - run) * Math.min(1, dt * (sh ? 16 : 5)); const jub = cheer > 0.15 && !sh;
      man(X, cx - 92 + run * 40, by + 38, 206, { ...player(), kick: sh ? Math.max(0, Math.sin(Math.min(1, sh.u * 3.2) * Math.PI)) : 0, pose: jub ? 'up' : '', hop: jub ? Math.abs(Math.sin(t * 9)) * 9 : Math.abs(Math.sin(beatNow * 1.57)) * 0.8, a: run * 0.06 });
      if (!((sh || drop) && back.length)) drawBall(s, sh, dt, col);
    } else {   // Menü: die Figur steht groß vor dem Tor
      const y = H * 0.635, h = H * (H < 700 ? 0.3 : 0.35), g = sprite('shade', 100, 30, (c) => { c.scale(1, 0.3); glow(c, 50, 50, 50, '#0a0610', 'a0'); }); stamp(g, cx - 24 - h * 0.36, y - h * 0.1, h * 0.0072); man(X, cx - 24, y, h, { ...player(), hop: Math.abs(Math.sin(beatNow * 1.57)) * 0.9, a: Math.sin(beatNow * 0.785) * 0.012 }); ball(X, cx + h * 0.21, y - h * 0.085, h * 0.1, 0.35 + Math.sin(t * 0.8) * 0.12, 0.3, look.b); drop = null; tail.length = 0;
    }

    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 480 * dt; const q = Math.min(1, Math.max(0, 1 - p.t / p.l) * 3); X.globalAlpha = q; if (p.k === 0) stamp(halo(p.c), p.x - p.z * 2.4, p.y - p.z * 2.4, p.z * 4.8 / 200); else { X.save(); X.translate(p.x, p.y); X.rotate(p.a + p.t * 7); rect(X, -p.z / 2, -p.z / 4, p.z, p.z * 0.5 * Math.abs(Math.cos(p.a + p.t * 9)) + 1, p.c); X.restore(); } } X.globalAlpha = 1; parts = parts.filter((p) => p.t < p.l);
    if (force > 0.03) { const e = sprite('edge' + mood, 100, 180, (c) => { const g = c.createRadialGradient(50, 90, 26, 50, 90, 104); g.addColorStop(0, TINT[mood] + '00'); g.addColorStop(0.55, TINT[mood] + '18'); g.addColorStop(1, TINT[mood] + 'a0'); rect(c, 0, 0, 100, 180, g); }); X.globalAlpha = force * (0.62 + (calm ? 0 : pulse * 0.25)); X.drawImage(e.c, -20, -20, W + 40, H + 40); X.globalAlpha = 1; }
    if (s && s.body < 30) { X.globalAlpha = (1 - s.body / 30) * 0.35 * (0.7 + 0.3 * Math.sin(t * 6)); rect(X, -20, -20, W + 40, H + 40, '#7a0f1e'); X.globalAlpha = 1; }
    if (dim < 1) { X.globalAlpha = Math.min(1, 1 - dim); rect(X, -20, -20, W + 40, H + 40, '#120a1a'); X.globalAlpha = 1; }
  }
  const nlScale = () => scaleAt(8);
  function drawBall(s, sh, dt, col) {
    tail.forEach((p, i) => { if (!i) return; const u = 1 - i / tail.length; X.globalAlpha = 0.5 * u; circ(X, p[0], p[1], E.BALL * p[2] * (0.35 + 0.65 * u), i < 4 ? '#ffffff' : col); }); X.globalAlpha = 1;
    if (drop && !sh) { drop.vy += 620 * dt; drop.x += drop.vx * dt; drop.y += drop.vy * dt; const r = E.BALL * drop.s * 0.95, f = drop.floor - r; if (drop.y > f) { drop.y = f; drop.vy *= -0.5; drop.vx *= 0.7; } oval(X, drop.x + 2, drop.floor + 1, r, r * 0.25, '#0a061066'); ball(X, drop.x, drop.y, r, spin += drop.vx * dt * 0.05, 0.3, look.b); return; }
    const [x, y, k] = P(s.ball.x, s.ball.y, s.ball.z), g = P(s.ball.x, 0, s.ball.z), r = E.BALL * k * 0.86; oval(X, g[0] + 5 * k / S0, g[1], r * 0.95, r * 0.26, '#0a061080'); ball(X, x, y, r, sh ? spin : 0.35, sh ? sh.bend * sh.u * 2 : 0.3, look.b);
  }
  // Läuft es zu zäh, sinkt einmalig die Auflösung – aber nie mitten im Schuss
  function watch(ms) { slow = slow * 0.96 + ms * 0.04; if (slow > 24 && cap > 1 && !night) { cap = 1.25; slow = 12; if (dpr > 1.25) resize(); } }
  function preview(kind, it, g, q) {
    if (kind === 'ball') { oval(g, q / 2 + 8, q * 0.87, q * 0.3, q * 0.05, '#0a061066'); ball(g, q / 2, q / 2, q * 0.36, 0.35, 0.3, it); return; }
    const h = g.createRadialGradient(q / 2, q * 0.5, 5, q / 2, q * 0.5, q * 0.62); h.addColorStop(0, shade(it.a, 0.35)); h.addColorStop(1, shade(it.a, -0.45)); circ(g, q / 2, q / 2, q * 0.46, h); man(g, q / 2, q * 0.94, q * 0.86, { ...it.wear, back: 1, name: 'RAUSCH' });
  }
  root.TR_STAGE = { SCENES, BALLS, init, setLook, resize, render, event, rayTo, toScreen, watch, preview };
})(globalThis);
