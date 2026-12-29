import { scenery } from './luxury.js';
// A long white hall. The sentry aims, the orange line shows where the shot goes, and you get out of the way.
import { stage, bits, clamp, mix, ease } from '../engine/pen.js';

const INK = '#0d1b2a', COB = '#1f3fe0', COBD = '#1732b8', ORG = '#f4511e', WHITE = '#f7fafc';
// ceiling, floor, sunlit floor, left wall, panel, panel edge, right wall, sunlit wall, ceiling lights, floor lines, far wall
const LIGHT = [
  ['#dfe7ee', '#c9d5df', '#eaf1f6', '#eef3f7', '#dbe5ed', '#bccbd8', '#b4c3d1', '#f3f8fb', '#ffffff', '#9fb1c1', '#f9fbfd'],
  ['#d3dfec', '#b7c7d8', '#dbe8f4', '#e2ebf5', '#cad8e8', '#a5b8cc', '#9db1c7', '#e6f0fa', '#ffffff', '#889db3', '#f2f7fd'],
  ['#ecd8cb', '#d9bfb2', '#ffe2c6', '#f7e8dd', '#ebd2c3', '#cfae9f', '#bfa09a', '#ffe9d2', '#fff6ea', '#ad8f86', '#fff1e0'],
  ['#5d7290', '#64799a', '#8fa8cb', '#7b91b1', '#6a80a1', '#4d6283', '#455a7a', '#8ba5c9', '#e8f3ff', '#40536f', '#b9cce6'],
  ['#132236', '#18293f', '#27406a', '#1e3049', '#17273d', '#0d1a2b', '#101e31', '#28447a', '#6f8dff', '#0a1523', '#3a55b8'],
];
// knee and foot, elbow and hand for each side, then how far the body drops, leans and moves
const MOVE = {
  left: { leg: [-40, -62, -66, -16, 28, -56, 56, -12], arm: [-72, -176, -98, -206, 66, -134, 96, -112], drop: 10, lean: -.3, x: -1, y: 0 }, right: { leg: [-28, -56, -56, -12, 40, -62, 66, -16], arm: [-66, -134, -96, -112, 72, -176, 98, -206], drop: 10, lean: .3, x: 1, y: 0 },
  up: { leg: [-38, -74, -20, -40, 38, -78, 32, -42], arm: [-70, -182, -78, -224, 70, -182, 80, -224], drop: -4, lean: 0, x: 0, y: 1 }, down: { leg: [-54, -56, -62, -5, 56, -50, 74, -6], arm: [-78, -122, -104, -84, 78, -122, 104, -84], drop: 64, lean: .05, x: 0, y: 0 },
  hit: { leg: [-20, -58, -44, -14, 34, -62, 66, -30], arm: [-80, -180, -116, -188, 74, -186, 104, -214], drop: 12, lean: .42, x: .25, y: .18 }, win: { leg: [-20, -56, -24, -6, 22, -56, 26, -6], arm: [-52, -132, -46, -96, 58, -206, 48, -256], drop: 0, lean: 0, x: 0, y: 0 },
};

