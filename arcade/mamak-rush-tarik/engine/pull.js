// Horizontal units are glass widths. Vertical levels are fractions of a full glass.
// Each portion keeps the height and wind it had when it left the spout.
export const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
export const count=6;
export const clockStep=1/120;
export const tolerance=.05;
export const ranks=['Azlan','Mei','Ravi','Kak Ina','Ben','Uncle Lim','Nora','Aunty Jo'];
export function menuFor(day) {
  let seed=Number(day.replaceAll('-',''))||1;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const people=ranks.map((_,i)=>i);
  const side=random()<.5?-1:1;
  return ['Classic','Extra froth','Fan on','Just a little foam','Tall pull','Golden cup'].map((label,i)=>{
    const person=people.splice(Math.floor(random()*people.length),1)[0];
    const target=[.66,.72,.59,.74,.65,.76][i]+(i?Math.round(random()*8-4)*.01:0);
    return {label,person,customer:ranks[person],target,
      wind:[0,0,.63,-.65,0,.74][i]*side, foam:[0,.47,0,-.37,.71,.5][i],
      rate:[.32,.33,.35,.37,.39,.4][i],double:i===5};
  });
}
export function judge(cup,chain) {
  const total=cup.fill+cup.foam, delta=total-cup.order.target;
  const high=cup.order.foam;
  const accuracy=clamp(1-Math.abs(delta)/.265);
  const close=Math.abs(delta)<=tolerance;
  const foamOK=high>=0?cup.average>=high:cup.average<=-high;
  const clean=cup.spill<.017 && total<=1;
  const served=accuracy>.01;
  const stars=served?+close + +foamOK + +clean:0;
  const perfect=stars===3;
  const streak=perfect?chain+1:0;
  // Ending a full-height pull hides the prediction. The extra points depend on
  // keeping every star, so lifting on an already messy cup is never mandatory.
  const trick=perfect && cup.cutHeight>=.84 && cup.highVolume>.12;
  const points=served?Math.round(accuracy*100 + 25*stars + (trick?50:0) + (perfect?Math.min(streak,4)*25:0))*(cup.order.double?2:1):0;
  const reaction=perfect?['Cun!','Padu!','Fuh, mantap!'][Math.min(streak,3)-1]:
    !close?(delta>0?'Too much!':'A bit short!'):!foamOK?(high>0?'More froth!':'Less foam!'):'Watch the spill!';
  const tip=perfect?(streak>1?streak+' perfect cups in a row':'Right on the mark'):
    !close?(delta>0?'Let go a little earlier':'Hold a little longer'):!foamOK?(high>0?'Slide up for a taller pull':'Keep the jug low'):'Move the glass under the stream';
  return {label:cup.order.label,points,stars,streak,perfect,reaction,tip,delta,trick,clean,foamOK,close};
}

export class Pour {
  constructor(order){
    this.order=order;
    this.phase='ready';
    this.poured=this.cutHeight=this.highVolume=this.fill=this.foam=this.spill=this.age=this.weight=this.catchX=0;
    this.height=.13;
    this.drops=[];
    this.retry=false;
    this.time=0;
    this.remainder=0;
  }
  get average(){return this.fill?this.weight/this.fill:0}
  get level(){return this.fill+this.foam}
  get projected(){
    let amount=this.level;
    for (const drop of this.drops) if(Math.abs(drop.x-this.catchX)<.44)amount+=drop.volume+drop.foam;
    return amount;
  }
  get aim(){
    const direction=this.order.double?1-2*clamp((this.poured-.20)/.14):1;
    return this.order.wind*direction*(.74+.42*this.height);
  }
  // The fan can reverse before its first deflected drop has landed.
  get incoming(){return this.drops[0]?.x??this.aim}
  get swing(){return this.order.double&&this.poured>=.20&&this.order.wind*this.incoming>-.38}
  get direction(){
    if(!this.order.double)return Math.sign(this.order.wind);
    const next=this.drops[Math.min(12,this.drops.length-1)];
    return Math.sign((next?.x??this.aim)||this.order.wind);
  }
  hold(){
    if(this.phase!=='ready')return false;
    this.phase='pour';this.age=0;return true;
  }
  release(){
    if(this.phase!=='pour')return;
    this.phase='wait';this.cutHeight=this.height;
    if(this.age<.12){
      // A quick tap is a harmless test splash, not a failed order.
      this.poured-=this.drops.reduce((sum,d)=>sum+d.volume,0);
      this.drops=[];this.phase='ready';this.height=.13;
    }
  }
  advance(dt,h,x,onDrop=()=>{}) {
    this.remainder+=dt;
    while(this.remainder>=clockStep){
      this.remainder-=clockStep;
      this.tick(h,x,onDrop);
    }
  }
  tick(h,x,onDrop){
    if(this.phase==='done')return;
    const dt=clockStep;
    this.time+=dt;
    this.catchX+=(clamp(x,-.88,.88)-this.catchX)*(this.swing?.055:.16);
    if(this.phase==='pour'){
      this.age+=dt;
      this.height+=(clamp(h)-this.height)*.12;
      const volume=dt*this.order.rate*(this.retry?.54:1);
      const foam=volume*(.045+.185*this.height);
      this.drops.push({time:this.time,height:this.height,x:this.aim,flight:.26+.34*this.height,volume,foam});
      this.poured+=volume;
      if(this.age>4.8||this.level>=1)this.release();
    }
    // A lower stream can overtake drops from a higher one.
    for(let i=this.drops.length-1;i>=0;i--){
      const drop=this.drops[i];
      if(this.time-drop.time < drop.flight)continue;
      this.drops.splice(i,1);
      const caught=Math.abs(this.catchX-drop.x)<.44;
      if(caught){
        this.fill+=drop.volume; this.foam+=drop.foam;
        this.weight+=drop.volume*drop.height;
        if(drop.height>=.84)this.highVolume+=drop.volume;
      } else this.spill+=drop.volume;
      onDrop(drop,caught);
    }
    if(this.phase==='wait' && !this.drops.length){
      if(!this.retry && this.level<this.order.target-tolerance){
        this.retry=true;this.phase='ready';this.height=.13;
      }else this.phase='done';
    }
  }
}
