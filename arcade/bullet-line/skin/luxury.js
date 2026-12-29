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
    // Ensure both image edges clear the viewport while aligning the vanishing point.
    const height=Math.max(h, 2*Math.max(x,w-x)/ratio, (h-y)/.575);
    const width=height*ratio, dy=Math.max(h-height,Math.min(0,y-height*.425));
    g.drawImage(image,x-width/2,dy,width,height);
    g.fillStyle=['#03195111','#00267c2a','#4917662c','#a01f172f','#1c042752'][round];
    g.fillRect(0,0,w,h);
    const shade=g.createLinearGradient(0,y,0,h);
    shade.addColorStop(0,'#08102b00');shade.addColorStop(1,'#03082a66');
    g.fillStyle=shade;g.fillRect(0,y,w,h-y);
    g.globalCompositeOperation='lighter';
    for (let i=0;i<66;i++) {
      const q=(i*.618+t*(open ? .115 : .43))%1, a=i*2.4;
      const dx=Math.cos(a)*w, dy=Math.sin(a)*h;
      g.lineWidth=1+q; g.strokeStyle='rgba(82,195,255,'+(.33*q)+')';
      g.beginPath(); g.moveTo(x+dx*q*q, y+dy*q*q);
      g.lineTo(x+dx*q*q*1.06,y+dy*q*q*1.06);g.stroke();
    }
    const glow = (px,py,r,colour) => {
      const halo = g.createRadialGradient(px,py,0,px,py,r);
      halo.addColorStop(0,colour); halo.addColorStop(1,'transparent');
      g.fillStyle = halo; g.fillRect(px-r,py-r,2*r,2*r);
    };
    glow(x,y,h*.29,'#fca63e66');
    g.restore();
    return true;
  }
  return { quality, draw };
}
