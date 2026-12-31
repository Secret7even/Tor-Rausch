/* TORRAUSCH – Spielschleife, Wischen, Bildschirme. */
{
  const E = TR_ENGINE, ST = TR_STAGE, S = TR_STORE, SND = TR_SOUND, R = E.RULES;
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.round(n).toLocaleString('de-DE');
  const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const pick = (list, id) => list.find((x) => x.id === id) || list[0];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  const over = $('over'), c = over.getContext('2d');
  let W = 1, H = 1, mode = 'menu', game = null, day = '', curls = 0, ramp = 0, acc = 0, last = 0, t = 0, beat = 0, endT = 0, ready = false;
  let swipe = null, ghost = null, aim = null, pullAt = 0, pullX = 0, slowT = 0, dust = [];
  const playing = () => mode === 'play' || mode === 'paused' || mode === 'end';

  function resize() { W = innerWidth; H = innerHeight; const d = Math.min(2, devicePixelRatio || 1); over.width = W * d; over.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); if (ready) ST.resize(); }

  /* ---------- Bildschirme ---------- */
  const screens = ['gate', 'menu', 'shop', 'board', 'rules', 'paused', 'result'];
  function show(id) {
    for (const s of screens) $(s).hidden = s !== id;
    $('hud').hidden = !playing();
    if (id && id !== 'menu') { const h = $(id).querySelector('h2'); if (h) h.focus({ preventScroll: true }); $(id).scrollTop = 0; }
  }
  function dress() { const s = pick(ST.SCENES, S.data.scene); document.documentElement.style.setProperty('--a', s.a); if (ready) ST.setLook(s, pick(ST.BALLS, S.data.ball)); }
  function go(id) {
    mode = 'menu'; game = null; SND.stop(); $('hint').textContent = ''; $('pops').replaceChildren(); swipe = ghost = aim = null;
    if (!S.data.adult) id = 'gate';
    show(id); dress(); ({ gate() {}, menu: drawMenu, shop: drawShop, board: drawBoard, rules: drawRules })[id]();
  }
  function drawMenu() { const d = S.data; $('best').textContent = d.best ? 'Rekord ' + fmt(d.best) + ' · längster Rausch ' + clock(d.bestTime) : 'Ein Tor, ein Ball, eine lange Nacht.'; }

  /* ---------- Nacht ---------- */
  function start(daily) {
    if (!ready) return;
    day = daily ? S.today() : ''; game = E.create(daily ? E.seedFrom('torrausch ' + day) : (Math.random() * 2 ** 32) >>> 0);
    mode = 'play'; curls = 0; ramp = 0; acc = 0; endT = 0; beat = 0; swipe = ghost = aim = null; pullX = 0;
    show(null); SND.wake(); over.focus({ preventScroll: true }); pop(E.clockFor(1), daily ? 'Nacht des Tages' : 'Die Tür geht auf', W / 2, H * 0.55, 'big');
    $('hint').textContent = S.data.runs < 3 ? 'Wisch vom Ball zum Ziel' : '';
  }
  function pause() { if (mode !== 'play') return; mode = 'paused'; swipe = null; SND.stop(); show('paused'); }
  function resume() { mode = 'play'; ramp = 0; show(null); SND.wake(); over.focus({ preventScroll: true }); }
  const AFTER = {
    shot: ['Kopf wie Beton. Die Jacke ist weg, der Kontostand auch.', 'Elf Nachrichten an deine Ex. Keine davon gut.'],
    pill: ['Dienstag. Du weinst bei einer Waschmittelwerbung.', 'Der Kiefer schmerzt, die Welt ist grau, und alle neuen besten Freunde heißen „Unbekannt“.'],
    coke: ['Die Nase blutet. Das Herz stolpert noch am Nachmittag.', 'Du hast vier Leuten eine Firma versprochen. Du hast keine Firma.'],
    joint: ['Du hast deinen eigenen Geburtstag verschlafen.', 'Der Kühlschrank ist leer. Du weißt nicht, wer das war. Du warst das.'],
    speed: ['Zweite Nacht wach. Die Fliesen im Bad sind sauber, du bist es nicht.', 'Das Herz rast, das Bett ist kalt, der Schlaf kommt nicht.'],
    water: ['Du wachst auf und erinnerst dich an alles. Seltenes Gefühl.'],
  };
  const COUNT = { shot: 'Drinks', pill: 'Pillen', coke: 'Lines', joint: 'Joints', speed: 'Speed', water: 'Wasser' };
  function finish(quit) {
    const s = game.state, r = S.finish(s, { curls, day }); mode = 'end'; endT = 0; swipe = null; SND.pull(false); $('hint').textContent = '';
    $('ending').textContent = quit ? 'Du bist rechtzeitig gegangen.' : s.end === 'absturz' ? 'Absturz. Jemand ruft die 112.' : 'Nüchtern. Das Putzlicht geht an.';
    $('final').textContent = fmt(s.score); $('lasted').textContent = 'Dein Rausch ging ' + clock(s.time) + ' Minuten, bis ' + E.clockFor(s.hour);
    $('record').textContent = r.record && s.score ? 'Neuer Rekord' : '';
    const rows = [['Längste Serie', s.bestStreak], ['Volltreffer', s.bulls], ['Auf dem Deckel', Object.keys(COUNT).filter((k) => s.taken[k]).map((k) => s.taken[k] + ' ' + COUNT[k]).join(', ') || 'nichts'], ['Garderobenmarken', '+' + r.marks]];
    $('stats').replaceChildren(...rows.flatMap(([a, b]) => { const d = el('dd', '', String(b)); if (a === 'Auf dem Deckel') d.className = 'tab'; return [el('dt', '', a), d]; }));
    const top = Object.keys(COUNT).sort((a, b) => s.taken[b] * (b === 'water' ? 0.5 : 1) - s.taken[a] * (a === 'water' ? 0.5 : 1))[0], list = AFTER[s.hits ? top : 'water'];
    $('after').textContent = 'Der Tag danach: ' + list[s.score / 50 % list.length | 0];
    $('unlocked').textContent = r.tasks.length ? 'Aufgabe geschafft: ' + r.tasks.map((x) => x.text).join(', ') : '';
    S.submit().catch(() => {}); if (!quit) SND.play(s.end);
    const run = game; setTimeout(() => { if (mode === 'end' && game === run) show('result'); }, quit ? 0 : 1900);
  }

  const cache = {}; const set = (id, v) => { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } };
  function meter(id, v) { const n = $(id); n.style.transform = 'scaleX(' + v / 100 + ')'; const p = n.parentNode; p.classList.toggle('low', v < 28); const q = Math.round(v / 5) * 5; if (cache['m' + id] !== q) { cache['m' + id] = q; p.setAttribute('aria-valuenow', q); } }
  function hud() { const s = game.state; set('score', fmt(s.score)); set('clock', E.clockFor(s.hour)); set('multi', '×' + s.multi); set('streak', s.streak ? 'Serie ' + s.streak : ''); meter('high', Math.max(0, s.high)); meter('body', s.body); }
  function pop(text, sub, x, y, cls) { const d = el('div', cls || '', text); if (sub) d.append(el('small', '', sub)); d.style.left = Math.max(80, Math.min(W - 80, x)) + 'px'; d.style.top = y + 'px'; $('pops').append(d); setTimeout(() => d.remove(), 1700); }

  /* ---------- Wischen ---------- */
  function read(sw) {   // Wischspur -> Zielpunkt, Schnitt, Härte
    const a = sw.p[0], z = sw.p[sw.p.length - 1], dx = z.x - a.x, dy = z.y - a.y, len = Math.hypot(dx, dy); if (len < 24 || dy > -14) return null;
    const ball = ST.toScreen(0, E.BALL, 0), px = ST.toScreen(1, 1, -E.GOAL.dist).x - ST.toScreen(0, 1, -E.GOAL.dist).x;
    const secs = Math.max(0.05, (z.t - a.t) / 1000), power = Math.min(1, len / H / secs / 2.2);
    // Der Wisch gilt ab dem Ball, egal wo der Finger ansetzt; am Ball angesetzt zählt der Punkt unter dem Finger
    const near = Math.hypot(a.x - ball.x, a.y - ball.y) < 60; let ex = near ? z.x : ball.x + dx, ey = near ? z.y : ball.y + dy;
    let g = ST.rayTo(ex, ey, -E.GOAL.dist);
    if (!g || g.y < 0.12) { const goalY = ST.toScreen(0, 0.5 + power, -E.GOAL.dist).y, k = (goalY - ball.y) / (ey - ball.y); g = ST.rayTo(ball.x + (ex - ball.x) * k, goalY, -E.GOAL.dist); }   // kurzer Schnipser: Richtung verlängern
    if (!g) return null;
    let dev = 0; for (const q of sw.p) { const d = (dx * (q.y - a.y) - dy * (q.x - a.x)) / len; if (Math.abs(d) > Math.abs(dev)) dev = d; }
    if (Math.abs(dev) < len * 0.05) dev = 0;
    return { x: g.x, y: g.y, bend: dev / px * 1.7, power };
  }
  function shoot(a) { if (a && game.shoot(a.x, a.y, a.bend, a.power)) { SND.play('kick', a.power); if (S.data.buzz && navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* egal */ } } }
  const pt = (e) => ({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  over.addEventListener('pointerdown', (e) => { if (mode !== 'play' || swipe || e.button > 0) return; e.preventDefault(); SND.wake(); swipe = { id: e.pointerId, p: [pt(e)], pull: !!game.state.pull }; aim = null; try { over.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } if (swipe.pull) drag(pt(e)); });
  over.addEventListener('pointermove', (e) => { if (!swipe || e.pointerId !== swipe.id) return; for (const q of (e.getCoalescedEvents ? e.getCoalescedEvents() : [e])) swipe.p.push(pt(q)); if (!e.getCoalescedEvents || swipe.p.length === 1) swipe.p.push(pt(e)); if (swipe.pull) drag(pt(e)); });
  over.addEventListener('pointerup', (e) => { if (!swipe || e.pointerId !== swipe.id) return; const sw = swipe; swipe = null; SND.pull(false); if (mode !== 'play' || sw.pull) return; sw.p.push(pt(e)); ghost = { p: sw.p, t: 0.35 }; shoot(read(sw)); });
  over.addEventListener('pointercancel', () => { swipe = null; SND.pull(false); });
  over.addEventListener('contextmenu', (e) => e.preventDefault());

  /* Line ziehen: der Finger muss vorne ansetzen und auf der Spur bleiben */
  const lineBox = () => { const w = Math.min(W * 0.8, 520); return { x: (W - w) / 2, y: H * 0.7, w, slope: -0.1 }; };
  // Verlauf der Line: gerade, Bogen, Welle, Zickzack (in Punkten quer zur Spur)
  const bow = (shape, u) => [0, -34 * Math.sin(u * Math.PI), 28 * Math.sin(u * Math.PI * 2), 24 * (Math.abs(((u * 4 + 0.5) % 2) - 1) * 2 - 1)][shape || 0];
  function drag(p) { const s = game && game.state; if (!s || !s.pull) return; const b = lineBox(), u = (p.x - b.x) / b.w, y = b.y + (u - 0.5) * b.w * b.slope + bow(s.pull.shape, u); if (Math.abs(p.y - y) < 58 && u > pullX - 0.05 && u < pullX + 0.3) { pullX = Math.max(pullX, Math.min(1, u)); pullAt = t; SND.pull(true); for (let i = 0; i < 3; i++) dust.push({ x: p.x, y: p.y, vx: (Math.random() - 0.3) * 150, vy: -40 - Math.random() * 150, t: 0.5 }); tell(game.pull(pullX > 0.96 ? 1 : pullX)); } }

  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !e.target.matches('input')) { if (mode === 'play') pause(); else if (mode === 'paused') resume(); else if (mode === 'menu' && $('menu').hidden) go('menu'); return; }
    if (mode !== 'play' || e.target !== over) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.code];
    if (d && game.state.pull) { e.preventDefault(); pullX = Math.min(1, pullX + 0.09); pullAt = t; SND.pull(true); tell(game.pull(pullX)); }
    else if (d) { e.preventDefault(); aim = aim || { x: 0, y: 1, bend: 0, power: 0.7 }; aim.x = Math.max(-2.4, Math.min(2.4, aim.x + d[0] * 0.14)); aim.y = Math.max(0.2, Math.min(2.4, aim.y + d[1] * 0.12)); }
    else if (e.code === 'KeyA' || e.code === 'KeyD') { aim = aim || { x: 0, y: 1, bend: 0, power: 0.7 }; aim.bend = Math.max(-1.4, Math.min(1.4, aim.bend + (e.code === 'KeyA' ? -0.35 : 0.35))); }
    else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { SND.wake(); shoot(aim || { x: 0, y: 1, bend: 0, power: 0.7 }); } }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('resize', resize);

  /* ---------- Ereignisse ---------- */
  const WHY = { netz: 'Nur Netz', pfosten: 'Pfosten', vorbei: 'Vorbei', guard: 'Türsteher hält', dancer: 'Ins Publikum', mirrorball: 'Discokugel' };
  function tell(list) {
    for (const e of list) {
      const s = game.state; ST.event(e);
      if (e.type === 'hit') {
        slowT = e.bull ? 0.5 : 0.3;
        const q = ST.toScreen(e.x, e.y + 0.45, -E.GOAL.dist), notes = []; if (e.bull) notes.push('Volltreffer'); if (e.curl) { notes.push('Angeschnitten'); curls++; } if (e.mix > 2) notes.push('Mischkonsum: Körper leidet');
        pop('+' + fmt(e.points), [E.KINDS[e.kind].name].concat(notes).join(' · '), q.x, q.y); SND.play(e.kind);
        if (e.multiUp) pop('×' + s.multi, '', W / 2, H * 0.68, 'big');
        if (s.hits === 1 && S.data.runs < 3) $('hint').textContent = 'Jedes Ziel wirkt. Wasser hilft dem Körper'; if (s.hits === 3) $('hint').textContent = '';
        if (s.pull) { pullX = 0; pullAt = t; }
      } else if (e.type === 'miss') { const q = ST.toScreen(e.x, Math.max(0.4, e.y), -e.z); pop(WHY[e.why], e.lost > 1 ? 'Serie von ' + e.lost + ' ist vorbei' : '', q.x, Math.max(150, q.y - 30)); SND.play(E_SOUND[e.why]); if (S.data.buzz && navigator.vibrate) try { navigator.vibrate([25, 40, 25]); } catch (x) { /* egal */ } }
      else if (e.type === 'pull') { pop('+' + fmt(e.points), 'Durchgezogen', W / 2, H * 0.6, 'big'); slowT = 0.5; SND.pull(false); SND.play('mark'); }
      else if (e.type === 'hour') { pop(e.name, '', W / 2, H * 0.55, 'big'); SND.play('hour'); }
      else if (e.type === 'crash') pop('Runterkommen', 'Der Rausch fällt schneller', W / 2, H * 0.62);
      else if (e.type === 'over') finish(false);
    }
  }
  const E_SOUND = { netz: 'netz', pfosten: 'pfosten', vorbei: 'vorbei', guard: 'dumpf', dancer: 'dumpf', mirrorball: 'pfosten' };

  /* ---------- Überlagerung: Wischspur, Zielpunkt, Line ---------- */
  function ring(x, y, r, a) { c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.globalAlpha = 1; }
  const grains = Array.from({ length: 1500 }, () => [Math.random(), (Math.random() + Math.random() + Math.random() - 1.5) * 11, 0.4 + Math.random() * 1.3, 205 + Math.random() * 50 | 0]);
  function overlay(dt) {
    c.clearRect(0, 0, W, H); const s = game && game.state; if (!s || mode === 'end') return;
    if (s.pull) {
      const b = lineBox(), h = Math.min(H * 0.3, 210); if (t - pullAt > 0.12) SND.pull(false);
      c.save(); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, W, H); c.translate(W / 2, b.y); c.rotate(Math.atan(b.slope));
      const w = b.w + 34, g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, '#0d0f13'); g.addColorStop(0.42, '#2b3039'); g.addColorStop(0.5, '#59616e'); g.addColorStop(0.58, '#23272f'); g.addColorStop(1, '#0a0b0e');
      c.shadowColor = '#000'; c.shadowBlur = 40; c.fillStyle = g; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 8); c.fill(); c.shadowBlur = 0; c.strokeStyle = 'rgba(230,238,255,.6)'; c.lineWidth = 2; c.stroke();
      for (const [u, y, r, v] of grains) if (u > pullX) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect((u - 0.5) * b.w + 2, y + bow(s.pull.shape, u) + 3, r, r); } 
      for (const [u, y, r, v] of grains) { const gone = u < pullX; if (gone && r > 0.52) continue; c.fillStyle = s.pull.kind === 'speed' ? `rgba(${v},${v - 14},${v - 62},${gone ? 0.35 : 1})` : `rgba(${v},${v},${Math.min(255, v + 6)},${gone ? 0.35 : 1})`; c.beginPath(); c.arc((u - 0.5) * b.w, y * (gone ? 1.3 : 1) + bow(s.pull.shape, u), r * 1.5, 0, 7); c.fill(); }
      // gerolltes Papier an der Fingerspitze
      const x = (pullX - 0.5) * b.w; c.globalCompositeOperation = 'lighter'; const gl = c.createRadialGradient(x, bow(s.pull.shape, pullX), 0, x, bow(s.pull.shape, pullX), 90); gl.addColorStop(0, 'rgba(190,215,255,.5)'); gl.addColorStop(1, 'rgba(190,215,255,0)'); c.fillStyle = gl; c.fillRect(-w / 2, -h / 2, w, h); c.globalCompositeOperation = 'source-over'; c.translate(x, -2 + bow(s.pull.shape, pullX)); c.rotate(-0.95); const p = c.createLinearGradient(0, -11, 0, 11); p.addColorStop(0, '#8b8371'); p.addColorStop(0.35, '#f2ead6'); p.addColorStop(1, '#6e6757'); c.fillStyle = p; c.beginPath(); c.roundRect(0, -11, 150, 22, 3); c.fill(); c.strokeStyle = 'rgba(90,60,110,.45)'; c.lineWidth = 1.5; for (let i = 14; i < 145; i += 12) { c.beginPath(); c.moveTo(i, -11); c.lineTo(i + 9, 11); c.stroke(); } c.fillStyle = '#1c1a16'; c.beginPath(); c.ellipse(1, 0, 4, 10, 0, 0, 7); c.fill(); c.restore();
      c.fillStyle = '#fff'; c.font = '30px Anton, Impact, sans-serif'; c.textAlign = 'center'; for (const q of dust) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; c.globalAlpha = Math.max(0, q.t * 2); c.beginPath(); c.arc(q.x, q.y, 1.8, 0, 7); c.fill(); } dust = dust.filter((q) => q.t > 0); c.globalAlpha = 1;
      c.fillText('Zieh die Line entlang', W / 2, b.y - h / 2 - 48); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(b.x, b.y - h / 2 - 32, b.w, 5); c.fillStyle = '#fff'; c.fillRect(b.x, b.y - h / 2 - 32, b.w * Math.max(0, s.pull.left / R.pullSecs), 5); return;
    }
    if (swipe && swipe.pull) swipe = null;
    const trace = swipe ? swipe.p : ghost && ghost.p; if (ghost) { ghost.t -= dt; if (ghost.t <= 0) ghost = null; }
    if (trace && trace.length > 1) { c.lineCap = c.lineJoin = 'round'; for (let i = 1; i < trace.length; i++) { c.globalAlpha = (swipe ? 0.75 : ghost ? ghost.t * 2 : 0) * i / trace.length; c.strokeStyle = '#fff'; c.lineWidth = 1 + 5 * i / trace.length; c.beginPath(); c.moveTo(trace[i - 1].x, trace[i - 1].y); c.lineTo(trace[i].x, trace[i].y); c.stroke(); } c.globalAlpha = 1; }
    const a = aim || (swipe && s.hour === 1 ? read(swipe) : null);   // Zielhilfe nur in der ersten Stunde
    if (a && !s.shot) { const q = ST.toScreen(a.x, a.y, -E.GOAL.dist); ring(q.x, q.y, 11, 0.95); ring(q.x, q.y, 2, 0.95); }
  }

  function frame(now) {
    requestAnimationFrame(frame); const raw = now - last, dt = Math.min(0.05, raw / 1000 || 0); last = now; if (mode === 'paused') { return; }
    t += dt; const s = game && game.state; slowT = Math.max(0, slowT - dt); const bpm = s ? Math.min(150, 122 + s.hour * 3) * (1 + (s.tempo - 1) * 0.35) : 122; beat += dt * bpm / 60;
    if (mode === 'play') {
      ramp = Math.min(1, ramp + dt * 1.6); acc += dt * ramp * (slowT > 0 && !S.data.calm ? 0.3 : 1); while (acc >= 1 / 120 && mode === 'play') { acc -= 1 / 120; tell(game.step(1 / 120)); }
      hud(); if (mode === 'play') SND.music(beat, bpm, s.hour, s);
    }
    if (mode === 'end') endT += dt;
    if (mode === 'menu' && $('menu').hidden && $('gate').hidden) return;   // hinter Shop, Rangliste und Regeln wird nichts gezeichnet
    const dim = mode === 'end' ? (s.end === 'absturz' ? Math.max(0.05, 1 - endT * 0.6) : 0.7) : s && s.pull ? 0.5 : 1;
    if (ready) { ST.render(dt, t, s, Math.pow(1 - beat % 1, 3), S.data.calm, dim); if (!document.hidden && raw < 300) ST.watch(raw); }
    overlay(dt);
  }

  /* ---------- Shop ---------- */
  const CATS = [['ball', 'Bälle', ST.BALLS], ['scene', 'Clubs', ST.SCENES], ['track', 'Musik', SND.TRACKS]]; let cat = 'ball';
  function tabs(host, list, current, onpick) { host.replaceChildren(...list.map(([id, name]) => { const b = el('button', '', name); b.setAttribute('aria-pressed', id === current); b.onclick = () => { onpick(id); const n = [...host.children][list.findIndex((x) => x[0] === id)]; if (n) n.focus(); }; return b; })); }
  function preview(kind, it) {
    const cv = el('canvas'), q = 240; cv.width = cv.height = q; const g = cv.getContext('2d'); cv.setAttribute('aria-hidden', 'true');
    if (kind === 'ball') {   // Kugel aus der Balltextur rechnen, mit Licht von links oben
      const tx = ST.ballTexture(it).image, src = tx.getContext('2d').getImageData(0, 0, 512, 256).data, im = g.createImageData(q, q), r = q * 0.4;
      for (let y = 0; y < q; y++) for (let x = 0; x < q; x++) { const nx = (x - q / 2) / r, ny = (q / 2 - y) / r, d = nx * nx + ny * ny; if (d > 1) continue; const nz = Math.sqrt(1 - d), Y = ny * 0.9 + nz * 0.43, Z = nz * 0.9 - ny * 0.43, u = ((Math.atan2(Z, nx) / 6.2832 + 1) % 1) * 511 | 0, v = Math.acos(Math.max(-1, Math.min(1, Y))) / Math.PI * 255 | 0, i = (y * q + x) * 4, j = (v * 512 + u) * 4, li = Math.max(0, -nx * 0.45 + ny * 0.6 + nz * 0.66), sp = Math.pow(Math.max(0, -nx * 0.3 + ny * 0.42 + nz * 0.85), it.metal ? 60 : 22) * (it.metal ? 210 : 60); for (let k = 0; k < 3; k++) im.data[i + k] = src[j + k] * (0.1 + li) + sp; im.data[i + 3] = 255 * Math.min(1, (1 - d) * 30); }
      g.putImageData(im, 0, 0);
    } else if (kind === 'scene') {
      const h = g.createRadialGradient(q / 2, q * 0.5, 5, q / 2, q * 0.5, q * 0.62); h.addColorStop(0, it.b); h.addColorStop(0.22, it.a); h.addColorStop(1, it.fog); g.fillStyle = h; g.fillRect(0, 0, q, q);
      for (let i = 0; i < 9; i++) { g.save(); g.translate(i * 27 - 12, 100 + (i % 3) * 14); ST.person(g, 60, 190, 'dancer', i); g.restore(); }
    } else { g.fillStyle = '#0b0b0c'; g.beginPath(); g.arc(q / 2, q / 2, q * 0.42, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.09)'; for (let r = 40; r < 100; r += 4) { g.beginPath(); g.arc(q / 2, q / 2, r, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 12; g.beginPath(); g.arc(q / 2, q / 2, 68, -1.2, -0.7); g.moveTo(q / 2 + 68 * Math.cos(1.95), q / 2 + 68 * Math.sin(1.95)); g.arc(q / 2, q / 2, 68, 1.95, 2.45); g.stroke(); g.fillStyle = { hart: '#d9d5cd', acid: '#ffd400', morgen: '#ff8a3c' }[it.id]; g.beginPath(); g.arc(q / 2, q / 2, 34, 0, 7); g.fill(); g.fillStyle = '#0b0b0c'; g.font = '13px Anton, Impact'; g.textAlign = 'center'; g.fillText(it.name.toUpperCase(), q / 2, q / 2 - 10, 58); g.beginPath(); g.arc(q / 2, q / 2, 4, 0, 7); g.fill(); }
    return cv;
  }
  function drawShop() {
    const d = S.data; $('purse').textContent = fmt(d.marks) + ' Marken'; tabs($('shoptabs'), CATS, cat, (id) => { cat = id; drawShop(); });
    $('goods').replaceChildren(...CATS.find((x) => x[0] === cat)[2].map((it) => {
      const has = d.owned.includes(it.id), on = d[cat] === it.id, box = el('div', 'good' + (on ? ' on' : '')), missing = it.price - d.marks;
      const b = el('button', !has && missing <= 0 ? 'buy' : '', on ? 'Ausgewählt' : has ? 'Auswählen' : missing <= 0 ? 'Für ' + it.price + ' holen' : 'Noch ' + fmt(missing) + ' Marken'); b.setAttribute('aria-label', it.name + ': ' + b.textContent); b.disabled = on || (!has && missing > 0); b.dataset.id = it.id;
      b.onclick = () => { if (!has) { if (!S.buy(it)) return; SND.wake(); SND.play('mark'); } d[cat] = it.id; S.save(); dress(); drawShop(); };
      box.append(preview(cat, it), el('strong', '', it.name), el('p', '', it.text), b); return box;
    }));
    $('tasks').replaceChildren(...S.TASKS.map((x) => { const done = d.done.includes(x.id), li = el('li', done ? 'done' : ''); li.append(el('span', '', x.text), el('span', '', done ? 'Geschafft' : '+' + x.pay)); if (!done) { const bar = el('div', 'bar'), i = el('i'); i.style.width = Math.min(1, d[x.key] / x.goal) * 100 + '%'; bar.append(i); li.append(bar); } return li; }));
  }

  /* ---------- Rangliste ---------- */
  let list = 'me', shared = false, ask = 0;
  S.online.ready.then((ok) => { shared = ok; if (ok) { list = 'all'; S.submit().catch(() => {}); if (!$('board').hidden) drawBoard(); } });
  async function drawBoard() {
    const mine = ++ask; tabs($('boardtabs'), shared ? [['all', 'Alle Nächte'], ['day', 'Heute'], ['me', 'Meine Top 10']] : [['me', 'Meine Top 10']], list, (id) => { list = id; drawBoard(); });
    $('boardtabs').hidden = !shared; $('join').hidden = !shared || list === 'me'; if (document.activeElement !== $('nick')) $('nick').value = S.data.nick;
    const note = $('boardnote'); $('ranks').replaceChildren(); note.textContent = 'Wird geladen …'; let rows;
    try { rows = await Promise.race([S.ranks(list), new Promise((_, no) => setTimeout(no, 10000, new Error('zu langsam')))]); } catch (e) { if (mine === ask) note.textContent = 'Die Rangliste antwortet gerade nicht. Deine eigenen Nächte sind gespeichert.'; return; }
    if (mine !== ask) return;
    note.textContent = !rows.length ? (list === 'day' ? 'Heute war noch niemand hier.' : 'Noch keine Nacht in dieser Liste.') : list === 'day' ? 'Nur die Nacht des Tages von heute.' : list === 'all' ? 'Beste Nacht je Person.' : 'Deine zehn besten Nächte auf diesem Gerät.';
    $('ranks').replaceChildren(...rows.map((r, i) => { const li = el('li', r.me ? 'me' : ''), mid = el('div'); mid.append(el('strong', '', r.name + (r.me ? ' (du)' : '')), el('small', '', (r.sub ? r.sub + ' · ' : '') + clock(r.secs) + ' · Serie ' + r.streak)); li.append(el('b', '', String(i + 1)), mid, el('b', '', fmt(r.score))); return li; }));
  }
  $('join').addEventListener('submit', async (e) => { e.preventDefault(); const name = $('nick').value.trim().slice(0, 16); if (!name) { $('nick').focus(); return; } S.data.nick = name; S.save(); try { await S.submit(); await drawBoard(); } catch (x) { $('boardnote').textContent = 'Eintragen hat nicht geklappt. Vielleicht darfst du hier nur zuschauen.'; } });

  /* ---------- Regeln: Zahlen kommen direkt aus der Spiellogik ---------- */
  const EFFECT = { shot: 'Ziele schaukeln', pill: 'Ziele werden größer', coke: 'Bälle fliegen schneller, danach die Line', joint: 'Alles läuft langsamer', speed: 'Alles läuft schneller, danach die Line', water: 'Gibt dem Körper ' + R.bodyWater + ' zurück' };
  function drawRules() {
    $('kinds').replaceChildren(...Object.keys(E.KINDS).flatMap((k) => { const dt = el('dt'); dt.append(el('strong', '', E.KINDS[k].name), ': ' + EFFECT[k]); return [dt, el('dd', '', String(E.KINDS[k].points))]; }));
    $('points').replaceChildren(...[['Volltreffer in die Mitte', 'mal 2'], ['Am Hindernis vorbei angeschnitten', '+' + R.curlBonus], ['Line durchgezogen', '+' + R.pullBonus]].flatMap(([a, b]) => [el('dt', '', a), el('dd', '', b)]));
    $('multis').replaceChildren(...Array.from({ length: R.maxMulti }, (_, i) => { const d = el('div'), b = el('i', '', '×' + (i + 1)); b.style.height = 28 + i * 11 + 'px'; d.append(b, el('span', '', String(i * R.streakPerMulti))); return d; }));
    $('multitext').textContent = 'Unten steht die nötige Serie. Alle ' + R.streakPerMulti + ' Treffer steigt der Multiplikator und über dem Tor geht ein Strahler mehr an. Ein Fehlschuss beendet die Serie: zurück auf ×1.';
    $('energytext').textContent = 'Der Rausch fällt ständig. Ist er weg, bist du nüchtern und das Licht geht an. Jedes Mittel kostet dafür Körper, mehrere gleichzeitig noch mehr. Ist der Körper leer, kommt der Absturz. Nach Kokain und Speed fällt der Rausch eine Weile schneller. Alle ' + R.hitsPerHour + ' Treffer vergeht eine Stunde: kleinere, bewegte Ziele und mehr Hindernisse.';
    $('toggles').replaceChildren(...[['sound', 'Ton'], ['buzz', 'Vibration'], ['calm', 'Weniger Lichteffekte']].map(([key, name]) => { const b = el('button'), paint = () => { b.setAttribute('aria-pressed', S.data[key]); b.replaceChildren(el('span', '', name), el('span', '', S.data[key] ? 'An' : 'Aus')); }; b.onclick = () => { S.data[key] = !S.data[key]; S.save(); paint(); if (key === 'sound') { if (S.data.sound) { SND.wake(); SND.play('mark'); } else SND.stop(); } }; paint(); return b; }));
  }

  document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(b.dataset.go); });
  $('adult').onclick = () => { S.data.adult = true; S.save(); go('menu'); };
  $('minor').onclick = () => { const k = $('gate').querySelector('.card'); k.replaceChildren(el('h2', '', 'Kein Einlass'), el('p', '', 'Dieses Spiel ist erst ab 18. Bis dann.')); };
  $('play').onclick = () => start(false); $('daily').onclick = () => start(true); $('again').onclick = () => start(!!day);
  $('pause').onclick = pause; $('resume').onclick = resume; $('quit').onclick = () => { show(null); finish(true); };

  resize();
  const boot = () => {
    try { ST.init($('stage')); ready = true; } catch (e) { console.error(e); $('play').disabled = $('daily').disabled = true; }
    go('menu'); if (!ready) $('best').textContent = 'Dein Browser kann hier kein 3D (WebGL). Bitte einen anderen probieren.';
    requestAnimationFrame(frame);
  };
  (document.fonts ? Promise.race([document.fonts.load('20px Anton'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve()).catch(() => {}).then(boot);
}
