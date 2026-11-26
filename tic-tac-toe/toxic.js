/*
 * YOU THINK YOU CAN WIN? — UI, insults and escalating chaos around the
 * unbeatable engine in game.js (window.TTT).
 *
 * Flow: a window asks who starts → play → a toxic result window asks who starts
 * the next one → … → at 10 straight losses the game ends for this tab and the
 * insults never stop. Stats live in sessionStorage, so reloading doesn't help;
 * closing the tab does.
 */
(function () {
  'use strict';

  const T = window.TTT;
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => reduced.matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const LOSER_AT = 10;
  const SFX = window.SFX || new Proxy({}, { get: () => () => {} });

  /** Returns a function that draws from `arr` without repeats until it runs out. */
  function deck(arr) {
    let pile = [];
    let last;
    return () => {
      if (!pile.length) {
        pile = arr.slice();
        for (let i = pile.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pile[i], pile[j]] = [pile[j], pile[i]];
        }
        if (pile.length > 1 && pile[pile.length - 1] === last) pile.unshift(pile.pop());
      }
      last = pile.pop();
      return last;
    };
  }
  const decks = {};
  const draw = (key, arr) => (decks[key] || (decks[key] = deck(arr)))();

  /* ------------------------------------------------------------------------
   * Copy. Every insult is about the game, never about the person.
   * --------------------------------------------------------------------- */
  const COPY = {
    introMsg: 'Oh look. Another human. How original. Pick who suffers first. It won\'t change the ending.',
    introBackMsg: 'Back again? Refreshing the page doesn\'t refresh your skills. Pick who starts.',
    lossTitles: ['YOU LOST.', 'L.', 'DEFEATED. AGAIN.', 'EMBARRASSING.', 'PREDICTABLE.'],
    lossMsgs: [
      'Was that your best? Don\'t answer. I already know.',
      'I\'d say "good game", but I don\'t lie.',
      'That was fun. For one of us.',
      'I\'ve seen calculators put up a better fight. Turned off.',
      'Your strategy has been reviewed. It was not found.',
      'Even your mouse looked embarrassed.',
      'Another one for the highlight reel. Mine.',
      'You lost at tic-tac-toe. Let that sink in.',
    ],
    drawMsgs: [
      'A draw is just a loss with better PR. It counts.',
      'You survived. That\'s not the same as winning.',
      'Congratulations on not losing. Here, that\'s still losing.',
      'I let you draw. Out of pity. Counted as a loss.',
    ],
    almost: 'One more loss and you\'re officially a loser. No pressure. (There is pressure.)',
    asks: ['WHO STARTS THE NEXT HUMILIATION?', 'AGAIN? WHO STARTS?', 'PICK WHO STARTS. IT WON\'T HELP.', 'WHO SUFFERS FIRST THIS TIME?'],
    bubbleStart: ['Fine. Let\'s get this over with.', 'Go ahead. Impress me. (You won\'t.)', 'I\'ve cleared 0.0001 seconds in my schedule for this.'],
    bubbleAiFirst: ['I\'ll go first. Someone here should know what they\'re doing.', 'Machine first. Watch and learn. Mostly watch.'],
    humanMove: [
      'Interesting. Wrong, but interesting.', 'That\'s the move you went with? Bold.', 'I predicted that three moves ago.',
      'Cute.', 'You clicked that with so much confidence. Adorable.', 'Noted. Laughed. Moving on.', 'Hmm. No.',
    ],
    aiMove: [
      'Your turn to make it worse.', 'That\'s called strategy. Look it up.', 'Go on. Disappoint me.',
      'Your move. Take your time. It won\'t help.', 'Feel that? That\'s the walls closing in.',
    ],
    idle: ['Any day now.', 'Are you thinking or buffering?', 'Take your time. I have infinite.', 'Blink twice if you need help.'],
    aiWin: ['GG. Well, G for me.', 'Too easy.', 'And that\'s how it\'s done.', 'HA.'],
    draw: ['A draw. Adorable.', 'You survived. Barely. Doesn\'t count.'],
    statusYour: ['YOUR MOVE.', 'YOUR MOVE, HUMAN.', 'YOUR TURN. TRY NOT TO PANIC.', 'YOUR MOVE. EVERYONE IS WATCHING.'],
    statusWaiting: 'WAITING FOR YOU TO PICK WHO STARTS…',
    statusLoss: ['YOU LOST. SHOCKING NO ONE.', 'DEFEAT CONFIRMED.', 'RESULT: EXACTLY AS PREDICTED.'],
    statusDraw: ['DRAW. ALSO A LOSS.', 'DRAW. COUNTED AS A LOSS.'],
    thinking: [
      'Calculating how badly you\'re about to lose...', 'Checking if humans have a chance...',
      'Consulting superior intelligence...', 'This move is probably obvious to everyone except you.',
      'AI is trying not to laugh...', 'Pretending this is difficult...',
    ],
    invalid: {
      taken: ['Taken. Like your chances.', 'Occupied. Try an EMPTY one, genius.'],
      wait: ['Wait your turn.', 'Patience. I\'m busy winning.'],
      over: ['It\'s over. Let it go.', 'Clicking harder won\'t change the result.'],
    },
    exit: ['Running away. Correct choice.', 'Bye. I\'ll tell everyone you tried.'],
    confidence: [[0, 'UNREASONABLY HIGH'], [2, 'SUSPICIOUSLY HIGH'], [4, 'DECLINING'], [6, 'CRITICAL'], [8, 'CLINICALLY ABSENT'], [10, 'NOT FOUND']],
    banner: [
      'WARNING: HUMAN PERFORMANCE BELOW EXPECTATIONS', 'AI WIN STREAK ONGOING', 'PLEASE DO NOT TAP THE GLASS',
      'YOUR CONFIDENCE HAS BEEN FLAGGED AS MISINFORMATION', 'YOU ARE NOT HIM',
    ],
    loserBubble: ['LOSER.', 'Still here? The tab has an X. Use it.', 'I could do this forever. Literally.', 'Ten. In a row. At tic-tac-toe.'],
  };

  const POPUPS = [
    { kind: 'error', bar: 'SYSTEM ERROR', title: 'SYSTEM ERROR', msg: 'Human intelligence.exe has stopped responding.' },
    { kind: 'error', bar: 'FATAL EXCEPTION', title: 'STRATEGY NOT FOUND', msg: 'Did you ever install one?' },
    { kind: 'error', bar: 'ERROR 404', title: 'WINNING MOVE NOT FOUND', msg: 'It never existed. We checked. Twice.' },
    { kind: 'warning', bar: 'CRITICAL WARNING', title: 'CRITICAL WARNING', msg: 'Your confidence is significantly higher than your actual skill.' },
    { kind: 'warning', bar: 'LOW SKILL WARNING', title: 'SKILL LEVELS CRITICAL', msg: 'Please insert brain to continue.' },
    { kind: 'warning', bar: 'HAZARD', title: 'SIDE EFFECTS MAY OCCUR', msg: 'Prolonged exposure to this game may cause humility.' },
    { kind: 'ai', bar: 'AI NOTIFICATION', title: 'AI NOTIFICATION', msg: 'Your opponent is beginning to feel sorry for you.' },
    { kind: 'ai', bar: 'INCOMING MESSAGE', title: 'gg ez', msg: 'Sent from UNIT-0. Read receipts on.' },
    { kind: 'ai', bar: 'AI NOTIFICATION', title: 'SUPPORT GROUP CREATED', msg: 'You are the only member. Attendance is mandatory.' },
    { kind: 'ai', bar: 'TRANSMISSION', title: 'YOU ARE NOT HIM.', msg: 'And you never will be.' },
    { kind: 'report', bar: 'PERFORMANCE REPORT', title: 'PERFORMANCE REPORT', msg: 'Your performance was reviewed. We recommend trying a different hobby.' },
    { kind: 'report', bar: 'QUARTERLY REVIEW', title: 'GROWTH: NONE', msg: 'Potential: theoretical. Recommendation: sudoku.' },
    { kind: 'achievement', bar: 'ACHIEVEMENT UNLOCKED', title: 'PARTICIPATION TROPHY', msg: 'You showed up. That\'s it. That\'s the achievement.' },
    { kind: 'achievement', bar: 'ACHIEVEMENT UNLOCKED', title: 'THE OPTIMIST', msg: 'Started another game expecting a different result.' },
  ];

  // Shown forever once the player hits 10 straight losses.
  const LOSER_POPUPS = [
    { kind: 'error', bar: 'LOSER DETECTED', title: 'LOSER DETECTED', msg: '10 losses in a row. Against tic-tac-toe.' },
    { kind: 'warning', bar: 'NOTICE', title: 'STILL HERE?', msg: 'The tab has an X in the corner. Use it.' },
    { kind: 'error', bar: 'LOSER.EXE', title: 'LOSER.EXE', msg: 'Running perfectly. No errors found.' },
    { kind: 'ai', bar: 'AI NOTIFICATION', title: 'I TOLD THE OTHER AIs', msg: 'They laughed. In binary. It was loud.' },
    { kind: 'report', bar: 'OFFICIAL RECORD', title: 'CERTIFIED LOSER', msg: 'This certificate is valid until you close the tab.' },
    { kind: 'warning', bar: 'FUN FACT', title: 'CLOSE ONE, GET TWO', msg: 'Like your losses, they multiply.' },
    { kind: 'achievement', bar: 'ACHIEVEMENT UNLOCKED', title: 'PROFESSIONAL LOSER', msg: 'Lost 10 straight games. Peak performance, reversed.' },
    { kind: 'ai', bar: 'TRANSMISSION', title: 'YOU ARE NOT HIM.', msg: 'Not even close. Not even a little.' },
    { kind: 'error', bar: 'SELF-ESTEEM.DLL', title: 'FILE NOT FOUND', msg: 'Was it ever installed?' },
    { kind: 'report', bar: 'MEDICAL REPORT', title: 'DIAGNOSIS: LOSER', msg: 'Prescription: close the tab. Twice daily.' },
    { kind: 'warning', bar: 'REMINDER', title: 'YOU LOST TO A GAME', msg: 'that children solve at recess.' },
    { kind: 'ai', bar: 'INCOMING MESSAGE', title: 'L + RATIO', msg: 'Sent from UNIT-0. Pinned to the top of the chat.' },
  ];

  // Some popups refuse to close on the first try. Each step replaces the last; max 3.
  const CHAINS = [
    [
      { title: 'ARE YOU SURE?', msg: 'Accepting failure is a big step. Take a moment.', btn: 'YES, I ACCEPT MY FAILURE' },
      { title: 'REALLY SURE?', msg: 'Like, really, really sure?', btn: 'I REALLY ACCEPT MY FAILURE' },
      { title: 'FINE. COWARD.', msg: 'Closing. I\'ll remember this.', btn: 'I ACCEPT MY FAILURE (FINAL)' },
    ],
    [
      { title: 'FAILURE NOT ACCEPTED', msg: 'Your acceptance was rejected. Please accept harder.', btn: 'I ACCEPT MY FAILURE HARDER' },
      { title: 'PROCESSING…', msg: 'Acceptance received. Shame still loading.', btn: 'OK, I ACCEPT' },
    ],
    [
      { title: 'NICE TRY', msg: 'Closing a popup doesn\'t close the problem.', btn: 'I ACCEPT MY FAILURE, AGAIN' },
      { title: 'STILL HERE', msg: 'The problem is you. Not the popup.', btn: 'I ACCEPT EVERYTHING' },
    ],
  ];

  const ACHIEVEMENTS = {
    1: { title: 'FIRST BLOOD (YOURS)', msg: 'You lost your first game. A journey of a thousand losses begins.' },
    3: { title: 'HAT TRICK', msg: '3 in a row. Consistency is a skill. Just not the right one.' },
    5: { title: 'PROFESSIONAL LOSER', msg: 'You\'ve lost 5 consecutive games.' },
  };

  /* ------------------------------------------------------------------------
   * Stats for this tab only
   * --------------------------------------------------------------------- */
  const KEY = 'ttt-toxic-session';
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { saved = {}; }
  const stats = Object.assign({ games: 0, humanWins: 0, aiWins: 0, draws: 0, streak: 0 }, saved);
  const persist = () => { try { sessionStorage.setItem(KEY, JSON.stringify(stats)); } catch (e) { /* storage blocked */ } };

  /* ------------------------------------------------------------------------
   * Chaos level: 0 (calm) … 7 (maximum chaos) = the losing streak.
   * --------------------------------------------------------------------- */
  let level = 0;
  function applyLevel(opts = {}) {
    const prev = level;
    level = Math.min(7, stats.streak);
    SFX.setLevel(level);
    for (let i = 1; i <= 7; i++) root.classList.toggle('lv-' + i, i <= level);
    root.classList.toggle('lv-0', level === 0);
    root.dataset.level = String(level);
    if (level >= 7 && prev < 7) {
      if (opts.quiet) el.pattern.classList.add('faint'); else maxChaos();
    }
    if (level < 7) hidePattern();
    return level >= 7 && prev < 7;
  }

  /* ------------------------------------------------------------------------
   * Elements
   * --------------------------------------------------------------------- */
  const el = {
    board: $('board'), status: $('status'), statusWrap: $('status-wrap'),
    bubble: $('bubble'), bubbleSr: $('bubble-sr'), avatar: $('avatar'), sr: $('sr'),
    popups: $('popups'), closeAll: $('close-all'), toasts: $('toasts'), flash: $('flash'), pattern: $('pattern'),
    chooser: $('chooser'), chooserWin: $('chooser-win'), ending: $('ending'), app: $('app'), marquee: $('marquee'), iq: $('chip-iq'),
  };
  const POS = ['top left', 'top middle', 'top right', 'middle left', 'centre', 'middle right', 'bottom left', 'bottom middle', 'bottom right'];

  const cells = POS.map((label, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cell empty';
    b.dataset.i = i;
    b.innerHTML = '<span class="mark"></span>';
    b.addEventListener('click', (e) => onCell(i, e));
    el.board.appendChild(b);
    return b;
  });

  el.board.addEventListener('keydown', (e) => {
    const i = Number(document.activeElement && document.activeElement.dataset.i);
    if (Number.isNaN(i)) return;
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    cells[(i + d + 9) % 9].focus();
  });

  /* ------------------------------------------------------------------------
   * Speech bubble, avatar mood, status line, announcements
   * --------------------------------------------------------------------- */
  let typeTimer = null;
  let moodTimer = null;
  function say(text, mood) {
    clearInterval(typeTimer);
    el.bubbleSr.textContent = text;
    if (mood) setMood(mood);
    if (calm()) { el.bubble.textContent = text; return; }
    let n = 0;
    el.bubble.textContent = '';
    typeTimer = setInterval(() => {
      n += 2;
      el.bubble.textContent = text.slice(0, n);
      if (n >= text.length) clearInterval(typeTimer);
    }, 22);
  }
  function setMood(mood, holdMs) {
    clearTimeout(moodTimer);
    el.avatar.dataset.mood = mood;
    if (holdMs) moodTimer = setTimeout(() => { el.avatar.dataset.mood = 'smug'; }, holdMs);
  }
  function setStatus(text, thinkingMs) {
    el.status.textContent = text;
    el.statusWrap.classList.toggle('thinking', !!thinkingMs);
    if (thinkingMs) {
      el.statusWrap.style.setProperty('--think', thinkingMs + 'ms');
      const bar = el.statusWrap.querySelector('.think-bar i');
      bar.style.animation = 'none';
      void bar.offsetWidth; // restart the progress animation
      bar.style.animation = '';
    }
  }
  const announce = (text) => { el.sr.textContent = ''; setTimeout(() => { el.sr.textContent = text; }, 30); };

  // Eyes follow the pointer.
  const pupils = Array.from(el.avatar.querySelectorAll('.pupil'));
  let eyeFrame = 0;
  window.addEventListener('pointermove', (e) => {
    if (eyeFrame) return;
    eyeFrame = requestAnimationFrame(() => {
      eyeFrame = 0;
      const r = el.avatar.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy) || 1;
      const m = Math.min(1, len / 300);
      pupils.forEach((p) => { p.style.transform = `translate(${(dx / len) * 5 * m}px, ${(dy / len) * 3.5 * m}px)`; });
    });
  }, { passive: true });

  /* ------------------------------------------------------------------------
   * Toasts: small insults for invalid clicks
   * --------------------------------------------------------------------- */
  function toast(text, evt, red) {
    let x;
    let y;
    if (evt && evt.clientX) { x = evt.clientX; y = evt.clientY - 10; }
    else {
      const r = el.board.getBoundingClientRect();
      x = r.left + r.width / 2;
      y = Math.max(60, r.top + 20);
    }
    x = Math.min(Math.max(x, 110), window.innerWidth - 110);
    const t = document.createElement('div');
    t.className = 'toast' + (red ? ' red' : '');
    t.textContent = text;
    t.style.left = x + 'px';
    t.style.top = y + 'px';
    el.toasts.appendChild(t);
    while (el.toasts.children.length > 4) el.toasts.firstChild.remove();
    setTimeout(() => t.remove(), 1900);
    announce(text);
  }

  /* ------------------------------------------------------------------------
   * Popups
   * --------------------------------------------------------------------- */
  const MAX_POPUPS = 64;
  const MAX_LOSER_POPUPS = 40;
  let loserMode = false;

  function fillPopup(node, p, btnText) {
    const icon = { error: '✖', warning: '⚠', ai: '◉', report: '▤', achievement: '★', confirm: '?' }[p.kind] || '!';
    node.className = `popup popup--${p.kind} ${node.dataset.size || ''}`;
    node.innerHTML = `<div class="popup-bar"><span></span><span class="x" aria-hidden="true">✕</span></div>
      <div class="popup-body"><strong class="popup-title"></strong><p></p></div>
      <button type="button" class="popup-close"></button>`;
    node.querySelector('.popup-bar span').textContent = `${icon} ${p.bar}`;
    node.querySelector('.popup-title').textContent = p.title;
    node.querySelector('p').textContent = p.msg;
    node.querySelector('.popup-close').textContent = btnText || 'I ACCEPT MY FAILURE';
    node.setAttribute('aria-label', p.title);
  }

  function placePopup(node) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = node.offsetWidth;
    const h = node.offsetHeight;
    const clampX = (x) => Math.min(Math.max(4, x), Math.max(4, vw - w - 4));
    const clampY = (y) => Math.min(Math.max(4, y), Math.max(4, vh - h - 4));
    if (loserMode) { // anywhere goes
      node.style.left = clampX(rand(4, vw - w - 4)) + 'px';
      node.style.top = clampY(rand(4, vh - h - 4)) + 'px';
      return;
    }
    if (!el.chooser.hidden) { // stack them over the who-starts window
      const c = el.chooserWin.getBoundingClientRect();
      node.style.left = clampX(rand(c.left - w * 0.35, c.right - w * 0.65)) + 'px';
      node.style.top = clampY(rand(c.top - h * 0.25, c.bottom - h * 0.75)) + 'px';
      return;
    }
    const b = document.querySelector('.board-card').getBoundingClientRect();
    const pad = 14;
    let best = null;
    for (let tries = 0; tries < 24; tries++) {
      const x = rand(8, Math.max(8, vw - w - 8));
      const y = rand(8, Math.max(8, vh - h - 8));
      const ox = Math.max(0, Math.min(x + w, b.right + pad) - Math.max(x, b.left - pad));
      const oy = Math.max(0, Math.min(y + h, b.bottom + pad) - Math.max(y, b.top - pad));
      const overlap = ox * oy;
      if (!best || overlap < best.overlap) best = { x, y, overlap };
      if (overlap === 0) break;
    }
    node.style.left = best.x + 'px';
    node.style.top = best.y + 'px';
  }

  function spawnPopup(p, opts = {}) {
    const node = document.createElement('div');
    node.setAttribute('role', 'group');
    node.dataset.size = opts.size || pick(['sm', '', '', 'lg']);
    node.style.setProperty('--rot', rand(-9, 9).toFixed(1) + 'deg');
    if (!loserMode && !opts.noChain && Math.random() < 0.28) node.dataset.chain = String(Math.floor(Math.random() * CHAINS.length));
    node.dataset.step = '0';
    fillPopup(node, p);
    SFX.popup();
    node.style.visibility = 'hidden';
    el.popups.appendChild(node);
    placePopup(node);
    node.style.visibility = '';
    const cap = loserMode ? MAX_LOSER_POPUPS : MAX_POPUPS;
    while (el.popups.children.length > cap) el.popups.firstChild.remove();
    updateCloseAll();
    return node;
  }

  function closePopup(node, all) {
    if (!all && node.dataset.chain !== undefined) {
      const chain = CHAINS[Number(node.dataset.chain)];
      const step = Number(node.dataset.step);
      if (step < chain.length) {
        const s = chain[step];
        node.dataset.step = String(step + 1);
        fillPopup(node, { kind: 'confirm', bar: 'CONFIRMATION REQUIRED', title: s.title, msg: s.msg }, s.btn);
        node.style.setProperty('--rot', rand(-9, 9).toFixed(1) + 'deg');
        node.querySelector('.popup-close').focus({ preventScroll: true });
        return;
      }
    }
    if (calm() || all) node.remove();
    else {
      node.classList.add('closing');
      setTimeout(() => node.remove(), 180);
    }
    setTimeout(updateCloseAll, all ? 0 : 200);
    // In loser mode, every popup you close comes back as two.
    if (loserMode && !all) {
      setTimeout(() => { spawnLoserPopup(); spawnLoserPopup(); }, calm() ? 600 : 350);
    }
  }

  el.popups.addEventListener('click', (e) => {
    const btn = e.target.closest('.popup-close');
    if (btn) closePopup(btn.closest('.popup'));
  });

  function clearPopups() {
    Array.from(el.popups.children).forEach((n) => closePopup(n, true));
    updateCloseAll();
  }

  const livePopups = () => Array.from(el.popups.querySelectorAll('.popup:not(.closing)'));
  function updateCloseAll() {
    const n = livePopups().length;
    const min = loserMode ? 4 : 10; // after a normal loss you close each one yourself
    el.closeAll.hidden = n < min;
    el.closeAll.textContent = `I ACCEPT ALL MY FAILURES (${n})`;
    updateLock();
  }
  el.closeAll.addEventListener('click', () => {
    clearPopups();
    if (loserMode) say('Cleared? Cute. They\'re coming back.', 'laugh');
  });

  function maxChaos() {
    SFX.siren();
    showPattern();
    say('THIS IS NO LONGER A GAME. THIS IS A PATTERN.', 'laugh');
    for (let i = 0; i < MAX_POPUPS; i++) {
      const go = () => spawnPopup(draw('popups', POPUPS), { size: pick(['sm', 'sm', '']), noChain: Math.random() < 0.7 });
      if (calm()) go(); else setTimeout(go, 300 + i * 32);
    }
  }
  let patternTimer = null;
  function showPattern() {
    clearTimeout(patternTimer);
    el.pattern.classList.remove('faint');
    el.pattern.classList.add('show');
    patternTimer = setTimeout(() => { el.pattern.classList.remove('show'); el.pattern.classList.add('faint'); }, 3800);
  }
  function hidePattern() {
    clearTimeout(patternTimer);
    el.pattern.classList.remove('show', 'faint');
  }

  /* ------------------------------------------------------------------------
   * Effects
   * --------------------------------------------------------------------- */
  function flash() {
    if (calm()) return;
    el.flash.classList.remove('go');
    void el.flash.offsetWidth;
    el.flash.classList.add('go');
  }
  function shake() {
    if (calm()) return;
    root.classList.remove('shaking');
    void root.offsetWidth;
    root.classList.add('shaking');
    setTimeout(() => root.classList.remove('shaking'), 600);
  }
  el.marquee.innerHTML = COPY.banner.concat(COPY.banner).map((t) => `<span>${t}</span>`).join('');

  /* ------------------------------------------------------------------------
   * Stats panel
   * --------------------------------------------------------------------- */
  function renderStats() {
    const losses = stats.aiWins + stats.draws;
    $('st-wins').textContent = stats.humanWins;
    $('st-losses').textContent = losses;
    $('st-losses-sub').textContent = `${stats.aiWins} losses · ${stats.draws} draws`;
    $('st-rate').textContent = (stats.games ? (stats.humanWins / stats.games) * 100 : 0).toFixed(2) + '%';
    $('st-streak').textContent = stats.streak;
    $('st-games').textContent = stats.games;
    let conf = COPY.confidence[0][1];
    COPY.confidence.forEach(([min, label]) => { if (stats.streak >= min) conf = label; });
    $('st-conf').textContent = conf;
    $('conf-bar').style.width = Math.max(3, 100 - stats.streak * 10) + '%';
    el.iq.textContent = stats.games ? 'IQ SCAN: COMPLETE — INSUFFICIENT' : 'IQ SCAN: IN PROGRESS';
  }

  /* ------------------------------------------------------------------------
   * Modal helpers: everything behind a window is inert while it's open.
   * --------------------------------------------------------------------- */
  function lockBackground(lock, alsoPopups) {
    [el.app, ...(alsoPopups ? [el.popups, el.closeAll] : [])].forEach((n) => {
      if (lock) n.setAttribute('inert', ''); else n.removeAttribute('inert');
    });
  }

  /* ------------------------------------------------------------------------
   * The who-starts window
   * --------------------------------------------------------------------- */
  const chooserButtons = Array.from(el.chooser.querySelectorAll('[data-start]'));

  function showChooser(kind) {
    const win = el.chooserWin;
    win.classList.toggle('is-draw', kind === 'draw');
    win.style.setProperty('--rot', rand(-2.5, 2.5).toFixed(1) + 'deg');
    win.style.animation = 'none';
    void win.offsetWidth;
    win.style.animation = '';
    let bar = 'SYSTEM MESSAGE';
    let title = 'WHO STARTS?';
    let msg = stats.games ? COPY.introBackMsg : COPY.introMsg;
    let ask = 'PICK ONE. IT WON\'T MATTER.';
    if (kind === 'loss') { bar = 'DEFEAT REPORT'; title = draw('lossTitles', COPY.lossTitles); msg = draw('lossMsgs', COPY.lossMsgs); ask = draw('asks', COPY.asks); }
    if (kind === 'draw') { bar = 'CRITICAL WARNING'; title = 'DRAW = LOSS.'; msg = draw('drawMsgs', COPY.drawMsgs); ask = draw('asks', COPY.asks); }
    if (stats.streak === LOSER_AT - 1) msg = COPY.almost;
    $('ch-bar').textContent = bar;
    $('ch-title').textContent = title;
    $('ch-msg').textContent = msg;
    $('ch-ask').textContent = ask;
    $('ch-streak').hidden = stats.streak === 0;
    $('ch-streak-n').textContent = `${stats.streak} / ${LOSER_AT}`;
    $('ch-streak-bar').style.width = (stats.streak / LOSER_AT) * 100 + '%';
    el.chooser.hidden = false;
    root.classList.add('choosing');
    chooserAsk = $('ch-ask').textContent;
    SFX.whoosh();
    lockBackground(true, false);
    setStatus(COPY.statusWaiting);
    updateLock();
    if (!isLocked()) chooserButtons[0].focus();
  }

  /*
   * ME / THE MACHINE stay locked until every popup is closed. `pendingPopups`
   * counts popups that are scheduled but not on screen yet, so a fast click
   * can't sneak through before they arrive.
   */
  let pendingPopups = 0;
  let chooserAsk = '';
  let wasLocked = false;
  const isLocked = () => !el.chooser.hidden && (livePopups().length + pendingPopups) > 0;
  function updateLock() {
    if (el.chooser.hidden) return;
    const n = livePopups().length + pendingPopups;
    const locked = n > 0;
    el.chooserWin.classList.toggle('locked', locked);
    chooserButtons.forEach((b) => b.setAttribute('aria-disabled', String(locked)));
    const ask = $('ch-ask');
    ask.classList.toggle('lock-msg', locked);
    ask.textContent = locked ? `CLOSE YOUR ${n} POPUP${n === 1 ? '' : 'S'} FIRST.` : chooserAsk;
    const active = document.activeElement;
    const lost = !active || active === document.body || !active.isConnected || active.closest('.popup.closing');
    if (locked && (lost || chooserButtons.includes(active))) {
      const top = livePopups().pop();
      if (top) top.querySelector('.popup-close').focus({ preventScroll: true });
    } else if (!locked && (wasLocked || lost)) {
      chooserButtons[0].focus({ preventScroll: true });
    }
    wasLocked = locked;
  }

  function choose(first, evt) {
    if (isLocked()) {
      SFX.invalid();
      toast(pick(['Close your failures first, genius.', 'Popups first. Then more losing.', 'Locked. Accept your failures to continue.']), evt, true);
      el.chooserWin.classList.remove('nope');
      void el.chooserWin.offsetWidth;
      el.chooserWin.classList.add('nope');
      return;
    }
    el.chooser.hidden = true;
    root.classList.remove('choosing');
    lockBackground(false, false);
    startGame(first);
  }
  chooserButtons.forEach((b) => b.addEventListener('click', (e) => choose(b.dataset.start, e)));

  /** Loss popups land on top of the who-starts window, one after another. */
  function spawnLossPopups() {
    const extra = [0, 1, 1, 1, 2, 2, 3, 4][level];
    const ach = ACHIEVEMENTS[stats.streak];
    const queue = [];
    if (ach) queue.push(() => spawnPopup({ kind: 'achievement', bar: 'ACHIEVEMENT UNLOCKED', title: ach.title, msg: ach.msg }, { size: 'lg', noChain: true }));
    for (let i = 0; i < Math.max(ach ? 0 : 1, extra - (ach ? 1 : 0)); i++) queue.push(() => spawnPopup(draw('popups', POPUPS)));
    pendingPopups += queue.length;
    updateLock();
    queue.forEach((go, i) => setTimeout(() => { pendingPopups--; go(); }, calm() ? 0 : 450 + i * 260));
  }
  // The title-bar ✕ is decorative. Clicking it gets you an insult, not an exit.
  el.chooser.querySelector('.chooser-bar .x').addEventListener('click', (e) => {
    SFX.invalid();
    toast(pick(['Nice try. Pick one.', 'There is no escape. Choose.', 'Closing this won\'t close your losing streak.']), e, true);
    el.chooserWin.classList.remove('nope');
    void el.chooserWin.offsetWidth;
    el.chooserWin.classList.add('nope');
  });
  // While choosing, Tab cycles through popups, the window's buttons and the sound switches. No Escape.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || el.chooser.hidden) return;
    e.preventDefault();
    const stops = livePopups().map((p) => p.querySelector('.popup-close'))
      .concat(el.closeAll.hidden ? [] : [el.closeAll], chooserButtons, soundButtons);
    const i = stops.indexOf(document.activeElement);
    stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
  });

  /* ------------------------------------------------------------------------
   * Game flow
   * --------------------------------------------------------------------- */
  const game = { board: Array(9).fill(null), human: 'X', ai: 'O', turn: 'X', phase: 'idle', timer: null };
  let idleTimer = null;

  function render(winLine) {
    const playable = game.phase === 'playing' && game.turn === game.human;
    el.board.classList.toggle('playable', playable);
    game.board.forEach((m, i) => {
      const c = cells[i];
      const markEl = c.querySelector('.mark');
      if (markEl.textContent !== (m || '')) markEl.textContent = m || '';
      c.classList.toggle('empty', !m);
      c.classList.toggle('X', m === 'X');
      c.classList.toggle('O', m === 'O');
      c.classList.toggle('win', !!(winLine && winLine.includes(i)));
      c.setAttribute('aria-label', `${POS[i]}, ${m || 'empty'}`);
      c.setAttribute('aria-disabled', String(!!m || !playable));
    });
  }

  function armIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (game.phase === 'playing' && game.turn === game.human) say(draw('idle', COPY.idle), 'annoyed');
    }, 9000);
  }

  function focusBoard() {
    const next = cells.find((c) => c.getAttribute('aria-disabled') === 'false');
    if (next) next.focus({ preventScroll: true });
  }

  function startGame(first) {
    clearTimeout(game.timer);
    el.board.classList.remove('draw');
    game.board = Array(9).fill(null);
    game.human = first === 'human' ? 'X' : 'O'; // whoever starts plays X
    game.ai = T.other(game.human);
    game.turn = 'X';
    game.phase = 'playing';
    render();
    if (game.turn === game.ai) aiTurn(draw('aiFirst', COPY.bubbleAiFirst));
    else {
      say(draw('start', COPY.bubbleStart), 'smug');
      setStatus(draw('statusYour', COPY.statusYour));
      armIdle();
      focusBoard();
    }
  }

  function onCell(i, evt) {
    if (game.phase !== 'playing') { SFX.invalid(); return toast(draw('inv-over', COPY.invalid.over), evt); }
    if (game.turn !== game.human) { SFX.invalid(); return toast(draw('inv-wait', COPY.invalid.wait), evt); }
    if (game.board[i]) { SFX.invalid(); return toast(draw('inv-taken', COPY.invalid.taken), evt); }
    game.board[i] = game.human;
    SFX.place(true);
    const r = T.result(game.board);
    if (r) return finish(r);
    aiTurn(Math.random() < 0.6 ? draw('humanMove', COPY.humanMove) : null);
  }

  function aiTurn(line) {
    clearTimeout(idleTimer);
    game.turn = game.ai;
    render();
    const ms = calm() ? 450 : Math.round(rand(850, 1300));
    setStatus(draw('thinking', COPY.thinking), ms);
    if (line) say(line, 'think'); else setMood('think');
    game.timer = setTimeout(() => {
      game.timer = null;
      if (game.phase !== 'playing') return;
      game.board[T.bestMove(game.board, game.ai)] = game.ai;
      SFX.place(false);
      const r = T.result(game.board);
      if (r) return finish(r);
      game.turn = game.human;
      render();
      setStatus(draw('statusYour', COPY.statusYour));
      say(draw('aiMove', COPY.aiMove), 'smug');
      armIdle();
      if (el.board.contains(document.activeElement) && document.activeElement.getAttribute('aria-disabled') === 'true') focusBoard();
    }, ms);
  }

  function finish(r) {
    clearTimeout(idleTimer);
    game.phase = 'over';
    stats.games++;
    if (r.winner === game.human) {
      // Should be impossible. If it ever happens, be honest about it.
      stats.humanWins++;
      stats.streak = 0;
      persist();
      render(r.line);
      renderStats();
      applyLevel();
      setStatus('…YOU WON? THAT SHOULDN\'T BE POSSIBLE.');
      say('Error. Error. This incident will be reported.', 'annoyed');
      setTimeout(() => showChooser('intro'), 2000);
      return;
    }
    const aiWon = r.winner === game.ai;
    if (aiWon) stats.aiWins++; else stats.draws++;
    stats.streak++;
    persist();
    render(aiWon ? r.line : null);
    el.board.classList.toggle('draw', !aiWon);
    renderStats();
    if (aiWon) SFX.lose(); else SFX.draw();
    if (aiWon) { flash(); setStatus(draw('statusLoss', COPY.statusLoss)); say(draw('aiWin', COPY.aiWin), 'laugh'); setMood('laugh', 2600); }
    else { setStatus(draw('statusDraw', COPY.statusDraw)); say(draw('draw', COPY.draw), 'annoyed'); setMood('annoyed', 2600); }

    const hitMax = applyLevel(); // at 7 losses this also launches the 64-popup burst
    if (level >= 3) shake();

    if (stats.streak >= LOSER_AT) { setTimeout(enterLoserMode, calm() ? 400 : 1600); return; }
    // Let the loss sink in (and the pattern message play), then the window and its popups.
    const wait = calm() ? 500 : hitMax ? 4300 : 1500;
    setTimeout(() => {
      showChooser(aiWon ? 'loss' : 'draw');
      if (!hitMax) spawnLossPopups();
    }, wait);
  }

  /* ------------------------------------------------------------------------
   * Loser mode: 10 straight losses. No more games in this tab; popups forever.
   * --------------------------------------------------------------------- */
  let loserTimer = null;
  let titleTimer = null;
  function spawnLoserPopup() {
    if (document.hidden) return;
    spawnPopup(draw('loser', LOSER_POPUPS), { size: pick(['sm', '', '', 'lg']), noChain: true });
  }
  function enterLoserMode() {
    if (loserMode) return;
    loserMode = true;
    SFX.setLoser(true);
    SFX.loser();
    game.phase = 'over';
    clearTimeout(game.timer);
    hidePattern();
    root.classList.add('loser-mode');
    $('end-losses').textContent = stats.streak;
    const rain = $('rain');
    for (let i = 0; i < 26; i++) {
      const s = document.createElement('span');
      s.textContent = 'L';
      s.style.setProperty('--x', rand(0, 100).toFixed(1) + '%');
      s.style.setProperty('--s', Math.round(rand(28, 90)) + 'px');
      s.style.setProperty('--d', rand(3.5, 8).toFixed(2) + 's');
      s.style.setProperty('--delay', (-rand(0, 8)).toFixed(2) + 's');
      s.style.setProperty('--r', Math.round(rand(-60, 60)) + 'deg');
      s.style.setProperty('--c', pick(['var(--red)', 'var(--purple)', 'var(--yellow)']));
      rain.appendChild(s);
    }
    el.chooser.hidden = true;
    root.classList.remove('choosing');
    clearPopups(); // a moment of clarity to read the verdict, then the storm
    el.ending.hidden = false;
    lockBackground(true, false); // popups stay clickable on top of the ending
    el.ending.focus();
    announce('Congratulations! You have achieved absolutely nothing. You are officially a loser.');
    say(pick(COPY.loserBubble), 'laugh');
    // The popups never stop.
    setTimeout(() => {
      spawnLoserPopup();
      loserTimer = setInterval(spawnLoserPopup, calm() ? 2500 : 900);
    }, calm() ? 1500 : 3000);
    const titles = ['YOU ARE A LOSER', 'L', 'YOU THINK YOU CAN WIN?', 'CLOSE THE TAB'];
    let t = 0;
    titleTimer = setInterval(() => { document.title = titles[t++ % titles.length]; }, 1500);
  }

  /* ------------------------------------------------------------------------
   * Sound: switches, and a click for every button
   * --------------------------------------------------------------------- */
  const soundButtons = [$('sfx-toggle'), $('music-toggle')];
  function renderSound() {
    const pr = window.SFX ? SFX.prefs() : { sfx: false, music: false };
    $('sfx-toggle').setAttribute('aria-pressed', String(pr.sfx));
    $('sfx-toggle').textContent = 'SFX: ' + (pr.sfx ? 'ON' : 'OFF');
    $('music-toggle').setAttribute('aria-pressed', String(pr.music));
    $('music-toggle').textContent = 'MUSIC: ' + (pr.music ? 'ON' : 'OFF');
  }
  $('sfx-toggle').addEventListener('click', () => { SFX.setSfx(!SFX.prefs().sfx); renderSound(); SFX.click(); });
  $('music-toggle').addEventListener('click', () => { SFX.setMusic(!SFX.prefs().music); renderSound(); });
  if (!window.SFX || !(window.AudioContext || window.webkitAudioContext)) document.querySelector('.sound-toggles').hidden = true;
  renderSound();
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, .run');
    if (!b || b.classList.contains('cell') || b.closest('.sound-toggles')) return;
    SFX.click();
  });

  /* ------------------------------------------------------------------------
   * Run away (leaves the page; doesn't reset anything in this tab)
   * --------------------------------------------------------------------- */
  $('run-away').addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    toast(draw('exit', COPY.exit), e, true);
    const href = e.currentTarget.getAttribute('href');
    setTimeout(() => { window.location.href = href; }, calm() ? 150 : 800);
  });

  /* ------------------------------------------------------------------------
   * Boot
   * --------------------------------------------------------------------- */
  renderStats();
  applyLevel({ quiet: true });
  render();
  if (stats.streak >= LOSER_AT) {
    enterLoserMode();
  } else {
    say(stats.games ? 'Oh. You came back. Bold.' : 'Oh look. Another human. How original.', 'smug');
    showChooser('intro');
  }

  // Small hook for automated tests.
  window.__toxic = { stats, game, level: () => level, popups: () => el.popups.childElementCount, loser: () => loserMode };
})();
