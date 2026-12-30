// The steel mug pivots about the point where tea leaves its lip. One hundred
// drawing units span the body. All decorations move with the same transform.
const ink = '#28182f';
const clamp = n => Math.max(0, Math.min(1, n));
const paths = new Map();
function brush(c) {
  function path(d, fill, stroke, width = 3.3) {
    let p = paths.get(d);
    if (!p) { p = new Path2D(d); paths.set(d,p); }
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p); }
    return p;
  }
  function oval(x,y,w,h,fill,edge,weight = 3) {
    c.beginPath();
    c.ellipse(x,y,w,h,0,0,2*Math.PI);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = weight; c.stroke(); }
  }
  function grad(x1,y1,x2,y2,stops) {
    const g = c.createLinearGradient(x1,y1,x2,y2);
    for (const [u,color] of stops) g.addColorStop(u,color);
    return g;
  }
  return {path,oval,grad};
}
export function drawPitcher(ctx,{x,y,size,tilt=0}) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(.84 + .57*clamp(tilt));
  ctx.scale(size/100,size/100);
  ctx.lineCap = ctx.lineJoin = 'round';
  const {path,oval,grad} = brush(ctx);
  const steel = grad(-123,0,-15,0,[
    [0,'#506888'],[.14,'#a9c4d2'],[.26,'#f1fdfc'],[.43,'#a8c7d7'],
    [.67,'#6486a8'],[.75,'#537195'],[.79,'#a8c3cf'],[1,'#ecf8f1']
  ]);
  const handle = 'M-111 28Q-147 11-150 40C-153 64-141 90-109 94';
  path(handle,null,ink,19);
  path(handle,null,'#7596b7',12);
  path('M-115 25Q-149 14-151 38Q-156 74-129 85',null,'#fbffff',4);
  path('M-119 5Q-119 0-110 0H-25L-4 3Q-19 12-19 24L-25 112Q-25 122-34 123Q-65 130-105 123Q-112 122-113 114Z',steel,ink,4.4);
  // Reflections of the awning and the amber counter break up the steel.
  path('M-117 11Q-80 26-19 10L-22 31Q-67 45-117 28Z','#1b2e5b40');
  path('M-116 16Q-76 29-73 28L-75 106L-109 101Z','#ecfcff77');
  path('M-86 29L-85 96M-101 33L-99 69M-100 77L-100 85',null,'#ffffff',4);
  path('M-52 43L-53 91L-31 98L-28 33Z','#052c5c42');
  path('M-109 89Q-65 107-26 94L-27 112Q-72 124-110 109Z','#ffa33e66');
  path('M-112 109Q-72 119-25 109L-25 116Q-26 122-33 123Q-67 129-104 123Q-112 122-112 116Z',steel,ink,3);
  path('M-107 114Q-79 121-56 118',null,'#fff9de',3);
  // Rolled stainless rim with an asymmetric pinched spout.
  path('M-120 3C-120-9-48-12-26-7Q-11-4 0 0Q-8 6-19 10Q-62 26-117 11Q-122 9-120 3Z','#cde3e8',ink,4);
  path('M-116 3C-113-5-42-8-25-4L-6 0L-26 7Q-74 18-116 6Z','#415274');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-115,4);
  ctx.bezierCurveTo(-111,-3,-48,-6,-25,-3);
  ctx.lineTo(0,0);
  ctx.lineTo(-26,8);
  ctx.quadraticCurveTo(-80,21,-115,7);
  ctx.closePath();
  ctx.clip();
  const surface = grad(0,-5,0,12,[[0,'#d56423'],[.55,'#ffbf61'],[1,'#ba4b22']]);
  ctx.fillStyle = surface;
  ctx.beginPath();
  ctx.ellipse(-52,10,31+tilt*36,10,0,0,Math.PI*2); ctx.fill();
  for (let i=0;i<9;i++) oval(-71+i*7,4+Math.sin(i*1.5)*2,2.4,1.6,'#fff5cc');
  ctx.restore();
  path('M-113 8Q-71 19-26 9',null,'#fffdf1',3);
  if (tilt > .68) {
    ctx.save();
    ctx.globalAlpha *= clamp((tilt-.68)/.25);
    path('M-26-2Q-10-1 0 0Q-10 4-24 6Z','#f89937');
    path('M-18 0L-4 0',null,'#ffdb8d',1.8);
    ctx.restore();
  }
  // Enamel medallion with a mamak star.
  oval(-66,64,20,22,'#c9e2ed',ink,2.5);
  oval(-66,64,17,19,'#b62432');
  oval(-66,62,16,16,'#f9473b');
  path('M-66 49L-62 58L-52 59L-60 66L-57 77L-66 71L-75 77L-72 66L-80 59L-70 58Z','#ffca24',ink,2);
  path('M-66 53L-64 60H-72L-69 62L-66 60Z','#fffa99');
  ctx.restore();
}

