import { play } from '../engine/game.js';
import { bar } from '../engine/bar.js';
import { buildWorld } from './world.js';

// A terrace on cup day: whistle, drum, clapping, a small organ and a crowd that roars or groans.
const SCALE = [261.6, 329.6, 392, 440, 523.3, 659.3, 784, 880, 1046.5, 1318.5, 1568];
const sound = s => {
  const organ = (i, len = .26, v = .13, at = 0) => { const f = SCALE[Math.min(i, 10)]; s.tone('square', f, f, len, v * .5, at); s.tone('triangle', f, f, len, v, at); s.tone('sine', f * 2, f * 2, len, v * .5, at); }, drum = (v = 1, at = 0) => { s.tone('sine', 140, 50, .24, .65 * v, at); s.hiss('lowpass', 600, 200, .8, .07, .3 * v, at); }, clap = (v = 1, at = 0) => { for (const d of [0, .012, .027]) s.hiss('bandpass', 1500, 1200, 1, .05, .3 * v, at + d); };
  const roar = (v = 1, len = 1, at = 0) => { s.hiss('bandpass', 620, 1250, .6, len, .5 * v, at); s.hiss('bandpass', 1500, 900, .8, len * .8, .22 * v, at + .05); }, whistle = (len = .3, at = 0) => { for (let i = 0; i < len / .045; i++) { s.tone('sine', 2480, 2560, .05, .14, at + i * .045); s.tone('sine', 2710, 2650, .05, .09, at + i * .045 + .02); } }, thud = (v = 1) => { s.tone('sine', 210, 80, .1, .7 * v); s.hiss('lowpass', 1800, 500, .8, .05, .45 * v); };
  return {
    count: n => { drum(.8); clap(n === 1 ? .9 : .5, .16); }, cue: () => drum(1), go: () => whistle(.36), running: r => s.hum(.045 + r * .015, 'bandpass', 820), good: n => { thud(); organ(n); roar(.16 + Math.min(n, 8) * .03, .35, .04); },
    bad: () => { thud(.8); s.hiss('highpass', 3200, 1800, .7, .22, .3, .06); s.hiss('bandpass', 700, 260, .8, .8, .55, .08); }, clear: () => { roar(.9, 1.2); [2, 4, 5, 6].forEach((n, i) => organ(n, .2, .15, i * .11)); [0, .3, .6, .75, .9].forEach(t => clap(.7, .4 + t * .6)); }, fall: () => { whistle(.2); whistle(.2, .28); whistle(.7, .56); s.hiss('bandpass', 600, 220, .8, 1.4, .5, .3); },
    win: () => { whistle(.18); whistle(.18, .24); roar(1.5, 3, .3); [2, 4, 5, 6, 5, 6, 8].forEach((n, i) => organ(n, i === 6 ? .7 : .2, .2, .4 + i * .15)); for (let i = 0; i < 8; i++) { drum(.9, .4 + i * .3); clap(.8, .55 + i * .3); } }, beat: i => { if (i % 8 === 0 || i % 8 === 3) drum(.34); if (i % 8 === 4 || i % 8 === 6) clap(.16); },
  };
};
const the = name => name.replace(/^The /, '').replace(/^/, 'the ').toLowerCase();

play({
  name: 'Golden Gloves', store: 'gloves.', sound, world: buildWorld, wonBadge: '1', scene: 'A 1970s football stadium. A curly-haired goalkeeper with a moustache dives to save each shot.',
  keys: bar({ ratio: 1.16, many: 1.5, wide: .56, tall: .62, gap: [13, 5], tick(s, tiles, g) { tiles[0].parentNode.style.setProperty('--turn', s.elapsed / s.limit * g.step * 3.4 + 'deg'); } }),
  player: 'Keeper', challenge: '5 rounds   •   1 cup', how: 'Match the arrows to save each shot.', arrow: 'M12 2 22.4 12.6H16.6V22H7.4V12.6H1.6Z',
  life: '<svg viewBox="0 0 24 26" aria-hidden="true"><path d="M4 23C0 14 1 8 5 9V4Q7 0 9.5 3Q12-1 14.5 3Q19 0 19.5 6L22 10Q23.5 14 21 19L20 24Z" fill="#f6b93b" stroke="#1c2547" stroke-width="2.2" stroke-linejoin="round"/></svg>',
  rounds: [{ name: 'Group stage', tip: 'Dive before the ball arrives' }, { name: 'Round of 16', tip: 'Some shots come in pairs' }, { name: 'Quarter-final', tip: 'Threes. Look one ahead' }, { name: 'Semi-final', tip: 'Fours. Keep reading ahead' }, { name: 'The final', tip: 'Eight shots. Wait for the whistle' }],
  words: {
    start: 'Kick off', practise: 'Practice the final', ready: 'Watch the ball', go: 'Go!', early: 'Wait for the whistle', wrong: 'Goal! Wrong way', late: 'Goal! Too slow', slip: 'Knocked out', bonus: 'Clean sheet bonus', hits: 'Goals let in', allowed: n => n ? `${n} goal${n > 1 ? 's' : ''} allowed` : 'no goals allowed', cleared: n => ['Through the group', 'Into the last eight', 'Into the semi-final', 'Into the final'][n - 1] || 'Cup won',
    next: (n, name) => `Next is ${the(name)}`, keep: s => `Go out and you keep only ${s}.`, tryNext: (n, name) => `Play ${the(name)}`, tryLast: 'Play the final', stop: s => `Retire with ${s}`, last: 'The final: 8 shots at once, 0.26s each, no goals allowed. Win and your score doubles.',
    won: 'Champions!', wonTitle: 'You won the cup', wonNote: 'All eight shots saved, so your score doubled.', lost: r => ['Out in the group stage', 'Out in the round of 16', 'Out in the quarter-final', 'Out in the semi-final'][r - 1], lostLast: g => `Lost the final, ${g} of 8 saved`, stopped: r => `You retired after round ${r}`, practiceWon: 'All 8 saved', practiceLost: 'So close',
    paused: 'Half time', pausedNote: 'The match waits for you.', shareWon: 'won the cup', shareLost: r => `went out in round ${r}`, shareLast: 'lost the final',
  },
});
