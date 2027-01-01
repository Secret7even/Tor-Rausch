/* TOR-RAUSCH – Spielstand, Shop, Aufgaben und Ranglisten.
   Der Spielstand liegt im Browser (localStorage). Die gemeinsame Rangliste läuft auf der Webseite über Supabase
   (rangliste.sql), als Claude-Artifact über dessen Datenbank; ohne Netz gibt es nur die lokale Liste. */
(function (root) {
  'use strict';
  const KEY = 'torrausch.v2';
  const fresh = () => ({
    adult: false, marks: 0, owned: ['klassik', 'keller', 'hart', 'rausch', 'konfetti'], ball: 'klassik', scene: 'keller', track: 'hart', trail: 'rausch', goal: 'rausch', jubel: 'konfetti',
    best: 0, bestStreak: 0, bestTime: 0, bestHour: 0, curls: 0, runs: 0, hits: 0, bulls: 0, waters: 0, dailies: 0, done: [],
    top: [], day: '', dayBest: 0, dayStreak: 0, dayTime: 0, nick: '', week: '', weekBest: 0, weekStreak: 0, weekTime: 0, weeklies: 0, bosses: 0, tunnels: 0, kinds: 0,
    key: '', sent: {}, daily: { day: '', got: {}, done: [] },
    mode: '', music: true, sound: true, buzz: true, calm: !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches),
  });
  let data = fresh();
  try { const old = JSON.parse(localStorage.getItem(KEY) || '{}'); data = Object.assign(data, old); if (old.sound === false && old.music === undefined) data.music = false; } catch (e) { /* ohne Speicher spielbar */ }
  for (const id of fresh().owned) if (!data.owned.includes(id)) data.owned.push(id);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* s. o. */ } };

  const TASKS = [
    { id: 't1', text: 'Triff 10 Ziele in Serie', key: 'bestStreak', goal: 10, pay: 20 },
    { id: 't2', text: 'Halte 60 Sekunden durch', key: 'bestTime', goal: 60, pay: 25 },
    { id: 't3', text: 'Schneide 10 Bälle am Hindernis vorbei', key: 'curls', goal: 10, pay: 40 },
    { id: 't4', text: 'Spiele an 3 Tagen die Nacht des Tages', key: 'dailies', goal: 3, pay: 40 },
    { id: 't5', text: 'Triff 50-mal Wasser', key: 'waters', goal: 50, pay: 50 },
    { id: 't6', text: 'Bleib bis 6 Uhr', key: 'bestHour', goal: 8, pay: 60 },
    { id: 't7', text: 'Triff 30 Ziele in Serie', key: 'bestStreak', goal: 30, pay: 80 },
    { id: 't9', text: 'Schieß 10-mal durch die Beine', key: 'tunnels', goal: 10, pay: 60 },
    { id: 't10', text: 'Triff 10-mal am Chef vorbei', key: 'bosses', goal: 10, pay: 80 },
    { id: 't11', text: 'Triff in einer Nacht mit allen 6 Schussarten', key: 'kinds', goal: 6, pay: 70 },
    { id: 't12', text: 'Spiele in 3 Wochen den Wochen-Cup', key: 'weeklies', goal: 3, pay: 60 },
    { id: 't8', text: 'Triff insgesamt 1.000 Ziele', key: 'hits', goal: 1000, pay: 120 },
  ];

  /* Level: ergibt sich nur aus dem, was schon gespielt wurde. Alte Spielstände starten darum nicht bei 1. */
  const LEVELS = [0, 200, 500, 1000, 1700, 2600, 3800, 5300, 7200, 9500];
  const TITLES = ['Warteschlange', 'Stempel drauf', 'Stammgast', 'Gästeliste', 'Backstage', 'VIP', 'Resident', 'Headliner', 'Hausverbot', 'Letzter Gast'];
  const xp = () => data.hits * 10 + data.bulls * 5 + data.runs * 20 + data.done.length * 50;
  const level = () => LEVELS.filter((q) => xp() >= q).length;

  /* Drei Tagesaufgaben, für alle dieselben */
  const DAILY = [
    { id: 'hits', text: 'Triff heute 40 Ziele', goal: 40 }, { id: 'bulls', text: 'Triff heute 15-mal in die Mitte', goal: 15 }, { id: 'heber', text: 'Triff heute mit 5 Hebern', goal: 5 },
    { id: 'flatter', text: 'Triff heute mit 5 Flatterbällen', goal: 5 }, { id: 'aufsetzer', text: 'Triff heute mit 5 Aufsetzern', goal: 5 }, { id: 'effet', text: 'Triff heute 8-mal mit Effet', goal: 8 },
    { id: 'vollspann', text: 'Triff heute 10-mal mit Vollspann', goal: 10 }, { id: 'water', text: 'Trink heute 6 Wasser', goal: 6 }, { id: 'boss', text: 'Triff heute am Chef vorbei', goal: 1 },
  ], DAILYPAY = 15;
  const daily = () => { const d = today(); if (data.daily.day !== d) data.daily = { day: d, got: {}, done: [] }; const n = Math.floor(Date.parse(d) / 864e5); return [0, 1, 2].map((i) => DAILY[(n * 2 + i * 3 + (i === 2 ? n % 2 : 0)) % DAILY.length]); };

  // Tag und Woche gelten für alle nach deutscher Zeit, sonst wären es verschiedene Wettbewerbe
  const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
  function weekOf(day) { const d = new Date(day + 'T12:00:00Z'), wd = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - wd); const y = d.getUTCFullYear(); return y + '-W' + String(Math.ceil(((d - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7)).padStart(2, '0'); }
  const week = () => weekOf(today());
  const modOf = (w) => ['voll', 'weit', 'klein', 'tempo'][(Number(w.slice(0, 4)) * 53 + Number(w.slice(6))) % 4];
  function left() { const [h, m] = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':').map(Number), min = 1440 - h * 60 - m, days = 7 - (new Date(today() + 'T12:00:00Z').getUTCDay() || 7); return { day: min >= 60 ? 'noch ' + Math.floor(min / 60) + ' Std.' : 'noch ' + min + ' Min.', week: days ? 'noch ' + days + (days > 1 ? ' Tage' : ' Tag') : 'endet heute' }; }
  const reward = (s) => s.hits + s.bulls + 2 * (s.hour - 1);

  function finish(s, extra) {
    const secs = Math.floor(s.time), cup = !!extra.week, before = level(), record = !cup && s.score > data.best;
    let marks = reward(s);
    data.runs++; data.hits += s.hits; data.bulls += s.bulls; data.waters += s.taken.water; data.curls += extra.curls;
    if (!cup) data.best = Math.max(data.best, s.score);   // der Cup hat eigene Regeln und eine eigene Liste
    data.bosses += s.bosses; data.tunnels += s.tunnels; data.kinds = Math.max(data.kinds, Object.keys(s.styles).length);
    data.bestStreak = Math.max(data.bestStreak, s.bestStreak);
    data.bestTime = Math.max(data.bestTime, secs);
    data.bestHour = Math.max(data.bestHour, s.hour);
    if (extra.day) {
      if (data.day !== extra.day) { data.day = extra.day; data.dayBest = 0; data.dayStreak = 0; data.dayTime = 0; data.dailies++; }
      if (s.score >= data.dayBest) { data.dayBest = s.score; data.dayStreak = s.bestStreak; data.dayTime = secs; }
    }
    if (cup) {
      if (data.week !== extra.week) { data.week = extra.week; data.weekBest = 0; data.weekStreak = 0; data.weekTime = 0; data.weeklies++; }
      if (s.score >= data.weekBest) { data.weekBest = s.score; data.weekStreak = s.bestStreak; data.weekTime = secs; }
    }
    if (s.score && !cup) {
      data.top.push({ score: s.score, streak: s.bestStreak, secs, at: today(), daily: !!extra.day });
      data.top.sort((a, b) => b.score - a.score); data.top.length = Math.min(10, data.top.length);
    }
    const tasks = TASKS.filter((t) => !data.done.includes(t.id) && data[t.key] >= t.goal);
    for (const t of tasks) { data.done.push(t.id); marks += t.pay; }
    const jobs = daily(), got = data.daily.got, add = { ...s.styles, hits: s.hits, bulls: s.bulls, water: s.taken.water, boss: s.bosses };
    for (const k in add) got[k] = (got[k] || 0) + add[k];
    for (const j of jobs) if (!data.daily.done.includes(j.id) && (got[j.id] || 0) >= j.goal) { data.daily.done.push(j.id); marks += DAILYPAY; tasks.push(j); }
    data.marks += marks; save();
    return { marks, record, tasks, level: level() > before ? level() : 0 };
  }
  const has = (item) => data.owned.includes(item.id) || (item.level && level() >= item.level);
  function buy(item) {
    if (item.level || data.owned.includes(item.id) || data.marks < item.price) return false;
    data.marks -= item.price; data.owned.push(item.id); save(); return true;
  }

  /* ---------- Gemeinsame Ranglisten: ein Eintrag je Person und Liste (alle, tag, woche) ---------- */
  // Der Schlüssel ist öffentlich gedacht: Er darf nur die beiden Funktionen aus rangliste.sql aufrufen.
  const WEB = { url: 'https://sblpjregzgddheprkiie.supabase.co/rest/v1/rpc/', key: 'sb_publishable_NgOP_y6bI4Ui4r2FLpZD0w_MGITQC8_' };
  const online = { db: null, id: null, web: false, ready: null };
  const call = async (fn, body) => { const r = await fetch(WEB.url + fn, { method: 'POST', headers: { apikey: WEB.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(fn + ' ' + r.status); return r.json(); };
  online.ready = (async () => {
    if (!root.claude || !root.claude.use) { online.web = location.protocol === 'https:'; if (online.web && !data.key) { data.key = crypto.randomUUID(); save(); } return online.web; }
    const [db, user] = await Promise.all([root.claude.use('db'), root.claude.use('user')]);
    if (!db || !user) return false;
    const id = await user.id();
    if (!id) return false;
    online.db = db; online.id = id; return true;
  })().catch(() => false);

  const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const mine = () => { const t = data.top[0]; return [['alle', '', t ? t.score : 0, t ? t.streak : 0, t ? t.secs : 0], ['tag', data.day, data.day === today() ? data.dayBest : 0, data.dayStreak, data.dayTime], ['woche', data.week, data.week === week() ? data.weekBest : 0, data.weekStreak, data.weekTime]].filter((q) => q[2]); };
  let queue = Promise.resolve();
  function submit() {   // nur mit selbst gewähltem Namen; immer nacheinander, nie parallel
    queue = queue.catch(() => {}).then(async () => {
      if (!data.nick || !(await online.ready)) return false;
      if (online.web) {
        for (const [art, zeit, p, serie, sek] of mine()) { const sign = [data.nick, zeit, p].join('|'); if (data.sent[art] === sign) continue; await call('torrausch_eintragen', { p_spieler: data.key, p_name: data.nick, p_art: art, p_zeitraum: zeit, p_punkte: p, p_serie: serie, p_sek: sek }); data.sent[art] = sign; save(); }
        return true;
      }
      const ref = online.db.doc('nights/' + online.id), snap = await ref.get(), old = snap.exists ? snap.data() : {}, next = { ...old, name: data.nick };
      for (const [art, zeit, p, serie, sek] of mine()) {
        const [a, b, c, d] = { alle: ['', 'score', 'streak', 'secs'], tag: ['day', 'dayScore', 'dayStreak', 'daySecs'], woche: ['week', 'weekScore', 'weekStreak', 'weekSecs'] }[art];
        if ((a && zeit !== old[a]) || p > num(old[b])) { if (a) next[a] = zeit; next[b] = p; next[c] = serie; next[d] = sek; }
      }
      next.score = num(next.score); if (Object.keys(next).some((k) => next[k] !== old[k])) await ref.set(next);
      return true;
    });
    return queue;
  }
  async function ranks(kind) {
    if (kind === 'me') return data.top.map((r) => ({ name: r.daily ? 'Nacht des Tages' : 'Freie Nacht', score: r.score, streak: r.streak, secs: r.secs, sub: r.at.split('-').reverse().join('.') }));
    if (!(await online.ready)) return [];
    if (online.web) return (await call('torrausch_liste', { p_spieler: data.key, p_art: kind, p_zeitraum: kind === 'tag' ? today() : kind === 'woche' ? week() : '' })).map((r) => ({ place: num(r.platz), name: String(r.name).slice(0, 16), me: !!r.ich, score: num(r.punkte), streak: num(r.serie), secs: num(r.sek) }));
    const col = online.db.collection('nights'), pre = { alle: '', tag: 'day', woche: 'week' }[kind];
    const snap = await (pre ? col.where(pre, '==', kind === 'tag' ? today() : week()).limit(200) : col.orderBy('score', 'desc').limit(50)).get();
    const rows = snap.docs.map((d) => { const v = d.data() || {}, g = (k) => num(v[pre ? pre + k : k.toLowerCase()]); return { name: String(v.name || 'Unbekannt').slice(0, 16), me: d.id === online.id, score: g('Score'), streak: g('Streak'), secs: g('Secs') }; });
    return rows.filter((r) => r.score).sort((a, b) => b.score - a.score).slice(0, 50).map((r, i) => ({ ...r, place: i + 1 }));
  }

  root.TR_STORE = { get data() { return data; }, save, TASKS, LEVELS, TITLES, DAILYPAY, xp, level, daily, has, finish, buy, today, week, modOf, left, online, submit, ranks };
})(globalThis);
