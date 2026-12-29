// The painting is loaded on demand. Draw it once per viewport and keep
// gameplay and the weather animation separate from this cached backdrop.
export function scenery(stage, calm, on) {
  const image = new Image();
  let enabled, cache;
  function quality(value) {
    enabled = value;
    stage.most = value ? 2 : 1;
    if (!value) cache = null;
    else if (!image.src) image.src = new URL('./luxury.webp', import.meta.url).href;
  }
  quality(on);

  function paint(round, x, y) {
    const { w, h, open, dpr } = stage;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
    const g = canvas.getContext('2d');
    g.scale(dpr, dpr);
    const title = open === 'menu', tall = w <= h && h > 480;
    const ratio = image.naturalWidth / image.naturalHeight;
    // Keep the steps at the fighter's feet. Leave paper for the portrait
    // lettering and crop the landscape from the sides without stretching it.
    const paper = '#f8ecd5';
    const top = tall && title ? Math.min(y*.34, stage.area.y*.84) : 0;
    const height = Math.max((y-top)/.902,w/ratio);
    const width = height*ratio;
    const dx = Math.max(w-width,Math.min(0,x-width*.68));
    const dy = y-height*.902;
    g.fillStyle = paper;
    g.fillRect(0,0,w,h);
    g.drawImage(image, dx,dy,width,height);
    if (title && tall) {
      const wash = g.createLinearGradient(0,Math.max(0,dy),0,Math.max(dy+height*.18,stage.area.y+12));
      wash.addColorStop(0, paper);
      wash.addColorStop(.34, '#f8ecd5cf');
      wash.addColorStop(1, '#f8ecd500');
      g.fillStyle = wash;
      g.fillRect(0,0,w,h);
    }
    // Morning, rain, autumn, snow, and the black moon.
    g.fillStyle = ['#0000','#3c65844c','#e4821024','#adc4d88a','#0b1935af'][round];
    g.fillRect(0,0,w,h);
    const aura = g.createRadialGradient(x,y-height*.31,0,x,y-height*.31,height*.44);
    aura.addColorStop(0,round===4 ? '#06132c99' : '#fff4d98a');
    aura.addColorStop(1,round===4 ? '#06132c00' : '#fff4d900');
    g.fillStyle = aura;
    g.fillRect(0,0,w,h);

    const rock = g.createLinearGradient(0,y,0,y+height*.098);
    rock.addColorStop(0,'#271f2300');
    rock.addColorStop(.71,'#221c20bb');
    rock.addColorStop(1,'#141316');
    g.fillStyle = rock;
    g.fillRect(0,y,w,h-y);
    if (title && !tall) {
      const wash = g.createRadialGradient(w*.24,h*.51,0,w*.24,h*.51,w*.32);
      wash.addColorStop(0,'#fff7dfc5'); wash.addColorStop(1,'#fff7df00');
      g.fillStyle = wash;
      g.fillRect(0,0,w,h);
    }
    const radius = Math.min(w*.23,height*.26);
    g.save();
    g.translate(x, y);
    g.scale(1, .09);
    const shadow = g.createRadialGradient(0,0,0,0,0,radius);
    shadow.addColorStop(0,'#130c19e0'); shadow.addColorStop(1,'#130c1900');
    g.fillStyle = shadow;
    g.fillRect(-radius,-radius,2*radius,2*radius);
    g.restore();
    return {canvas,round,x,y,open,w,h,dpr};
  }
  function draw(time, round, x, y) {
    if (!enabled || !image.naturalWidth) return false;
    const {g,w,h,open,dpr} = stage;
    if (!cache || cache.w!==w || cache.h!==h || cache.dpr!==dpr || cache.x!==x ||
        cache.y!==y || cache.round!==round || cache.open!==open) cache = paint(round,x,y);
    g.drawImage(cache.canvas,0,0,w,h);
    // The first three duels have nearby petals. Distant weather comes from world.js.
    if (round < 3 && !calm.matches) for (let i=0;i<11;i++) {
      const a = time*(.6+i%4*.17)+i*8.3;
      g.save();
      g.translate(w*((i*.63+time*.041)%1),y*((i*.17+time*.06)%1)+10*Math.sin(a));
      g.rotate(a);
      g.fillStyle = i%2 ? '#ab1e26ab' : '#f0837fa8';
      g.beginPath();
      g.ellipse(0,0,1+Math.abs(Math.cos(a))*3,1.6,0,0,Math.PI*2);
      g.fill();
      g.restore();
    }
    return true;
  }
  return {quality,draw};
}
