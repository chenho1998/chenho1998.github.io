import { scenery } from './luxury.js';
// A 1970s cup run, drawn like a football sticker album. Shots fly at the goal and the keeper dives the way you press.
import { stage, bits, clamp, mix, ease, hash } from '../engine/pen.js';

const NAVY = '#1c2547', MUS = '#f6b93b', MUSD = '#d98f18', ORG = '#ec6a2c', CREAM = '#f8f5ee', SKIN = '#e9ad7c', SKIND = '#cb8656', BRN = '#5a2f1c', SKY = '#8fd0d8';
// sky, sky rays, boards, grass, grass stripe, shade over the crowd, floodlights
const DAYS = [
  [SKY, '#a9dde2', ORG, '#3f9b58', '#348a4c', 0, 0], ['#bcd6c9', '#cfe4d9', '#2f7f8f', '#4a9a55', '#3e8849', .08, 0], ['#f4a261', '#f7b680', '#b8452b', '#4b9150', '#3f7f44', .14, 0], ['#7d6aa8', '#8f7cb9', MUS, '#2f7d56', '#276c4a', .34, .6], ['#18204a', '#232d62', ORG, '#23734d', '#1c6241', .5, 1],
];
// belly position (from the middle of the goal line), turn, then elbows and hands, knees and feet
const POSE = {
  ready: { b: [0, -122, 0], arm: [-68, -14, -92, -58, 68, -14, 92, -58], leg: [-46, 72, -54, 114, 46, 72, 54, 114] }, up: { b: [0, -168, -.1], arm: [-58, -86, -44, -138, 60, -86, 54, -134], leg: [-34, 92, -58, 142, 48, 84, 80, 118] },
  left: { b: [-46, -116, -1.2], arm: [-56, -88, -36, -140, 50, -92, 44, -142], leg: [-32, 92, -46, 142, 44, 80, 60, 122] }, right: { b: [46, -116, 1.2], arm: [-50, -92, -44, -142, 56, -88, 36, -140], leg: [-44, 80, -60, 122, 32, 92, 46, 142] },
  down: { b: [0, -76, 0], arm: [-60, 10, -20, 52, 60, 10, 20, 52], leg: [-74, 22, -84, 68, 74, 22, 84, 68] }, beaten: { b: [0, -104, .16], arm: [-84, -70, -38, -104, 84, -70, 38, -104], leg: [-46, 60, -40, 100, 50, 56, 66, 94] },
  slump: { b: [0, -66, 0], arm: [-62, -14, -17, -60, 62, -14, 17, -60], leg: [-54, 60, -20, 62, 54, 60, 20, 62] }, cup: { b: [0, -140, 0], arm: [-62, -84, -26, -140, 62, -84, 26, -140], leg: [-26, 86, -34, 134, 26, 86, 34, 134] },
};
const SPOT = { up: [10, -324], down: [0, -20], left: [-176, -168], right: [176, -168] };                                // where each shot ends, from the middle of the goal line
const flat = o => [...o.b, ...o.arm, ...o.leg];

