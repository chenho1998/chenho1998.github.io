// A local, print-sized keepsake. The caller decides whether to preview or share it.
export async function receipt({score, best, cups, day, url = ''}) {
  const poster = document.createElement('canvas');
  poster.width = 1080;
  poster.height = 1350;
  const ctx = poster.getContext('2d', {alpha:false});
  const ink = '#2c1a32', teal = '#045651', gold = '#ffca31';
  const red = '#c02f28', paper = '#fff4ce', ivory = '#fffdf1';
  const round = '"Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif';
  const mono = '"Courier New", monospace';
  const number = n => n.toLocaleString('en-US');

  ctx.lineJoin = ctx.lineCap = 'round';
  function path(d, fill, stroke, width = 4) {
    const shape = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) { ctx.fillStyle=fill; ctx.fill(shape); }
    if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(shape); }
  }
  function box(x,y,w,h,fill,r=0,stroke,width) {
    const p = new Path2D();
    p.roundRect(x,y,w,h,r);
    path(p,fill,stroke,width);
  }
  function oval(x,y,rx,ry,fill,stroke,width) {
    const p=new Path2D();
    p.ellipse(x,y,rx,ry,0,0,2*Math.PI);
    path(p,fill,stroke,width);
  }
  function text(value,x,y,size,fill,align='left',max=900,font=round) {
    ctx.font='900 '+size+'px '+font;
    ctx.textAlign=align;
    ctx.fillStyle=fill;
    ctx.fillText(value,x,y,max);
  }
  function transform(x,y,angle,draw) {
    ctx.save();
    ctx.translate(x,y); ctx.rotate(angle);
    draw();
    ctx.restore();
  }
  function star(x,y,r,fill,stroke,width=3,points=5) {
    const p=new Path2D();
    for (let i=0;i<points*2;i++) {
      const a=i*Math.PI/points, radius=i%2?r*(points===4 ? .31 : .5):r;
      p.lineTo(x+Math.sin(a)*radius,y-Math.cos(a)*radius);
    }
    p.closePath();path(p,fill,stroke,width);
  }
  function line(y) {
    ctx.setLineDash([11,14]);
    path('M136 '+y+'H944',null,'#9f805b',3);
    ctx.setLineDash([]);
  }

  // Night-market sign, strings of warm bulbs and turquoise ceramic borders.
  const sky=ctx.createLinearGradient(0,0,0,1350);
  sky.addColorStop(0,'#15223c'); sky.addColorStop(.39,'#036265'); sky.addColorStop(1,'#103343');
  box(0,0,1080,1350,sky);
  for(let x=0;x<1080;x+=60)for(let y=360;y<1200;y+=60){
    if(x>=120&&x<960)continue;
    box(x+2,y+2,56,56,(x+y)%120?'#0e8079':'#0a514f',3);
    star(x+30,y+30,23,(x+y)%120?'#17a392':'#106961',null,0,4);
    oval(x+30,y+30,5,5,'#4bb599');
  }
  for(let side of [-1,1]) {
    const x0=side===1?0:1080;
    path('M'+x0+' 0q'+(270*side)+' 108 '+(555*side)+' -15',null,ink,6);
    for(let i=0;i<7;i++) {
      const t=(i+.46)/7;
      const x=x0+side*(540*t+15*t*t),y=216*t*(1-t)-15*t*t;
      const glow=ctx.createRadialGradient(x,y+18,3,x,y+18,43);
      glow.addColorStop(0,'#ffbe4766');glow.addColorStop(1,'#ffb84400');
      oval(x,y+18,43,43,glow);
      box(x-6,y-2,12,14,ink,2);
      oval(x,y+18,10,13,i%3===0?'#ff6959':'#ffcc4b');
      oval(x-3,y+15,3,4,ivory);
    }
  }

  // Serrated paper edge and a small offset like a till slip on a tabletop.
  const slip = new Path2D();
  for(let i=0;i<=84;i++)slip.lineTo(78+i*11,362+(i%2)*11);
  for(let i=84;i>=0;i--)slip.lineTo(78+i*11,1188-(i%2)*11);
  slip.closePath();
  transform(6,12,0,()=>path(slip,'#18112687'));
  path(slip,paper,ink,6);
  box(100,392,880,759,null,0,'#e8c790',2);

  const logo=new Image();
  logo.src=new URL('./logo.svg',import.meta.url).href;
  try {
    await logo.decode();
    ctx.drawImage(logo,59,67,570,294);
  } catch {
    text('MAMAK',350,200,128,ivory,'center',535);
    text('RUSH',350,315,130,gold,'center',500);
  }

  // A foamy glass in a retro sunburst. All artwork is drawn in the PNG itself.
  transform(802,225,-.12,()=>{
    for(let i=0;i<20;i++)transform(0,0,i*Math.PI/10,()=>{
      path('M-22-90L-10-175L23-100Z','#f29d33');
    });
    oval(0,0,145,145,gold,ink,6);
    oval(0,0,128,128,'#ff8b37');
    oval(4,119,135,24,'#c24228',ink,6);
    oval(4,111,137,21,'#82eadd',ink,6);
    oval(-4,110,110,11,'#0baba1');
    const handle='M66-37C183-82 165 69 57 67';
    path(handle,null,ink,39);path(handle,null,'#92ece4',27);path(handle,null,ivory,11);
    path('M-108-67L-91 99C-88 125 61 125 65 99L82-67Z','#95e8e1',ink,8);
    path('M-98-56L-81 86Q-12 110 55 86L71-56Z','#aa3a20');
    path('M-98-56L-83 62Q-5 93 58 55L71-56Z','#e97125');
    path('M-89-46L-82 35Q-16 69 54 25L60-46Z','#ffad47');
    path('M-84-28L-77 47M-75 63L-74 73M56-31L48 55',null,'#fff8c7',8);
    path('M-107-32Q-127-47-112-69Q-113-91-88-92Q-75-119-47-107Q-26-128-5-111Q22-129 38-105Q66-110 72-87Q100-82 89-56Q101-34 68-28Q47-13 30-33Q18-19-3-28Q-18-35-22-17Q-34 17-49-15Q-51-34-64-30Q-86-19-107-32Z',paper,ink,7);
    path('M-94-66Q-89-82-71-78M-58-90Q-41-104-28-90M-15-67Q8-90 26-74M40-85Q56-89 59-71',null,ivory,11);
    for(const [x,y,r] of [[-81,-50,6],[-65,-57,4],[-40,-42,6],[12,-55,7],[48,-46,4],[61,-55,6]])oval(x,y,r,r,'#ffba58');
    oval(-50,13,7,11,ink);
    path('M8 15Q20-2 31 15M-28 27Q-11 49 6 27',null,ink,7);
    oval(-58,34,11,5,'#e95830');oval(31,33,11,5,'#e95830');
    path('M-70 97Q-19 111 44 98',null,ivory,6);
    path('M-55-125Q-74-137-55-153M-8-132Q-27-149-11-167M37-121Q22-135 39-149',null,ivory,8);
  });
  for(const [x,y,r] of [[55,222,23],[614,141,22],[977,124,26],[976,296,16],[621,311,14],[671,91,12]])star(x,y,r,gold,null,0,4);

  // Use fixed columns so long drink names and triple-digit scores stay aligned.
  text('TEH TARIK',136,459,58,teal,'left',486);
  text(day,945,452,34,red,'right',300,mono);
  line(486);
  text('CUP',138,532,29,teal,'left',90,mono);
  text('ORDER',231,532,29,teal,'left',330,mono);
  text('STARS',684,532,29,teal,'center',160,mono);
  text('POINTS',945,532,29,teal,'right',165,mono);
  let stars=0;
  cups.forEach(({points,stars:rating,label},i)=>{
    const y=592+i*61;
    if(!(i%2))box(123,y-43,834,56,'#f8e7bb',8);
    text(String(i+1).padStart(2,'0'),142,y,39,red,'left',69,mono);
    text(label,231,y,37,ink,'left',349);
    for(let j=0;j<3;j++) {
      const x=631+j*53;
      if(j<rating)star(x,y-14,21,gold,'#8e4419',3);
      else oval(x,y-13,7,7,'#c4a177');
    }
    text(number(points),945,y,42,ink,'right',170,mono);
    stars+=rating;
  });
  line(927);
  text('TOTAL',135,1028,64,ink,'left',237);
  text(number(score),945,1037,116,red,'right',380);
  transform(472,995,-.11,()=>{
    box(-86,-38,172,76,null,13,teal,5);
    star(-58,0,16,teal);
    text(stars+'/18',22,14,36,teal,'center',112,mono);
  });
  box(132,1071,816,62,teal,9);
  text('PERSONAL BEST',158,1114,33,paper,'left',416,mono);
  text(number(best),924,1116,42,gold,'right',335,mono);

  const baseline=url?1269:1290;
  text('Your turn! Can you beat my score?',540,baseline,47,ivory,'center',896);
  for(const x of [54,1026])star(x,baseline-19,23,gold,null,0,4);
  if(url)text(url,540,1322,32,'#80f4d6','center',976,mono);
  return new Promise((resolve,reject)=>poster.toBlob(blob=>{
    if(blob)resolve(blob);
    else reject(new Error('Could not create the Mamak Rush receipt.'));
  },'image/png'));
}
