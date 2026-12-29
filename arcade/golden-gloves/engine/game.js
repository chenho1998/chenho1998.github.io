// The whole game except its looks: screens, rounds, scoring, input and saving.
// A design ("skin") hands over its words, sounds, key tiles and scene; see skin/skin.js.
import { ROUNDS, LAST, DIRS, LEAD, deal, Group, points, noHitBonus, halve } from './rules.js';
import { connect } from './portal.js';
import { synth } from './synth.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, q) => a + (b - a) * q;
export const calm = matchMedia('(prefers-reduced-motion:reduce)');
export const num = n => n.toLocaleString('en-US'), sec = s => s.toFixed(2) + 's';
const TURN = { up: 0, right: 90, down: 180, left: 270 }, LETTER = { up: 'W', left: 'A', down: 'S', right: 'D' };
const NO_SCENE = new Proxy({}, { get: (_, k) => k === 'ready' ? false : () => {} });      // if a scene can't load, the keys alone still work

const WORDS = {
  start: 'Start round 1', practise: 'Practise the final', name: 'Player name', ready: 'Ready', go: 'Go!', early: 'Wait for “Go”',
  wrong: 'Wrong key', late: 'Too slow', slip: 'Out of lives', cleared: r => `Round ${r} cleared`, bonus: 'No-hit bonus', hits: 'Hits taken',
  allowed: n => n ? `${n} hit${n > 1 ? 's' : ''} allowed` : 'no hits allowed', next: (n, name) => `Next is round ${n}`, last: 'The final: 8 keys at once, 0.26s each, no hits allowed. Win and your score doubles.',
  keep: s => `Lose and you keep only ${s}.`, tryNext: n => `Try round ${n}`, tryLast: 'Face the final', stop: s => `Stop with ${s}`,
  won: 'You won!', wonTitle: 'You won the final', wonNote: 'Final cleared, so your score doubled.', lost: r => `Out in round ${r}`, lostLast: g => `Out in the final, ${g} of 8 keys`, stopped: r => `You stopped after round ${r}`,
  practiceWon: 'You beat the final', practiceLost: 'So close', practiceWonNote: 'Now do it at the end of a real run.', practiceLostNote: 'Look two or three keys ahead and keep a steady beat.',
  paused: 'Paused', pausedNote: 'The round waits for you.', shareWon: 'won the final', shareLost: r => `was out in round ${r}`, shareLast: 'was out in the final', final: 'The final',
};

import { qualityPicker } from '../skin/quality.js';

