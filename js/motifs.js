/* TORRAUSCH – Schattenbilder auf der Leinwand hinter dem Tor. Jede Stunde ein anderes. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const limb = (c, w, ...p) => { c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const shape = (c, f) => { c.beginPath(); f(c); c.closePath(); c.fill(); };
  const puff = (c, x, y, r, a, rgb = '0,0,0') => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  // Oberkörper im Anzug, von der Hüfte aufwärts, Kopf im Profil nach rechts
  function head(c, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k);
    shape(c, (p) => { p.moveTo(-26, 34); p.bezierCurveTo(-48, 6, -40, -46, 2, -48); p.bezierCurveTo(26, -48, 34, -34, 34, -18); p.lineTo(35, -8); p.lineTo(45, 8); p.lineTo(36, 12); p.lineTo(38, 20); p.lineTo(34, 24); p.lineTo(36, 30); p.bezierCurveTo(34, 42, 24, 42, 12, 40); p.lineTo(14, 70); p.lineTo(-30, 70); });
    c.restore();
  }
  // Ganze Figur aus Gelenken: h Kopf, n Schulter, p Hüfte, a Arme (Ellbogen, Hand), l Beine (Knie, Fuß)
  function body(c, { h, n, p, a, l, w = 58 }) {
    c.beginPath(); c.ellipse(h[0], h[1], 23, 29, 0, 0, TAU); c.fill(); limb(c, 21, h[0], h[1] + 10, n[0], n[1]); const s = w / 2;
    shape(c, (q) => { q.moveTo(n[0] - s * 0.5, n[1] - 6); q.lineTo(n[0] + s * 0.5, n[1] - 6); q.lineTo(n[0] + s, n[1] + 12); q.lineTo(p[0] + s * 0.78, p[1]); q.lineTo(p[0] - s * 0.78, p[1]); q.lineTo(n[0] - s, n[1] + 12); });
    for (const x of a) limb(c, 21, n[0] + Math.sign(x[0] - n[0]) * s * 0.72, n[1] + 10, ...x);
    for (const x of l) { limb(c, 28, p[0] + Math.sign(x[0] - p[0]) * s * 0.3, p[1] - 4, ...x); limb(c, 14, x[2], x[3], x[2] + Math.sign(x[2] - p[0]) * 14, x[3]); }
  }
  const MOTIFS = [
    { id: 'dj', draw(c) {
      c.fillRect(150, 262, 340, 110); for (const x of [222, 418]) { c.beginPath(); c.ellipse(x, 258, 56, 13, 0, 0, TAU); c.fill(); }
      shape(c, (p) => { p.moveTo(262, 270); p.bezierCurveTo(258, 190, 262, 160, 300, 152); p.lineTo(340, 152); p.bezierCurveTo(378, 160, 382, 190, 378, 270); });
      c.beginPath(); c.ellipse(320, 108, 27, 35, 0, 0, TAU); c.fill(); c.fillRect(307, 130, 26, 30); limb(c, 9, 291, 108, 296, 78, 320, 68, 344, 78, 349, 108); for (const x of [289, 351]) { c.beginPath(); c.ellipse(x, 110, 10, 16, 0, 0, TAU); c.fill(); }
      limb(c, 25, 276, 176, 236, 214, 226, 252); limb(c, 25, 364, 176, 412, 130, 424, 54); limb(c, 13, 424, 50, 428, 22); limb(c, 9, 420, 48, 408, 30);
    } },
    { id: 'pistole', draw(c) {
      head(c, 214, 98, 1.05);
      shape(c, (p) => { p.moveTo(190, 158); p.bezierCurveTo(140, 168, 116, 190, 112, 240); p.lineTo(108, 370); p.lineTo(290, 370); p.lineTo(284, 250); p.bezierCurveTo(284, 200, 268, 168, 232, 158); });
      shape(c, (p) => { p.moveTo(236, 172); p.lineTo(420, 146); p.lineTo(424, 172); p.lineTo(262, 222); }); c.beginPath(); c.arc(432, 158, 17, 0, TAU); c.fill(); limb(c, 9, 436, 150, 460, 153);
      shape(c, (p) => { p.moveTo(424, 122); p.lineTo(546, 122); p.lineTo(546, 142); p.lineTo(474, 146); p.lineTo(468, 158); p.lineTo(452, 158); p.lineTo(448, 198); p.lineTo(420, 194); p.lineTo(428, 146); }); c.fillRect(534, 115, 7, 9); c.fillRect(428, 116, 9, 8); limb(c, 5, 452, 164, 474, 164, 476, 144);
      for (let i = 0; i < 9; i++) puff(c, 566 + Math.sin(i * 1.3) * 14, 118 - i * 13, 12 + i * 3, 0.28 - i * 0.024);
    } },
    { id: 'schlaegerei', draw(c) {
      body(c, { h: [218, 92], n: [222, 128], p: [196, 236], a: [[262, 146, 338, 104], [178, 168, 226, 186]], l: [[236, 296, 226, 366], [150, 292, 104, 362]] }); c.beginPath(); c.arc(346, 102, 15, 0, TAU); c.fill(); c.beginPath(); c.arc(232, 188, 14, 0, TAU); c.fill();
      body(c, { h: [392, 84], n: [410, 122], p: [440, 226], a: [[462, 116, 512, 72], [372, 172, 330, 206]], l: [[404, 292, 426, 366], [498, 284, 520, 362]] });
      for (let i = 0; i < 9; i++) { const q = -2.3 + i * 0.5, r = 34 + (i % 2) * 16; limb(c, 4, 362 + Math.cos(q) * 24, 84 + Math.sin(q) * 24, 362 + Math.cos(q) * r, 84 + Math.sin(q) * r); }
    } },
    { id: 'deal', light: '#ffb04a', draw(c) {
      c.fillRect(0, 0, 74, 372); c.fillRect(574, 0, 66, 372); c.fillRect(74, 0, 500, 16); limb(c, 7, 324, 14, 324, 42); shape(c, (p) => { p.moveTo(292, 62); p.lineTo(306, 40); p.lineTo(342, 40); p.lineTo(356, 62); }); puff(c, 324, 74, 60, 1, '255,255,255'); c.fillStyle = '#000';
      body(c, { h: [204, 108], n: [204, 142], p: [200, 246], w: 80, a: [[242, 206, 304, 212], [160, 206, 186, 250]], l: [[222, 306, 224, 366], [184, 306, 176, 366]] }); shape(c, (p) => { p.moveTo(168, 142); p.bezierCurveTo(156, 62, 214, 48, 238, 92); p.lineTo(232, 106); p.lineTo(226, 146); });   // Kapuze
      body(c, { h: [444, 104], n: [444, 140], p: [448, 246], w: 84, a: [[406, 204, 344, 214], [490, 206, 474, 252]], l: [[426, 306, 420, 366], [466, 306, 474, 366]] }); c.fillRect(398, 84, 78, 9); c.beginPath(); c.arc(444, 86, 29, Math.PI, 0); c.fill();   // Mütze
      c.fillRect(302, 200, 24, 30); c.save(); c.translate(338, 200); c.rotate(-0.3); c.fillRect(-14, -8, 34, 17); c.restore();
    } },
    { id: 'jagd', light: '#4d7dff', draw(c) {
      for (const [x, w, h] of [[0, 70, 150], [76, 54, 104], [138, 74, 176], [222, 48, 122], [280, 82, 84], [370, 56, 160], [434, 70, 112], [512, 50, 188], [568, 72, 134]]) c.fillRect(x, 262 - h, w, h);
      c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 60; i++) { const x = (i * 97) % 630, y = 130 + (i * 53) % 110; if (c.getImageData(x, y, 1, 1).data[0] < 6 && c.getImageData(x + 8, y + 10, 1, 1).data[0] < 6) c.fillRect(x, y, 5, 7); }
      const sky = c.createLinearGradient(0, 236, 0, 300); sky.addColorStop(0, 'rgba(255,255,255,0)'); sky.addColorStop(0.5, 'rgba(255,255,255,.95)'); c.fillStyle = sky; c.fillRect(0, 236, 640, 100); c.fillStyle = '#000'; c.fillRect(0, 334, 640, 38);
      const car = (x, low) => { c.save(); c.translate(x, 0); c.fillStyle = '#000'; shape(c, (p) => { p.moveTo(0, 322); p.lineTo(4, 288); p.lineTo(46, 278); p.lineTo(78, low ? 254 : 246); p.lineTo(158, low ? 254 : 246); p.lineTo(196, 280); p.lineTo(244, 290); p.lineTo(250, 322); }); for (const q of [54, 198]) { c.beginPath(); c.arc(q, 322, 23, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,255,255,.8)'; shape(c, (p) => { p.moveTo(62, 278); p.lineTo(84, 260); p.lineTo(114, 260); p.lineTo(114, 278); }); shape(c, (p) => { p.moveTo(122, 260); p.lineTo(153, 260); p.lineTo(176, 278); p.lineTo(122, 278); }); c.fillStyle = '#8a8a8a'; for (const q of [54, 198]) { c.beginPath(); c.arc(q, 322, 9, 0, TAU); c.fill(); } puff(c, 250, 298, 60, 1, '255,255,255'); c.restore(); };
      car(362, true); car(40, false); c.fillStyle = '#000'; c.fillRect(136, 234, 40, 13); puff(c, 142, 232, 52, 1, '255,255,255'); puff(c, 172, 232, 34, 0.8, '255,255,255');
    } },
    { id: 'poker', light: '#5fe08a', draw(c) {
      limb(c, 5, 320, 0, 320, 30); shape(c, (p) => { p.moveTo(262, 66); p.quadraticCurveTo(320, 2, 378, 66); }); puff(c, 320, 84, 90, 1, '255,255,255'); c.fillStyle = '#000';
      for (const [x, y, k, hat] of [[122, 150, 1, 1], [320, 138, 0.94, 0], [518, 150, 1, 2]]) { c.save(); c.translate(x, y); c.scale(k, k); shape(c, (p) => { p.moveTo(-74, 160); p.bezierCurveTo(-78, 70, -58, 50, -18, 42); p.lineTo(18, 42); p.bezierCurveTo(58, 50, 78, 70, 74, 160); }); c.beginPath(); c.ellipse(0, 0, 28, 36, 0, 0, TAU); c.fill(); c.fillRect(-13, 24, 26, 24); if (hat === 1) { c.beginPath(); c.ellipse(0, -18, 54, 9, 0, 0, TAU); c.fill(); shape(c, (p) => { p.moveTo(-31, -18); p.lineTo(-26, -56); p.quadraticCurveTo(0, -46, 26, -56); p.lineTo(31, -18); }); } if (hat === 2) { c.beginPath(); c.arc(0, -10, 35, 2.6, 6.9); c.fill(); shape(c, (p) => { p.moveTo(-34, -10); p.lineTo(-38, 34); p.lineTo(-20, 30); p.lineTo(-20, -6); }); shape(c, (p) => { p.moveTo(34, -10); p.lineTo(38, 34); p.lineTo(20, 30); p.lineTo(20, -6); }); } c.restore(); }
      c.beginPath(); c.ellipse(320, 306, 296, 40, 0, 0, TAU); c.fill(); c.fillRect(24, 306, 592, 66);
      for (const x of [178, 462]) for (let i = 0; i < 4; i++) { c.save(); c.translate(x, 262); c.rotate(-0.5 + i * 0.33); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-13, -44, 26, 40, 4); c.fill(); c.strokeStyle = '#000'; c.lineWidth = 3; c.stroke(); c.restore(); }
      c.fillStyle = c.strokeStyle = '#000'; for (const [x, n] of [[256, 5], [290, 8], [324, 6]]) for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#d8d8d8' : '#1a1a1a'; c.beginPath(); c.roundRect(x, 288 - i * 7, 28, 6, 2); c.fill(); } for (let i = 0; i < 6; i++) { c.save(); c.translate(388, 288 - i * 7); c.rotate(Math.sin(i * 4) * 0.08); c.fillStyle = '#e8e8e8'; c.fillRect(-25, -3, 50, 6); c.fillStyle = '#000'; c.fillRect(-5, -3, 10, 6); c.restore(); }
    } },
    { id: 'raverin', draw(c) {
      c.fillRect(206, 306, 228, 66); c.fillStyle = '#666'; for (const x of [262, 378]) { c.beginPath(); c.arc(x, 342, 24, 0, TAU); c.fill(); } c.fillStyle = '#000';
      limb(c, 26, 306, 196, 286, 250, 290, 292); limb(c, 26, 334, 196, 372, 240, 362, 292); limb(c, 21, 286, 298, 276, 300); limb(c, 21, 364, 298, 378, 300);
      shape(c, (p) => { p.moveTo(284, 104); p.lineTo(354, 104); p.lineTo(362, 156); p.lineTo(356, 210); p.lineTo(284, 210); p.lineTo(278, 156); });   // weite Jacke
      limb(c, 22, 294, 116, 246, 90, 232, 38); limb(c, 22, 346, 116, 396, 98, 420, 50); limb(c, 7, 232, 36, 224, 12); limb(c, 7, 232, 36, 240, 10); c.beginPath(); c.arc(424, 44, 12, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(322, 66, 21, 27, 0.12, 0, TAU); c.fill(); c.fillRect(312, 84, 18, 24); limb(c, 15, 308, 48, 276, 58, 254, 90, 262, 116);   // Zopf fliegt
    } },
    { id: 'hund', draw(c) {
      shape(c, (p) => { p.moveTo(96, 372); p.bezierCurveTo(110, 270, 160, 250, 214, 214); p.bezierCurveTo(230, 160, 236, 120, 262, 92); p.lineTo(256, 22); p.lineTo(298, 74); p.bezierCurveTo(330, 74, 350, 88, 366, 108); p.lineTo(462, 134); p.bezierCurveTo(478, 140, 476, 158, 462, 164); p.lineTo(384, 172); p.lineTo(448, 190); p.bezierCurveTo(452, 204, 440, 210, 424, 208); p.lineTo(352, 202); p.bezierCurveTo(330, 230, 336, 280, 372, 330); p.lineTo(384, 372); });   // Dobermann
      c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { shape(c, (p) => { p.moveTo(396 + i * 13, 170 - i); p.lineTo(406 + i * 13, 169 - i); p.lineTo(401 + i * 13, 183 - i * 0.5); }); } c.beginPath(); c.ellipse(338, 112, 8, 4.500, 0.3, 0, TAU); c.fill(); c.strokeStyle = '#d0d0d0'; limb(c, 15, 224, 200, 280, 226, 344, 214); c.fillStyle = '#d0d0d0'; for (const [x, y] of [[236, 206], [262, 218], [290, 226], [318, 221], [340, 214]]) shape(c, (p) => { p.moveTo(x - 7, y + 4); p.lineTo(x + 7, y + 6); p.lineTo(x - 2, y + 27); });
    } },
    { id: 'motorrad', light: '#ff5a3c', draw(c) {
      c.fillRect(0, 344, 640, 28); for (const x of [196, 452]) { c.lineWidth = 17; c.beginPath(); c.arc(x, 288, 50, 0, TAU); c.stroke(); limb(c, 3, x - 46, 288, x + 46, 288); limb(c, 3, x, 242, x, 334); limb(c, 3, x - 33, 255, x + 33, 321); limb(c, 3, x + 33, 255, x - 33, 321); }
      limb(c, 13, 452, 288, 414, 178); limb(c, 9, 414, 180, 374, 160); limb(c, 16, 196, 288, 306, 296); shape(c, (p) => { p.moveTo(160, 220); p.lineTo(276, 224); p.quadraticCurveTo(330, 176, 408, 196); p.lineTo(414, 226); p.lineTo(372, 306); p.lineTo(270, 312); p.lineTo(236, 246); }); limb(c, 13, 250, 318, 120, 322);
      shape(c, (p) => { p.moveTo(210, 226); p.bezierCurveTo(206, 160, 238, 116, 296, 108); p.lineTo(322, 132); p.bezierCurveTo(286, 160, 280, 190, 276, 230); }); limb(c, 23, 300, 126, 330, 172, 378, 162); limb(c, 30, 244, 222, 326, 236, 296, 306); c.beginPath(); c.ellipse(326, 86, 35, 34, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; shape(c, (p) => { p.moveTo(334, 74); p.lineTo(359, 78); p.lineTo(358, 94); p.lineTo(336, 92); });
      puff(c, 432, 194, 84, 1, '255,255,255'); for (let i = 0; i < 10; i++) puff(c, 108 - i * 11, 318 - i * 7, 14 + i * 4, 0.22);
    } },
    { id: 'koffer', light: '#7ddc8c', draw(c) {
      shape(c, (p) => { p.moveTo(150, 40); p.lineTo(490, 40); p.lineTo(510, 196); p.lineTo(130, 196); }); c.fillStyle = '#3a3a3a'; shape(c, (p) => { p.moveTo(170, 58); p.lineTo(470, 58); p.lineTo(486, 184); p.lineTo(154, 184); }); c.fillStyle = '#000'; shape(c, (p) => { p.moveTo(130, 204); p.lineTo(510, 204); p.lineTo(560, 338); p.lineTo(80, 338); });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const y = 214 + r * 38, k = 1 + r * 0.13, x = 320 + (i - 3) * 60 * k; c.fillStyle = '#e4e4e4'; c.fillRect(x + 3, y, 54 * k - 4, 30); c.fillStyle = '#8a8a8a'; c.fillRect(x + 3, y + 24, 54 * k - 4, 6); c.fillStyle = '#111'; c.beginPath(); c.arc(x + 27 * k, y + 13, 12, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.font = '700 19px Outfit, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('€', x + 27 * k, y + 20); }
      for (const [x, y, r] of [[206, 96, -0.4], [300, 132, 0.25], [404, 88, -0.15], [446, 150, 0.5], [226, 160, 0.15]]) { c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = '#e4e4e4'; c.fillRect(-32, -15, 64, 30); c.fillStyle = '#222'; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); c.fillRect(-27, -10, 7, 5); c.fillRect(20, 5, 7, 5); c.restore(); }   // Scheine fliegen
      c.fillStyle = c.strokeStyle = '#000'; for (const q of [-1, 1]) { limb(c, 46, 320 + q * 330, 372, 320 + q * 262, 306); limb(c, 13, 320 + q * 262, 292, 320 + q * 216, 268); limb(c, 13, 320 + q * 260, 304, 320 + q * 208, 288); limb(c, 13, 320 + q * 260, 316, 320 + q * 212, 308); }
    } },
    { id: 'heli', light: '#6f9dff', draw(c) {
      for (const [x, w, h] of [[0, 84, 96], [90, 60, 140], [156, 92, 70], [254, 56, 118], [316, 88, 60], [410, 62, 146], [478, 80, 88], [564, 76, 124]]) c.fillRect(x, 372 - h, w, h);
      const g = c.createLinearGradient(300, 150, 220, 372); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,.25)'); c.fillStyle = g; shape(c, (p) => { p.moveTo(292, 158); p.lineTo(308, 162); p.lineTo(300, 372); p.lineTo(120, 372); }); c.fillStyle = '#000';
      shape(c, (p) => { p.moveTo(250, 118); p.bezierCurveTo(256, 74, 310, 64, 360, 72); p.bezierCurveTo(392, 78, 400, 92, 404, 98); p.lineTo(548, 84); p.lineTo(562, 46); p.lineTo(578, 46); p.lineTo(572, 102); p.lineTo(410, 124); p.bezierCurveTo(390, 154, 290, 164, 262, 146); }); limb(c, 7, 332, 70, 332, 44); limb(c, 6, 150, 46, 514, 40); limb(c, 5, 290, 150, 284, 176); limb(c, 5, 360, 150, 366, 176); limb(c, 6, 254, 178, 396, 178); limb(c, 4, 552, 34, 588, 74); c.fillStyle = 'rgba(255,255,255,.7)'; shape(c, (p) => { p.moveTo(264, 116); p.bezierCurveTo(270, 90, 290, 84, 310, 84); p.lineTo(310, 118); });
    } },
    { id: 'tunnel', draw(c) {
      c.fillRect(0, 0, 640, 372); const g = c.createRadialGradient(320, 190, 10, 320, 190, 190); g.addColorStop(0, '#fff'); g.addColorStop(1, '#6a6a6a'); c.fillStyle = g; c.beginPath(); c.moveTo(170, 310); c.lineTo(170, 176); c.arc(320, 176, 150, Math.PI, 0); c.lineTo(470, 310); c.closePath(); c.fill();
      c.fillStyle = '#5a5a5a'; shape(c, (p) => { p.moveTo(170, 310); p.lineTo(470, 310); p.lineTo(600, 372); p.lineTo(40, 372); }); for (const r of [186, 226, 268]) { c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 6; c.beginPath(); c.arc(320, 176, r, Math.PI, 0); c.stroke(); }
      c.fillStyle = c.strokeStyle = '#000'; c.beginPath(); c.ellipse(320, 106, 22, 28, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(320, 92, 42, 7, 0, 0, TAU); c.fill(); shape(c, (p) => { p.moveTo(296, 92); p.lineTo(300, 62); p.quadraticCurveTo(320, 70, 340, 62); p.lineTo(344, 92); });
      shape(c, (p) => { p.moveTo(306, 130); p.lineTo(334, 130); p.lineTo(366, 150); p.lineTo(372, 226); p.lineTo(362, 292); p.lineTo(278, 292); p.lineTo(268, 226); p.lineTo(274, 150); }); limb(c, 20, 302, 286, 298, 318); limb(c, 20, 338, 286, 346, 326); shape(c, (p) => { p.moveTo(290, 322); p.lineTo(354, 328); p.lineTo(400, 372); p.lineTo(236, 372); });   // Mantel, Hut, langer Schatten
    } },
    { id: 'automat', light: '#ffc83c', draw(c) {
      c.beginPath(); c.roundRect(330, 34, 190, 338, 18); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(348, 52, 154, 40, 8); c.fill(); c.fillStyle = '#000'; c.font = '30px Anton, Impact, sans-serif'; c.textAlign = 'center'; c.fillText('JACKPOT', 425, 83); for (let i = 0; i < 3; i++) { c.fillStyle = '#fff'; c.fillRect(350 + i * 52, 112, 46, 76); c.fillStyle = '#000'; c.font = '58px Anton, Impact, sans-serif'; c.fillText('7', 373 + i * 52, 173); }
      c.fillStyle = '#bbb'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(364 + i * 30, 216, 8, 0, TAU); c.fill(); } c.fillRect(362, 300, 126, 34); c.fillStyle = '#000'; for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(372 + (i * 37) % 108, 332 - (i % 4) * 7, 8, 4, 0, 0, TAU); c.fill(); }
      limb(c, 10, 520, 190, 546, 176, 546, 96); c.beginPath(); c.arc(546, 90, 16, 0, TAU); c.fill(); body(c, { h: [202, 92], n: [200, 130], p: [192, 240], w: 76, a: [[246, 80, 262, 30], [150, 82, 138, 32]], l: [[212, 304, 220, 366], [164, 302, 150, 366]] });
    } },
    { id: 'rauch', draw(c) {
      shape(c, (p) => { p.moveTo(120, 372); p.bezierCurveTo(130, 300, 170, 300, 198, 280); p.bezierCurveTo(120, 262, 96, 180, 118, 108); p.bezierCurveTo(138, 38, 226, 16, 282, 46); p.bezierCurveTo(318, 66, 322, 92, 322, 112); p.bezierCurveTo(322, 126, 328, 134, 348, 160); p.bezierCurveTo(352, 168, 344, 172, 334, 173); p.lineTo(340, 184); p.bezierCurveTo(346, 190, 342, 195, 332, 197); p.lineTo(338, 206); p.bezierCurveTo(338, 212, 332, 214, 330, 218); p.bezierCurveTo(334, 246, 312, 252, 268, 246); p.bezierCurveTo(262, 286, 280, 312, 340, 330); p.lineTo(352, 372); });
      limb(c, 26, 402, 372, 396, 290); limb(c, 13, 396, 296, 382, 232); limb(c, 12, 402, 290, 398, 230); limb(c, 7, 340, 196, 424, 222); puff(c, 428, 223, 14, 1, '255,255,255');
      for (let i = 0; i < 24; i++) { const u = i / 24; puff(c, 372 + u * 200 + Math.sin(i * 2.1) * 12, 176 - u * 112 + Math.cos(i * 1.7) * 22 * u, 14 + u * 36, 0.2); }
    } },
  ];
  function paint(canvas, m) {
    canvas.width = 640; canvas.height = 372; const c = canvas.getContext('2d');
    const g = c.createRadialGradient(330, 170, 20, 330, 186, 380); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#b4b4b4'); g.addColorStop(1, '#2c2c2c'); c.fillStyle = g; c.fillRect(0, 0, 640, 372);
    c.fillStyle = c.strokeStyle = '#000'; c.lineCap = c.lineJoin = 'round'; m.draw(c); return canvas;
  }
  root.TR_MOTIFS = { MOTIFS, paint };
})(globalThis);