// The top and bottom reference lines are exactly y and y+height. Paint the
// target last so its centre stays visible through both dark tea and white foam.
export function drawGlass(ctx,{x,y,width,height,fill=0,foam=0,target=.7,guide=null,landing=null,time=0,won=false}) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(width/100,height/130);
  ctx.lineJoin = ctx.lineCap = 'round';
  const {path,oval,grad} = brush(ctx);
  const top = 130*(1-clamp(fill+foam)), tea = 130*(1-clamp(fill));
  const goal = 130*(1-clamp(target));
  const handle = 'M44 29C96 4 86 85 42 90';
  path(handle,null,ink,16);
  path(handle,null,'#7bb9cc',10);
  path('M46 27C89 7 84 66 53 84',null,'#d1faff',6);
  path('M54 24Q71 20 76 34M77 43L76 49',null,'white',3);
  path('M43 22L52 22L51 34L43 37M41 81L50 81L50 93L41 97','#bcdae7',ink,2.5);
  const wall = grad(-49,0,49,0,[
    [0,'#54a1b8e0'],[.12,'#fbffffeb'],[.3,'#c7e8e8ac'],[.65,'#b7e7f488'],
    [.84,'#effffdd6'],[1,'#4a87aaa8']
  ]);
  const glass = 'M-48 1Q-44 50-40 119Q-40 126-31 127Q0 131 31 127Q40 126 40 119L48 1Z';
  path(glass,wall,ink,4.5);
  oval(0,0,48,6.4,'#add3dbba',ink,3.5);
  oval(0,0,43,3.8,'#5f8d9cab','#f3fff9',1.5);
  ctx.save();
  const inside = path('M-44 0Q-40 50-36 116Q-35 121 0 121Q35 121 36 116L44 0Z');
  ctx.clip(inside);
  if (landing!=null && top>0) {
    // Refract the last section of the stream through the fluted glass.
    const sx=landing*100, sway=2*Math.sin(21*time);
    path('M'+sx+' -7 Q'+(sx+sway)+' '+(top*.45)+' '+(sx*.75)+' '+Math.min(123,top+2),null,'#eb7b29c9',7);
    path('M'+(sx-1)+' -7 Q'+(sx+sway-1)+' '+(top*.45)+' '+(sx*.75-1)+' '+top,null,'#ffe3a0b5',2);
    oval(sx*.75,top,9+Math.sin(38*time)*1.4,3,'#ffedba');
  }
  if (fill > 0) {
    const depth = grad(0,tea,0,130,[[0,'#ffbd63'],[.18,'#f89b43'],[.76,'#e66c22'],[1,'#ae4319']]);
    ctx.fillStyle = depth;
    ctx.fillRect(-48,tea,96,132-tea);
    oval(0,tea,45,3.3,'#ffcc79');
    ctx.fillStyle = '#a0312052';
    ctx.beginPath(); ctx.moveTo(26,tea);
    ctx.bezierCurveTo(29,tea+25,22,116,2,122); ctx.lineTo(43,122);
    ctx.lineTo(46,tea); ctx.fill();
    // Tiny suspended tea bubbles drift up the front of the glass.
    for (let i=0;i<19;i++) {
      const py = 119-((time*8 + i*27.7)%101);
      if (py > tea+6 && py < 116) {
        const px = Math.sin(i*1.77)*32;
        oval(px,py,1+i%3*.42,1+i%3*.42,'#ffee9388');
      }
    }
  }
  if (foam>0) {
    ctx.fillStyle = '#fff2cf';
    ctx.fillRect(-47,top,94,Math.max(tea-top+1,1));
    const scale = Math.min(1,foam*16);
    for (let i=0; i<14; i++) {
      const px = -44+i*6.8;
      const r = 4+(1+Math.sin(i*27))*.94;
      oval(px,tea,r,r*.7*scale,'#f2ce85');
      oval(px,tea-1.6*scale,r,r*.64*scale,'#fff2cf');
      oval(px,top,r,r*.55*scale,'#fffae6');
      if (foam>.044) oval(px+1,top+1.7,r*.58,1.6,'#fff');
    }
    for (let i=0;i<22;i++) {
      const radius = .8 + i%3*.53;
      if (foam>.047) oval(Math.cos(i*1.77)*38,top+3+((i*3.2)%(tea-top-4)),radius,radius,i%3?'#edc881':'#fffeff');
    }
  }
  // Fluted sides catch the light without masking the physical level.
  path('M-44 3L-40 119L-21 123L-29 14Z','#ffffff26');
  path('M15 118L26 18L37 11L33 115Z','#6c291d1f');
  path('M-35 16L-32 58M-31 67L-30 83',null,'#fffffff0',4.8);
  path('M-25 18L-22 45M32 44L28 94',null,'#fff9dd99',2.7);
  path('M-21 95L-20 115M-10 100L-9 117M21 93L18 116',null,'#ffefa857',3);
  ctx.restore();
  path('M-39 115Q-27 122 0 121Q27 122 39 115L39 119Q39 126 29 127Q0 131-30 127Q-39 126-39 119Z','#a4d6da',ink,2.2);
  path('M-31 122Q-19 125-2 125M7 125L17 124',null,'#fffdf0',3);
  path('M-48 0Q-48 9 0 8Q48 9 48 0',null,ink,5);
  path('M-48 0Q-48 9 0 8Q48 9 48 0',null,'#d3f4f5',2.4);
  path('M-36-2Q-22-5-11-4M13 7L34 5',null,'white',2.4);
  ctx.save();
  ctx.translate(0,goal);
  ctx.fillStyle = won ? '#3dff9e65' : '#ffdb3175';
  ctx.fillRect(-45,-6.5,90,13);
  for (const edge of [-6.5,6.5]) {
    ctx.fillStyle = '#592a1699'; ctx.fillRect(-44,edge-.85,88,1.7);
    ctx.fillStyle = won ? '#70ffc6' : '#ffe96a'; ctx.fillRect(-44,edge-.45,88,.9);
  }
  ctx.setLineDash([6,5]);
  path('M-36 0H36',null,ink,3.5);
  path('M-36 0H36',null,won?'#74ff9a':'#ffe84b',1.55);
  ctx.setLineDash([]);
  for (const side of [1,-1]) {
    ctx.save(); ctx.scale(side,1);
    path('M-59-9Q-61-9-61-6V6Q-61 10-57 9L-39 0Z',won?'#48fa9d':'#ffba18',ink,3.5);
    path('M-58-6L-47-1L-57-2Z','#fff59b');
    ctx.restore();
  }
  ctx.restore();
  if (guide!=null && Number.isFinite(guide)) {
    ctx.save();
    ctx.translate(0,130*(1-clamp(guide)));
    const cyan = '#41f9ff';
    for(let i=-28;i<=29;i+=8) oval(i,0,2.15,2.15,cyan,ink,1.5);
    // Central droplet on the dotted prediction, including when it
    // overlaps the golden line. Aim markers stay clear on the outside.
    path('M0-9C-2-5-6-3-6 1A6 6 0 0 0 6 1Q6-2 0-9Z',cyan,ink,2);
    path('M-3 2L-2-1',null,'#fff',2);
    ctx.restore();
  }
  ctx.restore();
}