export async function buildWorld({ canvas, calm, luxury = true }) {
  const S = stage(canvas), { g, pen: p } = S, B = bits(260), body = flat(POSE.ready);
  const backdrop = scenery(S,calm,luxury);
  let round = 0, now = 0, move = '', since = -9, shake = 0, aim = null, queue = [], saved = null, goalAt = -9, goalSpot = null, fell = 0, won = 0, jump = 0, rows = null, rowKey = '';

  /* ---- pieces ---- */
  function ball(x, y, r, turn = 0) {
    p.at(x, y, () => { p.dot(0, 0, 20, CREAM, NAVY, 2.6); const a0 = -1.37, five = (cx, cy, q) => p.poly(Array.from({ length: 5 }, (_, i) => [cx + Math.cos(a0 + i * 1.2566) * q, cy + Math.sin(a0 + i * 1.2566) * q]), NAVY); five(-1.2, -.8, 7.2); p.stroke(NAVY, 1.9, c => { for (let i = 0; i < 5; i++) { const a = a0 + i * 1.2566; c.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); } }); for (let i = 0; i < 5; i++) { const a = a0 + i * 1.2566; p.dot(Math.cos(a) * 16.6, Math.sin(a) * 16.6, 3, NAVY); } }, turn, r / 20);
  }
  function rays(x, y, c1, c2, r, turn = 0, n = 20) { p.rect(0, 0, S.w, S.h, c1); g.beginPath(); for (let i = 0; i < n; i++) { const a = i * 6.2832 / n + turn, b = a + 3.1416 / n; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } g.fillStyle = c2; g.fill(); }
  const face = mood => {
    p.line('M-18-87l12 2M18-87l-12 2', BRN, 4.5); if (mood === 'sad') { p.line('M-15-76q4 5 8 0M7-76q4 5 8 0', NAVY, 3); } else if (mood === 'happy') p.line('M-15-75q4-6 8 0M7-75q4-6 8 0', NAVY, 3); else { p.dot(-11, -77, 3.6, NAVY); p.dot(11, -77, 3.6, NAVY); }
    p.fill('M0-66C-6-70-18-68-20-56C-12-60-4-58 0-60C4-58 12-60 20-56C18-68 6-70 0-66Z', BRN); if (mood === 'happy') p.fill('M-8-57Q0-45 8-57Z', NAVY); else p.oval(0, -53, mood === 'sad' ? 6 : 5, mood === 'sad' ? 2 : 3.5, NAVY);
  };
  function glove(x, y, a, flip) { p.at(x, y, () => { p.both('M-18 14C-26-4-22-14-14-12L-15-32Q-13-39-7-34L-5-40Q1-46 5-39L10-36Q17-38 16-28L20-22Q26-18 22-4L16 16Z', CREAM, NAVY, 5); p.line('M-14 8H15', ORG, 8);
      p.line('M-11 8H-5', '#ffbe4a', 4); p.line('M-18-7L-15 1L13 1', '#c5dcdf', 5); p.line('M-6-30V-14M5-34V-15M14-28V-13', NAVY, 2.6); }, a, 1.18 * flip, 1.18); }
  /** The keeper, belly at 0,0. v is a flat pose. */
  function keeper(v, mood, front) {
    const [, , , elx, ely, hlx, hly, erx, ery, hrx, hry, klx, kly, flx, fly, krx, kry, frx, fry] = v, limb = (d, c, w) => { p.line(d, NAVY, w + 9); p.line(d, c, w); }, Q = d => new Path2D(d);
    for (const [s, kx, ky, fx, fy] of [[-1, klx, kly, flx, fly], [1, krx, kry, frx, fry]]) { limb(Q(`M${s * 21} 58Q${kx} ${ky} ${fx} ${fy}`), SKIN, 21); const mx = mix(kx, fx, .42), my = mix(ky, fy, .42), a = Math.atan2(fy - my, fx - mx); limb(Q(`M${mx} ${my}L${fx} ${fy}`), CREAM, 22); p.at(mx, my, () => p.line('M0-10V10', ORG, 5), a); p.at(fx, fy, () => p.both('M-13-4L-13 13Q-14 19-6 19H22Q31 18 26 8L13-6Z', NAVY, NAVY, 2), a - 1.5708, s, 1); }
    p.fill('M-42 34H42L50 82Q24 92 4 74Q-18 94-48 84Z', NAVY); p.line('M-40 60l-3 20', CREAM, 4);
    const arms = () => { limb(Q(`M-34-38Q${elx} ${ely} ${hlx} ${hly}`), MUS, 27); limb(Q(`M34-38Q${erx} ${ery} ${hrx} ${hry}`), MUS, 27); }, hands = () => { glove(hlx, hly, Math.atan2(hly - ely, hlx - elx) + 1.5708, 1); glove(hrx, hry, Math.atan2(hry - ery, hrx - erx) + 1.5708, -1); };
    if (!front) arms(); p.both('M-44-44Q0-62 44-44L42 40Q0 50-42 40Z', MUS, NAVY, 5); p.fill('M14-53Q32-50 44-44L42 40Q28 45 16 45Q28-2 14-53Z', MUSD); p.fill('M-43-8Q0 2 43-8V8Q0 18-43 8Z', CREAM); p.both('M-14-54H14V-38Q0-28-14-38Z', SKIN, NAVY, 5);
    p.line('M-41-38L-23-44L0-24L22-44L40-38',CREAM,6);
    p.line('M-40-30L-23-36L0-16L22-36L40-30',ORG,4);
    p.line('M-34 12L-34 34M-27 13L-27 36','#ffdc75',3);
    p.both('M14-20H34V-3Q33 6 24 10Q14 6 14-3Z',NAVY,CREAM,2); star(24,-7,8,MUS);
    p.both('M-40-92C-58-88-56-64-42-60C-40-44-26-44-24-52H24C26-44 40-44 42-60C56-64 58-88 40-92C48-112 28-126 14-118C4-130-10-128-16-118C-34-124-48-110-40-92Z', BRN, NAVY, 5); p.both('M-29-86C-30-54-18-42 0-42C18-42 30-54 29-86C20-100-20-100-29-86Z', SKIN, NAVY, 5); p.fill('M10-96C24-94 29-88 29-86C30-54 18-42 0-42C20-52 22-76 10-96Z', SKIND, .5); p.line('M-40-99Q-36-112-24-109M-11-115Q-4-122 5-115M20-110Q33-113 37-104','#995122',5);
    p.line('M-39-63Q-49-66-46-75M38-63Q49-68 46-77','#361f25',5);
    p.dot(-21,-68,3.2,'#dd8152'); p.dot(21,-68,3.2,'#dd8152');
    face(mood); if (front) arms(); hands();
  }
  function cup() { p.line('M-30-52C-62-54-58-14-20-14M30-52C62-54 58-14 20-14', NAVY, 13); p.line('M-30-52C-62-54-58-14-20-14M30-52C62-54 58-14 20-14', MUS, 6); p.both('M-34-66H34C34-26 24-6 8 0V16H22V30H-22V16H-8V0C-24-6-34-26-34-66Z', MUS, NAVY, 5); p.fill('M12-63H31C31-26 22-8 8-3C16-20 14-44 12-63Z', MUSD); p.line('M-22-54C-22-36-18-24-12-16', '#fff3cf', 5); }

  // A three-colour cut-paper star used on the kit, the pitch banners and the album.
  function star(x, y, r, color) {
    p.poly(Array.from({length:10},(_,i) => {
      const a = i * Math.PI / 5, d = i%2 ? r*.44 : r;
      return [x + Math.sin(a)*d, y - Math.cos(a)*d];
    }),color);
  }
  /* the crowd is painted once per size, a few rows that repeat */
  function crowd(k, y0, y1, cx) {
    const key = [S.w, k.toFixed(3), S.dpr].join(), rh = 15 * k, W = S.w + 60; if (key !== rowKey) { rowKey = key; const d = S.dpr, H = 30 * k; rows = Array.from({ length: 6 }, (_, j) => { const c = document.createElement('canvas'); c.width = W * d; c.height = H * d; const x = c.getContext('2d'), dot = (a, b, rx, ry, f) => { x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, 7); x.fillStyle = f; x.fill(); }; x.scale(d, d); for (let i = 0; i * 14 * k < W + 14; i++) { const h = hash(i * 7 + j * 131), X = (i * 14 + (j % 2) * 7) * k; dot(X, 19 * k, 6.8 * k, 9 * k, [ORG, MUS, CREAM, SKY, '#b8452b', '#3f9b58'][Math.floor(h * 6)]); x.globalAlpha = .25; dot(X + 2 * k, 20 * k, 1.6 * k, 1.6 * k, NAVY); x.globalAlpha = 1; dot(X, 8.5 * k, 4.6 * k, 4.6 * k, [SKIN, SKIND, BRN][Math.floor(hash(i + j * 57) * 3)]); } return c; }); }
    p.rect(0, y0, S.w, y1 - y0, NAVY); for (let j = 0, y = y0; y < y1 + rh; j++, y += rh) { const hop = calm.matches ? 0 : Math.abs(Math.sin(now * (3 + jump * 6) + j * 1.9)) * (1.2 + jump * 9) * k; g.drawImage(rows[j % 6], (cx % (14 * k)) - 30, y - hop - 4 * k, W, 30 * k); }
  }
  function place() {
    const a = S.area, h = Math.max(90, a.h);
    // Keep the crossbar and the boots inside the available panel, even on a short phone.
    const k = Math.min(h/(S.open ? 400 : 412), a.w/414, 1.85);
    const floor = a.y + h * .5 + 166*k;
    return { k, cx:a.x + a.w/2, floor };
  }

  function stadium(w) {
    const { k, cx, floor } = w, L = DAYS[round], top = floor - 352 * k, wall = floor - 196 * k, turf = floor - 172 * k; rays(cx, floor - 180 * k, L[0], L[1], Math.hypot(S.w, S.h), calm.matches ? 0 : now * .02, 22);
    // A second tier of striped awnings and fluttering pennants.
    for (let i = -Math.ceil(S.w / (96*k)); i <= Math.ceil(S.w / (96*k)); i++) {
      const x = cx + i * 96*k;
      if (Math.abs(i) < 2) continue;
      const air = calm.matches ? 0 : Math.sin(now * 3 + i * 1.7)*3;
      p.at(x,top-5*k,()=> {
        p.line('M0 0V-41',NAVY,3);
        p.poly([[1,-42],[36,-34+air],[1,-22]], [ORG,MUS,CREAM][Math.abs(i)%3]);
        p.dot(0,-43,2.8,CREAM);
      },0,k);
    }
    crowd(k, top, wall, cx);
    p.fade(.33,()=>p.rect(0,top,S.w,wall-top,NAVY));
    p.rect(0,top + 47*k,S.w,9*k,NAVY);
    p.rect(0,top + 48*k,S.w,2*k,CREAM);
    for(let i = -Math.ceil(S.w/(164*k));i<=Math.ceil(S.w/(164*k));i++) {
      const x = cx + i*164*k;
      p.at(x,top+47*k,()=> {
        p.poly([[-19,-4],[19,-4],[19,15],[0,25],[-19,15]],NAVY);
        p.poly([[-16,-4],[16,-4],[16,13],[0,21],[-16,13]],i%2? ORG:'#08816e');
        star(0,6,10,CREAM);
      },0,k);
    } if (L[5]) { g.globalAlpha = L[5]; p.rect(0, top - 6 * k, S.w, wall - top + 6 * k, '#141b3d'); g.globalAlpha = 1; } p.rect(0, top - 4 * k, S.w, 5 * k, NAVY);
    if (L[6]) { for (const s of [-1, 1]) { const x = cx + s * Math.min(S.w * .36, 262 * k), y = top - 44 * k; p.rect(x - 3 * k, y, 6 * k, 46 * k, NAVY); p.rect(x - 34 * k, y - 26 * k, 68 * k, 34 * k, NAVY, 5 * k); for (let i = 0; i < 8; i++) p.dot(x + ((i % 4) * 16 - 24) * k, y + (i > 3 ? 0 : -16) * k, 5.6 * k, '#fff7d6'); g.globalAlpha = .1 * L[6]; p.poly([[x - 30 * k, y], [x + 30 * k, y], [cx + s * 40 * k + 200 * k, floor + 40 * k], [cx + s * 40 * k - 200 * k, floor + 40 * k]], '#fff7d6'); g.globalAlpha = 1; } if (!calm.matches) for (let i = 0; i < 7; i++) { const n = Math.floor(now * 2.2 + i * .37), q = (now * 2.2 + i * .37) % 1; if (q < .22 && hash(n + i * 31) < .35 + jump) p.dot(hash(n * 3 + i) * S.w, mix(top + 8 * k, wall - 12 * k, hash(n * 5 + i)), (1 - q * 4) * 9 * k, '#fff'); } }
    p.rect(0, wall, S.w, 24 * k, L[2]); p.rect(0, wall - 1, S.w, 3 * k, NAVY); p.rect(0, wall + 21 * k, S.w, 3 * k, NAVY); p.rect(0, turf, S.w, S.h - turf, L[3]); const deep = floor + 190 * k; g.beginPath(); const n = Math.ceil(S.w / (46 * k) / 2) + 2; for (let i = -n - (n % 2 ? 0 : 1); i <= n; i += 2) { const f = (deep - turf) / (190 + 172) / k; g.moveTo(cx + (i * 46 - 23) * k, turf); g.lineTo(cx + (i * 46 + 23) * k, turf); g.lineTo(cx + (i * 150 + 75) * k * f, deep); g.lineTo(cx + (i * 150 - 75) * k * f, deep); } g.fillStyle = L[4]; g.fill(); p.rect(0, floor - 3 * k, S.w, 6 * k, CREAM);
    for (let i=-Math.ceil(S.w/(120*k));i<=Math.ceil(S.w/(120*k));i++) {
      p.at(cx+i*120*k,wall+11*k,()=> {
        for(let j=-1;j<=1;j++) star(j*17,0,7,CREAM);
        p.line('M-45-3L-29-3M-45 3L-29 3M29-3L45-3M29 3L45 3',CREAM,2.2);
      },0,k);
    }
    // Printed turf speckles, stable between frames.
    p.fade(.2,()=>{
      for(let i=0;i<200;i++){
        const x = hash(2*i+4)*S.w, y = turf + hash(2*i+5)*173*k;
        p.rect(x,y,4*k,1.6*k,i%3 ? CREAM : NAVY);
      }
    });
    p.fade(.19,()=>p.poly([[cx-183*k,floor],[cx+183*k,floor],[cx+245*k,floor-41*k],[cx-121*k,floor-41*k]],NAVY));
  }
  function goal(w) {
    const { k, cx, floor } = w, since = now - goalAt, push = goalSpot && since < 1.2 ? Math.sin(Math.min(1, since / .1) * 1.5708) * Math.exp(-since * 3.2) * (1 + Math.sin(since * 26) * .25) : 0, X = i => -158 + i * 316 / 18, Y = j => -314 + j * 314 / 17;
    const at = (x, y) => { if (!push) return [cx + x * k, floor + y * k]; const dx = x - goalSpot[0] * .86, dy = y - goalSpot[1] * .9, f = Math.exp(-(dx * dx + dy * dy) / 3600) * push * .75; return [cx + (x - dx * f) * k, floor + (y - dy * f) * k]; };
    g.globalAlpha = .72; p.stroke('#fff', 1.5 * k, c => { for (let j = 0; j <= 17; j++) if (push) for (let i = 0; i <= 18; i++) c[i ? 'lineTo' : 'moveTo'](...at(X(i), Y(j))); else { c.moveTo(...at(-158, Y(j))); c.lineTo(...at(158, Y(j))); } for (let i = 0; i <= 18; i++) if (push) for (let j = 0; j <= 17; j++) c[j ? 'lineTo' : 'moveTo'](...at(X(i), Y(j))); else { c.moveTo(...at(X(i), -314)); c.lineTo(...at(X(i), 0)); } for (const s of [-1, 1]) for (let j = 0; j <= 8; j++) { c.moveTo(cx + s * 180 * k, floor + (-330 + j * 41) * k); c.lineTo(cx + s * 158 * k, floor + (-314 + j * 39) * k); } }); g.globalAlpha = 1;
    const post = new Path2D(`M${cx - 180 * k} ${floor + 4 * k}V${floor - 330 * k}H${cx + 180 * k}V${floor + 4 * k}`); g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = NAVY; g.lineWidth = 16 * k; g.stroke(post); g.strokeStyle = CREAM; g.lineWidth = 9 * k; g.stroke(post);
  }
  const start = w => [w.cx, w.floor + 6 * w.k, 33 * w.k];
  function flight(w, dir, q) { const [x0, y0, r0] = start(w), [tx, ty] = SPOT[dir], e = q ** 1.25, bend = dir === 'left' ? 46 : dir === 'right' ? -46 : 0, arc = dir === 'down' ? 0 : -70 * Math.sin(e * 3.1416); return [mix(x0, w.cx + tx * w.k, e) + bend * Math.sin(e * 3.1416) * w.k, mix(y0, w.floor + ty * w.k, e) + arc * w.k * .5, mix(r0, 17 * w.k, e)]; }

  function sticker(w) {
    const a=S.area, k=Math.min(a.h/442,a.w/372,1.78), y=a.y+a.h*.50;
    const t=calm.matches ? 0 : now;
    if (!backdrop.draw(now,round,w.cx,S.h*.69)) {
    rays(w.cx, y, '#f87d2a','#ff9130',Math.hypot(S.w,S.h), t*.025,26);
    // Printed speed bands behind the sticker.
    p.at(w.cx,y,()=>{
      for (const [j, color] of [NAVY,'#108272',CREAM,MUS,'#e4411c'].entries())
        p.rect(-S.w,(j-2)*22,S.w*2,22,color);
    },-.24,1,k);
    }
    p.at(w.cx,y,()=>{
      p.rect(-134,-193,292,400,NAVY,16);
      p.rect(-146,-200,292,400,'#fff7df',16,NAVY,5);
      g.save(); g.beginPath(); g.roundRect(-131,-184,262,319,6); g.clip();
      p.rect(-135,-190,270,330,'#70c9db');
      p.dot(22,-79,94,'#ffcf52');
      p.fade(.35,()=>{for(let i=0;i<20;i++){
        const b=i*Math.PI/10;
        p.at(22,-79,()=>p.poly([[0,0],[310,-18],[310,18]],CREAM),b);
      }});
      p.rect(-135,46,270,64,NAVY);
      for(let j=0;j<4;j++)
        g.drawImage(rows[j],0,0,270*rows[0].height/30,rows[j].height,-135,47+j*14,270,30);
      p.rect(-135,105,270,12,ORG);
      p.rect(-135,117,270,18,'#19816f');
      p.fade(.45,()=>{
        for(let i=-6;i<=6;i++)p.rect(i*20,-55,1.5,194,CREAM);
        for(let i=0;i<=9;i++)p.rect(-140,-55+i*20,280,1.5,CREAM);
      });
      p.line('M-133-56H133',NAVY,12); p.line('M-133-56H133',CREAM,6);
      for(let j=0;j<3;j++) star(-104+j*23,-155,10,NAVY);
      g.restore();
      g.beginPath();g.roundRect(-131,-184,262,319,6);g.strokeStyle=NAVY;g.lineWidth=4;g.stroke();
      const pulse=Math.sin(t*2.1)*4;
      p.at(-15,1+pulse,()=> keeper(flat({ ...POSE.up, leg:[-37,86,-59,132,23,91,26,111] }),'calm',false),.72+.035*Math.sin(t*1.5),1.04);
      p.at(96,-135+pulse,()=> {
        for(let i=0;i<5;i++)p.at(0,0,()=>p.line('M0-42L0-54',CREAM,5),i*.54-.94);
        ball(0,0,33,.26+Math.sin(t*1.1)*.3);
      });
      if (!document.documentElement.hasAttribute('data-cover')) {
        p.dot(-104,162,23,ORG,NAVY,4);
        g.fillStyle=NAVY;g.textAlign='center';g.textBaseline='middle';
        g.font='italic 900 30px Arial, sans-serif';g.fillText('1',-105,164);
        g.font='italic 900 23px Arial, sans-serif';g.fillText('CUP KEEPER',23,161);
        p.line('M-54 180H96',ORG,4);
      }
    },-.078,k);
  }

  return {
    ready: true, quality: backdrop.quality, frame: S.frame, slowdown: S.slowdown, look() {}, menu() { this.settle(0); }, path(keys) { queue = keys.slice(); }, timer(s) { aim = s; if (!s) queue = []; },
    settle(r) { round = r; move = ''; since = goalAt = -9; goalSpot = saved = aim = null; queue = []; fell = won = jump = 0; B.clear(); flat(POSE.ready).forEach((v, i) => { body[i] = v; }); },
    act(d) { const w = place(), q = aim ? clamp(aim.q, 0, 1) : .5; saved = { d, t: now, from: flight(w, d, q) }; queue.shift(); move = d; since = now; shake = Math.max(shake, 2.5); jump = Math.min(1, jump + .22); const [x, y] = SPOT[d]; B.toss(8, w.cx + x * w.k, w.floor + y * w.k, [CREAM, '#fff'], 260 * w.k, { r: 3.5 * w.k, life: .4, g: 500 }); if (d !== 'up') B.toss(9, w.cx + x * .5 * w.k, w.floor, ['#5fb573', '#2b7440'], 240 * w.k, { dir: -1.57, spread: 2, r: 3.5 * w.k, life: .6, shape: 'paper' }); },
    bang(kind, want) { const w = place(), from = flight(w, want, aim ? clamp(aim.q, 0, 1) : 1); goalAt = now; goalSpot = SPOT[want]; saved = { d: want, t: now, from, in: true }; queue = []; move = 'beaten'; since = now; shake = 10; jump = 0; const [x, y] = goalSpot; B.toss(18, w.cx + x * w.k, w.floor + y * w.k, [CREAM, '#fff', ORG], 420 * w.k, { r: 4.5 * w.k, life: .7, shape: 'paper' }); }, fall() { fell = now; },
    cheer() { jump = 1.3; const w = place(); B.toss(50, w.cx, S.area.y, [ORG, MUS, CREAM, SKY], 240, { dir: 1.57, spread: 2.6, wide: S.area.w, r: 5, life: 2, g: 260, shape: 'paper' }); }, win() { won = now; jump = 1.6; shake = 7; },
    update(t, dt) {
      now = t; const on = move && t - since < (move === 'beaten' ? .85 : .42), to = flat(won ? POSE.cup : fell ? POSE.slump : on ? POSE[move] : POSE.ready), q = 1 - Math.exp(-dt * (fell || won ? 9 : on ? 34 : 13)); if (!on) move = ''; if (!on && !fell && !calm.matches) { const s = Math.sin(t * 6); to[1] += Math.abs(s) * -7; to[0] += Math.sin(t * 3) * 7; to[6] += s * 6; to[10] -= s * 6; } if (won && !calm.matches) to[1] -= Math.abs(Math.sin(t * 5)) * 26;
      body.forEach((v, i) => { body[i] = mix(v, to[i], q); }); shake = Math.max(0, shake - dt * 24); jump = Math.max(won ? 1.2 : round * .06, jump - dt * .8); B.step(dt); if (won && Math.random() < dt * 40) B.toss(4, S.area.x + Math.random() * S.area.w, S.area.y - 8, [ORG, MUS, CREAM, SKY, '#ffe08a'], 120, { dir: 1.57, spread: 2, r: 5.5, life: 2.6, g: 150, shape: 'paper' });
    },
    draw() {
      S.start(calm.matches ? 0 : shake, now); const w = place(), { k, cx, floor } = w, menu = S.open === 'menu'; if (menu) { if (!rows) crowd(1, 0, 1, 0); sticker(w); return; }
      if (!backdrop.draw(now,round,cx,floor)) stadium(w);
      goal(w); const [bx, by, br] = body, spin = calm.matches ? 0 : now * 7;
      if (won) { const q = ease((now - won) / .6); g.globalAlpha = .34 * q; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i * .4488 + now * .3, y0 = floor + (by - 176) * k; g.moveTo(cx, y0); g.lineTo(cx + Math.cos(a) * 420 * k, y0 + Math.sin(a) * 420 * k); g.lineTo(cx + Math.cos(a + .22) * 420 * k, y0 + Math.sin(a + .22) * 420 * k); } g.fillStyle = '#ffe08a'; g.fill(); g.globalAlpha = 1; }
      // a goal: the ball sits in the net behind the keeper
      if (saved?.in) { const q = clamp((now - saved.t) / .1, 0, 1), d = now - saved.t, x = cx + SPOT[saved.d][0] * .86 * k, y0 = floor + SPOT[saved.d][1] * .9 * k, drop = Math.min(floor - 14 * k, y0 + Math.max(0, d - .3) ** 2 * 900 * k); if (d < 2.4) ball(mix(saved.from[0], x, q), q < 1 ? mix(saved.from[1], y0, q) : drop, mix(saved.from[2], 15 * k, q), spin * (d < .6 ? 1 : 0)); }
      g.globalAlpha = .32; p.oval(cx + bx * k * 1.3, floor + 5 * k, (72 + Math.abs(br) * 50) * k * clamp(1 + (by + 122) / 260, .6, 1.1), 9 * k, NAVY); g.globalAlpha = 1;
      p.at(cx + bx * k, floor + by * k, () => { if (won) p.at(0, -178, cup, Math.sin(now * 5) * .06, .92); keeper(body, won ? 'happy' : fell || move === 'beaten' ? 'sad' : 'calm', fell > 0); }, br, k * .94);
      if (S.open) { B.draw(p); return; }
      // the shot coming now, and the balls still waiting on the spot
      if (aim && queue.length) {
        const rest = queue.slice(1); rest.forEach((_, i) => { const side = i % 2 ? -1 : 1, n = Math.floor(i / 2) + 1; ball(cx + side * (22 + n * 34) * k, floor + 22 * k, 11 * k, i); });
        const q = aim.live ? clamp(aim.q, 0, 1) : 0, d = queue[0]; g.save(); for (let i = 1; i <= 9; i++) { const f = i / 9; if (f <= q) continue; const [x, y, r] = flight(w, d, f); p.dot(x, y, r * .2 + 1.2 * k, CREAM, NAVY, 1.4 * k); } g.restore(); const [tx, ty] = SPOT[d]; p.dot(cx + tx * k, floor + ty * k, (24 + Math.sin(now * 14) * 3 * (calm.matches ? 0 : 1)) * k, null, NAVY, 7 * k); p.dot(cx + tx * k, floor + ty * k, (24 + Math.sin(now * 14) * 3 * (calm.matches ? 0 : 1)) * k, null, ORG, 3.6 * k);
        const [x, y, r] = flight(w, d, q); ball(x, y, r, spin);
      }
      if (saved && !saved.in) { const d = now - saved.t, [tx, ty] = SPOT[saved.d]; if (d < .8) { const q = clamp(d / .07, 0, 1), away = Math.max(0, d - .16), dx = saved.d === 'left' ? -1 : saved.d === 'right' ? 1 : saved.d === 'up' ? .5 : -.7; ball(mix(saved.from[0], cx + tx * k, q) + dx * away * 520 * k, mix(saved.from[1], floor + ty * k, q) + (away * -420 + away * away * 1500) * k, mix(saved.from[2], 19 * k, q) * (1 + away * 1.5), spin * 2); if (d < .22) { const f = d / .22; g.save(); g.translate(cx + tx * k, floor + ty * k); g.scale(k, k); p.stroke(CREAM, 6 * (1 - f) + 1, c => { for (let i = 0; i < 10; i++) { const a = i * .6283; c.moveTo(Math.cos(a) * (26 + f * 26), Math.sin(a) * (26 + f * 26)); c.lineTo(Math.cos(a) * (34 + f * 46), Math.sin(a) * (34 + f * 46)); } }); g.restore(); } } }
      B.draw(p);
    },
  };
}