export async function play(skin) {
  const portal = await connect();
  const W = { ...WORDS, ...skin.words }, store = (() => {                                 // saved on this device only
    const mem = {}, o = {}; for (const [k, d] of Object.entries({ name: '', keys: 'arrows', quality: portal.standalone ? 'basic' : 'luxury', muted: false, board: [] })) {
      try { const v = portal.box.getItem(skin.store + k); mem[k] = v === null ? d : JSON.parse(v); } catch { mem[k] = d; }
      Object.defineProperty(o, k, { get: () => mem[k], set: v => { mem[k] = v; try { portal.box.setItem(skin.store + k, JSON.stringify(v)); } catch {} } }); } return o; })();
  const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path transform="rotate(${TURN[d]} 12 12)" d="${skin.arrow}"/></svg>`;
  const glyph = d => store.keys === 'wasd' ? `<span class="letter">${LETTER[d]}</span>` : arrow(d), upright = d => d === 'up' || d === 'down';

  /* ---------- page ---------- */
  $('app').innerHTML = `
<canvas id="stage" role="img" aria-label="${skin.scene}"></canvas>
<div class="door l"></div><div class="door r"></div>
<header id="hud" class="bare"><div id="who"><b id="pname"></b><span id="where"></span><span id="dots" aria-hidden="true"></span></div><div id="lives" role="img"></div><div id="score"></div><button id="pause" type="button" aria-label="Pause"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg></button><button id="mute" type="button" aria-label="Mute sound"></button></header>
<div id="tray" hidden><div id="msg"></div><div id="row" hidden></div><div id="time" hidden></div></div>
<div id="toast" aria-hidden="true"></div><div id="live" class="sr" role="status"></div>
<div id="pad" hidden>${DIRS.map(d => `<button type="button" data-d="${d}" class="${upright(d) ? 'v' : 'h'}" aria-label="${d[0].toUpperCase() + d.slice(1)}"></button>`).join('')}</div>
<section class="panel" id="menu">
  <div id="title"><h1><img src="skin/logo.svg" alt="${skin.name}"></h1></div>
  <form class="card" id="form" novalidate>
    <p class="note">${skin.how}</p>
    <button class="btn go" id="start" type="submit" disabled>Loading</button>
    <button class="btn" id="practise" type="button" disabled>${W.practise}</button>
    <div class="setup">
      <input id="name" name="nickname" maxlength="12" placeholder="${skin.player}" aria-label="Player name (optional)" autocomplete="off" autocapitalize="words" spellcheck="false">
      <div class="pick" role="radiogroup" aria-label="Key display">
        <div><input type="radio" name="keys" id="kA" value="arrows"><label for="kA" aria-label="Arrows">${DIRS.map(arrow).join('')}</label></div>
        <div><input type="radio" name="keys" id="kW" value="wasd"><label for="kW">WASD</label></div>
      </div>
    </div>
    <p id="record"></p>
  </form></section>
<section class="panel" id="offer" hidden><div class="card"><div class="badge" id="oBadge"></div><h2 id="oTitle"></h2><div class="total" id="oScore"></div><div class="facts" id="oFacts"></div><p class="note" id="oText"></p><button class="btn go" type="button" id="oNext"></button><button class="btn" type="button" id="oStop"></button></div></section>
<section class="panel" id="result" hidden><div class="card"><div class="badge" id="rBadge"></div><h2 id="rTitle"></h2><div class="total" id="rScore"></div><p class="note" id="rText"></p><div class="facts" id="rFacts"></div><ol id="board" aria-label="Best scores on this device"></ol><button class="btn go" type="button" id="rAgain"></button><div class="two"><button class="btn" type="button" id="rBack"></button><button class="btn" type="button" id="rCopy">Copy result</button></div></div></section>
<section class="panel" id="paused" hidden><div class="card"><h2>${W.paused}</h2><p class="note">${W.pausedNote}</p><button class="btn go" type="button" id="pGo">Resume round</button><button class="btn" id="pQuit" type="button">Quit to menu</button></div></section>`;

  const qualityLabels = qualityPicker(store, luxury => {
    World.quality?.(luxury);
    layout();
  });
  qualityLabels();
  const syn = synth(store, portal), Sound = Object.assign(syn, skin.sound(syn)), Keys = skin.keys;
  let World = NO_SCENE, now = 0, phase = 'menu', since = 0, chores = [], touch = matchMedia('(pointer:coarse)').matches;
  let run = null, group = null, turn = 0, goAt = 0, beatAt = 0, beat = 0, lastCount = '';
  const R = () => ROUNDS[run.round], later = (s, fn) => chores.push([now + s, fn]), go = p => { phase = p; since = now; }, PLAYING = ['count', 'gap', 'look', 'live', 'cleared', 'falling'], PANELS = ['menu', 'offer', 'result', 'paused'];

  /* ---------- layout: tells the scene which part of the window is free ---------- */
  function layout() {
    const w = innerWidth, h = innerHeight, side = h <= 480, wide = matchMedia('(min-aspect-ratio: 6/5) and (min-width: 540px)').matches, shown = PANELS.find(id => !$(id).hidden), pad = !$('pad').hidden, app = $('app');
    app.classList.toggle('no-pad', !pad); let a = { x: 0, y: 0, w, h };
    if (shown) {
      const c = $(shown).querySelector('.card').getBoundingClientRect(), t = shown === 'menu' ? $('title').getBoundingClientRect() : null;
      if (wide) a = c.left > w - c.right ? { x: 0, y: 0, w: c.left, h } : { x: c.right, y: 0, w: w - c.right, h }; else { const y = t && t.height ? t.bottom : 0; a = { x: 0, y, w, h: Math.max(80, c.top - y) }; }
    } else {
      const t = $('tray').getBoundingClientRect(), top = $('hud').getBoundingClientRect().bottom, l = pad && side ? t.left : 0, r = pad && side ? t.right : w;
      a = { x: l, y: top, w: r - l, h: t.top - top };
    }
    if (wide && shown === 'menu') {
      const controls = $('graphics').getBoundingClientRect();
      a.y = controls.bottom + 6;
      a.h = Math.max(80, h - a.y);
    }
    if (!shown && group && !$('row').hidden) renderKeys();
    World.frame(w, h, a, shown || null); skin.layout?.({ w, h, area: a, open: shown });
  }
  function open(id) {
    portal.active(!id);
    if (id === 'menu') $('record').textContent = store.board.length ? 'Best score  ·  ' + num(store.board[0].s) : skin.challenge;
    for (const s of PANELS) $(s).hidden = s !== id;
    $('tray').hidden = !!id; $('pad').hidden = !!id || !touch; $('app').dataset.open = id || '';
    if (id) { $('toast').getAnimations().forEach(a => a.cancel()); const e = $(id); e.scrollTop = 0; e.inert = id !== 'menu'; setTimeout(() => { e.inert = false; if (id !== 'menu' && !e.hidden) e.querySelector('.go').focus({ preventScroll: true }); }, 420); }   // ignore taps left over from play
    $('pause').hidden = !!id;
    layout();
  }
  function hud() {
    $('pause').hidden = !!$('app').dataset.open;
    const on = !!run; $('hud').classList.toggle('bare', !on); if (!on) return; const all = R().hits + 1, left = Math.max(0, all - run.hits);
    $('pname').textContent = run.practice ? 'Practice' : run.name; $('where').textContent = run.round === LAST ? W.final : `Round ${run.round + 1} of ${ROUNDS.length}`; $('score').textContent = run.practice ? '' : num(run.score);
    $('dots').innerHTML = ROUNDS.map((_, i) => `<i class="${i < run.round || run.won ? 'done' : i === run.round ? 'now' : ''}"></i>`).join('');
    $('lives').innerHTML = Array.from({ length: all }, (_, i) => `<span class="${i < left ? '' : 'gone'}">${skin.life}</span>`).join(''); $('lives').ariaLabel = `${left} of ${all} lives left`; skin.hud?.({ run, turn, groups: R().groups.length });
  }
  function toast(text, kind = '', hold = .75) {
    const e = $('toast'), y = calm.matches ? 0 : 1; e.textContent = text; e.className = kind; e.getAnimations().forEach(a => a.cancel());
    e.animate([{ opacity: 0, transform: `translateY(${14 * y}px) scale(${1 - .2 * y})` }, { opacity: 1, transform: `translateY(${-4 * y}px) scale(${1 + .06 * y})`, offset: .16 }, { opacity: 1, transform: 'none', offset: .28 }, { opacity: 1, transform: 'none', offset: .8 }, { opacity: 0, transform: `translateY(${-10 * y}px)` }], { duration: hold * 1000 });
  }
  function tray(html, cls = '') { $('msg').className = cls; $('msg').innerHTML = html; $('msg').hidden = !html; $('row').hidden = $('time').hidden = !!html; $('tray').className = html ? cls || 'say' : 'keys'; }

  /* ---------- rounds ---------- */
  function begin(practice) { run = { practice, name: store.name.trim() || skin.player, score: 0, round: 0, hits: 0, streak: 0, best: Infinity, all: [], mine: [], recent: [], won: false, got: 0, bonus: 0 }; startRound(practice ? LAST : 0); }
  function startRound(r) {
    Object.assign(run, { round: r, hits: 0, streak: 0, mine: [], recent: [] }); turn = 0; group = null; chores = []; lastCount = ''; document.activeElement?.blur(); go('count');
    $('app').classList.add('shut'); $('app').dataset.round = r + 1; tray('', 'count'); open(null); hud(); World.timer(null); later(.24, () => { World.settle(r); World.look('play'); layout(); $('app').classList.remove('shut'); });
  }
  function wait(extra = 0) { const [a, b] = R().gap; group = null; goAt = now + extra + mix(a, b, Math.random()); go('gap'); tray(`<span class="quiet">${W.ready}</span>`); Sound.hum(0); World.timer(null); }
  function renderKeys() {
    const row = $('row'), r = R();
    Keys.deal(row, group.keys, { glyph, upright, limit: r.limit, final: !!r.look, w: row.clientWidth, h: row.clientHeight });
    for (let i = 0; i < group.at; i++) Keys.done(i, group.keys[i]);
  }
  function showGroup() {
    // A paused combo must not deal new arrows or award points for solved keys again.
    const r = R(), keys = run.pending?.keys ?? deal(r.groups[turn], run.recent);
    if (!run.pending) run.recent.push(...keys);
    group = new Group(keys, r.limit, r.look ? LEAD : 0);
    group.at = run.pending?.at ?? 0;
    run.pending = null;
    group.fresh = true; tray('');
    renderKeys(); $('time').textContent = r.limit.toFixed(2); $('time').className = '';
    World.path(keys.slice(group.at), !!r.look); go(r.look ? 'look' : 'live');
  }
  function press(dir, t) {
    if (!group || (phase !== 'live' && phase !== 'look')) return; const i = group.at, a = group.press(dir, t); if (a.kind === 'ignored') { if (phase === 'look') toast(W.early, '', .5); return; } if (a.kind !== 'good') return hurt(a.kind);
    run.score += points(run.round, a.left); run.streak++; run.got = group.at; World.act(dir, group.keys[group.at]); Sound.good(run.streak - 1, dir); Keys.done(i, dir);
    if (a.first && !R().look) { run.all.push(a.took); run.mine.push(a.took); run.best = Math.min(run.best, a.took); const good = a.left > .62; toast(`${sec(a.took)} ${good ? 'Clean' : a.left < .2 ? 'Close' : 'Good'}`, good ? 'good' : ''); }
    if (a.done) { turn++; group = null; turn < R().groups.length ? wait() : cleared(); } hud();
  }
  function hurt(kind) {
    run.hits++; run.streak = 0; run.got = group.at; const want = group.keys[group.at]; Keys.lost?.(group.at); group = null; turn++; World.bang(kind, want); Sound.hum(0); Sound.bad(kind); try { navigator.vibrate?.(60); } catch {}
    toast(W[kind], 'bad', 1); $('tray').classList.remove('shake');
    if (run.hits > R().hits) { go('falling'); tray(`<b>${W.slip}</b>`); later(.35, () => { World.fall(); Sound.fall(); }); } else if (turn >= R().groups.length) cleared(); else wait(.75); void $('tray').offsetWidth; $('tray').classList.add('shake'); World.timer(null); hud();
  }
  function cleared() {
    run.bonus = run.hits ? 0 : noHitBonus(run.round); run.score += run.bonus; Sound.hum(0); World.timer(null); go('cleared');
    if (run.round === LAST) { run.score *= 2; run.won = true; if (!run.practice) portal.won(); later(.2, () => { World.win(run.practice ? 'You' : run.name); Sound.win(); }); tray(`<b>${W.won}</b>`); } else { later(.2, () => { World.cheer(); Sound.clear(); }); tray(`<b>${W.cleared(run.round + 1)}</b>${run.bonus ? `<span>${W.bonus} +${num(run.bonus)}</span>` : ''}`); } hud();
  }

  /* ---------- panels ---------- */
  const mean = a => a.length ? sec(a.reduce((x, y) => x + y) / a.length) : 'None', rows = l => l.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('');
  function roll(e, to) { if (calm.matches || !to) { e.textContent = num(to); return; } const a = performance.now(); (function f(t) { const q = clamp((t - a) / 600, 0, 1); e.textContent = num(Math.round(to * (1 - (1 - q) ** 3))); if (q < 1) requestAnimationFrame(f); })(a); }
  function offer() {
    const n = run.round + 1, last = n === LAST, top = store.board[0]?.s; go('offer'); $('oBadge').textContent = n; $('oTitle').textContent = W.cleared(n); roll($('oScore'), run.score);
    $('oFacts').innerHTML = rows([['Average reaction', mean(run.mine)], run.hits ? [W.hits, run.hits] : [W.bonus, '+' + num(run.bonus)], ...(top ? [['Best on this device', num(top)]] : [])]);
    $('oText').textContent = `${last ? W.last : `${W.next(n + 1, skin.rounds[n].name)}: ${sec(ROUNDS[n].limit)} per key, ${W.allowed(ROUNDS[n].hits)}.`} ${W.keep(num(halve(run.score)))}`;
    $('oNext').textContent = last ? W.tryLast : W.tryNext(n + 1, skin.rounds[n].name); $('oStop').textContent = W.stop(num(run.score)); $('live').textContent = `${W.cleared(n)}. Score ${num(run.score)}.`; open('offer');
  }
  function finish(how) {
    const full = run.score, r = run.round, real = !run.practice; if (how === 'lost') run.score = halve(full); go('result'); $('board').hidden = $('rCopy').hidden = $('rFacts').hidden = !real; $('rBadge').textContent = how === 'won' ? (skin.wonBadge ?? '1') : real ? r + 1 : run.got;
    if (!real) { $('rTitle').textContent = how === 'won' ? W.practiceWon : W.practiceLost; $('rScore').textContent = `${how === 'won' ? 8 : run.got} of 8`; $('rText').textContent = how === 'won' ? W.practiceWonNote : W.practiceLostNote; $('rAgain').textContent = 'Practice again'; $('rBack').textContent = 'Back to start'; }
    else {
      const me = { n: run.name, s: run.score, r: how === 'won' ? 6 : r + 1, id: Date.now() }, board = [...store.board, me].sort((a, b) => b.s - a.s).slice(0, 10), rank = board.indexOf(me); store.board = board;
      $('rTitle').textContent = how === 'won' ? W.wonTitle : how === 'stop' ? W.stopped(r + 1) : r === LAST ? W.lostLast(run.got) : W.lost(r + 1); roll($('rScore'), run.score);
      $('rText').textContent = (how === 'won' ? W.wonNote : how === 'lost' ? `${num(full)} cut in half.` : 'You kept every point.') + (rank === 0 ? ' Best score on this device.' : rank > 0 ? ` Number ${rank + 1} on this device.` : '');
      $('rFacts').innerHTML = rows([['Average reaction', mean(run.all)], ['Fastest reaction', run.best < Infinity ? sec(run.best) : 'None']]);
      $('board').replaceChildren(...board.map((b, i) => { const li = document.createElement('li'); if (b === me) li.className = 'me'; for (const [t, x] of [['span', i + 1], ['span', b.n], ['small', b.r === 6 ? 'Won' : b.r === 5 ? 'Final' : 'Round ' + b.r], ['b', num(b.s)]]) { const c = document.createElement(t); c.textContent = x; li.append(c); } return li; }));
      $('rAgain').textContent = 'Play again'; $('rBack').textContent = 'Change player'; $('rCopy').textContent = 'Copy result';
      run.share = `${skin.name}: ${run.name} scored ${num(run.score)}, ${how === 'won' ? W.shareWon : how === 'stop' ? `stopped after round ${r + 1}` : r === LAST ? W.shareLast : W.shareLost(r + 1)}${run.best < Infinity ? `, fastest reaction ${sec(run.best)}` : ''}.`;
    }
    if (real && portal.standalone) run.share += '\n' + location.origin + location.pathname;
    $('live').textContent = $('rTitle').textContent; if (how === 'lost') World.settle(r); World.look('result'); open('result'); $('board').querySelector('.me')?.scrollIntoView({ block: 'nearest' });
  }
  function home() { Sound.wake(); Sound.sleep(false); run = null; chores = []; $('app').dataset.round = ''; go('menu'); World.menu(); hud(); open('menu'); }
  function pause() { if (['count', 'gap', 'look', 'live'].includes(phase)) { if (group) run.pending = group; group = null; chores = []; if ($('app').classList.contains('shut')) { $('app').classList.remove('shut'); World.settle(run.round); World.look('play'); } World.path([]); World.timer(null); Sound.hum(0); go('paused'); open('paused'); Sound.sleep(true); } else if (document.hidden) Sound.sleep(true); }

  /* ---------- one tick. t is in seconds, on the same clock as key presses ---------- */
  function step(t) {
    const dt = clamp(t - now, 0, .05); now = t; const due = chores.filter(c => c[0] <= now); if (due.length) { chores = chores.filter(c => c[0] > now); due.forEach(c => c[1]()); } const age = now - since;
    if (phase === 'count') { const c = String(3 - Math.min(2, Math.floor(age / .5))); if (c !== lastCount) { lastCount = c; const r = R(), s = skin.rounds[run.round]; tray(`<b>${run.round === LAST ? W.final : s.name}</b><span>${sec(r.limit)} per key, ${W.allowed(r.hits)}</span><span>${s.tip}</span><em>${c}</em>`, 'count'); Sound.count(+c); } if (age >= 1.5) { lastCount = ''; wait(); } }
    else if (phase === 'gap') { if (now >= goAt) showGroup(); }
    else if (phase === 'look' || phase === 'live') {
      // Keys were drawn on the last frame, so their clock starts now and never before you could see them.
      if (group.fresh) { group.fresh = false; group.begin(now + (R().look || 0)); beat = 0; if (R().look) Sound.count(2); else { Sound.cue(); Sound.running(run.round); } }
      if (phase === 'look') { if (beat < 1 && now > group.readyAt - .5) { beat = 1; Sound.count(1); } if (now >= group.readyAt) { phase = 'live'; Sound.go(); Sound.running(run.round); toast(W.go, 'good', .5); } }
      const s = { at: group.at, n: group.keys.length, limit: group.limit, elapsed: now - group.start, left: group.due() - now, live: phase === 'live', dir: group.keys[group.at], q: (now - group.start) / group.limit - group.at };
      if (s.live) { Keys.tick(s); $('time').textContent = Math.max(0, s.left).toFixed(2); $('time').className = s.left < s.limit * .35 ? 'hot' : ''; } World.timer(s);
      if (s.live && now > group.due() + .03) { group.fail('late'); hurt('late'); }      // a short grace, so a press made in time but delivered late still counts
    } else if (phase === 'cleared') { if (age > (run.round === LAST ? 3 : 1.15)) run.round === LAST ? finish('won') : offer(); }
    else if (phase === 'falling') { if (age > 1.45) finish('lost'); }
    if (['count', 'gap', 'live'].includes(phase) && run.round < LAST && now >= beatAt) { Sound.beat(beat++); beatAt = Math.max(now, beatAt) + .2 - run.round * .015; }
    World.update(now, dt);
  }
  let manual = false, slow = 0, frames = 0, was = 0;
  function frame(ms) { if (manual) return; step(ms / 1000); if (!frame.blind) World.draw(); const d = ms - was; was = ms; if (World.ready && d < 200 && ++frames > 20) { slow = slow * .96 + d * .04; if (slow > 27 && frames > 90) { World.slowdown?.(); slow = 16; frames = 0; layout(); } } requestAnimationFrame(frame); }

  /* ---------- input ---------- */
  const CODE = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' };
  addEventListener('keydown', e => { if (e.code === 'Escape') return phase === 'paused' ? $('pGo').click() : pause(); const d = CODE[e.code]; if (!d || !PLAYING.includes(phase)) return; e.preventDefault(); if (!e.repeat) press(d, e.timeStamp / 1000); });
  $('pause').onclick = pause;
  $('pQuit').onclick = home;
  $('row').addEventListener('pointerdown', e => {
    const key = e.target.closest('.key:not(.done)');
    if (key && $('pad').hidden) { e.preventDefault(); press(key.dataset.k, e.timeStamp / 1000); }
  });
  for (const b of $('pad').children) { b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); Sound.wake(); press(b.dataset.d, e.timeStamp / 1000); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('down')); b.addEventListener('contextmenu', e => e.preventDefault()); }
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touch = true; }, true);
  const paintPad = () => { for (const b of $('pad').children) b.innerHTML = glyph(b.dataset.d); }, paintMute = () => { const silent = store.muted || portal.muted; $('mute').disabled = portal.muted; $('mute').ariaLabel = portal.muted ? 'Muted by platform' : silent ? 'Enable sound' : 'Mute sound'; $('mute').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/>${silent ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 9a4 4 0 010 6M19.5 6.5a8 8 0 010 11"/>'}</svg>`; $('mute').setAttribute('aria-pressed', silent); };
  portal.listen(() => { Sound.sync(); paintMute(); });
  $('mute').onclick = () => { Sound.wake(); Sound.mute(); paintMute(); $('mute').blur(); };
  $('form').onsubmit = e => { e.preventDefault(); if (!$('start').disabled) { store.name = $('name').value.trim().replace(/\s+/g, ' '); Sound.wake(); begin(false); } };
  $('practise').onclick = () => { Sound.wake(); begin(true); }; $('oNext').onclick = () => { Sound.wake(); startRound(run.round + 1); }; $('oStop').onclick = () => finish('stop'); $('rAgain').onclick = () => { Sound.wake(); begin(run.practice); }; $('rBack').onclick = home;
  $('rCopy').onclick = async () => { try { await navigator.clipboard.writeText(run.share); $('rCopy').textContent = 'Copied'; } catch { $('rText').textContent = run.share; } };
  $('pGo').onclick = () => { Sound.wake(); Sound.sleep(false); go('count'); lastCount = ''; open(null); };
  for (const r of document.querySelectorAll('[name=keys]')) { r.checked = r.value === store.keys; r.onchange = () => { store.keys = r.value; paintPad(); }; }
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : phase === 'paused' || Sound.sleep(false)); addEventListener('resize', layout);

  /* ---------- start ---------- */
  $('name').value = store.name; paintPad(); paintMute(); hud(); open('menu');
  try { World = await skin.world({ canvas: $('stage'), calm, Sound, luxury: store.quality !== 'basic' }); World.menu(); } catch (e) { console.warn('The scene could not load, so the game runs with the keys only.', e); World = NO_SCENE; $('stage').hidden = true; }
  document.querySelector('#title img').addEventListener('load', layout, { once: true });
  document.fonts?.ready.then(layout); layout(); portal.ready(); $('start').disabled = $('practise').disabled = false; $('start').textContent = portal.standalone ? 'Play' : W.start; requestAnimationFrame(frame);
}
