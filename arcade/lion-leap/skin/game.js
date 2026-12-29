// How a game of Lion Leap runs: screens, endless rounds, scoring, input and saving.
// This is Lion Leap's own version of engine/game.js, because its rounds never end. The rules are in climb.js.
import { menu, podium as medals, profileButton } from './festival.js';
import { calm, num } from '../engine/game.js';
import { DIRS, deal, points, noHitBonus, halve } from '../engine/rules.js';
import { synth } from '../engine/synth.js';
import { ranking } from './ranking.js';
import { STAGE, PLACES, STAIRS, level, place, isLettuce, times, leap, flips, hasStairs, stair, Sequence, nameFits, same } from './climb.js';
import { WORDS, pick, fontLink } from './words.js';

const WAY = 'combo', $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TURN = { up: 0, right: 90, down: 180, left: 270 }, LETTER = { up: 'W', left: 'A', down: 'S', right: 'D' };
const CODE = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' };
const NO_SCENE = new Proxy({}, { get: (_, k) => k === 'ready' ? false : () => {} });      // if the scene can't load, the keys alone still work
const PLAYING = ['count', 'gap', 'live', 'stairs', 'step', 'lettuce', 'falling'], PANELS = ['menu', 'profile', 'help', 'ranks', 'tongue', 'result', 'paused'];
const GAP = [.32, .32];                                                                    // seconds of "Ready" before the keys show

const Portal = window.Portal || null;                                                      // the game site around the game, if there is one: ads, sound and saving (portals/shared.js)

function saved(prefix, defaults) {                                                         // saved on this device only
  const mem = {}, out = {}, box = () => Portal?.box || localStorage;
  for (const [k, d] of Object.entries(defaults)) {
    try { const v = box().getItem(prefix + k); mem[k] = v === null ? d : JSON.parse(v); } catch { mem[k] = d; }
    Object.defineProperty(out, k, { get: () => mem[k], set: v => { mem[k] = v; try { box().setItem(prefix + k, JSON.stringify(v)); } catch {} } });
  }
  return out;
}

import { qualityPicker } from '../skin/quality.js';
import { score } from './score.js';
import { BeatSequence, noteRail, ticks } from './rhythm.js';

