/* TORRAUSCH – die 3D-Welt: Club, Tor, Ball, Ziele, Menschen und der Rausch-Filter über dem Bild.
   Alles entsteht im Code, es gibt keine Bilddateien. */
(function (root) {
  'use strict';
  const T = root.THREE, E = root.TR_ENGINE, G = E.GOAL, TAU = Math.PI * 2;
  const SCENES = [
    { id: 'keller', name: 'Keller', text: 'Rotes Licht, niedrige Decke, kein Empfang.', price: 0, a: '#ff2a2a', b: '#ffd9c8', fog: '#2a0506' },
    { id: 'halle', name: 'Kraftwerkshalle', text: 'Kaltes Licht auf altem Beton.', price: 80, a: '#4f9dff', b: '#e8f3ff', fog: '#07162c' },
    { id: 'morgen', name: 'Sechs Uhr früh', text: 'Durch die Dachluke kommt schon Sonne.', price: 200, a: '#ff9a3d', b: '#fff0cf', fog: '#33190a' },
    { id: 'saeure', name: 'Säurebad', text: 'Grüne Laser, nasse Wände.', price: 380, a: '#6dff4a', b: '#f0ffe0', fog: '#0a230a' },
  ];
  const BALLS = [
    { id: 'klassik', name: 'Klassiker', text: 'Weiß, schwarz, abgewetzt.', price: 0, base: '#e9e6df', patch: '#15151a', rough: 0.5, metal: 0 },
    { id: 'asphalt', name: 'Asphalt', text: 'Hat schon jede Einfahrt gesehen.', price: 60, base: '#3a3a40', patch: '#d8482f', rough: 0.85, metal: 0 },
    { id: 'chrom', name: 'Chrom', text: 'Spiegelt alles, auch dich.', price: 220, base: '#d5d8de', patch: '#8f949e', rough: 0.08, metal: 1 },
    { id: 'gold', name: 'Goldrand', text: 'Zu teuer für diesen Laden.', price: 420, base: '#c99a3a', patch: '#1a1408', rough: 0.22, metal: 1 },
  ];

  let R, scene, cam, env, ballMesh, ballMirror, floor, netMesh, frameMat, lampMats = [], crowd = [], beams = [], lasers = [], wall, L1, L2, amb;
  let world, mirror, props = new Map(), bodies = new Map(), shards = [], shardMesh, look = {}, W = 1, H = 1, ratio = 1, slow = 0, netKick = null, spin = 0;
  let rtScene, rtA, rtB, rtOld, rtNew, quad, quadCam, matBlur, matTrail, matOut, beat = 0, still = null;
  const tmp = () => new T.Vector3();

  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const tex = (w, h, draw, srgb = true) => { const t = new T.CanvasTexture(canvas(w, h, draw)); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const std = (o) => new T.MeshStandardMaterial(Object.assign({ envMap: env || null, envMapIntensity: 0.8 }, o));
  const glow = (color, map, o) => new T.MeshBasicMaterial(Object.assign({ color, map, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }, o));
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  const lathe = (pts, seg = 28) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);
  const noise = (x) => { const v = Math.sin(x * 127.1) * 43758.5453; return v - Math.floor(v); };
  let soft;

  /* ---------- Texturen ---------- */
  function ballTexture(b) {
    // Fünfecke sitzen auf den Ecken eines Ikosaeders, Nähte laufen zwischen den Feldern
    const p = (1 + Math.sqrt(5)) / 2, V = [], F = [];
    for (const [a, c] of [[1, p], [-1, p], [1, -p], [-1, -p]]) V.push([0, a, c], [a, c, 0], [c, 0, a]);
    const n = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
    const dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2]; const P = V.map(n);
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (dot(P[i], P[j]) > 0.4 && dot(P[j], P[k]) > 0.4 && dot(P[i], P[k]) > 0.4) F.push(n([0, 1, 2].map((q) => P[i][q] + P[j][q] + P[k][q])));
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = rgb(b.base), B = rgb(b.patch);
    return tex(512, 256, (c, w, h) => {
      const im = c.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const th = y / h * Math.PI, ph = x / w * TAU, d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
        let a1 = -1, a2 = -1, pent = false;
        for (const q of P) { const v = dot(d, q) - 0.017; if (v > a1) { a2 = a1; a1 = v; pent = true; } else if (v > a2) a2 = v; }
        for (const q of F) { const v = dot(d, q); if (v > a1) { a2 = a1; a1 = v; pent = false; } else if (v > a2) a2 = v; }
        const seam = Math.min(1, (a1 - a2) / 0.018), dirt = 0.86 + 0.14 * noise(Math.floor(x / 3) + Math.floor(y / 3) * 191), col = pent ? B : A, i = (y * w + x) * 4;
        for (let k = 0; k < 3; k++) im.data[i + k] = col[k] * dirt * (0.35 + 0.65 * seam);
        im.data[i + 3] = 255;
      }
      c.putImageData(im, 0, 0);
    });
  }
  function person(c, w, h, kind, v) {
    // Silhouette mit schmalem Lichtsaum: Gegenlicht im Nebel
    const X = w / 2, U = h / 100, arm = (x0, y0, x1, y1, x2, y2, t) => { c.lineWidth = t * U; c.beginPath(); c.moveTo(X + x0 * U, y0 * U); c.quadraticCurveTo(X + x1 * U, y1 * U, X + x2 * U, y2 * U); c.stroke(); };
    c.lineCap = c.lineJoin = 'round';
    const wide = kind === 'guard' ? 13.5 : 9.2 + (v % 3) * 0.7, legs = kind === 'guard' ? 5.5 : 4.2, body = () => {
      c.beginPath(); c.moveTo(X - 2.6 * U, 14 * U); c.bezierCurveTo(X - 4 * U, 18 * U, X - wide * U, 17 * U, X - wide * U, 24 * U);
      c.bezierCurveTo(X - wide * 0.95 * U, 34 * U, X - wide * 0.7 * U, 42 * U, X - wide * 0.72 * U, 54 * U); c.lineTo(X + wide * 0.72 * U, 54 * U);
      c.bezierCurveTo(X + wide * 0.7 * U, 42 * U, X + wide * 0.95 * U, 34 * U, X + wide * U, 24 * U); c.bezierCurveTo(X + wide * U, 17 * U, X + 4 * U, 18 * U, X + 2.6 * U, 14 * U); c.fill();
      c.beginPath(); c.ellipse(X, 8.4 * U, 4 * U, 5.4 * U, 0, 0, TAU); c.fill(); c.fillRect(X - 2.3 * U, 11 * U, 4.6 * U, 6 * U);
      if (kind !== 'guard' && v % 3 === 1) { c.beginPath(); c.ellipse(X, 9 * U, 5.4 * U, 7.4 * U, 0, 0, TAU); c.fill(); }
      if (kind !== 'guard' && v % 3 === 2) { c.beginPath(); c.ellipse(X, 2.8 * U, 2.4 * U, 2.2 * U, 0, 0, TAU); c.fill(); }
      arm(-3.6, 52, -5 - (v % 2) * 2, 74, -legs, 97, 6.6); arm(3.6, 52, 5, 74, legs + (v % 2) * 2, 97, 6.6); arm(-legs - 1, 98, -legs - 2, 98, -legs - 3, 98, 3); arm(legs + 1, 98, legs + 2, 98, legs + 4, 98, 3);
      if (kind === 'guard') { arm(-12, 23, -17, 36, -5, 37, 5.6); arm(12, 23, 17, 38, -2, 34, 5.6); }
      else if (v % 4 === 0) { arm(-8, 22, -15, 12, -10, -0.5, 3.6); arm(8, 22, 17, 30, 13, 42, 3.8); }
      else if (v % 4 === 1) { arm(-8, 22, -17, 16, -8, 3, 3.6); arm(8, 22, 17, 14, 11, 1, 3.6); }
      else if (v % 4 === 2) { arm(-8, 22, -16, 34, -9, 44, 3.9); arm(8, 22, 15, 10, 9, 0, 3.6); }
      else { arm(-8, 22, -15, 32, -6, 30, 3.9); arm(8, 22, 16, 31, 8, 27, 3.9); }
    };
    c.save(); const rim = c.createLinearGradient(0, 0, 0, h); rim.addColorStop(0, '#8d8d98'); rim.addColorStop(0.45, '#4a4a54'); rim.addColorStop(1, '#141418'); c.fillStyle = c.strokeStyle = rim; body(); c.restore();
    c.save(); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#26262e'); g.addColorStop(1, '#08080a'); c.fillStyle = c.strokeStyle = g; c.translate(X * 0.013, 0.8 * U); c.scale(0.987, 1); body(); c.restore();
    if (kind === 'guard') { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#d8d8de'; c.font = `700 ${4.2 * U}px Anton, Impact, sans-serif`; c.textAlign = 'center'; c.fillText('SECURITY', X, 26.5 * U); c.strokeStyle = '#08080a'; c.fillStyle = '#17171c'; c.restore(); }
  }
  const personTex = (kind, v) => tex(256, 512, (c, w, h) => { c.translate(0, h * 0.02); c.scale(1, 0.97); person(c, w, h, kind, v); });
  const floorTex = () => tex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#777'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const v = 80 + Math.random() * 90; c.fillStyle = `rgba(${v},${v},${v},.12)`; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, Math.random() * 26, 0, TAU); c.fill(); }
    for (let i = 0; i < 24; i++) { c.save(); c.translate(Math.random() * w, Math.random() * h); c.rotate(Math.random() * 3); c.scale(1, 0.4 + Math.random() * 0.4); const q = 40 + Math.random() * 110, g = c.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, 'rgba(14,14,14,.6)'); g.addColorStop(0.6, 'rgba(14,14,14,.45)'); g.addColorStop(1, 'rgba(14,14,14,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, q, 0, TAU); c.fill(); c.restore(); }   // Pfützen: glatt
    c.strokeStyle = 'rgba(210,210,210,.35)'; for (let i = 0; i < 50; i++) { c.lineWidth = Math.random() * 2; c.beginPath(); let x = Math.random() * w, y = Math.random() * h; c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo(x += (Math.random() - 0.5) * 90, y += (Math.random() - 0.5) * 90); c.stroke(); }
  }, false);

  /* ---------- Ziele ---------- */
  const once = {}; const lazy = (k, f) => once[k] || (once[k] = f());
  function powderGeo(len, w, h, seed) {
    const pos = [], idx = [], n = 46, m = 9;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const t = i / n, a = j / m * Math.PI, end = Math.min(1, Math.min(t, 1 - t) * 9), r = (0.72 + 0.5 * noise(i * 13 + j * 7 + seed)) * Math.sqrt(end);
      pos.push((t - 0.5) * len, Math.cos(a) * w * r, Math.sin(a) * h * r);
      if (i < n && j < m) { const q = i * (m + 1) + j; idx.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); }
    }
    for (let k = 0; k < 90; k++) {   // Krümel daneben
      const x = (noise(k + seed) - 0.5) * len * 1.12, y = (noise(k * 3 + seed) - 0.5) * w * 5, s = 0.004 + noise(k * 7) * 0.009, q = pos.length / 3;
      pos.push(x - s, y - s, 0.002, x + s, y - s, 0.002, x, y + s, 0.002, x, y, s * 1.6); idx.push(q, q + 1, q + 3, q + 1, q + 2, q + 3, q + 2, q, q + 3);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const M = {
    glass: () => lazy('glass', () => std({ color: '#ffffff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.32, envMapIntensity: 3.2, side: T.DoubleSide, depthWrite: false })),
    liquor: () => lazy('liquor', () => std({ color: '#c8650f', roughness: 0.12, emissive: '#d05a00', emissiveIntensity: 0.9, transparent: true, opacity: 0.93 })),
    powder: () => lazy('powder', () => std({ color: '#ffffff', roughness: 1, emissive: '#cfd6e6', emissiveIntensity: 0.32, side: T.DoubleSide })),
    paste: () => lazy('paste', () => std({ color: '#efe0b4', roughness: 1, emissive: '#c9b57a', emissiveIntensity: 0.25, side: T.DoubleSide })),
    mirror: () => lazy('mirror', () => std({ color: '#c3c9d4', roughness: 0.07, metalness: 1, envMapIntensity: 0.75 })),
    steel: () => lazy('steel', () => std({ color: '#8d9099', roughness: 0.3, metalness: 1, envMapIntensity: 1.4 })),
    paper: () => lazy('paper', () => std({ color: '#efe6d6', roughness: 0.9, emissive: '#6d6353', emissiveIntensity: 0.25, map: tex(128, 128, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); c.strokeStyle = 'rgba(90,70,40,.35)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.moveTo(i * 5 + Math.random() * 4, 0); c.lineTo(i * 5 + Math.random() * 14, 128); c.stroke(); } }) })),
  };
  function build(kind, r) {
    const g = new T.Group(), k = r / 0.4, halo = mesh(new T.PlaneGeometry(1.9, 1.9), glow({ shot: '#ff9a3d', pill: '#ff5fa8', coke: '#dfe8ff', joint: '#c9d6b0', speed: '#ffe37a', water: '#59b7ff' }[kind], soft, { opacity: 0.5 }), 0, 0, -0.16); g.add(halo);
    const wire = mesh(new T.CylinderGeometry(0.006, 0.006, 3), M.steel(), 0, 1.5, 0);
    if (kind === 'shot') {
      g.add(mesh(lathe([[0, -0.36], [0.2, -0.36], [0.215, -0.33], [0.265, 0.34], [0.272, 0.36], [0.25, 0.36], [0.2, -0.2], [0, -0.23]]), M.glass()));
      g.add(mesh(lathe([[0, -0.21], [0.195, -0.19], [0.236, 0.2], [0, 0.2]]), M.liquor())); g.children[1].renderOrder = 2;
    } else if (kind === 'pill') {
      const pill = mesh(lathe([[0, -0.11], [0.24, -0.1], [0.33, -0.06], [0.35, 0], [0.33, 0.06], [0.24, 0.1], [0, 0.11]], 40), lazy('pillm', () => std({ color: '#f58ab8', roughness: 0.72, emissive: '#8a2350', emissiveIntensity: 0.35 })));
      pill.rotation.x = Math.PI / 2; g.add(pill);
      // Prägung: ein kleines Tor
      const dark = lazy('press', () => std({ color: '#b84a7d', roughness: 0.9 })); for (const [x, y, w, h] of [[-0.12, -0.01, 0.028, 0.17], [0.12, -0.01, 0.028, 0.17], [0, 0.075, 0.268, 0.028]]) g.add(mesh(new T.BoxGeometry(w, h, 0.012), dark, x, y, 0.111));
    } else if (kind === 'coke') {
      const disc = mesh(new T.CylinderGeometry(0.42, 0.42, 0.025, 48), M.mirror()); disc.rotation.x = Math.PI / 2; g.add(disc);
      const rim = mesh(lathe([[0.415, -0.02], [0.44, -0.02], [0.44, 0.02], [0.415, 0.02]], 48), M.steel()); rim.rotation.x = Math.PI / 2; g.add(rim);
      for (const [y, l] of [[0.13, 0.5], [0, 0.6], [-0.13, 0.5]]) { const p = mesh(lazy('line' + l, () => powderGeo(l, 0.03, 0.035, l * 90)), M.powder(), 0, y, 0.014); p.rotation.z = 0.22; g.add(p); }
    } else if (kind === 'speed') {
      const bag = mesh(new T.BoxGeometry(0.5, 0.6, 0.05), lazy('bag', () => std({ color: '#ffffff', roughness: 0.12, transparent: true, opacity: 0.2, envMapIntensity: 1.1, depthWrite: false }))); bag.renderOrder = 2;
      const heap = mesh(lazy('heap', () => powderGeo(0.4, 0.15, 0.09, 5)), M.paste(), 0, -0.13, 0); g.add(heap, bag, mesh(new T.BoxGeometry(0.5, 0.035, 0.06), lazy('zip', () => std({ color: '#c93030', roughness: 0.4 })), 0, 0.23, 0));
    } else if (kind === 'joint') {
      const j = new T.Group(); j.add(mesh(new T.CylinderGeometry(0.062, 0.036, 0.74, 18), M.paper()), mesh(new T.CylinderGeometry(0.037, 0.035, 0.17, 18), lazy('tip', () => std({ color: '#b98d55', roughness: 0.9 })), 0, -0.4, 0),
        mesh(new T.CylinderGeometry(0.05, 0.063, 0.06, 18), lazy('ember', () => new T.MeshBasicMaterial({ color: new T.Color(5, 1.2, 0.2) })), 0, 0.395, 0), mesh(new T.PlaneGeometry(0.5, 0.5), glow('#ff6a1a', soft), 0, 0.4, 0.05));
      j.rotation.z = -0.85; g.add(j); g.userData.smoke = [];
      for (let i = 0; i < 5; i++) { const s = mesh(new T.PlaneGeometry(0.4, 0.4), glow('#aab0b8', soft, { opacity: 0.2 }), 0.3, 0.3, 0.02); g.add(s); g.userData.smoke.push(s); }
    } else {
      const pet = lazy('pet', () => std({ color: '#cfeaff', roughness: 0.08, transparent: true, opacity: 0.42, envMapIntensity: 2.6, depthWrite: false })); const b = mesh(lathe([[0, -0.42], [0.13, -0.42], [0.15, -0.39], [0.15, 0.12], [0.13, 0.2], [0.055, 0.31], [0.055, 0.37], [0, 0.37]]), pet); b.renderOrder = 2;
      g.add(mesh(lathe([[0, -0.4], [0.138, -0.39], [0.138, 0.1], [0, 0.1]]), lazy('wet', () => std({ color: '#4aa8ff', roughness: 0.1, emissive: '#1a5fa8', emissiveIntensity: 0.6, transparent: true, opacity: 0.6 }))), b,
        mesh(new T.CylinderGeometry(0.153, 0.153, 0.2, 28, 1, true), lazy('label', () => std({ color: '#f4f8ff', roughness: 0.7, side: T.DoubleSide, map: tex(256, 64, (c) => { c.fillStyle = '#eef5ff'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#0b5fb8'; c.font = '700 40px Anton, Impact, sans-serif'; for (const x of [8, 136]) c.fillText('WASSER', x, 48); }) })), 0, -0.13, 0), mesh(new T.CylinderGeometry(0.06, 0.06, 0.07, 20), lazy('cap', () => std({ color: '#0b5fb8', roughness: 0.5 })), 0, 0.4, 0));
    }
    if (kind === 'water') g.children[3].rotation.y = -1.67;   // Schriftzug nach vorn
    g.add(wire); g.scale.setScalar(k); g.userData.k = k; return g;
  }
  function buildBody(b) {
    if (b.type === 'mirrorball') {
      const g = new T.Group(), m = lazy('disco', () => std({ color: '#ffffff', metalness: 1, roughness: 0.12, envMapIntensity: 2.2, flatShading: true }));
      g.add(mesh(new T.SphereGeometry(b.r, 22, 14), m), mesh(new T.CylinderGeometry(0.012, 0.012, 4), M.steel(), 0, 2 + b.r, 0)); return g;
    }
    const guard = b.type === 'guard', h = b.top * 1.03, m = mesh(new T.PlaneGeometry(h / 2, h), lazy('body' + b.type + (b.id % 4), () => new T.MeshBasicMaterial({ map: personTex(guard ? 'guard' : 'dancer', guard ? 3 : b.id % 4), alphaTest: 0.4, side: T.DoubleSide, color: '#ffffff' })));
    m.position.y = h / 2; const g = new T.Group(); g.add(m); return g;
  }

  /* ---------- Aufbau ---------- */
  function init(cv) {
    R = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', alpha: false });
    R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.autoClear = true;
    soft = tex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
    scene = new T.Scene(); scene.fog = new T.Fog('#000', 9, 30); cam = new T.PerspectiveCamera(45, 1, 0.1, 80);
    world = new T.Group(); mirror = new T.Group(); mirror.scale.y = -1; scene.add(world, mirror);
    amb = new T.HemisphereLight('#ffffff', '#101014', 0.5); L1 = new T.PointLight('#fff', 60, 30, 1.8); L1.position.set(-3, 5, 2); L2 = new T.PointLight('#fff', 50, 30, 1.8); L2.position.set(3.5, 4.5, -5); scene.add(amb, L1, L2);

    floor = mesh(new T.PlaneGeometry(40, 44), std({ color: '#0b0b0d', roughness: 0.55, metalness: 0.2, transparent: true, opacity: 0.93 }), 0, 0, -14); floor.rotation.x = -Math.PI / 2; const ft = floorTex(); ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(6, 6); floor.material.roughnessMap = ft; floor.material.map = ft; floor.renderOrder = 1; scene.add(floor);
    const mark = mesh(new T.PlaneGeometry(0.5, 0.5), glow('#ffffff', soft, { opacity: 0.35 }), 0, 0.01, 0); mark.rotation.x = -Math.PI / 2; mark.renderOrder = 2; scene.add(mark);

    // Das Tor: weißer Rahmen, Netz, Lichtschläuche an der Innenkante
    const post = std({ color: '#f3f3f5', roughness: 0.28, emissive: '#ffffff', emissiveIntensity: 0.25 }); frameMat = new T.MeshBasicMaterial({ color: '#fff' });
    const net = tex(512, 512, (c) => { c.clearRect(0, 0, 512, 512); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.6; for (let i = 0; i <= 32; i++) { c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16, 512); c.moveTo(0, i * 16); c.lineTo(512, i * 16); c.stroke(); } });
    const netMat = new T.MeshBasicMaterial({ map: net, transparent: true, opacity: 0.34, side: T.DoubleSide, depthWrite: false });
    for (const up of [world, mirror]) {
      const g = new T.Group(); g.position.z = -G.dist; up.add(g); const hw = G.half + 0.06;
      for (const s of [-1, 1]) { g.add(mesh(new T.CylinderGeometry(0.06, 0.06, G.height + 0.06, 20), post, s * hw, G.height / 2, 0), mesh(new T.CylinderGeometry(0.013, 0.013, G.height), frameMat, s * (hw - 0.07), G.height / 2, 0.03)); const st = mesh(new T.CylinderGeometry(0.025, 0.025, 2.55), post, s * hw, G.height / 2, -0.75); st.rotation.x = 0.44; g.add(st); }
      const bar = mesh(new T.CylinderGeometry(0.06, 0.06, hw * 2 + 0.12, 20), post, 0, G.height + 0.06, 0); bar.rotation.z = Math.PI / 2; const led = mesh(new T.CylinderGeometry(0.013, 0.013, hw * 2 - 0.1), frameMat, 0, G.height - 0.02, 0.03); led.rotation.z = Math.PI / 2; g.add(bar, led);
      const back = mesh(new T.PlaneGeometry(hw * 2, 2.6, 22, 14), netMat, 0, G.height / 2, -0.76); back.rotation.x = 0.46; if (up === world) { g.add(back); netMesh = back; back.userData.rest = back.geometry.attributes.position.array.slice(); }
      for (let i = 0; i < 8; i++) { if (up === world) lampMats[i] = new T.MeshBasicMaterial({ color: '#111' }); g.add(mesh(new T.SphereGeometry(0.075, 14, 10), lampMats[i], (i - 3.5) * 0.56, G.height + 0.26, 0)); }   // ein Strahler je Multiplikator-Stufe
    }
    ballMesh = mesh(new T.SphereGeometry(E.BALL, 36, 24), std({}), 0, E.BALL, 0); ballMirror = mesh(ballMesh.geometry, ballMesh.material); world.add(ballMesh); mirror.add(ballMirror);

    // Publikum hinter und neben dem Tor
    const spots = []; let q = 3; const rn = () => noise(q++);
    for (let i = 0; i < 150; i++) { const z = -5.5 - rn() * 15, x = (rn() - 0.5) * (12 - z * 0.7), clear = z > -10.2 ? 3.5 : 0; if (Math.abs(x) < clear) continue; spots.push([x, z, 0.92 + rn() * 0.16, rn() * 6]); }
    for (let v = 0; v < 8; v++) {
      const mine = spots.filter((_, i) => i % 8 === v), m = new T.MeshBasicMaterial({ map: personTex('dancer', v), alphaTest: 0.4, side: T.DoubleSide }), im = new T.InstancedMesh(new T.PlaneGeometry(0.9, 1.8), m, mine.length); im.frustumCulled = false; im.userData.spots = mine; crowd.push(im); world.add(im);
    }
    // Rückwand mit Leuchtröhren und DJ-Pult
    wall = mesh(new T.PlaneGeometry(44, 13), new T.MeshBasicMaterial({ fog: false, map: tex(1024, 320, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h * 0.62, 10, w / 2, h * 0.62, w * 0.48); g.addColorStop(0, '#fff'); g.addColorStop(0.16, '#9a9a9a'); g.addColorStop(0.5, '#3a3a3a'); g.addColorStop(1, '#0a0a0a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 26; i++) c.fillRect(i * 42, 0, 5 + (i % 4) * 4, h); for (const y of [40, 96]) c.fillRect(0, y, w, 9);
      c.fillStyle = '#000'; c.fillRect(w / 2 - 92, h * 0.66, 184, h * 0.3); c.save(); c.translate(w / 2 - 26, h * 0.42); person(c, 52, 104, 'dancer', 3); c.restore();
      for (const x of [-150, 104]) { c.fillStyle = '#000'; c.fillRect(w / 2 + x, h * 0.42, 46, h * 0.56); c.fillStyle = '#151515'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(w / 2 + x + 23, h * 0.5 + k * 40, 15, 0, TAU); c.fill(); } }
    }) }), 0, 4.6, -23); scene.add(wall); const wm = mesh(wall.geometry, wall.material, 0, 4.6, -23); mirror.add(wm);

    const ray = tex(128, 256, (c) => {   // Lichtkegel: oben schmal, unten breit, an allen Rändern weich
      const im = c.createImageData(128, 256);
      for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const v = y / 255, half = 0.05 + 0.42 * v, d = Math.abs(x / 127 - 0.5) / half, a = d < 1 ? Math.pow(1 - d * d, 1.6) * Math.pow(1 - v, 1.5) * Math.min(1, v * 30) : 0, i = (y * 128 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; }
      c.putImageData(im, 0, 0);
    });
    for (let i = 0; i < 7; i++) { const p = new T.Group(), b = mesh(new T.PlaneGeometry(4.2, 11), glow('#fff', ray, { opacity: 0.3 }), 0, -5.4, 0); p.position.set((i - 3) * 2.3, 6.6, -11 - (i % 2) * 4); p.add(b, mesh(new T.PlaneGeometry(1, 1), glow('#fff', soft, { opacity: 0.9 }))); scene.add(p); beams.push(p); }
    for (let i = 0; i < 12; i++) { const p = new T.Group(), b = mesh(new T.BoxGeometry(0.016, 0.016, 26), glow('#fff', null, { opacity: 0.5 }), 0, 0, 13); p.position.set(i < 6 ? -5.5 : 5.5, 5.2, -21); p.add(b); scene.add(p); lasers.push(p); }

    shardMesh = new T.InstancedMesh(new T.BoxGeometry(0.05, 0.035, 0.008), std({ color: '#fff', roughness: 0.15, emissive: '#fff', emissiveIntensity: 0.35 }), 90); shardMesh.frustumCulled = false; shardMesh.count = 0; scene.add(shardMesh); for (let i = 0; i < 90; i++) shardMesh.setColorAt(i, new T.Color('#fff'));

    // Nachbearbeitung
    const V = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
    quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false;
    const sm = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false });
    matBlur = sm({ m: { value: null }, d: { value: new T.Vector2() }, cut: { value: 0 } }, 'uniform sampler2D m;uniform vec2 d;uniform float cut;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float f=float(i),g=exp(-f*f*.09);vec3 q=texture2D(m,v+d*f).rgb;if(cut>0.)q=min(max(q-cut,0.),6.);c+=q*g;w+=g;}gl_FragColor=vec4(c/w,1.);}');
    matTrail = sm({ m: { value: null }, o: { value: null }, k: { value: 0 } }, 'uniform sampler2D m,o;uniform float k;void main(){gl_FragColor=vec4(mix(min(texture2D(m,v).rgb,8.),texture2D(o,v).rgb,k),1.);}');
    matOut = sm(Object.fromEntries(['shot', 'pill', 'coke', 'joint', 'speed', 'crash', 'low', 'beat', 't', 'asp', 'dim'].map((k) => [k, { value: 0 }]).concat([['m', { value: null }], ['b', { value: null }]])), `
      uniform sampler2D m,b;uniform float shot,pill,coke,joint,speed,crash,low,beat,t,asp,dim;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      vec3 look(vec2 u,float s){vec2 q=(u-.5)*s;return vec3(texture2D(m,u+q).r,texture2D(m,u).g,texture2D(m,u-q).b);}
      void main(){
        vec2 u=v,c=v-.5;float r=length(c*vec2(asp,1.));
        u+=shot*.011*vec2(sin(v.y*7.+t*1.7),cos(v.x*6.+t*1.3));
        u+=pill*.005*vec2(sin(v.y*22.+t*3.),cos(v.x*20.-t*2.6));
        u=.5+(u-.5)*(1.-joint*.03*sin(t*.9)-coke*.05*r-beat*.006);
        u+=speed*.0022*vec2(sin(t*61.),cos(t*53.));
        float ab=.003+pill*.022+shot*.008+coke*.006;
        vec3 x=look(u,ab);
        if(shot>.02){vec2 o=vec2(.022+.012*sin(t*1.1),.007*cos(t*.8))*shot;x=mix(x,(look(u+o,ab)+look(u-o,ab))*.5,.62*min(1.,shot*1.3));}
        float edge=smoothstep(.16,.62,r);
        if(coke+speed>.02){vec3 z=x;for(int i=1;i<=6;i++)z+=texture2D(m,.5+(u-.5)*(1.-float(i)*.022*(coke+speed*.7))).rgb;x=mix(x,z/7.,edge*min(1.,coke+speed));}
        vec3 g=texture2D(b,u).rgb;
        x=mix(x,g*1.25+x*.35,joint*.42*smoothstep(.05,.5,r)+joint*.1);
        x+=g*(.55+pill*1.0+joint*.35+beat*.08);
        float l=dot(x,vec3(.3,.59,.11));
        x=mix(vec3(l),x,1.+pill*.75-crash*.75-coke*.25-low*.4);
        x*=mix(vec3(1.),vec3(1.12,.97,.72),joint*.8);x*=mix(vec3(1.),vec3(.86,1.,1.2),coke*.8);
        x*=1.+coke*.28-crash*.3;
        x*=1.-smoothstep(.3-.1*coke,1.05-.28*coke,r)*(.72+.3*coke);
        x=mix(x,x*vec3(.55,.05,.05),low*(.35+.3*sin(t*5.))*smoothstep(.12,.6,r));
        x*=dim;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);x=pow(clamp(x,0.,1.),vec3(1./2.2));
        x+=(h(v*917.+fract(t))-.5)*.045;gl_FragColor=vec4(x,1.);}`);
    resize();
  }

  function setLook(s, b) {
    if (look.s !== s) {
      look.s = s; scene.fog.color.set(s.fog); scene.background = new T.Color(s.fog).multiplyScalar(0.25);
      // Umgebung für Spiegelungen: dunkler Raum mit Lichtleisten
      const es = new T.Scene(); es.add(mesh(new T.BoxGeometry(30, 12, 30), new T.MeshBasicMaterial({ color: new T.Color(s.fog).multiplyScalar(0.7), side: T.BackSide })));
      for (const [x, y, z, w, h, c, p] of [[-9, 3, -8, 0.5, 7, s.a, 14], [9, 2, -6, 0.5, 7, s.a, 14], [0, 5.5, -3, 9, 0.4, s.b, 12], [-5, 5, 8, 3, 0.6, s.b, 16], [6, 3, 9, 2, 3, s.a, 6], [-10, 0, 4, 0.4, 5, '#ffffff', 7], [0, 1, -13, 12, 2, s.a, 3]]) es.add(mesh(new T.BoxGeometry(w, h, 0.5), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(p) }), x, y, z));
      const pm = new T.PMREMGenerator(R), old = env; env = pm.fromScene(es, 0.02).texture; pm.dispose(); if (old) old.dispose();
      const fix = (m) => { if (m && m.isMeshStandardMaterial) m.envMap = env; }; Object.values(once).forEach(fix); scene.traverse((o) => fix(o.material));
      L1.color.set(s.b); L2.color.set(s.a); wall.material.color.set(s.a).multiplyScalar(0.85);
      beams.forEach((p, i) => p.children.forEach((m) => m.material.color.set(i % 3 ? s.a : s.b))); lasers.forEach((p) => p.children[0].material.color.set(s.a)); crowd.forEach((c) => c.material.color.set('#ffffff').lerp(new T.Color(s.a), 0.35));
    }
    if (look.b !== b) { look.b = b; const m = ballMesh.material; if (m.map) m.map.dispose(); m.map = ballTexture(b); m.roughness = b.rough; m.metalness = b.metal; m.envMap = env; m.envMapIntensity = b.metal ? 1.6 : 1; m.needsUpdate = true; }
  }
  function resize() {
    W = innerWidth; H = innerHeight; const px = Math.min(devicePixelRatio || 1, 1.75) * ratio; R.setPixelRatio(px); R.setSize(W, H, false);
    const w = Math.max(2, Math.round(W * px)), h = Math.max(2, Math.round(H * px)), o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    for (const r of [rtScene, rtA, rtB, rtOld, rtNew]) if (r) r.dispose();
    rtScene = new T.WebGLRenderTarget(w, h, Object.assign({ samples: ratio === 1 ? 4 : 0 }, o)); const nd = Object.assign({ depthBuffer: false }, o); rtA = new T.WebGLRenderTarget(w >> 2 || 1, h >> 2 || 1, nd); rtB = rtA.clone(); rtOld = new T.WebGLRenderTarget(w, h, nd); rtNew = rtOld.clone();
    cam.aspect = W / H; cam.fov = 2 * Math.atan(Math.max(0.41, 0.2 / cam.aspect)) * 180 / Math.PI; cam.updateProjectionMatrix();
  }

  /* ---------- Zielen: Bildschirmpunkt auf Torebene ---------- */
  function rayTo(px, py, z) { const v = tmp().set(px / W * 2 - 1, 1 - py / H * 2, 0.5).unproject(cam).sub(cam.position); const k = (z - cam.position.z) / v.z; return v.z < 0 ? { x: cam.position.x + v.x * k, y: cam.position.y + v.y * k } : null; }
  function toScreen(x, y, z) { const v = tmp().set(x, y, z).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; }

  /* ---------- Ereignisse ---------- */
  function burst(x, y, z, colors, n, speed) { for (let i = 0; i < n; i++) { if (shards.length >= 90) shards.shift(); const a = Math.random() * TAU, v = Math.random() * speed; shards.push({ p: [x, y, z], v: [Math.cos(a) * v, Math.sin(a) * v + 1.2, Math.random() * speed * 0.8], r: Math.random() * 6, t: 0.8 + Math.random() * 0.6, c: colors[i % colors.length], s: 0.5 + Math.random() }); } }
  const DUST = { shot: ['#fff', '#ffb35c', '#d97a1a'], pill: ['#ff9cc6', '#ffd0e4'], coke: ['#fff', '#e8eeff', '#bfc8da'], joint: ['#efe6d6', '#ff7a2a'], speed: ['#fff3c4', '#e8d69a'], water: ['#9fd6ff', '#fff'] };
  function event(e) {
    if (e.type === 'hit') { burst(e.x, e.y, -G.dist + 0.15, DUST[e.kind], 30, 3.2); netKick = { x: e.x, y: e.y, t: 1 }; }
    if (e.type === 'miss' && e.why === 'netz') netKick = { x: e.x, y: e.y, t: 1 };
    if (e.type === 'miss' && e.why === 'pfosten') burst(e.x, e.y, -G.dist, ['#fff'], 8, 2);
  }

  function sync(map, list, make, parentB) {   // Szene an den Spielzustand angleichen, samt Spiegelbild
    const seen = new Set(list.map((o) => o.id));
    for (const [id, m] of map) if (!seen.has(id)) { world.remove(m[0]); parentB.remove(m[1]); map.delete(id); }
    for (const o of list) if (!map.has(o.id)) { const a = make(o), b = a.clone(true); world.add(a); parentB.add(b); map.set(o.id, [a, b, o, 0]); }
  }
  const dummy = () => lazy('dummy', () => new T.Object3D());
  const STILL = [{ id: 'a', kind: 'shot', x: -1.4, y: 0.75, r: 0.4 }, { id: 'b', kind: 'coke', x: 0, y: 1.3, r: 0.46 }, { id: 'c', kind: 'pill', x: 1.4, y: 0.8, r: 0.4 }, { id: 'd', kind: 'joint', x: 0.85, y: 1.75, r: 0.32 }];

  /* game = Spielzustand oder null im Menü; pulse = 0..1 auf jedem Schlag */
  function render(dt, t, game, pulse, calm, dim) {
    const s = game, f = s ? s.fx : { shot: 0, pill: 0.12, coke: 0, joint: 0, speed: 0 }, D = dummy(), amt = calm ? 0 : 1; beat = calm ? 0 : pulse;
    const list = s ? s.targets : STILL.map((o, i) => Object.assign({}, o, { y: o.y + Math.sin(t * 0.8 + i * 2) * 0.05 }));
    sync(props, list, (o) => build(o.kind, o.r), mirror); sync(bodies, s ? s.blocks : [], buildBody, mirror);
    for (const o of list) {
      const e = props.get(o.id); e[3] = Math.min(1, e[3] + dt * 5);
      for (const m of [e[0], e[1]]) {
        m.position.set(o.x, o.y, -G.dist + 0.1); m.scale.setScalar(m.userData.k * (0.3 + 0.7 * e[3]) * (1 + (s ? 0.25 * f.pill : 0))); m.rotation.y = Math.sin(t * 0.9 + o.x) * (o.kind === 'shot' || o.kind === 'water' ? 0 : 0.3);
        m.children[0].material.opacity = 0.42 + beat * 0.25;
      }
      if (o.kind === 'joint') e[0].userData.smoke.forEach((q, i) => { const u = (t * 0.45 + i / 5) % 1; q.position.set(0.3 + Math.sin(u * 5 + i) * 0.09, 0.27 + u * 1.1, 0.03); q.scale.setScalar(0.35 + u * 1.7); q.material.opacity = 0.26 * (1 - u) * Math.min(1, u * 5); });
    }
    for (const b of (s ? s.blocks : [])) { const e = bodies.get(b.id); for (const m of [e[0], e[1]]) { m.position.set(b.x, b.type === 'mirrorball' ? b.y : b.type === 'dancer' ? Math.abs(Math.sin(t * 4)) * 0.05 : 0, -b.z); if (b.type === 'mirrorball') m.children[0].rotation.y = t; else m.rotation.y = b.type === 'dancer' ? Math.sin(t * 2.1) * 0.25 : 0; } }

    const p = s ? s.ball : { x: -0.75, y: E.BALL, z: 6.2 }, fly = s && s.shot;
    if (fly) spin += dt * 16;
    for (const m of [ballMesh, ballMirror]) { m.position.set(p.x, p.y, -p.z); m.rotation.set(-spin, 0.6 + (fly ? spin * Math.sign(s.shot.bend) * 0.5 : 0), 0.3); }

    crowd.forEach((im) => { im.userData.spots.forEach(([x, z, k, ph], i) => { D.position.set(x + Math.sin(t * 1.3 + ph) * 0.05, 0.88 * k + Math.abs(Math.sin(t * 3.9 + ph * 0.25)) * 0.09, z); D.rotation.set(0, Math.sin(t + ph) * 0.35, Math.sin(t * 2 + ph) * 0.05); D.scale.setScalar(k); D.updateMatrix(); im.setMatrixAt(i, D.matrix); }); im.instanceMatrix.needsUpdate = true; });
    beams.forEach((b, i) => { b.rotation.z = Math.sin(t * 0.5 + i * 1.1) * 0.55; b.rotation.x = Math.sin(t * 0.33 + i) * 0.25; b.children[0].material.opacity = 0.13 + 0.16 * beat * (i % 2 ? 1 : 0.4) + 0.05; });
    lasers.forEach((p2, i) => { const l = i < 6; p2.rotation.set(0.1 + (i % 6) * 0.035 + Math.sin(t * 0.6) * 0.06, (l ? 1 : -1) * (0.08 + (i % 6) * 0.1 + Math.sin(t * 0.43 + (l ? 0 : 2)) * 0.22), 0); p2.children[0].material.opacity = 0.25 + 0.3 * beat; });
    const col = look.s; frameMat.color.set(col.a).multiplyScalar(2.2 + beat * 1.6); const lit = s ? s.multi : 3; lampMats.forEach((m, i) => m.color.set(i < lit ? col.b : '#16161a').multiplyScalar(i < lit ? 3 : 1));
    wall.material.color.set(col.a).multiplyScalar(0.3 + 0.3 * beat);

    // Netz beult beim Einschlag aus
    const pos = netMesh.geometry.attributes.position, rest = netMesh.userData.rest;
    if (netKick) { netKick.t -= dt * 1.4; const k = Math.max(0, netKick.t), a = Math.sin((1 - k) * 14) * k * 0.55; for (let i = 0; i < pos.count; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], d = Math.hypot(x - netKick.x, y + G.height / 2 - netKick.y); pos.array[i * 3 + 2] = -Math.abs(a) * Math.exp(-d * d * 1.6); } pos.needsUpdate = true; if (k <= 0) netKick = null; }

    shards.forEach((q) => { q.t -= dt; q.v[1] -= 6 * dt; for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt; if (q.p[1] < 0.02) { q.p[1] = 0.02; q.v = [q.v[0] * 0.5, 0, q.v[2] * 0.5]; } q.r += dt * 7; }); shards = shards.filter((q) => q.t > 0);
    shards.forEach((q, i) => { D.position.set(...q.p); D.rotation.set(q.r, q.r * 0.7, q.r * 1.3); D.scale.setScalar(q.s * Math.min(1, q.t * 3)); D.updateMatrix(); shardMesh.setMatrixAt(i, D.matrix); shardMesh.setColorAt(i, lazy('c' + q.c, () => new T.Color(q.c))); }); shardMesh.count = shards.length; shardMesh.instanceMatrix.needsUpdate = true; if (shards.length) shardMesh.instanceColor.needsUpdate = true;

    // Kamera: Alkohol lässt sie schwanken, Speed zittern
    const sw = f.shot * amt * Math.min(1, 0.25 + W / H * 0.5), menu = !s;
    cam.position.set(sw * 0.3 * Math.sin(t * 0.9) + (menu ? Math.sin(t * 0.25) * 0.5 : 0), 1.35 + sw * 0.08 * Math.sin(t * 1.4), menu ? 2.2 : 3.9); cam.lookAt(sw * 0.35 * Math.sin(t * 0.7), menu ? (H > W ? 0.75 : 0.35) : 0.85, -8); cam.rotateZ(sw * 0.075 * Math.sin(t * 0.8)); cam.updateMatrixWorld();

    const u = matOut.uniforms; for (const k of E.SUBSTANCES) u[k].value = f[k] * amt; u.crash.value = s ? s.crash : 0; u.low.value = s ? Math.max(0, 1 - s.body / 35) * (calm ? 0.4 : 1) : 0; u.beat.value = beat; u.t.value = t % 1000; u.asp.value = Math.min(1.4, W / H + 0.25); u.dim.value = dim;
    R.setRenderTarget(rtScene); R.render(scene, cam);
    const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(quad, quadCam); };
    matTrail.uniforms.m.value = rtScene.texture; matTrail.uniforms.o.value = rtOld.texture; matTrail.uniforms.k.value = Math.min(0.8, (f.pill * 0.62 + f.joint * 0.4 + f.shot * 0.25) * amt) * Math.min(1, dt > 0 ? 0.0167 / dt + 0.4 : 1); pass(matTrail, rtNew);
    const B = matBlur.uniforms; B.m.value = rtNew.texture; B.cut.value = 0.55; B.d.value.set(2 / rtA.width, 0); pass(matBlur, rtB); B.cut.value = 0; B.m.value = rtB.texture; B.d.value.set(0, 2 / rtA.height); pass(matBlur, rtA);
    u.m.value = rtNew.texture; u.b.value = rtA.texture; pass(matOut, null); [rtOld, rtNew] = [rtNew, rtOld];
  }
  // Läuft es zu zäh, sinkt die Auflösung
  function watch(ms) { slow = slow * 0.95 + ms * 0.05; if (slow > 27 && ratio > 0.5) { ratio *= 0.75; slow = 12; resize(); } }

  root.TR_STAGE = { SCENES, BALLS, init, setLook, resize, render, event, rayTo, toScreen, watch, person, ballTexture };
})(globalThis);
