// Only fetch the set after the player selects Luxury. Keep the live actor, hit
// timing and foreground effects in the same coordinates for both settings.
const bulbs=[[.215,.11],[.331,.157],[.398,.143],[.508,.165],[.563,.146],[.675,.144],[.786,.156],[.895,.104]];
export function scenery(stage, calm, on) {
  const image = new Image();
  let enabled;
  function quality(value) {
    enabled = value;
    stage.most = value ? 2 : 1;
    if (value && !image.src) image.src = new URL('./luxury.webp', import.meta.url).href;
  }
  quality(on);
  function draw(time, round, x, y) {
    if (!enabled || !image.naturalWidth) return false;
    const {g, w, h, open} = stage, t = calm.matches ? 0 : time;
    g.save();
    const ratio = image.naturalWidth / image.naturalHeight;
    const height=Math.max(y/.79, w/ratio), width=height*ratio;
    const dx=(w-width)*.596, dy=y-height*.79;
    // The counter stays at hand level even if the phone has a very tall keypad.
    g.drawImage(image,dx,dy,width,height);
    const edge=dy+height;
    if (edge < h) {
      // Keep the real reflections on the wood. Blend only the bottom lip
      // into the area behind the touch controls on tall screens.
      const lip=edge-height*.065, timber=g.createLinearGradient(0,lip,0,edge);
      timber.addColorStop(0,'#4f201200'); timber.addColorStop(1,'#361523');
      g.fillStyle=timber; g.fillRect(0,lip,w,h-lip);
    }
    g.fillStyle=['#ffe49022','#fec06d0b','#0000','#5d13452a','#09113b59'][round];
    g.fillRect(0,0,w,h);
    const glow = (px,py,r,colour) => {
      const halo = g.createRadialGradient(px,py,0,px,py,r);
      halo.addColorStop(0,colour); halo.addColorStop(1,'transparent');
      g.fillStyle = halo; g.fillRect(px-r,py-r,2*r,2*r);
    };
    g.globalCompositeOperation='screen';
    bulbs.forEach(([u,v],i) => {
      const bx=dx+width*u, by=dy+height*v, radius=.075*height;
      if (bx<-radius || bx>w+radius || by<-radius) return;
      glow(bx,by,radius,'rgba(255,139,35,'+(.4+.12*Math.sin(t*1.8+i))+')');
    });
    glow(x-0.08*w,y*.65,.39*y,'#ffba4e30');
    if(open === 'menu' && w>h) {
      g.globalCompositeOperation='source-over';
      const shade=g.createLinearGradient(w*.42,0,w,0);
      shade.addColorStop(0,'#220a3000'); shade.addColorStop(1,'#150525a8');
      g.fillStyle=shade; g.fillRect(w*.42,0,w*.58,h);
    }
    g.restore();
    return true;
  }
  return { quality, draw, get ready() { return enabled && image.naturalWidth > 0; } };
}
