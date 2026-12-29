// The music and the fuller sounds of the Luxury setting, played by instruments made in code: a plucked zither, a bamboo flute, a two-string
// fiddle, a choir, low strings and big drums in a hall. The layers grow with the climb and the combo. Basic never makes this sound.
import { ticks } from './rhythm.js';
const NOTE = { 1: 0, 2: 2, 3: 4, 5: 7, 6: 9 }, C4 = 261.63, hz = (n, oct = 0) => C4 * 2 ** (n / 12 + oct);
// Numbers are the notes of the five-note scale. , is an octave lower, ' an octave higher, - holds, 0 rests. Eight steps make a bar
const tune = s => { const out = []; for (const w of s.replace(/\|/g, ' ').trim().split(/\s+/)) { if (w === '-') { if (out.length) { const l = out.findLast(x => x); if (l) l.len++; } out.push(null); } else if (w === '0') out.push(null); else out.push({ f: hz(NOTE[w[0]], w.endsWith("'") ? 1 : w.endsWith(',') ? -1 : 0), len: 1 }); } return out; };
const FESTIVE = tune(`3 5 6 5 3 2 1 - | 2 3 5 3 2 - - 0 | 5 6 1' 6 5 3 5 - | 6 5 3 2 3 - - 0 | 3 5 6 5 3 2 1 - | 2 3 2 1 6, - - 0 | 5, 6, 1 2 3 5 2 3 | 1 - - - - 0 0 0`);
const LYRIC = tune(`6, - 1 2 3 - - - | 5 - 3 2 3 - - - | 2 - 3 5 6 - 5 3 | 2 - - - - 0 0 0 | 3 - 5 6 1' - 6 5 | 6 - 5 3 2 - - - | 1 - 2 3 2 1 6, 5, | 6, - - - - 0 0 0`);
const SOARING = tune(`1' - - 6 5 - 6 - | 3 - - - - - 5 6 | 2' - - 1' 6 - 5 - | 6 - - - - 0 0 0 | 3' - 2' 1' 2' - 6 - | 1' - 6 5 3 - - - | 5 - 6 1' 2' - 3' 2' | 1' - - - - - 0 0`);
const CHORD = { C: [-12, -5, 2, 4], A: [-15, -8, 0, 4], D: [-10, -3, 4, 9], G: [-17, -10, 2, 7], E: [-20, -8, -3, 2] };
// one line for each place: chords, melody, who plays it, how fast, how strong it starts, and the sound of the place
const PLACE = [
  { bars: 'CADGCADC', song: FESTIVE, also: LYRIC, by: 'flute', step: ticks[0], base: .3, air: 'crowd' }, { bars: 'ACDEACDA', song: LYRIC, also: FESTIVE, by: 'flute', step: ticks[1], base: .38, air: 'wind' }, { bars: 'DACGDACA', song: LYRIC, also: SOARING, by: 'fiddle', step: ticks[2], base: .46, air: 'water' },
  { bars: 'AEDAACGA', song: SOARING, also: LYRIC, by: 'fiddle', step: ticks[3], base: .52, air: 'wind' }, { bars: 'CGACCGDC', song: SOARING, also: FESTIVE, by: 'both', step: ticks[4], base: .66, air: 'wind' }, { bars: 'CCDGCCDG', song: FESTIVE, also: SOARING, by: 'both', step: ticks[5], base: .8, air: 'wind' },
], MENU = { bars: 'CADGCADC', song: LYRIC, also: SOARING, by: 'flute', step: .3, base: .12, air: 'crowd' };

