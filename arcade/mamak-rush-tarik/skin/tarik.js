import {menuFor, Pour, judge, tolerance, count, clamp} from '../engine/pull.js';
import {synth} from '../engine/synth.js';
import {stage, bits} from '../engine/pen.js';
import {definitions, food, customer} from './art.js';
import {qualityPicker} from './quality.js';
import {buildWorld} from './world.js';
import {drawPitcher,drawGlass} from './teaware.js';
import {receipt} from './receipt.js';

const $ = id => document.getElementById(id);
const app = $('app'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const prefs = {};
for (const [name,fallback] of Object.entries({quality:'basic',muted:false,best:0})) {
  const key = name==='best'?'mamak.tarik.best':'mamak.'+name;
  let value = fallback;
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(typeof saved===typeof fallback)value=saved;
  }catch{}
  Object.defineProperty(prefs,name,{get:()=>value,set(v){
    value=v;
    try{localStorage.setItem(key,JSON.stringify(v))}catch{}
  }});
}
const audio=synth(prefs);
const icon=d=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
const play=icon('M6 4L20 12L6 20Z');
const coin='<i class="coin" aria-hidden="true">★</i>';
const params=new URL(location.href).searchParams, requested=params.get('day');
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kuala_Lumpur'}).format(new Date());
const fixed=/^20\d\d-\d\d-\d\d$/.test(requested)&&Number.isFinite(Date.parse(requested))&&new Date(requested).toISOString().startsWith(requested);
const rival=fixed && /^\d{1,4}$/.test(params.get('beat'))?Number(params.get('beat')):null;
const online=location.protocol==='https:'||location.protocol==='http:'&&!['localhost','127.0.0.1'].includes(location.hostname);
const link=()=>online?location.origin+location.pathname+'?day='+day+'&beat='+score:'';

app.innerHTML=definitions+`
  <canvas id="stage" aria-hidden="true"></canvas>
  <section id="menu" aria-label="Mamak Rush">
    <h1><img src="skin/logo.svg" alt="Mamak Rush"></h1>
    <div class="actions">
      <div class="best">${coin} ${rival===null?'Best':'Score to beat'} <b id="best">0</b></div>
      <button id="start" class="primary" disabled>${play} Play</button>
      <p id="pitch">Can you pull 6 perfect glasses of teh tarik?</p>
    </div>
  </section>
  <div id="game" hidden>
    <header>
      <div class="score">${coin}<b id="score">0</b></div>
      <div class="rounds"><span id="number"></span><div id="stamps"></div></div>
      <button id="pause" class="round" aria-label="Pause game">${icon('M8 5V19M16 5V19')}</button>
    </header>
    <div id="visitor">
      <div id="bubble"><b id="order"></b><span id="wish"></span></div>
      <div id="portrait"></div>
    </div>
    <canvas id="pour" aria-hidden="true"></canvas>
    <aside id="reward" hidden><span id="stars"></span><b id="points"></b></aside>
    <div id="controls">
      <button class="primary" id="hold" aria-keyshortcuts="Space">Hold to pour</button>
      <p id="hint" aria-live="polite"></p><small id="shortcuts">Space to pour &nbsp; · &nbsp; ↑ lift &nbsp; · &nbsp; ← → steer &nbsp; · &nbsp; Shift + ↑ high pull</small>
    </div>
  </div>
  <div id="top">
    <button id="help" class="round" aria-label="How to play">?</button>
    <button id="mute" class="round" aria-label="Mute sound"></button>
  </div>
  <div id="overlay" hidden>
    <section class="panel" id="paused" role="dialog" aria-modal="true" aria-labelledby="pauseTitle" hidden>
      <h2 id="pauseTitle">On a break</h2>
      <div class="pauseArt">${food(0)}</div>
      <button class="primary" id="pGo">${play} Resume</button>
      <div class="split"><button id="restart">Restart</button><button id="quit">Menu</button></div>
    </section>
    <section class="panel" id="guide" role="dialog" aria-modal="true" aria-labelledby="guideTitle" hidden>
      <h2 id="guideTitle">The last drop</h2>
      <p><strong>Hold to pour.</strong> Release when the blue drop hits the gold line. The tea in midair will keep falling.</p>
      <p><strong>Slide up for foam.</strong> Slide sideways to catch the tea when the fan blows. Use Space and the arrows on a keyboard. Add Shift to go extra high.</p>
      <p><strong>Earn 3 stars.</strong> Hit the line, match the foam and avoid spills. Finish a long, high pull without the guide for 50 extra points on a perfect cup.</p>
      <button id="gGo" class="primary">Got it</button>
    </section>
    <section class="panel" id="result" role="dialog" aria-modal="true" aria-labelledby="rTitle" hidden>
      <h2 id="rTitle"></h2>
      <div class="total">${coin}<b id="rScore"></b></div>
      <p id="record"></p>
      <div id="lineup"></div>
      <button class="primary" id="rAgain">${play} Play again</button>
      <div class="split"><button id="rCopy">${online?'Copy challenge':'Copy score'}</button><button id="download">Save receipt</button></div>
      <textarea id="manual" readonly hidden aria-label="Your score and game link"></textarea>
      <div id="more"><button id="watch">↻ Best pour</button><button id="rBack">Menu</button></div>
    </section>
  </div>`;
