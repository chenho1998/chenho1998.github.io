import { scenery } from './luxury.js';
// The stall: a tea man who tosses roti (up), slaps dough (down), pulls teh tarik (left) and serves plates (right).
import { stage, bits, clamp, mix } from '../engine/pen.js';

import { makeStall } from './stall.js';

const INK = '#251831', TILE = '#18a596', DEEP = '#0b4f52', TEA = '#dc8a45', MILK = '#fff4e4', PINK = '#fa4e40', PINKD = '#bc2636', YEL = '#ffc62e', YELD = '#e09a10', SKIN = '#c46a3d', SKIND = '#8b4129', STEEL = '#d5e2e4', STEELD = '#9fb5ba', ROTI = '#f7d79b';
// hands and elbows for each move: left hand x y, its elbow x y, then the right
const POSE = { idle: [-50, -30, -114, -56, 50, -30, 114, -56], up: [-100, -226, -138, -150, 100, -226, 138, -150], down: [-62, -4, -124, -70, 62, -4, 124, -70], left: [-150, -238, -134, -130, -112, -28, 10, 8], right: [-78, -44, -126, -84, 176, -78, 128, -66], shock: [-122, -196, -132, -132, 122, -196, 132, -132], win: [-62, -268, -140, -196, 62, -268, 140, -196] };

