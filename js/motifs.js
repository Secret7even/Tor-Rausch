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
    { id: 'razzia', light: '#3f74ff', draw(c) {
      for (const [x, s] of [[196, 1], [452, -1]]) {
        c.save(); c.translate(x, 0); c.scale(s, 1); c.fillStyle = c.strokeStyle = '#000';
        shape(c, (p) => { p.moveTo(-58, 372); p.lineTo(-62, 210); p.bezierCurveTo(-60, 164, -40, 158, -16, 152); p.lineTo(18, 152); p.bezierCurveTo(46, 158, 60, 170, 60, 210); p.lineTo(56, 372); }); c.beginPath(); c.ellipse(0, 112, 32, 38, 0, 0, TAU); c.fill(); c.fillRect(-15, 138, 30, 24);
        shape(c, (p) => { p.moveTo(-38, 112); p.bezierCurveTo(-42, 58, 42, 58, 38, 112); p.lineTo(46, 116); p.lineTo(40, 126); p.lineTo(-38, 122); });   // Helm
        limb(c, 27, -48, 196, -62, 250, -16, 262); limb(c, 27, 48, 194, 78, 240, 62, 268);
        puff(c, 58, 266, 74, 1, '255,255,255'); puff(c, 58, 266, 26, 1, '255,255,255');   // Taschenlampe blendet nach vorn
        c.restore();
      }
    } },
    { id: 'feuer', light: '#ff9a3c', draw(c) {
      c.save(); c.translate(204, 128); c.rotate(-0.42); head(c, 0, 0, 0.98); c.restore();
      shape(c, (p) => { p.moveTo(178, 184); p.bezierCurveTo(132, 192, 114, 214, 112, 260); p.lineTo(112, 372); p.lineTo(268, 372); p.lineTo(268, 256); p.bezierCurveTo(264, 210, 250, 192, 224, 182); });
      limb(c, 26, 250, 220, 306, 246, 330, 190); limb(c, 7, 332, 200, 326, 128); limb(c, 26, 128, 222, 92, 280, 120, 330);
      c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 46; i++) { const u = i / 46, s = Math.sin(i * 7.3), q = Math.cos(i * 3.1); puff(c, 262 + u * 330 + q * 10, 96 - u * 34 + s * 66 * u, 12 + u * 48, 0.5 - u * 0.2, u < 0.4 ? '255,244,214' : '255,196,120'); } c.globalCompositeOperation = 'source-over';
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
