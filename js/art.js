/* TORRAUSCH – alles Gezeichnete: Figuren, Funken, Kulissen, Tore. Reines Canvas, keine Bilddateien. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;

  function blob(c, fill, path) { c.beginPath(); path(c); c.fillStyle = fill; c.fill(); }
  function line(c, color, width, path) {
    c.beginPath(); path(c); c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.stroke();
  }
  function neon(c, color, width, alpha, path) {   // Leuchten ohne shadowBlur: der ist auf Handys zu langsam
    c.save();
    for (const [w, a] of [[width * 5, 0.1], [width * 2.6, 0.22], [width, 1]]) { c.globalAlpha = a * alpha; line(c, color, w, path); }
    c.restore();
  }
  function eye(c, x, y, r, look, mood) {
    blob(c, '#fff', (p) => p.arc(x, y, r, 0, TAU));
    const lx = (look || 0) * r * 0.35;
    if (mood === 'sad') line(c, '#000', r * 0.35, (p) => { p.moveTo(x - r * 0.5, y - r * 0.5); p.lineTo(x + r * 0.5, y + r * 0.5); p.moveTo(x + r * 0.5, y - r * 0.5); p.lineTo(x - r * 0.5, y + r * 0.5); });
    else blob(c, '#000', (p) => p.arc(x + lx, y - r * 0.25, r * (mood === 'happy' ? 0.62 : 0.48), 0, TAU));
  }
  function mouth(c, x, y, w, mood) {
    if (mood === 'happy') blob(c, '#000', (p) => { p.arc(x, y - 2, w, 0, Math.PI); p.closePath(); });
    else line(c, '#000', 3, (p) => (mood === 'sad' ? p.arc(x, y + w, w, Math.PI * 1.15, Math.PI * 1.85) : p.arc(x, y - w * 0.6, w, Math.PI * 0.2, Math.PI * 0.8)));
  }

  /* Alle Figuren: Füße bei y = 0, Kopf bei etwa y = -80, der Funke kommt oben heraus. */
  const FIGURES = [
    { id: 'toaster', name: 'Toasta Nervosa', text: 'Hat Lampenfieber und zwei Schlitze.', price: 0, draw(c, t, m, look) {
      for (const x of [-16, 16]) { line(c, '#fff', 4, (p) => { p.moveTo(x, -18); p.lineTo(x + Math.sin(t * 6 + x) * 2, -4); }); blob(c, '#d4ff3a', (p) => p.ellipse(x + (x > 0 ? 4 : -4), -3, 10, 5, 0, 0, TAU)); }
      line(c, '#ff3d8b', 6, (p) => { p.moveTo(34, -40); p.quadraticCurveTo(50, -44, 48, -60 + Math.sin(t * 5) * 6); p.moveTo(-34, -40); p.quadraticCurveTo(-50, -34, -48, -22); });
      blob(c, '#ff3d8b', (p) => p.roundRect(-36, -70, 72, 54, 16));
      blob(c, '#c21d61', (p) => p.roundRect(-36, -28, 72, 12, [0, 0, 16, 16]));
      blob(c, '#ffd0e2', (p) => p.roundRect(-28, -66, 34, 5, 3));
      blob(c, '#000', (p) => { p.roundRect(-22, -73, 18, 6, 3); p.roundRect(4, -73, 18, 6, 3); });
      eye(c, -13, -50, 10, look, m); eye(c, 13, -50, 10, look, m);
      line(c, '#000', 2.5, (p) => { for (const s of [-1, 1]) for (const k of [0, 5, 10]) { p.moveTo(s * (13 + k), -60 + k * 0.4); p.lineTo(s * (15 + k * 1.5), -65 + k * 0.4); } });
      mouth(c, 0, -32, 8, m);
    } },
    { id: 'qualle', name: 'Herr Quallmann', text: 'Kommt immer pünktlich, nie trocken.', price: 60, draw(c, t, m, look) {
      for (let i = -3; i <= 3; i++) line(c, i % 2 ? '#19e3ff' : '#0fa3c4', 5, (p) => { p.moveTo(i * 9, -36); p.quadraticCurveTo(i * 11 + Math.sin(t * 4 + i) * 8, -20, i * 10 + Math.sin(t * 4 + i + 1) * 6, -2); });
      blob(c, '#ff8a1f', (p) => p.roundRect(34, -24, 26, 20, 4)); line(c, '#ff8a1f', 3, (p) => p.arc(47, -25, 6, Math.PI, 0));
      line(c, '#19e3ff', 5, (p) => { p.moveTo(28, -40); p.quadraticCurveTo(48, -46, 47, -30); });
      blob(c, '#19e3ff', (p) => { p.moveTo(-38, -36); p.bezierCurveTo(-40, -92, 40, -92, 38, -36); p.quadraticCurveTo(28, -28, 19, -36); p.quadraticCurveTo(10, -28, 0, -36); p.quadraticCurveTo(-10, -28, -19, -36); p.quadraticCurveTo(-28, -28, -38, -36); });
      blob(c, '#c9f8ff', (p) => p.ellipse(-18, -66, 9, 4, -0.7, 0, TAU));
      eye(c, -11, -52, 9, look, m); eye(c, 13, -52, 9, look, m); mouth(c, 1, -40, 6, m);
      blob(c, '#ff3d8b', (p) => { p.moveTo(-4, -33); p.lineTo(4, -33); p.lineTo(7, -14); p.lineTo(0, -7); p.lineTo(-7, -14); });
    } },
    { id: 'schnecke', name: 'Discoschnecke Gerda', text: 'Tanzt seit Dienstag denselben Schritt.', price: 140, draw(c, t, m, look) {
      blob(c, '#ff8a1f', (p) => { p.moveTo(-46, 0); p.quadraticCurveTo(-30, -16, 10, -14); p.quadraticCurveTo(24, -16, 24, -46); p.quadraticCurveTo(36, -60, 46, -46); p.quadraticCurveTo(50, 0, 26, 0); });
      for (const [x, d] of [[30, -4], [42, 5]]) { line(c, '#ff8a1f', 5, (p) => { p.moveTo(x, -48); p.lineTo(x + d, -72 + Math.sin(t * 5 + x) * 3); }); eye(c, x + d, -76 + Math.sin(t * 5 + x) * 3, 8, look, m); }
      mouth(c, 37, -36, 5, m);
      c.save(); c.beginPath(); c.arc(-8, -42, 32, 0, TAU); c.fillStyle = '#6d6a7a'; c.fill(); c.clip();
      const col = ['#fff', '#d4ff3a', '#ff3d8b', '#19e3ff', '#a9a5b8', '#dcd9e6'];
      for (let r = 0; r < 7; r++) for (let q = 0; q < 8; q++) { c.fillStyle = col[(r * 5 + q * 3 + Math.floor(t * 2 + r * 0.7 + q * 0.4)) % 6]; const y = -74 + r * 9.4, w = 8 * Math.sqrt(Math.max(0.1, 1 - Math.pow((y + 46) / 34, 2))); c.fillRect(-8 + (q - 4) * w + 0.7, y, w - 1.4, 8); }
      c.restore();
      line(c, '#fff', 3, (p) => p.arc(-8, -42, 32, Math.PI * 1.1, Math.PI * 1.6));
    } },
    { id: 'baron', name: 'Baron Dreibein', text: 'Sieht alles, versteht wenig.', price: 260, draw(c, t, m, look) {
      for (const [x, k] of [[-20, 0], [0, 2], [20, 4]]) { line(c, '#d4ff3a', 5, (p) => { p.moveTo(x * 0.7, -22); p.quadraticCurveTo(x * 1.6, -14, x + Math.sin(t * 6 + k) * 3, -4); }); blob(c, '#ff3d8b', (p) => p.ellipse(x + 3, -3, 9, 5, 0, 0, TAU)); }
      blob(c, '#fff', (p) => p.arc(0, -42, 28, 0, TAU));
      blob(c, '#d9d2e4', (p) => { p.arc(0, -42, 28, 0.2, Math.PI - 0.2); p.quadraticCurveTo(0, -26, 27, -37); });
      line(c, '#ff3d8b', 1.6, (p) => { p.moveTo(-26, -36); p.lineTo(-17, -34); p.lineTo(-14, -28); p.moveTo(25, -34); p.lineTo(17, -31); });
      const lx = (look || 0) * 7;
      blob(c, '#7a2cff', (p) => p.arc(lx, -46, 14, 0, TAU)); blob(c, '#000', (p) => p.arc(lx, -47, m === 'happy' ? 9 : 6.5, 0, TAU)); blob(c, '#fff', (p) => p.arc(lx - 4, -52, 3, 0, TAU));
      if (m === 'sad') blob(c, '#7a2cff', (p) => { p.arc(0, -42, 28.5, Math.PI * 1.05, Math.PI * 1.95); p.closePath(); });
      line(c, '#000', 5, (p) => { p.moveTo(-14, -24); p.quadraticCurveTo(-7, -31, 0, -25); p.quadraticCurveTo(7, -31, 14, -24); });
      blob(c, '#7a2cff', (p) => { p.roundRect(-17, -92, 34, 26, 3); p.roundRect(-28, -69, 56, 7, 3); }); blob(c, '#d4ff3a', (p) => p.rect(-17, -75, 34, 6));
    } },
    { id: 'foehnix', name: 'Der Föhnix', text: 'Aufgestiegen aus der warmen Luft.', price: 420, draw(c, t, m, look) {
      const f = Math.sin(t * 9) * 5;
      for (const s of [-1, 1]) { blob(c, '#ff3d8b', (p) => { p.moveTo(s * 18, -46); p.quadraticCurveTo(s * 40, -74 + f, s * 58, -66 + f); p.quadraticCurveTo(s * 48, -52, s * 54, -44 + f); p.quadraticCurveTo(s * 40, -40, s * 42, -28 + f); p.quadraticCurveTo(s * 26, -28, s * 18, -30); }); blob(c, '#ffd21f', (p) => { p.moveTo(s * 18, -42); p.quadraticCurveTo(s * 34, -58 + f, s * 42, -52 + f); p.quadraticCurveTo(s * 32, -38, s * 18, -34); }); line(c, '#ffd21f', 4, (p) => { p.moveTo(s * 9, -14); p.lineTo(s * 10, -2); p.moveTo(s * 10, -2); p.lineTo(s * 18, -1); }); }
      blob(c, '#ff5a1f', (p) => { p.moveTo(-15, -84); p.lineTo(15, -84); p.lineTo(19, -64); p.quadraticCurveTo(30, -12, 0, -10); p.quadraticCurveTo(-30, -12, -19, -64); });
      blob(c, '#000', (p) => p.roundRect(-18, -90, 36, 9, 3)); blob(c, '#ffd21f', (p) => p.rect(-13, -87, 26, 2.5));
      eye(c, -9, -56, 8, look, m); eye(c, 9, -56, 8, look, m);
      blob(c, '#ffd21f', (p) => { p.moveTo(-7, -46); p.lineTo(7, -46); p.lineTo(0, m === 'happy' ? -30 : -37); });
      line(c, '#b8330a', 3, (p) => { for (const y of [-26, -21]) { p.moveTo(-8, y); p.lineTo(8, y); } });
    } },
    { id: 'lampe', name: 'Professorin Schirm', text: 'Hat eine Leuchte und acht Theorien.', price: 650, draw(c, t, m, look) {
      const n = Math.sin(t * 3) * 4;
      for (const x of [-12, 12]) blob(c, '#ffd21f', (p) => { p.moveTo(x - 7, -22); p.lineTo(x + 7, -22); p.lineTo(x + 7, -7); p.quadraticCurveTo(x + (x > 0 ? 18 : 8), -6, x + (x > 0 ? 18 : 7), 0); p.lineTo(x - (x > 0 ? 7 : 18), 0); p.quadraticCurveTo(x - (x > 0 ? 7 : 18), -6, x - 7, -7); });
      line(c, '#fff', 6, (p) => { p.moveTo(0, -20); p.quadraticCurveTo(n, -30, 0, -42); });
      line(c, '#fff', 3, (p) => { p.moveTo(0, -30); p.lineTo(-26, -24 + n); p.moveTo(0, -30); p.lineTo(26, -36 - n); });
      blob(c, '#19e3ff', (p) => p.rect(22, -52 - n, 18, 22)); line(c, '#000', 2, (p) => { p.moveTo(26, -46 - n); p.lineTo(36, -46 - n); p.moveTo(26, -40 - n); p.lineTo(34, -40 - n); });
      blob(c, 'rgba(255,240,150,.35)', (p) => p.ellipse(0, -36, 30, 9, 0, 0, TAU));
      blob(c, '#7a2cff', (p) => { p.moveTo(-17, -88); p.lineTo(17, -88); p.lineTo(35, -42); p.quadraticCurveTo(0, -30, -35, -42); });
      blob(c, '#a873ff', (p) => { p.moveTo(-13, -88); p.lineTo(-5, -88); p.lineTo(-17, -38); p.lineTo(-30, -41); });
      eye(c, -10, -58, 9, look, m); eye(c, 11, -58, 9, look, m);
      line(c, '#ffd21f', 2.5, (p) => { p.arc(-10, -58, 11, 0, TAU); p.moveTo(22, -58); p.arc(11, -58, 11, 0, TAU); });
      mouth(c, 0, -43, 6, m);
    } },
  ];

  const star = (p, n, R, r) => { for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, d = i % 2 ? r : R; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } p.closePath(); };
  const SPARKS = [
    { id: 'funke', name: 'Hausfunke', text: 'Der Klassiker. Knistert höflich.', price: 0, trail: '#ffffff', draw(c, t) { c.rotate(t * 9); blob(c, '#ffd21f', (p) => star(p, 6, 15, 6)); blob(c, '#fff', (p) => p.arc(0, 0, 6, 0, TAU)); } },
    { id: 'ente', name: 'Eil-Ente', text: 'Quietscht mit Überschall.', price: 40, trail: '#ffd21f', draw(c) { blob(c, '#ffd21f', (p) => { p.ellipse(0, 5, 14, 9, 0, 0, TAU); }); blob(c, '#ffd21f', (p) => p.arc(5, -6, 8, 0, TAU)); blob(c, '#ff5a1f', (p) => p.ellipse(14, -5, 5, 2.5, 0, 0, TAU)); blob(c, '#000', (p) => p.arc(7, -8, 1.8, 0, TAU)); line(c, '#e09a00', 2, (p) => p.arc(-3, 4, 5, 0.2, 2.6)); } },
    { id: 'brezel', name: 'Brezel X-9', text: 'Aerodynamisch umstritten.', price: 90, trail: '#ff8a1f', draw(c, t) { c.rotate(Math.sin(t * 12) * 0.4); line(c, '#e0751a', 5, (p) => { p.moveTo(-8, 11); p.bezierCurveTo(8, 0, 18, -4, 11, -11); p.bezierCurveTo(5, -16, 0, -8, 0, -5); p.bezierCurveTo(0, -8, -5, -16, -11, -11); p.bezierCurveTo(-18, -4, -8, 0, 8, 11); }); for (const [x, y] of [[-10, -9], [10, -8], [0, 5], [-5, 9]]) blob(c, '#fff', (p) => p.arc(x, y, 1.5, 0, TAU)); } },
    { id: 'blase', name: 'Panikblase', text: 'Platzt nur innerlich.', price: 170, trail: '#19e3ff', draw(c, t) { c.scale(1 + Math.sin(t * 14) * 0.08, 1 - Math.sin(t * 14) * 0.08); blob(c, 'rgba(25,227,255,.35)', (p) => p.arc(0, 0, 14, 0, TAU)); line(c, '#c9f8ff', 2.5, (p) => p.arc(0, 0, 14, 0, TAU)); eye(c, -5, -1, 4, 0); eye(c, 5, -1, 4, 0); line(c, '#fff', 2, (p) => p.arc(0, 8, 2.5, 0, TAU)); } },
    { id: 'socke', name: 'Einzelsocke', text: 'Sucht seit Jahren die andere.', price: 300, trail: '#d4ff3a', draw(c, t) { c.rotate(Math.sin(t * 8) * 0.3); blob(c, '#d4ff3a', (p) => { p.moveTo(-8, -15); p.lineTo(4, -15); p.lineTo(4, 2); p.quadraticCurveTo(16, 4, 14, 10); p.quadraticCurveTo(12, 15, 2, 13); p.quadraticCurveTo(-9, 12, -8, 0); }); blob(c, '#ff3d8b', (p) => { p.rect(-8, -11, 12, 4); p.rect(-8, -3, 12, 4); }); } },
  ];

  /* Kulissen: Farben und Form der acht Bögen. Jeder erleuchtete Bogen steht für eine Multiplikator-Stufe. */
  const round = (u) => Math.sqrt(Math.max(0, 1 - u * u));
  const SCENES = [
    { id: 'bogen', name: 'Rundbogenrevue', text: 'Pink, Limette, große Geste.', price: 0, a: '#ff3d8b', b: '#d4ff3a', shape: round },
    { id: 'zacken', name: 'Zackenhalle', text: 'Bitte nicht anlehnen.', price: 80, a: '#ff7a1a', b: '#19e3ff', shape: (u) => (1 - Math.abs(u)) * 0.85 + 0.15 * Math.abs(((Math.abs(u) * 5) % 2) - 1) },
    { id: 'welle', name: 'Wackelbad', text: 'Hier steht nichts still.', price: 200, a: '#19c8ff', b: '#ffd21f', shape: (u, t) => round(u) * 0.9 + 0.08 * Math.sin(u * 14 + t * 2) },
    { id: 'treppe', name: 'Treppenamt', text: 'Zuständig für Aufstieg.', price: 380, a: '#ff4b3a', b: '#7dffb0', shape: (u) => Math.ceil((1 - Math.abs(u)) * 5) / 5 },
  ];

  function arch(c, scene, w, h, t) {
    return (p) => {
      p.moveTo(-w, 0);
      for (let i = 0; i <= 60; i++) { const u = Math.sin((i / 60 - 0.5) * Math.PI); p.lineTo(u * w, -h * (0.55 + 0.45 * scene.shape(u, t))); }
      p.lineTo(w, 0);
    };
  }

  function drawGate(c, g, colors, front) {
    const grow = g.dead ? 1 + (0.38 - g.dead) * 2.2 : Math.min(1, 0.4 + g.age * 4), al = g.dead ? g.dead / 0.38 : 1;
    const w = g.w * grow, h = g.w * 0.34 * grow;
    c.save(); c.translate(g.x, -g.y);
    if (!front) {
      c.globalAlpha = 0.28 * al; blob(c, colors.a, (p) => p.ellipse(0, 0, w, h, 0, 0, TAU)); c.globalAlpha = 1;
      neon(c, colors.a, 5, al, (p) => p.ellipse(0, 0, w, h, 0, Math.PI, TAU));
      if (!g.dead) neon(c, colors.b, 2.5, 0.9, (p) => p.ellipse(0, 0, w * 0.3, h * 0.36, 0, 0, TAU));
    } else {
      neon(c, colors.a, 6, al, (p) => p.ellipse(0, 0, w, h, 0, 0, Math.PI));
      c.globalAlpha = al; line(c, '#fff', 1.8, (p) => p.ellipse(0, 0, w, h, 0, 0.25, Math.PI - 0.25));
      for (const s of [-1, 1]) blob(c, '#fff', (p) => p.arc(s * w, 0, 5.5, 0, TAU));
    }
    c.restore();
  }

  function drawCloud(c, k, t) {
    c.save(); c.translate(k.x, -k.y + Math.sin(t * 3) * 2);
    blob(c, '#8f8a9c', (p) => { p.arc(-16, 4, 13, 0, TAU); p.moveTo(30, 4); p.arc(16, 4, 14, 0, TAU); p.moveTo(17, -5); p.arc(1, -5, 17, 0, TAU); });
    blob(c, '#625d70', (p) => p.roundRect(-26, 8, 53, 10, 5));
    eye(c, -7, -4, 6, 0); eye(c, 8, -4, 6, 0);
    line(c, '#000', 3, (p) => { p.moveTo(-15, -13); p.lineTo(-3, -8); p.moveTo(16, -13); p.lineTo(4, -8); p.moveTo(-6, 11); p.quadraticCurveTo(0, 4, 7, 11); });
    c.restore();
  }

  // Vorschau für Shop und Rangliste
  function preview(canvas, kind, item, size) {
    canvas.width = canvas.height = size * 2;
    const c = canvas.getContext('2d'), k = size * 2;
    c.save();
    if (kind === 'figure') { c.translate(k / 2, k * 0.93); c.scale(k / 118, k / 118); item.draw(c, 0.6, 'happy', 0); }
    else if (kind === 'spark') { c.translate(k / 2, k / 2); c.scale(k / 48, k / 48); item.draw(c, 0.1); }
    else { c.translate(k / 2, k * 0.95); for (let i = 0; i < 5; i++) neon(c, i % 2 ? item.b : item.a, k / 60, 1, arch(c, item, k * (0.1 + i * 0.085), k * (0.36 + i * 0.13), 1)); }
    c.restore();
  }

  root.TR_ART = { FIGURES, SPARKS, SCENES, neon, blob, line, arch, drawGate, drawCloud, preview, TAU };
})(globalThis);