const world=await buildWorld({canvas:$('stage'),calm,luxury:prefs.quality==='luxury'});
const board=stage($('pour')), ink=board.pen, g=ink.g, spray=bits();
const hold=$('hold');
let view,day,orders,cup,results,score,index,previous=0,elapsed=0,after=0;
let take=[],highlight=null,replayTime=0;
let geo, pointer=null, keys=new Set(), input={x:0,h:.13}, frozen=false, tilt=0;
let lastSplash=0, promptZone=false, lastWall=0, useKeys=false;
const quality=qualityPicker(prefs,on=>{world.quality(on);layout()});
quality();
const label=(node,value)=>{if(node.textContent!==value)node.textContent=value};
function layout(){
  const w=innerWidth,h=innerHeight,wide=w>h*1.1;
  if(view==='menu'||view==='guide'){
    const square=document.documentElement.hasAttribute('data-cover');
    const y=h*(wide?.797:square?.847:.655);
    const k=wide?Math.min(w/818,h/461):Math.min(w/465,h/(square?616:895));
    world.frame(w,h,{x:wide?w*.274+16*k:w/2+20*k,y,k},'menu');
  }else{
    const table=h*.695;
    world.frame(w,h,{x:w/2,y:table,k:Math.max(.36,table/370)},'counter');
    board.frame(w,h);
    const width=Math.min(h*.214,w*(wide?.17:.268));
    const height=width*1.30;
    const rim=h*.752-height;
    const size=Math.min(h*.133,w*.216);
    const cx=w*(wide?.429:.47);
    const high=Math.max(h*(h<500?.125:.059)+size*1.5,h*.226);
    geo={w,h,cx,rim,width,height,size,wide,high,low:Math.max(high+h*.067,rim-h*(wide?.113:.145))};
    if(cup)paint();
  }
  world.draw();
}
function show(next){
  view=app.dataset.open=next;
  $('menu').hidden=!['menu','guide'].includes(view);
  $('game').hidden=!$('menu').hidden;
  $('menu').inert=view!=='menu';
  $('game').inert=!['play','replay'].includes(view);
  $('overlay').hidden=['menu','play','replay'].includes(view);
  for(const id of ['result','paused','guide'])$(id).hidden=next!==id;
  layout();
}
function soundIcon(){
  $('mute').innerHTML=icon('M3 9H7L12 5V19L7 15H3Z '+(prefs.muted?'M16 9L22 15M22 9L16 15':'M16 8Q20 12 16 16M19 5Q25 12 19 19'));
  $('mute').setAttribute('aria-label',prefs.muted?'Unmute sound':'Mute sound');
}
function resetInput(){
  pointer=null;keys.clear();frozen=false;input={x:0,h:.13};
  audio.hum(0);
}
function home(){
  resetInput();world.menu();show('menu');$('best').textContent=rival??prefs.best;
  if(rival!==null)$('pitch').textContent='Same six orders. Can you beat '+rival+'?';
}
function begin(){
  audio.wake();audio.tone('sine',440,750,.13,.2);
  day=fixed?requested:today();orders=menuFor(day);
  results=[];score=0;index=0;highlight=null;
  newCup();show('play');
}
function updateScore(){
  $('score').textContent=score;
  $('number').textContent='Cup '+(index+1)+' / '+count;
  $('stamps').innerHTML=orders.map((o,i)=>{
    const r=results[i];
    const status=r?.perfect?'perfect':r?'served':i===index?'current':'';
    return '<i class="'+status+'">'+(r?.perfect?'★':r?r.stars:'')+'</i>';
  }).join('');
}
function newCup(){
  take=[];resetInput();spray.clear();tilt=after=lastSplash=0;promptZone=false;
  const order=orders[index];
  cup=new Pour(order);
  world.settle([0,1,2,2,3,4][index]);world.look('counter');
  $('visitor').className='';$('portrait').innerHTML=customer(order.person);
  $('visitor').getAnimations().forEach(a=>a.cancel());
  if(!calm.matches)$('visitor').animate([{opacity:0,transform:'translateY(10%)'},{opacity:1,transform:'none'}],{duration:240});
  $('reward').hidden=true;$('game').classList.toggle('golden',order.double);
  hold.dataset.wind=order.wind<0?'left':order.wind>0?'right':'none';
  hold.dataset.cup=index+1;hold.dataset.target=order.target.toFixed(3);
  updateScore();prompts();
}
function finishCup(){
  const r=judge(cup,results.at(-1)?.streak||0);
  results.push(r);score+=r.points;updateScore();
  const rank=r.stars*1000+r.points;
  if(take.length&&(!highlight||rank>highlight.rank)){
    const cut=take.findLast(frame=>frame.state.phase==='pour')?.state??take[0].state;
    highlight={rank,index,frames:take,cut};
  }
  $('visitor').className=r.perfect?'happy':'hurry';
  $('order').textContent=r.reaction;
  $('wish').textContent=r.trick?'High pull! +'+(cup.order.double?100:50):r.tip;
  $('reward').hidden=false;
  $('stars').innerHTML='★'.repeat(r.stars)+'<i>'+'★'.repeat(3-r.stars)+'</i>';
  $('points').textContent='+'+r.points;
  if(r.perfect){
    const {cx,width,rim,h}=geo;
    if(!calm.matches)spray.toss(55,cx+cup.catchX*width,rim,['#ffe25b','#39f8cf','#ff7973','#fff3c5'],h*.64,{dir:-Math.PI/2,spread:3.4,g:h*1.12,shape:'paper',r:width*.052,life:1.15});
    audio.tone('sine',1170,1280,.28,.19);audio.tone('sine',2130,2170,.32,.10,.08);
  }else audio.tone('triangle',350,170,.24,.16);
  after=1.78;
}
function finish(){
  resetInput();
  const perfect=results.filter(c=>c.perfect).length, stars=results.reduce((sum,c)=>sum+c.stars,0);
  const record=score>prefs.best;
  if(record)prefs.best=score;
  $('rTitle').textContent=rival!==null?(score>rival?'Challenge won!':score===rival?'A tie!':(rival-score+1)+' more to win'):
    perfect===6?'Six perfect cups!':record?'New best!':perfect>=3?'Teh tarik pro!':'Shift complete';
  $('rScore').textContent=score;
  $('record').textContent=stars+' / 18 stars   ·   Best '+prefs.best;
  $('watch').hidden=!highlight;
  if(highlight)$('watch').textContent='↻ Replay cup '+(highlight.index+1);
  $('lineup').innerHTML=results.map((r,i)=>'<div class="'+(r.perfect?'happy':'')+'" title="'+r.label+' · '+r.points+' points">'+customer(orders[i].person)+'<small>'+'★'.repeat(r.stars)+'☆'.repeat(3-r.stars)+'</small></div>').join('');
  $('rCopy').textContent=online?'Copy challenge':'Copy score';
  $('manual').hidden=true;show('result');
}
function prompts(){
  const {phase,retry,order}=cup;
  const projected=cup.projected, diff=projected-order.target;
  const high=cup.height>=.84, windy=order.wind!==0;
  const out=windy&&Math.abs(cup.catchX-cup.incoming)>=.44;
  const direction=cup.direction, turned=order.double&&direction*order.wind<0;
  const fan=direction<0?'left':direction>0?'right':'none';
  if(hold.dataset.wind!==fan){
    hold.dataset.wind=fan;
    if(order.double)audio.hiss('bandpass',510,2300,1,.37,.19);
  }
  const close=Math.abs(diff)<=tolerance;
  const right=direction>0;
  const aim=right?'right →':'left ←';
  const steer=useKeys?'Press ':'Slide ';
  const lift=useKeys?'Press ↑':'Slide up';
  const action=useKeys?'Hold Space':'Hold to pour';
  const readyTips=['Release when blue meets gold',lift+' to make foam',steer+aim+' to catch the tea','Keep it low · '+steer+aim,lift+' for a tall pull',lift+' and '+aim];
  const wishes=['To the gold line, please!','Make it nice and frothy!',right?'The fan blows right!':'The fan blows left!','Just a little foam.','Extra tall, please!','The fan will switch sides!'];
  let call=retry?'Hold to top up':action;
  let tip=retry?'One more chance · Slower flow':readyTips[index];
  let mood='idle';
  if(phase==='done'){
    const r=results[index];
    call=r.trick?'High pull!':r.perfect?'Perfect!':'Served';
    tip=r.perfect?(r.streak===1?'Level, foam and clean pour':r.streak+' perfect cups in a row!'):r.tip;
    mood=r.perfect?'hit':'miss';
  }else{
    label($('order'),order.double?'Golden cup ×2':order.label);
    label($('wish'),wishes[index]);
    if(phase==='wait'){
      call='Last drops…';tip='Tea in the air still counts';
    }else if(phase==='pour'&&frozen){
      call='Hold to resume';tip='Your pour is paused';
    }else if(phase==='pour'){
      const foam=order.foam;
      const avg=cup.fill?cup.average:cup.height;
      const needLift=foam>0&&avg<foam&&cup.height<foam;
      const building=foam>0&&avg<foam&&cup.height>=foam;
      const highTea=cup.highVolume+cup.drops.reduce((v,d)=>v+(d.height>=.84?d.volume:0),0);
      const trickReady=highTea>.12;
      call=high?(trickReady?'High pull +'+(order.double?100:50):'Pulling high…'):building?'Keep it high':'Pouring…';
      tip=high?'No guide · Release early':building?'Building foam…':needLift?lift+' for more foam':foam<0&&avg>-foam?'Lower the jug':readyTips[0];
      mood=high?'risk':'active';
      if(cup.swing){
        if(turned){call=steer+aim;tip='Switch sides now!';mood='hit'}
        else if(!out){call='Get ready…';tip='The fan is about to turn'}
      }
      if(out&&(!cup.swing||turned)){call=steer+aim;tip='Catch the stream in your glass';mood='miss'}
      else if(!high&&diff>tolerance){call='Let go!';tip='Past the gold line';mood='miss'}
      else if(!high&&diff>=-.055){call='Release!';tip='Let the last drops land';mood='hit'}
      else if(!high&&needLift){call=lift+' ↑';if(useKeys)call='Press ↑'}
      if(cup.swing){
        label($('order'),turned?'Switch '+aim:'Fan turning…');
        label($('wish'),turned?'Catch it!':'Get ready to move');
      }else if(out){
        label($('order'),steer+aim);label($('wish'),'Catch the stream!');
      }else if(mood==='hit'){
        label($('order'),'Release!');label($('wish'),'Let the tea land');
      }else if(high){
        label($('order'),'High pull!');label($('wish'),trickReady?'No guide · +'+(order.double?100:50)+' if perfect':'Hold high for a bonus');
      }else if(needLift&&cup.age>.27){
        label($('order'),lift);label($('wish'),'More foam, please!');
      }
      if(!high&&close&&!out&&!promptZone)audio.tone('sine',1000,1230,.15,.17);
      promptZone=close&&!out&&!high;
    }
  }
  label(hold,call);label($('hint'),tip);
  if(hold.dataset.mood!==mood)hold.dataset.mood=mood;
  if(hold.dataset.phase!==phase)hold.dataset.phase=phase;
  if(hold.dataset.retry!==String(retry))hold.dataset.retry=retry;
  hold.dataset.level=projected.toFixed(4);
}