export async function buildWorld({ canvas, calm, luxury = true }) {
  const S = stage(canvas), { g, pen: p } = S, B = bits(), body = { leg: [-22, -56, -20, -6, 22, -56, 20, -6], arm: [-58, -136, -64, -96, 58, -136, 64, -96], drop: 0, lean: 0, x: 0, y: 0 };
  const backdrop = scenery(S,calm,luxury);
  let round = 0, now = 0, move = '', since = -9, shake = 0, walk = 0, speed = 0, near = 0, nearTo = 0, flash = -9, gun = 1, ghost = [], fell = 0, won = 0, aim = null, zap = null;

  /* the hall in one-point perspective: x is -1 to 1 across, y down, z away from you */
  let vx = 0, vy = 0, U = 1; const T = -1.9, F = 1.55, NEAR = .16, FAR = 9.5, at = (x, y, z) => [vx + x / z * U, vy + y / z * U];
  const quad = (a, b, c, d, col) => p.poly([at(...a), at(...b), at(...c), at(...d)], col);
  function glow(x, y, r, color) {
    const light = g.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    p.dot(x, y, r, light);
  }
  function hall(L) {
    // Project both walls and floor onto the same moving horizon as the runner.
    const night = round >= 3, strips = night ? '#73ccff' : '#faffff';
    const rail = (x1, x2, y) => quad([x1,y,NEAR],[x2,y,NEAR],[x2,y,FAR],[x1,y,FAR], COB);
    p.rect(-12, -12, S.w + 24, S.h + 24, L[0]);
    const surface = g.createLinearGradient(0, vy, 0, vy + U * 1.5);
    surface.addColorStop(0, L[1]); surface.addColorStop(.65, L[2]); surface.addColorStop(1, L[1]);
    quad([-1,F,NEAR],[1,F,NEAR],[1,F,FAR],[-1,F,FAR],surface);
    for (const s of [-1, 1]) {
      const wall = g.createLinearGradient(vx, 0, vx + s * U * 1.8, 0);
      wall.addColorStop(0,L[3]); wall.addColorStop(.4,L[5]); wall.addColorStop(1,L[6]);
      quad([s,T,NEAR],[s,F,NEAR],[s,F,FAR],[s,T,FAR],wall);
      rail(s * .61, s * .67, F);
      rail(s * .85, s * .89, T);
      quad([s,.91,NEAR],[s,1.02,NEAR],[s,1.02,FAR],[s,.91,FAR],COB);
      quad([s,1.06,NEAR],[s,1.09,NEAR],[s,1.09,FAR],[s,1.06,FAR],strips);
    }
    const gap = 1.15, off = walk % gap;
    for (let i = 8; i >= -1; i--) {
      const z = .3 + i * gap - off;
      if (z + gap < NEAR || z > FAR) continue;
      const q = t => Math.max(NEAR, z + t * gap);
      const strip = (x, y, h, a, b, color) => quad([x,y,q(a)], [x,y+h,q(a)],[x,y+h,q(b)],[x,y,q(b)],color);
      for (const s of [-1,1]) {
        strip(s,T + .12, 2.6, .06,.92, L[4]);
        strip(s,T + .25, 2.3, .14,.88, s > 0 ? L[7] : L[3]);
        strip(s,T + .25, 2.3, .14,.18, L[5]);
        strip(s,T + .35, 1.9, .8,.84, strips);
        strip(s,T + .44, .09, .31,.66, COB);
        for (let j = 0; j < 3; j++) strip(s,.18 + .066 * j, .025, .21,.44, L[6]);
        strip(s,1.29, .05, .08,.86, strips);
        strip(s,1.29, .05, .08,.21, ORG);
        quad([s*.74,F,q(.1)],[s*.79,F,q(.1)],[s*.79,F,q(.6)],[s*.74,F,q(.6)],strips);
        quad([s*.5,T,q(.08)],[s*.72,T,q(.08)],[s*.72,T,q(.8)],[s*.5,T,q(.8)],L[8]);
        if (z > .32) {
          const [x,y] = at(s,.09,q(.56));
          p.at(x,y,() => {
            g.fillStyle = night ? '#4982dc' : '#7191bb';
            g.font = 'italic 900 44px Arial'; g.textAlign = 'center'; g.fillText('0' + (round + 1), 0,0);
          }, -s * .15, U / q(.56) * .005, U / q(.56) * .008);
        }
      }
      quad([-.33,T,q(.1)],[.33,T,q(.1)],[.33,T,q(.82)],[-.33,T,q(.82)],L[8]);
      if (z > NEAR) quad([-1,F,z],[1,F,z],[1,F,z*1.012],[-1,F,z*1.012],L[9]);
      p.fade(.33,()=>quad([1,.17,q(.15)],[1,F,q(.28)],[-.66,F,q(.93)],[-.66,F,q(.64)],L[7]));
    }
    const a = at(-1,T,FAR), b = at(1,F,FAR);
    p.rect(a[0],a[1],b[0]-a[0],b[1]-a[1],L[10]);
    glow(vx,vy,U * .91,night ? '#4e92ff8d' : '#ffffffc9');
    const vignette = g.createRadialGradient(vx,vy,U * .26,vx,vy,Math.max(S.w,S.h)*.86);
    vignette.addColorStop(0,'#14397c00'); vignette.addColorStop(1,night ? '#000631c9' : '#1a3d766e');
    p.rect(0,0,S.w,S.h,vignette);
  }
  function robot(x, y, k) {
    const q = won ? clamp((now - won) / .5, 0, 1) : 0;
    const bob = calm.matches || q ? 0 : Math.sin(now * 4) * 2.6;
    const sit = q * 34, kick = Math.max(0, 1 - (now - flash) / .16) * 9;
    p.at(x, y, () => {
      p.oval(0,1,81,9,'#00142b31');
      p.oval(0,1,60,5,'#00142b65');
      for (const s of [-1, 1]) {
        const kn = 42 + q * 19;
        for (const [w, c] of [[16,INK],[10,'#697e9d'],[4,'#b3d7f2']]) {
          p.line(new Path2D('M'+ s*22 +' '+(-58+sit)+'L'+ s*kn +' '+(-30+sit*.4)+' '+ s*30 +'-4'), c,w);
        }
        p.dot(s * kn,-30+sit*.4,10,INK); p.dot(s * kn,-30+sit*.4,5,'#cee6ff');
        p.rect(s*32-18,-12,36,13,INK,4);
        p.rect(s*32-15,-8,30,4,COB,2);
      }
      g.translate(0,bob+sit); g.rotate(q*.12);
      const metal = g.createLinearGradient(-14,0,14,0);
      metal.addColorStop(0,'#506588'); metal.addColorStop(.36,'#97b6d6'); metal.addColorStop(.37,'#3b5173'); metal.addColorStop(1,'#21314b');
      for (const s of [-1,1]) p.at(s*62, s===gun ? -kick : 0, () => {
        p.rect(-s*12-12,-111,24,25,INK,4);
        p.rect(-14,-132,28,56,metal,7,INK,3);
        p.rect(-12,-123,24,9,COB,1);
        p.rect(-12,-113,24,3,WHITE);
        p.dot(0,-76,15,INK);p.dot(0,-76,11,'#586e90');p.dot(0,-76,8,INK);
        p.dot(0,-76,4,ORG); glow(0,-76,14,'#ff501192'); p.dot(0,-76,1.7,WHITE);
      }, s*q*.45);
      p.line('M17-136L22-163',INK,4);
      p.dot(22,-163,6,ORG,INK,2); glow(22,-163,12,'#ff520570');
      const shell = g.createRadialGradient(-16,-126,6,-4,-104,55);
      shell.addColorStop(0,'#ffffff');shell.addColorStop(.61,'#d9ebf9');shell.addColorStop(.64,'#b4cde2');shell.addColorStop(1,'#7894b6');
      p.dot(0,-100,52,shell,INK,2);
      p.fill('M-17-149Q0-155 17-149L10-137H-10Z',COB);
      p.fill('M-38-65Q0-56 38-65Q0-30-38-65',INK);
      p.line('M-26-61Q0-54 26-61',COB,5);
      p.line('M-37-125Q-33-134-23-138',WHITE,5);
      p.both('M-45-113Q-44-125-34-126Q0-133 34-126Q44-125 45-113V-94Q45-82 33-80Q0-72-33-80Q-45-82-45-94Z','#091327','#637fa0',2);
      p.fill('M-42-110Q-42-122-33-123Q0-130 32-123Q40-121 42-114Q0-112-42-98Z','#2f405b');
      if (q) p.line('M-11-114L11-92M11-114L-11-92',ORG,6);
      else if (move === 'hit' || fell) p.line('M-16-97q8-12 16 0M4-97q8-12 16 0',ORG,5);
      else p.at(clamp(body.x,-1,1)*9,-103,() => {
        p.dot(0,0,19,INK,'#526381',1.5); glow(0,0,32,'#ff4213bf');
        p.dot(0,0,14,'#d62a08','#ff8961',1.1); p.dot(0,0,9,ORG); p.dot(0,0,5,'#fff1ba'); p.dot(-5,-5,2.5,WHITE);
        p.rect(-35,-.6,70,1.2,'#ff70458a');
      });
      p.line('M-8-70H8','#447396',2.5);
    },0,k);
  }
  const muzzle = (x, y, k, s) => [x + s * 62 * k, y - 76 * k];

  /* you, from behind, feet at 0,0, about 215 tall */
  function runner(b, tint) {
    const c = x => tint || x, d = b.drop, [lk, ly, lf, lfy, rk, ry, rf, rfy] = b.leg, [le, ley, lh, lhy, re, rey, rh, rhy] = b.arm;
    p.line(`M-14 ${-104 + d}L${lk} ${ly + d * .3} ${lf} ${lfy}`, c('#16263a'), 25); p.line(`M15 ${-104 + d}L${rk} ${ry + d * .3} ${rf} ${rfy}`, c('#1d3048'), 25); for (const [x, y] of [[lf, lfy], [rf, rfy]]) { p.rect(x - 15, y - 6, 30, 14, c(INK), 5); p.rect(x - 15, y + 5, 30, 4, c(ORG), 2); }
    g.translate(0, d); p.line(`M-34-166L${le} ${ley} ${lh} ${lhy}`, c(COBD), 21); p.line(`M34-166L${re} ${rey} ${rh} ${rhy}`, c(COB), 21); p.dot(lh, lhy, 10, c(INK)); p.dot(rh, rhy, 10, c(INK));
    p.fill('M-36-178Q0-190 36-178L40-100Q36-84 46-70L16-84-4-74-38-80Q-30-96-38-110Z', c(COB)); if (!tint) { p.fill('M6-184Q30-182 36-178L40-100Q36-84 46-70L16-84Q12-130 6-184Z', COBD); p.fill('M-38-140L41-132 41-118-38-126Z', WHITE); p.line('M-36-112L41-104', ORG, 4); }
    p.rect(-13,-196,26,21,c(INK),5);
    p.both('M-30-214Q-33-253 0-256Q33-253 30-214L23-193Q0-184-23-193Z',c(COBD),c(INK),3);
    if (!tint) {
      p.fill('M-28-223Q-26-255 0-254Q23-252 28-223Z',COB);
      p.fill('M-6-253H6L4-221H-4Z',WHITE);
      p.rect(-31,-224,62,19,INK,6);
      p.rect(-22,-217,44,5,'#52e6ff',2);
      p.line('M-12-159L0-150L12-159',WHITE,6);
      p.line('M-12-149L0-140L12-149',WHITE,4);
    }
  }

  function place() {
    const a = S.area, menu = S.open === 'menu', h = Math.max(85, a.h);
    vx = a.x + a.w / 2;
    U = Math.min(Math.max(a.w * .55, 120), h * .82);
    vy = a.y + h * (menu ? .39 : .25);
    const floor = a.y + h - Math.min(20, h * .045);
    if (menu) {
      const kr = Math.min(a.w / 227, h / 228, 4);
      return { floor, ry: a.y + h * .49 + 86 * kr, kr, ky: 0, rx: vx };
    }
    const kr = Math.min(h / (460 - near * 110), a.w / 276);
    const ky = Math.min(h / 563, a.w / 405);
    return { floor, ry: a.y + h * .10 + 166 * kr, kr, ky, rx: vx + (won || calm.matches ? 0 : Math.sin(now * .9) * 10) };
  }

  return {
    ready: true, quality: backdrop.quality, frame: S.frame, slowdown: S.slowdown, look() {}, menu() { this.settle(0); near = nearTo = 0; },
    settle(r) { round = r; move = ''; since = -9; near = nearTo = r * .12; fell = won = 0; ghost = []; aim = zap = null; B.clear(); Object.assign(body, { drop: 0, lean: 0, x: 0, y: 0 }); }, timer(s) { aim = s; }, path() {},
    act(d) { const w = place(); ghost.push({ t: now, b: structuredClone(body) }); if (ghost.length > 3) ghost.shift(); const [mx, my] = muzzle(w.rx, w.ry, w.kr, gun); zap = { t: now, mx, my }; B.toss(9, vx, w.floor - 4, [ORG, '#ffd2bf', WHITE], 260, { dir: -Math.PI / 2, spread: 2.2, r: 3.5, life: .5, g: 900 }); move = d; since = flash = now; gun = -gun; speed = 2.6; nearTo = Math.min(1, nearTo + .05); shake = Math.max(shake, 2.5); },
    bang() { const w = place(), [mx, my] = muzzle(w.rx, w.ry, w.kr, gun); zap = { t: now, mx, my, hit: true }; move = 'hit'; since = flash = now; shake = 11; B.toss(26, vx, w.floor - 120 * w.ky, [ORG, '#ffd2bf', WHITE, COB], 480, { r: 5, life: .8, g: 900, shape: 'paper' }); }, fall() { fell = now; },
    cheer() { nearTo = Math.min(1, nearTo + .1); speed = 5; }, win() { won = now; const w = place(); shake = 8; B.toss(60, w.rx, w.ry - 90 * w.kr, [ORG, COB, WHITE, '#8ea2b5'], 620, { r: 6, life: 1.6, g: 700, shape: 'paper', lift: 200 }); },
    update(t, dt) {
      now = t; const k = r => 1 - Math.exp(-dt * r), on = move && now - since < (move === 'hit' ? .7 : .4), m = won ? MOVE.win : on ? MOVE[move] : null; if (!on) move = '';
      const s = Math.sin(t * 9), c = Math.max(0, s), d = Math.max(0, -s), idle = { leg: [-20, -56 - c * 22, -18, -6 - c * 34, 20, -56 - d * 22, 18, -6 - d * 34], arm: [-56, -140, -50 - s * 14, -108 - s * 20, 56, -140, 50 - s * 14, -108 + s * 20], drop: Math.abs(s) * 3, lean: 0, x: 0, y: 0 }, to = m || (calm.matches ? { ...idle, leg: [-20, -56, -18, -6, 20, -56, 18, -6] } : idle);
      for (const key of ['leg', 'arm']) body[key].forEach((v, i) => { body[key][i] = mix(v, to[key][i], k(on ? 30 : 16)); }); for (const key of ['drop', 'lean', 'x', 'y']) body[key] = mix(body[key], to[key], k(on ? 26 : 13));
      speed = mix(speed, S.open ? .12 : won || fell ? 0 : .8, k(3)); if (!calm.matches) walk += speed * dt; near = mix(near, nearTo, k(4)); shake = Math.max(0, shake - dt * 26); B.step(dt); if (won && !calm.matches && Math.random() < dt * 14) { const w = place(); B.toss(3, w.rx, w.ry - 110 * w.kr, ['#ffd2bf', ORG], 300, { r: 3, life: .5, g: 700 }); }
    },
    draw() {
      S.start(calm.matches ? 0 : shake, now); const w = place(), L = LIGHT[round]; if (!backdrop.draw(now,round,vx,vy)) hall(L); robot(w.rx, w.ry, w.kr); const menu = S.open === 'menu', tx = vx, ty = w.floor - 20 * w.ky;
      if (menu) {
        const [mx, my] = muzzle(w.rx,w.ry,w.kr,-1), end = S.area.y + S.area.h * .96;
        for (const [width,col] of [[21,'#ff4a0b36'],[10,'#ff4200'],[3,'#fff7d5']]) p.line(new Path2D('M'+mx+' '+my+'L-20 '+end),col,width*w.kr*.5);
        glow(mx,my,26*w.kr,'#ff6521ee'); p.dot(mx,my,4*w.kr,WHITE);
        return;
      }
      if (S.open === 'offer' || S.open === 'paused') return void B.draw(p);
      // where the next shots will go
      if (aim) { const [mx, my] = muzzle(w.rx, w.ry, w.kr, gun), q = clamp(aim.q, 0, 1), rest = aim.n - aim.at - 1; g.save(); g.setLineDash([7, 7]); for (let i = 1; i <= rest; i++) { const s = i % 2 ? -gun : gun, [ax, ay] = muzzle(w.rx, w.ry, w.kr, s), ex = tx + (i % 2 ? -1 : 1) * S.area.w * (.16 + i * .07); p.line(new Path2D(`M${ax} ${ay}L${ex} ${w.floor + 30}`), ORG, 1.8, .8); } g.restore(); const th = aim.live ? 3 + q * 5 : 2.4; p.line(new Path2D(`M${mx} ${my}L${tx} ${ty}`), WHITE, th + 4); p.line(new Path2D(`M${mx} ${my}L${tx} ${ty}`), ORG, th); p.dot(mx, my, th + 4, WHITE); p.dot(mx, my, th + 1.5, ORG); }
      const u = 125 * w.ky, col = round > 2 ? '#7f9bff' : '#a9bcf5'; for (const o of ghost) { const a = 1 - (now - o.t) / .3; if (a > 0) p.fade(a * .5, () => p.at(vx + o.b.x * u, w.floor - o.b.y * u, () => runner(o.b, col), o.b.lean, w.ky)); }
      if (zap && now - zap.t < .16) { const q = (now - zap.t) / .16, ex = tx + (tx - zap.mx) * .35, ey = ty + (ty - zap.my) * .35; p.line(new Path2D(`M${mix(zap.mx, ex, q * .5)} ${mix(zap.my, ey, q * .5)}L${ex} ${ey}`), '#fff', 13 * (1 - q) + 2); p.line(new Path2D(`M${mix(zap.mx, ex, q * .5)} ${mix(zap.my, ey, q * .5)}L${ex} ${ey}`), ORG, 6 * (1 - q)); p.dot(zap.mx, zap.my, 24 * (1 - q) + 4, WHITE); p.dot(zap.mx, zap.my, 13 * (1 - q) + 2, '#ffb89f'); p.dot(ex, ey, 40 * q, null, WHITE, 5 * (1 - q)); }
      const f = fell ? ease((now - fell) / .5) : 0, wq = won ? ease((now - won) / .6) : 0, x = vx + body.x * u + wq * 92 * w.kr, y = mix(w.floor, w.ry + 26 * w.kr, wq), kk = mix(w.ky, w.ky * .8, wq); p.g.save(); g.globalAlpha = .22; p.oval(vx + body.x * u + wq * 92 * w.kr, y + 5, 52 * kk * (1 - body.y * .3), 8 * kk, INK); g.restore();
      p.at(x, y - body.y * u - f * 8, () => runner(body), body.lean + f * 1.35, kk); B.draw(p);
      if (won) { const q = (now - won) / .5; if (q < 1) p.dot(w.rx, w.ry - 96 * w.kr, q * S.w * .6, null, WHITE, 16 * (1 - q)); }
    },
  };
}
