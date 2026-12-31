/* TORRAUSCH – Techno und Geräusche, komplett im Browser erzeugt. Substanzen verändern den Klang. */
(function (root) {
  'use strict';
  const TRACKS = [
    { id: 'hart', name: 'Warehouse', text: 'Kick, Bass, sonst nichts.', price: 0, root: 43.6, drive: 1, acid: 5, pad: 9 },
    { id: 'acid', name: 'Acid Keller', text: 'Eine 303 verliert die Nerven.', price: 120, root: 41.2, drive: 0.7, acid: 1, pad: 9 },
    { id: 'morgen', name: 'Closing Set', text: 'Flächen für die letzte Stunde.', price: 260, root: 48.9, drive: 0.5, acid: 6, pad: 1 },
  ];
  let ac = null, bus, filter, master, noiseBuf, shaper, sniff = null, step = -1, fx = null, sixteenth = 0.12;
  const data = () => root.TR_STORE.data, on = () => ac && data().sound;

  function wake() {
    if (!data().sound) return;
    try {
      if (!ac) {
        ac = new (root.AudioContext || root.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.55; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(master); master.connect(ac.destination);
        filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 18000; filter.connect(comp); bus = ac.createGain(); bus.connect(filter);
        shaper = ac.createWaveShaper(); shaper.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 3.2)); shaper.connect(bus);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        fx = ac.createGain(); fx.connect(comp);
      }
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch (e) { ac = null; }
  }
  function tone(type, f0, f1, len, vol, t, to, det) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; if (det) o.detune.value = det; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g); g.connect(to || fx); o.start(t); o.stop(t + len + 0.02); return g;
  }
  function hiss(type, freq, q, len, vol, t, to) {
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); n.connect(f); f.connect(g); g.connect(to || fx); n.start(t, Math.random() * 0.4); n.stop(t + len + 0.02);
  }
  const ACID = [0, 0, 12, 0, 3, 0, 0, 10, 0, 15, 0, 0, 7, 0, 3, 12];
  function voice(i, t, hour, tr, det) {
    const q = i % 16, bar = i >> 4;
    if (q % 4 === 0) { tone('sine', 165, tr.root, 0.3, 1.0 * (0.7 + tr.drive * 0.3), t, tr.drive > 0.6 ? shaper : bus); hiss('highpass', 3000, 0.5, 0.015, 0.2, t, bus); }
    else tone('sawtooth', tr.root * (bar % 4 === 3 ? 1.19 : 1), tr.root * 0.96, 0.13, 0.15, t, bus, det);
    if (q % 4 === 2) hiss('highpass', 8200, 0.7, 0.075, 0.24, t, bus);
    if (hour > 1 && q % 2 === 1) hiss('highpass', 10500, 0.7, 0.025, 0.09, t, bus);
    if (hour > 2 && q % 8 === 4) hiss('bandpass', 1700, 0.9, 0.13, 0.4, t, bus);
    if (hour >= tr.acid && (ACID[q] || q % 5 === 0)) {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), fr = tr.root * 4 * Math.pow(2, ACID[(q + bar * 3) % 16] / 12); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = det; f.type = 'lowpass'; f.Q.value = 15;
      const top = 500 + 1500 * (0.5 + 0.5 * Math.sin(i * 0.045)); f.frequency.setValueAtTime(top * 2, t); f.frequency.exponentialRampToValueAtTime(top * 0.35, t + 0.12); g.gain.setValueAtTime(0.13, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.17);
    }
    if (hour >= tr.pad && q === 0) for (const k of [0, 3, 7, 10]) { const f = tr.root * 4 * Math.pow(2, (k + [0, -4, 3, -2][bar % 4]) / 12); const o = ac.createOscillator(), g = ac.createGain(), l = sixteenth * 16; o.type = 'triangle'; o.frequency.value = f; o.detune.value = det + k; g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.055, t + l * 0.4); g.gain.linearRampToValueAtTime(0.001, t + l * 1.05); o.connect(g); g.connect(bus); o.start(t); o.stop(t + l * 1.1); }
  }
  /* beat läuft im Spiel, der Klang wird ein kleines Stück vorausgeplant */
  function music(beat, bpm, hour, s) {
    if (!on() || ac.state !== 'running') return;
    const bps = bpm / 60, tr = TRACKS.find((x) => x.id === data().track) || TRACKS[0]; sixteenth = 0.25 / bps;
    const cut = s ? 18000 * Math.pow(0.07, s.fx.joint) * Math.pow(0.35, s.crash) * (s.body < 30 ? Math.pow(0.1, 1 - s.body / 30) : 1) : 420; filter.frequency.setTargetAtTime(s && s.pull ? 300 : Math.max(160, cut), ac.currentTime, 0.12);
    const det = s ? Math.sin(s.time * 1.7) * 55 * s.fx.shot : 0, end = Math.floor((beat + 0.13 * bps) * 4); if (step > end + 2 || step < end - 8) step = end - 1;
    while (step < end) { step++; const t = ac.currentTime + (step / 4 - beat) / bps + 0.02; if (t >= ac.currentTime) voice(step, t, hour, tr, det); }
  }
  const play = {
    kick(p) { const t = ac.currentTime; tone('sine', 190 + p * 70, 55, 0.12, 0.8, t); hiss('lowpass', 1800, 0.5, 0.06, 0.6, t); },
    shot() { const t = ac.currentTime; for (const f of [2300, 3170, 4400, 5900]) tone('sine', f, f * 0.99, 0.3 + Math.random() * 0.25, 0.1, t + Math.random() * 0.03); hiss('highpass', 4500, 0.6, 0.25, 0.35, t); },
    pill() { const t = ac.currentTime; hiss('bandpass', 2600, 2, 0.06, 0.6, t); tone('sine', 660, 1320, 0.5, 0.16, t + 0.03); tone('sine', 990, 1980, 0.6, 0.09, t + 0.08); },
    coke() { const t = ac.currentTime; tone('triangle', 1250, 1210, 0.35, 0.2, t); hiss('highpass', 6000, 0.7, 0.3, 0.3, t); },
    speed() { const t = ac.currentTime; hiss('bandpass', 3400, 1, 0.12, 0.6, t); for (let i = 0; i < 4; i++) tone('square', 440 + i * 160, 460 + i * 160, 0.05, 0.05, t + i * 0.045); },
    joint() { const t = ac.currentTime; hiss('bandpass', 900, 0.8, 0.7, 0.5, t); for (let i = 0; i < 7; i++) hiss('highpass', 5000, 2, 0.02, 0.4, t + Math.random() * 0.5); },
    water() { const t = ac.currentTime; for (let i = 0; i < 4; i++) tone('sine', 260 + i * 70, 520 + i * 90, 0.09, 0.3, t + i * 0.085); },
    netz() { hiss('bandpass', 1300, 0.7, 0.22, 0.4, ac.currentTime); }, pfosten() { const t = ac.currentTime; for (const f of [410, 1130, 1870]) tone('sine', f, f * 0.995, 0.7, 0.22, t); },
    dumpf() { const t = ac.currentTime; tone('sine', 120, 45, 0.2, 0.8, t); hiss('lowpass', 600, 0.7, 0.1, 0.5, t); }, vorbei() { hiss('bandpass', 700, 0.8, 0.3, 0.25, ac.currentTime); },
    hour() { const t = ac.currentTime; hiss('bandpass', 2400, 0.6, 1.2, 0.22, t); tone('sawtooth', 110, 440, 0.7, 0.07, t); }, mark() { const t = ac.currentTime; tone('sine', 880, 880, 0.12, 0.2, t); tone('sine', 1320, 1320, 0.25, 0.2, t + 0.08); },
    absturz() { const t = ac.currentTime; tone('sine', 5200, 5150, 3.2, 0.08, t); tone('sine', 60, 40, 0.18, 0.9, t + 0.25); tone('sine', 55, 38, 0.18, 0.7, t + 0.5); tone('sine', 60, 40, 0.18, 0.6, t + 1.4); tone('sine', 55, 38, 0.18, 0.4, t + 1.65); }, nuechtern() { const t = ac.currentTime; hiss('bandpass', 1800, 6, 0.5, 0.4, t); tone('sawtooth', 100, 100, 1.4, 0.03, t + 0.4); },
  };
  function pullSound(active) {
    if (active && on() && !sniff) { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; n.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(1500, ac.currentTime); f.frequency.linearRampToValueAtTime(3600, ac.currentTime + 1.2); f.Q.value = 1.4; g.gain.setValueAtTime(0.001, ac.currentTime); g.gain.linearRampToValueAtTime(0.5, ac.currentTime + 0.08); n.connect(f); f.connect(g); g.connect(fx); n.start(); sniff = [n, g]; }
    if (!active && sniff) { const [n, g] = sniff; sniff = null; g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.04); n.stop(ac.currentTime + 0.25); }
  }
  root.TR_SOUND = { TRACKS, wake, music, pull: pullSound, stop() { pullSound(false); if (ac) ac.suspend().catch(() => {}); }, play(n, a) { if (on() && play[n]) try { play[n](a); } catch (e) { /* Ton ist nie spielentscheidend */ } } };
})(globalThis);
