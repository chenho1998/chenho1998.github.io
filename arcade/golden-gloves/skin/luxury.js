// Only fetch the set after the player selects Luxury. Keep the live actor, hit
// timing and foreground effects in the same coordinates for both settings.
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
    // Hold the far background steady under camera shake, including along the edges.
    g.setTransform(g.canvas.width / w,0,0,g.canvas.height / h,0,0);
    const ratio = image.naturalWidth / image.naturalHeight;
    const height=Math.max(w/ratio,h), width=height*ratio;
    // The bottom third of the painting is grass. Align the pitch with the boots
    // in every orientation, then continue the turf beneath the touch controls.
    const dy=Math.min(0,y-height*.72), dx=(w-width)*.5;
    g.fillStyle='#0b291d';g.fillRect(0,0,w,h);
    g.drawImage(image,dx,dy,width,height);
    // Let the keeper stand out from the lit crowd.
    const vignette=g.createRadialGradient(x,y-h*.28,h*.03,x,y-h*.28,h*.45);
    vignette.addColorStop(0,'#15163777');vignette.addColorStop(1,'#15163700');
    g.fillStyle=vignette;g.fillRect(0,0,w,h);
    const grass=g.createLinearGradient(0,y,0,Math.min(h,dy+height)-1);
    grass.addColorStop(0,'#1b502000'); grass.addColorStop(.45,'#174422'); grass.addColorStop(1,'#0b291d');
    g.fillStyle=grass;g.fillRect(0,y,w,h-y);
    if (!open) {
      g.fillStyle='#fff6d593';
      g.fillRect(0,y-1.5,w,3);
    }
    g.fillStyle=['#0000','#ff8d0019','#5d338524','#27177534','#1008424a'][round];
    g.fillRect(0,0,w,h);
    const glow = (px,py,r,colour) => {
      const halo = g.createRadialGradient(px,py,0,px,py,r);
      halo.addColorStop(0,colour); halo.addColorStop(1,'transparent');
      g.fillStyle = halo; g.fillRect(px-r,py-r,2*r,2*r);
    };
    g.globalCompositeOperation='screen';
    for (const u of [.075,.935]) glow(dx+width*u,dy+.1*height,.28*height,'#ffda886b');
    for (let i=0;i<34;i++) {
      const px=(i*.615*w+t*22)%w, py=(i*.317*h+t*(22+i%4*3))%(h*.67);
      g.fillStyle=i%2?'#ffe895cc':'#ef7e3199';
      g.save();g.translate(px,py); g.rotate(t+i);g.fillRect(0,0,2.2,5*Math.sin(t*2+i));g.restore();
    }
    g.restore();
    return true;
  }
  return { quality, draw };
}