export async function play(skin) {
  const edition = document.documentElement.dataset.edition;
  const store = saved(edition === 'basic' ? skin.store + 'basic.' : skin.store, { name: '', keys: 'arrows', quality: skin.defaultQuality, film: '', muted: false, combo: [], id: '', lang: '', mine: '' });
  let lang = pick(store.lang, new URLSearchParams(location.search).get('lang'), Portal?.lang, navigator.languages || []), W = WORDS[lang];   // W: every word on the screen (words.js)
  store.id ||= Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join(''); const Rank = ranking(skin.ranking, store.id);   // a hidden id for this device, so a player has one row in the ranking and no login
  const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path transform="rotate(${TURN[d]} 12 12)" d="${skin.arrow}"/></svg>`;
  const glyph = d => store.keys === 'wasd' && !touch ? `<span class="letter">${LETTER[d]}</span>` : arrow(d), upright = d => d === 'up' || d === 'down';

  /* ---------- page ---------- */
  $('app').innerHTML = `
<canvas id="stage" role="img" data-l="scene"></canvas>
<div class="door l"></div><div class="door r"></div>
<header id="hud" class="bare">
  <button id="lang" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><path d="M3 12h18M12 2.8c-5.2 5.4-5.2 13 0 18.4M12 2.8c5.2 5.4 5.2 13 0 18.4"/></svg></button>
  <div id="who"><i id="face" aria-hidden="true"></i><b id="pname"></b></div>
  <div id="score"></div><div id="roundLabel"></div>
  <div id="tools"><button type="button" id="pause" data-l="pause" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h5v16H5zm9 0h5v16h-5z"/></svg></button><button id="mute" type="button" data-l="mute"></button><button id="ask" type="button" data-l="howTo">?</button></div>
</header>
<div id="gauge" role="img"></div>
<div id="tray" hidden>
  <div id="msg"></div>
  <div id="fuse" aria-hidden="true"><i class="l"><b></b></i><i class="r"><b></b></i></div>
  <div id="row" hidden></div><div id="time" hidden></div>
  <div id="combo" aria-hidden="true" hidden><div><b></b><span></span></div></div>
</div>
<div id="toast" aria-hidden="true"></div><div id="live" class="sr" role="status"></div>
<div id="pad" hidden>${DIRS.map(d => `<button type="button" data-d="${d}" class="${upright(d) ? 'v' : 'h'}"></button>`).join('')}</div>
${menu}
<section class="panel" id="help" hidden><div class="card"><h2 data-w="howTo"></h2><ul id="how"></ul>
  <div role="radiogroup" aria-labelledby="keysLab" id="keysAs"><span class="lab" id="keysLab" data-w="keysAs"></span><div class="pick"><div><input type="radio" name="keys" id="kA" value="arrows"><label for="kA">${DIRS.map(arrow).join('')}</label></div><div><input type="radio" name="keys" id="kW" value="wasd"><label for="kW">WASD</label></div></div></div>
  <button class="btn go" type="button" id="hGo" data-w="gotIt"></button></div></section>
<section class="panel" id="ranks" hidden>${medals}<div class="card"><h2 data-w="board"></h2>
  <p class="note" id="kText" role="status"></p><ol class="board" id="kBoard"></ol>${profileButton}<button class="btn go" type="button" id="kGo" data-w="back"></button></div></section>
<section class="panel" id="tongue" hidden><div class="card"><h2 data-w="language"></h2>${Object.entries(WORDS).map(([k, w]) => `<button class="btn" type="button" data-lang="${k}" lang="${k}">${w.own}</button>`).join('')}<button class="btn go" type="button" id="tGo" data-w="back"></button></div></section>
<section class="panel" id="result" hidden><div class="card"><div class="badge" id="rBadge"></div><h2 id="rTitle"></h2><div class="total" id="rScore"></div><p class="note" id="rText"></p><button class="btn" type="button" id="rKeep" hidden></button><div class="facts" id="rFacts"></div><p class="lab" id="bLab"></p><ol class="board" id="board" aria-labelledby="bLab"></ol><button class="btn go" type="button" id="rAgain" data-w="again"></button><div class="two"><button class="btn" type="button" id="rBack" data-w="menu"></button><button class="btn" type="button" id="rCopy"></button></div></div></section>
<section class="panel" id="paused" hidden><div class="card"><h2 data-w="paused"></h2><button class="btn go" type="button" id="pGo" data-w="resume"></button><button type="button" class="btn" id="bank" hidden></button><button type="button" class="btn" id="leave" data-w="quit"></button></div></section>`;

  const qualityLabels = qualityPicker(store, luxury => {
    store.film = ''; World.quality?.(luxury);                                               // choosing Luxury again asks the device for everything it has
    Score.set(luxury); if (phase !== 'paused') Sound.wake();
    layout();
  });
  qualityLabels();
  const syn = synth(store), Sound = Object.assign(syn, skin.sound(syn)), Keys = skin.keys, rail = noteRail();
  if (Portal) { const { wake, sleep, tone, hiss } = syn; Object.assign(syn, { wake() { wake(); if (Portal.silent) sleep(true); }, sleep(on) { sleep(on || Portal.silent); }, tone(...a) { if (!Portal.silent) tone(...a); }, hiss(...a) { if (!Portal.silent) hiss(...a); } }); }   // silent during ads
  const Score = score(store, () => !!Portal?.silent), HOLDS = { menu: 'menu', result: 'still' };                 // the music of the Luxury setting plays over the small sounds, and takes the place of their drum beat
  { const { wake, sleep, mute, beat: drum } = Sound; for (const [k, extra] of Object.entries(Score.on)) { const small = Sound[k]; Sound[k] = (...a) => { small(...a); extra(...a); }; }
    Object.assign(Sound, { wake() { wake(); Score.wake(); }, sleep(on) { sleep(on); Score.sleep(on); }, mute() { mute(); Score.mute(); }, beat(i) { if (!Score.playing) drum(i); } }); Score.set(store.quality !== 'basic'); }
  let World = NO_SCENE, now = 0, phase = 'menu', since = 0, chores = [], touch = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPod|Mobile/i.test(navigator.userAgent);
  const say = s => s.replace(/\{([^|}]*)\|([^}]*)\}/g, (_, key, tap) => touch ? tap : key), task = (n, way) => { const l = level(n, way); return say(W.task(l.keys, l.time)); };   // on a phone nothing is about a keyboard
  let run = null, group = null, goAt = 0, beatAt = 0, beat = 0, lastCount = '';
  const later = (s, fn) => chores.push([now + s, fn]), go = p => { phase = p; since = now; Portal?.play(PLAYING.includes(p), p); };

  /* ---------- layout: tells the scene which part of the window is free ---------- */
  function layout() {
    const app = $('app').getBoundingClientRect(), w = app.width, h = app.height, at = id => { const r = id.getBoundingClientRect(); return { left: r.left - app.left, right: r.right - app.left, top: r.top - app.top, bottom: r.bottom - app.top, height: r.height }; };   // measured from the game's own box: Safari moves the page while the keyboard is open
    const side = h <= 480, wide = w > 820, shown = PANELS.find(id => !$(id).hidden), pad = !$('pad').hidden;
    $('app').classList.toggle('no-pad', !pad); let a;
    if (shown === 'menu') {
      a = {x: 0, y: 0, w, h};
    } else if (shown) {
      const c = at($(shown).querySelector('.card'));
      if (wide || side && shown === 'ranks' && w >= 760) {
        a = c.left > w - c.right ? { x: 0, y: 0, w: c.left, h } : { x: c.right, y: 0, w: w - c.right, h };
      } else a = { x: 0, y: 0, w, h: Math.max(80, c.top - 12) };
    } else {
      const t = at($('tray')), top = at($('hud')).bottom, l = pad && side ? t.left - 8 : 0, r = pad && side ? t.right + 8 : w;
      a = { x: l, y: top, w: r - l, h: t.top - top };
    }
    // Rotating a phone or resizing the embed must not restart the fuse.
    if (!shown && group && (phase === 'live' || phase === 'stairs')) drawKeys();
    const stage = shown === 'ranks' && $('top3').children.length && a.h > 154 && a.w > 260;
    World.podium?.(stage ? $('top3').children.length : 0);
    $('top3').hidden = !stage;
    World.frame(w, h, a, stage ? 'stage' : shown || null);
    const g = $('gauge'); g.hidden = !!shown || !run; g.style.height = clamp(a.h - 40, 90, 330) + 'px';
  }
  function open(id) {
    for (const s of PANELS) $(s).hidden = s !== id;
    $('tray').hidden = !!id; $('pad').hidden = !!id || !touch; $('app').dataset.open = id || ''; $('pause').hidden = !!id;
    if (id === 'ranks') $('alias').firstElementChild.textContent = store.name || W.yourName;
    if (id) {                                                                              // ignore taps left over from play
      $('toast').getAnimations().forEach(a => a.cancel()); const e = $(id); e.scrollTop = 0; e.inert = id !== 'menu';
      setTimeout(() => { e.inert = false; if (id !== 'menu' && !e.hidden) e.querySelector(id === 'profile' ? '#name' : '.go').focus({ preventScroll: true }); }, 420);
    }
    layout();
  }
  function hud(climbed = 0) {
    $('hud').classList.toggle('bare', !run); if (!run) return;
    $('pname').textContent = run.name; $('face').textContent = [...run.name][0].toUpperCase(); $('score').textContent = num(run.score);
    $('roundLabel').textContent = W.round(run.round);
    const at = (run.round - 1) % STAGE + climbed;                                           // the gauge climbs one place, up to its lettuce
    $('gauge').style.setProperty('--at', at / STAGE); $('gauge').ariaLabel = W.round(run.round);
    $('gauge').innerHTML = '<u></u>' + Array.from({ length: STAGE + 1 }, (_, i) => `<i class="${i <= at ? 'lit' : ''}" style="bottom:${i / STAGE * 100}%"></i>`).join('') + `<b>${run.round}</b>`;
  }
  function toast(text, kind = '', hold = .75) {
    const e = $('toast'), y = calm.matches ? 0 : 1; e.textContent = text; e.className = kind; e.getAnimations().forEach(a => a.cancel());
    e.animate([{ opacity: 0, transform: `translateY(${14 * y}px) scale(${1 - .2 * y})` }, { opacity: 1, transform: `translateY(${-4 * y}px) scale(${1 + .06 * y})`, offset: .16 }, { opacity: 1, transform: 'none', offset: .28 }, { opacity: 1, transform: 'none', offset: .8 }, { opacity: 0, transform: `translateY(${-10 * y}px)` }], { duration: hold * 1000 });
  }
  function combo(hit) {                                                                     // the badge beside the keys: how many times over a key scores, and how many right in a row
    const e = $('combo'), on = run?.way === 'combo', n = on ? run.streak : 0, x = on ? times(n, 'combo') : 1, up = hit && x > times(n - 1, 'combo'); e.getAnimations().forEach(a => a.cancel()); World.combo(Math.floor(x / 2), up);
    if (!n) { if (hit === false && !e.hidden && !calm.matches) e.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(40px) rotate(14deg)', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.5,0,.9,.5)' }).onfinish = () => { e.hidden = true; }; else e.hidden = true; return; }
    e.hidden = false; e.dataset.x = x; const [mult, count] = e.firstChild.children; mult.textContent = `×${x}`; count.textContent = n;
    if (up) Sound.combo(x); if (hit && !calm.matches) e.animate([{ transform: up ? 'scale(1.4) rotate(-10deg)' : 'scale(1.1)' }, { transform: 'none' }], { duration: up ? 420 : 150, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function tray(html, cls = '') { $('msg').className = cls; $('msg').innerHTML = html; $('msg').hidden = !html; $('row').hidden = $('time').hidden = $('fuse').hidden = !!html; $('tray').className = html ? cls || 'say' : 'keys'; }

  /* ---------- ads, only on a game site ---------- */
  let resting = false;
  async function rest(kind, next) {                                                         // an ad, if there is one, and then on with the game. The panel waits, so a second tap does nothing
    if (!Portal) return next(true); if (resting) return; resting = true; const e = $(PANELS.find(id => !$(id).hidden)); e.inert = true; e.classList.add('wait');
    const ok = await Portal.ad(kind); resting = false; e.inert = false; e.classList.remove('wait'); next(ok);
  }

  /* ---------- rounds ---------- */
  function begin() {
    run = { crown: crown(), way: WAY, name: store.name.trim() || W.player, score: 0, round: 0, cleared: 0, streak: 0, top: 0, best: Infinity, all: [], checkpoint: null };
    World.wear?.(METAL[crown()] || ''); Rank.start(); climbTo(1);
  }
  function newStage(n) { Object.assign(run, { round: n, recent: [], stairs: null, due: false }); }
  function climbTo(n) { newStage(n); enter(); }
  function enter(continuing = false) {
    group = null; chores = []; lastCount = ''; document.activeElement?.blur();
    // Only the initial launch and a manual resume need a countdown.
    if (continuing) wait(W.places[place(run.round)].name);
    else { go('count'); tray('', 'count'); }
    $('app').classList.add('shut'); open(null); hud(); combo();
    later(.24, () => { settle(); $('app').classList.remove('shut'); });
  }
  const settle = () => { World.settle(run.stairs ? PLACES : place(run.round), run.round); World.look('play'); layout(); };   // the golden stairs come after the last place

  /* ---------- the golden stairs, a bonus in Combo: the same key five times, then the other way ---------- */
  function stairs() { run.due = false; run.stairs = { dir: Math.random() < .5 ? 'left' : 'right', flights: 0, jumps: 0, won: 0, from: run.score, end: Infinity, done: false }; enter(); }
  function flight() {
    const s = run.stairs, dir = s.flights % 2 ? { left: 'right', right: 'left' }[s.dir] : s.dir, keys = Array(STAIRS.run).fill(dir), row = $('row'); group = new Sequence(keys, STAIRS.time); tray(''); row.innerHTML = '';
    drawKeys(); World.path(keys, false, { ...leap(run.round), top: .8 }, s.flights + 1);
    if (s.flights) group.begin(now); else { group.fresh = true; burn(1, STAIRS.time); go('stairs'); }
  }
  function stairKey(dir, t) {
    const s = run.stairs; if (!group || group.fresh || t >= s.end) return;
    if (dir !== group.keys[group.at]) return hurt('wrong');
    const i = group.at; group.at++; group.over = group.at === group.keys.length; s.jumps++; const won = stair(run.round, group.over) * times(run.streak, run.way); s.won += won; run.score += won;
    World.act(dir, group.over ? 2 : 0); Sound.good(Math.min(10, i + s.flights)); Keys.done(i, dir); pop($('score')); if (group.over) { s.flights++; Sound.combo(Math.min(5, s.flights)); flight(); } hud();
  }
  function topOut() { const s = run.stairs; group = null; s.done = true; World.path([]); World.cheer(); Sound.hum(0); Sound.clear(); go('step'); tray(`<b>+${num(s.won)}</b><span>${W.stairs.jumps(s.jumps)}</span>`); }
  const pop = e => { if (!calm.matches) e.animate([{ transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }); };
  const jolt = () => { $('tray').classList.remove('shake'); void $('tray').offsetWidth; $('tray').classList.add('shake'); };

  /* ---------- the next keys ---------- */
  function wait(title = W.ready) {
    $('combo').style.setProperty('--hold', 1); $('combo').classList.remove('low'); group = null; goAt = now + GAP[0] + Math.random() * (GAP[1] - GAP[0]); go('gap'); Sound.hum(0);
    tray(`<b class="ready">${title}</b><span>${W.round(run.round)}${W.colon}${task(run.round, run.way)}</span>`);
  }
  function nearby(n, gap) {                                                                 // random keys, but of a few tries the one that keeps the lion over the festival
    let best, least = Infinity; for (let i = 0; i < 12 && least > 0; i++) { const keys = deal(n, run.recent), far = World.strays(keys, gap) || 0; if (far < least) { best = keys; least = far; } } return best;
  }
  let rowShape = '';
  function drawKeys() {
    const row = $('row');
    row.classList.toggle('rhythm', !!group.target);
    const w = row.clientWidth, h = row.clientHeight;
    const shape = [w,h,touch,store.keys].join('/');
    if (rowShape === shape && row.childElementCount) return;
    rowShape = shape;
    if (group.target) return rail.deal(row, group.keys, { glyph, upright, w, h, sequence: group });
    Keys.deal(row, group.keys, { glyph, upright, limit: group.limit, w, h });
    if (group.at) {
      const tiles = row.querySelectorAll('.key');
      for (let i = 0; i < group.at; i++) {
        tiles[i].classList.remove('now');
        tiles[i].classList.add('done');
      }
      tiles[group.at]?.classList.add('now');
    }
  }
  function showKeys() {
    const l = level(run.round, run.way), jump = leap(run.round), keys = nearby(l.keys, jump.gap), row = $('row'); run.recent = keys; group = new BeatSequence(keys, run.round); run.mark = [run.score, run.streak]; tray(''); row.innerHTML = '';
    drawKeys(); $('time').textContent = '1 / ' + keys.length; $('time').className = ''; World.path(keys, isLettuce(run.round), jump); go('live');
  }
  function burn(q, left) { $('fuse').style.setProperty('--left', q); $('time').textContent = left.toFixed(2); $('time').className = q < .3 ? 'hot' : ''; }
  function press(dir, t) {
    if (phase === 'stairs') return stairKey(dir, t); if (!group || phase !== 'live') return; const i = group.at, a = group.press(dir, t); if (a.kind === 'ignored') return;
    if (a.kind === 'early') return toast(W.early, '', .42); if (a.kind !== 'good') return hurt(a.kind);
    run.streak++; run.top = Math.max(run.top, run.streak); run.score += points(run.round - 1, a.left) * times(run.streak, run.way); World.act(dir, flips(run.streak)); Sound.good(run.streak - 1, dir); rail.done(i);
    if (a.first) { run.all.push(a.took); run.best = Math.min(run.best, a.took); }
    combo(true); pop($('score'));
    if (a.done) cleared(a.left);
    else {
      $('time').textContent = (group.at + 1) + ' / ' + group.keys.length;
      toast(a.error < .085 ? W.perfect : W.good, a.error < .085 ? 'good' : '', Math.min(group.interval, .5));
      hud();
    }
  }
  function hurt(kind) {
    run.streak = 0; const want = group.keys[group.at]; (group.target ? rail : Keys).lost(group.at); group = null; World.bang(kind, want); Sound.hum(0); Sound.bad(kind); try { navigator.vibrate?.(60); } catch {}
    toast(kind === 'late' ? W.late : say(W.wrong), 'bad', 1);
    go('falling'); tray(`<b>${W.slips}</b>`); later(.35, () => { World.fall(); Sound.fall(); });
    jolt(); hud(); combo(false);
  }
  function cleared(left) {
    const n = run.round; group = null; run.cleared++; Sound.hum(0); World.glad(); toast(left > .72 ? W.perfect : W.good, left > .72 ? 'good' : '', .48);
    if (!isLettuce(n)) { run.round++; run.due = hasStairs(n, run.way); go('step'); tray(`<b>${W.cleared(n)}</b>`); hud(); return; }
    const bonus = noHitBonus(n / STAGE - 1); run.score += bonus;
    run.checkpoint = { round: n, score: run.score, top: run.top, best: run.best, samples: run.all.length };
    $('live').textContent = W.score(n, num(run.score));
    toast(`+${num(bonus)}`, 'good', 1.2);
    go('lettuce'); Portal?.cheer?.(); tray(`<b>${W.lettuce}</b>`, 'won'); hud(1); later(.2, () => { World.win(run.name, W.scroll); Sound.win(); });
  }

  /* ---------- panels ---------- */
  const mean = a => a.length ? W.sec(a.reduce((x, y) => x + y) / a.length) : W.none, rows = l => l.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('');
  function roll(e, to) { if (calm.matches || !to) { e.textContent = num(to); return; } const a = performance.now(); (function f(t) { const q = clamp((t - a) / 600, 0, 1); e.textContent = num(Math.round(to * (1 - (1 - q) ** 3))); if (q < 1) requestAnimationFrame(f); })(a); }
  function bank() {
    if (phase !== 'paused' || !run.checkpoint) return;
    const { round, score, top, best, samples } = run.checkpoint;
    Object.assign(run, { round, score, top, best, stairs: null }); run.all.length = samples;
    Sound.sleep(false); finish('stop');
  }
  function finish(how) {
    const full = run.score, n = run.round, fell = how === 'lost'; if (fell) run.score = halve(full); go('result');
    $('rBadge').textContent = n; $('rTitle').textContent = fell ? W.fell(n) : W.stopped(n);
    run.lost = fell && run.score && Portal?.rewards && !Rank.on ? full : 0; $('rKeep').hidden = !run.lost; $('rText').hidden = !!run.lost; $('rKeep').textContent = W.keep(num(full)); tell({ n: run.name, s: run.score, r: n, id: Date.now() }, fell, full);
    $('rFacts').innerHTML = rows([[W.average, mean(run.all)], [W.fastest, run.best < Infinity ? W.sec(run.best) : W.none], [W.inRow, run.top]]);
    $('live').textContent = $('rTitle').textContent; World.settle(place(n), n); World.look('result'); open('result');
  }
  function tell(me, fell, full) {                                                            // saves the score and shows it
    const board = uniq([...store[run.way].filter(b => b.id !== me.id), me]).slice(0, 10), n = run.round; store[run.way] = board; run.me = me; roll($('rScore'), me.s);
    run.note = fell && (me.s < full || !full) ? W.half(num(full)) : W.whole; $('rText').textContent = run.note + (board[0] === me ? W.record : '');
    hand(me);
    $('rCopy').textContent = W.copy; run.share = W.share(run.name, num(run.score), fell, n, run.top, run.best < Infinity ? W.sec(run.best) : '');
    if (skin.shareUrl) run.share += '\n' + skin.shareUrl;
  }
  function keep(ok) {                                                                       // the ad was watched to the end: the lost half comes back, once
    if (!ok || !run?.lost) return; const full = run.lost; run.lost = 0; run.score = full; run.me.s = full; $('rKeep').hidden = true; $('rText').hidden = false; tell(run.me, true, full); layout(); $('rAgain').focus({ preventScroll: true });
  }
  function list(el, rows) {                                                                 // the rows of a ranking: [place, name, score, round, is it you]
    el.replaceChildren(...rows.map(([at, n, s, r, me]) => { const li = document.createElement('li'); if (me) li.className = 'me'; for (const [t, x] of [['span', at], ['span', n], ['small', W.round(r)], ['b', num(s)]]) { const c = document.createElement(t); c.textContent = x; li.append(c); } return li; })); el.scrollTop = 0; const me = el.querySelector('.me'); if (me) el.scrollTop = me.offsetTop - el.offsetTop - el.clientHeight / 2 + 16;
  }
  // a name is there once in every list, with its best score
  const uniq = rows => { const seen = new Set(); return [...rows].sort((a, b) => b.s - a.s).filter(b => !seen.has(same(b.n)) && seen.add(same(b.n))); };
  const own = way => uniq([...store[way], ...(Portal ? skin.rivals[way].map(([s, r], i) => ({ n: W.rivals[i], s, r })) : [])]), table = rows => rows.map((b, i) => [i + 1, b.n, b.s, b.r, same(b.n) === same(Rank.on ? store.mine : store.name)]);
  const METAL = ['gold', 'silver', 'bronze'];
  const podium = () => topScores === undefined ? [] : (topScores || own(WAY)).slice(0, 3);
  const crown = () => { const me = same(Rank.on ? store.mine : store.name); return Portal || topScores ? podium().findIndex(b => me && same(b.n) === me) : -1; };
  function crowned(was) { const at = crown(); if (at < 0 || was >= 0 && at >= was) return; World.wear?.(METAL[at], true); Sound.combo(5); $('rText').hidden = false; $('rText').textContent = $('live').textContent = W.crown[at]; layout(); }
  async function hand(me) {                                                                 // hands in the score, and shows where it lands. The list keeps its height meanwhile, so the buttons don't move
    const { way } = run, was = run, stood = crown(); list($('board'), table(own(way))); if (Portal) crowned(run.crown); $('bLab').textContent = Portal ? W.place : W.local; $('board').classList.toggle('steady', Rank.on); if (!Rank.on || !me.s) return;
    $('bLab').textContent = W.sending; const got = await Rank.send(me.n, way, me.s, me.r); if (run !== was) return; if (got?.taken) { store.mine = ''; $('bLab').textContent = W.takenNow; return; } if (!got) { $('bLab').textContent = `${W.local}${W.stop1}${W.offline}`; return; }
    const { top, best, rank: at } = got; topScores = top; store.mine = me.n; $('bLab').textContent = at ? W.number(num(at)) : W.climbing; $('live').textContent = $('bLab').textContent; list($('board'), [...top.map((b, i) => [i + 1, b.n, b.s, b.r, b.me]), ...(top.some(b => b.me) ? [] : [[at ? num(at) : '…', me.n, best.s, best.r, true]])]);
    if (best.s > me.s) $('rText').textContent = run.note + W.still(num(best.s)); crowned(stood);
  }
  function tags() { if ($('top3').hidden || !World.names) return; const size = clamp(World.ppm * .19, 14, 23), w = Math.max(World.ppm * 1.5, size * 6.1); $('top3').classList.toggle('far', World.ppm < 30); $('top3').style.fontSize = size + 'px'; World.names()?.forEach(([x, y], i) => { const li = $('top3').children[i]; if (li) { li.style.width = w + 'px'; li.style.transform = `translate(${x - w / 2}px,${y}px)`; } }); }   // each name hangs on its lion's pole
  let topScores;   // undefined while loading, null if the server is unavailable
  function target() {
    const best = podium(); $('top3').replaceChildren(...table(best).map(([at, n, s, , me]) => { const li = document.createElement('li'); if (me) li.className = 'me'; if (wide(n) > 8) li.classList.add('long'); for (const [k, x] of [['i', at], ['b', n], ['span', W.short(s)]]) { const c = document.createElement(k); c.textContent = x; li.append(c); } return li; }));
    layout(); tags();
  }
  async function news() {
    target();
    const got = await Rank.top(WAY) || await Rank.top(WAY);
    topScores = got?.top || topScores || null;
    target();
  }
  let asked = 0;
  async function ranks() {
    const n = ++asked; list($('kBoard'), []); $('kText').textContent = W.loading; const got = await Rank.top(WAY); if (n !== asked) return;
    const rows = table(got ? got.top : own(WAY)); list($('kBoard'), rows); $('kText').textContent = got ? (rows.length ? '' : W.empty) : (Rank.on ? W.offline + W.stop1 : '') + (Portal ? W.robots : rows.length ? W.bestHere : W.emptyHere); layout();
  }
  function home() {
    run = null; group = null; chores = []; go('menu'); World.menu(); hud(); combo();
    Sound.hum(0); Sound.sleep(false); $('app').classList.remove('shut'); news(); open('menu');
  }
  function editName() {
    $('name').value = store.name;
    $('nameErr').hidden = true;
    $('publicNotice').hidden = !Rank.on;
    open('profile');
  }
  function pause(show = 'paused') {
    if (['count', 'gap', 'live', 'stairs', 'step', 'lettuce'].includes(phase)) {
      // The award is already paid. Resuming must start on the other side of the checkpoint.
      if (phase === 'lettuce') { newStage(run.round + 1); settle(); }
      $('bank').hidden = !run.checkpoint;
      if (run.checkpoint) $('bank').textContent = W.bank(run.checkpoint.round, num(run.checkpoint.score));
      if (phase === 'live') { [run.score, run.streak] = run.mark; hud(); combo(); }          // the round is dealt again, so its keys can't score twice
      const s = run.stairs; run.again = !!s; if (s && !s.done) { run.score = s.from; hud(); } else if (s) run.stairs = null;   // the stairs start over, unless they were finished
      group = null; chores = []; if ($('app').classList.contains('shut')) { $('app').classList.remove('shut'); settle(); }
      World.path([]); Sound.hum(0); go('paused'); open(show);
    }
    Sound.sleep(true);
  }
  function resume() { Sound.wake(); Sound.sleep(false); lastCount = ''; if (run.due || run.stairs) stairs(); else if (run.again) enter(); else { go('count'); open(null); } run.again = false; }
  let behind = null;                                                                        // the panel to go back to when the hints close
  function help(on) {
    if (resting) return;
    const shown = PANELS.find(id => !$(id).hidden); if (on && shown === 'ranks') { open('menu'); return help(true); } if (!on) { behind ? open(behind) : resume(); return; } if (shown === 'help') return help(false);
    behind = shown || null; if (shown) open('help'); else pause('help');
  }

  /* ---------- one tick. t is in seconds, on the same clock as key presses ---------- */
  function step(t) {
    const dt = clamp(t - now, 0, .05); now = t; const due = chores.filter(c => c[0] <= now); if (due.length) { chores = chores.filter(c => c[0] > now); due.forEach(c => c[1]()); } const age = now - since;
    if (phase === 'count' && run.stairs) {
      if (!lastCount) { lastCount = 'stairs'; tray(`<b>${W.stairs.name}</b><span>${W.stairs.tip}</span><span>${W.stairs.bonus(STAIRS.time)}</span>`, 'count'); }
      if (age >= 1.25) { lastCount = ''; flight(); }
    } else if (phase === 'count') {
      const c = String(3 - Math.min(2, Math.floor(age / .5)));
      if (c !== lastCount) { lastCount = c; const s = W.places[place(run.round)]; tray(`<b>${s.name}</b><span>${W.round(run.round)}${W.colon}${task(run.round, run.way)}</span><span>${say(s.tip)}</span><em>${c}</em>`, 'count'); Sound.count(+c); }
      if (age >= 1.5) { lastCount = ''; run.round === 1 ? showKeys() : wait(); }
    }
    else if (phase === 'gap') { if (now >= goAt) showKeys(); }
    else if (phase === 'live') {
      // Keys were drawn on the last frame, so their clock starts now and never before you could see them.
      if (group.fresh) {
        group.fresh = false;
        group.begin(now, Score.align(group.lead));
        beat = 0; Sound.cue(); Sound.running(place(run.round));
      }
      // A Basic player hears the drum and a Luxury player hears the same pulse in the score.
      if (rail.tick(now)) Sound.beat(0);
      const q = clamp((group.due() - now) / (group.interval + group.window), 0, 1);
      $('combo').style.setProperty('--hold', q);
      $('combo').classList.toggle('low', q < .25);
      if (now > group.due() + .03) { group.fail('late'); hurt('late'); }                    // a short grace, so a press made in time but delivered late still counts
    }
    else if (phase === 'stairs') {
      const s = run.stairs; if (group.fresh) { group.fresh = false; group.begin(now); s.end = now + STAIRS.time; beat = 0; Sound.cue(); Sound.running(4); }
      const left = Math.max(0, s.end - now); burn(left / STAIRS.time, left); if (now > s.end + .03) topOut();
    }
    else if (phase === 'step') { if (run.stairs) { if (age > .85) { run.stairs = null; enter(true); } } else if (age > .36) run.due ? stairs() : showKeys(); }
    else if (phase === 'lettuce' && age > 1.5) { newStage(run.round + 1); enter(true); }
    else if (phase === 'falling') { if (age > 1.45) finish('lost'); }
    if (['count', 'gap', 'stairs', 'step'].includes(phase) && now >= beatAt) { Sound.beat(beat++); beatAt = Math.max(now, beatAt) + ticks[place(run.round)]; }
    if (phase !== 'paused') Score.where(HOLDS[phase] || 'play', run ? place(run.round) : 0, run?.stairs ? 4 : !run ? 0 : run.way === 'combo' ? Math.floor(times(run.streak, 'combo') / 2) : Math.min(2, run.streak / 24));
    World.update(now, dt);
  }
  let manual = false, slow = 0, frames = 0, was = 0, filmed = false, quick = 99, lap = [], stuck = 0, loaded = false;
  // How fast this screen can go when it has little to draw. A phone that saves power shows 30 pictures a second whatever we do, and then a plainer picture would not help
  const tick = d => { lap = [...lap.slice(-3), d]; if (lap.length > 3) quick = Math.min(quick, lap.reduce((a, b) => a + b) / 4); }, idle = ms => { if (loaded) return; if (was) tick(ms - was); was = ms; requestAnimationFrame(idle); };
  /** Keeps the game quick. When the picture can't keep up, it gives up its dearest effects between two groups of keys, and the device remembers that. */
  function pace(d) {
    tick(d); if (d >= 200 && (document.hidden || ++stuck < 4)) return; if (d < 200) stuck = 0;       // one long wait is only a hidden page
    if (++frames <= 20) return; slow = slow * .96 + Math.min(d, 200) * .04;
    if (frames < 90 || slow < Math.max(World.tier > 0 ? 21 : 27, quick * 1.25) || slow < 45 && ['live', 'stairs'].includes(phase)) return;
    World.slowdown?.(); if (World.tier >= 0) store.film = World.tier; slow = 16; frames = 0; layout();
  }
  function frame(ms) { if (manual) return; step(ms / 1000); const lit = !!World.titled; if (lit !== filmed) { filmed = lit; $('app').classList.toggle('film', lit); } if (!frame.blind && (lit || $('menu').hidden || store.quality === 'basic')) World.draw(); tags(); const d = ms - was; was = ms; if (World.ready) pace(d); requestAnimationFrame(frame); }

  /* ---------- input ---------- */
  for (const e of ['pointerup', 'keydown']) addEventListener(e, () => { if (phase === 'menu' && !Score.playing) Sound.wake(); }, { passive: true });   // the first tap on the menu starts its music
  addEventListener('keydown', e => {
    if (e.defaultPrevented || resting) return;
    if (e.code === 'Space' && PLAYING.includes(phase)) { e.preventDefault(); return pause(); }
    if (e.code === 'Escape' && !Portal?.noEsc) {
      if (!$('ranks').hidden || !$('tongue').hidden || !$('profile').hidden) return open('menu');
      if (!$('help').hidden) return help(false);
      if (!$('paused').hidden) return resume();
      return pause();
    }
    if (!$('menu').hidden && e.target === document.body && !e.repeat) {
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); $('start').click(); }
      if (['ArrowDown','ArrowUp'].includes(e.code)) { e.preventDefault(); $('start').focus(); }
    }
    const d = CODE[e.code];
    if (!d || !PLAYING.includes(phase)) return;
    e.preventDefault();
    if (!e.repeat) press(d, e.timeStamp / 1000);
  });
  $('row').addEventListener('pointerdown', e => {
    const tile = e.target.closest('.key:not(.done)');
    if (tile && !touch) { e.preventDefault(); Sound.wake(); press(tile.dataset.k, e.timeStamp / 1000); }
  });
  for (const b of $('pad').children) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); Sound.wake(); press(b.dataset.d, e.timeStamp / 1000); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('down')); b.addEventListener('contextmenu', e => e.preventDefault());
  }
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !touch) { touch = true; hands(); layout(); } }, true);
  const hands = () => { $('hint').textContent = say(W.hint); $('keysAs').hidden = touch; $('how').innerHTML = [...W.how, ...(Rank.on || Portal ? [W.prize] : []), ...(Rank.on ? [W.online] : [])].map((h, i) => `<li>${say(h)}${touch && !i ? W.gap + W.thumbs : ''}</li>`).join(''); paintPad(); };
  const paintPad = () => { for (const b of $('pad').children) b.innerHTML = glyph(b.dataset.d); }, paintMute = () => { $('mute').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/>${store.muted ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 9a4 4 0 010 6M19.5 6.5a8 8 0 010 11"/>'}</svg>`; $('mute').setAttribute('aria-pressed', store.muted); };
  const refuse = why => { $('nameErr').textContent = why; $('nameErr').hidden = false; $('name').setAttribute('aria-invalid', true); $('name').focus(); layout(); }, robots = Object.values(WORDS).flatMap(w => w.rivals.map(same));
  async function named() {                                                                  // every name belongs to one player. Without a connection the game goes on, and the server decides when the score comes in
    const n = $('name').value.trim().replace(/\s+/g, ' '), b = $('saveName'); if (!nameFits(n)) return refuse(W.badName); if (Portal && robots.includes(same(n))) return refuse(W.taken); $('name').value = n; $('nameErr').hidden = true; $('name').setAttribute('aria-invalid', false); if (!Rank.on) return true;
    const ask = Rank.claim(n).then(yes => { if (yes) store.mine = n; else if (yes === false && same(store.mine) === same(n)) store.mine = ''; return yes; }); if (same(store.mine) === same(n)) return true;
    b.disabled = true; b.textContent = W.checking; const yes = await Promise.race([ask, new Promise(r => setTimeout(r, 3000, null))]); b.disabled = false; b.textContent = W.save; return yes === false ? refuse(W.taken) : !$('profile').hidden && $('name').value === n;
  }
  $('mute').onclick = () => { Sound.wake(); Sound.mute(); paintMute(); $('mute').blur(); };
  $('alias').onclick = editName;
  $('form').onsubmit = async e => {
    e.preventDefault();
    if ($('saveName').disabled || !await named()) return;
    store.name = $('name').value;
    open('menu');
  };
  $('name').oninput = () => { $('nameErr').hidden = true; };
  $('pause').onclick = () => pause();
  $('leave').onclick = home;
  $('bank').onclick = bank;
  $('start').onclick = () => {
    if ($('menu').hidden || resting) return;
    Sound.wake();
    if (Rank.on && !store.name) return editName();
    rest('first', begin);
  };
  $('back').onclick = () => open('menu'); $('ask').onclick = () => { $('ask').blur(); help(true); }; $('hGo').onclick = () => help(false);
  $('all').onclick = () => { open('ranks'); ranks(); }; $('kGo').onclick = () => open('menu');
  $('rAgain').onclick = () => { Sound.wake(); rest('game_over', begin); }; $('rKeep').onclick = () => { Sound.wake(); rest('reward', keep); }; $('rBack').onclick = home;
  $('rCopy').onclick = async () => { try { await navigator.clipboard.writeText(run.share); $('rCopy').textContent = W.copied; } catch { $('rText').textContent = run.share; } };
  $('pGo').onclick = resume; $('lang').onclick = () => { $('lang').blur(); open('tongue'); }; $('tGo').onclick = () => open('menu'); for (const b of document.querySelectorAll('[data-lang]')) b.onclick = () => { store.lang = b.dataset.lang; speak(b.dataset.lang); open('menu'); };
  for (const r of document.querySelectorAll('[name=keys]')) { r.checked = r.value === store.keys; r.onchange = () => { store.keys = r.value; paintPad(); }; }
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : phase === 'paused' || Sound.sleep(false)); addEventListener('resize', layout); new ResizeObserver(layout).observe($('app'));   // Safari can change the size without a resize event

  /* ---------- words: fills every text that stays on the page. The rest is written when its screen opens ---------- */
  const wide = n => [...n].reduce((s, c) => s + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7ff\uf900-\ufaff\uff00-\uff60]/.test(c) ? 1.75 : 1), 0);
  function speak(to) {
    lang = to; W = WORDS[lang]; qualityLabels(...W.graphics); document.documentElement.lang = lang; document.title = edition ? W.name + ' · ' + W.graphics[edition === 'basic' ? 1 : 2] : W.name; const link = Portal ? '' : fontLink(lang); if (link && !document.querySelector(`link[href="${link}"]`)) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: link }));
    for (const e of document.querySelectorAll('[data-w]')) e.textContent = W[e.dataset.w]; for (const e of document.querySelectorAll('[data-l]')) e.ariaLabel = W[e.dataset.l];
    document.querySelector('#title h1').replaceChildren(...W.title.map(t => Object.assign(document.createElement('span'), { textContent: t }))); for (const s of document.querySelectorAll('#title h1 span')) s.dataset.t = s.textContent;
    for (const b of $('pad').children) b.ariaLabel = W.dirs[b.dataset.d]; for (const b of document.querySelectorAll('[data-lang]')) { const on = b.dataset.lang === lang; b.classList.toggle('on', on); b.ariaPressed = on; }
    $('name').placeholder = W.yourName; $('lang').ariaLabel = lang === 'en' ? W.language : `${W.language} (Language)`; hands(); target(); document.fonts?.ready.then(layout);
  }

  /* ---------- start ---------- */
  if (Portal) { Portal.pause = () => pause(); Portal.sound = () => Sound.sleep(document.hidden || phase === 'paused'); const n = [...(Portal.name || '')].slice(0, 12).join(''); if (!store.name) store.name = nameFits(n) && !robots.includes(same(n)) ? n : W.player; }
  $('name').value = store.name; paintMute(); hud(); speak(lang); open('menu');

  const initial = store.quality !== 'basic'; requestAnimationFrame(idle);
  try {
    World = await skin.world({ canvas: $('stage'), calm, Sound, luxury: initial, film: store.film });
    if (initial !== (store.quality !== 'basic')) World.quality?.(!initial);
    World.menu();
  } catch (e) { console.warn('The scene could not load, so the game runs with the keys only.', e); World = NO_SCENE; $('stage').hidden = true; }
  news(); document.fonts?.ready.then(layout); layout(); $('start').disabled = false; Portal?.loaded?.(); loaded = true; requestAnimationFrame(frame);
}
