/* TOR-RAUSCH – gemalte Welt: zehn Straßenplätze bei Nacht, Logo, Figuren, Ziele, Ball. Alles 2D-Canvas, nichts wird geladen.
   Orte werden einmal fertig gemalt und danach nur noch als Bild gezeigt, darum läuft das Spiel flüssig. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, SIGN = '"Barlow Condensed",Impact,sans-serif', GRAF = 'Knewave,Impact,sans-serif', INK = '#0d0d0d', GELB = '#ffd400';
  const lerp = (a, b, t) => a + (b - a) * t, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const rng = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const memo = new Map(), shade = (h, a) => { const k = h + a; let v = memo.get(k); if (!v) { const n = parseInt(h.slice(1), 16), t = a > 0 ? 255 : 0, q = Math.abs(a); v = '#' + [n >> 16, n >> 8 & 255, n & 255].map((c) => Math.round(c + (t - c) * q).toString(16).padStart(2, '0')).join(''); memo.set(k, v); } return v; };
  const circ = (c, x, y, r, f) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); if (f) { c.fillStyle = f; c.fill(); } };
  const oval = (c, x, y, a, b, f, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fillStyle = f; c.fill(); };
  const rect = (c, x, y, w, h, f, r = 0) => { c.fillStyle = f; if (!r) return c.fillRect(x, y, w, h); c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const poly = (c, p, f) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fillStyle = f; c.fill(); };
  const line = (c, w, f, ...p) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const lg = (c, x, y, x2, y2, ...a) => { const g = c.createLinearGradient(x, y, x2, y2); a.forEach((q, i) => g.addColorStop(i / (a.length - 1), q)); return g; };
  const glow = (c, x, y, r, f, a = 'cc') => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, f + a); g.addColorStop(1, f + '00'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const text = (c, s, x, y, z, f, al = 'center') => { c.font = '800 ' + z + 'px ' + SIGN; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(s, x, y); };
  const TINT = { shot: '#ff9f2e', pill: '#ff4f9a', coke: '#cfe0f5', joint: '#4fc46a', speed: '#ffd93b', water: '#38a5f0' };

  /* ---------- Figuren: Licht von links, 100 Einheiten hoch, Füße bei 0 ---------- */
  const seg = (c, col, x1, y1, w1, x2, y2, w2) => {
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a), d = nx > 0 ? -1 : 1, w = Math.max(w1, w2), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const g = c.createLinearGradient(mx + nx * w * d, my + ny * w * d, mx - nx * w * d, my - ny * w * d); g.addColorStop(0, shade(col, 0.2)); g.addColorStop(0.45, col); g.addColorStop(1, shade(col, -0.42)); c.fillStyle = g;
    c.beginPath(); c.arc(x1, y1, w1, a + Math.PI / 2, a - Math.PI / 2); c.arc(x2, y2, w2, a - Math.PI / 2, a + Math.PI / 2); c.closePath(); c.fill();
  };
  const across = (c, col, w) => lg(c, -w, 0, w, 0, shade(col, 0.18), col, shade(col, -0.4));
  function man(c, x, y, h, k) {
    c.save(); c.translate(x, y); const u = h / 100; c.scale(u * (k.wd || 1), u); c.lineCap = c.lineJoin = 'round';
    const hip = -49, sh = -81, sw = 12, hy = -92, hr = 6.9, q = k.kick || 0, shirt = k.shirt, skin = k.skin, hair = k.hair, leg = k.leg || '#262433', shoe = k.shoe || '#ece7de';
    if (!k.air) oval(c, 5, 0, 20, 4, '#00000080'); if (k.hop) c.translate(0, -k.hop); if (k.a) { c.translate(0, hip); c.rotate(k.a); c.translate(0, -hip); }
    const long = k.st === 2;
    if (long && !k.back) { c.beginPath(); c.moveTo(-hr * 1.1, hy - 2); c.quadraticCurveTo(-hr * 1.6, sh + 6, -hr * 1.15, sh + 15); c.lineTo(hr * 1.15, sh + 15); c.quadraticCurveTo(hr * 1.6, sh + 6, hr * 1.1, hy - 2); c.fillStyle = shade(hair, -0.2); c.fill(); }
    for (const s of [-1, 1]) {
      const v = s > 0 ? q : 0, st = k.step ? Math.sin(k.step + (s > 0 ? 0 : 3.14)) : 0, fx = s * (k.wide ? 11 : 7.5) + v * 9, fy = -4 - v * 15 - Math.max(0, st) * 6, kx = s * (k.wide ? 8.5 : 6.3) + v * 7, ky = -26 - v * 3 - Math.max(0, st) * 3;
      oval(c, fx + (k.back ? 0 : s * 1.6), fy + 2, k.back ? 4 : 5.4, 3.2, shoe); rect(c, fx - 4.2 + (k.back ? 0 : s * 1.6), fy + 3.7, 8.4, 1.4, '#17141d');
      if (k.shorts) { seg(c, skin, s * 5, hip + 6, 5.2, kx, ky, 4); seg(c, skin, kx, ky, 4, fx, fy, 3.1); seg(c, k.sock || '#f2ede2', lerp(kx, fx, 0.5), lerp(ky, fy, 0.5), 3.9, fx, fy, 3.1); seg(c, leg, s * 5, hip + 2, 6.4, lerp(s * 5, kx, 0.62), lerp(hip, ky, 0.62), 6); }
      else { seg(c, leg, s * 5, hip + 3, 6.2, kx, ky, 5); seg(c, leg, kx, ky, 5, fx, fy - 1, 4.2); if (k.side) line(c, 1.1, k.side, s * 9.6, hip + 5, kx + s * 3.6, ky, fx + s * 3, fy - 3); }
    }
    c.beginPath(); c.moveTo(-9, hip - 6); c.lineTo(9, hip - 6); c.lineTo(11, hip + 7); c.lineTo(0, hip + 10); c.lineTo(-11, hip + 7); c.closePath(); c.fillStyle = across(c, leg, 11); c.fill();
    const arm = (s, ex, ey, hx, hy2) => { const sl = k.vest ? skin : k.tee ? skin : shirt; seg(c, sl, s * (sw + 1.5), sh + 8, 3.8, ex, ey, 3.3); seg(c, k.tee || k.vest ? skin : shirt, ex, ey, 3.3, hx, hy2, 2.6); circ(c, hx, hy2, 3.1, shade(skin, -0.04)); if (!k.vest) seg(c, shirt, s * (sw - 1.5), sh + 4.5, 4.9, lerp(s * (sw + 1.5), ex, 0.42), lerp(sh + 8, ey, 0.42), 4.5); };
    const P = k.pose, front = [];
    const put = (s, ...a) => (k.back ? arm(s, ...a) : front.push([s, ...a]));
    if (P === 'up') for (const s of [-1, 1]) arm(s, s * (sw + 8), sh - 4, s * (sw + 6 + (k.sway || 0) * s), sh - 25);
    else if (P === 'fist') { arm(1, sw + 8, sh - 3, sw + 5, sh - 24); arm(-1, -(sw + 6), sh + 18, -(sw + 4), sh + 33); }
    else if (P === 'dance') { arm(1, sw + 10, sh + 2, sw + 14, sh - 17); put(-1, -(sw + 9), sh + 15, -(sw + 1), sh + 5); }
    else if (P === 'cross') { front.push([-1, -(sw + 4), sh + 18, 7, sh + 19], [1, sw + 4, sh + 19, -7, sh + 15]); }
    else if (P === 'hold') { arm(-1, -(sw + 5), sh + 19, -(sw + 3), sh + 34); front.push([1, sw + 6, sh + 17, sw - 2, sh + 5]); }
    else if (P === 'smoke') { arm(-1, -(sw + 5), sh + 19, -(sw + 3), sh + 34); front.push([1, sw + 7, sh + 14, 5.5, hy + 5]); }
    else if (P === 'gun') { arm(-1, -(sw + 5), sh + 19, -(sw + 3), sh + 34); arm(1, sw + 11, sh + 7, sw + 24, sh + 3); }
    else if (P === 'desk') { front.push([-1, -(sw + 8), sh + 17, -13, sh + 32], [1, sw + 8, sh + 17, 13, sh + 32]); }
    else for (const s of [-1, 1]) arm(s, s * (sw + 5) + q * s * 3, sh + 20 - q * 3, s * (sw + 5) + q * s * 9, sh + 35 - q * 9);
    rect(c, -3.3, sh - 6, 6.6, 8, shade(skin, -0.28));
    c.beginPath(); c.moveTo(-3.8, sh - 1.5); c.quadraticCurveTo(-sw, sh, -sw - 1.5, sh + 6); c.lineTo(-sw + 1.8, sh + 17); c.lineTo(-9.6, hip); c.quadraticCurveTo(0, hip + 3, 9.6, hip); c.lineTo(sw - 1.8, sh + 17); c.lineTo(sw + 1.5, sh + 6); c.quadraticCurveTo(sw, sh, 3.8, sh - 1.5); c.quadraticCurveTo(0, sh + (k.back ? 0 : 3), -3.8, sh - 1.5); c.closePath(); c.fillStyle = across(c, shirt, sw + 1); c.fill();
    c.save(); c.clip();
    if (k.stripe) for (const yy of k.hoops ? [6, 16, 26] : [13]) rect(c, -20, sh + yy, 40, 4.6, k.stripe);
    if (k.dots) for (let i = 0; i < 14; i++) { const a = -13 + (i * 7.7) % 26, b = sh + 3 + (i * 11.3) % 30; oval(c, a, b, 2.4, 1.3, k.dots, i); oval(c, a, b, 1.3, 2.4, k.dots, i); }
    if (k.open) { poly(c, [-3.6, sh - 2, 3.6, sh - 2, 5, hip + 4, -5, hip + 4], k.open); line(c, 0.8, '#0005', -5, hip + 3, -3.6, sh); }
    c.strokeStyle = '#00000026'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-8, hip - 3); c.quadraticCurveTo(-2, hip - 10, 2, hip - 18); c.moveTo(8, hip - 3); c.quadraticCurveTo(5, hip - 11, 6, hip - 19); c.stroke(); c.restore();
    if (k.label && !k.back) text(c, k.label, 0, sh + 8, 4, '#fff'); if (k.gold) { c.strokeStyle = '#f6c23c'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, sh - 3, 6.8, 0.35, Math.PI - 0.35); c.stroke(); }
    // Kopf
    const hx = (k.look || 0) * 1.2; for (const s of [-1, 1]) oval(c, s * hr * 0.86, hy + 1, 1.5, 2.2, shade(skin, s < 0 ? 0 : -0.3));
    if (k.st === 1) circ(c, 0, hy - 2.5, hr * 1.36, hair); if (k.st === 5) circ(c, 0, hy - hr * 1.35, hr * 0.46, hair);
    oval(c, 0, hy, hr * 0.87, hr, across(c, k.back ? hair : skin, hr));
    if (k.back) {
      c.beginPath(); c.ellipse(0, hy + hr * 0.8, hr * 0.6, hr * 0.36, 0, 0, Math.PI); c.fillStyle = across(c, skin, hr); c.fill();
      if (k.cap) { c.beginPath(); c.ellipse(0, hy - hr * 0.1, hr * 0.94, hr * 0.98, 0, Math.PI, TAU); c.fillStyle = across(c, k.cap, hr); c.fill(); rect(c, -hr * 0.94, hy - hr * 0.2, hr * 1.88, 2, shade(k.cap, -0.3)); }
      if (k.name) { text(c, k.name, 0, sh + 7.5, 5.6, k.ink); text(c, '18', 0, sh + 18.5, 13.5, k.ink); } c.restore(); return;
    }
    if (k.st !== 4) { c.beginPath(); c.ellipse(0, hy - hr * 0.12, hr * 0.93, hr * 0.99, 0, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(hr * 0.4, hy - hr * 0.62, 0, hy - hr * 0.56); c.quadraticCurveTo(-hr * 0.4, hy - hr * 0.62, -hr * 0.9, hy - hr * 0.14); c.closePath(); c.fillStyle = k.cap || hair; c.fill(); if (k.cap) oval(c, hx * 2, hy - hr * 0.42, hr, hr * 0.2, shade(k.cap, -0.3)); if (long) for (const s of [-1, 1]) seg(c, hair, s * hr * 0.86, hy - 2, 1.7, s * hr * 1.12, sh + 9, 1.9); }
    if (k.hood) { c.strokeStyle = shirt; c.lineWidth = 4.2; c.beginPath(); c.ellipse(0, hy + 0.5, hr * 1.12, hr * 1.24, 0, Math.PI * 0.82, Math.PI * 2.18); c.stroke(); }
    if (k.shades) { rect(c, -hr * 0.8 + hx, hy - 2, hr * 0.68, 3.1, '#14121a', 1.2); rect(c, hr * 0.12 + hx, hy - 2, hr * 0.68, 3.1, '#14121a', 1.2); line(c, 0.8, '#14121a', -hr * 0.86, hy - 1.2, hr * 0.86, hy - 1.2); line(c, 0.6, '#ffffff99', -hr * 0.6 + hx, hy - 0.6, -hr * 0.4 + hx, hy - 1.4); }
    else for (const s of [-1, 1]) { const ex = s * hr * 0.36 + hx; line(c, 0.85, shade(hair, -0.3), ex - 1.4, hy - 2.3 + (k.mad ? s * -0.7 : 0.1), ex + 1.4, hy - 2.3 + (k.mad ? s * 0.7 : 0.1)); oval(c, ex, hy, 1.35, 1, '#fbf6ec'); circ(c, ex + hx * 0.4, hy, k.high ? 0.95 : 0.7, '#140d12'); }
    line(c, 0.8, shade(skin, -0.38), hx + 0.3, hy + 0.4, hx + 0.9, hy + 2.3, hx - 0.4, hy + 2.4);
    c.beginPath(); if (k.happy) { c.arc(hx, hy + 3.2, 2.2, 0, Math.PI); c.closePath(); c.fillStyle = '#fbf6ec'; c.fill(); } else { c.strokeStyle = shade(skin, -0.5); c.lineWidth = 0.9; c.moveTo(hx - 1.6, hy + (k.mad ? 4.8 : 4.3)); c.quadraticCurveTo(hx, hy + (k.mad ? 3.8 : 4.9), hx + 1.6, hy + (k.mad ? 4.8 : 4.3)); c.stroke(); }
    if (k.beard) { c.beginPath(); c.arc(0, hy + 0.6, hr * 0.88, 0.45, Math.PI - 0.45); c.quadraticCurveTo(0, hy + hr * 0.5, hr * 0.76, hy + hr * 0.4); c.fillStyle = hair; c.fill(); line(c, 0.8, '#d98f7a', hx - 1.2, hy + 4.6, hx + 1.2, hy + 4.6); }
    if (k.phones) { c.strokeStyle = '#1b1922'; c.lineWidth = 2.2; c.beginPath(); c.arc(0, hy - 1, hr * 1.06, Math.PI, TAU); c.stroke(); for (const s of [-1, 1]) oval(c, s * hr, hy + 0.5, 2.3, 3.4, k.phones); }
    for (const a of front) arm(...a);
    if (P === 'hold') { rect(c, sw - 5, sh - 5, 6, 9, '#e9f4f8aa', 0.8); rect(c, sw - 4.4, sh - 1, 4.8, 4.6, k.drink || '#f2a32e'); }
    if (P === 'smoke') { line(c, 1.3, '#f7f2e8', 3, hy + 4.6, 9, hy + 3); circ(c, 9.4, hy + 2.9, 1, '#ff7a2e'); for (let i = 0; i < 7; i++) glow(c, 11 + i * 1.8 + Math.sin(i * 2) * 2, hy - i * 4.4, 4 + i * 0.9, '#ffffff', '38'); }
    if (P === 'gun') { const gx = sw + 24, gy = sh + 3; rect(c, gx - 2, gy - 6.6, 17, 4.4, '#33343d', 0.8); rect(c, gx - 2, gy - 6.6, 17, 1.3, '#8b8e9a'); poly(c, [gx - 2, gy - 3, gx + 4, gy - 3, gx + 2, gy + 5, gx - 3, gy + 5], '#1c1b22'); c.strokeStyle = '#33343d'; c.lineWidth = 0.9; c.beginPath(); c.arc(gx + 5.4, gy - 1.4, 2, 0, Math.PI); c.stroke(); circ(c, gx, gy, 3, shade(skin, -0.05)); }
    if (P === 'dance' && k.stick) { c.save(); c.shadowColor = k.stick; c.shadowBlur = 10; line(c, 2.2, shade(k.stick, 0.5), sw + 12, sh - 22, sw + 19, sh - 27); c.restore(); }
    c.restore();
  }
  const SKIN = [['#d79a70', '#2a1a12'], ['#7a4b31', '#140d0a'], ['#efc29c', '#8a5a2a'], ['#a86b46', '#1c120d'], ['#f0c8a8', '#c9a24a'], ['#8d583b', '#3a3a3c']];
  const WEAR = ['#2b2b2e', '#d9d6cd', '#3d3d42', '#ffd400', '#1a1a1c', '#6a6a70', '#8f1d22', '#232326', '#b9b6ae', '#45484d'];
  const guest = (i) => { const [skin, hair] = SKIN[(i * 5 + 1) % 6], w = WEAR[(i * 7 + 2) % 10]; return { skin, hair, shirt: w, stripe: i % 4 === 1 ? '#f5efe2' : null, dots: null, st: [0, 2, 1, 0, 5, 2, 0, 4][i % 8], cap: i % 3 === 1 ? '#161618' : null, shades: i % 3 === 1, tee: i % 2, high: 1, leg: '#2a2735' }; };

  /* ---------- Bausteine der Orte ---------- */
  function grit(c, x, y, w, h, r, n, k = 1) { for (let i = 0; i < n; i++) { c.fillStyle = r() < 0.5 ? '#ffffff' : '#000000'; c.globalAlpha = 0.03 + r() * 0.1; const z = (0.6 + r() * 1.8) * k; c.fillRect(x + r() * w, y + r() * h, z * (1 + r()), z); } c.globalAlpha = 1; }
  function streaks(c, x, y, w, h, r, n) { for (let i = 0; i < n; i++) { const a = x + r() * w, q = 3 + r() * 12, l = h * (0.25 + r() * 0.6); rect(c, a, y, q, l, lg(c, 0, y, 0, y + l, r() < 0.25 ? '#8a5a2a2e' : '#00000040', '#00000000')); } }
  function crack(c, x, y, l, a, r, col = '#00000080') { c.strokeStyle = col; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 7; i++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * l / 7; y += Math.sin(a) * l / 7; c.lineTo(x, y); } c.stroke(); }
  // Sichtbeton: Schaltafeln, Ankerlöcher, Wasserläufer, Risse
  function beton(c, x, y, w, h, col, r, pan = 96) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); rect(c, x, y, w, h, lg(c, 0, y, 0, y + h, shade(col, 0.06), col, shade(col, -0.25)));
    for (let b = y; b < y + h; b += pan * 0.72) for (let a = x - (w % pan) / 2; a < x + w; a += pan) { rect(c, a, b, pan, pan * 0.72, (r() < 0.5 ? '#ffffff' : '#000000') + ['06', '0c', '14'][r() * 3 | 0]); line(c, 1.3, '#00000066', a, b + pan * 0.72, a, b, a + pan, b); line(c, 0.8, '#ffffff1f', a + 1.4, b + pan * 0.72, a + 1.4, b + 1.5, a + pan, b + 1.5); for (const [p, q] of [[0.16, 0.2], [0.84, 0.2], [0.16, 0.8], [0.84, 0.8]]) { circ(c, a + pan * p, b + pan * 0.72 * q, 2, '#00000088'); circ(c, a + pan * p + 0.5, b + pan * 0.72 * q + 0.6, 1.5, '#ffffff22'); } }
    streaks(c, x, y, w, h, r, w / 16); grit(c, x, y, w, h, r, w * h / 55); for (let i = 0; i < w / 130; i++) crack(c, x + r() * w, y + r() * h, 50 + r() * 60, r() * 6, r); c.restore();
  }
  function bricks(c, x, y, w, h, col, r) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); rect(c, x, y, w, h, shade(col, -0.45)); for (let j = 0, b = y; b < y + h; j++, b += 9) for (let a = x - (j % 2) * 11; a < x + w; a += 22) rect(c, a + 0.7, b + 0.7, 20.6, 7.6, shade(col, Math.round((r() - 0.5) * 8) / 20)); streaks(c, x, y, w, h, r, w / 14); grit(c, x, y, w, h, r, w * h / 90); c.restore(); }
  function tiles(c, x, y, w, h, z, col, r) { rect(c, x, y, w, h, shade(col, -0.5)); for (let b = y; b < y + h; b += z) for (let a = x; a < x + w; a += z) if (r() > 0.02) rect(c, a + 0.7, b + 0.7, z - 1.4, z - 1.4, shade(col, Math.round((r() - 0.55) * 6) / 20)); streaks(c, x, y, w, h, r, w / 10); grit(c, x, y, w, h, r, w * h / 110); }
  function ribs(c, x, y, w, h, col, r, z = 8) { for (let a = x; a < x + w; a += z) rect(c, a, y, Math.min(z, x + w - a), h, lg(c, a, 0, a + z, 0, shade(col, 0.14), col, shade(col, -0.35))); streaks(c, x, y, w, h, r, w / 18); grit(c, x, y, w, h, r, w * h / 120); }
  const hazard = (c, x, y, w, h, z = 14) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); rect(c, x, y, w, h, GELB); for (let a = x - h; a < x + w + h; a += z * 2) poly(c, [a, y + h, a + h, y, a + h + z, y, a + z, y + h], INK); grit(c, x, y, w, h, rng(3), w * h / 30); c.restore(); };
  function mesh(c, x, y, w, h, z = 11, col = '#b8b8b85a') { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = col; c.lineWidth = 0.9; c.beginPath(); for (let a = x - h; a < x + w + h; a += z) { c.moveTo(a, y); c.lineTo(a + h, y + h); c.moveTo(a, y); c.lineTo(a - h, y + h); } c.stroke(); c.restore(); }
  const pole = (c, x, y, w, h, col = '#6b6b6e') => rect(c, x - w / 2, y, w, h, lg(c, x - w / 2, 0, x + w / 2, 0, shade(col, 0.25), col, shade(col, -0.55)));
  function splat(c, x, y, z, col, r, drips = 1) { c.fillStyle = col; const n = 15, p = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, d = z * (i % 2 ? 0.52 + r() * 0.16 : 0.66 + r() * 0.5); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }); c.beginPath(); for (let i = 0; i < n; i++) { const [a, b] = p[i], [d, e] = p[(i + 1) % n]; if (i) c.quadraticCurveTo(a, b, (a + d) / 2, (b + e) / 2); else c.moveTo((a + d) / 2, (b + e) / 2); } c.quadraticCurveTo(...p[0], (p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2); c.fill(); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = z * (0.8 + r() * 0.95); circ(c, x + Math.cos(a) * d, y + Math.sin(a) * d, z * (0.02 + r() * r() * 0.1), col); } if (drips) for (let i = 0; i < 4; i++) { const a = x + (r() - 0.5) * z * 1.1, l = z * (0.5 + r() * 0.7); line(c, z * 0.055, col, a, y + z * 0.3, a, y + z * 0.3 + l); circ(c, a, y + z * 0.3 + l, z * 0.045, col); } }
  // Graffiti an der Wand: gedämpft, damit Tor und Ziele vorne bleiben
  function graf(c, s, x, y, z, f, rot = -0.07, al = 0.8) { c.save(); c.globalAlpha = al; c.translate(x, y); c.rotate(rot); c.font = z + 'px ' + GRAF; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = '#0b0b0b'; c.lineWidth = z * 0.3; c.strokeText(s, z * 0.05, z * 0.06); c.strokeStyle = '#e9e6de'; c.lineWidth = z * 0.13; c.strokeText(s, 0, 0); c.strokeStyle = '#0b0b0b'; c.lineWidth = z * 0.06; c.strokeText(s, 0, 0); c.fillStyle = f; c.fillText(s, 0, 0); c.restore(); }
  function scrawl(c, s, x, y, z, f = '#e9e6de', rot = -0.1) { c.save(); c.globalAlpha = 0.6; c.translate(x, y); c.rotate(rot); c.font = z + 'px ' + GRAF; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(s, 0, 0); c.restore(); }
  function crown(c, x, y, z, f, w = 0.13) { c.save(); c.translate(x, y); c.rotate(-0.1); c.lineJoin = c.lineCap = 'round'; const p = () => { c.beginPath(); c.moveTo(-z * 0.5, z * 0.34); c.lineTo(-z * 0.58, -z * 0.28); c.lineTo(-z * 0.24, z * 0.04); c.lineTo(0, -z * 0.46); c.lineTo(z * 0.24, z * 0.04); c.lineTo(z * 0.58, -z * 0.28); c.lineTo(z * 0.5, z * 0.34); c.closePath(); }; c.strokeStyle = '#0b0b0b'; c.lineWidth = z * (w + 0.2); p(); c.stroke(); c.fillStyle = f; p(); c.fill(); c.strokeStyle = f; c.lineWidth = z * w; c.stroke(); line(c, z * 0.07, '#0b0b0b', -z * 0.38, z * 0.2, z * 0.38, z * 0.2); c.restore(); }
  function windows(c, x, y, w, h, nx, ny, r, lit) { const a = w / nx, b = h / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const X = x + i * a + a * 0.2, Y = y + j * b + b * 0.18; rect(c, X - 1.5, Y - 1.5, a * 0.6 + 3, b * 0.62 + 3, '#0d0d0e'); rect(c, X, Y, a * 0.6, b * 0.62, r() < lit ? lg(c, 0, Y, 0, Y + b * 0.6, '#ffe2a0', '#c98a34') : '#1b1c20'); rect(c, X + a * 0.28, Y, 1.4, b * 0.62, '#0d0d0e'); } }
  function skyline(c, v, base, col, r, lit, min, max) { for (let x = -10; x < v.W + 10;) { const w = 22 + r() * 40, h = min + r() * (max - min); rect(c, x, base - h, w + 1, h + 4, col); if (lit) for (let b = base - h + 6; b < base - 6; b += 9) for (let a = x + 4; a < x + w - 5; a += 8) if (r() < lit) rect(c, a, b, 3, 4, '#d9a95a'); x += w + r() * 4; } }
  const night = (c, v) => rect(c, 0, 0, v.W, v.gy, lg(c, 0, 0, 0, v.gy, '#0d1018', '#1f2532', '#4b4038', '#8a6238'));
  function bottles(c, x, y, w, r) { for (let a = x; a < x + w - 6; a += 9) { const h = 13 + r() * 8, f = ['#3f5a3a', '#7a4a1c', '#8c8f92', '#b98a2a'][r() * 4 | 0]; rect(c, a, y - h, 6, h, f, 1); rect(c, a + 2, y - h - 5, 2.4, 6, f); rect(c, a + 1, y - h * 0.6, 4, 5, '#e9e6de'); } }

  /* Asphalt: Körnung, Flicken, Risse und abgefahrene Markierungen. pt rechnet Meter auf dem Platz in Bildpunkte um. */
  function floor(c, v, o = {}) {
    const { W, H, gy, hor, cx } = v, top = gy - 14, r = rng(o.seed || 9), pt = (x, z) => { const q = 195 / (1 + 1.5 * z / 8); return [cx + x * q, hor + (gy - hor) * q / 78]; }, near = (y) => (y - hor) / (gy - hor);
    rect(c, 0, top, W, H - top, lg(c, 0, top, 0, H, '#5c5b5d', '#48474a', '#2e2e31')); c.save(); c.beginPath(); c.rect(0, top, W, H - top); c.clip();
    for (let i = 0; i < 5; i++) { const x = (r() - 0.5) * 9, z = r() * 8 - 1, w = 0.8 + r() * 1.6, d = 0.6 + r() * 1.4; poly(c, [...pt(x, z + d), ...pt(x + w, z + d), ...pt(x + w * 1.05, z), ...pt(x - 0.1, z)], r() < 0.6 ? '#00000038' : '#ffffff0c'); }
    const specks = (n, cols, a0, a1, z) => { for (let i = 0; i < n; i++) { const y = lerp(top, H, Math.pow(r(), 0.75)), k = near(y); c.globalAlpha = a0 + r() * a1; c.fillStyle = cols[r() * cols.length | 0]; c.fillRect(r() * W, y, (0.5 + r() * z) * k, (0.4 + r() * z * 0.45) * k); } c.globalAlpha = 1; };
    specks(W * 9, ['#9b9a96', '#000000', '#6e6d6a', '#000000'], 0.08, 0.3, 1.1);
    const mark = (f, ...p) => poly(c, p.flatMap(([x, z]) => pt(x, z)), f), white = '#e4e1d8b8', gelb = '#e8c000a8', band = (f, x1, z1, x2, z2, w) => { const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz), a = -dz / l * w, b = dx / l * w; mark(f, [x1 + a, z1 + b], [x2 + a, z2 + b], [x2 - a, z2 - b], [x1 - a, z1 - b]); };
    band(white, -30, 8, 30, 8, 0.05); band(white, -3.1, 8, -3.1, 5.6, 0.045); band(white, 3.1, 8, 3.1, 5.6, 0.045); band(white, -3.1, 5.6, 3.1, 5.6, 0.05);
    for (const m of [-1, 1]) for (let i = 0; i < 6; i++) band(gelb, m * (3.7 + i * 0.55), 7.6, m * (3.3 + i * 0.55), 6.7, 0.07);   // Sperrfläche neben dem Tor
    for (const m of [-1, 1]) { band(gelb, m * 1.22, 3.9, m * 1.22, -2, 0.035); band(gelb, m * 3.4, 3.9, m * 3.4, -2, 0.035); band(gelb, m * 1.22, 3.9, m * 6, 3.9, 0.05); }
    specks(W * 7, ['#3a3a3d', '#303033', '#414144'], 0.45, 0.5, 2.6);   // Farbe abgefahren
    for (let i = 0; i < 9; i++) { const [x, y] = pt((r() - 0.5) * 8, r() * 9 - 1.5); c.save(); c.translate(x, y); c.scale(1, 0.34); crack(c, 0, 0, 90 * near(y), r() * 6, r, '#0000009c'); c.restore(); }
    for (let i = 0; i < 4; i++) { const [x, y] = pt((r() - 0.5) * 7, r() * 7 - 1); oval(c, x, y, 20 * near(y), 5 * near(y), '#00000030'); oval(c, x + 4, y, 9 * near(y), 2.4 * near(y), '#00000040'); }
    {   // gesprühte Krone auf dem Platz, flach in der Perspektive und schon etwas abgelaufen
      const [x, y] = pt(0, 3.1), k = near(y); c.save(); c.translate(x, y); c.scale(1, 0.36); c.globalAlpha = 0.36; crown(c, 0, 0, 104 * k, GELB, 0.1); c.restore(); c.globalAlpha = 1; for (let i = 0; i < 260; i++) { c.globalAlpha = 0.5 + r() * 0.5; c.fillStyle = '#48474a'; c.fillRect(x + (r() - 0.5) * 150 * k, y + (r() - 0.5) * 50 * k, (1 + r() * 5) * k, (0.6 + r() * 1.4) * k); } c.globalAlpha = 1;
    }
    c.globalCompositeOperation = 'lighter'; for (const [x, z, w, al] of [[0, 6.6, 220, '44'], [0, 1, 240, '30']]) { const [a, b] = pt(x, z); c.save(); c.translate(a, b); c.scale(1, 0.42); glow(c, 0, 0, w, '#f3ead2', al); c.restore(); } c.restore();
  }

  /* ---------- Requisiten neben dem Tor: x = Mitte, y = Boden ---------- */
  const PROPS = {
    tonne(c, x, y) { oval(c, x, y, 27, 6, '#000000a0'); rect(c, x - 20, y - 54, 40, 55, INK, 4); rect(c, x - 18, y - 52, 36, 51, lg(c, x - 18, 0, x + 18, 0, '#3a2a22', '#8a5230', '#5a3320', '#22160f'), 3); for (const q of [-37, -20]) rect(c, x - 19, y + q, 38, 3, '#00000070'); for (const [a, b] of [[-9, -30], [2, -30], [11, -30], [-4, -12], [8, -12]]) circ(c, x + a, y + b, 2.3, '#ffb020'); oval(c, x, y - 52, 18, 5, '#ffcf50'); },
    boxen(c, x, y) { oval(c, x, y, 40, 7, '#000000a0'); for (const [q, h] of [[0, 62], [62, 46]]) { rect(c, x - 34, y - q - h, 68, h, INK, 3); rect(c, x - 32, y - q - h + 2, 64, h - 4, lg(c, 0, y - q - h, 0, y - q, '#3a3a3d', '#1d1d1f'), 2); } for (const [a, b, r] of [[0, -32, 24], [-15, -86, 13], [15, -86, 13]]) { circ(c, x + a, y + b, r, '#0a0a0a'); circ(c, x + a, y + b, r * 0.84, '#4a4a4d'); circ(c, x + a, y + b, r * 0.7, '#1a1a1b'); circ(c, x + a, y + b, r * 0.28, '#6b6c6f'); } hazard(c, x - 32, y - 68, 64, 6, 6); },
    auto(c, x, y, r, f = '#8f1d22') {   // von vorn, Scheinwerfer an
      oval(c, x, y, 62, 9, '#000000b0'); for (const m of [-1, 1]) rect(c, x + m * 42 - 9, y - 18, 18, 19, INK, 4); const body = (o, col) => poly(c, [x - 56 - o, y - 10 + o, x - 57 - o, y - 38, x - 48, y - 46 - o, x - 34, y - 72 - o, x + 34, y - 72 - o, x + 48, y - 46 - o, x + 57 + o, y - 38, x + 56 + o, y - 10 + o], col); body(2.5, INK); body(0, lg(c, 0, y - 72, 0, y - 8, shade(f, 0.25), f, shade(f, -0.45)));
      poly(c, [x - 40, y - 47, x - 30, y - 67, x + 30, y - 67, x + 40, y - 47], '#15181d'); poly(c, [x - 20, y - 47, x - 12, y - 67, x + 2, y - 67, x - 6, y - 47], '#ffffff22'); rect(c, x - 27, y - 34, 54, 13, '#101011', 3); for (let i = 0; i < 3; i++) rect(c, x - 25, y - 32 + i * 4, 50, 1.4, '#55565a'); rect(c, x - 17, y - 17, 34, 9, '#e9e6de', 1); text(c, 'TR 18', x, y - 12, 8, INK);
      for (const m of [-1, 1]) { circ(c, x + m * 42, y - 30, 9, INK); circ(c, x + m * 42, y - 30, 7.4, '#fffbe0'); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x + m * 42, y - 30, 62, '#fff0b8', '90'); c.translate(x + m * 46, y + 22); c.scale(1, 0.28); glow(c, 0, 0, 80, '#fff0b8', '70'); c.restore(); } },
    kisten(c, x, y) { oval(c, x, y, 46, 7, '#000000a0'); for (const [a, b, f] of [[-23, 0, '#b3261e'], [22, 0, '#e0b400'], [-22, 28, '#e0b400'], [20, 28, '#2f6a3a'], [-6, 56, '#b3261e']]) { const X = x + a - 21, Y = y - b - 28; rect(c, X, Y, 42, 28, INK, 2); rect(c, X + 1.5, Y + 1.5, 39, 25, lg(c, 0, Y, 0, Y + 28, shade(f, 0.15), shade(f, -0.3)), 2); rect(c, X + 12, Y + 6, 18, 6, '#00000080', 2); for (let i = 0; i < 4; i++) rect(c, X + 5 + i * 9, Y - 5, 4, 6, '#6b4a20'); } },
    muell(c, x, y) { oval(c, x, y, 52, 7, '#000000a0'); for (const m of [-34, 34]) circ(c, x + m, y - 4, 5, INK); rect(c, x - 48, y - 62, 96, 56, INK, 3); rect(c, x - 46, y - 60, 92, 52, lg(c, 0, y - 60, 0, y - 8, '#4b6a4a', '#2b402c'), 2); for (let i = -2; i < 3; i++) rect(c, x + i * 18 - 1.5, y - 56, 3, 46, '#00000040'); poly(c, [x - 50, y - 62, x - 44, y - 76, x + 44, y - 76, x + 50, y - 62], '#1d1d1f'); graf(c, 'TR', x, y - 34, 30, GELB, -0.08, 1); },
    block(c, x, y) { oval(c, x, y, 52, 7, '#000000a0'); poly(c, [x - 52, y + 2, x - 42, y - 40, x + 42, y - 40, x + 52, y + 2], INK); poly(c, [x - 49, y, x - 40, y - 38, x + 40, y - 38, x + 49, y], lg(c, 0, y - 38, 0, y, '#a5a29a', '#6a6864')); hazard(c, x - 40, y - 32, 80, 12, 10); for (const m of [-26, 26]) { rect(c, x + m - 6, y - 48, 12, 9, INK, 2); circ(c, x + m, y - 53, 7, INK); circ(c, x + m, y - 53, 5.6, '#ffb020'); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x + m, y - 53, 42, '#ff9a20', '90'); c.restore(); } },
  };

  /* ---------- Orte: in der Mitte immer eine ruhige Wand für das Logo ---------- */
  const PLACES = [
    { id: 'club', akzent: '#ffd400', props: [['boxen', -254], ['tonne', 256], ['auto', 378], ['kisten', -373]], licht: '#fff6dc', name: 'Der Käfig', cast: [], paint(c, v, r) {
      const { W, gy, cx } = v; night(c, v); skyline(c, v, gy - 290, '#15171d', r, 0.34, 40, 150); mesh(c, 0, 0, W, gy - 300); for (let x = cx % 110; x < W; x += 110) pole(c, x, 0, 5, gy - 290); rect(c, 0, gy - 304, W, 4, '#77777a');
      beton(c, 0, gy - 300, W, 300, '#6c6a66', r); graf(c, 'KÄFIG', cx - 258, gy - 214, 40, '#b9b6ae', -0.07, 1); graf(c, 'BLOCK 18', cx + 262, gy - 214, 34, GELB, 0.05, 1); scrawl(c, 'kein Schiri', cx + 148, gy - 128, 15); scrawl(c, 'nur heute', cx - 150, gy - 122, 15, GELB, 0.08); crown(c, cx - 168, gy - 222, 24, '#e9e6de'); floor(c, v, { seed: 9 });
    } },
    { id: 'hof', akzent: '#ff7a3a', props: [['muell', -264], ['tonne', 252], ['kisten', 368], ['tonne', -373]], licht: '#ffe2b0', name: 'Hinterhof', cast: [['l', { skin: '#efc29c', hair: '#3a2416', shirt: '#1c1c1f', open: '#d9d6cd', st: 0, shades: 1, gold: 1, beard: 1, pose: 'gun', leg: '#161618' }], ['r', { skin: '#7a4b31', hair: '#140d0a', shirt: '#45484d', st: 2, pose: 'smoke', high: 1 }]], paint(c, v, r) {
      const { W, gy, cx } = v; bricks(c, 0, 0, W, gy, '#5e4338', r); for (const m of [-1, 1]) for (let q = 0; q < 1 + W / 700; q++) windows(c, cx + m * (200 + q * 150) - 50, 20, 100, gy - 160, 2, Math.max(2, Math.round((gy - 160) / 84)), r, 0.3);
      bricks(c, cx - 148, 0, 296, gy, '#8a5a48', r); pole(c, cx - 158, 0, 9, gy, '#3c3c3f'); for (let y = 30; y < gy; y += 74) rect(c, cx - 165, y, 14, 5, '#222224');
      for (let y = gy - 300; y < gy - 60; y += 15) line(c, 2, '#1b1b1d', cx + 156, y, cx + 178, y); pole(c, cx + 156, 0, 3, gy - 50, '#3c3c3f'); pole(c, cx + 178, 0, 3, gy - 50, '#3c3c3f'); scrawl(c, 'Ball ins Tor, Kopf in die Wolken', cx, gy - 122, 13); graf(c, 'HOF', cx + 256, gy - 206, 42, '#e9e6de', -0.07, 1); floor(c, v, { seed: 21 });
    } },
    { id: 'bar', akzent: '#ff4a5a', props: [['kisten', -260], ['boxen', 262], ['muell', 383], ['tonne', -363]], licht: '#ffd48a', name: 'Am Späti', cast: [['r', { skin: '#d79a70', hair: '#2a1a12', shirt: '#d9d6cd', st: 5, pose: 'hold', happy: 1 }]], paint(c, v, r) {
      const { W, gy, cx } = v; night(c, v); ribs(c, 0, gy - 330, W, 330, '#77756f', r, 20); for (const m of [-1, 1]) for (let q = 0; q < 2; q++) { const x = cx + m * (226 + q * 150) - 62; ribs(c, x, gy - 196, 124, 196, '#4b4c50', r, 6); rect(c, x - 4, gy - 206, 132, 12, '#2a2a2c'); graf(c, ['ZU', 'RAUS', '030', 'NEIN'][q * 2 + (m > 0)], x + 62, gy - 130, 40, q ? GELB : '#b9b6ae'); }
      rect(c, cx - 142, gy - 172, 284, 172, '#161617'); rect(c, cx - 134, gy - 164, 268, 150, lg(c, 0, gy - 164, 0, gy - 20, '#f0d79a', '#a5762e')); for (const y of [gy - 126, gy - 84]) { bottles(c, cx - 128, y, 258, r); rect(c, cx - 134, y, 268, 5, '#2a2018'); } for (const x of [-45, 45]) rect(c, cx + x - 2, gy - 164, 4, 150, '#161617');
      hazard(c, cx - 150, gy - 182, 300, 12, 9); rect(c, cx + 212, gy - 262, 74, 30, INK, 3); rect(c, cx + 215, gy - 259, 68, 24, GELB, 2); text(c, 'SPÄTI', cx + 249, gy - 246, 21, INK); floor(c, v, { seed: 33 });
    } },
    { id: 'bahn', akzent: '#ff9a3a', props: [['tonne', -250], ['auto', 276, '#3a4a5c'], ['block', -363], ['muell', 400]], licht: '#ffb870', name: 'Unter der Bahnbrücke', cast: [['l', { skin: '#a86b46', hair: '#1c120d', shirt: '#3d3d42', hood: 1, st: 0, pose: 'hold', drink: '#58b95c' }]], paint(c, v, r) {
      const { W, gy, cx } = v; night(c, v); const t = gy - 372; rect(c, 0, t, W, 52, lg(c, 0, t, 0, t + 52, '#d8b21c', '#9c7d0c')); for (let x = cx % 46 - 46; x < W; x += 46) rect(c, x + 5, t + 9, 36, 22, x % 3 < 1 ? '#3a3420' : '#ffe9b0', 3); rect(c, 0, t + 38, W, 5, '#141415');
      skyline(c, v, gy - 60, '#1b1c1f', r, 0.34, 30, 96); const b = gy - 320; rect(c, 0, b, W, 138, lg(c, 0, b, 0, b + 138, '#8a5a3c', '#6b4028', '#3a2418')); for (const y of [b, b + 126]) { rect(c, 0, y, W, 12, '#9a6a48'); line(c, 1, '#00000080', 0, y + 12, W, y + 12); for (let x = 6; x < W; x += 12) circ(c, x, y + 6, 2, '#2c2e2e'); } for (let x = cx - 148; x > -90; x -= 88) line(c, 6, '#4a2c1c', x, b + 14, x - 88, b + 124, x - 88, b + 14, x, b + 124); for (let x = cx + 148; x < W + 90; x += 88) line(c, 6, '#4a2c1c', x, b + 14, x + 88, b + 124, x + 88, b + 14, x, b + 124); streaks(c, 0, b + 12, W, 120, r, W / 9); grit(c, 0, b, W, 138, r, W * 2);
      rect(c, 0, b + 138, W, 10, '#0000008a'); for (const m of [-1, 1]) for (let q = 0; q < 1 + W / 600; q++) { const x = cx + m * (176 + q * 190); beton(c, x - 24, gy - 182, 48, 182, '#64625e', r, 60); hazard(c, x - 24, gy - 120, 48, 12, 8); } graf(c, 'GLEIS 7', cx + 262, gy - 150, 32, GELB, -0.07, 1); scrawl(c, 'Zug weg, Ball drin', cx - 290, gy - 140, 18); floor(c, v, { seed: 47 });
    } },
    { id: 'dach', akzent: '#4a90ff', props: [['auto', -274, '#d8b000'], ['boxen', 258], ['auto', -413, '#3d3d42'], ['tonne', 363]], licht: '#cfe0f5', name: 'Parkdeck 3', cast: [['r', { skin: '#7a4b31', hair: '#1c120d', shirt: '#ffd400', st: 1, pose: 'dance', stick: '#fff4b0', happy: 1, tee: 1 }]], paint(c, v, r) {
      const { W, gy, cx } = v; night(c, v); skyline(c, v, gy - 130, '#191b21', r, 0.4, 90, 230); const x = cx - 176; poly(c, [x - 5, gy - 100, x - 2, gy - 350, x + 2, gy - 350, x + 5, gy - 100], '#2c2d31'); circ(c, x, gy - 356, 15, '#3a3b40'); rect(c, x - 1.2, gy - 430, 2.4, 70, '#2c2d31'); circ(c, x, gy - 430, 2, '#ff3b30');
      beton(c, cx - 150, gy - 316, 300, 200, '#726f6a', r, 100); rect(c, cx - 156, gy - 322, 312, 9, '#8d8a84'); beton(c, 0, gy - 134, W, 134, '#5c5a57', r, 120); hazard(c, 0, gy - 140, W, 10, 12); for (const m of [-1, 1]) { const q = cx + m * 236; beton(c, q - 26, 0, 52, gy, '#6a6864', r, 70); rect(c, q - 20, gy - 250, 40, 40, GELB, 3); text(c, m < 0 ? 'P3' : 'C18', q, gy - 229, 26, INK); } scrawl(c, 'bis es hell wird', cx, gy - 122, 15); floor(c, v, { seed: 58 });
    } },
    { id: 'casino', akzent: '#2ac0d0', props: [['tonne', -252], ['block', 268], ['kisten', -363], ['auto', 393, '#8f1d22']], licht: '#b8d8e8', name: 'Am Hafen', cast: [['l', { skin: '#efc29c', hair: '#c9a24a', shirt: '#8f1d22', open: '#d9d6cd', st: 0, shades: 1, gold: 1, pose: 'hold', happy: 1 }], ['r', { skin: '#8d583b', hair: '#1c120d', shirt: '#6a6a70', st: 2, pose: 'up', happy: 1 }]], paint(c, v, r) {
      const { W, gy, cx } = v; night(c, v); for (const m of [-1, 1]) { const x = cx + m * 190; line(c, 7, '#1f2023', x, gy, x, gy - 420, x - m * 190, gy - 400); line(c, 3, '#1f2023', x, gy - 420, x + m * 60, gy - 360); for (let y = gy - 400; y < gy - 200; y += 30) line(c, 2, '#1f2023', x - 9, y, x + 9, y + 30); }
      const box = (x, y, w, h, f, s, g) => { ribs(c, x, y, w, h, f, r, 9); rect(c, x, y, w, 6, shade(f, 0.2)); rect(c, x, y + h - 6, w, 6, shade(f, -0.5)); line(c, 1.5, '#000000a0', x, y, x + w, y, x + w, y + h, x, y + h, x, y); if (s) graf(c, s, x + w / 2, y + h / 2, h * 0.42, g || '#d9d6cd', -0.04, 0.7); };
      for (let j = 0; j < 3; j++) for (let i = -3; i < 4; i++) { const w = 196, h = 104, x = cx + i * w - 98 + (j % 2 && i ? 30 * Math.sign(i) : 0), y = gy - (j + 1) * h; if (j === 2 && Math.abs(i) > 1) continue; box(i ? x : cx - 142, y, i ? w : 284, h, i || j < 1 ? ['#45484d', '#a8890f', '#5e1f22', '#2b2c30', '#7b7c7e'][(i * 2 + j * 3 + 12) % 5] : '#3f5a6b', i && (i + j) % 2 ? ['HAFEN', '18', 'FREI', 'LEER'][(i + j + 8) % 4] : ''); } floor(c, v, { seed: 64 });
    } },
    { id: 'klo', akzent: '#c8f060', props: [['boxen', -254], ['boxen', 256], ['tonne', -363], ['kisten', 368]], licht: '#e6f2c0', name: 'Unterführung', cast: [['r', { skin: '#efc29c', hair: '#8a5a2a', shirt: '#232326', stripe: '#d9d6cd', st: 0, high: 1, tee: 1 }]], paint(c, v, r) {
      const { W, gy, cx } = v; tiles(c, 0, 0, W, gy, 17, '#a3a894', r); beton(c, 0, 0, W, Math.max(30, gy - 342), '#4b4a48', r); for (let x = cx - 360; x < W; x += 180) { rect(c, x - 50, gy - 340, 100, 8, '#2a2a2c'); rect(c, x - 46, gy - 333, 92, 4, '#fff8dc'); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, gy - 320, 130, '#f3e6b8', '60'); c.restore(); }
      rect(c, 0, gy - 150, W, 16, INK); hazard(c, 0, gy - 148, W, 12, 12); graf(c, 'UNTEN', cx - 256, gy - 222, 40, GELB, -0.07, 1); graf(c, 'RAUSCH', cx + 262, gy - 218, 34, '#d8242c', 0.06, 1); scrawl(c, 'wer hier steht, bleibt', cx + 150, gy - 110, 14, INK); splat(c, cx - 180, gy - 200, 18, '#1a1a1c', r); rect(c, 0, gy - 134, W, 134, '#00000040'); floor(c, v, { seed: 71 });
    } },
    { id: 'strasse', akzent: '#ff3a4a', props: [['auto', -274, '#8f1d22'], ['tonne', 254], ['muell', -413], ['boxen', 363]], licht: '#fff0d0', name: 'Plattenbau', cast: [['l', { skin: '#8d583b', hair: '#1c120d', shirt: '#2c2c30', open: '#ffd400', st: 1, pose: 'smoke' }], ['r', { skin: '#efc29c', hair: '#3a2416', shirt: '#b9b6ae', st: 2, pose: 'hold', happy: 1 }]], paint(c, v, r) {
      const { W, gy, cx } = v; night(c, v); for (const m of [-1, 1]) for (let q = 0; q < 1 + W / 560; q++) { const w = 170, x = m < 0 ? cx - 148 - (q + 1) * w - q * 16 : cx + 148 + q * (w + 16); beton(c, x, q * 46, w, gy, '#55544f', r, 56); windows(c, x + 6, q * 46 + 12, w - 12, gy - 110 - q * 46, 4, Math.round(gy / 54), r, 0.28); }
      beton(c, cx - 148, gy - 334, 296, 334, '#716f69', r, 99); scrawl(c, 'Spielen verboten', cx - 74, gy - 118, 14, '#8f1d22'); for (const m of [-1, 1]) { const x = cx + m * 172; pole(c, x, gy - 150, 5, 150); rect(c, x - 11, gy - 196, 22, 52, INK, 4); for (let i = 0; i < 3; i++) circ(c, x, gy - 186 + i * 16, 5.6, i === (m > 0 ? 0 : 1) ? ['#ff3b30', GELB][i] : '#2a2a2c'); hazard(c, cx + m * 262 - 36, gy - 122, 72, 16, 10); } floor(c, v, { seed: 85 });
    } },
    { id: 'halle', akzent: '#ff6a1a', props: [['tonne', -252], ['block', 268], ['boxen', -363], ['tonne', 363]], licht: '#ffb070', name: 'Stahlwerk', level: 3, cast: [['l', { skin: '#a86b46', hair: '#1c120d', shirt: '#161618', stripe: '#ffd400', st: 1, pose: 'dance', happy: 1, tee: 1 }]], paint(c, v, r) {
      const { W, gy, cx } = v; rect(c, 0, 0, W, gy, '#141415'); ribs(c, 0, 0, W, gy, '#35373a', r, 12); c.save(); c.globalCompositeOperation = 'lighter'; for (const m of [-1, 1]) glow(c, cx + m * 230, gy - 90, 180, '#ff8a2a', '60'); c.restore();
      for (const m of [-1, 1]) { const x = cx + m * 236; rect(c, x - 54, gy - 190, 108, 190, '#1d1d1f', 6); rect(c, x - 38, gy - 120, 76, 90, lg(c, 0, gy - 120, 0, gy - 30, '#ffdf8a', '#ff8a2a', '#8f2a0c'), 30); for (let i = -2; i < 3; i++) rect(c, x + i * 16 - 2, gy - 122, 4, 94, '#141415'); } ribs(c, cx - 146, gy - 322, 292, 322, '#7a4a30', r, 24); rect(c, cx - 152, gy - 330, 304, 12, '#2a2a2c'); hazard(c, cx - 146, gy - 136, 292, 14, 12);
      for (const m of [-1, 1]) for (const q of [160, 320]) { const x = cx + m * q; rect(c, x - 13, 0, 26, gy, lg(c, x - 13, 0, x + 13, 0, '#5a5c5e', '#7b7d7f', '#2a2b2d')); for (let y = 14; y < gy; y += 26) { circ(c, x - 8, y, 2, '#1d1d1f'); circ(c, x + 8, y, 2, '#1d1d1f'); } hazard(c, x - 13, gy - 128, 26, 50, 8); } floor(c, v, { seed: 92 });
    } },
    { id: 'tunnel', akzent: '#ffc020', props: [['block', -268], ['boxen', 258], ['tonne', -373], ['block', 393]], licht: '#ffd060', name: 'Tunnelbaustelle', level: 6, cast: [['r', { skin: '#efc29c', hair: '#1c120d', shirt: '#ffd400', stripe: '#e9e6de', st: 0, cap: '#ffd400', pose: 'up', happy: 1 }]], paint(c, v, r) {
      const { W, gy, cx } = v; rect(c, 0, 0, W, gy, '#2f2e2c'); beton(c, 0, 0, W, gy, '#4d4b48', r, 130); for (let n = 6; n > 0; n--) { const k = 150 + n * 34; c.beginPath(); c.moveTo(cx - k, gy); c.lineTo(cx - k, gy - 190); c.ellipse(cx, gy - 190, k, k * 0.86, 0, Math.PI, TAU); c.lineTo(cx + k, gy); c.closePath(); c.fillStyle = n % 2 ? '#3b3936' : '#5b5955'; c.fill(); c.strokeStyle = '#00000080'; c.lineWidth = 2; c.stroke(); for (const m of [-1, 1]) { const x = cx + m * (k - 12); circ(c, x, gy - 214, 4, '#fff3c0'); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, gy - 214, 46, '#ffc83a', '50'); c.restore(); } }
      beton(c, cx - 150, gy - 326, 300, 326, '#8a7448', r, 100); hazard(c, cx - 150, gy - 334, 300, 12, 12); hazard(c, cx - 150, gy - 138, 300, 12, 12); graf(c, 'TIEFER', cx + 262, gy - 196, 34, GELB, -0.07, 1); grit(c, 0, 0, W, gy, r, W * 4); floor(c, v, { seed: 99 });
    } },
  ];

  /* ---------- Logo: 600 x 330, direkt auf die Wand gesprüht ---------- */
  function logo(c) {
    const r = rng(12), put = (s, x, y, z, f, al = 'left') => { c.font = z + 'px ' + GRAF; c.textAlign = al; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; for (let i = 9; i > 0; i--) { c.strokeStyle = '#0a0a0a'; c.lineWidth = z * 0.2; c.strokeText(s, x + i * 1.3, y + i * 1.5); } c.strokeStyle = '#f4f1e8'; c.lineWidth = z * 0.17; c.strokeText(s, x, y); c.strokeStyle = '#0a0a0a'; c.lineWidth = z * 0.095; c.strokeText(s, x, y); c.fillStyle = f; c.fillText(s, x, y); return c.measureText(s).width; };
    glow(c, 300, 180, 300, '#000000', '70'); splat(c, 486, 96, 70, GELB, r, 1); splat(c, 74, 262, 46, '#0d0d0d', r, 1); c.save(); c.translate(300, 170); c.rotate(-0.06); c.translate(-300, -170);
    const z = 142; put('T', 92, 142, z, '#f7f5ee'); ball(c, 236, 94, 50, 0.35, 0.3, { base: '#f7f5ee', patch: '#0d0d0d', metal: 0 }); c.lineWidth = 7; c.strokeStyle = '#0a0a0a'; c.beginPath(); c.arc(236, 94, 51, 0, TAU); c.stroke(); put('R-', 292, 142, z, '#f7f5ee');
    c.font = '100px ' + GRAF; const w = c.measureText('RAUSCH').width, k = 54000 / w, x = 300 - w * k / 200; put('RAUSCH', x, 292, k, lg(c, 0, 180, 0, 300, '#ffe45a', GELB, '#f0a800'));
    c.save(); c.font = k + 'px ' + GRAF; c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 900; i++) { const y = 170 + Math.pow(r(), 2) * 130; c.globalAlpha = 0.1 + r() * 0.25; circ(c, r() * 600, y, 0.6 + r() * 1.5, r() < 0.5 ? '#ffffff' : '#a86a00'); } c.restore();
    for (const [a, l] of [[88, 30], [196, 44], [318, 24], [402, 38], [506, 28]]) { line(c, 7, GELB, a, 276, a, 290 + l); circ(c, a, 290 + l, 5, GELB); line(c, 1.6, '#fff6c0', a - 1.5, 280, a - 1.5, 284 + l); }
    crown(c, 240, 24, 50, GELB); c.restore();
    c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { c.globalAlpha = 0.15 + r() * 0.5; const a = r() * 600, b = r() * 330; c.fillRect(a, b, 0.8 + r() * 2.4, 0.6 + r() * 1.4); } for (let i = 0; i < 5; i++) { c.globalAlpha = 0.6; crack(c, r() * 600, r() * 300, 150, r() * 6, r, '#000000'); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  /* ---------- Ziele: runde Scheiben mit farbigem Ring ---------- */
  const ICON = {
    shot(c) { poly(c, [-40, -46, 40, -46, 31, 50, -31, 50], '#ffffffd0'); poly(c, [-35, -16, 35, -16, 28, 40, -28, 40], lg(c, -30, 0, 30, 0, '#ffc04a', '#ef8a1c', '#b8560c')); c.save(); c.rotate(0.2); rect(c, -20, -24, 24, 24, '#fff6dccc', 4); c.restore(); c.save(); c.rotate(-0.3); rect(c, 4, -8, 21, 21, '#fff6dcb0', 4); c.restore(); line(c, 3, '#c9b9a0', -40, -46, -31, 50, 31, 50, 40, -46); oval(c, 0, -46, 40, 7, '#fffdf4'); line(c, 5, '#ffffffc0', -30, -36, -24, 34); },
    pill(c) { oval(c, 5, 9, 55, 47, '#0003'); oval(c, 0, 5, 54, 46, '#b82566'); oval(c, 0, -5, 54, 45, lg(c, -40, -40, 40, 40, '#ffa6cd', '#ff5fa5', '#e23a84')); c.strokeStyle = '#b82566'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, -4, 24, 0.35, Math.PI - 0.35); c.stroke(); for (const s of [-1, 1]) oval(c, s * 13, -20, 5, 8, '#b82566'); c.lineWidth = 5; c.strokeStyle = '#ffffff90'; c.beginPath(); c.arc(0, -4, 44, 3.6, 4.5); c.stroke(); },
    coke(c) { c.lineCap = 'round'; const r = rng(4); c.save(); c.rotate(-0.42); for (const y of [-26, 0, 26]) { line(c, 13, '#dfe8f2', -40, y, 38, y); line(c, 8, '#ffffff', -40, y - 1.5, 38, y - 1.5); for (let i = 0; i < 26; i++) circ(c, -48 + r() * 96, y + (r() - 0.5) * 24, 0.8 + r() * 1.5, '#fff'); } c.restore(); c.save(); c.translate(24, 26); c.rotate(-0.95); rect(c, -34, -9, 68, 18, lg(c, 0, -9, 0, 9, '#c9efc4', '#7fbf83', '#3f7f52'), 4); oval(c, 34, 0, 4, 9, '#2f5f3f'); for (const x of [-20, 0, 18]) rect(c, x, -9, 4, 18, '#3f7f5270'); c.restore(); },
    joint(c) { for (let i = -3; i < 4; i++) { c.save(); c.translate(0, 28); c.rotate(i * 0.46); const L = 74 - Math.abs(i) * 11; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(14, -L * 0.5, 0, -L); c.quadraticCurveTo(-14, -L * 0.5, 0, 0); c.fillStyle = i % 2 ? '#2f9a4c' : '#3fb35c'; c.fill(); line(c, 1.6, '#1f7038', 0, 0, 0, -L * 0.85); c.restore(); } c.save(); c.translate(4, 18); c.rotate(-0.5); poly(c, [-54, -5, 40, -12, 40, 12, -54, 5], lg(c, 0, -11, 0, 11, '#fffdf4', '#e3d6bd')); rect(c, -56, -5, 17, 10, '#d9a86a'); oval(c, 41, 0, 7, 11, '#ff7a2e'); oval(c, 43, 0, 4, 7, '#ffd93b'); c.restore(); },
    speed(c) { rect(c, -38, -46, 76, 94, lg(c, -38, -46, 38, 48, '#f4fbffd0', '#c4d8e4d0'), 7); rect(c, -38, -46, 76, 13, '#e5383b', 5); poly(c, [-32, 42, -32, 12, -14, 2, 10, 10, 32, -2, 32, 42], '#f3e3a0'); poly(c, [8, -34, -22, 10, -3, 10, -10, 42, 24, -6, 5, -6, 18, -34], '#17111d'); poly(c, [6, -30, -16, 7, 2, 7, -5, 32, 19, -3, 0, -3, 13, -30], '#ffd93b'); c.strokeStyle = '#8fa6b4'; c.lineWidth = 2.4; c.beginPath(); c.roundRect(-38, -46, 76, 94, 7); c.stroke(); },
    water(c) { rect(c, -9, -60, 18, 13, '#1f5fb0', 3); c.beginPath(); c.moveTo(-9, -48); c.lineTo(9, -48); c.quadraticCurveTo(26, -32, 25, -14); c.lineTo(25, 48); c.quadraticCurveTo(25, 56, 16, 56); c.lineTo(-16, 56); c.quadraticCurveTo(-25, 56, -25, 48); c.lineTo(-25, -14); c.quadraticCurveTo(-26, -32, -9, -48); c.closePath(); c.fillStyle = lg(c, -25, 0, 25, 0, '#c9efff', '#5cbcf2', '#2b86cf'); c.fill(); rect(c, -25, -8, 50, 30, '#fffdf4'); text(c, 'H2O', 0, 8, 24, '#1f5fb0'); line(c, 4, '#ffffffc0', -17, -24, -17, 44); },
  };
  function disc(c, kind) {   // Radius 100: schwarzer Rand, gelber Ring mit schwarzen Kerben; Wasser ist blau, weil es hilft
    const f = kind === 'water' ? '#4db4f0' : GELB, dark = kind === 'coke'; circ(c, 5, 9, 101, '#00000088'); circ(c, 0, 0, 102, INK); circ(c, 0, 0, 95, lg(c, -70, -70, 70, 70, shade(f, 0.3), f, shade(f, -0.25)));
    for (let i = 0; i < 16; i++) { c.save(); c.rotate(i / 16 * TAU); poly(c, [-7, -96, 5, -96, 9, -78, -3, -78], INK); c.restore(); } circ(c, 0, 0, 79, INK); circ(c, 0, 0, 74, dark ? lg(c, -60, -60, 60, 60, '#55565a', '#2a2a2d', '#161618') : lg(c, -60, -60, 60, 60, '#faf8f0', '#e6e2d6', '#bdb8aa')); grit(c, -52, -52, 104, 104, rng(6), 160); c.save(); c.scale(0.98, 0.98); ICON[kind](c); c.restore();
  }

  /* ---------- Ball mit echten Fünfecken ---------- */
  const ICO = (() => { const g = (1 + Math.sqrt(5)) / 2, n = Math.hypot(1, g), v = []; for (const a of [-1, 1]) for (const b of [-g, g]) v.push([0, a / n, b / n], [a / n, b / n, 0], [b / n, 0, a / n]); return v; })();
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const NB = ICO.map((v) => ICO.map((w, j) => j).filter((j) => { const d = dot(v, ICO[j]); return d > 0.4 && d < 0.5; }));
  const rot = ([x, y, z], a, b) => { [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; [x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)]; return [x, y, z]; };
  function ball(c, x, y, r, a, b, look) {
    c.save(); c.translate(x, y); c.save(); circ(c, 0, 0, r); c.clip(); c.fillStyle = look.base; c.fillRect(-r, -r, 2 * r, 2 * r); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = shade(look.patch, 0.25); c.lineWidth = Math.max(0.5, r * 0.03);
    const V = ICO.map((v) => rot(v, a, b));
    V.forEach((m, i) => {
      const cor = NB[i].map((j) => { const q = [0, 1, 2].map((k) => m[k] * 0.68 + V[j][k] * 0.32), l = Math.hypot(...q); return q.map((k) => k / l); });
      NB[i].forEach((j, k) => { const e = [0, 1, 2].map((n) => m[n] + V[j][n]), l = Math.hypot(...e); if (e[2] > 0 && cor[k][2] > 0) { c.beginPath(); c.moveTo(cor[k][0] * r, cor[k][1] * r); c.lineTo(e[0] / l * r, e[1] / l * r); c.stroke(); } });
      if (m[2] < -0.05) return; const u = cross(m, Math.abs(m[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]), w = cross(m, u); cor.sort((p, q) => Math.atan2(dot(p, w), dot(p, u)) - Math.atan2(dot(q, w), dot(q, u)));
      c.beginPath(); cor.forEach((p) => c.lineTo(p[0] * r, p[1] * r)); c.closePath(); c.fillStyle = look.patch; c.fill();
    });
    let g = c.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.05, -r * 0.1, -r * 0.12, r * 1.25); g.addColorStop(0, look.metal ? '#ffffffff' : '#fff8e4b0'); g.addColorStop(0.3, look.metal ? '#ffffff40' : '#fff8e418'); g.addColorStop(0.62, '#140a1638'); g.addColorStop(0.92, '#140a16c0'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); c.restore();
  }

  root.TR_WORLD = { TAU, PROPS, SIGN, GRAF, GELB, INK, hazard, splat, crown, logo, pole, mesh, grit, TINT, PLACES, lerp, cl, rng, shade, circ, oval, rect, poly, line, lg, glow, text, man, guest, disc, ball };
})(globalThis);