export function score(store, silent = () => false) {
  let ac, out, music, veil, fx, hall, noise, plucks = {}, beds = {}, on = false, timer = 0, next = 0, step = 0, scene = 'menu', at = MENU, heat = 0, level = 0, asleep = false;
  const light = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4, pair = (a, b) => light ? [0] : [a, b];   // phones play one voice where a computer plays two
  const quiet = () => !on || store.muted || silent(), rand = (a, b) => a + Math.random() * (b - a);
  function build() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A({ latencyHint: 'interactive' }); wire(ac.destination); return true;
  }
  function wire(end) {
    const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, press = ac.createDynamicsCompressor(); press.threshold.value = -16; press.ratio.value = 3.2; press.attack.value = .006; press.release.value = .22; press.connect(end); out = gain(quiet() ? 0 : .8, press);
    veil = ac.createBiquadFilter(); veil.type = 'lowpass'; veil.frequency.value = 15000; veil.Q.value = .4; veil.connect(out); music = gain(.62, veil); fx = gain(.8, out);
    // the hall: two seconds of fading noise, darker as it dies away
    const n = Math.floor(ac.sampleRate * 2.3), room = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const q = i / n, k = .75 - .6 * q; low += (Math.random() * 2 - 1 - low) * k; d[i] = low * (1 - q) ** 3.1 * (i < ac.sampleRate * .012 ? 0 : 1); } }
    hall = ac.createConvolver(); hall.buffer = room; hall.connect(gain(.55, veil)); const s = ac.sampleRate; noise = ac.createBuffer(1, s * 2, s); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // the plucked string: a burst of noise that runs round a loop and loses its edge each time
    for (const f of [130.81, 146.83, 164.81, 196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.26, 784, 880]) { const len = Math.floor(s * 1.5), b = ac.createBuffer(1, len, s), o = b.getChannelData(0), N = s / f - .5, m = Math.floor(N), part = N - m, ring = new Float32Array(m + 1); let was = 0; for (let i = 0; i <= m; i++) { was += (Math.random() * 2 - 1 - was) * .62; ring[i] = was; } let p = 0, last = 0; for (let i = 0; i < len; i++) { const a = ring[p], c = ring[(p + 1) % (m + 1)], v = a * part + c * (1 - part), y = (v * .52 + last * .48) * .9965; last = v; ring[p] = y; o[i] = v * Math.min(1, (len - i) / 3000); p = (p + 1) % (m + 1); } plucks[f] = b; }
    for (const [k, type, f, q] of [['wind', 'bandpass', 420, .5], ['water', 'bandpass', 900, .35], ['crowd', 'bandpass', 640, .7]]) { const src = ac.createBufferSource(), b = ac.createBiquadFilter(), g = gain(0, out), lfo = ac.createOscillator(), deep = gain(f * .32); src.buffer = noise; src.loop = true; src.playbackRate.value = k === 'crowd' ? .55 : .8; b.type = type; b.frequency.value = f; b.Q.value = q; lfo.frequency.value = k === 'water' ? .31 : k === 'crowd' ? .9 : .11; lfo.connect(deep).connect(b.frequency); src.connect(b).connect(g); src.start(); lfo.start(); beds[k] = g; }
  }
  const send = (node, to, wet, pan = 0) => { let n = node; if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; } n.connect(to); if (wet) { const g = ac.createGain(); g.gain.value = wet; n.connect(g).connect(hall); } };
  const shape = (t, a, v, hold, r) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + Math.max(a, hold)); g.gain.setTargetAtTime(0, t + Math.max(a, hold), r); return g; };
  const osc = (type, f, t, len, to, cents = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = cents; o.connect(to); o.start(t); o.stop(t + len); return o; };
  const air = (t, len, to, rate = 1) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(t, Math.random()); s.stop(t + len); return s; };
  const band = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  /* the players */
  const zither = (f, t, v, pan = 0) => { const k = Object.keys(plucks).reduce((a, b) => Math.abs(Math.log(b / f)) < Math.abs(Math.log(a / f)) ? b : a), s = ac.createBufferSource(), g = ac.createGain(); s.buffer = plucks[k]; s.playbackRate.value = f / k; g.gain.value = v; s.connect(g); send(g, music, .3, pan); s.start(t); };
  const flute = (f, t, len, v) => { const g = shape(t, .05, v, len * .86, .07), o = osc('sine', f, t, len + .5, g), two = ac.createGain(), sway = ac.createOscillator(), deep = ac.createGain(); two.gain.value = .22; osc('triangle', f * 2, t, len + .5, two); two.connect(g); o.frequency.setValueAtTime(f * .965, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); sway.frequency.value = 5.3; deep.gain.setValueAtTime(0, t); deep.gain.linearRampToValueAtTime(f * .009, t + .35); sway.connect(deep).connect(o.frequency); sway.start(t); sway.stop(t + len + .5); const breath = shape(t, .02, v * .22, len * .5, .1); air(t, len + .3, band('bandpass', f * 2, 3, breath)); breath.connect(g); send(g, music, .5, .14); };
  let slide = 0;
  const fiddle = (f, t, len, v) => { const g = shape(t, .09, v, len * .9, .1), body = band('peaking', 1100, 1.2, g); body.gain.value = 7; const soft = band('lowpass', 3000, .6, body), o = osc('sawtooth', f, t, len + .7, soft), sway = ac.createOscillator(), deep = ac.createGain(); if (slide) { o.frequency.setValueAtTime(slide, t); o.frequency.exponentialRampToValueAtTime(f, t + .09); } slide = f; sway.frequency.value = 5.8; deep.gain.setValueAtTime(0, t); deep.gain.linearRampToValueAtTime(f * .013, t + .3); sway.connect(deep).connect(o.frequency); sway.start(t); sway.stop(t + len + .7); send(g, music, .55, -.16); };
  const strings = (notes, t, len, v, bright) => { const g = shape(t, len * .3, v, len * .86, len * .2), f = band('lowpass', bright, .5, g); for (const n of light ? notes.slice(0, 3) : notes) for (const c of pair(-7, 6)) osc('sawtooth', hz(n), t, len * 1.9, f, c); send(g, music, .5); };
  const choir = (notes, t, len, v) => { const g = shape(t, len * .35, v, len * .86, len * .25), mouth = ac.createGain(); for (const [f, q, k] of [[640, 5, 1], [1060, 7, .55], [2500, 8, .22]]) { const e = ac.createGain(); e.gain.value = k; e.connect(g); mouth.connect(band('bandpass', f, q, e)); } for (const n of notes.slice(1)) for (const c of pair(-9, 8)) osc('sawtooth', hz(n), t, len * 2, mouth, c); send(g, music, .8); };
  const cello = (f, t, v) => { const g = shape(t, .012, v, .06, .06); osc('sawtooth', f, t, .5, band('lowpass', 900, 1.4, g)); osc('sawtooth', f * 2, t, .5, band('lowpass', 1300, .7, g), 5); send(g, music, .16, -.1); };
  const drum = (t, v, f = 74, to = music) => { const g = shape(t, .003, v, .02, .15), o = osc('sine', f * 2.1, t, .9, g); o.frequency.exponentialRampToValueAtTime(f, t + .06); o.frequency.exponentialRampToValueAtTime(f * .8, t + .5); const skin = shape(t, .001, v * .5, .006, .028); air(t, .2, band('bandpass', 620, .8, skin)); skin.connect(g); send(skin, to, .2); send(g, to, .32); };
  const tick = (t, v, f = 5200, r = .022, pan = .2) => { const g = shape(t, .001, v, .004, r); air(t, .3, band('highpass', f, .7, g)); send(g, music, .1, pan); };
  const block = (t, v, f = 980, pan = -.25) => { const g = shape(t, .001, v, .004, .022); osc('sine', f, t, .16, g); osc('triangle', f * 1.51, t, .16, g); send(g, music, .18, pan); };
  const gong = (t, v, to = music) => { const g = shape(t, .012, v, .05, 1.1); for (const [f, k] of [[98, 1], [147.3, .7], [203.1, .5], [311.7, .34], [466.2, .2]]) { const e = ac.createGain(); e.gain.value = k; e.connect(g); osc('sine', f * 1.03, t, 4, e).frequency.exponentialRampToValueAtTime(f, t + .5); } send(g, to, .5); };
  const chime = (f, t, v, pan = 0) => { const g = shape(t, .002, v, .01, .28); osc('sine', f, t, 1.6, g); const e = ac.createGain(); e.gain.value = .35; e.connect(g); osc('sine', f * 2.76, t, .7, e); send(g, fx, .55, pan); };
  const whoosh = (t, len, v, from, to, pan) => { const g = ac.createGain(), b = band('bandpass', from, 1.1, g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .4); g.gain.linearRampToValueAtTime(0, t + len); b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(to, t + len * .5); b.frequency.exponentialRampToValueAtTime(from * .8, t + len); air(t, len + .02, b); send(g, fx, .22, pan); };

  /** One step of the score at time t. */
  function play(t) {
    const i = step % 64, b = i % 8, bar = i >> 3, chord = CHORD[at.bars[bar]], S = at.step, menu = scene !== 'play'; level += ((scene === 'still' ? .05 : Math.min(1, at.base + heat * .13)) - level) * .12; const L = level;
    if (!b) { strings(chord, t, S * 8, (scene === 'play' ? .022 : .036) * (light ? 1.4 : 1) + .016 * L, (scene === 'play' ? 620 : 900) + 1500 * L); if (L > .62) choir(chord, t, S * 8, .05 * (L - .4)); }
    if (scene === 'still') return;
    const run = [0, 2, 3, 2, 3, 1, 2, 3][b], up = b === 4 && bar % 2 ? 1 : 0; if (menu ? b % 2 === 0 || b === 5 : true) zither(hz(chord[run] + (chord[run] < -6 ? 12 : 0), up), t + rand(0, .008), (b % 4 ? .16 : .23) * (menu ? 1.6 : .75 + L * .4), b % 2 ? .3 : -.3);
    const pass = step >> 6, n = (pass % 4 < 2 ? at.song : at.also)[i], second = pass % 2; if (n && (menu ? step >= 64 : second || L > .5)) { const len = n.len * S, w = at.by; if (w !== 'fiddle') flute(n.f * (w === 'both' ? 2 : 1), t, len, menu ? .11 : .075); if (w !== 'flute') fiddle(n.f, t, len, .05); }
    if (menu) { if (!i) gong(t, .05); if (b === 0 && bar % 2 === 0) drum(t, .16, 62); return; }
    if (L > .28 && (b % 2 === 0 || L > .6)) cello(hz(chord[0] < -13 ? chord[0] : chord[0] - 12, 0), t, (b % 4 ? .07 : .12) * (.6 + L * .6));
    const beat = 'D..d.D.d'[b]; if (beat === 'D') drum(t, .34 + L * .2); else if (beat === 'd') drum(t, .16 + L * .14, 98); if (b === 2 || b === 6) block(t, .05 + L * .03); if (L > .42) tick(t, (b % 2 ? .022 : .04) * (.5 + L)); if (L > .7) { tick(t + S / 2, .02, 7200); if (b === 4) tick(t, .12, 3200, .09, -.1); } if (L > .8 && bar % 4 === 3 && b > 4) { drum(t, .3, 120); drum(t + S / 2, .22, 132); }
    if (!i) gong(t, .1 + L * .05); if (bar === 4 && !b) tick(t, .14, 3600, .3, 0);
  }
  const loop = () => { if (!ac || asleep || quiet() || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + .05; while (next < ac.currentTime + .16) { play(next); step++; next += at.step; } };
  const muffle = (hzs, len) => { const t = ac.currentTime, f = veil.frequency; f.cancelScheduledValues(t); f.setTargetAtTime(hzs, t, .03); f.setTargetAtTime(15000, t + len, .5); };
  const ready = () => ac && !quiet() && !asleep && ac.state === 'running', level0 = () => { if (out) out.gain.setTargetAtTime(quiet() ? 0 : .8, ac.currentTime, .03); };
  const bed = () => { for (const [k, g] of Object.entries(beds)) g.gain.setTargetAtTime(k === at.air ? { wind: .05, water: .035, crowd: .022 }[k] * (scene === 'menu' ? .7 : 1) : 0, ac.currentTime, .8); };
  return {
    /** Turns the score on or off with the picture quality. Browsers let it sound only after a tap or a key. */
    set(v) { on = v; if (ac) { level0(); if (!v) ac.suspend().catch(() => {}); } },
    wake() { if (!on || !ac && !build()) return; asleep = silent(); if (asleep) ac.suspend().catch(() => {}); else if (ac.state === 'suspended') ac.resume().catch(() => {}); if (!timer) { timer = setInterval(loop, 30); bed(); } level0(); },
    sleep(v) { asleep = v || silent(); if (ac) (asleep || !on ? ac.suspend() : ac.resume()).catch(() => {}); level0(); }, mute: level0, get playing() { return !!ready(); }, get level() { return level; },
    /** Where the game is: 'menu', 'play' or 'still'. place: which chapter. h: how hot the combo is, 0 to 4. */
    where(s, place = 0, h = 0) { heat = h; const to = s === 'menu' ? MENU : PLACE[place] || PLACE[0]; if (s === scene && to === at) return; const fresh = scene === 'menu' !== (s === 'menu'); scene = s; at = to; if (fresh) step = 0; else step = Math.ceil(step / 8) * 8; if (ac) { if (fresh) next = Math.max(next, ac.currentTime + .06); bed(); } },
    // Align the first note to an even subdivision of the existing soundtrack.
    align(lead) {
      if (!ready() || !next || scene !== 'play') return 0;
      const target = ac.currentTime + lead;
      const pulse = next + (step % 2) * at.step;
      const beat = at.step * 2;
      return pulse + Math.ceil((target - pulse) / beat) * beat - target;
    },
    on: {
      good(n, dir) { if (!ready()) return; const t = ac.currentTime, pan = dir === 'left' ? -.45 : dir === 'right' ? .45 : 0; whoosh(t, .24, .2, 420, 1700, pan); drum(t + .19, .2, 88, fx); if (n > 3) chime(hz([0, 2, 4, 7, 9][n % 5], 2), t + .02, .035, pan); },
      combo(x) { if (!ready()) return; const t = ac.currentTime; whoosh(t, .55, .24, 300, 3600, 0); [0, 4, 7, 12, 16].forEach((n, i) => chime(hz(n, 1), t + i * .055, .06, (i - 2) * .25)); choir([0, 0, 7, 12].map(n => n + (x > 5 ? 12 : 0)), t, .7, .05); drum(t, .5, 58, fx); },
      bad() { if (!ready()) return; const t = ac.currentTime; drum(t, .9, 44, fx); gong(t, .12, fx); muffle(420, .55); }, fall() { if (!ready()) return; const t = ac.currentTime; muffle(260, 2.2); whoosh(t, 1.1, .3, 2400, 260, 0); drum(t + 1, .7, 40, fx); },
      drop() { if (ready()) muffle(1500, .12); }, cue() { if (ready()) tick(ac.currentTime, .07, 4200, .06, 0); }, clear() { if (!ready()) return; const t = ac.currentTime; gong(t, .12, fx); [0, 4, 7, 12].forEach((n, i) => chime(hz(n, 2), t + i * .08, .05, i * .2 - .3)); },
      win() { if (!ready()) return; const t = ac.currentTime; gong(t, .3, fx); for (let i = 0; i < 12; i++) drum(t + i * .07, .12 + i * .035, 66, fx); drum(t + .9, .9, 50, fx); choir([0, 0, 7, 12, 16], t + .1, 2.2, .1); [0, 4, 7, 9, 12, 16, 19].forEach((n, i) => chime(hz(n, 1), t + .2 + i * .09, .07, (i - 3) * .2)); },
      firework(pan = rand(-.7, .7), far = .5) { if (!ready()) return; const t = ac.currentTime + .12 + far * .25, g = shape(t, .004, .34 * (1 - far * .6), .02, .2); osc('sine', 84, t, 1, g).frequency.exponentialRampToValueAtTime(36, t + .4); const h = shape(t, .002, .2 * (1 - far * .6), .02, .12); air(t, .9, band('lowpass', 900, .5, h)); send(h, fx, .6, pan); send(g, fx, .6, pan); for (let i = 0; i < 9; i++) { const k = t + .25 + Math.random() * .7, c = shape(k, .001, .035 * (1 - far * .5), .002, .012); air(k, .08, band('highpass', 3400, .8, c)); send(c, fx, .4, pan); } },
    },
    /** Plays n seconds into a buffer, for the tests. */
    async render(n, s, place, h, OAC = window.OfflineAudioContext) { const was = [ac, on]; ac = new OAC(2, Math.floor(44100 * n), 44100); on = true; wire(ac.destination); this.where(s, place, h); bed(); step = s === 'menu' ? 64 : 64; level = Math.min(1, at.base + h * .13); for (let t = .05; t < n - .2; t += at.step) { play(t); step++; } const b = await ac.startRendering(); [ac, on] = was; return b; },
  };
}
