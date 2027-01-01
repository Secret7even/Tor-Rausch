/* TOR-RAUSCH – Bühne: setzt die gemalte Welt zusammen und bewegt sie. Rechnet in Punkten eines Bildschirms von rund 390 x 620. */
(function (root) {
  'use strict';
  const { TAU, PROPS, SIGN, GRAF, GELB, INK, hazard, splat, logo, pole, TINT, PLACES, lerp, cl, rng, shade, circ, oval, rect, poly, line, lg, glow, text, man, guest, disc, ball } = root.TR_WORLD, E = root.TR_ENGINE, G = E.GOAL;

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
    { id: 'rausch', name: 'Signalgelb', text: 'Das Original vom Platz.', price: 0, col: GELB },
    { id: 'eisblau', name: 'Eisblau', text: 'Kühl, wie der Morgen danach.', price: 80, col: '#4ec8ff' },
    { id: 'pink', name: 'Pink', text: 'Jemand hatte noch eine Dose übrig.', price: 80, col: '#ff4fc0' },
    { id: 'giftgruen', name: 'Giftgrün', text: 'Zieht Blicke an.', price: 120, col: '#8dff3f' },
    { id: 'goldtor', name: 'Gold', text: 'Blattgold, schon etwas abgeplatzt.', price: 240, col: '#d9a23a' },
    { id: 'bunt', name: 'Farbwechsler', text: 'Wechselt langsam durch alle Farben.', level: 7, hue: 1, col: '#ff6ad5' },
  ];
  const JUBEL = [
    { id: 'konfetti', name: 'Konfetti', text: 'Der Klassiker.', price: 0 },
    { id: 'herzen', name: 'Herzen', text: 'Alle haben sich lieb.', price: 110, cols: ['#ff4f7d', '#ffb0cb'], shape: 'heart' },
    { id: 'sterne', name: 'Sterne', text: 'Kurz vor dem Umfallen.', price: 110, cols: ['#ffd93b', '#fff6d0'], shape: 'star' },
    { id: 'scheine', name: 'Geldregen', text: 'Morgen fehlt es.', price: 220, cols: ['#58b95c', '#a8e0a0'], shape: 'note' },
    { id: 'blitze', name: 'Blitze', text: 'Schlägt ein.', level: 9, cols: ['#cfe8ff', '#8a9bff'], shape: 'bolt' },
  ];

  const S0 = 160, M0 = 78, FAR = { 11: 0.375, 16: 0.34, 20: 0.305, 25: 0.27, 35: 0.22, 50: 0.17 }, MENU = 0.4, FMIN = 0.55, FMINF = 0.34, DENS = 0.8, DENSF = 0.46, WEIT = 100;   // Punkte je Meter am Ball; Maßstab an der Torlinie je Entfernung
  let gs = 0.4, f = 1, gyNow = 440;   // gs = Maßstab jetzt, f = Größe der Welt gegenüber 16 Metern
  let cv, X, W = 390, H = 844, sc = 1, dpr = 1, cap = 2, cx = 195, by = 675, gy = 440, hor = 266, camY = 2.23, V = {}, VF = {}, dens = 1;   // VF = Maße der weiten Ansicht für Fernschüsse, dens = Auflösung beim Vorabmalen
  let look = { s: SCENES[0], b: BALLS[0], trail: TRAILS[0], goal: GOALS[0], jubel: JUBEL[0] }, lvl = 1, baked = [], sprites = {}, order = [0], at = 0, night = null, place = 0, old = -1, fade = 0;
  let booms = [], push = 0, glitch = 0, flash = 0, parts = [], waves = [], tail = [], kick = 0, rip = null, cheer = 0, shake = 0, run = 0, spin = 0.35, drop = null, slow = 0, born = new Map(), mood = 'shot', force = 0;
  const scaleAt = (z) => S0 / (1 + (1 / gs - 1) * Math.abs(z) / G.dist);
  const zoomTo = (v) => { gs = v; f = gs * S0 / M0; gyNow = hor + camY * S0 * gs; };
  // Alles hinter der Torlinie wird für 16 Meter gemalt und um den Fluchtpunkt skaliert, so gleitet die Kamera ohne Neuzeichnen
  const world = () => { X.save(); X.translate(cx, hor); X.scale(f, f); X.translate(-cx, -hor); };
  const P0 = (x, y, z) => { const q = 2.5 * M0 / (1 + 1.5 * z / G.dist); return [cx + x * q, hor + (camY - y) * q, q]; };
  const P = (x, y, z) => { const s = scaleAt(z); return [cx + x * s, hor + (camY - y) * s, s]; };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'), z = dpr * sc * dens; c.width = Math.max(1, Math.ceil(w * z)); c.height = Math.max(1, Math.ceil(h * z)); const x = c.getContext('2d'); x.scale(z, z); x.lineJoin = x.lineCap = 'round'; draw(x); return { c, w, h }; };
  // Schwarzer Umriss wie bei gesprühten Figuren
  const shadowOf = (x, src) => { x.globalCompositeOperation = 'copy'; x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = INK; x.fillRect(0, 0, x.canvas.width, x.canvas.height); x.globalCompositeOperation = 'source-over'; };
  const inked = (w, h, draw, o = 2) => { const a = canvas(w, h, draw), b = canvas(w, h, () => {}), x = b.c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); shadowOf(x, a.c); return canvas(w, h, (c) => { for (let i = 0; i < 10; i++) c.drawImage(b.c, Math.cos(i * 0.628) * o, Math.sin(i * 0.628) * o, b.c.width / dpr / sc / dens, b.c.height / dpr / sc / dens); c.drawImage(a.c, 0, 0, a.c.width / dpr / sc / dens, a.c.height / dpr / sc / dens); }); };
  let pa = null, pb = null;
  function live(x, y, h, k, o = 2.2, lit = 0) {   // dasselbe für bewegte Figuren, jedes Bild neu; lit = harte Schatten vom Flutlicht
    const z = dpr * sc, w = h * 1.15, q = h * 1.34; if (!pa || pa.canvas.width < w * z || pa.canvas.height < q * z) [pa, pb] = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = Math.ceil(w * z); c.height = Math.ceil(q * z); return c.getContext('2d'); });
    pa.setTransform(1, 0, 0, 1, 0, 0); pa.clearRect(0, 0, pa.canvas.width, pa.canvas.height); pa.scale(z, z); man(pa, w / 2, q - 8, h, { ...k, air: 1 }); pb.setTransform(1, 0, 0, 1, 0, 0); shadowOf(pb, pa.canvas); const a = pa.canvas.width / z, b = pa.canvas.height / z, x0 = -w / 2, y0 = 8 - q;
    if (lit) for (const m of [-1, 1]) { X.save(); X.translate(x, y); X.transform(1, 0, m * 1.1, -0.3, 0, 0); X.globalAlpha = 0.26; X.drawImage(pb.canvas, x0, y0, a, b); X.restore(); } else oval(X, x, y, h * 0.2, h * 0.04, '#00000080');
    X.globalAlpha = 1; for (let i = 0; i < 8; i++) X.drawImage(pb.canvas, x + x0 + Math.cos(i * 0.785) * o, y + y0 + Math.sin(i * 0.785) * o, a, b); X.drawImage(pa.canvas, x + x0, y + y0, a, b);
  }
  // Figur in Ruhe: einmal malen, dann nur noch stempeln
  function ruhig(id, x, y, h, k, o = 2.2) {
    const w = h * 1.15, q = h * 1.34, s = sprites[id] || (sprites[id] = inked(w, q, (c) => man(c, w / 2, q - 8, h, { ...k, air: 1 }), o)), d = sprites[id + '-s'] || (sprites[id + '-s'] = canvas(w, q, (c) => { c.drawImage(s.c, 0, 0, w, q); c.globalCompositeOperation = 'source-in'; rect(c, 0, 0, w, q, INK); }));
    for (const m of [-1, 1]) { X.save(); X.translate(x, y); X.transform(1, 0, m * 1.1, -0.3, 0, 0); X.globalAlpha = 0.26; X.drawImage(d.c, -w / 2, 8 - q, w, q); X.restore(); } X.globalAlpha = 1; X.drawImage(s.c, x - w / 2, y + 8 - q, w, q);
  }
  const stamp = (s, x, y, k = 1, ky = k) => X.drawImage(s.c, x, y, s.w * k, s.h * ky);
  const sprite = (id, w, h, draw) => sprites[id] || (sprites[id] = canvas(w, h, draw));

  function init(el) { cv = el; X = cv.getContext('2d', { alpha: false }); resize(); }
  function setLook(s, b, trail, goal, jubel, level) { look = { s, b, trail, goal, jubel }; lvl = level; }
  const open = () => PLACES.map((_, i) => i).filter((i) => !PLACES[i].level || lvl >= PLACES[i].level);
  function resize() {
    const w = innerWidth, h = innerHeight; if (!w || !h || !cv) return;
    sc = Math.min(w / 390, h / 620); W = w / sc; H = h / sc; dpr = Math.min(cap, devicePixelRatio || 1, Math.sqrt(2.6e6 / (w * h)));
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cx = W / 2; by = H * 0.8; gy = H * 0.52 + 20; camY = (by + 26 - gy) / (S0 - M0); hor = by + 26 - camY * S0; zoomTo(gs); const view = (q) => { const WW = W / q + 24; return { W: WW, H: hor + (H - hor) / q + 12, cx: WW / 2, gy, hor, TM: hor / q - hor + 12, n: Math.min(60, Math.ceil(W / q / 42) + 1) }; }; V = view(FMIN); VF = view(FMINF);
    baked = []; sprites = {}; pa = null; old = -1; fade = 0; bake(place);
  }
  const toScreen = (x, y, z) => { const p = P(x, y, z); return { x: p[0] * sc, y: p[1] * sc }; };
  const rayTo = (px, py, z) => { const s = scaleAt(z); return { x: (px / sc - cx) / s, y: camY - (py / sc - hor) / s }; };

  /* ---------- Vorab malen: der nächste Ort entsteht, während der Ball ruht ---------- */
  function bake(key) {   // ab WEIT: derselbe Ort in der weiten Ansicht
    if (baked[key]) return; const i = key % WEIT, v = key < WEIT ? V : VF, pl = PLACES[i], WW = v.W, TM = v.TM; dens = key < WEIT ? DENS : DENSF;
    const bg = canvas(WW, TM + v.H, (c) => {
      c.save(); c.translate(0, TM); pl.paint(c, v, rng(i + 3)); c.globalAlpha = 1; const mid = WW / 2;
      const dark = c.createRadialGradient(mid, gy - 110, 200, mid, gy - 110, 720); dark.addColorStop(0, '#00000000'); dark.addColorStop(0.4, '#00000018'); dark.addColorStop(1, '#00000080'); rect(c, 0, -TM, WW, gy + TM, dark); c.globalCompositeOperation = 'multiply'; rect(c, 0, -TM, WW, TM + v.H, pl.licht); c.globalCompositeOperation = 'source-over';
      // Strahler am Boden: farbiges Licht wandert die Wand hoch
      c.save(); c.globalCompositeOperation = 'lighter'; for (const m of [-1, 1]) for (const q of [252, 366, 490, 640]) { const x = mid + m * q; c.fillStyle = lg(c, 0, gy - 20, 0, gy - 285, pl.akzent + '78', pl.akzent + '30', pl.akzent + '00'); c.beginPath(); c.moveTo(x - 10, gy - 14); c.lineTo(x + 10, gy - 14); c.lineTo(x + 58, gy - 285); c.lineTo(x - 58, gy - 285); c.fill(); c.fillStyle = lg(c, 0, gy - 20, 0, gy - 210, pl.akzent + '50', pl.akzent + '00'); c.beginPath(); c.moveTo(x - 6, gy - 14); c.lineTo(x + 6, gy - 14); c.lineTo(x + 30, gy - 210); c.lineTo(x - 30, gy - 210); c.fill(); } c.restore();
      // Flutlicht: zwei Masten, harte Kegel auf Tor und Platz
      for (const m of [-1, 1]) { const x = mid + m * 196, y = gy - 296; c.save(); c.globalCompositeOperation = 'lighter'; for (const [k, al] of [[1, '1e'], [0.6, '24']]) { c.fillStyle = lg(c, x, y, mid - m * 20, gy + 120, pl.licht + al, pl.licht + '00'); c.beginPath(); c.moveTo(x - 16, y + 8); c.lineTo(x + 16, y + 8); c.lineTo(mid - m * 30 + 190 * k, gy + 130); c.lineTo(mid - m * 30 - 190 * k, gy + 130); c.fill(); } c.restore(); pole(c, x + m * 6, y, 5, gy - y, '#4a4a4d'); rect(c, x - 23, y - 17, 46, 31, INK, 2); for (let a = 0; a < 3; a++) for (let q = 0; q < 2; q++) { rect(c, x - 20 + a * 14, y - 14 + q * 13, 12, 11, '#fffbe8', 2); rect(c, x - 20 + a * 14, y - 9 + q * 13, 12, 1, '#c9c2a4'); } c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y, 74, pl.licht, '78'); c.restore(); }
      c.restore(); const z = dpr * sc * dens; c.drawImage(c.canvas, 0, Math.ceil((TM + 1) * z), c.canvas.width, 1, 0, 0, WW, TM + 2);   // Himmel oder Decke nach oben verlängern
    });
    const fans = [0, 1, 2, 3, 4, 5, 6, 7].map((j) => { const f = { ...guest(i * 3 + j), air: 1 }; return [['', 'hold', 'dance', '', 'up', '', 'smoke', 'dance'][j], 'up'].map((pose, up) => inked(62, 76, (c) => man(c, 31, 122, 92, { ...f, pose, happy: up || j % 3 === 0, look: j % 2 ? 0.6 : -0.6, stick: '#fff4b0' }), 1.3)); });
    const cast = pl.cast.map(([side, k]) => ({ side, s: inked(110, 132, (c) => man(c, 44, 166, 138, { ...k, air: 1 }), 1.7) }));
    // Absperrgitter, hier und da ein Banner
    const board = canvas(WW, 56, (c) => { const mid = WW / 2, w = 94, tube = (...p) => { line(c, 5.4, INK, ...p); line(c, 3, '#8f9093', ...p); line(c, 1, '#d5d5d2', ...p.map((q, n) => q - 0.7)); }; rect(c, 0, 22, WW, 31, lg(c, 0, 22, 0, 53, '#0a0a0a90', '#0a0a0af0')); for (let x = mid % w - w, n = Math.round(-mid / w) - 1; x < WW + w; x += w, n++) { for (let a = x + 9; a < x + w - 4; a += 9) { line(c, 2.8, INK, a, 8, a, 46); line(c, 1.5, '#a5a6a8', a, 8, a, 46); } tube(x + 2, 52, x + 2, 9, x + 6, 5, x + w - 6, 5, x + w - 2, 9, x + w - 2, 52); tube(x + 2, 46, x + w - 2, 46); if (Math.abs(n) % 3 === 2) { rect(c, x + 7, 12, w - 14, 27, GELB); hazard(c, x + 7, 35, w - 14, 5, 5); c.font = '17px ' + GRAF; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText('TOR-RAUSCH', x + w / 2, 24, w - 20); } } });
    dens = 1; 
    dens = key < WEIT ? DENS : DENSF; const stuff = canvas(WW, 190, (c) => { for (const [id, x, f] of pl.props) PROPS[id](c, WW / 2 + x, 140, rng(4), f); }); dens = 1;
    baked[key] = { bg, fans, cast, board, stuff, fire: pl.props.filter((p) => p[0] === 'tonne').map((p) => p[1]), v };
  }
  const drop1 = (i) => { const b = baked[i]; if (!b) return; for (const q of [b.bg, b.board, b.stuff, ...b.fans.flat(), ...b.cast.map((c) => c.s)]) q.c.width = q.c.height = 1; baked[i] = null; };   // Speicher freigeben
  const scenery = (b) => stamp(b.bg, cx - b.v.W / 2, -b.v.TM), fence = (b) => { stamp(b.board, cx - b.v.W / 2, gy - 51); stamp(b.stuff, cx - b.v.W / 2, gy - 128); };

  /* ---------- Einzelteile ---------- */
  /* Tor mit Tiefe: Rückwand, Seiten und Dach aus Wabennetz. Alles in den Maßen von 16 Metern. */
  const corners = () => { const H1 = G.half + 0.03, a = P0(-H1, 0, 8), b = P0(H1, G.height + 0.03, 8), c = P0(-H1 + 0.06, 0, 9.7), d = P0(H1 - 0.06, 1.9, 9.7); return { l: a[0], r: b[0], t: b[1], bo: a[1], L: c[0], R: d[0], T: d[1], B: c[1] }; };
  function mesh(c, A, B, C, D, nx, ny, bend) {   // Waben zwischen vier Ecken: A oben links, B oben rechts, C unten rechts, D unten links
    const at = (u, v) => { u = cl(u, 0, 1); v = cl(v, 0, 1); const x = lerp(lerp(A[0], B[0], u), lerp(D[0], C[0], u), v), y = lerp(lerp(A[1], B[1], u), lerp(D[1], C[1], u), v), e = bend ? bend(x, y) : null; return e ? [x + e[0], y + e[1]] : [x, y]; };
    c.beginPath(); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = (i + (j % 2) * 0.5) / nx, v = j / ny, p = at(u, v + 0.3 / ny), q = at(u, v + 0.7 / ny), l = at(u - 0.5 / nx, v + 1 / ny), m = at(u + 0.5 / nx, v + 1 / ny); c.moveTo(...p); c.lineTo(...q); c.moveTo(...l); c.lineTo(...q); c.lineTo(...m); } c.stroke();
  }
  function net(c, bend, k) {
    if (!bend) { c.beginPath(); c.moveTo(k.l, k.bo); c.lineTo(k.L, k.B); c.lineTo(k.R, k.B); c.lineTo(k.r, k.bo); c.closePath(); c.fillStyle = '#00000070'; c.fill(); rect(c, k.l, k.t, k.r - k.l, k.B - k.t, lg(c, 0, k.t, 0, k.B, '#00000048', '#0000007a')); }
    const rope = (w, hell, ...a) => { c.lineWidth = w + 1; c.strokeStyle = '#00000070'; mesh(c, ...a); c.lineWidth = w; c.strokeStyle = hell; mesh(c, ...a); };
    rope(0.9, '#c9c7c070', [k.l, k.t], [k.r, k.t], [k.R, k.T], [k.L, k.T], 30, 5); for (const [a, b] of [[k.l, k.L], [k.r, k.R]]) rope(0.9, '#c9c7c070', [a, k.t], [b, k.T], [b, k.B], [a, k.bo], 2, 13);
    rope(1.1, '#e9e6deb8', [k.L, k.T], [k.R, k.T], [k.R, k.B], [k.L, k.B], 26, 11, bend);
    c.lineJoin = 'round'; for (const [w, q] of [[5, INK], [2.8, '#77787b']]) { c.lineWidth = w; c.strokeStyle = q; c.beginPath(); c.moveTo(k.l, k.bo); c.lineTo(k.L, k.B); c.lineTo(k.R, k.B); c.lineTo(k.r, k.bo); c.moveTo(k.L, k.B); c.lineTo(k.L, k.T); c.lineTo(k.l, k.t); c.moveTo(k.R, k.B); c.lineTo(k.R, k.T); c.lineTo(k.r, k.t); c.stroke(); }
  }
  /* Stahlrohr, geschweißte Ecken, schwarz-gelbe Markierung. Acht Felder in der Latte füllen sich mit dem Multiplikator. */
  function goalFrame(multi, col) {
    const k = corners(), w = 14, metal = ['#4c4d50', '#c9cacb', '#9a9b9e', '#5b5c5f', '#2c2d2f'], stripes = (c, x, y, a, b, up) => { c.save(); c.beginPath(); c.rect(x, y, a, b); c.clip(); for (let i = -2; i < 20; i++) poly(c, up ? [x, y + i * 18, x + a, y + i * 18 - 9, x + a, y + i * 18, x, y + i * 18 + 9] : [x + i * 18, y + b, x + i * 18 + 9, y, x + i * 18 + 18, y, x + i * 18 + 9, y + b], INK); c.restore(); };
    stamp(sprite('frame' + col, k.r - k.l + 60, k.bo - k.t + 46, (c) => {
      c.translate(30 - k.l, 30 - k.t); for (const x of [k.l, k.r]) oval(c, x, k.bo + 2, 19, 5, '#000000a0');
      for (const x of [k.l, k.r]) { rect(c, x - w / 2 - 2.2, k.t, w + 4.4, k.bo - k.t + 2, INK); rect(c, x - w / 2, k.t, w, k.bo - k.t, lg(c, x - w / 2, 0, x + w / 2, 0, ...metal)); const y = k.bo - 74; rect(c, x - w / 2, y, w, 56, lg(c, x - w / 2, 0, x + w / 2, 0, shade(col, -0.25), shade(col, 0.2), col, shade(col, -0.45))); stripes(c, x - w / 2, y, w, 56, 1); rect(c, x - 15, k.bo - 6, 30, 9, INK, 1); rect(c, x - 13, k.bo - 5, 26, 5, '#6b6c6f', 1); for (const q of [-9, 9]) circ(c, x + q, k.bo - 2.5, 1.6, '#1a1a1b'); }
      rect(c, k.l - 9, k.t - w / 2 - 2.2, k.r - k.l + 18, w + 4.4, INK); rect(c, k.l - 7, k.t - w / 2, k.r - k.l + 14, w, lg(c, 0, k.t - w / 2, 0, k.t + w / 2, ...metal));
      for (const m of [0, 1]) { const x = m ? k.r : k.l; rect(c, x - 13, k.t - 12, 26, 26, INK, 2); rect(c, x - 11, k.t - 10, 22, 22, lg(c, x - 11, k.t - 10, x + 11, k.t + 12, '#b5b6b8', '#77787b', '#38393b'), 1); for (const a of [-6, 6]) for (const b of [-5, 7]) { circ(c, x + a, k.t + b, 2, '#232324'); circ(c, x + a - 0.5, k.t + b - 0.5, 0.9, '#d5d5d2'); } }
      const r = rng(5); for (let i = 0; i < 90; i++) { const top = i % 2, x = top ? lerp(k.l, k.r, r()) : (r() < 0.5 ? k.l : k.r) + (r() - 0.5) * w, y = top ? k.t + (r() - 0.5) * w : lerp(k.t, k.bo, r()); c.globalAlpha = 0.35 + r() * 0.4; rect(c, x, y, 1 + r() * 4, 0.8 + r() * 1.6, r() < 0.5 ? '#6b3a1c' : '#1a1a1b'); } c.globalAlpha = 1;
    }), k.l - 30, k.t - 30);
    for (let j = 0; j < 8; j++) { const a = lerp(k.l + 20, k.r - 20, j / 8) + 2, b = (k.r - k.l - 40) / 8 - 4, on = j < multi; X.fillStyle = on ? col : '#1a1a1b'; X.beginPath(); X.moveTo(a + 4, k.t - 4.5); X.lineTo(a + b, k.t - 4.5); X.lineTo(a + b - 4, k.t + 4.5); X.lineTo(a, k.t + 4.5); X.closePath(); X.fill(); if (on) { X.fillStyle = '#ffffff70'; X.fillRect(a + 4, k.t - 4, b - 6, 1.6); } }
  }
  // Rauch und Staub: zwei Schwaden, langsam, mehr nicht
  function smoke(t) { const fog = sprite('fog', 200, 200, (c) => glow(c, 100, 100, 100, '#b9b6ae', '60')); X.globalAlpha = 0.34; for (let i = 0; i < 2; i++) { const x = ((i * 330 + t * (7 + i * 3)) % (W + 560)) - 280; X.drawImage(fog.c, x - 260, gyNow - 74 + i * 40, 520, 120); } X.globalAlpha = 1; }
  const halo = (f) => sprite('halo' + f, 200, 200, (c) => glow(c, 100, 100, 100, f, 'c0'));
  function target(o, t, grow) {
    const age = Math.min(1, (t - (born.get(o.id) ?? t)) * 3.4), pop = age >= 1 ? 1 : 1 + 2.4 * Math.pow(age - 1, 3) + 1.4 * Math.pow(age - 1, 2), [x, y, s] = P(o.x, o.y, 8), r = Math.max(0.01, o.r * s * grow * pop) * 1.06, top = P(0, G.height, 8)[1], sp = sprite('splat' + o.id % 3, 190, 190, (c) => splat(c, 95, 84, 52, GELB, rng(7 + o.id % 3), 1)), v = r / 52 * 1.06; X.globalAlpha = 0.5 * Math.min(1, pop); stamp(sp, x - 95 * v, y - 84 * v, v); X.globalAlpha = 1;
    line(X, 2, '#0d0d0de0', x - r * 0.5, top, x - r * 0.45, y - r * 0.8); line(X, 2, '#0d0d0de0', x + r * 0.5, top, x + r * 0.45, y - r * 0.8);
    const d = sprite('t' + o.kind, 84, 84, (c) => { c.translate(42, 42); c.scale(0.385, 0.385); disc(c, o.kind); }), q = r / 38.9; X.save(); X.translate(x, y); X.rotate(Math.sin(t * 1.7 + o.id) * 0.05); stamp(d, -42 * q, -42 * q, q); X.restore();
  }
  function obstacle(b, t) {
    const [x, y, s] = P(b.x, 0, b.z);
    if (b.type === 'mirrorball') {
      const [, cyy] = P(0, b.y, b.z), r = b.r * s; line(X, 2.4, '#0d0d0d', x, -10, x, cyy - r); const d = sprite('disco', 100, 100, (c) => { c.translate(50, 50); circ(c, 0, 0, 48); c.clip(); const R = rng(5); for (let i = -7; i < 7; i++) { const a = i * 48 / 7, h = 48 / 7, w = Math.sqrt(Math.max(0, 2304 - Math.min(a * a, (a + h) ** 2))); for (let j = 0; j < 14; j++) { const p = -w * Math.cos(j / 14 * Math.PI), q = -w * Math.cos((j + 1) / 14 * Math.PI); rect(c, p, a, q - p - 0.7, h - 0.9, ['#ffffff', '#e9e6de', '#ffe27a', '#a5a6a8', '#6b6c6f', '#3c3d40', '#c9cacb'][R() * 7 | 0]); } } const g = c.createRadialGradient(-16, -18, 2, 0, 0, 50); g.addColorStop(0, '#ffffff90'); g.addColorStop(0.4, '#ffffff00'); g.addColorStop(1, '#17111dc0'); rect(c, -50, -50, 100, 100, g); });
      oval(X, x, y, r * 0.9, r * 0.2, '#00000070'); stamp(halo('#fff2c8'), x - r * 2, cyy - r * 2, r * 4 / 200); stamp(d, x - r * 1.04, cyy - r * 1.04, r * 2.08 / 100); const a = t * 2 % TAU; for (const q of [0, 2.1, 4.2]) star(x + Math.cos(a + q) * r * 0.55, cyy + Math.sin(a * 1.3 + q) * r * 0.55, 5 + Math.sin(t * 6 + q) * 3); return;
    }
    const g = b.type === 'guard', id = b.id % 3, h = b.top * s;
    if (b.type === 'boss') { const d = sprites.boss || (sprites.boss = inked(190, 236, (c) => man(c, 95, 226, 208, { air: 1, skin: '#d79a70', hair: '#14100c', st: 0, shades: 1, beard: 1, gold: 1, shirt: '#7a1020', leg: '#14100c', shoe: '#14100c', label: 'CHEF', pose: 'cross', mad: 1, wd: 1.55, wide: 1 }), 3)); oval(X, x, y, h * 0.3, h * 0.05, '#00000090'); stamp(d, x - 95 * h / 208, y - 226 * h / 208 - Math.abs(Math.sin(t * 4)) * 2, h / 208); }
    else if (g) { const d = sprites['guard' + id] || (sprites['guard' + id] = inked(150, 230, (c) => man(c, 75, 222, 208, [{ skin: '#7a4b31', hair: '#140d0a', st: 4, beard: 1 }, { skin: '#d79a70', hair: '#2a1a12', st: 0, shades: 1 }, { skin: '#efc29c', hair: '#8a5a2a', st: 4, shades: 1 }].map((k) => ({ ...k, air: 1, shirt: '#232326', stripe: GELB, leg: '#161618', shoe: '#0d0d0d', label: 'SECURITY', pose: 'cross', mad: 1, wd: 1.24, wide: 1 }))[id]), 2.6)); oval(X, x, y, h * 0.24, h * 0.045, '#00000090'); stamp(d, x - 75 * h / 208, y - 222 * h / 208 - Math.abs(Math.sin(t * 2)) * 1.2, h / 208); }
    else live(x, y, h, { skin: ['#efc29c', '#7a4b31', '#d79a70'][id], hair: ['#ffd400', '#140d0a', '#d9d6cd'][id], st: [2, 1, 5][id], shirt: ['#d9d6cd', '#8f1d22', '#45484d'][id], leg: '#1c1c1f', side: '#ffffff', pose: Math.sin(t * 3.2 + id) > 0 ? 'up' : 'dance', sway: Math.sin(t * 7) * 4, step: t * 7, hop: Math.abs(Math.sin(t * 7)) * 2.5, a: Math.sin(t * 3.5) * 0.07, happy: 1, high: 1, stick: '#fff4b0' }, 1.6);
  }
  const star = (x, y, r) => { X.fillStyle = '#ffffff'; X.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.2 : r, a = i / 8 * TAU; X.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } X.fill(); };
  const player = () => ({ ...look.s.wear, back: 1, name: 'RAUSCH' });
  // Feuer in den Tonnen: drei Zungen und ein warmer Schein, der ruhig flackert
  function fire(b, t) {
    for (const q of b.fire) { const x = cx + q, y = gy - 42, k = 1 + Math.sin(t * 9 + q) * 0.08 + Math.sin(t * 5.3 + q) * 0.08, g = sprite('glut', 200, 200, (c) => glow(c, 100, 100, 100, '#ff8a20', 'b0')); X.globalCompositeOperation = 'lighter'; X.globalAlpha = 0.55 + 0.1 * k; stamp(g, x - 120 * k, y - 20 - 120 * k, 1.2 * k); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
      for (const [w, h, col] of [[17, 52, '#e8480c'], [12, 38, '#ff9a10'], [7, 23, '#ffe680']]) { const s = Math.sin(t * 7 + q + h) * 5, e = h * k; X.fillStyle = col; X.beginPath(); X.moveTo(x - w, y + 2); X.quadraticCurveTo(x - w * 1.1, y - e * 0.45, x - w * 0.35 + s * 0.4, y - e * 0.62); X.quadraticCurveTo(x - w * 0.1, y - e * 0.7, x + s, y - e); X.quadraticCurveTo(x + w * 0.3, y - e * 0.66, x + w * 0.55 + s * 0.3, y - e * 0.5); X.quadraticCurveTo(x + w * 1.15, y - e * 0.3, x + w, y + 2); X.fill(); } }
  }
  function crowd(b, t, beat) {   // Gäste hinter der Bande, sie hüpfen auf den Takt
    const on = cheer > 0, count = b.v.n; for (let i = 0; i < count; i++) { const f = b.fans[(i * 3 + 1) % 8][on ? 1 : 0], x = cx + (i - (count - 1) / 2) * 41 + Math.sin(i * 9) * 7, up = (on ? 13 : 1.4) * Math.abs(Math.sin(beat * Math.PI * 0.5 + i * 0.9)); stamp(f, x - 31, gy - 98 + (i % 3) * 5 - up); }
    for (const q of b.cast) stamp(q.s, (q.side === 'l' ? cx - 168 : cx + 164) - 44, gy - 150 + Math.sin(t * 1.6 + (q.side === 'l' ? 0 : 2)) * 1.2);
  }

  /* ---------- Ereignisse ---------- */
  function burst(x, y, cols, n, v, shape) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * (0.25 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.45, c: cols[i % cols.length], s: shape, z: (shape ? 9 : 4) + Math.random() * 8, a: Math.random() * 6, t: 0, l: 0.6 + Math.random() * 0.6, k: i % 4 }); } if (parts.length > 220) parts.splice(0, parts.length - 220); }
  function event(e) {
    if (e.type === 'shot') push = 1;
    if (e.type === 'over') { flash = 0; glitch = 1; }
    if (e.type === 'pull') { kick = 1; waves.push({ x: cx, y: gy - 90, t: 0, r: 330, c: '#ffffff' }); burst(cx, by - 80, ['#ffffff', GELB], 60, 340); flash = 0.7; cheer = 1; }
    if (e.type === 'hit') { const [x, y, s] = P(e.x, e.y, 8); kick = e.bull ? 1 : 0.6; cheer = e.far ? 1.8 : 1; if (e.far) { flash = 1; kick = 1; } const ju = look.jubel; booms.push({ x, y, t: 0, r: e.bull ? 92 : 64, a: Math.random() * 6 }); if (e.multiUp) flash = 1; burst(x, y, [GELB, INK, '#ffffff', GELB, TINT[e.kind]], ju.shape ? 16 : e.bull ? 54 : 32, e.bull ? 330 : 240); if (ju.shape) burst(x, y, ju.cols, e.bull ? 26 : 15, e.bull ? 330 : 250, ju.shape); waves.push({ x, y, t: 0, r: e.bull ? 135 : 88, c: GELB }); rip = { x, y, t: 1 }; drop = { x, y, s, vx: (Math.random() - 0.5) * 50, vy: -60, floor: gyNow }; }
    if (e.type === 'miss') { const [x, y, s] = P(e.x, e.y, e.z), hard = e.why !== 'netz' && e.why !== 'vorbei', side = Math.sign(e.x) || 1; shake = hard ? 1 : 0.5; glitch = 1; if (e.why === 'netz') rip = { x, y, t: 1 }; if (hard) burst(x, y, ['#e9e6de', '#8f9093'], 12, 130); drop = { x, y, s, vx: hard ? (Math.random() - 0.5) * 190 : side * (e.why === 'vorbei' ? 60 : 10), vy: hard ? -150 : -30, floor: P(0, 0, e.z)[1] }; }
  }

  /* ---------- Bild ---------- */
  function choose(s, t) {   // Alle drei Treffer ein neuer Ort, jede Nacht anders gemischt
    if (s !== night || order.length !== open().length) { night = s; if (s || order.length !== open().length) { const now = place % WEIT; order = open(); if (!order.includes(now)) order[0] = now; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } order.splice(order.indexOf(now), 1); order.unshift(now); } }
    at = (s ? Math.floor(s.hits / 3) : Math.floor(t / 6)) % order.length; const own = (h) => order[Math.floor(h / 3) % order.length] + (E.isFar(h) ? WEIT : 0), next = s ? order[at] + (E.isFar(s.hits) || gs < 0.269 ? WEIT : 0) : order[at], soon = s ? own(E.isFar(s.hits) ? s.hits + 1 : (Math.floor(s.hits / 3) + 1) * 3) : order[(at + 1) % order.length];
    if (next !== place && fade <= 0 && (baked[next] || (next >= WEIT && s.wait < 0.3))) { old = place; place = next; fade = 1; bake(place); }
    still = s && (s.shot || s.wait > 0 || s.pull) ? 0 : still + 1; const todo = [next, soon].find((i) => !baked[i]); if (todo != null && still > 14 && fade <= 0) { baked.forEach((b, i) => { if (b && ![place, next, soon].includes(i)) drop1(i); }); bake(todo); still = 0; }
  }
  const HUES = ['#ff4f7d', '#ff8a3c', '#ffd93b', '#7dff6a', '#3de0d0', '#4ea6ff', '#9a6bff', '#ff4fd8'], mixHex = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('');
  const hueAt = (t) => { const q = Math.floor(t * 8) / 8 * 0.8 % 8, i = Math.floor(q); return mixHex(HUES[i], HUES[(i + 1) % 8], Math.round((q - i) * 10) / 10); };
  let beatNow = 0, still = 0;
  function render(dt, t, s, pulse, calm, dim) {
    if (!cv || !W) return; const play = !!s; choose(s, t); if (!baked[place]) bake(place); const fs = s && s.dist > 25, want0 = !s ? MENU : !fs ? FAR[s.dist] : s.shot ? lerp(FAR[s.dist], 0.3, Math.pow(s.shot.u, 1.6)) : s.wait > 0 ? gs : FAR[s.dist];   // beim Fernschuss fliegt die Kamera mit
    zoomTo(Math.abs(want0 - gs) < 0.0006 ? want0 : gs + (want0 - gs) * (1 - Math.exp(-dt * 9))); const b = baked[place]; beatNow += dt * 2.1;
    kick = Math.max(0, kick - dt * 2.4); cheer = Math.max(0, cheer - dt * 1.1); push = Math.max(0, push - dt * 2.6); glitch = Math.max(0, glitch - dt * 3.4); flash = Math.max(0, flash - dt * 3.2); shake = Math.max(0, shake - dt * 3.4); fade = Math.max(0, fade - dt * 2.6);
    X.globalAlpha = 1; X.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0); X.lineCap = X.lineJoin = 'round';
    const near = Math.sin(push * Math.PI); if (!calm && (kick > 0.05 || shake > 0 || push > 0)) { const z = 1.001 + kick * kick * 0.035 + shake * 0.03 + near * 0.045; X.translate(cx + Math.sin(shake * 26) * shake * 5, gyNow - 60); X.scale(z, z); X.translate(-cx, 60 - gyNow); }
    if (look.b.hue) look.b.base = hueAt(t);
    world(); scenery(b);
    crowd(b, t, beatNow); fence(b); fire(b, calm ? 0 : t);
    // Logo auf der Wand: über dem Tor, im Querformat links daneben
    const wide = W > 620, lk = corners(), L = play ? null : sprite('logo', 600, 360, logo); if (play) { const lw = wide ? 250 : Math.round(cl((lk.t - hor - (80 - hor) / 0.8) / 0.55, 90, 225)), z = lw / 600; stamp(sprite('logo' + lw, lw, 360 * z, (c) => { c.scale(z, z); logo(c); }), wide ? cx - 232 - lw : cx - lw / 2, wide ? lk.t - 6 : lk.t - lw * 0.55 - 12); }
    if (fade > 0 && baked[old]) { X.globalAlpha = fade; scenery(baked[old]); fence(baked[old]); X.globalAlpha = 1; }

    // Stimmung: das stärkste Mittel färbt den Bildrand
    let top = 'shot'; if (s) for (const k of E.SUBSTANCES) if (s.fx[k] > s.fx[top]) top = k; const want = s ? Math.min(1, s.fx[top] * 1.3) : 0; if (want > 0.1) mood = top; force += (want - force) * Math.min(1, dt * 4);
    const col = play && force > 0.1 ? TINT[mood] : look.s.a;

    const k = lk, base = sprite('goal', k.r - k.l + 20, k.bo - k.t + 20, (c) => { c.translate(10 - k.l, 10 - k.t); net(c, null, k); }); if (rip) { rip.t -= dt * 1.7; if (rip.t <= 0) rip = null; }
    if (rip) { rect(X, k.l, k.t, k.r - k.l, k.B - k.t, '#00000060'); const rx = cx + (rip.x - cx) / f, ry = hor + (rip.y - hor) / f; const age = 1 - rip.t; net(X, (x, y) => { const dx = x - rx, dy = y - ry, d = Math.hypot(dx, dy) + 0.01, near = Math.exp(-d * d / 2600), pull = near * 0.42 * Math.exp(-age * 5) , wave = Math.sin(d * 0.07 - age * 17) * Math.exp(-d / 90) * rip.t * 7; return [-dx * pull + dx / d * wave, -dy * pull + dy / d * wave * 0.6 - near * 12 * Math.exp(-age * 4) * Math.cos(age * 15)]; }, k); } else stamp(base, k.l - 10, k.t - 10);
    X.restore(); smoke(t);
    if (play) stamp(sprite('spot', 150, 50, (c) => { const r = rng(4); c.strokeStyle = GELB; for (const [w, al] of [[7, 0.25], [4.2, 0.9]]) { c.globalAlpha = al; c.lineWidth = w; c.beginPath(); c.ellipse(75, 25, 62, 17, 0, 0, TAU); c.stroke(); } c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { c.globalAlpha = r(); c.fillRect(r() * 150, r() * 50, 1 + r() * 2.4, 0.8 + r()); } }), cx - 61, by + 6, 0.82);

    const list = []; if (play) {
      for (const o of s.targets) if (!born.has(o.id)) born.set(o.id, t); if (born.size > 60) for (const k of born.keys()) { if (born.size < 30) break; born.delete(k); }
      for (const o of s.targets) target(o, t, 1 + 0.25 * s.fx.pill);
    }
    world(); goalFrame(play ? s.multi : 8, look.goal.hue ? HUES[Math.floor(t / 2) % 8] : look.goal.col); X.restore();
    for (const m of booms) { m.t += dt * 2.3; const q = 1 - Math.pow(1 - Math.min(1, m.t * 1.6), 3), sp = sprite('boom', 300, 300, (c) => { splat(c, 150, 150, 84, INK, rng(3), 0); splat(c, 150, 150, 76, GELB, rng(3), 0); splat(c, 150, 150, 34, '#fffbe0', rng(8), 0); }); X.save(); X.translate(m.x, m.y); X.rotate(m.a); X.globalAlpha = Math.max(0, 1 - m.t * m.t); const z = m.r / 84 * (0.25 + 0.75 * q); stamp(sp, -150 * z, -150 * z, z); X.restore(); } X.globalAlpha = 1; booms = booms.filter((m) => m.t < 1);
    for (const w of waves) { w.t += dt * 2.1; const q = 1 - Math.pow(1 - Math.min(1, w.t), 3); X.globalAlpha = Math.max(0, 1 - w.t) * (calm ? 0.4 : 0.95); circ(X, w.x, w.y, w.r * q + 10); X.lineWidth = 12 * (1 - w.t) + 1; X.strokeStyle = w.c; X.stroke(); X.lineWidth = 3; X.strokeStyle = '#ffffff'; X.stroke(); } X.globalAlpha = 1; waves = waves.filter((w) => w.t < 1);

    const veil = sprite('veil', W / 4, H / 4, (c) => { c.scale(0.25, 0.25); rect(c, 0, 0, W, 150, lg(c, 0, 0, 0, 150, '#000000b0', '#00000000')); const g = c.createRadialGradient(cx, H * 0.5, Math.min(W, H) * 0.5, cx, H * 0.5, Math.max(W, H) * 0.78); g.addColorStop(0, '#00000000'); g.addColorStop(1, '#00000078'); rect(c, 0, 0, W, H, g); }); X.drawImage(veil.c, -12, -12, W + 24, H + 24);

    // Ball und Hindernisse nach Tiefe
    const sh = s && s.shot, z = s ? s.ball.z : 0;
    if (play) {
      if (sh) { drop = null; spin -= dt * 15; const p = P(s.ball.x, s.ball.y, z); tail.unshift(p); if (tail.length > 13) tail.length = 13; } else if (tail.length) tail.splice(-2);
      if (drop && s.wait <= 0) drop = null;
      const ahead = (o) => !(sh ? z < o.z : !drop); for (const o of s.blocks) if (!ahead(o)) list.push(o);
      const back = s.blocks.filter(ahead); if ((sh || drop) && back.length) drawBall(s, sh, dt, col); back.sort((a, c) => c.z - a.z).forEach((o) => obstacle(o, t)); list.sort((a, c) => c.z - a.z).forEach((o) => obstacle(o, t));
      run += ((sh ? 1 : 0) - run) * Math.min(1, dt * (sh ? 16 : 5)); const jub = cheer > 0.15 && !sh;
      if (!sh && !jub && Math.abs(run) < 0.001) ruhig('ich' + JSON.stringify(player()), cx - 76, by + 33, 170, player(), 2); else live(cx - 76 + run * 33, by + 33, 170, { ...player(), kick: sh ? Math.max(0, Math.sin(Math.min(1, sh.u * 3.2) * Math.PI)) : 0, pose: jub ? 'up' : '', hop: jub ? Math.abs(Math.sin(t * 9)) * 9 : Math.abs(Math.sin(beatNow * 1.57)) * 0.8, a: run * 0.06 }, 2.2, 1);
      if (!((sh || drop) && back.length)) drawBall(s, sh, dt, col);
    } else {   // Menü: Logo groß auf der Wand, die Figur steht vor dem Tor
      const gt = hor + (lk.t - hor) * f, lw = wide ? Math.min(440, cx - 225) : Math.min(352, (gt - 30) / 0.57), low = H < 740, y = wide ? H * 0.58 : H * (low ? 0.53 : 0.605), h = H * (wide ? 0.24 : low ? 0.22 : 0.29); stamp(L, wide ? cx - 205 - lw : cx - lw / 2, wide ? gt - 20 : 14, lw / 600);
      ruhig('menu' + JSON.stringify(player()), cx - 24, y, h, player(), 2.4); oval(X, cx + h * 0.215, y + 1, h * 0.1, h * 0.024, '#00000090'); circ(X, cx + h * 0.21, y - h * 0.085, h * 0.108, INK); ball(X, cx + h * 0.21, y - h * 0.085, h * 0.1, 0.35, 0.3, look.b); drop = null; tail.length = 0;
    }

    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 480 * dt; const q = Math.min(1, Math.max(0, 1 - p.t / p.l) * 3); X.globalAlpha = q; if (p.s) { X.save(); X.translate(p.x, p.y); X.rotate(Math.sin(p.a + p.t * 4) * 0.5); shape(X, p.s, p.z, p.c); X.restore(); } else if (p.k === 0) stamp(halo(p.c), p.x - p.z * 2.4, p.y - p.z * 2.4, p.z * 4.8 / 200); else { X.save(); X.translate(p.x, p.y); X.rotate(p.a + p.t * 7); rect(X, -p.z / 2, -p.z / 4, p.z, p.z * 0.5 * Math.abs(Math.cos(p.a + p.t * 9)) + 1, p.c); X.restore(); } } X.globalAlpha = 1; parts = parts.filter((p) => p.t < p.l);
    if (force > 0.03) { const e = sprite('edge' + mood, 100, 180, (c) => { const g = c.createRadialGradient(50, 90, 26, 50, 90, 104); g.addColorStop(0, TINT[mood] + '00'); g.addColorStop(0.55, TINT[mood] + '18'); g.addColorStop(1, TINT[mood] + 'a0'); rect(c, 0, 0, 100, 180, g); }); X.globalAlpha = force * 0.42; X.drawImage(e.c, -20, -20, W + 40, H + 40); X.globalAlpha = 1; }
    if (s && s.body < 30) { X.globalAlpha = (1 - s.body / 30) * 0.35 * (0.7 + 0.3 * Math.sin(t * 6)); rect(X, -20, -20, W + 40, H + 40, '#7a0f1e'); X.globalAlpha = 1; }
    if (dim < 1) { X.globalAlpha = Math.min(1, 1 - dim); rect(X, -20, -20, W + 40, H + 40, '#000000'); X.globalAlpha = 1; }
    if (flash > 0) { X.globalAlpha = flash * flash * (calm ? 0.08 : 0.3); rect(X, -20, -20, W + 40, H + 40, GELB); X.globalAlpha = 1; }
    // Fehlversuch: kurzer roter Bildfehler, einmal und vorbei
    if (glitch > 0) { X.setTransform(1, 0, 0, 1, 0, 0); const w = cv.width, h = cv.height; if (!calm) for (let i = 0; i < 9; i++) { const y = Math.random() * h | 0, q = (8 + Math.random() * h * 0.06) | 0, o = (Math.random() - 0.5) * w * 0.16 * glitch; X.drawImage(cv, 0, y, w, q, o, y, w, q); if (i % 3 === 0) { X.globalAlpha = 0.4 * glitch; rect(X, 0, y, w, q * 0.4, '#e10f1f'); X.globalAlpha = 1; } } X.globalAlpha = glitch * 0.26; rect(X, 0, 0, w, h, '#e10f1f'); X.globalAlpha = 1; }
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
    if (drop && !sh) { drop.vy += 620 * dt; drop.x += drop.vx * dt; drop.y += drop.vy * dt; const r = E.BALL * drop.s * 0.95, f = drop.floor - r; if (drop.y > f) { drop.y = f; drop.vy *= -0.5; drop.vx *= 0.7; } oval(X, drop.x + 2, drop.floor + 1, r, r * 0.25, '#00000080'); circ(X, drop.x, drop.y, r + 1.3, INK); ball(X, drop.x, drop.y, r, spin += drop.vx * dt * 0.05, 0.3, look.b); return; }
    const [x, y, k] = P(s.ball.x, s.ball.y, s.ball.z), g = P(s.ball.x, 0, s.ball.z), r = E.BALL * k * 0.86; if (look.b.glow) stamp(halo(look.b.glow), x - r * 2.2, y - r * 2.2, r * 4.4 / 200); oval(X, g[0] + 5 * k / S0, g[1], r * 0.95, r * 0.26, '#000000a0'); circ(X, x, y, r + 1.6, INK); ball(X, x, y, r, sh ? spin : 0.35, sh ? sh.bend * sh.u * 2 : 0.3, look.b);
  }
  // Läuft es zu zäh, sinkt einmalig die Auflösung – aber nie mitten im Schuss
  function watch(ms) { slow = slow * 0.96 + ms * 0.04; if (slow > 22 && cap > 1.25 && !(night && night.shot)) { cap = 1.25; slow = 12; if (dpr > 1.25) resize(); } }
  function preview(kind, it, g, q) {
    if (kind === 'ball') { if (it.glow) glow(g, q / 2, q / 2, q / 2, it.glow, '90'); oval(g, q / 2 + 8, q * 0.87, q * 0.3, q * 0.05, '#00000080'); ball(g, q / 2, q / 2, q * 0.36, 0.35, 0.3, it); return; }
    if (kind === 'trail') { const cs = it.cols || ['#ffffff', '#ff9f2e', '#ff4f9a']; if (it.beam) for (const [w, a] of [[26, '40'], [12, '90'], [4, 'ff']]) line(g, w, (w < 5 ? '#ffffff' : cs[0]) + a, q * 0.16, q * 0.84, q * 0.66, q * 0.34); else for (let i = 12; i > 0; i--) { const u = 1 - i / 13, x = q * (0.68 - i * 0.042), y = q * (0.32 + i * 0.042), f = cs[Math.min(cs.length - 1, Math.floor(i / 13 * cs.length))]; g.globalAlpha = 0.3 + u * 0.7; if (it.star) { g.save(); g.translate(x, y); g.rotate(i); shape(g, 'star', 9 + u * 18, f); g.restore(); } else circ(g, x, y, 6 + u * 21, f); } g.globalAlpha = 1; ball(g, q * 0.7, q * 0.3, 32, 0.35, 0.3, BALLS[0]); return; }
    if (kind === 'goal') { const f = it.hue ? '#ff4fd8' : it.col, bar = (x, y, w, h) => { rect(g, x - 3, y - 3, w + 6, h + 6, INK); rect(g, x, y, w, h, '#9a9b9e'); }; bar(34, 52, 18, 132); bar(q - 52, 52, 18, 132); bar(34, 48, q - 68, 18); for (const x of [34, q - 52]) { g.save(); g.beginPath(); g.rect(x, 96, 18, 74); g.clip(); for (let i = 0; i < 8; i++) poly(g, [x, 100 + i * 20, x + 18, 90 + i * 20, x + 18, 100 + i * 20, x, 110 + i * 20], it.hue ? HUES[i] : f); g.restore(); } for (let i = 0; i < 6; i++) poly(g, [60 + i * 21, 51, 76 + i * 21, 51, 71 + i * 21, 63, 55 + i * 21, 63], it.hue ? HUES[i] : f); return; }
    if (kind === 'jubel') { const R = rng(8), cs = it.cols || ['#ff4f9a', '#ffd93b', '#38a5f0', '#4fc46a']; for (let i = 0; i < 24; i++) { const a = i * 2.4, d = 14 + Math.sqrt(i) * 19; g.save(); g.translate(q / 2 + Math.cos(a) * d, q / 2 + Math.sin(a) * d); g.rotate((R() - 0.5) * 1.2); if (it.shape) shape(g, it.shape, 15 + R() * 9, cs[i % cs.length]); else rect(g, -9, -4.5, 18, 9, cs[i % cs.length]); g.restore(); } return; }
    const h = g.createRadialGradient(q / 2, q * 0.5, 5, q / 2, q * 0.5, q * 0.62); h.addColorStop(0, '#8b8983'); h.addColorStop(1, '#3a3a3c'); circ(g, q / 2, q / 2, q * 0.46, h); man(g, q / 2, q * 0.94, q * 0.86, { ...it.wear, back: 1, name: 'RAUSCH' });
  }
  root.TR_STAGE = { SCENES, BALLS, TRAILS, GOALS, JUBEL, PLACES, init, setLook, resize, render, event, rayTo, toScreen, watch, preview };
})(globalThis);
