/* TORRAUSCH – Klang, komplett im Browser erzeugt. Die Tonhöhe steigt mit der Serie. */
(function (root) {
  'use strict';
  let ac = null, out = null, beatAt = 0, n = 0;
  const on = () => root.TR_STORE.data.sound && ac;
  const SCALE = [0, 3, 5, 7, 10];
  const pitch = (i) => 220 * Math.pow(2, (SCALE[i % 5] + 12 * Math.floor(i / 5)) / 12);

  function wake() {
    if (!root.TR_STORE.data.sound) return;
    try {
      if (!ac) { ac = new (root.AudioContext || root.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = 0.5; out.connect(g); g.connect(ac.destination); }
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch (e) { ac = null; }
  }
  function tone(type, f0, f1, len, vol, when) {
    const t = when || ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  const play = {
    shot() { tone('square', 500, 1100, 0.07, 0.06); },
    hit(streak, perfect) { const f = pitch(Math.min(19, streak)); tone('triangle', f, f, 0.22, 0.32); if (perfect) tone('sine', f * 2, f * 2, 0.35, 0.2, ac.currentTime + 0.05); },
    miss() { tone('sawtooth', 210, 50, 0.35, 0.22); },
    level() { [0, 2, 4, 7].forEach((k, i) => tone('square', pitch(5 + k), pitch(5 + k), 0.14, 0.09, ac.currentTime + i * 0.07)); },
    over() { [7, 5, 3, 0].forEach((k, i) => tone('triangle', pitch(k), pitch(k) * 0.97, 0.3, 0.25, ac.currentTime + i * 0.14)); },
    buy() { tone('sine', 660, 660, 0.1, 0.25); tone('sine', 990, 990, 0.25, 0.25, ac.currentTime + 0.08); },
  };
  // Grundbeat: wird mit jeder Stufe schneller
  function beat(level) {
    if (!on() || ac.state !== 'running') return;
    const gap = 30 / Math.min(168, 112 + level * 4);
    if (beatAt < ac.currentTime - 0.3) beatAt = ac.currentTime + 0.05;
    while (beatAt < ac.currentTime + 0.12) {
      if (n % 2 === 0) tone('sine', 120, 42, 0.16, 0.42, beatAt); else tone('sawtooth', pitch([0, 0, 3, 1][(n >> 2) % 4]) / 4, 50, 0.12, 0.1, beatAt);
      n++; beatAt += gap;
    }
  }
  root.TR_SOUND = { wake, beat, stop() { if (ac) ac.suspend().catch(() => {}); }, play(name, a, b) { if (on()) try { play[name](a, b); } catch (e) { /* Ton ist nie spielentscheidend */ } } };
})(globalThis);
