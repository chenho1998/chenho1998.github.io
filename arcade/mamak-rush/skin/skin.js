import { play } from '../engine/game.js';
import { bar } from '../engine/bar.js';
import { buildWorld } from './world.js';

// Each key is a glass. The tap crosses it and fills it; press before it overflows.
const glass = `<svg class="glass" viewBox="0 0 100 118" preserveAspectRatio="none" aria-hidden="true"><path d="M3 6L15 112H85L97 6Z" fill="#e9fbf7" opacity=".72"/><g class="tea"><path d="M3 6L15 110H85L97 6Z" fill="#dc8a45"/><path d="M76 6L70 110H85L97 6Z" fill="#b96a2c" opacity=".6"/></g><path d="M19 18L26 96" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/><path d="M3 6L15 112H85L97 6" fill="none" stroke="#2a1622" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg><i class="foam"></i>`;
const keys = bar({ ratio: 1.18, many: 1.7, wide: .7, tall: .78, gap: [12, 3], trail: false,
  tile: (e, k, i, o) => { e.innerHTML = glass + `<b>${o.glyph(k)}</b>`; e.style.setProperty('--q', 0); },
  tick: (s, tiles) => tiles.forEach((e, i) => { if (i >= s.at) e.style.setProperty('--q', Math.max(0, Math.min(1, s.elapsed / s.limit - i)).toFixed(3)); }) });

// A busy stall: hand drum, steel mugs, sizzling, pouring tea.
const SCALE = [392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5, 1568];
const sound = s => {
  const dum = (v = 1, at = 0) => s.tone('sine', 170, 95, .22, .6 * v, at), tak = (v = 1, at = 0) => { s.hiss('bandpass', 1900, 1500, 1.4, .05, .5 * v, at); s.tone('triangle', 520, 380, .05, .2 * v, at); }, clink = (v = 1, at = 0) => { s.tone('sine', 2600, 2580, .3, .12 * v, at); s.tone('sine', 3910, 3900, .18, .06 * v, at); }, wood = (i, at = 0, v = .42) => { const f = SCALE[Math.min(i, 10)]; s.tone('sine', f, f, .3, v, at); s.tone('sine', f * 4, f * 4, .06, v * .25, at); };
  return {
    count: n => n === 1 ? dum(1.1) : tak(), cue: () => clink(1.2), go: () => { dum(); clink(1.6); s.tone('triangle', 1046, 1046, .2, .3); }, running: r => s.hum(r === 4 ? .1 : .06, 'bandpass', 1500),
    good: (n, d) => { wood(n); if (d === 'down') s.hiss('lowpass', 1400, 300, .8, .12, .8); else if (d === 'left') s.hiss('bandpass', 900, 1900, 2, .25, .3); else if (d === 'right') clink(); else s.hiss('bandpass', 500, 1500, 1, .16, .3); },
    bad: () => { clink(1.6); s.hiss('highpass', 3000, 2200, .7, .4, .5, .03); s.hiss('lowpass', 900, 200, .7, .35, .6, .08); s.tone('sine', 150, 60, .3, .5); }, clear: () => { [1, 3, 5, 6, 8].forEach((n, i) => wood(n, i * .09)); dum(1, 0); tak(1, .18); dum(1, .36); clink(1.4, .45); },
    fall: () => { for (let i = 0; i < 9; i++) s.hiss('bandpass', 700 + i * 60, 500, 1.2, .06, .5, i * .06); dum(1.3, .56); [4, 3, 1, 0].forEach((n, i) => wood(n, .6 + i * .16, .3)); }, win: () => { [5, 7, 8, 10, 8, 10].forEach((n, i) => wood(n, i * .13, .5)); for (let i = 0; i < 12; i++) i % 3 ? tak(.7, i * .1) : dum(.9, i * .1); },
    beat: i => { const p = 'D.tDt.Dt'[i % 8]; if (p === 'D') dum(.34); if (p === 't') tak(.3); },
  };
};

