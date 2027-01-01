/* TOR-RAUSCH – Spielschleife, Wischen, Bildschirme. */
{
  const E = TR_ENGINE, ST = TR_STAGE, S = TR_STORE, SND = TR_SOUND, R = E.RULES;
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.round(n).toLocaleString('de-DE');
  const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const pick = (list, id) => list.find((x) => x.id === id) || list[0];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  const over = $('over'), c = over.getContext('2d');
  let W = 1, H = 1, mode = 'menu', game = null, day = '', cup = '', curls = 0, heart = 0, menuBeat = false, ramp = 0, acc = 0, last = 0, t = 0, beat = 0, endT = 0, ready = false;
  let lastDist = 0, inked = true, swipe = null, ghost = null, aim = null, pullAt = 0, pullX = 0, slowT = 0, redraw = false, dust = [];
  const playing = () => mode === 'play' || mode === 'paused' || mode === 'end';

  function resize() { W = innerWidth; H = innerHeight; const d = Math.min(2, devicePixelRatio || 1); over.width = W * d; over.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); if (ready) ST.resize(); redraw = true; }

  /* ---------- Bildschirme ---------- */
  const screens = ['gate', 'menu', 'profile', 'shop', 'board', 'settings', 'rules', 'paused', 'result'];
  function show(id) {
    for (const s of screens) $(s).hidden = s !== id;
    $('hud').hidden = !playing() || id === 'result';
    if (id && id !== 'menu') { const h = $(id).querySelector('h2'); if (h) h.focus({ preventScroll: true }); $(id).scrollTop = 0; }
  }
  function dress() { const s = pick(ST.SCENES, S.data.scene); if (ready) ST.setLook(s, pick(ST.BALLS, S.data.ball), pick(ST.TRAILS, S.data.trail), pick(ST.GOALS, S.data.goal), pick(ST.JUBEL, S.data.jubel), S.level()); }
  function go(id) {
    mode = 'menu'; game = null; SND.pull(false); $('hint').textContent = ''; $('pops').replaceChildren(); swipe = ghost = aim = null;
    if (!S.data.adult) id = 'gate';
    show(id); dress(); ({ gate() {}, menu: drawMenu, profile: drawProfile, settings: drawSettings, shop: drawShop, board: drawBoard, rules: drawRules })[id]();
  }
  const MODES = [['', 'Freie Nacht'], ['tag', 'Nacht des Tages'], ['woche', 'Wochen-Cup']];
  function drawMenu() {
    const d = S.data, l = S.left(), m = E.MODS[S.modOf(S.week())], best = (v) => (v ? ' Dein Bestwert: ' + fmt(v) : ' Du fehlst noch.');
    $('modes').replaceChildren(...MODES.map(([id, name]) => { const b = el('button', '', name); b.dataset.mode = id; b.setAttribute('aria-pressed', d.mode === id); b.onclick = () => { d.mode = id; S.save(); SND.play('tipp'); drawMenu(); $('modes').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }; return b; }));
    $('modetext').textContent = d.mode === 'tag' ? 'Alle haben heute dieselben Ziele, ' + l.day.replace(/\.$/, '') + '.' + best(d.day === S.today() ? d.dayBest : 0) : d.mode === 'woche' ? m.name + ', ' + l.week + '.' + best(d.week === S.week() ? d.weekBest : 0) : d.best ? 'Rekord ' + fmt(d.best) + ', längster Rausch ' + clock(d.bestTime) : 'Ein Tor, ein Ball, eine lange Nacht.';
  }

  /* ---------- Profil und Level ---------- */
  const GIFTS = [[ST.BALLS, 'Ball'], [ST.SCENES, 'Outfit'], [ST.TRAILS, 'Ballspur'], [ST.GOALS, 'Torfarbe'], [ST.JUBEL, 'Treffereffekt'], [SND.TRACKS, 'Musik'], [ST.PLACES, 'Neuer Ort']].flatMap(([l, kind]) => l.filter((x) => x.level).map((x) => ({ level: x.level, text: kind + ' „' + x.name + '“' })));
  const facts = (id, rows) => $(id).replaceChildren(...rows.map(([a, b]) => { const d = el('div'); d.append(el('dt', '', a), el('dd', '', String(b))); return d; }));
  const gift = (n) => GIFTS.filter((g) => g.level === n).map((g) => g.text).join(', ');
  function bars(list) { return list.map(([text, pay, v, goal, done]) => { const li = el('li', done ? 'done' : ''); li.append(el('span', '', text), el('span', '', done ? 'Geschafft' : '+' + pay)); if (!done) { const bar = el('div', 'bar'), i = el('i'); i.style.width = Math.min(1, v / goal) * 100 + '%'; bar.append(i); li.append(bar); } return li; }); }
  function drawProfile() {
    const n = S.level(), d = S.data, next = S.LEVELS[n], jobs = S.daily(), from = S.LEVELS[n - 1]; $('pmarks').textContent = fmt(d.marks) + ' Marken'; $('pname').textContent = d.nick || 'Ohne Namen'; $('lvlname').textContent = 'Level ' + n + ', ' + S.TITLES[n - 1]; $('lvlbar').style.width = (next ? (S.xp() - from) / (next - from) * 100 : 100) + '%';
    $('pfig').replaceChildren(preview('scene', pick(ST.SCENES, d.scene))); facts('pstats', [['Rekord', fmt(d.best)], ['Längster Rausch', clock(d.bestTime)], ['Längste Serie', d.bestStreak], ['Nächte', fmt(d.runs)], ['Treffer', fmt(d.hits)], ['Volltreffer', fmt(d.bulls)]]);
    $('lvltext').textContent = (next ? 'Noch ' + fmt(next - S.xp()) + ' Punkte bis Level ' + (n + 1) + '. ' : 'Höchstes Level erreicht. ') + 'Jeder Treffer bringt 10, in die Mitte 5 extra, jede Nacht 20, jede Aufgabe 50.';
    $('jobs').replaceChildren(...bars(jobs.map((j) => [j.text, S.DAILYPAY, d.daily.got[j.id] || 0, j.goal, d.daily.done.includes(j.id)])));
    $('levels').replaceChildren(...S.LEVELS.map((_, i) => { const li = el('li', i + 1 === n + 1 ? 'next' : i + 1 > n ? 'done' : ''), a = el('span', '', i + 1 + '. ' + S.TITLES[i]); a.append(el('small', '', gift(i + 1) || 'Der Anfang jeder Nacht')); li.append(a, el('span', '', i + 1 <= n ? 'Offen' : 'ab ' + fmt(S.LEVELS[i]))); return li; }));
    $('tasks').replaceChildren(...bars(S.TASKS.map((x) => [x.text, x.pay, d[x.key], x.goal, d.done.includes(x.id)])));
  }

  /* ---------- Nacht ---------- */
  function start(kind) {   // '' freie Nacht, 'tag' Nacht des Tages, 'woche' Wochen-Cup
    if (!ready) return;
    day = kind === 'tag' ? S.today() : ''; cup = kind === 'woche' ? S.week() : ''; const mod = cup && S.modOf(cup); game = E.create(kind ? E.seedFrom('torrausch ' + (day || cup)) : (Math.random() * 2 ** 32) >>> 0, mod); heart = 0;
    mode = 'play'; lastDist = 0; curls = 0; ramp = 0; acc = 0; endT = 0; beat = 0; swipe = ghost = aim = null; pullX = 0;
    show(null); SND.wake(); over.focus({ preventScroll: true }); pop(E.clockFor(1), day ? 'Nacht des Tages' : cup ? 'Wochen-Cup: ' + E.MODS[mod].name : 'Die Tür geht auf', W / 2, H * 0.55, 'big');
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
    const s = game.state, r = S.finish(s, { curls, day, week: cup }); mode = 'end'; endT = 0; swipe = null; SND.pull(false); $('hint').textContent = '';
    $('ending').className = quit ? 'ok' : ''; $('ending').textContent = quit ? 'Du bist rechtzeitig gegangen.' : s.end === 'absturz' ? 'Absturz. Jemand ruft die 112.' : 'Nüchtern. Das Putzlicht geht an.';
    $('final').textContent = fmt(s.score); $('lasted').textContent = 'Dein Rausch ging ' + clock(s.time) + ' Minuten, bis ' + E.clockFor(s.hour);
    $('record').textContent = r.record && s.score ? 'Neuer Rekord' : '';
    facts('stats', [['Längste Serie', s.bestStreak], ['Volltreffer', s.bulls], ['Marken', '+' + r.marks]]); const tab = Object.keys(COUNT).filter((k) => s.taken[k]).map((k) => s.taken[k] + ' ' + COUNT[k]).join(', ');
    const top = Object.keys(COUNT).sort((a, b) => s.taken[b] * (b === 'water' ? 0.5 : 1) - s.taken[a] * (a === 'water' ? 0.5 : 1))[0], list = AFTER[s.hits ? top : 'water'];
    $('after').textContent = (tab ? 'Auf dem Deckel: ' + tab + '. ' : '') + 'Der Tag danach: ' + list[s.score / 50 % list.length | 0];
    $('unlocked').textContent = r.tasks.length ? 'Aufgabe geschafft: ' + r.tasks.map((x) => x.text).join(', ') : ''; if (r.level) { $('unlocked').textContent = ['Level ' + r.level + ' erreicht: ' + gift(r.level) + ' freigeschaltet', $('unlocked').textContent].filter(Boolean).join('. '); setTimeout(() => SND.play('level'), quit ? 0 : 1900); dress(); }
    $('rank').textContent = ''; const kind = day ? 'tag' : cup ? 'woche' : 'alle', played = game;
    S.submit().then(async (ok) => { if (!ok || !s.score) return; const me = (await S.ranks(kind)).find((x) => x.me); if (me && game === played) $('rank').textContent = { tag: 'Heute', woche: 'Diese Woche', alle: 'Insgesamt' }[kind] + ' stehst du auf Platz ' + me.place; }).catch(() => {}); if (!quit) SND.play(s.end);
    const run = game; setTimeout(() => { if (mode === 'end' && game === run) show('result'); }, quit ? 0 : 1900);
  }

  const cache = {}; const set = (id, v) => { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } };
  function meter(id, v) { const n = $(id); n.style.transform = 'scaleX(' + v / 100 + ')'; const p = n.parentNode; p.parentNode.classList.toggle('low', v < 28); set(id + 'v', String(Math.ceil(v))); const q = Math.round(v / 5) * 5; if (cache['m' + id] !== q) { cache['m' + id] = q; p.setAttribute('aria-valuenow', q); } }
  function hud() { const s = game.state; set('score', fmt(s.score)); set('clock', E.clockFor(s.hour) + ' · ' + s.dist + ' m'); if (s.dist !== lastDist) { if (s.blocks.some((b) => b.type === 'boss')) { pop('Der Chef', '+' + R.bossBonus + ', wenn du vorbeikommst', W / 2, H * 0.6, 'big'); SND.play('chef'); } else if (s.dist > 25) { pop(s.dist + ' Meter', 'Fernschuss: +' + E.DISTS[s.dist].bonus + ' und ein dicker Rausch', W / 2, H * 0.6, 'big'); SND.play('hour'); } else if (lastDist) pop(s.dist + ' Meter', E.DISTS[s.dist].bonus ? '+' + E.DISTS[s.dist].bonus + ' für die Weite' : '', W / 2, H * 0.6); lastDist = s.dist; } set('multi', '×' + s.multi); set('streak', s.streak ? 'Serie ' + s.streak : ''); meter('high', Math.max(0, s.high)); meter('body', s.body); }
  function pop(text, sub, x, y, cls) { for (const q of $('pops').children) if (Math.abs(parseFloat(q.style.top) - y) < 70) q.remove(); const d = el('div', cls || '', text); if (sub) d.append(el('small', '', sub)); d.style.left = Math.max(80, Math.min(W - 80, x)) + 'px'; d.style.top = y + 'px'; $('pops').append(d); const half = d.offsetWidth / 2 + 8; d.style.left = Math.max(half, Math.min(W - half, x)) + 'px'; setTimeout(() => d.remove(), 1700); }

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
    // Aus der Spur wird die Schussart: ausgeholt, Schlangenlinie, Bogen, langsam oder sehr schnell
    const low = sw.p.reduce((m, q, i) => (q.y > sw.p[m].y ? i : m), 0), o = sw.p[low], back = o.y - a.y > 24 && Math.hypot(z.x - o.x, z.y - o.y) > 40, from = back ? o : a, ux = z.x - from.x, uy = z.y - from.y, l = Math.hypot(ux, uy) || 1;
    let hi = 0, lo = 0, first = 0; for (const q of sw.p.slice(back ? low : 0)) { const d = (ux * (q.y - from.y) - uy * (q.x - from.x)) / l; if (!first && Math.abs(d) > l * 0.06) first = Math.sign(d); hi = Math.max(hi, d); lo = Math.min(lo, d); }
    let dev = hi > -lo ? hi : lo, style = 'schuss'; if (Math.abs(dev) < l * 0.05) dev = 0; let bend = dev / Math.max(px, H * 0.09) * 1.7;
    if (back) { style = 'aufsetzer'; bend = 0; }
    else if (hi > l * 0.06 && lo < -l * 0.06) { style = 'flatter'; bend = first; }
    else if (Math.abs(bend) > 0.4) style = 'effet';
    else if (secs > 0.95) { style = 'heber'; bend = 0; }
    else if (len / H / secs > 2.7 && Math.abs(dev) < l * 0.08) { style = 'vollspann'; bend = 0; }
    return { x: g.x, y: g.y, bend, power, style };
  }
  function shoot(a) { if (a && game.shoot(a.x, a.y, a.style === 'flatter' ? a.bend || 1 : a.bend, a.power, a.style)) { ST.event({ type: 'shot' }); const st = game.state.shot.style; SND.play(st === 'schuss' ? 'kick' : st, a.power); if (S.data.buzz && navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* egal */ } } }
  const pt = (e) => ({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  over.addEventListener('pointerdown', (e) => { if (mode !== 'play' || swipe || e.button > 0) return; e.preventDefault(); SND.wake(); swipe = { id: e.pointerId, p: [pt(e)], pull: !!game.state.pull }; aim = null; try { over.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } if (swipe.pull) drag(pt(e)); });
  over.addEventListener('pointermove', (e) => { if (!swipe || e.pointerId !== swipe.id) return; const all = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of all.length ? all : [e]) swipe.p.push(pt(q)); if (swipe.pull) drag(pt(e)); });
  over.addEventListener('pointerup', (e) => { if (!swipe || e.pointerId !== swipe.id) return; const sw = swipe; swipe = null; SND.pull(false); if (mode !== 'play' || sw.pull) return; sw.p.push(pt(e)); ghost = { p: sw.p, t: 0.35 }; shoot(read(sw)); });
  over.addEventListener('pointercancel', () => { swipe = null; SND.pull(false); });
  over.addEventListener('contextmenu', (e) => e.preventDefault());

  /* Line ziehen: der Finger muss vorne ansetzen und auf der Spur bleiben */
  const lineBox = () => { const w = Math.min(W * 0.8, 520); return { x: (W - w) / 2, y: H * 0.7, w, slope: -0.1 }; };
  // Verlauf der Line: gerade, Bogen, Welle, Zickzack (in Punkten quer zur Spur)
  const bow = (shape, u) => [0, -34 * Math.sin(u * Math.PI), 28 * Math.sin(u * Math.PI * 2), 24 * (Math.abs(((u * 4 + 0.5) % 2) - 1) * 2 - 1)][shape || 0];
  function drag(p) { const s = game && game.state; if (!s || !s.pull) return; const b = lineBox(), u = (p.x - b.x) / b.w, y = b.y + (u - 0.5) * b.w * b.slope + bow(s.pull.shape, u); if (Math.abs(p.y - y) < 58 && u > pullX - 0.05 && u < pullX + 0.3) { pullX = Math.max(pullX, Math.min(1, u)); pullAt = t; SND.pull(true); for (let i = 0; i < 3; i++) dust.push({ x: p.x, y: p.y, vx: (Math.random() - 0.3) * 150, vy: -40 - Math.random() * 150, t: 0.5 }); tell(game.pull(pullX > 0.96 ? 1 : pullX)); } }

  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !e.target.matches('input')) { if (mode === 'play') pause(); else if (mode === 'paused') resume(); else if (mode === 'menu' && $('menu').hidden) go($('rules').hidden ? 'menu' : 'settings'); return; }
    if (mode !== 'play' || e.target !== over) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.code];
    if (d && game.state.pull) { e.preventDefault(); pullX = Math.min(1, pullX + 0.09); pullAt = t; SND.pull(true); tell(game.pull(pullX)); }
    else if (d) { e.preventDefault(); aim = aim || { x: 0, y: 1, bend: 0, power: 0.7 }; aim.x = Math.max(-2.8, Math.min(2.8, aim.x + d[0] * 0.14)); aim.y = Math.max(0.2, Math.min(2.6, aim.y + d[1] * 0.12)); }
    else if (e.code === 'KeyA' || e.code === 'KeyD') { aim = aim || { x: 0, y: 1, bend: 0, power: 0.7 }; aim.bend = Math.max(-1.4, Math.min(1.4, aim.bend + (e.code === 'KeyA' ? -0.35 : 0.35))); }
    else if (e.code === 'KeyW') { aim = aim || { x: 0, y: 1, bend: 0, power: 0.7 }; const l = Object.keys(E.STYLES).filter((k) => k !== 'effet'); aim.style = l[(l.indexOf(aim.style || 'schuss') + 1) % l.length]; }
    else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { SND.wake(); shoot(aim || { x: 0, y: 1, bend: 0, power: 0.7 }); } }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); SND.stop(); } else if (menuBeat && mode === 'menu') SND.wake(); });
  addEventListener('pointerdown', () => { if (mode === 'menu' && S.data.adult) { menuBeat = true; SND.wake(); } }, true);
  addEventListener('resize', resize);

  /* ---------- Ereignisse ---------- */
  const WHY = { netz: 'Nur Netz', pfosten: 'Pfosten', vorbei: 'Vorbei', guard: 'Türsteher hält', dancer: 'Ins Publikum', mirrorball: 'Discokugel', boss: 'Der Chef hält' };
  const NEW = { 2: 'Jetzt stehen Leute im Weg', 3: 'Zum Stundenende kommt der Chef', 4: 'Türsteher laufen mit', 5: 'Die Ziele werden kleiner', 6: 'Alles bewegt sich', 7: 'Bis zu drei Hindernisse', 8: 'Der Rausch fällt schneller' };
  function tell(list) {
    for (const e of list) {
      const s = game.state; ST.event(e);
      if (e.type === 'hit') {
        if (e.bull) slowT = 0.1;   // nur ein kurzer Haken, das Spiel bleibt im Fluss
        const q = ST.toScreen(e.x, e.y + 0.45, -E.GOAL.dist), notes = []; if (e.bull) notes.push('Volltreffer'); if (e.style !== 'schuss') notes.push(E.STYLES[e.style].name); if (e.curl) curls++; if (e.tunnel) notes.push('Beinschuss'); if (e.boss) notes.push('Am Chef vorbei'); if (e.far) notes.push(s.dist + ' Meter'); if (e.swap) notes.push('Abwechslung'); if (e.mix > 2) notes.push('Mischkonsum: Körper leidet');
        pop('+' + fmt(e.points), [E.KINDS[e.kind].name].concat(notes).join(' · '), q.x, q.y); SND.play(e.kind); if (e.bull || e.boss || e.far || e.tunnel || s.streak % 5 === 0) SND.play('jubel', e.boss || e.far || e.streak >= 15); if (e.far && !s.pull) pop('Traumtor', '', W / 2, H * 0.72, 'big');
        if (e.multiUp) { pop('×' + s.multi, '', W / 2, H * 0.68, 'big'); SND.play('hoch', s.multi); }
        if (s.hits === 1 && S.data.runs < 3) $('hint').textContent = 'Jedes Ziel wirkt. Wasser hilft dem Körper'; if (s.hits === 3) $('hint').textContent = '';
        if (s.pull) { pullX = 0; pullAt = t; }
      } else if (e.type === 'miss') { const q = ST.toScreen(e.x, Math.max(0.4, e.y), -e.z); pop(WHY[e.why], e.lost > 1 ? 'Serie von ' + e.lost + ' ist vorbei' : '', q.x, Math.max(170, q.y - 30), 'bad'); SND.play(E_SOUND[e.why]); if (e.lost >= 3) SND.play('bruch'); SND.play('raunen'); if (S.data.buzz && navigator.vibrate) try { navigator.vibrate([25, 40, 25]); } catch (x) { /* egal */ } }
      else if (e.type === 'pull') { pop('+' + fmt(e.points), 'Durchgezogen', W / 2, H * 0.6, 'big'); SND.pull(false); SND.play('mark'); }
      else if (e.type === 'hour') { pop(e.name, NEW[e.hour] || 'Alles wird enger', W / 2, H * 0.55, 'big'); if (e.hour === 2 && S.data.runs < 6) { $('hint').textContent = 'Im Bogen wischen geht außen herum, langsam wischen oben drüber'; setTimeout(() => { $('hint').textContent = ''; }, 7000); } SND.play('hour'); }
      else if (e.type === 'crash') pop('Runterkommen', 'Der Rausch fällt schneller', W / 2, H * 0.62);
      else if (e.type === 'over') finish(false);
    }
  }
  const E_SOUND = { netz: 'netz', pfosten: 'pfosten', vorbei: 'vorbei', guard: 'dumpf', dancer: 'dumpf', mirrorball: 'pfosten', boss: 'dumpf' };

  /* ---------- Überlagerung: Wischspur, Zielpunkt, Line ---------- */
  function ring(x, y, r, a) { c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.globalAlpha = 1; }
  const grains = Array.from({ length: 1500 }, () => [Math.random(), (Math.random() + Math.random() + Math.random() - 1.5) * 11, 0.4 + Math.random() * 1.3, 205 + Math.random() * 50 | 0]);
  function overlay(dt) {
    const s = game && game.state, busy = !!(s && mode !== 'end' && (s.pull || swipe || ghost || aim)); if (busy || inked) c.clearRect(0, 0, W, H); inked = busy; if (!busy) return;
    if (s.pull) {
      const b = lineBox(), h = Math.min(H * 0.3, 210); if (t - pullAt > 0.12) SND.pull(false);
      c.save(); c.translate(W / 2, b.y); c.rotate(Math.atan(b.slope));
      const w = b.w + 34, g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, '#0d0f13'); g.addColorStop(0.42, '#2b3039'); g.addColorStop(0.5, '#59616e'); g.addColorStop(0.58, '#23272f'); g.addColorStop(1, '#0a0b0e');
      c.shadowColor = '#000'; c.shadowBlur = 40; c.fillStyle = g; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 8); c.fill(); c.shadowBlur = 0; c.strokeStyle = 'rgba(230,238,255,.6)'; c.lineWidth = 2; c.stroke();
      for (const [u, y, r, v] of grains) if (u > pullX) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect((u - 0.5) * b.w + 2, y + bow(s.pull.shape, u) + 3, r, r); } 
      for (const [u, y, r, v] of grains) { const gone = u < pullX; if (gone && r > 0.52) continue; c.fillStyle = s.pull.kind === 'speed' ? `rgba(${v},${v - 14},${v - 62},${gone ? 0.35 : 1})` : `rgba(${v},${v},${Math.min(255, v + 6)},${gone ? 0.35 : 1})`; c.beginPath(); c.arc((u - 0.5) * b.w, y * (gone ? 1.3 : 1) + bow(s.pull.shape, u), r * 1.5, 0, 7); c.fill(); }
      // gerolltes Papier an der Fingerspitze
      const x = (pullX - 0.5) * b.w; c.globalCompositeOperation = 'lighter'; const gl = c.createRadialGradient(x, bow(s.pull.shape, pullX), 0, x, bow(s.pull.shape, pullX), 90); gl.addColorStop(0, 'rgba(190,215,255,.5)'); gl.addColorStop(1, 'rgba(190,215,255,0)'); c.fillStyle = gl; c.fillRect(-w / 2, -h / 2, w, h); c.globalCompositeOperation = 'source-over'; c.translate(x, -2 + bow(s.pull.shape, pullX)); c.rotate(-0.95); const p = c.createLinearGradient(0, -11, 0, 11); p.addColorStop(0, '#8b8371'); p.addColorStop(0.35, '#f2ead6'); p.addColorStop(1, '#6e6757'); c.fillStyle = p; c.beginPath(); c.roundRect(0, -11, 150, 22, 3); c.fill(); c.strokeStyle = 'rgba(90,60,110,.45)'; c.lineWidth = 1.5; for (let i = 14; i < 145; i += 12) { c.beginPath(); c.moveTo(i, -11); c.lineTo(i + 9, 11); c.stroke(); } c.fillStyle = '#1c1a16'; c.beginPath(); c.ellipse(1, 0, 4, 10, 0, 0, 7); c.fill(); c.restore();
      c.fillStyle = '#fff'; c.font = '30px Knewave, Impact, sans-serif'; c.textAlign = 'center'; for (const q of dust) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; c.globalAlpha = Math.max(0, q.t * 2); c.beginPath(); c.arc(q.x, q.y, 1.8, 0, 7); c.fill(); } dust = dust.filter((q) => q.t > 0); c.globalAlpha = 1;
      c.fillText('Zieh die Line entlang', W / 2, b.y - h / 2 - 48); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(b.x, b.y - h / 2 - 32, b.w, 5); c.fillStyle = '#fff'; c.fillRect(b.x, b.y - h / 2 - 32, b.w * Math.max(0, s.pull.left / R.pullSecs), 5); return;
    }
    if (swipe && swipe.pull) swipe = null;
    const trace = swipe ? swipe.p : ghost && ghost.p; if (ghost) { ghost.t -= dt; if (ghost.t <= 0) ghost = null; }
    if (trace && trace.length > 1) { c.lineCap = c.lineJoin = 'round'; for (let i = 1; i < trace.length; i++) { c.globalAlpha = (swipe ? 0.75 : ghost ? ghost.t * 2 : 0) * i / trace.length; c.strokeStyle = '#fff'; c.lineWidth = 1 + 5 * i / trace.length; c.beginPath(); c.moveTo(trace[i - 1].x, trace[i - 1].y); c.lineTo(trace[i].x, trace[i].y); c.stroke(); } c.globalAlpha = 1; }
    const a = aim || (swipe && s.hour === 1 ? read(swipe) : null);   // Zielhilfe nur in der ersten Stunde
    if (a && !s.shot) { const q = ST.toScreen(a.x, a.y, -E.GOAL.dist); ring(q.x, q.y, 11, 0.95); ring(q.x, q.y, 2, 0.95); }
    const b = aim || (swipe && read(swipe)); if (b && !s.shot && s.wait <= 0) { const q = ST.toScreen(0, E.BALL, 0), name = E.STYLES[b.style && b.style !== 'schuss' ? b.style : Math.abs(b.bend) > 0.4 ? 'effet' : 'schuss'].name; c.font = '26px Knewave, Impact, sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = '#0d0d0d'; c.lineJoin = 'round'; c.strokeText(name, q.x, q.y + 74); c.fillStyle = '#ffd400'; c.fillText(name, q.x, q.y + 74); }
  }

  function frame(now) {
    requestAnimationFrame(frame); const raw = now - last, dt = Math.min(0.05, raw / 1000 || 0); last = now; if (mode === 'paused') { if (redraw && ready) { redraw = false; ST.render(0, t, game && game.state, 0, true, 1); } return; }
    t += dt; const s = game && game.state; slowT = Math.max(0, slowT - dt); const bpm = s ? Math.min(150, 122 + s.hour * 3) * (1 + (s.tempo - 1) * 0.35) : 122; beat += dt * bpm / 60;
    if (mode === 'play') {
      ramp = Math.min(1, ramp + dt * 1.6); acc += dt * ramp * (S.data.calm ? 1 : slowT > 0 ? 0.3 : s.shot && s.dist > 25 && s.shot.u > 0.8 ? 0.5 : 1); while (acc >= 1 / 120 && mode === 'play') { acc -= 1 / 120; tell(game.step(1 / 120)); }
      hud(); if (mode === 'play') SND.music(beat, bpm, s.hour, s); if (s.body < 30 && !s.pull && (heart -= dt) <= 0) { heart = 0.55 + s.body / 60; SND.play('herz'); }
    }
    if (mode === 'end') endT += dt;
    if (mode === 'menu' && menuBeat) SND.music(beat, bpm, 1, null);
    if (mode === 'menu' && $('menu').hidden && $('gate').hidden) return;   // hinter Shop, Rangliste und Regeln wird nichts gezeichnet
    const dim = mode === 'end' ? Math.max(0.12, 1 - endT * 0.75) : s && s.pull ? 0.5 : 1;
    if (ready) { ST.render(dt, t, s, Math.pow(1 - beat % 1, 3), S.data.calm, dim); if (!document.hidden && raw < 300) ST.watch(raw); }
    overlay(dt);
  }

  /* ---------- Shop ---------- */
  const CATS = [['ball', 'Bälle', ST.BALLS], ['scene', 'Outfits', ST.SCENES], ['trail', 'Spuren', ST.TRAILS], ['goal', 'Torfarbe', ST.GOALS], ['jubel', 'Effekte', ST.JUBEL], ['track', 'Musik', SND.TRACKS]]; let cat = 'ball';
  function tabs(host, list, current, onpick) { host.replaceChildren(...list.map(([id, name]) => { const b = el('button', '', name); b.setAttribute('aria-pressed', id === current); b.onclick = () => { onpick(id); const n = [...host.children][list.findIndex((x) => x[0] === id)]; if (n) n.focus(); }; return b; })); }
  function preview(kind, it) {
    const cv = el('canvas'), q = 240; cv.width = cv.height = q; const g = cv.getContext('2d'); cv.setAttribute('aria-hidden', 'true');
    if (kind !== 'track') ST.preview(kind, it, g, q);
    else { g.fillStyle = '#0b0b0c'; g.beginPath(); g.arc(q / 2, q / 2, q * 0.42, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.09)'; for (let r = 40; r < 100; r += 4) { g.beginPath(); g.arc(q / 2, q / 2, r, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 12; g.beginPath(); g.arc(q / 2, q / 2, 68, -1.2, -0.7); g.moveTo(q / 2 + 68 * Math.cos(1.95), q / 2 + 68 * Math.sin(1.95)); g.arc(q / 2, q / 2, 68, 1.95, 2.45); g.stroke(); g.fillStyle = { hart: '#d9d5cd', acid: '#ffd400', morgen: '#ff8a3c', break: '#4fc46a', trance: '#4ec8ff' }[it.id]; g.beginPath(); g.arc(q / 2, q / 2, 34, 0, 7); g.fill(); g.fillStyle = '#0b0b0c'; g.font = '13px Knewave, Impact'; g.textAlign = 'center'; g.fillText(it.name.toUpperCase(), q / 2, q / 2 - 10, 58); g.beginPath(); g.arc(q / 2, q / 2, 4, 0, 7); g.fill(); }
    return cv;
  }
  function drawShop() {
    const d = S.data; $('purse').textContent = fmt(d.marks) + ' Marken'; tabs($('shoptabs'), CATS, cat, (id) => { cat = id; drawShop(); });
    $('goods').replaceChildren(...CATS.find((x) => x[0] === cat)[2].map((it) => {
      const has = S.has(it), lock = it.level && !has, on = d[cat] === it.id, box = el('div', 'good' + (on ? ' on' : '')), missing = lock ? 1 : it.price - d.marks;
      const b = el('button', !has && missing <= 0 ? 'buy' : '', on ? 'Ausgewählt' : has ? 'Auswählen' : missing <= 0 ? 'Für ' + it.price + ' holen' : lock ? 'Ab Level ' + it.level : 'Noch ' + fmt(missing) + ' Marken'); b.setAttribute('aria-label', it.name + ': ' + b.textContent); b.disabled = on || (!has && missing > 0); b.dataset.id = it.id;
      b.onclick = () => { if (!has) { if (!S.buy(it)) return; SND.wake(); SND.play('mark'); } d[cat] = it.id; S.save(); dress(); SND.play('tipp'); drawShop(); };
      box.append(preview(cat, it), el('strong', '', it.name), el('p', '', it.text), b); return box;
    }));
  }

  /* ---------- Rangliste ---------- */
  let list = 'me', shared = false, ask = 0;
  S.online.ready.then((ok) => { shared = ok; if (ok) { list = 'tag'; S.submit().catch(() => {}); if (!$('board').hidden) drawBoard(); } });
  async function drawBoard() {
    const mine = ++ask; tabs($('boardtabs'), shared ? [['tag', 'Heute'], ['woche', 'Woche'], ['alle', 'Für immer'], ['me', 'Meine']] : [['me', 'Meine Top 10']], list, (id) => { list = id; drawBoard(); });
    $('boardtabs').hidden = !shared; $('join').hidden = !shared || list === 'me'; if (document.activeElement !== $('nick')) $('nick').value = S.data.nick;
    const note = $('boardnote'); $('ranks').replaceChildren(); note.textContent = 'Wird geladen …'; let rows;
    try { rows = await Promise.race([S.ranks(list), new Promise((_, no) => setTimeout(no, 10000, new Error('zu langsam')))]); } catch (e) { if (mine === ask) note.textContent = 'Die Rangliste antwortet gerade nicht. Deine eigenen Nächte sind gespeichert.'; return; }
    if (mine !== ask) return;
    note.textContent = !rows.length ? (list === 'tag' ? 'Heute war noch niemand hier. Spiel die Nacht des Tages und steh oben.' : list === 'woche' ? 'Diese Woche ist der Cup noch leer.' : 'Noch keine Nacht in dieser Liste.') : list === 'tag' ? 'Nacht des Tages, ' + S.left().day + '. Alle haben dieselben Ziele.' : list === 'woche' ? 'Wochen-Cup, ' + S.left().week + '. ' + E.MODS[S.modOf(S.week())].text : list === 'alle' ? 'Beste Nacht je Person.' : 'Deine zehn besten Nächte auf diesem Gerät.';
    $('ranks').replaceChildren(...rows.map((r, i) => { const place = r.place || i + 1, li = el('li', (r.me ? 'me' : '') + (place < 4 ? ' p' + place : '')), mid = el('div'); mid.append(el('strong', '', r.name + (r.me ? ' (du)' : '')), el('small', '', (r.sub ? r.sub + ' · ' : '') + clock(r.secs) + ' · Serie ' + r.streak)); li.append(el('b', '', String(place)), mid, el('b', '', fmt(r.score))); return li; }));
  }
  $('join').addEventListener('submit', async (e) => { e.preventDefault(); const name = $('nick').value.trim().slice(0, 16); if (!name) { $('nick').focus(); return; } S.data.nick = name; S.save(); try { await S.submit(); await drawBoard(); } catch (x) { $('boardnote').textContent = 'Eintragen hat nicht geklappt. Vielleicht darfst du hier nur zuschauen.'; } });

  /* ---------- Optionen ---------- */
  function drawSettings() {
    $('nick2').value = S.data.nick; $('renamed').textContent = '';
    $('toggles').replaceChildren(...[['music', 'Musik'], ['sound', 'Geräusche'], ['buzz', 'Vibration'], ['calm', 'Weniger Lichteffekte']].map(([key, name]) => { const b = el('button'), paint = () => { b.setAttribute('aria-pressed', S.data[key]); b.replaceChildren(el('span', '', name), el('span', '', S.data[key] ? 'An' : 'Aus')); }; b.onclick = () => { S.data[key] = !S.data[key]; S.save(); paint(); if (!S.data.sound && !S.data.music) SND.stop(); else { SND.wake(); if (key === 'sound') SND.play('mark'); } }; paint(); return b; }));
  }
  $('rename').addEventListener('submit', (e) => { e.preventDefault(); S.data.nick = $('nick2').value.trim().slice(0, 16); S.save(); $('renamed').textContent = S.data.nick ? 'Gespeichert. Unter diesem Namen stehst du in der Rangliste.' : 'Ohne Namen wird nichts mehr eingetragen.'; S.submit().catch(() => {}); });

  /* ---------- Regeln: Zahlen kommen direkt aus der Spiellogik ---------- */
  const EFFECT = { shot: 'Ziele schaukeln', pill: 'Ziele werden größer', coke: 'Bälle fliegen schneller, danach die Line', joint: 'Alles läuft langsamer', speed: 'Alles läuft schneller, danach die Line', water: 'Gibt dem Körper ' + R.bodyWater + ' zurück' };
  const PATHS = { schuss: 'M20 74L120 18', effet: 'M20 74Q40 10 120 18', vollspann: 'M20 74L120 30', heber: 'M20 74Q72 -44 120 30', flatter: 'M20 74C50 74 30 44 62 48S84 14 120 18', aufsetzer: 'M20 66Q44 40 66 74Q86 20 120 24' };
  function drawRules() {
    $('styles').replaceChildren(...Object.entries(E.STYLES).map(([k, st]) => { const d = el('div'), h = el('b', '', st.name); d.innerHTML = '<svg viewBox="0 0 140 84" aria-hidden="true"><path d="M96 46V6H134V46" fill="none" stroke="#cbbfce" stroke-width="3"/><path d="' + PATHS[k] + '" fill="none" stroke="#ffd400" stroke-width="' + (k === 'vollspann' ? 7 : 3.5) + '" stroke-linecap="round"' + (k === 'heber' ? ' stroke-dasharray="2 8"' : '') + '/><circle cx="20" cy="74" r="7" fill="#fff"/></svg>'; d.append(h); if (st.bonus) h.append(el('i', '', '+' + st.bonus)); d.append(el('p', '', st.how + (st.wall ? ' Bonus nur, wenn jemand im Weg steht.' : ''))); return d; }));
    $('kinds').replaceChildren(...Object.keys(E.KINDS).flatMap((k) => { const dt = el('dt'); dt.append(el('strong', '', E.KINDS[k].name), ': ' + EFFECT[k]); return [dt, el('dd', '', String(E.KINDS[k].points))]; }));
    $('points').replaceChildren(...[['Volltreffer in die Mitte', 'mal 2'], ['Andere Schussart als beim letzten Treffer', '+' + R.swapBonus], ['Aufsetzer durch die Beine', '+' + R.tunnelBonus], ['Am Chef vorbei', '+' + R.bossBonus], ['Aus 20 Metern', '+' + E.DISTS[20].bonus], ['Aus 25 Metern', '+' + E.DISTS[25].bonus], ['Fernschuss aus 35 Metern', '+' + E.DISTS[35].bonus], ['Fernschuss aus 50 Metern', '+' + E.DISTS[50].bonus], ['Line durchgezogen', '+' + R.pullBonus]].flatMap(([a, b]) => [el('dt', '', a), el('dd', '', b)]));
    $('multis').replaceChildren(...Array.from({ length: R.maxMulti }, (_, i) => { const d = el('div'), b = el('i', '', '×' + (i + 1)); b.style.height = 28 + i * 11 + 'px'; d.append(b, el('span', '', String(i * R.streakPerMulti))); return d; }));
    $('multitext').textContent = 'Unten steht die nötige Serie. Alle ' + R.streakPerMulti + ' Treffer steigt der Multiplikator und in der Latte füllt sich ein Feld mehr. Ein Fehlschuss beendet die Serie: zurück auf ×1.';
    $('energytext').textContent = 'Der Rausch fällt ständig. Ist er weg, bist du nüchtern und das Licht geht an. Jedes Mittel kostet dafür Körper, mehrere gleichzeitig noch mehr. Ist der Körper leer, kommt der Absturz. Nach Kokain und Speed fällt der Rausch eine Weile schneller. Alle ' + R.hitsPerHour + ' Treffer vergeht eine Stunde: kleinere, schnellere Ziele und mehr Hindernisse. Einmal je Stunde kommt ein Fernschuss ohne Hindernisse, der den Rausch kräftig füllt. Ab 1 Uhr steht am Ende jeder Stunde der Chef im Weg.';
  }

  document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(b.dataset.go); });
  $('adult').onclick = () => { S.data.adult = true; S.save(); go('menu'); };
  $('minor').onclick = () => { const k = $('gate').querySelector('.card'); k.replaceChildren(el('h2', '', 'Kein Einlass'), el('p', '', 'Dieses Spiel ist erst ab 18. Bis dann.')); };
  $('play').onclick = () => start(S.data.mode); $('again').onclick = () => start(day ? 'tag' : cup ? 'woche' : '');
  $('pause').onclick = pause; $('resume').onclick = resume; $('quit').onclick = () => { show(null); finish(true); };

  // Betonstruktur für alle Seiten, einmal gerechnet
  { const k = el('canvas'), q = k.getContext('2d'); k.width = k.height = 220; for (let i = 0; i < 5200; i++) { const d = Math.random(); q.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${d * 0.05})` : `rgba(0,0,0,${d * 0.2})`; q.fillRect(Math.random() * 220, Math.random() * 220, 1 + d * 2, 1 + d); } document.documentElement.style.setProperty('--beton', 'url(' + k.toDataURL() + ')'); }
  resize();
  const boot = () => {
    try { ST.init($('stage')); ready = true; } catch (e) { console.error(e); $('play').disabled = true; }
    go('menu'); if (!ready) $('modetext').textContent = 'Das Bild lässt sich hier nicht zeichnen. Bitte einen anderen Browser probieren.';
    requestAnimationFrame(frame);
  };
  (document.fonts ? Promise.race([Promise.all(['20px Knewave', '800 20px "Barlow Condensed"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve()).catch(() => {}).then(boot);
}
