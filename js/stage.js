/* TORRAUSCH – Bühne: setzt die gemalte Welt zusammen und bewegt sie. Rechnet in Punkten eines Bildschirms von rund 390 x 620. */
(function (root) {
  'use strict';
  const { TAU, SIGN, INK, TINT, PLACES, lerp, cl, rng, shade, circ, oval, rect, poly, line, lg, glow, text, man, guest, disc, ball } = root.TR_WORLD, E = root.TR_ENGINE, G = E.GOAL;

  const SCENES = [   // Outfits der Spielfigur; die Kennungen stammen noch aus alten Spielständen
    { id: 'keller', name: 'Rotes Trikot', text: 'Rücken frei für die 18.', price: 0, a: '#ff4a62', wear: { shirt: '#d92b3a', ink: '#ffffff', leg: '#23222e', side: '#ffffff', tee: 1, cap: null, skin: '#c98d62', hair: '#2a1a12' } },
    { id: 'halle', name: 'Trainingsanzug', text: 'Knallblau, knistert beim Laufen.', price: 80, a: '#4ea6ff', wear: { shirt: '#2467d6', ink: '#ffffff', leg: '#2467d6', side: '#ffffff', cap: '#ffffff', skin: '#e2b48c', hair: '#5a3a20' } },
    { id: 'morgen', name: 'Hawaiihemd', text: 'Urlaub seit Freitag.', price: 200, a: '#ff9f3d', wear: { shirt: '#f0802b', dots: '#ffe9a8', ink: '#5a1f10', leg: '#efe3cb', tee: 1, skin: '#7a4b31', hair: '#140d0a' } },
    { id: 'leder', name: 'Lederjacke', text: 'Knarzt bei jedem Schuss.', price: 150, a: '#ff6a5a', wear: { shirt: '#1d1a26', ink: '#ffc53d', leg: '#2b4a7a', cap: null, skin: '#d79a70', hair: '#14100c' } },
    { id: 'anzug', name: 'Weißer Anzug', text: 'Bleibt genau bis Mitternacht weiß.', price: 300, a: '#ffe0a8', wear: { shirt: '#f4efe6', ink: '#a8762a', leg: '#e8e0d2', skin: '#8d583b', hair: '#140d0a' } },
    { id: 'tiger', name: 'Tigerhemd', text: 'Leise ist anders.', price: 480, a: '#ffb02e', wear: { shirt: '#ffa81f', dots: '#1d1408', ink: '#1d1408', leg: '#1d1a26', side: '#ffa81f', tee: 1, skin: '#efc29c', hair: '#c9a24a' } },
    { id: 'glitzer', name: 'Glitzeranzug', text: 'Die Discokugel ist neidisch.', level: 8, a: '#d9a8ff', wear: { shirt: '#9a5cff', dots: '#f6e8ff', ink: '#ffffff', leg: '#7a3fe0', side: '#f6e8ff', cap: '#f6e8ff', skin: '#7a4b31', hair: '#140d0a' } },
    { id: 'saeure', name: 'Neonweste', text: 'Nachts von überall zu sehen.', price: 380, a: '#8dea3f', wear: { shirt: '#b6ec28', stripe: '#eef4f7', ink: '#17111d', leg: '#2b2a3c', side: '#b6ec28', vest: 1, cap: '#17111d', skin: '#a86b46', hair: '#1c120d' } },
  ];
  const BALLS = [
    { id: 'klassik', name: 'Klassiker', text: 'Weiß, schwarz, abgewetzt.', price: 0, base: '#f4f1ea', patch: '#26221f', metal: 0 },
    { id: 'asphalt', name: 'Asphalt', text: 'Hat schon jede Einfahrt gesehen.', price: 60, base: '#4a4a55', patch: '#ef5a35', metal: 0 },
    { id: 'kirsche', name: 'Kirsche', text: 'Rot wie die Augen am Montag.', price: 90, base: '#e5304a', patch: '#3a0a16', metal: 0 },
    { id: 'nacht', name: 'Nachtblau', text: 'Kaum zu sehen, gut zu treffen.', price: 130, base: '#3a4fd0', patch: '#d5e2ff', metal: 0 },
    { id: 'disco', name: 'Discokugel', text: 'Hat sich von der Decke gelöst.', level: 2, base: '#dfe6ff', patch: '#ff4f9a', metal: 1, glow: '#ff9fd0' },
    { id: 'neon', name: 'Knicklicht', text: 'Leuchtet bis zum Morgen.', price: 320, base: '#c6ff3d', patch: '#1c2a08', metal: 0, glow: '#b6ff3a' },
    { id: 'holo', name: 'Hologramm', text: 'Jede Sekunde eine andere Farbe.', level: 10, base: '#9affea', patch: '#ffffff', metal: 1, glow: '#b9a8ff', hue: 1 },
    { id: 'chrom', name: 'Chrom', text: 'Spiegelt alles, auch dich.', price: 220, base: '#d2dbe6', patch: '#7f8da6', metal: 1 },
    { id: 'gold', name: 'Goldrand', text: 'Zu teuer für diesen Laden.', price: 420, base: '#eebf42', patch: '#7a4f0c', metal: 1 },
  ];

  /* Ballspuren, Torlicht und Treffereffekte. cols fehlt = Farbe des Rauschs, hue = wandert durch den Regenbogen */
  const TRAILS = [
    { id: 'rausch', name: 'Rausch', text: 'Färbt sich mit dem, was wirkt.', price: 0 },
    { id: 'feuer', name: 'Feuer', text: 'Brennt bis ins Netz.', price: 90, cols: ['#fff1b0', '#ffc53d', '#ff7a1a', '#e5383b'] },
    { id: 'eis', name: 'Eis', text: 'Kalt wie die Warteschlange.', price: 90, cols: ['#ffffff', '#bfeaff', '#5cbcf2'] },
    { id: 'sterne', name: 'Sternenstaub', text: 'Funkelt hinterher.', price: 170, cols: ['#fff6d0', '#ffd93b'], star: 1 },
    { id: 'laser', name: 'Laser', text: 'Ein Strich, schnurgerade.', level: 4, cols: ['#7dffb0'], beam: 1 },
    { id: 'regenbogen', name: 'Regenbogen', text: 'Alle Farben auf einmal.', price: 260, cols: ['#ff4a62', '#ff9f2e', '#ffd93b', '#4fc46a', '#38a5f0', '#a86bff'] },
  ];
  const GOALS = [
    { id: 'rausch', name: 'Rausch', text: 'Färbt sich mit dem, was wirkt.', price: 0 },
    { id: 'eisblau', name: 'Eisblau', text: 'Kühl und klar.', price: 80, col: '#4ec8ff' },
    { id: 'pink', name: 'Pink', text: 'Wie das Schild über der Bar.', price: 80, col: '#ff4fc0' },
    { id: 'giftgruen', name: 'Giftgrün', text: 'Zieht Blicke an.', price: 120, col: '#8dff3f' },
    { id: 'goldtor', name: 'Gold', text: 'Passt zu den Ecken.', price: 240, col: '#ffc53d' },
    { id: 'bunt', name: 'Farbwechsler', text: 'Läuft einmal durch alle Farben.', level: 7, hue: 1, col: '#ff6ad5' },
  ];
  const JUBEL = [
    { id: 'konfetti', name: 'Konfetti', text: 'Der Klassiker.', price: 0 },
    { id: 'herzen', name: 'Herzen', text: 'Alle haben sich lieb.', price: 110, cols: ['#ff4f7d', '#ffb0cb'], shape: 'heart' },
    { id: 'sterne', name: 'Sterne', text: 'Kurz vor dem Umfallen.', price: 110, cols: ['#ffd93b', '#fff6d0'], shape: 'star' },
    { id: 'scheine', name: 'Geldregen', text: 'Morgen fehlt es.', price: 220, cols: ['#58b95c', '#a8e0a0'], shape: 'note' },
    { id: 'blitze', name: 'Blitze', text: 'Schlägt ein.', level: 9, cols: ['#cfe8ff', '#8a9bff'], shape: 'bolt' },
  ];

  const S0 = 195, FAR = { 11: 0.435, 16: 0.4, 20: 0.35, 25: 0.3 }, FMIN = 0.75;   // Punkte je Meter am Ball; Maßstab an der Torlinie je Entfernung
  let gs = 0.4, f = 1, gyNow = 440;   // gs = Maßstab jetzt, f = Größe der Welt gegenüber 16 Metern
  let cv, X, W = 390, H = 844, sc = 1, dpr = 1, cap = 2, cx = 195, by = 675, gy = 440, hor = 266, camY = 2.23, V = {};
  let look = { s: SCENES[0], b: BALLS[0], trail: TRAILS[0], goal: GOALS[0], jubel: JUBEL[0] }, lvl = 1, baked = [], sprites = {}, order = [0], at = 0, night = null, place = 0, old = -1, fade = 0;
  let jets = [], parts = [], waves = [], tail = [], kick = 0, rip = null, cheer = 0, shake = 0, run = 0, spin = 0.35, drop = null, slow = 0, born = new Map(), mood = 'shot', force = 0, count = 8;
  const scaleAt = (z) => S0 / (1 + (1 / gs - 1) * Math.abs(z) / G.dist);
  const zoomTo = (v) => { gs = v; f = gs / 0.4; gyNow = hor + camY * S0 * gs; };
  // Alles hinter der Torlinie wird für 16 Meter gemalt und um den Fluchtpunkt skaliert, so gleitet die Kamera ohne Neuzeichnen
  const world = () => { X.save(); X.translate(cx, hor); X.scale(f, f); X.translate(-cx, -hor); };
  const P0 = (x, y, z) => { const q = S0 / (1 + 1.5 * z / G.dist); return [cx + x * q, hor + (camY - y) * q, q]; };
  const P = (x, y, z) => { const s = scaleAt(z); return [cx + x * s, hor + (camY - y) * s, s]; };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'), z = dpr * sc; c.width = Math.max(1, Math.ceil(w * z)); c.height = Math.max(1, Math.ceil(h * z)); const x = c.getContext('2d'); x.scale(z, z); x.lineJoin = x.lineCap = 'round'; draw(x); return { c, w, h }; };
  const stamp = (s, x, y, k = 1, ky = k) => X.drawImage(s.c, x, y, s.w * k, s.h * ky);
  const sprite = (id, w, h, draw) => sprites[id] || (sprites[id] = canvas(w, h, draw));

  function init(el) { cv = el; X = cv.getContext('2d', { alpha: false }); resize(); }
  function setLook(s, b, trail, goal, jubel, level) { look = { s, b, trail, goal, jubel }; lvl = level; }
  const open = () => PLACES.map((_, i) => i).filter((i) => !PLACES[i].level || lvl >= PLACES[i].level);
  function resize() {
    const w = innerWidth, h = innerHeight; if (!w || !h || !cv) return;
    sc = Math.min(w / 390, h / 620); W = w / sc; H = h / sc; dpr = Math.min(cap, devicePixelRatio || 1, Math.sqrt(2.6e6 / (w * h)));
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cx = W / 2; by = H * 0.8; gy = H * 0.5 + 18; camY = (by + 26 - gy) / (0.6 * S0); hor = by + 26 - camY * S0; zoomTo(gs); const WW = W / FMIN + 24, TM = hor / FMIN - hor + 12; V = { W: WW, H: hor + (H - hor) / FMIN + 12, cx: WW / 2, gy, hor, TM };
    baked = []; sprites = {}; old = -1; fade = 0; count = Math.min(34, Math.ceil(W / FMIN / 42) + 1); bake(place);
  }
  const toScreen = (x, y, z) => { const p = P(x, y, z); return { x: p[0] * sc, y: p[1] * sc }; };
  const rayTo = (px, py, z) => { const s = scaleAt(z); return { x: (px / sc - cx) / s, y: camY - (py / sc - hor) / s }; };

  /* ---------- Vorab malen: der nächste Ort entsteht, während der Ball ruht ---------- */
  function bake(i) {
    if (baked[i]) return; const pl = PLACES[i], WW = V.W, TM = V.TM;
    const bg = canvas(WW, TM + V.H, (c) => {
      c.save(); c.translate(0, TM); pl.paint(c, V, rng(i + 3)); c.globalAlpha = 1; const q = (x, z) => { const p = P0(x, 0, z); return [p[0] - cx + WW / 2, p[1]]; };
      line(c, 3, '#fffaf0d8', 0, gy, WW, gy); line(c, 2.6, '#fffaf0a8', ...q(-3.1, 8), ...q(-3.1, 5.6), ...q(3.1, 5.6), ...q(3.1, 8));
      rect(c, 0, -TM, WW, TM + V.H, lg(c, 0, -TM, 0, V.H, '#0c0420a0', '#1206283c', '#0c04205c')); c.restore();   // Nachtlicht: dunkler, damit Strahler und Laser wirken
      const z = dpr * sc; c.drawImage(c.canvas, 0, Math.ceil((TM + 1) * z), c.canvas.width, 1, 0, 0, WW, TM + 2);   // Himmel oder Decke nach oben verlängern
    });
    const fans = [0, 1, 2, 3, 4, 5, 6, 7].map((j) => { const f = { ...guest(i * 3 + j), air: 1 }; return [['', 'hold', 'dance', '', 'up', '', 'smoke', 'dance'][j], 'up'].map((pose, up) => canvas(62, 76, (c) => man(c, 31, 122, 92, { ...f, pose, happy: up || j % 3 === 0, look: j % 2 ? 0.6 : -0.6, stick: ['#7dffb0', '#ff4f9a'][j % 2] }))); });
    const cast = pl.cast.map(([side, k]) => ({ side, s: canvas(110, 132, (c) => man(c, 44, 166, 138, { ...k, air: 1 })) }));
    const board = canvas(WW, 34, (c) => { const [a, b] = pl.board, W = WW, cx = WW / 2; rect(c, 0, 4, W, 28, a); for (let x = cx % 62 - 62, n = 0; x < W + 40; x += 31, n++) if (n % 2) poly(c, [x, 32, x + 15, 4, x + 30, 32], '#ffffff2e'); else { c.beginPath(); c.arc(x + 15, 32, 13, Math.PI, TAU); c.fillStyle = '#0000002e'; c.fill(); } for (const q of W > 700 ? [-2, -1, 0, 1, 2] : [-1, 0, 1]) { const s = q % 2 ? 'WIE LANG NOCH?' : 'TORRAUSCH', x = cx + q * 190; c.font = '20px ' + SIGN; const w = c.measureText(s).width / 2 + 10; rect(c, x - w, 6, w * 2, 24, q % 2 ? INK : b, 2); text(c, s, x, 19, 20, q % 2 ? b : INK); } rect(c, 0, 1, W, 4, lg(c, 0, 1, 0, 5, '#fffdf4', '#a89aa6')); });
    baked[i] = { bg, fans, cast, board };
  }
  const drop1 = (i) => { const b = baked[i]; if (!b) return; for (const q of [b.bg, b.board, ...b.fans.flat(), ...b.cast.map((c) => c.s)]) q.c.width = q.c.height = 1; baked[i] = null; };   // Speicher freigeben
  const scenery = (b) => stamp(b.bg, cx - V.W / 2, -V.TM), fence = (b) => stamp(b.board, cx - V.W / 2, gy - 40);

  /* ---------- Einzelteile ---------- */
  /* Tor mit Tiefe: Rückwand, Seiten und Dach aus Wabennetz. Alles in den Maßen von 16 Metern. */
  const corners = () => { const H1 = G.half + 0.03, a = P0(-H1, 0, 8), b = P0(H1, G.height + 0.03, 8), c = P0(-H1 + 0.06, 0, 9.7), d = P0(H1 - 0.06, 1.78, 9.7); return { l: a[0], r: b[0], t: b[1], bo: a[1], L: c[0], R: d[0], T: d[1], B: c[1] }; };
  function mesh(c, A, B, C, D, nx, ny, bend) {   // Waben zwischen vier Ecken: A oben links, B oben rechts, C unten rechts, D unten links
    const at = (u, v) => { u = cl(u, 0, 1); v = cl(v, 0, 1); const x = lerp(lerp(A[0], B[0], u), lerp(D[0], C[0], u), v), y = lerp(lerp(A[1], B[1], u), lerp(D[1], C[1], u), v), e = bend ? bend(x, y) : 0; return [x, y - e]; };
    c.beginPath(); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = (i + (j % 2) * 0.5) / nx, v = j / ny, p = at(u, v + 0.3 / ny), q = at(u, v + 0.7 / ny), l = at(u - 0.5 / nx, v + 1 / ny), m = at(u + 0.5 / nx, v + 1 / ny); c.moveTo(...p); c.lineTo(...q); c.moveTo(...l); c.lineTo(...q); c.lineTo(...m); } c.stroke();
  }
  function net(c, bend, k) {
    if (!bend) { c.beginPath(); c.moveTo(k.l, k.bo); c.lineTo(k.L, k.B); c.lineTo(k.R, k.B); c.lineTo(k.r, k.bo); c.closePath(); c.fillStyle = '#120a1a66'; c.fill(); rect(c, k.l, k.t, k.r - k.l, k.B - k.t, lg(c, 0, k.t, 0, k.B, '#120a1a30', '#120a1a78')); }
    c.lineWidth = 1; c.strokeStyle = '#fffaf05c'; mesh(c, [k.l, k.t], [k.r, k.t], [k.R, k.T], [k.L, k.T], 24, 5); for (const [a, b] of [[k.l, k.L], [k.r, k.R]]) mesh(c, [a, k.t], [b, k.T], [b, k.B], [a, k.bo], 2, 13);
    c.strokeStyle = '#fffaf094'; mesh(c, [k.L, k.T], [k.R, k.T], [k.R, k.B], [k.L, k.B], 20, 10, bend);
    c.lineJoin = 'round'; for (const [w, q] of [[4.4, '#2a2036'], [2.6, '#bdb2c8']]) { c.lineWidth = w; c.strokeStyle = q; c.beginPath(); c.moveTo(k.l, k.bo); c.lineTo(k.L, k.B); c.lineTo(k.R, k.B); c.lineTo(k.r, k.bo); c.moveTo(k.L, k.B); c.lineTo(k.L, k.T); c.lineTo(k.l, k.t); c.moveTo(k.R, k.B); c.lineTo(k.R, k.T); c.lineTo(k.r, k.t); c.stroke(); }
  }
  function goalFrame(multi, col, flash, t) {
    const k = corners(), w = 13, tube = (c) => {
      c.translate(30 - k.l, 30 - k.t); oval(c, k.l, k.bo + 2, 17, 4.5, '#0a061077'); oval(c, k.r, k.bo + 2, 17, 4.5, '#0a061077');
      c.lineJoin = 'round'; c.lineCap = 'butt'; c.strokeStyle = INK; c.lineWidth = w + 4; c.beginPath(); c.moveTo(k.l, k.bo + 1); c.lineTo(k.l, k.t); c.lineTo(k.r, k.t); c.lineTo(k.r, k.bo + 1); c.stroke();
      const col5 = ['#a99db8', '#ffffff', '#f6f0f8', '#c3b7cf', '#75688a']; for (const x of [k.l, k.r]) { rect(c, x - w / 2, k.t, w, k.bo - k.t, lg(c, x - w / 2, 0, x + w / 2, 0, ...col5)); rect(c, x - w / 2 - 2, k.bo - 15, w + 4, 15, lg(c, x - w / 2, 0, x + w / 2, 0, '#8a6a1c', '#ffe08a', '#e0a52c', '#7a4f0c'), 2); rect(c, x - w / 2 - 2, k.bo - 18, w + 4, 2.4, INK); }
      rect(c, k.l, k.t - w / 2, k.r - k.l, w, lg(c, 0, k.t - w / 2, 0, k.t + w / 2, ...col5)); for (const x of [k.l, k.r]) { rect(c, x - 12, k.t - 11, 24, 22, INK, 6); rect(c, x - 10, k.t - 9, 20, 18, lg(c, x - 10, k.t - 9, x + 10, k.t + 9, '#fff0b0', '#f2b632', '#9a660f'), 5); circ(c, x, k.t, 3.4, '#7a4f0c'); circ(c, x - 0.8, k.t - 0.8, 1.6, '#fff6d0'); }
    };
    stamp(sprite('frame', k.r - k.l + 60, k.bo - k.t + 46, tube), k.l - 30, k.t - 30);
    // Leuchtrohr an der Innenkante, färbt sich mit dem Rausch
    const i = w / 2 + 2.6, path = () => { X.beginPath(); X.moveTo(k.l + i, k.bo - 17); X.lineTo(k.l + i, k.t + i); X.lineTo(k.r - i, k.t + i); X.lineTo(k.r - i, k.bo - 17); X.stroke(); }, on = Math.min(1, 0.55 + multi * 0.06 + flash * 0.5); X.lineJoin = 'round'; X.lineCap = 'round'; X.strokeStyle = col; X.globalAlpha = 0.16 * on; X.lineWidth = 17; path(); X.globalAlpha = 0.34 * on; X.lineWidth = 8; path(); X.globalAlpha = 1; X.lineWidth = 3.4; path(); X.strokeStyle = shade(col, 0.72); X.lineWidth = 1.3; path();
    // Acht Lampen in der Latte zeigen den Multiplikator, bei Treffern läuft das Licht durch
    for (let j = 0; j < 8; j++) { const x = lerp(k.l + 32, k.r - 32, j / 7), run = flash > 0.1 && Math.floor(t * 18) % 4 === j % 4, lit = j < multi || run; circ(X, x, k.t, 6.2, INK); if (lit) { stamp(halo('#ffc53d'), x - 21, k.t - 21, 42 / 200); circ(X, x, k.t, 4.7, '#ffcf4a'); circ(X, x - 1.3, k.t - 1.4, 1.8, '#ffffff'); } else circ(X, x, k.t, 4.7, '#5a4d66'); }
  }
  /* ---------- Clublicht: Traverse, Strahler, Laser, Nebel, Bodenlicht, Gäste im Vordergrund ---------- */
  const TRUSS = 126, lights = () => PLACES[place].beams || ['#ff4f9a', '#38a5f0', '#ffb52e', '#8a5bff'];
  function rig(t, pulse, calm, multi, col) {
    const cols = lights(), n = 4, hot = calm ? 0 : pulse, gap = Math.min(108, W / 4 + 8);
    X.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const fa = cols[i % cols.length], q = sprite('beam' + fa, 130, 430, (c) => { c.fillStyle = lg(c, 0, 0, 0, 430, fa + '8c', fa + '22', fa + '00'); c.beginPath(); c.moveTo(60, 0); c.lineTo(70, 0); c.lineTo(128, 430); c.lineTo(2, 430); c.fill(); c.fillStyle = lg(c, 0, 0, 0, 300, '#ffffff50', '#ffffff00'); c.beginPath(); c.moveTo(63, 0); c.lineTo(67, 0); c.lineTo(82, 300); c.lineTo(48, 300); c.fill(); }); X.save(); X.translate(cx + (i - 1.5) * gap, TRUSS + 16); X.rotate(Math.sin(t * (0.55 + i * 0.12) + i * 2) * 0.6); X.globalAlpha = 0.6 + hot * 0.3; stamp(q, -65, 0); X.restore(); }
    // Laserfächer: mit jedem Multiplikator ein Strahl mehr
    const rays = multi ? 1 + Math.ceil(multi / 2) : 3; X.lineCap = 'butt';
    for (const m of [-1, 1]) { const x = cx + m * Math.min(W / 2 - 14, 205), y = TRUSS + 10; for (let i = 0; i < rays; i++) { const a = Math.PI / 2 + m * (0.04 + i * 0.11) + Math.sin(t * 0.9 + m) * 0.2, L = 480, ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L; const la = i % 2 ? cols[0] : col, gr = X.createLinearGradient(x, y, ex, ey); gr.addColorStop(0, la); gr.addColorStop(0.5, la + '90'); gr.addColorStop(1, la + '00'); X.strokeStyle = gr; X.globalAlpha = 0.14 + hot * 0.1; X.lineWidth = 5; X.beginPath(); X.moveTo(x, y); X.lineTo(ex, ey); X.stroke(); X.globalAlpha = 0.5 + hot * 0.3; X.lineWidth = 1.2; X.stroke(); } }
    X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1; X.lineCap = 'round';
    const truss = sprite('truss', V.W, 40, (c) => { rect(c, 0, 6, V.W, 4, '#3d3450'); rect(c, 0, 22, V.W, 3, '#2a2338'); for (let x = 0; x < V.W; x += 18) line(c, 1.6, '#3d3450', x, 8, x + 9, 23, x + 18, 8); }); stamp(truss, cx - V.W / 2, TRUSS - 14);
    for (let i = 0; i < n; i++) { const x = cx + (i - 1.5) * gap; X.save(); X.translate(x, TRUSS + 10); X.rotate(Math.sin(t * (0.55 + i * 0.12) + i * 2) * 0.6); rect(X, -8, -5, 16, 18, '#14101c', 4); circ(X, 0, 12, 6, shade(cols[i % cols.length], 0.55)); X.restore(); stamp(halo(cols[i % cols.length]), x - 30, TRUSS - 10, 0.3); }
  }
  function floorLight(t, beat, calm) {   // farbige Flächen auf dem Boden springen im Takt weiter
    const cols = lights(), b = Math.floor(beat), e = calm ? 0.4 : 1 - 0.65 * (beat % 1); X.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { const q = sprite('pool' + cols[i % cols.length], 200, 200, (c) => glow(c, 100, 100, 100, cols[i % cols.length], '90')), on = (i * 2 + b) % 5 < 2; X.globalAlpha = on ? 0.75 * e : 0.16; const x = cx + (i - 2) * 105, y = gyNow + 60 + (i % 2) * 90; X.drawImage(q.c, x - 110, y - 34, 220, 68); }
    X.globalAlpha = 0.2; const fog = sprite('fog', 200, 200, (c) => glow(c, 100, 100, 100, '#d9c8ff', '80')); for (let i = 0; i < 4; i++) { const x = ((i * 190 + t * (14 + i * 5)) % (W + 460)) - 230; X.drawImage(fog.c, x - 210, gyNow - 58 + (i % 2) * 34, 420, 110); }
    X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  }
  function front(beat, hype) {   // Hinterköpfe und Hände direkt vor der Kamera
    const cols = lights(); for (let k = 0; k < 2; k++) { const w = V.W, s = sprite('front' + k + cols[0], w, 130, (c) => { const R = rng(41 + k), f = k ? '#0b0613' : '#1a1028', rim = cols[k]; for (let x = k ? 8 : 34; x < w; x += 46 + R() * 22) { const mid = Math.abs(x - w / 2) < 78, z = 15 + R() * 3, y = (mid ? 92 : 60) + R() * 14 + k * 14; c.lineWidth = 8; if (!mid && R() < 0.6) { const ax = x + (R() < 0.5 ? -1 : 1) * 15; line(c, 9, rim + '66', ax, y + 30, ax + 3, y - 32); line(c, 7, f, ax + 1, y + 30, ax + 4, y - 31); circ(c, ax + 4, y - 34, 5.5, f); if (R() < 0.35) { rect(c, ax - 2, y - 52, 12, 19, '#0b0613', 2); rect(c, ax - 0.5, y - 50, 9, 15, '#cfe4ff', 1); glow(c, ax + 4, y - 42, 24, '#cfe4ff', '55'); } } circ(c, x, y - 1.6, z, rim + '88'); circ(c, x, y, z, f); oval(c, x, y + 42, 27, 30, f); } }); stamp(s, cx - w / 2, H - 92 - Math.abs(Math.sin(beat * Math.PI * 0.5 + k * 1.57)) * (5 + hype * 12)); }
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
    const g = b.type === 'guard', id = b.id % 3, h = b.top * s;
    if (b.type === 'boss') { stamp(halo('#ff3d3d'), x - h * 0.7, y - h * 1.15, h * 1.4 / 200); const d = sprite('boss', 190, 236, (c) => man(c, 95, 226, 208, { skin: '#d79a70', hair: '#14100c', st: 0, shades: 1, beard: 1, gold: 1, shirt: '#7a1020', leg: '#14100c', shoe: '#14100c', label: 'CHEF', pose: 'cross', mad: 1, wd: 1.55, wide: 1 })); stamp(d, x - 95 * h / 208, y - 226 * h / 208 - Math.abs(Math.sin(t * 4)) * 2, h / 208); }
    else if (g) { const d = sprite('guard' + id, 150, 230, (c) => man(c, 75, 222, 208, [{ skin: '#7a4b31', hair: '#140d0a', st: 4, beard: 1 }, { skin: '#d79a70', hair: '#2a1a12', st: 0, shades: 1 }, { skin: '#efc29c', hair: '#8a5a2a', st: 4, shades: 1 }].map((k) => ({ ...k, shirt: '#2f2d3d', leg: '#211f2b', shoe: '#17141d', label: 'SECURITY', pose: 'cross', mad: 1, wd: 1.24, wide: 1 }))[id])); stamp(d, x - 75 * h / 208, y - 222 * h / 208 - Math.abs(Math.sin(t * 2)) * 1.2, h / 208); }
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
  function burst(x, y, cols, n, v, shape) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * (0.25 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.45, c: cols[i % cols.length], s: shape, z: (shape ? 9 : 4) + Math.random() * 8, a: Math.random() * 6, t: 0, l: 0.6 + Math.random() * 0.6, k: i % 4 }); } if (parts.length > 220) parts.splice(0, parts.length - 220); }
  function event(e) {
    if (e.type === 'pull') { kick = 1; waves.push({ x: cx, y: gy - 90, t: 0, r: 330, c: TINT[e.kind] }); burst(cx, by - 80, ['#ffffff', TINT[e.kind]], 60, 340); cheer = 1; }
    if (e.type === 'hit') { const [x, y, s] = P(e.x, e.y, 8); kick = e.bull ? 1 : 0.6; cheer = 1; const ju = look.jubel; burst(x, y, DUST[e.kind].concat('#ffffff'), ju.shape ? 16 : e.bull ? 54 : 32, e.bull ? 330 : 240); if (ju.shape) burst(x, y, ju.cols, e.bull ? 26 : 15, e.bull ? 330 : 250, ju.shape); if (e.multiUp || e.boss) for (const m of [-1, 1]) jets.push({ x: cx + m * 150, t: 0 }); waves.push({ x, y, t: 0, r: e.bull ? 190 : 125, c: TINT[e.kind] }); rip = { x, y, t: 1 }; drop = { x, y, s, vx: (Math.random() - 0.5) * 50, vy: -60, floor: gyNow }; }
    if (e.type === 'miss') { const [x, y, s] = P(e.x, e.y, e.z), hard = e.why !== 'netz' && e.why !== 'vorbei', side = Math.sign(e.x) || 1; shake = hard ? 1 : 0.5; if (e.why === 'netz') rip = { x, y, t: 1 }; if (hard) burst(x, y, ['#fff3e0', '#cbbcd6'], 10, 130); drop = { x, y, s, vx: hard ? (Math.random() - 0.5) * 190 : side * (e.why === 'vorbei' ? 60 : 10), vy: hard ? -150 : -30, floor: P(0, 0, e.z)[1] }; }
  }

  /* ---------- Bild ---------- */
  function choose(s, t) {   // Alle drei Treffer ein neuer Ort, jede Nacht anders gemischt
    if (s !== night || order.length !== open().length) { night = s; if (s || order.length !== open().length) { const now = place; order = open(); if (!order.includes(now)) order[0] = now; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } order.splice(order.indexOf(now), 1); order.unshift(now); } }
    at = (s ? Math.floor(s.hits / 3) : Math.floor(t / 6)) % order.length; const next = order[at], soon = order[(at + 1) % order.length];
    if (next !== place && baked[next] && fade <= 0) { old = place; place = next; fade = 1; }
    still = s && (s.shot || s.wait > 0 || s.pull) ? 0 : still + 1; const todo = [next, soon].find((i) => !baked[i]); if (todo != null && still > 14 && fade <= 0) { baked.forEach((b, i) => { if (b && ![place, next, soon].includes(i)) drop1(i); }); bake(todo); still = 0; }
  }
  const HUES = ['#ff4f7d', '#ff8a3c', '#ffd93b', '#7dff6a', '#3de0d0', '#4ea6ff', '#9a6bff', '#ff4fd8'], mixHex = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('');
  const hueAt = (t) => { const q = Math.floor(t * 8) / 8 * 0.8 % 8, i = Math.floor(q); return mixHex(HUES[i], HUES[(i + 1) % 8], Math.round((q - i) * 10) / 10); };
  let beatNow = 0, still = 0;
  function render(dt, t, s, pulse, calm, dim) {
    if (!cv || !W) return; const play = !!s; choose(s, t); if (!baked[place]) bake(place); const want0 = s ? FAR[s.dist] : 0.4; zoomTo(Math.abs(want0 - gs) < 0.0006 ? want0 : gs + (want0 - gs) * (1 - Math.exp(-dt * 9))); const b = baked[place]; beatNow += dt * 2.1;
    kick = Math.max(0, kick - dt * 2.4); cheer = Math.max(0, cheer - dt * 1.1); shake = Math.max(0, shake - dt * 3.4); fade = Math.max(0, fade - dt * 2.6);
    X.globalAlpha = 1; X.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0); X.lineCap = X.lineJoin = 'round';
    if (!calm && (kick > 0.05 || shake > 0)) { const z = 1.001 + kick * kick * 0.035 + shake * 0.03; X.translate(cx + Math.sin(shake * 26) * shake * 5, gyNow - 60); X.scale(z, z); X.translate(-cx, 60 - gyNow); }
    let strong = 'shot'; if (s) for (const k of E.SUBSTANCES) if (s.fx[k] > s.fx[strong]) strong = k; const neonCol = look.goal.hue ? hueAt(t) : look.goal.col || (s && s.fx[strong] > 0.1 ? TINT[strong] : look.s.a); if (look.b.hue) look.b.base = hueAt(t);
    world(); scenery(b);
    crowd(b, t, beatNow); fence(b); rig(t, pulse, calm, play ? s.multi : 0, neonCol);
    if (fade > 0 && baked[old]) { X.globalAlpha = fade; scenery(baked[old]); fence(baked[old]); X.globalAlpha = 1; }

    // Stimmung: das stärkste Mittel färbt den Bildrand
    let top = 'shot'; if (s) for (const k of E.SUBSTANCES) if (s.fx[k] > s.fx[top]) top = k; const want = s ? Math.min(1, s.fx[top] * 1.3) : 0; if (want > 0.1) mood = top; force += (want - force) * Math.min(1, dt * 4);
    const col = play && force > 0.1 ? TINT[mood] : look.s.a;

    const k = corners(), base = sprite('goal', k.r - k.l + 20, k.bo - k.t + 20, (c) => { c.translate(10 - k.l, 10 - k.t); net(c, null, k); }); if (rip) { rip.t -= dt * 1.7; if (rip.t <= 0) rip = null; }
    if (rip) { rect(X, k.l, k.t, k.r - k.l, k.B - k.t, '#120a1a50'); const rx = cx + (rip.x - cx) / f, ry = hor + (rip.y - hor) / f; net(X, (x, y) => Math.max(0, 1 - Math.hypot(x - rx, y - ry) / 84) * rip.t * 17 * Math.cos((1 - rip.t) * 14), k); } else stamp(base, k.l - 10, k.t - 10);
    X.restore(); floorLight(t, beatNow, calm);
    if (play) { X.strokeStyle = '#fffaf0d0'; X.lineWidth = 3; X.beginPath(); X.ellipse(cx, by + 28, 62, 16, 0, 0, TAU); X.stroke(); }

    const list = []; if (play) {
      for (const o of s.targets) if (!born.has(o.id)) born.set(o.id, t); if (born.size > 60) for (const k of born.keys()) { if (born.size < 30) break; born.delete(k); }
      for (const o of s.targets) target(o, t, 1 + 0.25 * s.fx.pill);
    }
    world(); goalFrame(play ? s.multi : 0, look.goal.hue ? hueAt(t) : look.goal.col || col, cheer, t); X.restore();
    for (const w of waves) { w.t += dt * 2.1; const q = 1 - Math.pow(1 - Math.min(1, w.t), 3); X.globalAlpha = Math.max(0, 1 - w.t) * (calm ? 0.4 : 0.95); circ(X, w.x, w.y, w.r * q + 10); X.lineWidth = 12 * (1 - w.t) + 1; X.strokeStyle = w.c; X.stroke(); X.lineWidth = 3; X.strokeStyle = '#ffffff'; X.stroke(); } X.globalAlpha = 1; waves = waves.filter((w) => w.t < 1);

    const veil = sprite('veil', W / 4, H / 4, (c) => { c.scale(0.25, 0.25); rect(c, 0, 0, W, 170, lg(c, 0, 0, 0, 170, '#120a1ab0', '#120a1a00')); const g = c.createRadialGradient(cx, H * 0.5, Math.min(W, H) * 0.5, cx, H * 0.5, Math.max(W, H) * 0.78); g.addColorStop(0, '#120a1a00'); g.addColorStop(1, '#120a1a90'); rect(c, 0, 0, W, H, g); }); X.drawImage(veil.c, -12, -12, W + 24, H + 24);

    // Ball und Hindernisse nach Tiefe
    const sh = s && s.shot, z = s ? s.ball.z : 0;
    if (play) {
      if (sh) { drop = null; spin -= dt * 15; const p = P(s.ball.x, s.ball.y, z); tail.unshift(p); if (tail.length > 13) tail.length = 13; } else if (tail.length) tail.splice(-2);
      if (drop && s.wait <= 0) drop = null;
      const near = (o) => !(sh ? z < o.z : !drop); for (const o of s.blocks) if (!near(o)) list.push(o);
      const back = s.blocks.filter(near); if ((sh || drop) && back.length) drawBall(s, sh, dt, col); back.sort((a, c) => c.z - a.z).forEach((o) => obstacle(o, t)); list.sort((a, c) => c.z - a.z).forEach((o) => obstacle(o, t));
      run += ((sh ? 1 : 0) - run) * Math.min(1, dt * (sh ? 16 : 5)); const jub = cheer > 0.15 && !sh;
      man(X, cx - 92 + run * 40, by + 38, 206, { ...player(), kick: sh ? Math.max(0, Math.sin(Math.min(1, sh.u * 3.2) * Math.PI)) : 0, pose: jub ? 'up' : '', hop: jub ? Math.abs(Math.sin(t * 9)) * 9 : Math.abs(Math.sin(beatNow * 1.57)) * 0.8, a: run * 0.06 });
      if (!((sh || drop) && back.length)) drawBall(s, sh, dt, col);
    } else {   // Menü: die Figur steht groß vor dem Tor
      const y = H * (H < 740 ? 0.53 : 0.605), h = H * (H < 740 ? 0.215 : 0.31), g = sprite('shade', 100, 30, (c) => { c.scale(1, 0.3); glow(c, 50, 50, 50, '#0a0610', 'a0'); }); stamp(g, cx - 24 - h * 0.36, y - h * 0.1, h * 0.0072); man(X, cx - 24, y, h, { ...player(), hop: Math.abs(Math.sin(beatNow * 1.57)) * 0.9, a: Math.sin(beatNow * 0.785) * 0.012 }); ball(X, cx + h * 0.21, y - h * 0.085, h * 0.1, 0.35 + Math.sin(t * 0.8) * 0.12, 0.3, look.b); drop = null; tail.length = 0;
    }

    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 480 * dt; const q = Math.min(1, Math.max(0, 1 - p.t / p.l) * 3); X.globalAlpha = q; if (p.s) { X.save(); X.translate(p.x, p.y); X.rotate(Math.sin(p.a + p.t * 4) * 0.5); shape(X, p.s, p.z, p.c); X.restore(); } else if (p.k === 0) stamp(halo(p.c), p.x - p.z * 2.4, p.y - p.z * 2.4, p.z * 4.8 / 200); else { X.save(); X.translate(p.x, p.y); X.rotate(p.a + p.t * 7); rect(X, -p.z / 2, -p.z / 4, p.z, p.z * 0.5 * Math.abs(Math.cos(p.a + p.t * 9)) + 1, p.c); X.restore(); } } X.globalAlpha = 1; parts = parts.filter((p) => p.t < p.l);
    for (const j of jets) { j.t += dt * 1.25; for (let i = 0; i < 7; i++) { const u = Math.min(1, j.t * 2.4) * (i + 1) / 7, z = 14 + u * 60 + j.t * 30; X.globalAlpha = Math.max(0, 1 - j.t) * 0.5; stamp(halo('#ffffff'), j.x - z + Math.sin(i * 3 + j.t * 9) * 6, gyNow - u * 260 - z, z * 2 / 200); } } X.globalAlpha = 1; jets = jets.filter((j) => j.t < 1);
    if (play) front(beatNow, cheer);
    if (force > 0.03) { const e = sprite('edge' + mood, 100, 180, (c) => { const g = c.createRadialGradient(50, 90, 26, 50, 90, 104); g.addColorStop(0, TINT[mood] + '00'); g.addColorStop(0.55, TINT[mood] + '18'); g.addColorStop(1, TINT[mood] + 'a0'); rect(c, 0, 0, 100, 180, g); }); X.globalAlpha = force * (0.62 + (calm ? 0 : pulse * 0.25)); X.drawImage(e.c, -20, -20, W + 40, H + 40); X.globalAlpha = 1; }
    if (s && s.body < 30) { X.globalAlpha = (1 - s.body / 30) * 0.35 * (0.7 + 0.3 * Math.sin(t * 6)); rect(X, -20, -20, W + 40, H + 40, '#7a0f1e'); X.globalAlpha = 1; }
    if (dim < 1) { X.globalAlpha = Math.min(1, 1 - dim); rect(X, -20, -20, W + 40, H + 40, '#120a1a'); X.globalAlpha = 1; }
  }
  function shape(c, s, z, f) {
    c.fillStyle = f; c.beginPath();
    if (s === 'heart') { c.moveTo(0, z * 0.5); c.bezierCurveTo(-z, -z * 0.2, -z * 0.45, -z * 0.8, 0, -z * 0.28); c.bezierCurveTo(z * 0.45, -z * 0.8, z, -z * 0.2, 0, z * 0.5); }
    else if (s === 'bolt') for (const [x, y] of [[0.15, -0.8], [-0.4, 0.1], [-0.05, 0.1], [-0.15, 0.8], [0.42, -0.15], [0.06, -0.15]]) c.lineTo(x * z, y * z);
    else if (s === 'note') { c.rect(-z * 0.8, -z * 0.4, z * 1.6, z * 0.8); c.fill(); c.beginPath(); c.fillStyle = '#1f5a2a'; c.arc(0, 0, z * 0.24, 0, TAU); }
    else for (let i = 0; i < 10; i++) { const q = (i % 2 ? 0.34 : 0.78) * z, a = i / 10 * TAU - Math.PI / 2; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    c.fill();
  }
  function drawBall(s, sh, dt, col) {
    const tr = look.trail, tone = (i) => tr.cols ? tr.cols[Math.min(tr.cols.length - 1, Math.floor(i / 13 * tr.cols.length))] : i < 4 ? '#ffffff' : col;
    if (tr.beam && tail.length > 1) { X.globalCompositeOperation = 'lighter'; for (const [w, al] of [[16, 0.25], [7, 0.5], [2.5, 1]]) { X.globalAlpha = al; X.strokeStyle = w < 3 ? '#ffffff' : tr.cols[0]; X.lineWidth = w; X.beginPath(); for (const p of tail) X.lineTo(p[0], p[1]); X.stroke(); } X.globalCompositeOperation = 'source-over'; }
    else tail.forEach((p, i) => { if (!i) return; const u = 1 - i / tail.length; X.globalAlpha = (tr.cols ? 0.75 : 0.5) * u; if (tr.star) { X.save(); X.translate(p[0], p[1]); X.rotate(i); shape(X, 'star', E.BALL * p[2] * (0.6 + u), tone(i)); X.restore(); } else circ(X, p[0], p[1], E.BALL * p[2] * (0.35 + 0.65 * u), tone(i)); }); X.globalAlpha = 1;
    if (drop && !sh) { drop.vy += 620 * dt; drop.x += drop.vx * dt; drop.y += drop.vy * dt; const r = E.BALL * drop.s * 0.95, f = drop.floor - r; if (drop.y > f) { drop.y = f; drop.vy *= -0.5; drop.vx *= 0.7; } oval(X, drop.x + 2, drop.floor + 1, r, r * 0.25, '#0a061066'); ball(X, drop.x, drop.y, r, spin += drop.vx * dt * 0.05, 0.3, look.b); return; }
    const [x, y, k] = P(s.ball.x, s.ball.y, s.ball.z), g = P(s.ball.x, 0, s.ball.z), r = E.BALL * k * 0.86; if (look.b.glow) stamp(halo(look.b.glow), x - r * 2.2, y - r * 2.2, r * 4.4 / 200); oval(X, g[0] + 5 * k / S0, g[1], r * 0.95, r * 0.26, '#0a061080'); ball(X, x, y, r, sh ? spin : 0.35, sh ? sh.bend * sh.u * 2 : 0.3, look.b);
  }
  // Läuft es zu zäh, sinkt einmalig die Auflösung – aber nie mitten im Schuss
  function watch(ms) { slow = slow * 0.96 + ms * 0.04; if (slow > 24 && cap > 1 && !night) { cap = 1.25; slow = 12; if (dpr > 1.25) resize(); } }
  function preview(kind, it, g, q) {
    if (kind === 'ball') { if (it.glow) glow(g, q / 2, q / 2, q / 2, it.glow, '90'); oval(g, q / 2 + 8, q * 0.87, q * 0.3, q * 0.05, '#0a061066'); ball(g, q / 2, q / 2, q * 0.36, 0.35, 0.3, it); return; }
    if (kind === 'trail') { const cs = it.cols || ['#ffffff', '#ff9f2e', '#ff4f9a']; if (it.beam) for (const [w, a] of [[26, '40'], [12, '90'], [4, 'ff']]) line(g, w, (w < 5 ? '#ffffff' : cs[0]) + a, q * 0.16, q * 0.84, q * 0.66, q * 0.34); else for (let i = 12; i > 0; i--) { const u = 1 - i / 13, x = q * (0.68 - i * 0.042), y = q * (0.32 + i * 0.042), f = cs[Math.min(cs.length - 1, Math.floor(i / 13 * cs.length))]; g.globalAlpha = 0.3 + u * 0.7; if (it.star) { g.save(); g.translate(x, y); g.rotate(i); shape(g, 'star', 9 + u * 18, f); g.restore(); } else circ(g, x, y, 6 + u * 21, f); } g.globalAlpha = 1; ball(g, q * 0.7, q * 0.3, 32, 0.35, 0.3, BALLS[0]); return; }
    if (kind === 'goal') { const f = it.col || '#ff4a62', p = () => { g.beginPath(); g.moveTo(46, 180); g.lineTo(46, 74); g.lineTo(q - 46, 74); g.lineTo(q - 46, 180); g.stroke(); }; g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = '#e9e2f0'; g.lineWidth = 16; g.beginPath(); g.moveTo(32, 184); g.lineTo(32, 60); g.lineTo(q - 32, 60); g.lineTo(q - 32, 184); g.stroke(); g.strokeStyle = it.hue || !it.col ? lg(g, 46, 0, q - 46, 0, ...(it.hue ? HUES : ['#ff9f2e', '#ff4f9a', '#4fc46a', '#ffd93b'])) : f; for (const [w, a] of [[24, 0.2], [12, 0.45], [5, 1]]) { g.globalAlpha = a; g.lineWidth = w; p(); } g.globalAlpha = 1; for (const x of [32, q - 32]) { rect(g, x - 13, 47, 26, 24, '#e0a52c', 6); rect(g, x - 11, 172, 22, 16, '#e0a52c', 3); } return; }
    if (kind === 'jubel') { const R = rng(8), cs = it.cols || ['#ff4f9a', '#ffd93b', '#38a5f0', '#4fc46a']; for (let i = 0; i < 24; i++) { const a = i * 2.4, d = 14 + Math.sqrt(i) * 19; g.save(); g.translate(q / 2 + Math.cos(a) * d, q / 2 + Math.sin(a) * d); g.rotate((R() - 0.5) * 1.2); if (it.shape) shape(g, it.shape, 15 + R() * 9, cs[i % cs.length]); else rect(g, -9, -4.5, 18, 9, cs[i % cs.length]); g.restore(); } return; }
    const h = g.createRadialGradient(q / 2, q * 0.5, 5, q / 2, q * 0.5, q * 0.62); h.addColorStop(0, shade(it.a, 0.35)); h.addColorStop(1, shade(it.a, -0.45)); circ(g, q / 2, q / 2, q * 0.46, h); man(g, q / 2, q * 0.94, q * 0.86, { ...it.wear, back: 1, name: 'RAUSCH' });
  }
  root.TR_STAGE = { SCENES, BALLS, TRAILS, GOALS, JUBEL, PLACES, init, setLook, resize, render, event, rayTo, toScreen, watch, preview };
})(globalThis);
