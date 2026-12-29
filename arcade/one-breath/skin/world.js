import { scenery } from './luxury.js';
// A duel in ink. The swordsman shows where the next cut comes from; press that way and your blade meets it.
import { stage, bits, clamp, mix, ease, hash } from '../engine/pen.js';
import { landscape } from './valley.js';
import { FRAMES } from './art/frames.js';

const DAY = { ink: '#131e24', paper: '#f8efdb' }, NIGHT = { ink: '#ebe8e0', paper: '#141317' }, RED = '#d73521';
const SUN = [[-18, 232, 128], [34, 262, 110], [-46, 229, 137], [6, 197, 132], [0, 226, 141]];                            // across, up, size, for each round
// your blade: where the guard sits (from the swordsman's feet, in his units) and which way it points
const GUARD = { idle: [128, 54, -2.5], up: [176, -262, -3.05], down: [182, -2, -3.13], left: [-112, 34, -1.62], right: [118, 34, -1.5] };
const CUT = { up: [0, -330, 1.571], down: [6, 60, -1.571], left: [-262, -176, .12], right: [262, -176, 3.02] };            // where each cut starts, and its direction

async function pictures(set) {
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }), out = {};
  await Promise.all(Object.keys(FRAMES).map(async n => { out[n] = await load(new URL(`./art/${set}/${n}.webp`, import.meta.url).href); })); return out;
}

