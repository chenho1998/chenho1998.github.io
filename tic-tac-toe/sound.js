/*
 * Sound for YOU THINK YOU CAN WIN? — everything is synthesized with the Web
 * Audio API (no audio files). Browsers only allow audio after a user gesture,
 * so nothing plays until the first click or key press.
 *
 * window.SFX: unlock, click, place(isHuman), invalid, popup, whoosh, lose,
 *             draw, siren, loser, setLevel(n), setSfx(on), setMusic(on)
 */
(function () {
  'use strict';

  const AC = window.AudioContext || window.webkitAudioContext;
  const PREF_KEY = 'ttt-sound';
  let prefs = { sfx: true, music: true };
  try { prefs = Object.assign(prefs, JSON.parse(localStorage.getItem(PREF_KEY))); } catch (e) { /* defaults */ }
  const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) { /* ignore */ } };

  let ctx = null;
  let sfxBus;
  let musicBus;
  let noiseBuf;
  let level = 0;
  let loser = false;

  function init() {
    if (ctx || !AC) return !!ctx;
    ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.8;
    // Gentle limiter so 64 popups at once don't clip.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 8;
    master.connect(comp).connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = prefs.sfx ? 1 : 0;
    sfxBus.connect(master);
    musicBus = ctx.createGain();
    musicBus.gain.value = prefs.music ? 0.22 : 0;
    musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  function unlock() {
    if (!init()) return;
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    if (prefs.music) startMusic();
  }
  // Any first gesture unlocks audio.
  ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, unlock, { capture: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  const ready = () => ctx && ctx.state === 'running';
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  /** One oscillator note with an envelope. */
  function tone(freq, dur, opts = {}) {
    const t = opts.at || ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
    if (opts.detune) osc.detune.value = opts.detune;
    const vol = opts.vol == null ? 0.2 : opts.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (opts.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc;
    if (opts.lp) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = opts.lp;
      node = node.connect(f);
    }
    if (opts.vibrato) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = opts.vibrato;
      lg.gain.value = freq * 0.03;
      lfo.connect(lg).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + dur);
    }
    node.connect(g).connect(opts.bus || sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** A burst of filtered noise. */
  function noise(dur, opts = {}) {
    const t = opts.at || ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = opts.filter || 'highpass';
    f.frequency.setValueAtTime(opts.freq || 6000, t);
    if (opts.sweepTo) f.frequency.exponentialRampToValueAtTime(opts.sweepTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(opts.vol || 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(opts.bus || sfxBus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  /* ---------------------------- Sound effects ---------------------------- */
  const SFX = {
    unlock,
    click() {
      if (!ready()) return;
      tone(1400, 0.05, { type: 'square', to: 700, vol: 0.08, lp: 3000 });
      noise(0.02, { vol: 0.05, freq: 4000 });
    },
    place(isHuman) {
      if (!ready()) return;
      if (isHuman) {
        tone(200, 0.16, { type: 'triangle', to: 90, vol: 0.35 });
        noise(0.05, { vol: 0.06, filter: 'lowpass', freq: 900 });
      } else {
        tone(700, 0.09, { type: 'sawtooth', to: 1900, vol: 0.1, lp: 4000 });
        tone(1050, 0.12, { type: 'square', to: 2600, vol: 0.05, lp: 5000, at: ctx.currentTime + 0.03 });
      }
    },
    invalid() {
      if (!ready()) return;
      tone(150, 0.09, { type: 'square', vol: 0.12, lp: 1200 });
      tone(120, 0.12, { type: 'square', vol: 0.12, lp: 1200, at: ctx.currentTime + 0.11 });
    },
    popup: (() => {
      let last = 0;
      return () => {
        if (!ready()) return;
        const now = ctx.currentTime;
        if (now - last < 0.07) return; // a 64-popup burst shouldn't be 64 dings at once
        last = now;
        const base = [880, 988, 784, 1047][Math.floor(Math.random() * 4)];
        tone(base, 0.09, { type: 'sine', vol: 0.09 });
        tone(base * 0.75, 0.16, { type: 'sine', vol: 0.08, at: now + 0.08 });
      };
    })(),
    whoosh() {
      if (!ready()) return;
      noise(0.35, { vol: 0.12, filter: 'bandpass', freq: 400, sweepTo: 3500 });
    },
    lose() {
      if (!ready()) return;
      // Descending "wah wah wah wahhh".
      const t = ctx.currentTime + 0.05;
      [[392, 0.32], [370, 0.32], [349, 0.32], [330, 1.1]].reduce((at, [f, d], i) => {
        tone(f, d, { type: 'sawtooth', vol: 0.14, lp: 1100, attack: 0.04, at, vibrato: i === 3 ? 6 : 0 });
        return at + d - 0.02;
      }, t);
      // Robotic "HA HA HA".
      const lt = t + 2.1;
      for (let i = 0; i < 4; i++) {
        tone(190 - i * 12, 0.11, { type: 'square', vol: 0.12, lp: 900, at: lt + i * 0.17 });
        noise(0.08, { vol: 0.05, filter: 'bandpass', freq: 1200, at: lt + i * 0.17 });
      }
    },
    draw() {
      if (!ready()) return;
      tone(110, 0.55, { type: 'sawtooth', vol: 0.16, lp: 900 });
      tone(116, 0.55, { type: 'sawtooth', vol: 0.12, lp: 900 });
    },
    siren() {
      if (!ready()) return;
      const t = ctx.currentTime;
      for (let i = 0; i < 4; i++) {
        tone(660, 0.36, { type: 'square', vol: 0.06, lp: 2200, at: t + i * 0.72 });
        tone(880, 0.36, { type: 'square', vol: 0.06, lp: 2200, at: t + i * 0.72 + 0.36 });
      }
      tone(55, 2.8, { type: 'sawtooth', vol: 0.12, lp: 300 });
    },
    loser() {
      if (!ready()) return;
      const t = ctx.currentTime;
      tone(440, 1.6, { type: 'sawtooth', to: 55, vol: 0.18, lp: 1600 }); // power-down
      noise(1.2, { vol: 0.1, filter: 'lowpass', freq: 3000, sweepTo: 200 });
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, { type: 'square', vol: 0.06, lp: 3000, at: t + 1.7 + i * 0.12 }));
      // ...followed by the long laugh.
      for (let i = 0; i < 7; i++) tone(200 - i * 9, 0.1, { type: 'square', vol: 0.1, lp: 1000, at: t + 2.4 + i * 0.15 });
    },
    setLevel(n) { level = n; },
    setLoser(on) { loser = on; },
    setSfx(on) {
      prefs.sfx = on;
      savePrefs();
      if (sfxBus) sfxBus.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.02);
    },
    setMusic(on) {
      prefs.music = on;
      savePrefs();
      if (!ctx) return;
      musicBus.gain.setTargetAtTime(on ? 0.22 : 0, ctx.currentTime, 0.05);
      if (on) startMusic();
    },
    prefs: () => Object.assign({}, prefs),
  };

  /* ------------------ Background loop: grows with the streak ------------------ */
  const BASS = [45, 45, 48, 45, 52, 50, 48, 43]; // A minor, MIDI notes
  const LEAD = [69, 72, 76, 74, 71, 67];
  let schedTimer = null;
  let nextTime = 0;
  let step = 0;

  function startMusic() {
    if (schedTimer || !ctx) return;
    nextTime = ctx.currentTime + 0.1;
    schedTimer = setInterval(schedule, 25);
  }
  const bpm = () => (loser ? 150 : 90 + level * 7);

  function schedule() {
    if (!prefs.music || ctx.state !== 'running') return;
    while (nextTime < ctx.currentTime + 0.12) {
      playStep(step, nextTime);
      nextTime += 60 / bpm() / 2; // eighth notes
      step++;
    }
  }

  function playStep(s, t) {
    const bus = musicBus;
    const lv = loser ? 8 : level;
    // Kick: half notes when calm, every beat from level 2.
    if (s % (lv >= 2 ? 2 : 4) === 0) tone(150, 0.16, { type: 'sine', to: 42, vol: 0.55, bus, at: t });
    // Bass line.
    if (s % 2 === 0) {
      const n = BASS[(s / 2) % BASS.length];
      tone(midi(n), 0.2, { type: 'sawtooth', vol: 0.14, lp: 380 + lv * 140, bus, at: t });
      if (lv >= 5) tone(midi(n), 0.2, { type: 'sawtooth', vol: 0.08, lp: 600, detune: 18, bus, at: t });
    }
    // Hi-hats from level 1, snare from level 4.
    if (lv >= 1) noise(0.03, { vol: s % 2 ? 0.03 : 0.05, freq: 7500, bus, at: t });
    if (lv >= 4 && s % 4 === 2) noise(0.12, { vol: 0.12, filter: 'bandpass', freq: 1800, bus, at: t });
    // Lead stabs from level 3; more of them as it escalates.
    if (lv >= 3 && (s % 8 === 6 || (lv >= 6 && s % 4 === 3))) {
      tone(midi(LEAD[Math.floor(Math.random() * LEAD.length)] + (lv >= 7 ? 12 : 0)), 0.12, { type: 'square', vol: 0.05, lp: 2400, bus, at: t });
    }
    // Max chaos: an alarm blip every bar.
    if (lv >= 7 && s % 16 === 0) tone(1320, 0.08, { type: 'square', vol: 0.04, lp: 3000, bus, at: t });
  }

  window.SFX = SFX;
})();
