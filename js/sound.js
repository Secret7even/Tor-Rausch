/* TOR-RAUSCH – Techno und Geräusche, komplett im Browser erzeugt. Substanzen verändern den Klang. */
(function (root) {
  'use strict';
  const TRACKS = [
    { id: 'hart', name: 'Warehouse', text: 'Kick, Bass, sonst nichts.', price: 0, root: 43.6, drive: 1, acid: 5, pad: 9 },
    { id: 'acid', name: 'Acid Keller', text: 'Eine 303 verliert die Nerven.', price: 120, root: 41.2, drive: 0.7, acid: 1, pad: 9 },
    { id: 'morgen', name: 'Closing Set', text: 'Flächen für die letzte Stunde.', price: 260, root: 48.9, drive: 0.5, acid: 6, pad: 1 },
    { id: 'break', name: 'Hinterhof Breaks', text: 'Gebrochene Beats, tiefer Bass.', price: 300, root: 36.7, drive: 0.8, acid: 7, pad: 4, broken: 1 },
    { id: 'trance', name: 'Hände hoch', text: 'Arpeggio bis unter die Decke.', level: 5, root: 46.2, drive: 0.6, acid: 9, pad: 3, arp: 2 },
  ];
  let ac = null, bus, pump, filter, master, noiseBuf, shaper, sniff = null, step = -1, fx = null, sixteenth = 0.12;
  const data = () => root.TR_STORE.data, on = () => ac && data().sound;

  function wake() {
    if (!data().sound && !data().music) return;
    try {
      if (!ac) {
        ac = new (root.AudioContext || root.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.55; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(master); master.connect(ac.destination);
        filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 18000; filter.connect(comp); bus = ac.createGain(); bus.connect(filter); pump = ac.createGain(); pump.connect(bus);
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
  const ARP = [0, 7, 12, 15, 12, 7, 3, 10], ROOTS = [0, 0, -4, 3];
  let hush = -1, energy = 1;   // hush: bis zu diesem Schritt schweigt die Kick (nach einem Fehlschuss)
  /* lv = Energie: 1 ist nur Kick und Bass, jede Multiplikatorstufe und Stunde bringt eine weitere Schicht */
  function voice(i, t, lv, tr, det) {
    const q = i % 16, bar = i >> 4, fill = bar % 8 === 7 && q > 11, quiet = i < hush, hit = tr.broken ? q === 0 || q === 10 || (bar % 2 && q === 7) : q % 4 === 0;
    if (hit && !quiet && !fill) { tone('sine', 165, tr.root, 0.3, 1.0 * (0.7 + tr.drive * 0.3), t, tr.drive > 0.6 ? shaper : bus); hiss('highpass', 3000, 0.5, 0.015, 0.2, t, bus); pump.gain.cancelScheduledValues(t); pump.gain.setValueAtTime(0.25, t); pump.gain.linearRampToValueAtTime(1, t + sixteenth * 3); }
    else if (!hit && !fill) tone('sawtooth', tr.root * (bar % 4 === 3 ? 1.19 : 1), tr.root * 0.96, 0.13, quiet ? 0.08 : 0.16, t, pump, det);
    if (q % 4 === 2) hiss('highpass', 8200, 0.7, 0.075, quiet ? 0.1 : 0.24, t, bus);
    if (lv >= 2 && q % 2 === 1) hiss('highpass', 10500, 0.7, 0.025, 0.1, t, bus);
    if ((lv >= 2.5 || tr.broken) && (q === 4 || q === 12) && !quiet) { hiss('bandpass', 1700, 0.9, 0.13, 0.45, t, bus); if (tr.broken) tone('triangle', 210, 140, 0.1, 0.35, t, bus); }
    if (fill) hiss('bandpass', 1500 + q * 130, 0.9, 0.07, 0.16 + (q - 11) * 0.08, t, bus);   // Wirbel vor dem nächsten Achter
    if (bar % 8 === 0 && q === 0 && lv >= 3) hiss('highpass', 5200, 0.4, 1.1, 0.2, t, bus);
    if (lv >= 5 && q % 4 === 0) hiss('highpass', 6800, 1.2, 0.16, 0.1, t, bus);
    if (lv >= tr.acid && (ACID[q] || q % 5 === 0)) {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), fr = tr.root * 4 * Math.pow(2, ACID[(q + bar * 3) % 16] / 12); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = det; f.type = 'lowpass'; f.Q.value = 15;
      const top = (400 + 180 * Math.min(8, lv)) * (0.6 + 0.5 * Math.sin(i * 0.045)) + 300; f.frequency.setValueAtTime(top * 2, t); f.frequency.exponentialRampToValueAtTime(top * 0.35, t + 0.12); g.gain.setValueAtTime(0.13, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(f); f.connect(g); g.connect(pump); o.start(t); o.stop(t + 0.17);
    }
    if (lv >= (tr.arp || 6)) { const n = tr.root * 8 * Math.pow(2, (ARP[(q + (tr.arp ? 0 : bar)) % 8] + ROOTS[(bar >> 1) % 4]) / 12); if (tr.arp || q % 4 !== 1) { tone('sawtooth', n, n, 0.11, 0.05, t, pump, det + 6); tone('square', n, n, 0.09, 0.022, t + sixteenth * 3, pump, det - 6); } }
    if (lv >= tr.pad && q === 0) for (const k of [0, 3, 7, 10]) { const f = tr.root * 4 * Math.pow(2, (k + [0, -4, 3, -2][bar % 4]) / 12); const o = ac.createOscillator(), g = ac.createGain(), l = sixteenth * 16; o.type = 'triangle'; o.frequency.value = f; o.detune.value = det + k; g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.055, t + l * 0.4); g.gain.linearRampToValueAtTime(0.001, t + l * 1.05); o.connect(g); g.connect(pump); o.start(t); o.stop(t + l * 1.1); }
  }
  /* beat läuft im Spiel, der Klang wird ein kleines Stück vorausgeplant. Ohne s (Menü) hört man den Club durch die Wand. */
  function music(beat, bpm, hour, s) {
    if (!ac || !data().music || ac.state !== 'running') return;
    const bps = bpm / 60, tr = TRACKS.find((x) => x.id === data().track) || TRACKS[0]; sixteenth = 0.25 / bps; energy = s ? s.multi + (hour - 1) * 0.6 : 4;
    const cut = s ? 18000 * Math.pow(0.07, s.fx.joint) * Math.pow(0.35, s.crash) * (s.body < 30 ? Math.pow(0.1, 1 - s.body / 30) : 1) : 420; filter.frequency.setTargetAtTime(s && s.pull ? 300 : Math.max(160, cut), ac.currentTime, 0.12); bus.gain.setTargetAtTime(s ? 1 : 0.35, ac.currentTime, 0.15);
    const det = s ? Math.sin(s.time * 1.7) * 55 * s.fx.shot : 0, end = Math.floor((beat + 0.13 * bps) * 4); if (step > end + 2 || step < end - 8) { step = end - 1; hush = -1; }
    while (step < end) { step++; const t = ac.currentTime + (step / 4 - beat) / bps + 0.02; if (t >= ac.currentTime) voice(step, t, energy, tr, det); }
  }
  const crowdCry = (t, len, vol) => { for (const [f, q] of [[620, 2.5], [1150, 2], [2100, 1.6]]) { const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; n.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f * 0.8, t); b.frequency.linearRampToValueAtTime(f * 1.25, t + len * 0.4); b.frequency.linearRampToValueAtTime(f * 0.85, t + len); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.25); g.gain.linearRampToValueAtTime(0.001, t + len); n.connect(b); b.connect(g); g.connect(fx); n.start(t, Math.random() * 0.5); n.stop(t + len + 0.05); } };
  const play = {
    kick(p) { const t = ac.currentTime; tone('sine', 190 + p * 70, 55, 0.12, 0.8, t); hiss('lowpass', 1800, 0.5, 0.06, 0.6, t); },
    vollspann() { const t = ac.currentTime; tone('sine', 320, 42, 0.18, 1, t); hiss('lowpass', 2600, 0.5, 0.09, 0.9, t); hiss('bandpass', 3200, 0.8, 0.3, 0.35, t + 0.02); },
    heber() { const t = ac.currentTime; tone('sine', 150, 70, 0.1, 0.5, t); tone('sine', 300, 760, 0.55, 0.07, t + 0.03); tone('sine', 760, 340, 0.45, 0.06, t + 0.56); },
    effet() { const t = ac.currentTime; tone('sine', 200, 55, 0.12, 0.7, t); for (let i = 0; i < 5; i++) hiss('bandpass', 900 + i * 260, 3, 0.1, 0.3, t + i * 0.07); },
    flatter() { const t = ac.currentTime; tone('sine', 200, 55, 0.12, 0.7, t); for (let i = 0; i < 9; i++) hiss('bandpass', i % 2 ? 1900 : 1100, 4, 0.05, 0.35, t + i * 0.07); },
    aufsetzer() { const t = ac.currentTime; tone('sine', 170, 55, 0.1, 0.7, t); tone('sine', 240, 70, 0.12, 0.7, t + 0.48); hiss('lowpass', 1400, 0.6, 0.05, 0.4, t + 0.48); },
    jubel(big) { crowdCry(ac.currentTime, big ? 1.7 : 1, big ? 0.34 : 0.2); }, raunen() { crowdCry(ac.currentTime, 0.7, 0.09); },
    hoch(m) { const t = ac.currentTime; hiss('highpass', 4200, 0.4, 0.9, 0.3, t); for (const k of [0, 4, 7]) tone('sawtooth', 220 * Math.pow(2, (k + m) / 12), 440 * Math.pow(2, (k + m) / 12), 0.35, 0.06, t); },
    bruch() { const t = ac.currentTime; hush = step + 9; tone('sawtooth', 420, 40, 0.5, 0.1, t); hiss('lowpass', 900, 0.8, 0.4, 0.3, t); },
    chef() { const t = ac.currentTime; for (let i = 0; i < 3; i++) { tone('sawtooth', 73, 69, 0.3, 0.2, t + i * 0.24); tone('sawtooth', 110, 104, 0.3, 0.12, t + i * 0.24); } },
    level() { const t = ac.currentTime; [0, 4, 7, 12, 16].forEach((k, i) => tone('triangle', 440 * Math.pow(2, k / 12), 440 * Math.pow(2, k / 12), 0.5, 0.16, t + i * 0.09)); crowdCry(t + 0.2, 1.6, 0.3); },
    herz() { const t = ac.currentTime; tone('sine', 62, 40, 0.16, 0.7, t); tone('sine', 56, 38, 0.16, 0.45, t + 0.2); }, tipp() { tone('triangle', 620, 760, 0.05, 0.1, ac.currentTime); },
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