export async function buildWorld({ canvas, calm, luxury = true }) {
  const [day, night] = await Promise.all([pictures('day'), pictures('night')]), S = stage(canvas), { g, pen: p } = S, B = bits(160);
  const backdrop = scenery(S,calm,luxury);
  let round = 0, now = 0, pose = '', next = [], since = -9, struck = null, hurt = -9, shake = 0, heat = 0, fell = 0, won = 0, stains = [], final = false, enter = -9; const blade = { x: 128, y: 54, a: -2.5 };
  const art = () => round === 4 ? night : day, tone = () => round === 4 ? NIGHT : DAY;
  const put = (n, x, y, k = 1, rot = 0, flip = 1, alpha = 1, pics = art()) => { const f = FRAMES[n]; if (alpha <= 0) return; g.save(); g.globalAlpha *= alpha; g.translate(x, y); if (rot) g.rotate(rot); g.scale(k * flip, k); g.drawImage(pics[n], f[0], f[1], f[2], f[3]); g.restore(); };


  let valley;
  function place() {
    const menu = S.open === 'menu', side = S.w > S.h || S.h <= 480;
    if (menu && side) {
      const k = Math.min(S.h / 448, S.w / 786);
      return {k, cx: S.w * .707, floor: S.h * .84};
    }
    const a = S.area, h = Math.max(100, a.h), wide = S.w > 820;
    if (S.open) return {
      k: Math.min(h/(menu ? 400 : 364), a.w/428), cx: a.x + a.w * .546, floor: a.y + h * .935
    };
    const k = Math.min(h/385, a.w/337);
    const cx = wide && S.h > 480 ? Math.max(a.w/2, a.x + a.w - 255*k) : a.x + a.w*.535;
    return { k, cx, floor: a.y + h*.86 };
  }
  const stain = (n, x, y, k) => { stains.push({ n, x, y, k, r: Math.random() * 6.28, t: now }); if (stains.length > 9) stains.shift(); };

  function weather(w) {
    const t = calm.matches ? 3 : now, W = S.w, H = w.floor + 30 * w.k;

    if (round < 2) for (let i=0; i<19; i++) {
      const x = (W+90) - (hash(i)*W + t*(35 + hash(i+30)*42))%(W+105);
      const y = (hash(i+7)*H + t*(18+hash(i+12)*21) + 16*Math.sin(t*1.5+i))%(H+20);
      p.fade(.38+hash(i+55)*.61, () => p.at(x,y,()=>p.fill('M-6 0Q-1 -7 7 -2L5 1Q-1 5 -6 0Z', RED), i+t*.8, Math.min(1.25, w.k)*(.6+hash(i)), .34 + .7*Math.abs(Math.cos(i*2+t*2))));
    }
    if (round === 0) for (let i = 0; i < 7; i++) { if (S.open && i) continue; const x = (hash(i) * W + t * (9 + i * 3)) % (W + 80) - 40, y = w.floor - (S.open ? 250 : 320 + hash(i + 7) * 90) * w.k, f = Math.sin(t * 5 + i * 2) * 3; if (y < S.area.y + 8 || S.open && (x < S.area.x + 20 || x > S.area.x + S.area.w - 90)) continue; p.line(new Path2D(`M${x - 10} ${y - 3 + f}q5 ${-4 - f} 10 ${3 - f}q5 ${-7 + f} 11 ${-1 + f}`), tone().ink, 1.8, .75); }
    if (round === 1) { g.globalAlpha = .34; p.stroke(tone().ink, 1.3, c => { for (let i = 0; i < 46; i++) { const s = 620 + hash(i) * 420, y = (hash(i + 9) * H + t * s) % (H + 60) - 60, x = (hash(i + 40) * (W + 120) - y * .16 + W) % (W + 40); c.moveTo(x, y); c.lineTo(x - 5, y + 30 + hash(i) * 22); } }); g.globalAlpha = 1; }
    if (round === 2) for (let i = 0; i < 13; i++) { const s = 60 + hash(i) * 80, y = (hash(i + 3) * H + t * s * .5) % (H + 40) - 20, x = (hash(i + 20) * W + t * s + Math.sin(t * 2 + i) * 26) % (W + 40) - 20; p.at(x, y, () => { p.fill('M0-7L2-3 7-4 4 0 7 4 2 3 1 9-1 9-2 3-7 4-4 0-7-4-2-3Z', RED); }, t * (1 + hash(i)) + i, .7 + hash(i + 5) * .5, .4 + Math.abs(Math.sin(t * 2.4 + i)) * .6); }
    if (round === 3) { g.globalAlpha = .95; for (let i = 0; i < 60; i++) { const s = 26 + hash(i) * 44; p.dot((hash(i + 20) * W + Math.sin(t * .8 + i) * 22 + W) % W, (hash(i + 3) * H + t * s) % H, 1.2 + hash(i + 5) * 2.6, '#f6f7f8'); } g.globalAlpha = 1; }
    if (round === 4) for (let i = 0; i < 16; i++) { const s = 14 + hash(i) * 26, y = H - (hash(i + 3) * H + t * s) % H; p.fade(.25 + .5 * Math.abs(Math.sin(t + i * 2)), () => p.dot((hash(i + 20) * W + Math.sin(t * .7 + i) * 18) % W, y, 1 + hash(i) * 1.5, i % 3 ? NIGHT.ink : '#ff7a5c')); }
  }

  return {
    ready: true, quality: backdrop.quality, frame(...a) { S.frame(...a); valley = null; }, slowdown: S.slowdown, look() {}, menu() { this.settle(0); },
    settle(r) { valley = null; round = r; pose = ''; next = []; since = -9; hurt = -9; struck = null; fell = won = heat = 0; stains = []; final = false; enter = now; B.clear(); Object.assign(blade, { x: GUARD.idle[0], y: GUARD.idle[1], a: GUARD.idle[2] }); },
    path(keys, isFinal) { pose = keys[0]; next = keys.slice(1); since = now; final = isFinal; heat = 0; }, timer(s) { heat = s && s.live ? clamp(s.q, 0, 1) : 0; if (!s) { pose = ''; next = []; } },
    act(d) {
      const w = place(), c = CUT[d], hx = w.cx + (d === 'left' ? -104 : d === 'right' ? 104 : 0) * w.k, hy = w.floor - (d === 'up' ? 268 : d === 'down' ? 8 : 172) * w.k; struck = { d, t: now, x: hx, y: hy, f: Math.random() < .5 ? 1 : -1 }; pose = next.shift() || ''; since = now; shake = Math.max(shake, 3);
      B.toss(12, hx, hy, [tone().ink], 330 * w.k, { dir: c[2], spread: 2.4, r: 3.6 * w.k, life: .5, g: 700 }); if (Math.random() < .7) stain('blot' + (1 + Math.floor(Math.random() * 3)), hx + (Math.random() - .5) * 60 * w.k, hy + (Math.random() - .5) * 50 * w.k, w.k * (.5 + Math.random() * .6));
    },
    bang(kind, want) { const w = place(); hurt = now; struck = null; pose = ''; next = []; shake = 13; hurt = now; this.at = want; B.toss(26, w.cx, w.floor - 90 * w.k, [RED, RED, tone().ink], 460 * w.k, { r: 5 * w.k, life: .8, g: 900 }); },
    fall() { fell = now; }, cheer() { pose = ''; },
    win() { won = now; const w = place(); shake = 9; pose = ''; for (let i = 0; i < 5; i++) stain('blot' + (1 + i % 3), w.cx + (Math.random() - .5) * 190 * w.k, w.floor - Math.random() * 170 * w.k, w.k * (.8 + Math.random() * .8)); B.toss(90, w.cx, w.floor - 120 * w.k, [NIGHT.ink, NIGHT.ink, RED], 560 * w.k, { r: 6 * w.k, life: 1.5, g: 380, lift: 160 }); },
    update(t, dt) {
      now = t; const busy = struck && now - struck.t < .26, to = GUARD[busy ? struck.d : 'idle'], q = 1 - Math.exp(-dt * (busy ? 46 : 9)); blade.x = mix(blade.x, to[0], q); blade.y = mix(blade.y, to[1], q); blade.a = mix(blade.a, to[2], q); shake = Math.max(0, shake - dt * 30); B.step(dt);
    },
    draw() {
      S.start(0, now); g.clearRect(0, 0, S.w, S.h); if (shake && !calm.matches) g.translate(Math.sin(now * 71) * shake, Math.sin(now * 93) * shake * .7);
      const w = place(), { k, cx, floor } = w, wq = won ? ease((now - won) / 1.1) : 0, s = SUN[round], breath = calm.matches ? 0 : Math.sin(now * 1.7), wide = S.w > 820;
      if (!backdrop.draw(now,round,cx,floor)) {
        valley ??= landscape(S, w, tone(), s, art(), round);
        g.drawImage(valley, 0, 0, S.w, S.h);
      }
      if (wq) put('sun', cx, floor-s[1]*k*(1-wq*.32), s[2] / 100 * k * (1+wq*1.05));
      weather(w);
      for (const b of stains) put(b.n, b.x, b.y, b.k * ease((now - b.t) / .12 + .3), b.r, 1, .9);

      /* the swordsman; in the final his next cuts show as shadows beside him */
      const show = (key, x, kk, alpha, sink = 0) => put(key === 'up' ? 'up' : key === 'down' ? 'down' : key ? 'side' : 'idle', x + (key === 'left' ? 44 : key === 'right' ? -44 : 0) * kk, floor + sink, kk, 0, key === 'right' ? -1 : 1, alpha);
      if (final && !S.open) next.slice(0, 3).forEach((key, i) => { const side = i % 2 ? 1 : -1; show(key, cx + side * (52 + i * 34) * k, k * (.9 - i * .1), .2 - i * .04, -16 * k * (i + 1)); });
      const come = S.open || won ? 1 : ease((now - enter) / .7), pop = pose && !calm.matches ? 1 + .07 * (1 - clamp((now - since) / .12, 0, 1)) : 1, near = 1 + heat * .1;
      if (!won) { show(pose, cx, k * pop * near * mix(.82, 1, come) * (1 + breath * .004), mix(.0, 1, come), heat * 10 * k); }
      else { const q = (now - won) / .7; if (q < 1) { show('', cx, k * (1 + q * .12), 1 - q); } const f = clamp((now - won) / 1.5, 0, 1); put('hat', cx + Math.sin(f * 7) * 34 * k * (1 - f), mix(floor - 224 * k, floor - 14 * k, f * f), k, Math.sin(f * 7 + .6) * .42 * (1 - f) + .06 * f); }
      if (S.open) { B.draw(p); return; }

      if (struck) { const q = (now - struck.t) / .34, c = CUT[struck.d]; if (q < 1) { const len = clamp(q * 3.4, 0, 1); g.save(); g.translate(cx + c[0] * k, floor + c[1] * k); g.rotate(c[2]); g.scale(k * .92, k * 1.15 * struck.f); g.globalAlpha = clamp((1 - q) * 1.9, 0, 1); g.beginPath(); g.rect(-10, -60, 390 * len + 10, 130); g.clip(); const f = FRAMES.stroke; g.drawImage(art().stroke, f[0], f[1], f[2], f[3]); g.restore(); } }
      const x = cx + blade.x * k, y = floor + blade.y * k, sway = calm.matches ? 0 : breath * 3 * k; if (!won || now - won < .5) put('blade', x, y + sway, k * (wide ? .84 : .8), blade.a, 1);
      if (struck) { const q = (now - struck.t) / .2; if (q < 1) p.at(struck.x, struck.y, () => { const r = (18 + q * 62) * k, n = (1 - q) * 9 * k; p.fade(1 - q * q, () => { p.fill(new Path2D(`M0 ${-r}L${n} ${-n} ${r} 0 ${n} ${n} 0 ${r} ${-n} ${n} ${-r} 0 ${-n} ${-n}Z`), '#fff'); p.dot(0, 0, r * .8, null, RED, 3 * (1 - q)); }); }, .5 + q * .4); }
      B.draw(p);
      const h = now - hurt; if (h < .9) { const q = clamp(h / .1, 0, 1), rot = { left: .1, right: 3.04, up: 1.2, down: -1.2 }[this.at] ?? .4, L = Math.hypot(S.area.w, S.area.h) * 1.15 / 760; g.save(); g.translate(cx, floor - 130 * k); g.rotate(rot); g.globalAlpha = clamp((.9 - h) * 2.4, 0, 1); g.scale(L, L * 1.9); g.beginPath(); g.rect(-390, -70, 790 * q, 150); g.clip(); const f = FRAMES.slash; g.drawImage(day.slash, f[0] - 380, f[1], f[2], f[3]); g.restore(); }
      if (fell) { const q = clamp((now - fell) / .95, 0, 1.2), n = Math.ceil(S.w / 46), col = round === 4 ? '#060507' : DAY.ink; g.fillStyle = col; for (let i = 0; i <= n; i++) { const len = Math.max(0, q * (1 + hash(i) * .8) - hash(i + 5) * .35) * S.h * 1.05, x0 = i * 46 - 23; if (len > 0) { g.beginPath(); g.roundRect(x0 - 3, -60, 54, len + 60, 27); g.fill(); } } }
    },
  };
}
