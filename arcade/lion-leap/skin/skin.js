import { play } from './game.js';
import { bar } from '../engine/bar.js';
import { buildWorld } from './world.js';

// A lion dance troupe: big drum, rim, cymbals, plucked strings, and firecrackers when you miss.
const SCALE = [392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5, 1568];
const sound = s => {
  const drum = (v = 1, at = 0) => { s.tone('sine', 210, 92, .32, .6 * v, at); s.hiss('lowpass', 900, 700, .5, .05, .3 * v, at); }, cymbal = (v = 1, len = .28, at = 0) => { s.hiss('highpass', 5200, 5000, .7, len, .2 * v, at); for (const f of [2093, 3322, 4435]) s.tone('square', f, f * .99, len * .7, .018 * v, at); };
  const string = (i, at = 0, v = .4) => { const f = SCALE[Math.min(i, 10)]; s.tone('triangle', f, f, .42, v, at); s.tone('sawtooth', f * 2, f * 2, .12, v * .16, at); };
  return {
    count: n => drum(n === 1 ? .95 : .75), cue: () => s.tone('triangle', 1568, 1568, .07, .25), go: () => { drum(); cymbal(1.3, .5); }, running: r => s.hum(r === 4 ? .09 : .05), good: n => { drum(.75); string(n); },
    bad: () => { for (let i = 0; i < 7; i++) s.hiss('bandpass', 1400 + Math.random() * 1600, 1000, .8, .07, .8, i * .045); s.tone('sine', 160, 50, .3, .6); },
    clear: () => { [1, 3, 5, 6, 8].forEach((n, i) => string(n, i * .09)); cymbal(1.2, .6); drum(); }, fall: () => { s.tone('sine', 880, 150, .8, .25, .1); [4, 3, 1, 0].forEach((n, i) => string(n, .35 + i * .17, .3)); },
    combo: x => { for (let i = 0; i < 4; i++) string(x + i * 2, i * .05, .32); cymbal(.7 + x * .15, .35); drum(.8); },
    drop: () => { string(2, 0, .25); string(0, .09, .25); s.tone('sine', 220, 90, .22, .3, .05); },
    win: () => { [5, 7, 8, 10, 8, 10].forEach((n, i) => string(n, i * .13, .45)); for (let i = 0; i < 6; i++) { drum(.9, i * .13); cymbal(1, .3, i * .26); } }, firework: () => { s.tone('sine', 120, 45, .5, .22); s.hiss('lowpass', 1200, 500, .4, .45, .16); },
    beat: i => { const p = 'D.rDc.rc'[i % 8]; if (p === 'D') drum(.32); if (p === 'c') cymbal(.32, .12); if (p === 'r') { s.tone('square', 1150, 900, .03, .045); s.hiss('bandpass', 2600, 2400, 2, .03, .11); } },
  };
};
const RANKING = '';   // the address of the online ranking (ranking/worker.js). Empty: only the scores on this device
const live = document.documentElement.hasAttribute('data-live');
play({
  defaultQuality: live ? 'basic' : 'luxury',
  shareUrl: live ? location.origin + location.pathname : '',
  name: 'Lion Leap', store: live ? 'z26.lion-leap.' : 'z26.', sound, keys: bar({ trail: false, many: 1.42, edge: 36 }), world: buildWorld,
  ranking: !live && ['localhost', '127.0.0.1'].includes(location.hostname) ? localStorage.getItem('z26.server') || '' : RANKING,   // the online ranking. A copy on your own computer keeps out of it
  // on game sites the online ranking is off, so three robots hold the poles. These are scores a robot really played, on 24 December 2026
  rivals: { steady: [[131153, 15], [47812, 10], [9260, 5]], combo: [[1227973, 15], [987632, 15], [872680, 15]] },
  arrow: 'M12 2 22 12.6H16.2V22H7.8V12.6H2Z',
  life: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="14" r="8.5" fill="oklch(.73 .17 58)"/><path d="M12 6.5C12.5 3 16 1.8 19 2.6 18.4 5.8 15.4 7.4 12 6.5Z" fill="oklch(.66 .13 150)"/><path d="M7.6 11.6A5.4 5.4 0 0 1 10.6 8.9" stroke="oklch(.92 .08 80)" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
});
