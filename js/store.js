/* TORRAUSCH – Spielstand, Shop, Aufgaben und Ranglisten.
   Der Spielstand liegt im Browser (localStorage). Die gemeinsame Rangliste läuft nur dort,
   wo die Seite eine Datenbank angeboten bekommt; überall sonst gibt es die lokale Liste. */
(function (root) {
  'use strict';
  const KEY = 'torrausch.v2';
  const fresh = () => ({
    adult: false, marks: 0, owned: ['klassik', 'keller', 'hart'], ball: 'klassik', scene: 'keller', track: 'hart',
    best: 0, bestStreak: 0, bestTime: 0, bestHour: 0, curls: 0, runs: 0, hits: 0, bulls: 0, waters: 0, dailies: 0, done: [],
    top: [], day: '', dayBest: 0, dayStreak: 0, dayTime: 0, nick: '',
    sound: true, buzz: true, calm: !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches),
  });
  let data = fresh();
  try { data = Object.assign(data, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ohne Speicher spielbar */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* s. o. */ } };

  const TASKS = [
    { id: 't1', text: 'Triff 10 Ziele in Serie', key: 'bestStreak', goal: 10, pay: 20 },
    { id: 't2', text: 'Halte 60 Sekunden durch', key: 'bestTime', goal: 60, pay: 25 },
    { id: 't3', text: 'Schneide 10 Bälle am Hindernis vorbei', key: 'curls', goal: 10, pay: 40 },
    { id: 't4', text: 'Spiele an 3 Tagen die Nacht des Tages', key: 'dailies', goal: 3, pay: 40 },
    { id: 't5', text: 'Triff 50-mal Wasser', key: 'waters', goal: 50, pay: 50 },
    { id: 't6', text: 'Bleib bis 6 Uhr', key: 'bestHour', goal: 8, pay: 60 },
    { id: 't7', text: 'Triff 30 Ziele in Serie', key: 'bestStreak', goal: 30, pay: 80 },
    { id: 't8', text: 'Triff insgesamt 1.000 Ziele', key: 'hits', goal: 1000, pay: 120 },
  ];

  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const reward = (s) => s.hits + s.bulls + 2 * (s.hour - 1);

  function finish(s, extra) {
    const secs = Math.floor(s.time), record = s.score > data.best;
    let marks = reward(s);
    data.runs++; data.hits += s.hits; data.bulls += s.bulls; data.waters += s.taken.water; data.curls += extra.curls;
    data.best = Math.max(data.best, s.score);
    data.bestStreak = Math.max(data.bestStreak, s.bestStreak);
    data.bestTime = Math.max(data.bestTime, secs);
    data.bestHour = Math.max(data.bestHour, s.hour);
    if (extra.day) {
      if (data.day !== extra.day) { data.day = extra.day; data.dayBest = 0; data.dayStreak = 0; data.dayTime = 0; data.dailies++; }
      if (s.score >= data.dayBest) { data.dayBest = s.score; data.dayStreak = s.bestStreak; data.dayTime = secs; }
    }
    if (s.score) {
      data.top.push({ score: s.score, streak: s.bestStreak, secs, at: today(), daily: !!extra.day });
      data.top.sort((a, b) => b.score - a.score); data.top.length = Math.min(10, data.top.length);
    }
    const tasks = TASKS.filter((t) => !data.done.includes(t.id) && data[t.key] >= t.goal);
    for (const t of tasks) { data.done.push(t.id); marks += t.pay; }
    data.marks += marks; save();
    return { marks, record, tasks };
  }
  function buy(item) {
    if (data.owned.includes(item.id) || data.marks < item.price) return false;
    data.marks -= item.price; data.owned.push(item.id); save(); return true;
  }

  /* Gemeinsame Rangliste: ein Eintrag je Person unter nights/<id>. */
  const online = { db: null, id: null, ready: null };
  online.ready = (async () => {
    if (!root.claude || !root.claude.use) return false;
    const [db, user] = await Promise.all([root.claude.use('db'), root.claude.use('user')]);
    if (!db || !user) return false;
    const id = await user.id();
    if (!id) return false;
    online.db = db; online.id = id; return true;
  })().catch(() => false);

  const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  let queue = Promise.resolve();
  function submit() {   // nur mit selbst gewähltem Namen; immer nacheinander, nie parallel
    queue = queue.catch(() => {}).then(async () => {
      if (!data.nick || !(await online.ready)) return false;
      const ref = online.db.doc('nights/' + online.id), snap = await ref.get();
      const old = snap.exists ? snap.data() : {};
      const next = { name: data.nick, score: num(old.score), streak: num(old.streak), secs: num(old.secs), day: old.day || '', dayScore: num(old.dayScore), dayStreak: num(old.dayStreak), daySecs: num(old.daySecs) };
      const top = data.top[0];
      if (top && top.score > next.score) { next.score = top.score; next.streak = top.streak; next.secs = top.secs; }
      if (data.day && (data.day > next.day || (data.day === next.day && data.dayBest > next.dayScore))) { next.day = data.day; next.dayScore = data.dayBest; next.dayStreak = data.dayStreak; next.daySecs = data.dayTime; }
      if (Object.keys(next).some((k) => next[k] !== old[k])) await ref.set(next);
      return true;
    });
    return queue;
  }
  async function ranks(kind) {
    if (kind === 'me') return data.top.map((r) => ({ name: r.daily ? 'Nacht des Tages' : 'Freie Nacht', score: r.score, streak: r.streak, secs: r.secs, sub: r.at.split('-').reverse().join('.') }));
    const col = online.db.collection('nights'), day = today();
    const snap = await (kind === 'day' ? col.where('day', '==', day).limit(200) : col.orderBy('score', 'desc').limit(50)).get();
    const rows = snap.docs.map((d) => { const v = d.data() || {}; const dy = kind === 'day'; return { name: String(v.name || 'Unbekannt').slice(0, 16), me: d.id === online.id, score: num(dy ? v.dayScore : v.score), streak: num(dy ? v.dayStreak : v.streak), secs: num(dy ? v.daySecs : v.secs) }; });
    return rows.filter((r) => r.score).sort((a, b) => b.score - a.score).slice(0, 50);
  }

  root.TR_STORE = { get data() { return data; }, save, TASKS, finish, buy, today, online, submit, ranks };
})(globalThis);
