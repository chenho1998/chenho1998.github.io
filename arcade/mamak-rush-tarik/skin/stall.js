// Painted in the cook's coordinate space and cached until the view or shift changes.
import { pen, hash } from '../engine/pen.js';

const ink = '#251831', cream = '#fff4cc', red = '#f54b40', gold = '#ffba32';
const skies = [
  ['#49bfda','#ffe1a1','#ffad65','#aa7681','#715375','#50455e'],
  ['#2989d9','#64e5f6','#ffe7b5','#4e99b6','#397997','#385377'],
  ['#a273db','#ff9a83','#ffd061','#bf6581','#935179','#5c3d68'],
  ['#33266c','#bc51a0','#ff9051','#884a8d','#51367d','#352c59'],
  ['#100e40','#1d4485','#528dba','#47538c','#2b376b','#1c224d']
];

function grad(g, from, to, colors) {
  const fill = g.createLinearGradient(0, from, 0, to);
  colors.forEach((c,i) => fill.addColorStop(i / (colors.length - 1), c));
  return fill;
}

export function makeStall(canvas, S, spot, round) {
  const c = document.createElement('canvas');
  c.width = canvas.width; c.height = canvas.height;
  const g = c.getContext('2d'), p = pen(g), { x, y, k } = spot;
  const left = -x/k - 12, right = (S.w-x)/k + 12, top = -y/k - 10;
  const [sky, mid, dusk, city, far, near] = skies[round];
  g.setTransform(S.dpr * k, 0, 0, S.dpr * k, x*S.dpr, y*S.dpr);
  const width = right-left;
  p.rect(left, top, width, -top+8, grad(g,-380,-50,[sky,mid,dusk]));
  const glow = (x,y,r,col) => {
    const halo = g.createRadialGradient(x,y,0,x,y,r);
    halo.addColorStop(0,col); halo.addColorStop(1,'#ffca5100');
    p.dot(x,y,r,halo);
  };
  glow(-105,-184,170,'#ffeb9ca6');
  p.dot(-109,-176,37,round === 4 ? '#fff7df' : '#ffedac');
  if(round < 4) {
    for (let i=0;i<30;i++) {
      const x = (hash(i)*1100)-550, y=-293+hash(i*11)*170, w=12+hash(i*8)*62;
      p.oval(x,y,w,2+hash(i)*6,'#ffefcf71');
      p.oval(x+w*.27,y-3,w*.4,8,'#ffefcf71');
    }
  } else {
    for(let i=0;i<90;i++) p.dot(hash(i)*width+left,-180-hash(i*3)*188, .5+hash(i),cream);
  }

  // The television tower and the two stepped towers with their sky bridge.
  p.at(-192,-28,()=>{
    p.rect(-6,-205,12,205,city); p.rect(-2,-254,4,61,city); p.dot(0,-254,2.5,cream);
    p.poly([[-16,-208],[16,-208],[9,-188],[-9,-188]],city);
    p.rect(-17,-209,34,4,city,2); p.rect(-11,-202,22,2,dusk);
  });
  for(const x of [122,170]) {
    p.at(x,-44,()=>{
      p.rect(-1.4,-248,2.8,95,far); p.dot(0,-248,2,cream);
      for(let i=0;i<7;i++) {
        const w=20-i*2.6, y=-139-i*15;
        p.rect(-w,y,2*w,-y,far);
        p.rect(-w,y,w*.68,-y,city);
        for(let j=0;j<(i?3:27);j++) p.rect(-w-1,y+j*5,2*w+2,1.2,'#ffecbd92');
      }
      p.rect(-3,-233,6,5,city); p.rect(-2,-239,4,6,far);
      p.rect(-1,-229,2,128,city);
    });
  }
  p.rect(135,-169,20,6,far); p.rect(135,-167,20,2,cream);
  p.line('M141-154L146-165L152-154',far,2.5);
  for(const layer of [0,1]) {
    for(let x=left,i=1;x<right;x+=26,i++){
      const h = 40+hash(i+layer*23)*(layer?49:90), w=22+hash(i*4)*23;
      const col=layer ? near : far;
      p.rect(x,-h,w,h,col);
      p.rect(x+5,-h-8,w*.62,10,col); p.rect(x+9,-h-16,1.5,11,col);
      for(let j=0;j<w-6;j+=7) for(let m=7;m<h;m+=10)
        if(hash(i+j*2+m*.12)>.57) p.rect(x+3+j,-h+m,3,5,round>1?'#ffc060':'#e4d4b89c');
    }
  }
  for(const [x,s] of [[-247,1],[222,-1],[-80,.47]]) {
    p.at(x,0,()=>{
      p.line('M-15 0Q10-80 0-163',near,8);
      for(let i=0;i<9;i++) p.at(0,-163,()=>{
        p.fill('M-2 2Q23-22 52-5Q42-7 31-3L32-8L29-2L18 0L20-6L16 1Z',near);
      }, i*.62-1.06,1+i%2*.22);
    },0,s,Math.abs(s));
  }

  // Teal tiled piers, a shelf of tins, and the struts of the stall.
  const pier = 231;
  for(const side of [-1,1]) p.at(0,0,()=>{
    const max=side<0?-left:right;
    for(let i=pier;i<max;i+=35) for(let j=-39;j>top-39;j-=35) {
      const v=hash(i+j*2);
      p.rect(i,j,35,35,'#103844');
      p.rect(i+1,j+1,33,33,v<.2?'#106865':v>.84?'#0b565a':'#11605e',2);
      p.rect(i+3,j+3,28,2,'#4bc2a14c');
      if(v<.09) p.poly([[i+17,j+7],[i+26,j+17],[i+17,j+27],[i+8,j+17]],'#17847c');
    }
    p.rect(pier-9,top,19,-top,ink);
    p.rect(pier-6,top,13,-top,'#a24439'); p.rect(pier-6,top,4,-top,'#e98148');
    for(let i=258;i<max;i+=181){
      for(let j=0;j<2;j++){
        const y=-68-j*129;
        p.rect(i-3,y+8,160,15,'#062f4066');
        p.rect(i-9,y,163,12,'#c5673d',3,ink,3);
        p.rect(i-9,y,163,4,'#ffaf59',2);
        for(let n=0;n<4;n++) {
          const x=i+n*37,h=41+12*(n%2),col=[red,gold,'#26a694',red,cream][n+j];
          p.rect(x,y-h,32,h,'#ffe8af',4,ink,3); p.rect(x,y-h+7,32,h-13,col);
          p.rect(x+21,y-h+1,8,h-2,'#60122c32');
          p.rect(x+4,y-h+2,4,h-4,'#ffffff58');
          p.oval(x+16,y-h*.49,8,6,cream); p.dot(x+16,y-h*.49,4,col===cream?gold:'#9e3d3c');
          p.rect(x-1,y-h-5,34,7,'#491d33',2,ink,2);
        }
      }
    }
  },0,side,1);
  // Two swags of festoon lights. Highlights are baked into the static layer.
  for(const side of [-1,1]) {
    const curve = t => -370+113*Math.sin(t*Math.PI*.64);
    p.stroke(ink,3,path=>{ for(let i=0;i<=50;i++) path.lineTo(side*305*i/50,curve(i/50)); });
    for(let i=1;i<8;i++){
      const x=side*40*i,y=curve(40*i/305)+4;
      p.rect(x-3,y-7,6,11,ink,1); glow(x,y+8,26,'#ffba32ad');
      p.oval(x,y+8,5.5,7.5,'#fff5cd', '#ffc543',1.8);
      p.dot(x-1.5,y+5,2,'white');
    }
  }
  const roof = Math.max(top,-378);
  p.rect(left,top,width,roof-top+43,'#552035');
  const stripe=49;
  for(let i=Math.floor(left/stripe);i<=right/stripe;i++) {
    const x=i*stripe, a=i%2===0;
    p.rect(x,top,stripe+1,roof-top+42,a?'#923147':'#c98b5f');
    p.rect(x,roof-10,stripe,54,a?'#fb4e43':'#ffdfa0',0,ink,2);
    p.rect(x+1.5,roof+17,stripe-3,33,a?'#c92c3e':'#ecac60',[0,0,20,20],ink,2.5);
    p.rect(x+1,roof+20,stripe-2,23,a?'#f3403d':'#ffdb8b',[0,0,20,20]);
    p.rect(x+2,roof+12,stripe-4,4,'#fff4d647');
  }
  // Back rail and polished counter.
  p.rect(left,-24,width,25,'#995033',1,ink,4); p.rect(left,-21,width,5,'#ed9950');
  p.rect(left,0,width,(S.h-y)/k+10,grad(g,0,152,['#ffbf65','#e78743','#a54029']));
  for(let i=1;i<=7;i++) {
    const row=i*30;
    p.rect(left,row,width,1.8,'#8e3e2c64'); p.rect(left,row+2,width,1.5,'#ffec8766');
    for(let j=0;j<12;j++) p.rect(left+hash(i*377+j)*width,row-5-hash(i*4+j)*18,60*hash(j+i)+8,1.8,'#8e3e2c42',1);
  }
  p.rect(left,-3,width,7,ink); p.rect(left,3,width,6,'#ffe99c');
  if (S.open) {
    p.rect(left,70,width,(S.h-y)/k+10,'#0d454a');
    p.rect(left,70,width,24,'#973c33',0,ink,4); p.rect(left,71,width,7,'#f26d34');
    p.rect(left,96,width,7,'#27173080');
    for(let i=left;i<right;i+=30) p.rect(i,103,5,S.h/k,'#15283880');
  }
  // The controls have their own space on the right when there is room.
  if (S.open === 'menu' && S.w>S.h) {
    const cover=g.createLinearGradient((S.w*.43-x)/k,0,(S.w*.69-x)/k,0);
    cover.addColorStop(0,'#20133300'); cover.addColorStop(1,'#130f2dbd');
    p.rect(left,top,width,S.h/k+24,cover);
  }
  return c;
}