export async function buildWorld({ canvas, calm, luxury = true }) {
  const S = stage(canvas), { g, pen: p } = S, B = bits(), hand = [...POSE.idle];
  const backdrop = scenery(S,calm,luxury);
  let round = 0, now = 0, pose = 'idle', since = -9, shake = 0, shut = 0, won = 0, cheer = 0, wall = null, view = 'menu', bob = 0, w = { left: 0, right: 0, up: 0, down: 0 };
  const act = d => { pose = d; since = now; };

  // Warm highlights from the bulbs and purple evening shadows on the costume.
  function material(plain, radius, highlight, shade) {
    if (!backdrop.ready) return plain;
    const tone = g.createLinearGradient(-radius,0,radius,0);
    tone.addColorStop(0,highlight);
    tone.addColorStop(.21,plain);
    tone.addColorStop(.73,plain);
    tone.addColorStop(1,shade);
    return tone;
  }
  function paintWall(spot) {
    const key = [round,S.w,S.h,S.dpr,S.open,spot.x,spot.y,spot.k].join();
    if (wall?.key !== key) wall = { key, c: makeStall(canvas,S,spot,round) };
  }
  function tv(x, y) { p.rect(x, y, 104, 70, INK, 7); p.rect(x + 6, y + 6, 92, 52, '#2f9e55', 3); g.save(); g.translate(x + 6, y + 6); g.globalAlpha = .9; p.fill('M0 0H15V52H0ZM30 0H45V52H30ZM60 0H75V52H60Z', '#3fb066'); g.restore(); p.rect(x + 51, y + 6, 2, 52, MILK); p.dot(x + 52, y + 32, 10, null, MILK, 2); const q = now * .9; p.dot(x + 52 + Math.sin(q) * 34, y + 32 + Math.sin(q * 1.7) * 17, 3.4, MILK); p.rect(x + 40, y + 60, 24, 4, YEL, 2); }
  function mug(x, y, rot, k = 1.1) {
    p.at(x, y, () => {
      p.line('M24-16C44-20 44 14 22 12', INK, 13);
      p.line('M24-16C44-20 44 14 22 12', STEEL, 5.5);
      p.both('M-25-30H25L22 26Q0 32-22 26Z', STEEL, INK, 5);
      p.fill('M6-28H22L20 25H7Z', '#8192ad');
      p.line('M-16-22L-14 15M15-18L14 20', '#fafefa', 4);
      p.oval(0,-28,26,6,'#f3bc82',INK,4);
      p.line('M-19 20Q0 25 18 20', '#667b9a', 2);
    }, rot, k);
  }
  const arm = (x0, y0, hx, hy, cx, cy) => { for (const [c, z] of [[INK, 42], [SKIND, 33],[SKIN, 29]]) p.stroke(c, z, q => { const shift = c===SKIN ? -2 : 0; q.moveTo(x0, y0+shift); q.quadraticCurveTo(cx, cy+shift, hx, hy+shift); }); };
  function roti(x, y, sx, sy, rot = 0) { p.at(x, y, () => { p.both('M-98 0C-92-30-48-34 0-30C48-34 94-32 98-2C92 26 46 20 0 24C-46 20-88 28-98 0Z', ROTI, INK, 5 / Math.max(.35, Math.min(sx, sy))); p.line('M-74-6C-54-20-18-14 6-16M-44 10C-4 2 36 8 74-6', '#dfac5c', 5); p.dot(42, -15, 5, '#c98a3c'); p.dot(-54, 3, 4, '#c98a3c'); }, rot, sx, sy); }
  function bigGlass(x, y, k) { p.at(x, y, () => { p.line('M42-42C96-54 94 45 42 39', INK,16); p.line('M42-42C96-54 94 45 42 39', '#bce7e7',8); p.fill('M-52-64L-40 60H40L52-64Z', '#e9fbf7', .88); p.fill('M-48-34L-40 54H40L48-34Z', material(TEA,48,'#ffcf73','#ac4724')); if (backdrop.ready) p.line('M-39-54H38', '#fff5bf', 4, .85); p.fill('M20-34L18 57H40L48-34Z', '#b96a2c', .6); for (let i = 0; i < 7; i++) p.dot(-42 + i * 14, -36 - (i % 2) * 5, 11, MILK); p.line('M-36-46L-27 40', '#fff', 6, .85); p.line('M-52-64L-40 60H40L52-64Z', INK, 6); p.g.save(); p.at(0, 14, () => star(20), 0); p.g.restore(); }, 0, k); }
  function star(r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = YEL; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); }

  function uncle(x, y, k) {
    const [lx, ly, lcx, lcy, rx, ry, rcx, rcy] = hand, age = now - since, shock = pose === 'shock', dip = w.down * 9 + bob;
    p.at(x, y, () => {
      g.translate(0, dip); const back = ly < -140, rback = ry < -140;
      if (back) arm(-62, -116, lx, ly - dip, lcx, lcy); if (rback) arm(62, -116, rx, ry - dip, rcx, rcy);
      p.both('M-74 12C-82-52-84-104-62-138C-44-154 44-154 62-138C84-104 82-52 74 12Z', MILK, INK, 5); p.fill('M36-150C48-148 56-146 62-138C84-104 82-52 74 10H44C56-50 54-106 36-150Z', '#ead8c4');
      p.both('M-34-150Q0-112 34-150L22-166H-22Z', SKIN, INK, 5); p.line('M-64-136Q-72-146-58-148M64-136Q72-146 58-148', INK, 5);
      p.rect(-76, -40, 152, 58, PINK, 0, INK, 5); for (let i = 0; i < 5; i++) p.rect(-74 + i * 30, -38, 14, 54, PINKD); p.rect(-74, -20, 148, 8, YEL); p.both('M-52-34H52L46 18H-46Z', DEEP, INK, 5); p.rect(-22, -22, 44, 20, TILE, 4, INK, 3);
      p.both('M-57-142L-41-143L-34-96H34L41-143L57-142L64-44H-64Z', material(PINK,64,'#ffb129','#bb1f55'), INK, 4);
      p.fill('M40-93L55-96L62-47H46Z', PINKD);
      p.line('M-58-55H58',YEL,5);
      for(const x of [-45,45]) p.dot(x,-104,5,YEL,INK,2);
      p.at(0,-76,()=>star(15));
      // head
      p.at(0, -154, () => {
        p.oval(-54, -60, 12, 16, SKIN, INK, 5); p.oval(54, -60, 12, 16, SKIN, INK, 5); p.both('M-52-72C-56-22-34 0 0 0C34 0 56-22 52-72C50-108-50-108-52-72Z', material(SKIN,52,'#ffb34f','#853454'), INK, 5); p.fill('M24-96C46-90 52-82 52-72C56-22 34 0 0 0C40-14 44-58 24-96Z', SKIND, .45);
        p.both('M-53-78C-54-122-34-136 0-136C34-136 54-122 53-78Q0-96-53-78Z', material('#fff5db',53,'#ffca57','#b5adcf'), INK, 5); p.both('M-51-98Q0-115 51-98L53-78Q0-96-53-78Z',PINK,INK,3); p.line('M-48-88Q0-103 48-88',YEL,4); p.fill('M22-132C44-126 52-110 51-84L36-87C38-106 34-122 22-132Z', '#6375a1',.25); p.oval(0,-106,15,16,YEL,INK,3); p.at(0,-106,()=>star(9));
        if (shock) { for (const q of [-23, 23]) { p.dot(q, -64, 11, '#fff', INK, 4); p.dot(q, -63, 4.5, INK); } p.line('M-36-84L-14-88M36-84L14-88', INK, 5.5); } else { p.line('M-32-65q9-8 18 0M14-65q9-8 18 0', INK, 5); p.line('M-34-77q10-8 20-3M14-80q10-5 20 3', INK, 5.5); }
        p.oval(0, -51, 10, 8, SKIND); for(const x of [-34,34]) { p.oval(x,-48,10,6,'#f78156'); p.dot(x-3,-50,2,'#ffc48b'); }
        if (shock) p.oval(0, -20, 9, 11, INK); else p.both('M-24-30Q0 2 24-30Q0-24-24-30Z', MILK, INK, 4);
        p.fill('M0-42C-10-50-30-46-38-32C-26-36-12-30 0-34C12-30 26-36 38-32C30-46 10-50 0-42Z', INK);
      }, calm.matches ? 0 : Math.sin(now * 2.1) * .03 + (w.right - w.left) * .07, 1.16);
      // what he is holding
      if (w.left > .2) { g.save(); g.globalAlpha = clamp(w.left * 1.6, 0, 1); const tx = lx + 22, ty = ly + 12, bx = rx - 6, by = ry - 4; if (w.left > .6) for (const [c, z] of [[INK, 25], [TEA, 16], ['#f3b37a', 5]]) p.stroke(c, z, q => { q.moveTo(tx - 4, ty + 8); q.bezierCurveTo(tx + 26, ty + 40, bx + 16, by - 120, bx - (z === 5 ? 3 : 0), by - 26); }); mug(lx, ly - 6, 1.25);
        p.oval(lx-8,ly+15,15,11,SKIN,INK,4);
        p.at(lx,ly,()=>p.line('M-13 11v5M-6 11v6', SKIND,2)); g.restore(); }
      if (!back) arm(-62, -116, lx, ly - dip, lcx, lcy); if (!rback) arm(62, -116, rx, ry - dip, rcx, rcy);
      if (w.left > .2) p.fade(w.left * 1.6, () => { mug(rx - 6, ry, 0); p.dot(rx + 8, ry + 16, 16, SKIN, INK, 5); for (let i = 0; i < 4; i++) p.dot(rx - 22 + i * 11, ry - 33 - (i % 2) * 4, 8.5, MILK, INK, 3); });
      if (pose === 'right' && age < .6) { const q = Math.max(0, age - .1), px = rx + 12 + q * q * 2600; p.at(px, ry - 14, () => { p.oval(0, 8, 58, 13, MILK, INK, 5); roti(-6, -4, .42, .5); p.oval(30, -2, 14, 7, '#d9532f', INK, 4); }); if (q > .05) for (let i = 0; i < 3; i++) p.line(`M${px - 90 - i * 16} ${ry - 20 + i * 12}h-${40 + i * 14}`, MILK, 5, .8); }
      if (won) bigGlass(0, -330, 1.05);
    }, 0, k);
    // the dough: on the counter, or in the air
    if (!won) { const up = pose === 'up' && age < .5, a = clamp(age / .5, 0, 1); if (up || (pose === 'cheer')) p.at(x, y, () => roti(0, -262 - Math.sin(Math.PI * a) * 70, 1, .55 + .45 * Math.abs(Math.cos(a * 9)), Math.sin(a * 12) * .16), 0, k); else if (w.left < .4 && w.right < .4 && !shock) p.at(x, y, () => roti(0, -8, .56 + w.down * .4, .5 - w.down * .2), 0, k); }
  }
  function foreground() {
    // A steaming mug, plate of roti canai and a little bowl of dhal.
    p.oval(142,34,57,12,'#5b1c4055'); bigGlass(130,-11,.73);
    p.oval(-162,41,91,12,'#5b1c4055');
    p.oval(-162,32,88,18,'#99c7cb',INK,4);
    p.oval(-162,26,89,18,MILK,INK,4);
    for(let i=0;i<3;i++) roti(-175+(i%2)*6,20-10*i,.62,.47,i*.045);
    p.at(-110,23,()=>{
      p.both('M-25 0Q-20 36 0 31Q20 36 25 0Z', STEEL,INK,3);
      p.oval(0,0,25,9,'#eb6030',INK,3); p.oval(-3,-1,16,4,'#ffbc45');
      p.dot(3,1,2,'#6c9235'); p.dot(-9,-2,3,'#ab3b21');
    });
    for(let i=0;i<3;i++) {
      const age=calm.matches ? .35 : (now*.53+i*.33)%1;
      p.at(133+Math.sin(age*5+i*2)*15,-57-age*53,()=>{
        p.line('M0 0q-7-8 0-14t0-12',MILK,4,Math.sin(age*Math.PI)*.84);
      });
    }
    for(const [x,y] of [[-182,-165],[-89,-281],[92,-191],[174,-112]]) {
      const q=calm.matches ? .85 : .6+.4*Math.sin(now*3+x);
      p.at(x,y,()=>{p.fill('M0-17Q1-1 12 0Q1 1 0 17Q-1 1-12 0Q-1-1 0-17Z','#fffac8');},0,q);
    }
  }
  return {
    ready: true, quality: backdrop.quality, frame: S.frame, slowdown: S.slowdown, timer() {}, path() {},
    look(v) { view = v; }, menu() { round = 2; view = 'menu'; pose = 'left'; hand.splice(0,8,...POSE.left); w.left=1; since = 1e9; shut = won = cheer = 0; B.clear(); },
    settle(r) { round = r; pose = 'idle'; since = -9; shut = won = cheer = 0; B.clear(); },
    act(d) { act(d); const { x, y, k } = spot(); if (d === 'down') { B.toss(16, x, y - 14, ['#fffaf0', '#fff'], 260, { dir: -Math.PI / 2, spread: 3, g: 300, r: 9, life: .6, shape: 'puff', wide: 120 * k }); shake = Math.max(shake, 3); } if (d === 'up') B.toss(6, x, y - 250 * k, ['#fffaf0'], 120, { r: 5, life: .5, g: 300, shape: 'puff', wide: 150 * k }); },
    bang() { act('shock'); shake = 9; const { x, y } = spot(); B.toss(38, x, y + 20, [TEA, '#b96a2c', MILK, TEA], 620, { dir: -Math.PI / 2, spread: 2.4, r: 10, life: 1.1, g: 1500 }); },
    fall() { shut = now; }, cheer() { act('up'); cheer = now + 1; const { x, y } = spot(); B.toss(40, x, y - 120, [PINK, YEL, MILK, TILE], 520, { shape: 'paper', lift: 260, g: 700, life: 1.4, r: 7 }); },
    win() { won = now; pose = 'win'; since = now; cheer = 1e9; const { x, y } = spot(); B.toss(110, x, y - 200, [PINK, YEL, MILK, '#58c4e0'], 760, { shape: 'paper', lift: 380, g: 620, life: 2.6, r: 8 }); },
    update(t, dt) {
      now = t; const k = r => 1 - Math.exp(-dt * r); if (pose !== 'idle' && pose !== 'win' && view !== 'menu' && now - since > (pose === 'shock' ? .75 : .42)) { pose = 'idle'; since = now; }
      const to = POSE[pose === 'cheer' ? 'up' : pose] || POSE.idle; for (let i = 0; i < 8; i++) hand[i] = mix(hand[i], to[i], k(26)); for (const d in w) w[d] = mix(w[d], pose === d ? 1 : 0, k(24)); if (pose === 'idle' && !calm.matches) { hand[0] += Math.sin(t * 7) * .9; hand[4] += Math.sin(t * 7) * .9; }
      if (view === 'menu' && !calm.matches) {
        hand[1] = POSE.left[1]+Math.sin(t*2.1)*21;
        hand[0] = POSE.left[0]+Math.cos(t*2.1)*8;
        hand[5] = POSE.left[5]-Math.sin(t*2.1)*4;
      }
      bob = calm.matches ? 0 : won || cheer > now ? -Math.abs(Math.sin(t * 7)) * 14 : Math.sin(t * 3) * 1.5; shake = Math.max(0, shake - dt * 24); B.step(dt); if (won && !calm.matches && Math.random() < dt * 9) B.toss(6, Math.random() * S.w, -10, [PINK, YEL, MILK, '#58c4e0'], 120, { shape: 'paper', g: 380, life: 2.4, r: 7 });
    },
    draw() {
      const {x,y,k} = spot(); S.start(calm.matches ? 0 : shake, now);
      if (!backdrop.draw(now,round,x,y)) { paintWall({x,y,k}); g.drawImage(wall.c, 0, 0, S.w, S.h); }
      if (won) { g.save(); g.globalAlpha = .5; for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7 + (calm.matches ? 0 : now * .25), R = S.w + S.h; p.poly([[x, y - 160 * k], [x + Math.cos(a) * R, y - 160 * k + Math.sin(a) * R], [x + Math.cos(a + .22) * R, y - 160 * k + Math.sin(a + .22) * R]], i % 2 ? YEL : PINK); } g.restore(); }
      if (round===4) p.at(x,y,()=>tv(83,-213),0,k);
      p.oval(x,y+8*k,102*k,10*k,'#641c303d');
      uncle(x,y,k);
      p.at(x,y,foreground,0,k); B.draw(p);
      if (shut) { const q = (now - shut) / .55, h = (y + 10) * (q < 1 ? q * q : 1 - Math.abs(Math.sin(Math.min(1, (q - 1) * 2) * Math.PI)) * .06); for (let i = 0; i * 22 < h; i++) { p.rect(-5, h - (i + 1) * 22, S.w + 10, 22, i % 2 ? '#8fa6ac' : '#a7bbc0'); p.rect(-5, h - (i + 1) * 22, S.w + 10, 3, '#6c8389'); } p.rect(-5, h - 8, S.w + 10, 12, INK); if (h > 150) p.at(x, h - 130, () => { p.rect(-86, -34, 172, 68, PINK, 12, INK, 5); g.fillStyle = INK; g.font = '900 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Closed', 0, 3); }, -.04); }
    },
  };
  function spot() {                                       // where he stands and how big he is, for any window
    const a = S.area, desk = S.w > 820;
    const menu=S.open==='menu', beside=desk||(menu&&S.h<=480&&S.w>=500);
    if (S.h<=480 && S.w>=500 && S.open && !menu) {
      return { x:S.w/2, y:S.h*.8, k:S.h/460 };
    }
    const smallMenu = menu && S.h<=480 && beside;
    const y = S.open ? (beside ? S.h*(smallMenu ? .82 : .795) : a.y+a.h-8) : a.y+a.h-4;
    const h = y - (S.open&&beside ? 0 : a.y);
    const wide = S.open&&beside ? S.w*.54 : a.w;
    const k = clamp(Math.min(wide / (menu?418:386), h / (smallMenu ? 405 : menu ? 365 : won ? 449 : 388)), .23, 2.45);
    const x = S.open&&beside ? wide*.5 : a.x + a.w/2;
    return { x:x+(menu?22*k:0), y,k };
  }
}