await play({
  name: 'Mamak Rush', store: 'mamak.', sound, keys, world: buildWorld, wonBadge: '1',
  scene: 'A mamak stall. The tea man tosses roti, slaps dough, pulls teh tarik and serves plates as you press the right keys.',
  title: '<h1><img src="skin/logo.svg" alt="Mamak Rush" width="520" height="268"></h1>', how: 'Match the arrow before the tea spills!',
  arrow: 'M12 2.4C12.8 2.4 13.5 2.8 14 3.3L21 10.6C22.6 12.4 21.4 14.6 19.2 14.6H16.6V19.4C16.6 21 15.6 21.8 14.2 21.8H9.8C8.4 21.8 7.4 21 7.4 19.4V14.6H4.8C2.6 14.6 1.4 12.4 3 10.6L10 3.3C10.5 2.8 11.2 2.4 12 2.4Z',
  life: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M19 10Q29 7 26 17Q24 20 18 20" fill="none" stroke="#fff1c6" stroke-width="2.8"/><path d="M3 6H21L18 24H6Z" fill="#ff9950" stroke="#fff1c6" stroke-width="2.5"/><path d="M4 10Q-1 2 7 4Q11-1 15 4Q23 3 20 10Z" fill="#fff1c6"/><path d="M12 20Q3 13 11 13L12 14Q19 10 16 16Z" fill="#d93631"/></svg>',
  hud({run,turn,groups}) {
    const shift = ['Breakfast','Lunch hour','Tea time','Supper','Football night'][run.round];
    const who = document.getElementById('where');
    who.textContent = run.practice ? 'Football night' : shift + ' • ' + (run.round+1) + '/5';
    const dots = document.getElementById('dots');
    dots.innerHTML = '<i class="done"></i>'.repeat(turn) + '<i></i>'.repeat(groups-turn);
  },
  rounds: [{ name: 'Breakfast', tip: 'Press before the glass is full' }, { name: 'Lunch hour', tip: 'Some orders come in pairs' }, { name: 'Tea time', tip: 'Threes. Look one glass ahead' }, { name: 'Supper', tip: 'Fours. Keep reading ahead' }, { name: 'Football night', tip: 'Eight orders. Wait for “Go”' }],
  words: {
    start: 'Open the stall', name: 'Chef name', practise: 'Practise the final', ready: 'Next order', late: 'It spilled!', wrong: 'Wrong order', slip: 'The stall is closing', hits: 'Spills', bonus: 'No-spill bonus', allowed: n => n ? `${n} spill${n > 1 ? 's' : ''} allowed` : 'no spills allowed',
    next: (n, name) => `Next is ${name.toLowerCase()}`, last: 'Football night brings 8 orders at once. You have 0.26s per key. Serve all 8 to double your score.', keep: s => `Spill too many and you keep only ${s}.`, tryNext: (n, name) => `Serve ${name.toLowerCase()}`, tryLast: 'Serve football night', cleared: n => ['Breakfast', 'Lunch hour', 'Tea time', 'Supper', 'Football night'][n - 1] + ' served',
    won: 'Best stall in town!', wonTitle: 'Best stall in town!', wonNote: 'Football night served, so your score doubled.', lost: r => `Closed early in round ${r}`, lostLast: g => `Closed in the final, ${g} of 8 orders`, practiceWon: 'All 8 orders served', practiceLost: 'So close', pausedNote: 'The tea man is taking a break.', final: 'Football night',
    shareWon: 'served all of football night', shareLost: r => `closed early in round ${r}`, shareLast: 'closed in the final',
  },
});

// Use a local default so the stall can open with a single press.
const $ = id => document.getElementById(id);
if ($('name').value.trim().length < 3) $('name').value = 'Player';
$('name').addEventListener('focus', e => e.target.select());
const updateHint = () => {
  document.querySelector('#form .note').textContent =
    `Match the ${$('kA').checked ? 'arrow' : 'letter'} before the tea spills!`;
};
updateHint();
$('form').addEventListener('change', updateHint);

const pause = document.createElement('button');
pause.id = 'pause';
pause.type = 'button';
pause.ariaLabel = 'Pause round';
pause.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="2"/><rect x="14" y="4" width="5" height="16" rx="2"/></svg>';
pause.onclick = () => dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}));
$('mute').before(pause);
