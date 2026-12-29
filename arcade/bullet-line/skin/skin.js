import { play } from '../engine/game.js';
import { bar } from '../engine/bar.js';
import { buildWorld } from './world.js';

// Clean electronics: short blips, a zap for every shot, air rushing past.
const SCALE = [440, 494, 587.3, 659.3, 740, 880, 988, 1174.7, 1318.5, 1480, 1760];
const sound = s => {
  const blip = (i, at = 0, v = .22) => { const f = SCALE[Math.min(i, 10)]; s.tone('square', f, f, .1, v * .5, at); s.tone('triangle', f, f, .26, v, at); }, zap = (v = 1, at = 0) => { s.tone('sawtooth', 1900, 170, .16, .26 * v, at); s.hiss('bandpass', 4200, 700, .8, .14, .4 * v, at); }, kick = (v = 1, at = 0) => s.tone('sine', 150, 48, .2, .6 * v, at);
  return {
    count: n => { s.tone('triangle', n === 1 ? 988 : 740, n === 1 ? 988 : 740, .12, .3); kick(.6); }, cue: () => s.tone('sine', 1760, 1760, .07, .28), go: () => { s.tone('triangle', 1318, 1318, .22, .4); kick(); }, running: r => s.hum(r === 4 ? .07 : .035, 'bandpass', 2400), good: n => { zap(.8); blip(n); },
    bad: () => { zap(1.4); s.hiss('lowpass', 1200, 160, .7, .35, .8); s.tone('sawtooth', 240, 60, .35, .3); }, clear: () => { [0, 2, 4, 5, 7].forEach((n, i) => blip(n, i * .08, .3)); kick(1); }, fall: () => { s.tone('sawtooth', 520, 60, .9, .22); [4, 3, 1, 0].forEach((n, i) => blip(n, .3 + i * .15, .2)); },
    win: () => { s.tone('sawtooth', 900, 50, .8, .25); [5, 7, 8, 10, 8, 10].forEach((n, i) => blip(n, .15 + i * .12, .34)); for (let i = 0; i < 6; i++) kick(.8, i * .2); }, beat: i => { if (i % 4 === 0) kick(.35); if (i % 4 === 2) s.hiss('highpass', 7000, 6500, .7, .04, .1); if (i % 8 === 7) s.tone('triangle', 220, 220, .1, .12); },
  };
};

play({
  name: 'Bullet Line', store: 'bullet.', sound, world: buildWorld, wonBadge: '1', keys: bar({ ratio: 1, many: 1.35, wide: .62, tall: .66, gap: [10, 4] }),
  scene: 'A white hall. A round sentry robot fires along an orange line and you dodge it.',
  player: 'Runner', challenge: '5 sectors   •   0.26s final', how: 'Match the arrows to dodge the laser.', arrow: 'M12 2 22 12H16V22H8V12H2Z',
  life: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l9 3.4v7c0 5.8-4.4 9-9 11.1-4.6-2.1-9-5.3-9-11.1v-7Z" fill="currentColor"/></svg>',
  rounds: [{ name: 'The lobby', tip: 'Press before the pointer passes' }, { name: 'The long hall', tip: 'Some shots come in pairs' }, { name: 'Sunset wing', tip: 'Threes. Look one key ahead' }, { name: 'Night shift', tip: 'Fours. Keep reading ahead' }, { name: 'The core', tip: 'Eight shots. Wait for “Go”' }],
  words: {
    start: 'Start run', practise: 'Practice the core', ready: 'Keep running', late: 'Hit! Too slow', wrong: 'Hit! Wrong way', slip: 'You are down', next: (n, name) => `Next is ${name.toLowerCase()}`, keep: s => `Get shot down and you keep only ${s}.`, tryNext: n => `Run round ${n}`, tryLast: 'Enter the core', last: 'The core: 8 shots at once, 0.26s each, no hits allowed. Win and your score doubles.', final: 'The core',
    won: 'Sentry tagged!', wonTitle: 'You tagged the sentry', wonNote: 'The core is clear, so your score doubled.', lost: r => `Shot down in round ${r}`, lostLast: g => `Shot down in the core, ${g} of 8 dodged`, practiceWon: 'All 8 dodged', practiceLost: 'So close', pausedNote: 'The sentry holds its fire.', shareWon: 'tagged the sentry in the core', shareLost: r => `was shot down in round ${r}`, shareLast: 'was shot down in the core',
  },
});