// Each point is sampled from tea that actually left the jug. When the hand
// changes direction, the part already in flight stays on its original arc.
const spout=height=>geo.low-(geo.low-geo.high)*height;
function stream(){
  const {cx,rim,width}=geo;
  const path=new Path2D();
  let last;
  for(const d of cup.drops){
    const u=clamp((cup.time-d.time)/d.flight);
    const ripple=calm.matches?0:Math.sin(d.time*24)*Math.sin(Math.PI*u)*width*.018;
    const x=cx+width*d.x*u*u+ripple;
    const y=spout(d.height)+(rim-spout(d.height))*(.2*u+.8*u*u);
    if(!last||Math.hypot(last.x-x,last.y-y)>width*.19)path.moveTo(x,y);
    path.lineTo(x,y+.1);
    last={x,y};
  }
  if(cup.phase==='pour'&&last)path.lineTo(cx,spout(cup.height));
  g.save();g.lineJoin=g.lineCap='round';
  const scale=width*(cup.retry?.067:.091);
  for(const [color,weight] of [['#572433',1.25],['#dd6223',1],['#ffab47',.74],['#ffe5a2',.26]]){
    g.strokeStyle=color;g.lineWidth=scale*weight;g.stroke(path);
    g.translate(-scale*.055,0);
  }
  g.restore();
  if(!calm.matches){
    for(let i=0;i<cup.drops.length;i+=8){
      const d=cup.drops[i],u=clamp((cup.time-d.time)/d.flight);
      ink.dot(cx+width*d.x*u*u-scale*.18,spout(d.height)+(rim-spout(d.height))*(.2*u+.8*u*u),scale*.14,'#fff7c7');
    }
  }
}
function wind(){
  const {cx,width,rim,wide,w,h}=geo;
  const dir=cup.direction;
  const r=width*.225, x=wide?cx-width*1.6:w*.105,y=wide?rim+h*.105:rim-h*.033;
  ink.at(x,y,()=>{
    ink.dot(0,0,r,'#74eeee','#22192c',r*.12);
    ink.dot(0,0,r*.82,'#17455d','#fff9cc',r*.06);
    ink.at(0,0,()=>{
      for(let i=0;i<3;i++){
        ink.oval(0,-r*.4,r*.206,r*.395,'#8bffee');
        g.rotate(Math.PI*2/3);
      }
    },calm.matches?0:cup.time*dir*7);
    ink.dot(0,0,r*.19,'#ffb40b','#341d30',r*.07);
  });
  const pos=cx+width*(cup.swing?dir*.69:cup.incoming);
  if(Math.abs((pos-cx)/width-cup.catchX)>=.44){
    g.save();g.setLineDash([width*.07,width*.045]);
    ink.oval(pos,rim,width*.4,width*.076,'#9affee4a','#84ffff',width*.039);
    g.restore();
  }
  for(let i=0;i<3;i++){
    const u=calm.matches?.4:(cup.time*1.3+i*.27)%1;
    const px=cx+dir*(.13+.44*u)*width;
    const py=rim-h*.065-(i%3-1)*width*.092;
    ink.fade(Math.sin(u*Math.PI),()=>{
      for(const [c,k] of [['#133048',.065],['#b5fff7',.032]]){
        ink.stroke(c,width*k,p=>{
          const s=width*dir;
          p.moveTo(px-.105*s,py);p.lineTo(px+.095*s,py);
          p.moveTo(px+.052*s,py-width*.042);p.lineTo(px+.095*s,py);p.lineTo(px+.052*s,py+width*.042);
        });
      }
    });
  }
}
function paint(){
  const {cx,w,h,width,rim,size,height}=geo;
  board.start();g.clearRect(0,0,w,h);
  const x=cx+cup.catchX*width;
  const active=cup.phase==='pour'||cup.phase==='wait';
  const perfect=results[index]?.perfect&&cup.phase==='done';
  const visible=cup.height<.84;
  const close=active&&visible&&Math.abs(cup.projected-cup.order.target)<=tolerance;
  if(perfect||close||cup.order.double){
    const halo=g.createRadialGradient(x,rim+height*.46,0,x,rim+height*.46,width*1.21);
    halo.addColorStop(0,perfect||close?'#56ffcdc9':'#ffbf04da');halo.addColorStop(1,'#ffdd5500');
    g.fillStyle=halo;g.fillRect(x-width*1.28,rim-width*.73,width*2.6,height+width*1.4);
  }
  ink.oval(x+width*.07,rim+height,width*.68,width*.11,'#35132c70');
  ink.oval(x,rim+height-width*.02,width*.52,width*.089,'#250f24a8');
  if(cup.order.wind&&cup.phase!=='done')wind();
  if(cup.drops.length)stream();
  drawPitcher(g,{x:cx,y:spout(cup.height),size,tilt});
  if(cup.phase==='ready'){
    const drop=calm.matches?.4:(Math.sin(cup.time*4)+1)*.5;
    ink.oval(cx,spout(cup.height)+width*.053,width*.032,width*(.038+drop*.028),'#ffac44','#592433',width*.016);
  }
  const end=cup.drops[0];
  const landing=end&&cup.time-end.time>end.flight-.036&&Math.abs(end.x-cup.catchX)<.44?end.x-cup.catchX:null;
  drawGlass(g,{x,y:rim,width,height,fill:cup.fill,foam:cup.foam,target:cup.order.target,landing,
    guide:active&&visible&&view!=='replay'?cup.projected:null,time:calm.matches?0:cup.time,won:close||perfect});
  if(view==='replay'&&cup.time>=highlight.cut.time){
    const y=rim+height*(1-clamp(highlight.cut.level));
    g.save();g.setLineDash([.05*width,.025*width]);
    for(const [col,size] of [['#411738',.044],['#ff86d7',.022]])ink.stroke(col,width*size,p=>{
      p.moveTo(x-.47*width,y);p.lineTo(x+.47*width,y);
    });
    g.restore();
  }
  spray.draw(ink);
}
function impact(drop,caught){
  if(calm.matches||cup.time-lastSplash<.056)return;
  lastSplash=cup.time;
  const {cx,width,rim,height}=geo;
  const mess=!caught||cup.level>1;
  spray.toss(mess?4:2,cx+drop.x*width,mess?rim+height*.91:rim,
    mess?['#ffac4a','#e67226']:['#ffd987','#fffde3'],width*(mess?1.9:.86),
    {dir:-Math.PI/2,spread:2.5,r:width*(mess?.034:.021),g:width*6,life:mess?.42:.17});
}
// Track only the last two seconds. Drop trajectories are immutable, so frames
// can safely reference existing portions instead of storing videos or inputs.
function remember(force=false){
  if(cup.phase==='ready'||(!force&&cup.phase!=='done'&&cup.time-(take.at(-1)?.state.time??-1)<1/40))return;
  const state=Object.assign(Object.create(Pour.prototype),cup,{drops:cup.drops.slice()});
  take.push({state,tilt});
  if(take.length>86)take.shift();
}
function watch(){
  if(!highlight||view!=='result')return;
  resetInput();spray.clear();
  index=highlight.index;replayTime=0;
  const first=highlight.frames[0];
  cup=first.state;tilt=first.tilt;
  $('visitor').className='';$('portrait').innerHTML=customer(cup.order.person);
  $('reward').hidden=true;$('game').classList.toggle('golden',cup.order.double);
  $('number').textContent='Replay · Cup '+(index+1);$('stamps').replaceChildren();
  $('score').textContent='+'+results[index].points;
  label(hold,'Back to score');hold.dataset.mood='idle';
  world.settle([0,1,2,2,3,4][index]);
  show('replay');playClip(0);
}
function playClip(dt){
  const {frames,cut}=highlight;
  replayTime+=dt;
  const time=frames[0].state.time+replayTime*.54;
  const state=frames.findLast(f=>f.state.time<=time)??frames[0];
  cup=state.state;tilt=state.tilt;
  const released=time>=cut.time;
  const final=frames.at(-1).state;
  label($('order'),released?'Let go at '+Math.round(cut.level*100)+'%':'Slow motion');
  label($('wish'),released?'Finished at '+Math.round(final.level*100)+'%':'Watch the tea in the air');
  label($('hint'),released?'Pink marks the level at release':'Can you spot when to stop?');
  if(cup.phase==='done')$('visitor').className=results[index].perfect?'happy':'hurry';
  paint();
  if(time>final.time+.73)show('result');
}
function step(dt){
  spray.step(dt);
  if(after>0){
    after-=dt;
    if(after<=0){
      if(++index===count){index--;finish();return}
      newCup();
    }
  }else if(!frozen){
    tilt+=(+(cup.phase==='pour')-tilt)*(1-Math.exp(-dt*26));
    cup.advance(dt*(cup.swing?.54:1),input.h,input.x,impact);
    remember();
    if(cup.phase==='done'){
      resetInput();finishCup();
    }
    if(cup.phase==='ready'&&cup.retry&&!keys.size){input.x=cup.catchX;input.h=.13}
    if(cup.phase!=='pour')audio.hum(0);
    else audio.hum(.08+cup.height*.055,'bandpass',550+cup.level*610+cup.height*290);
    prompts();
  }
  paint();
}
function frame(ms){
  const dt=Math.min(.065,(ms-previous)*.001);
  previous=ms;
  if(view==='replay')playClip(dt);
  if(view==='play'||view==='menu'){
    elapsed+=dt;
    if(ms-lastWall>=(prefs.quality==='basic'?31:15)){
      world.update(elapsed,.001*Math.min(ms-lastWall,100));world.draw();lastWall=ms;
    }
    if(view==='play')step(dt);
  }
  requestAnimationFrame(frame);
}

