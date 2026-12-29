// Painted into a cached layer once per layout, so the little branches and mountains
// stay crisp at any resolution without eating into the player's reaction time.
import { pen, hash } from '../engine/pen.js';

export function landscape(S, { k, cx, floor }, colors, sun, art, round) {
  const W = S.w, H = S.h, night = round === 4, menu = S.open === 'menu';
  const { ink, paper } = colors, red = night ? '#fa5038' : '#d53421';
  const layer = document.createElement('canvas');
  layer.width = Math.round(W * S.dpr); layer.height = Math.round(H * S.dpr);
  const ctx = layer.getContext('2d'), p = pen(ctx);
  ctx.scale(S.dpr, S.dpr);
  const top = ['#e7e3d6', '#a3b1b5', '#f2c795', '#94a8b1', '#0c1823'][round];
  const mist = ['#fcf3dc', '#ebebdc', '#faeed5', '#e0e5e7', '#263746'][round];
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, top); sky.addColorStop(.5, mist); sky.addColorStop(1, paper);
  p.rect(0, 0, W, H, sky);

  const R = sun[2] * k, X = cx + sun[0] * k, Y = floor - sun[1] * k;
  ctx.drawImage(art.sun, X - R, Y - R, R*2, R*2);
  // Ribbons of mist across the horizon.
  for (let i=0; i<16; i++) {
    const x = hash(i+30) * W, y = Y + R * (hash(i+40)*1.4 - .45);
    p.fade(.28 + .5*hash(i), () => p.at(x, y, () =>
      p.fill('M-166 4L-37 1L-146 -2L-68 -5Q-42 -16 32 -7L98 -6L44 -3L170 1L16 5Z', mist),
      0, .4 + hash(i+10) * k, (.2 + hash(i+20) * .45) * k));
  }
  // Backdrop is always wide enough to bleed off both edges.
  const scale = Math.max((W+20)/1400, k*.92);
  const hills = (sprite, up) => ctx.drawImage(sprite, (W-1400*scale)/2, floor-up*scale, 1400*scale, 465*scale);
  hills(art.far, 290);

  const pagoda = () => {
    p.fill('M-31 4V-83H30V4Z M-1 -115L1 -153L4 -115Z',ink);
    for (let i=0; i<4; i++) p.at(0, -20-i*26, () => {
      p.fill('M-56 2Q-33 -2 -11 -17L-2 -26L2 -26L12 -17Q34 -2 56 2L60 -2Q55 8 28 8L0 7L-27 8Q-52 7 -60 -1Z', ink);
      p.line('M-40 1Q-2 -1 42 1', mist, 1.45);
      for (let j=-2;j<=2;j++) p.rect(j*10-3, 9, 6, 7, mist);
    }, 0, 1-i*.10);
    p.dot(1,-127,4,ink); p.dot(1,-135,3,ink);
  };
  const side = menu ? 1 : -1;
  p.fade(night ? .35 : .58, () => p.at(cx + side * Math.min(W*.34, k*180), floor - k*102, pagoda, 0, k*.79));
  hills(art.near, 191);

  // A ragged patch of ground and long ink marks in the reflected light.
  p.at(cx, floor, () => {
    for (let i=0; i<42; i++) {
      const x = hash(i+466)*370 - 185, y = hash(i+501)*60 - 4;
      p.fade((1 - y/70)*.7, () => p.oval(x, y, 5+hash(i+13)*88, .5+hash(i)*1.4, ink));
    }
    p.fill('M-296 4L-176 0L-191 -3L-80 -6L10 -3L102 -7L110 -3L238 -1L129 4L192 7L70 10L93 16L-17 17L-165 12L-117 9Z',ink,.92);
    for(let i=0;i<120;i++){
      const dir = i%2 ? 1 : -1, x = dir*(108+hash(i+5)*156), y = hash(i)*7;
      const h = hash(i+100)*32, dx = (hash(i+115)-.36)*23 * dir;
      p.poly([[x-1.3,y],[x+dx*.6,y-h*.72],[x+dx,y-h],[x+dx*.52,y-h*.53],[x+1.1,y]],ink);
    }
  }, 0, k);

  // Plum boughs frame the same valley in the menu, every duel and the score screens.
  function bough(x,y,length,angle,tier,seed) {
    const X = x - Math.cos(angle)*length, Y = y + Math.sin(angle)*length;
    const radius = tier*tier*.29;
    p.poly([[x,y-radius],[X,Y-radius*.46],[X,Y+radius*.65],[x,y+radius]],ink);
    if (tier < 3) {
      for (let i = 0; i < 4; i++) {
        const n = seed*11+i;
        const blossom = round===3 ? '#ffffff' : hash(n+2)<.68 ? red : night ? '#ff9678' : '#f78264';
        p.at(X + (hash(n)-.46)*25, Y + (hash(n+1)-.55)*24, () => {
          for(let j=0;j<5;j++) p.at(0,0,()=>p.oval(0,2,1.65,2.85,blossom), j*1.257);
          p.dot(0,0,1.12,paper);
        }, n, .4+hash(n+3));
      }
    }
    if (tier>1) {
      bough(X,Y,length*(.68+hash(seed)*.24),angle+.22+hash(seed+1)*.56,tier-1,seed*2);
      bough(X,Y,length*(.64+hash(seed+3)*.24),angle-.33-hash(seed+2)*.49,tier-1,seed*2+1);
    }
  }
  const zoom = Math.min(W/735, H/530, 2.3);
  // Frame the sun on narrow screens without crossing the title or the round label.
  const stacked = menu && W <= H && H > 480;
  const edge = menu ? W+12 + (stacked ? W*.175 : 0) : -12;
  const perch = stacked ? Math.max(H*.45, Y) : menu ? H*.28 : Math.max(123, H*.32);
  p.at(edge, perch, () => {
    bough(0,0,86,-.65,6,10);
    bough(6,-28,75,-.2,5,15);
    bough(25,14,76,.07,4,8);
  }, 0, side*zoom, zoom);
  return layer;
}
