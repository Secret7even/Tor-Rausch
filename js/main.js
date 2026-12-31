/* TORRAUSCH – Spielschleife, Steuerung, Bildschirme. */
{
  'use strict';
  const E = TR_ENGINE, A = TR_ART, S = TR_STORE, SND = TR_SOUND, R = E.RULES;
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.round(n).toLocaleString('de-DE');
  const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const pick = (list, id) => list.find((x) => x.id === id) || list[0];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  const stage = $('stage'), c = stage.getContext('2d');
  let W = 0, H = 0, k = 1, floor = 0, dpr = 1;
  let mode = 'menu', game = null, day = '', chain = 0, ramp = 0, acc = 0, last = 0, t = 0;
  let holding = false, mood = '', moodT = 0, shake = 0, pulse = 0, endT = 0, bits = [], pops = [], trail = [], banner = null, tips = 0;

  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    stage.width = W * dpr; stage.height = H * dpr;
    k = Math.min(W / 400, H / 760); floor = floorFor();
  }
  const playing = () => mode === 'play' || mode === 'paused' || mode === 'end';
  const floorFor = () => (playing() ? H - Math.max(62 * k, 50) : (H > 560 || W < 700 ? Math.min(H * 0.62, H - 272) : H * 0.88));
  const look = () => ({ figure: pick(A.FIGURES, S.data.figure), spark: pick(A.SPARKS, S.data.spark), scene: pick(A.SCENES, S.data.scene) });
  const MUZZLE = 86;

  /* ---------- Bildschirme ---------- */
  const screens = ['menu', 'shop', 'board', 'rules', 'paused', 'result'];
  function show(id) {
    for (const s of screens) $(s).hidden = s !== id;
    $('hud').hidden = !playing();
    if (id && id !== 'menu') { const h = $(id).querySelector('h2'); if (h) h.focus({ preventScroll: true }); $(id).scrollTop = 0; }
  }
  function go(id) {
    mode = 'menu'; game = null; SND.stop(); $('hint').textContent = ''; bits = []; pops = []; trail = []; banner = null;
    show(id); paintColors();
    ({ menu: drawMenu, shop: drawShop, board: drawBoard, rules: drawRules })[id]();
  }
  function paintColors() { const s = look().scene; document.documentElement.style.setProperty('--a', s.a); document.documentElement.style.setProperty('--b', s.b); }
  function drawMenu() {
    const d = S.data;
    $('best').textContent = d.best ? 'Rekord ' + fmt(d.best) + ' · längster Rausch ' + clock(d.bestTime) : 'Tippen, treffen, dranbleiben.';
  }

  /* ---------- Runde ---------- */
  function start(daily) {
    day = daily ? S.today() : '';
    game = E.create(daily ? E.seedFrom('torrausch ' + day) : (Math.random() * 2 ** 32) >>> 0);
    mode = 'play'; chain = 0; ramp = 0; acc = 0; endT = 0; holding = false; bits = []; pops = []; trail = []; mood = ''; tips = 0;
    banner = { text: E.levelName(1), sub: daily ? 'Tagesrausch' : 'Stufe 1', t: 1.6 };
    show(null); SND.wake(); hud(true); stage.focus({ preventScroll: true });
    $('hint').textContent = S.data.runs < 3 ? 'Tippe kurz bevor das Tor über dir ist' : '';
  }
  function pause() { if (mode !== 'play') return; mode = 'paused'; holding = false; game.hold(false); SND.stop(); show('paused'); }
  function resume() { mode = 'play'; ramp = 0; show(null); SND.wake(); stage.focus({ preventScroll: true }); }
  function finish() {
    const s = game.state, r = S.finish(s, { chain, day });
    mode = 'end'; endT = 0; holding = false; $('hint').textContent = '';
    $('lasted').textContent = 'Dein Rausch ging ' + clock(s.time) + ' Minuten';
    $('final').textContent = fmt(s.score);
    $('record').textContent = r.record && s.score ? 'Neuer Rekord!' : '';
    const dl = $('stats'); dl.replaceChildren();
    for (const [a, b] of [['Längste Serie', s.bestStreak], ['Volltreffer', s.perfects], ['Stufe', s.level], ['Lumen verdient', '+' + r.lumen]]) dl.append(el('dt', '', a), el('dd', '', String(b)));
    $('unlocked').textContent = r.tasks.length ? 'Aufgabe geschafft: ' + r.tasks.map((x) => x.text).join(', ') : '';
    S.submit().catch(() => {});
    SND.play('over');
    const run = game; setTimeout(() => { if (mode === 'end' && game === run) show('result'); }, 750);
  }

  const cache = {};
  function set(id, v) { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } }
  $('pips').append(...Array.from({ length: R.streakPerMulti }, () => el('i')));
  function hud(force) {
    const s = game.state;
    set('score', fmt(s.score)); set('multi', '×' + s.multi); set('level', 'Stufe ' + s.level);
    $('energy').style.transform = 'scaleX(' + Math.max(0, s.energy / R.energyMax) + ')';
    const bar = $('energy').parentNode; bar.classList.toggle('low', s.energy < 28);
    const e = Math.round(s.energy / 5) * 5; if (cache.e !== e) { cache.e = e; bar.setAttribute('aria-valuenow', Math.max(0, e)); }
    const on = s.multi === R.maxMulti ? R.streakPerMulti : s.streak % R.streakPerMulti;
    if (force || cache.pips !== on) { cache.pips = on; [...$('pips').children].forEach((p, i) => p.classList.toggle('on', i < on)); }
  }

  /* ---------- Steuerung: halten = Zeitlupe, loslassen = Schuss ---------- */
  let finger = null;
  function press() { if (mode !== 'play') return; SND.wake(); holding = true; game.hold(true); }
  function release(shoot) {
    if (!holding) return; holding = false;
    if (mode !== 'play') return;
    game.hold(false);
    if (shoot && game.fire()) { SND.play('shot'); trail = []; mood = 'shoot'; moodT = 0.12; }
  }
  stage.addEventListener('pointerdown', (e) => { if (finger !== null || e.button > 0) return; e.preventDefault(); finger = e.pointerId; try { stage.setPointerCapture(finger); } catch (x) { /* egal */ } press(); });
  stage.addEventListener('pointerup', (e) => { if (e.pointerId === finger) { finger = null; release(true); } });
  stage.addEventListener('pointercancel', (e) => { if (e.pointerId === finger) { finger = null; release(false); } });
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    if (e.code === 'Space' && mode === 'play') { e.preventDefault(); if (!e.repeat) press(); }
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.target.matches('input')) { if (mode === 'play') pause(); else if (mode === 'paused') resume(); else if (e.code === 'Escape' && $('menu').hidden && mode === 'menu') go('menu'); }
  });
  addEventListener('keyup', (e) => { if (e.code === 'Space' && holding) { e.preventDefault(); release(true); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { finger = null; pause(); } });
  addEventListener('blur', () => { finger = null; release(false); });
  addEventListener('resize', resize);

  /* ---------- Ereignisse aus der Spiellogik ---------- */
  function burst(x, y, color, n) { if (S.data.calm) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) { const a = Math.random() * A.TAU, v = 60 + Math.random() * 260; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.5 + Math.random() * 0.4, c: i % 3 ? color : '#fff', r: 2 + Math.random() * 3 }); } }
  const buzz = (p) => { if (S.data.buzz && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* egal */ } };
  const WHY = { rahmen: 'Rahmen!', wolke: 'Vernörgelt!', vorbei: 'Vorbei!' };
  function react(e) {
    const s = game.state, col = look().scene;
    if (e.type === 'hit') {
      chain = Math.max(chain, e.chain); mood = 'happy'; moodT = 0.5; pulse = 1;
      burst(e.x, e.y, e.perfect ? col.b : col.a, e.perfect ? 26 : 14);
      pops.push({ x: e.x, y: e.y + 26, t: 0.9, size: e.perfect || e.chain > 1 ? 24 : 19, c: e.perfect ? col.b : '#fff', text: '+' + fmt(e.points), sub: e.chain > 1 ? e.chain + ' Tore, ein Schuss' : e.perfect ? 'Volltreffer' : '' });
      if (e.multiUp) pops.push({ x: 0, y: 110, t: 1.1, size: 40, c: col.b, text: '×' + s.multi });
      SND.play('hit', e.streak, e.perfect); buzz(e.perfect ? 18 : 9);
      tips++; if (tips === 2 && S.data.runs < 3) $('hint').textContent = 'Halten macht Zeitlupe, loslassen schießt'; else if (tips === 6) $('hint').textContent = '';
    } else if (e.type === 'miss') {
      mood = 'sad'; moodT = 0.8; shake = 1; burst(e.x, Math.min(e.y, 520), '#8f8a9c', 12);
      pops.push({ x: e.x, y: Math.min(e.y, 470), t: 1, size: 22, c: '#fff', text: WHY[e.why], sub: e.lost > 1 ? 'Serie von ' + e.lost + ' ist vorbei' : '' });
      SND.play('miss'); buzz([30, 40, 30]);
    } else if (e.type === 'level') { banner = { text: e.name, sub: 'Stufe ' + e.level, t: 1.6 }; SND.play('level'); }
    else if (e.type === 'over') finish();
  }

  /* ---------- Zeichnen ---------- */
  const text = (str, x, y, size, color, max) => { c.font = size + 'px Bungee, Impact, sans-serif'; c.textAlign = 'center'; c.lineWidth = size * 0.28; c.lineJoin = 'round'; c.strokeStyle = '#000'; c.strokeText(str, x, y, max); c.fillStyle = color; c.fillText(str, x, y, max); };

  function backdrop(L) {
    const lit = game ? game.state.multi : 3, calm = S.data.calm;
    c.save(); c.translate(W / 2, floor);
    const wide = Math.max(W * 0.53, 210 * k), top = playing() ? H * 0.98 : H * 0.6;
    for (let i = 7; i >= 0; i--) {
      const f = i / 7, w = 62 * k + (wide - 62 * k) * f, h = 230 * k + (top - 230 * k) * f, color = i % 2 ? L.scene.b : L.scene.a;
      const on = game ? i < lit : (calm ? i % 3 === 0 : (i + Math.floor(t * 1.6)) % 8 < 3);
      const path = A.arch(c, L.scene, w * (1 + (on && !calm ? pulse * 0.012 : 0)), h, calm ? 0 : t);
      if (on) A.neon(c, color, 2.5 * k, game ? 0.5 + pulse * 0.2 : 0.8, path);
      else { c.globalAlpha = 0.2; A.line(c, color, 1.6 * k, path); c.globalAlpha = 1; }
    }
    // Bühne
    c.fillStyle = '#000'; c.fillRect(-W, 0, 2 * W, H);
    A.neon(c, L.scene.a, 3 * k, 0.9, (p) => { p.moveTo(-W, 0); p.lineTo(W, 0); });
    c.globalAlpha = 0.22; A.blob(c, L.scene.b, (p) => p.ellipse(0, 9 * k, 74 * k, 11 * k, 0, 0, A.TAU)); c.globalAlpha = 1;
    // Publikum: der Rest der Truppe, soweit Platz ist
    const others = A.FIGURES.filter((f) => f !== L.figure), gap = playing() ? 105 * k : 92 * k, from = playing() ? 250 * k : 112 * k;
    others.forEach((f, i) => {
      const side = i % 2 ? 1 : -1, x = side * (from + gap * Math.floor(i / 2));
      if (Math.abs(x) > W / 2 + (playing() ? -50 * k : 20 * k)) return;
      c.save(); c.translate(x, -(calm ? 0 : Math.abs(Math.sin(t * 4 + i)) * 7 * k)); c.scale(k * 0.86, k * 0.86);
      f.draw(c, t + i, game && game.state.multi >= 4 ? 'happy' : '', -side); c.restore();
    });
    c.restore();
  }

  function render(dt) {
    const L = look(), s = game && game.state;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const covered = mode === 'menu' && $('menu').hidden; if (covered) return;
    if (shake > 0 && !S.data.calm) c.translate(Math.sin(t * 90) * shake * 7, 0);
    backdrop(L);
    const squash = mood === 'shoot' ? 0.86 : holding ? 0.92 : 1, big = playing() ? 1 : 1.42;
    c.save(); c.translate(W / 2, floor); c.scale(k * big / Math.sqrt(squash), k * big * squash);
    const target = s && s.gates[0]; L.figure.draw(c, t, mood === 'shoot' ? '' : mood, target ? Math.max(-1, Math.min(1, target.x / 90)) : Math.sin(t)); c.restore();

    c.save(); c.translate(W / 2, floor - MUZZLE * k * (playing() ? 1 : big)); c.scale(k, k);
    if (s) {
      if (mode !== 'end') { c.save(); c.setLineDash([2, 14]); c.globalAlpha = holding ? 0.9 : 0.4; A.line(c, '#fff', 3, (p) => { p.moveTo(0, -24); p.lineTo(0, -520); }); c.restore(); }
      for (const g of s.gates) A.drawGate(c, g, L.scene, false);
      if (s.shot) { trail.push([s.shot.x, s.shot.y]); if (trail.length > 9) trail.shift(); } else trail.shift();
      trail.forEach(([x, y], i) => { c.globalAlpha = i / trail.length * 0.6; A.blob(c, L.spark.trail, (p) => p.arc(x, -y, 2 + i, 0, A.TAU)); }); c.globalAlpha = 1;
      if (s.shot) { c.save(); c.translate(s.shot.x, -s.shot.y); L.spark.draw(c, t); c.restore(); }
      for (const q of s.clouds) A.drawCloud(c, q, t);
      for (const g of s.gates) A.drawGate(c, g, L.scene, true);
    } else {
      const g = { x: Math.sin(t * 0.9) * 22, y: 44, w: 58, age: 1, dead: 0 };
      A.drawGate(c, g, L.scene, false); c.save(); c.translate(0, -26 - Math.abs(Math.sin(t * 2.4)) * 34); L.spark.draw(c, t); c.restore(); A.drawGate(c, g, L.scene, true);
    }
    for (const b of bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 420 * dt; c.globalAlpha = Math.max(0, Math.min(1, b.t * 2)); A.blob(c, b.c, (p) => p.arc(b.x, -b.y, b.r, 0, A.TAU)); }
    bits = bits.filter((b) => b.t > 0);
    for (const p of pops) {
      p.t -= dt; p.y += 34 * dt; c.globalAlpha = Math.max(0, Math.min(1, p.t * 3));
      const x = Math.max(-110, Math.min(110, p.x));
      text(p.text, x, -p.y, p.size, p.c); if (p.sub) text(p.sub, x, -p.y + 19, 14, '#fff');
    }
    pops = pops.filter((p) => p.t > 0); c.globalAlpha = 1;
    if (banner && mode !== 'end') { banner.t -= dt; c.globalAlpha = Math.max(0, Math.min(1, banner.t * 2)); text(banner.sub, 0, -236, 18, '#fff'); text(banner.text, 0, -204, 27, L.scene.b, 370); c.globalAlpha = 1; if (banner.t <= 0) banner = null; }
    c.restore();
    if (holding && s) { c.save(); c.globalAlpha = 0.5; c.strokeStyle = L.scene.b; c.lineWidth = 10; c.strokeRect(0, 0, W, H); c.restore(); }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (mode !== 'paused') t += dt * (S.data.calm ? 0.5 : 1);
    if (mode === 'play') {
      ramp = Math.min(1, ramp + dt * 1.4); acc += dt * ramp;
      while (acc >= 1 / 120 && mode === 'play') { acc -= 1 / 120; for (const e of game.step(1 / 120)) react(e); }
      hud(); if (mode === 'play') SND.beat(game.state.level);
    }
    moodT -= dt; if (moodT <= 0) mood = '';
    shake = Math.max(0, shake - dt * 4); pulse = Math.max(0, pulse - dt * 3);
    const goal = floorFor(); floor += (goal - floor) * Math.min(1, dt * 9);
    render(mode === 'paused' ? 0 : dt);
  }

  /* ---------- Shop ---------- */
  const CATS = [['figure', 'Figuren', A.FIGURES], ['spark', 'Funken', A.SPARKS], ['scene', 'Kulissen', A.SCENES]];
  let cat = 'figure';
  function tabs(host, list, current, onpick) {
    host.replaceChildren(...list.map(([id, name]) => { const b = el('button', '', name); b.setAttribute('aria-pressed', id === current); b.onclick = () => { onpick(id); const n = [...host.children][list.findIndex((x) => x[0] === id)]; if (n) n.focus(); }; return b; }));
  }
  function drawShop() {
    const d = S.data; $('purse').textContent = fmt(d.lumen) + ' Lumen';
    tabs($('shoptabs'), CATS, cat, (id) => { cat = id; drawShop(); });
    $('goods').replaceChildren(...CATS.find((x) => x[0] === cat)[2].map((it) => {
      const has = d.owned.includes(it.id), on = d[cat] === it.id, box = el('div', 'good' + (on ? ' on' : '')), cv = el('canvas');
      A.preview(cv, cat, it, 150); cv.setAttribute('aria-hidden', 'true');
      const missing = it.price - d.lumen, b = el('button', !has && missing <= 0 ? 'buy' : '', on ? 'Ausgewählt' : has ? 'Auswählen' : missing <= 0 ? 'Für ' + it.price + ' holen' : 'Noch ' + fmt(missing) + ' Lumen');
      b.setAttribute('aria-label', it.name + ': ' + b.textContent); b.disabled = on || (!has && missing > 0); b.dataset.id = it.id;
      b.onclick = () => { if (!has) { if (!S.buy(it)) return; SND.wake(); SND.play('buy'); } d[cat] = it.id; S.save(); paintColors(); drawShop(); };
      box.append(cv, el('strong', '', it.name), el('p', '', it.text), b); return box;
    }));
    $('tasks').replaceChildren(...S.TASKS.map((x) => {
      const done = d.done.includes(x.id), li = el('li', done ? 'done' : ''), v = Math.min(x.goal, d[x.key]);
      li.append(el('span', '', x.text), el('span', '', done ? 'Geschafft' : '+' + x.pay));
      if (!done) { const bar = el('div', 'bar'), i = el('i'); i.style.width = v / x.goal * 100 + '%'; bar.append(i); li.append(bar); }
      return li;
    }));
  }

  /* ---------- Rangliste ---------- */
  let list = 'me', shared = false, ask = 0;
  S.online.ready.then((ok) => { shared = ok; if (ok) { list = 'all'; S.submit().catch(() => {}); if (!$('board').hidden) drawBoard(); } });
  async function drawBoard() {
    const mine = ++ask;
    tabs($('boardtabs'), shared ? [['all', 'Alle Zeiten'], ['day', 'Heute'], ['me', 'Meine Top 10']] : [['me', 'Meine Top 10']], list, (id) => { list = id; drawBoard(); });
    $('boardtabs').hidden = !shared;
    $('join').hidden = !shared || list === 'me'; if (document.activeElement !== $('nick')) $('nick').value = S.data.nick;
    const note = $('boardnote'); $('ranks').replaceChildren(); note.textContent = 'Wird geladen …';
    let rows;
    try { rows = await Promise.race([S.ranks(list), new Promise((_, no) => setTimeout(no, 10000, new Error('zu langsam')))]); }
    catch (e) { if (mine === ask) note.textContent = 'Die Rangliste antwortet gerade nicht. Deine eigenen Runden sind gespeichert.'; return; }
    if (mine !== ask) return;
    note.textContent = !rows.length ? (list === 'day' ? 'Heute war noch niemand hier. Der Tagesrausch gehört dir.' : 'Noch keine Runde in dieser Liste.')
      : list === 'day' ? 'Nur Tagesrausch-Runden von heute.' : list === 'all' ? 'Beste Runde je Person.' : 'Deine zehn besten Runden auf diesem Gerät.';
    $('ranks').replaceChildren(...rows.map((r, i) => {
      const li = el('li', r.me ? 'me' : ''), cv = el('canvas'), mid = el('div'); A.preview(cv, 'figure', pick(A.FIGURES, r.figure), 48); cv.setAttribute('aria-hidden', 'true');
      mid.append(el('strong', '', r.name + (r.me ? ' (du)' : '')), el('small', '', (r.sub ? r.sub + ' · ' : '') + clock(r.secs) + ' · Serie ' + r.streak));
      li.append(el('b', '', String(i + 1)), cv, mid, el('b', '', fmt(r.score))); return li;
    }));
  }
  $('join').addEventListener('submit', async (e) => {
    e.preventDefault(); const name = $('nick').value.trim().slice(0, 16); if (!name) { $('nick').focus(); return; }
    S.data.nick = name; S.save();
    try { await S.submit(); await drawBoard(); } catch (x) { $('boardnote').textContent = 'Eintragen hat nicht geklappt. Vielleicht darfst du hier nur zuschauen.'; }
  });

  /* ---------- Regeln: Zahlen kommen direkt aus der Spiellogik ---------- */
  function drawRules() {
    $('points').replaceChildren(...[['Tor getroffen', R.pointsGate], ['Volltreffer in die Mitte', R.pointsPerfect], ['Zweites Tor im selben Schuss', 'mal 2'], ['Drittes Tor im selben Schuss', 'mal 3']].flatMap(([a, b]) => [el('dt', '', a), el('dd', '', String(b))]));
    $('multis').replaceChildren(...Array.from({ length: R.maxMulti }, (_, i) => { const d = el('div'), b = el('i', '', '×' + (i + 1)); b.style.height = 28 + i * 11 + 'px'; d.append(b, el('span', '', String(i * R.streakPerMulti))); return d; }));
    $('multitext').textContent = 'Unten steht die nötige Serie. Alle ' + R.streakPerMulti + ' Tore steigt der Multiplikator um 1 und ein weiterer Bogen leuchtet auf. Nach einem Fehlschuss geht es bei ×1 weiter.';
    $('energytext').textContent = 'Der Balken oben ist dein Rausch und läuft ständig leer. Ein Tor gibt ' + R.energyGate + ' Energie, ein Volltreffer ' + R.energyPerfect + ', ein Fehlschuss kostet ' + R.energyMiss + '. Ist er leer, endet die Runde. Alle ' + R.hitsPerLevel + ' Tore beginnt eine neue Stufe: schneller, enger, mit mehr Toren und ab Stufe ' + E.CLOUDS[0].from + ' mit Nörgelwolken.';
    $('toggles').replaceChildren(...[['sound', 'Ton'], ['buzz', 'Vibration'], ['calm', 'Ruhige Effekte']].map(([key, name]) => {
      const b = el('button'); const paint = () => { b.setAttribute('aria-pressed', S.data[key]); b.replaceChildren(el('span', '', name), el('span', '', S.data[key] ? 'An' : 'Aus')); };
      b.onclick = () => { S.data[key] = !S.data[key]; S.save(); paint(); if (key === 'sound') { if (S.data.sound) { SND.wake(); SND.play('buy'); } else SND.stop(); } }; paint(); return b;
    }));
  }

  document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(b.dataset.go); });
  $('play').onclick = () => start(false); $('daily').onclick = () => start(true); $('again').onclick = () => start(!!day);
  $('pause').onclick = pause; $('resume').onclick = resume; $('quit').onclick = () => { show(null); finish(); };
  if (document.fonts) document.fonts.load('20px Bungee').catch(() => {});
  resize(); go('menu'); requestAnimationFrame(frame);
}