function stop(){
  if(view!=='play'||frozen)return;
  if(cup.phase==='pour')remember(true);
  cup.release();audio.hum(0);prompts();
}
function startPour(){
  if(view!=='play'||(!frozen&&!cup.hold()))return false;
  if(!frozen)take=[];
  frozen=false;audio.wake();audio.hiss('lowpass',1200,720,.65,.14,.095);prompts();
  return true;
}
function pause(){
  if(view!=='play')return;
  pointer=null;keys.clear();frozen=cup.phase==='pour';
  audio.hum(0);show('paused');$('pGo').focus();
}
function resume(){
  audio.wake();show('play');prompts();
}
$('game').addEventListener('pointerdown',event=>{
  if(event.target.closest('#pause')||pointer||event.button!==0||!event.isPrimary)return;
  useKeys=false;
  if(!startPour())return;
  event.preventDefault();
  pointer={id:event.pointerId,x:event.clientX,y:event.clientY,origin:cup.catchX,height:cup.height};
  $('game').setPointerCapture(event.pointerId);
});
$('game').addEventListener('pointermove',e=>{
  if(pointer?.id!==e.pointerId)return;
  const dx=(e.clientX-pointer.x)/geo.width;
  const dy=(pointer.y-e.clientY)/Math.min(geo.h*.215,geo.width*1.23);
  input.x=clamp(pointer.origin+dx*1.24,-.88,.88);
  // Leave room for a normal tall pour before the optional trick begins.
  input.h=clamp(pointer.height+dy*(dy>0?.82:1));
});
$('game').addEventListener('pointerup',e=>{
  if(e.pointerId!==pointer?.id)return;
  pointer=null;stop();
  if(cup.phase==='ready')input={h:.13,x:cup.catchX};
});
$('game').addEventListener('lostpointercapture',e=>{if(e.pointerId===pointer?.id)pause()});
function keyAim(){
  const down=(a,b)=>keys.has(a)||keys.has(b);
  const dx=+down('ArrowRight','KeyD')- +down('ArrowLeft','KeyA');
  input.h=down('ArrowUp','KeyW')?(down('ShiftLeft','ShiftRight')?1:.804):down('ArrowDown','KeyS')?0:.13;
  input.x=.71*dx;
}
addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  if(view==='replay'&&['Escape','Space','Enter'].includes(e.code)){e.preventDefault();show('result');return}
  if(e.code==='Escape'||e.code==='KeyP'){
    if(e.repeat)return;
    if(view==='guide')home();else if(view==='paused')resume();else pause();
    return;
  }
  if(view!=='play'||pointer||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight'].includes(e.code))return;
  if(e.code==='Space'&&e.target.matches('#pause,#mute')&&e.target.matches(':focus-visible'))return;
  e.preventDefault();
  if(e.repeat)return;
  useKeys=true;keys.add(e.code);
  if(cup.phase==='ready'||cup.phase==='pour')keyAim();
  if(e.code==='Space')startPour();
});
addEventListener('keyup',e=>{
  if(!keys.delete(e.code)||view!=='play')return;
  if(e.code==='Space')stop();
  if(!pointer&&cup.phase==='pour'&&!frozen)keyAim();
});
addEventListener('resize',layout);
addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)pause();
  audio.sleep(document.hidden);
});
$('watch').onclick=watch;
hold.onclick=()=>{if(view==='replay')show('result')};
$('help').onclick=()=>{show('guide');$('gGo').focus()};
$('gGo').onclick=()=>{home();$('help').focus()};
$('start').onclick=$('restart').onclick=$('rAgain').onclick=begin;
$('pause').onclick=pause;$('pGo').onclick=resume;
$('rBack').onclick=$('quit').onclick=home;
$('mute').onclick=()=>{audio.wake();audio.mute();soundIcon();$('mute').blur();audio.tone('sine',440,570,.14,.17)};
$('rCopy').onclick=async()=>{
  const text='I scored '+score+' in Mamak Rush with '+results.filter(r=>r.perfect).length+'/6 perfect glasses of teh tarik. Can you beat me?'+(link()?'\n'+link():'');
  try{
    await navigator.clipboard.writeText(text);$('rCopy').textContent='Copied!';
  }catch{
    $('manual').hidden=false;$('manual').value=text;$('manual').select();
  }
};
$('download').onclick=async()=>{
  const btn=$('download');btn.disabled=true;
  try{
    const blob=await receipt({score,best:prefs.best,cups:results,day,url:link()});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download='teh-tarik-'+day+'-'+score+'.png';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000);
  }catch{btn.textContent='Try again'}finally{btn.disabled=false}
};
home();soundIcon();$('start').disabled=false;
requestAnimationFrame(frame);
