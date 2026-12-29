import { install, hud } from './screens.js';
import { play } from '../engine/game.js';
import { bar } from '../engine/bar.js';
import { buildWorld } from './world.js';

// Taiko, wood blocks, steel on steel and a breathy flute, in the five notes of a Japanese in-scale.
const SCALE = [293.7, 311.1, 392, 440, 466.2, 587.3, 622.3, 784, 880, 932.3, 1174.7];
const sound = s => {
  const taiko = (v = 1, at = 0) => { s.tone('sine', 118, 46, .42, .75 * v, at); s.hiss('lowpass', 420, 120, .8, .12, .35 * v, at); }, block = (f = 1100, v = 1, at = 0) => { s.tone('sine', f, f * .92, .07, .4 * v, at); s.hiss('bandpass', f * 2, f * 2, 2, .03, .25 * v, at); };
  const steel = (v = 1, at = 0) => { [[2130, .5], [3370, .38], [5230, .26], [7010, .18]].forEach(([f, len], i) => s.tone('triangle', f * (1 + Math.random() * .02), f * .985, len, .13 * v / (i * .5 + 1), at)); s.hiss('highpass', 5200, 3800, .7, .07, .35 * v, at); }, whoosh = (v = 1, at = 0) => s.hiss('bandpass', 700, 2600, 1.1, .16, .5 * v, at);
  const flute = (i, len = .5, v = .16, at = 0) => { const f = SCALE[i]; s.tone('sine', f * .97, f, len, v, at); s.tone('triangle', f, f, len, v * .35, at); s.hiss('bandpass', f * 2, f * 2, 3, len * .7, v * .35, at); };
  return {
    count: n => { taiko(n === 1 ? 1.1 : .7); block(n === 1 ? 1500 : 1050); }, cue: () => block(1500, .8), go: () => { taiko(1.3); block(1900); }, running: r => s.hum(r === 1 ? .1 : r === 4 ? .035 : .05, 'bandpass', r === 1 ? 3400 : 520), good: n => { whoosh(.7); steel(.9, .02); flute(Math.min(n, 10), .22, .13); },
    bad: () => { whoosh(1.4); s.hiss('lowpass', 1500, 200, .8, .3, .8, .03); taiko(1.2, .04); }, clear: () => { [2, 3, 5, 7].forEach((n, i) => flute(n, .5, .17, i * .15)); taiko(1, .6); }, fall: () => { [5, 4, 2, 0].forEach((n, i) => flute(n, .7, .15, i * .24)); taiko(1.1, .1); taiko(.8, 1); },
    win: () => { whoosh(1.6); steel(1.5, .05); [0, 2, 3, 5, 7, 8, 10].forEach((n, i) => flute(n, .7, .17, .4 + i * .15)); for (let i = 0; i < 10; i++) taiko(.5 + i * .07, .4 + i * .14 - i * i * .005); }, beat: i => { if (i % 8 === 0) taiko(.34); if (i % 8 === 5) taiko(.2); if (i % 16 === 14) block(760, .3); },
  };
};

play({
  name: 'One Breath', defaultName: 'Ronin', install, hud, store: 'breath.', sound, world: buildWorld, wonBadge: '1', keys: bar({ ratio: 1, many: 1, wide: .8, tall: .8, gap: [16, 3], edge: 24, column: true }),
  scene: 'An ink painting. A swordsman in a straw hat shows where his next cut comes from, and your blade blocks it.',
  title: '<h1><img src="skin/art/title.svg" alt="One Breath"></h1>', how: 'Match the arrows from top to bottom before the red line catches up.', arrow: 'M12 1.6C12.6 1.6 22.6 11.6 22.4 12.6 21.4 13.4 17 12.4 16 13 15.6 15 16.4 21 15.6 22.2 13.6 22.8 9.6 22.6 8.4 22 7.8 20 8.6 14.6 8 13 6.6 12.6 2.6 13.6 1.6 12.6 1.8 11.4 11 1.8 12 1.6Z',
  life: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22.5C3 16 1.5 10 4 5c1.3-2.3 4-3 6-1.5L12 6l2-2.5C16 2 18.7 2.7 20 5c2.5 5 1 11-8 17.5Z" fill="currentColor"/></svg>',
  rounds: [{ name: 'Morning mist', tip: 'Block before the red line' }, { name: 'Rain', tip: 'Some cuts come in pairs' }, { name: 'Falling leaves', tip: 'Threes. Look one key ahead' }, { name: 'First snow', tip: 'Fours. Keep reading down' }, { name: 'Black moon', tip: 'Eight cuts. Wait for “Now”' }],
  words: {
    start: 'Start duel', practise: 'Practise the final', name: 'Name on scores (optional)', ready: 'Breathe in', go: 'Now!', early: 'Wait for “Now”', wrong: 'Cut! Wrong side', late: 'Cut! Too slow', slip: '<span class="solo fell">You fall</span>', cleared: n => `Round ${n} survived`, hits: 'Cuts taken', allowed: n => n ? `${n} cut${n > 1 ? 's' : ''} allowed` : 'no cuts allowed',
    next: (n, name) => `Next is ${name.toLowerCase()}`, keep: s => `Fall and you keep only ${s}.`, tryNext: n => `Fight round ${n}`, tryLast: 'Face the black moon', stop: s => `Bow out with ${s}`, last: 'The black moon: 8 cuts in one breath, 0.26s each, none may land. Win and your score doubles.', final: 'Black moon',
    won: '<span class="solo">One breath</span>', wonTitle: 'You won the duel', wonNote: 'All eight cuts blocked, so your score doubled.', lost: r => `You fell in round ${r}`, lostLast: g => `You fell under the black moon, ${g} of 8 blocked`, stopped: r => `You bowed out after round ${r}`, practiceWon: 'All 8 blocked', practiceLost: 'So close',
    paused: 'Paused', pausedNote: 'The swordsman waits.', shareWon: 'won the duel under the black moon', shareLost: r => `fell in round ${r}`, shareLast: 'fell under the black moon',
  },
});
