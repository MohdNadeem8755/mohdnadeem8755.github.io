// Perspective-projected observatory. Camera motion is shared by the floor and suspended particles.
export function mountWorld(hero) {
  const canvas = document.createElement('canvas');
  canvas.className = 'world';
  canvas.setAttribute('aria-hidden', 'true');
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let width, height, frame, visible = true, yaw = 0, pitch = 0, targetX = 0, targetY = 0;
  let seed = 374;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const stars = Array.from({length:115}, () => [(random()-.5)*34, (random()-.5)*14, 4+random()*24]);
  function paint(time) {
    frame = 0;
    if (!visible || document.hidden) return;
    const still = reduced.matches;
    const t = still ? 0 : time * .00012;
    yaw += ((still ? 0 : targetX) - yaw)*.065;
    pitch += ((still ? 0 : targetY) - pitch)*.065;
    const travel = still ? 0 : Math.min(1, scrollY / Math.max(1,height));
    const lens = Math.max(width*.48,height*.8);
    function project(x,y,z) {
      const depth = z - travel*1.4;
      return [width*.53+(x-yaw*.7-Math.sin(t)*.23)*lens/depth,
        height*.48+(y-pitch*.34)*lens/depth, depth];
    }
    function line(a,b,opacity) {
      ctx.strokeStyle = 'rgba(171,147,236,'+opacity+')';
      ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke();
    }
    ctx.clearRect(0,0,width,height);
    for (let x=-24;x<=24;x+=2) line(project(x,3.3,2),project(x,3.3,38),.19);
    for (let z=3;z<=38;z+=2) line(project(-24,3.3,z),project(24,3.3,z),.14);
    for (const [x,y,z] of stars) {
      const [px,py,d] = project(x,y,z);
      ctx.fillStyle = 'rgba(211,195,255,'+(.21+.36*(1+Math.sin(t*3+z))*.5)+')';
      ctx.beginPath(); ctx.arc(px,py,Math.max(.6,8/d),0,Math.PI*2); ctx.fill();
    }
    if (!still) schedule();
  }
  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width*ratio); canvas.height = Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0); schedule();
  }
  hero.addEventListener('pointermove', event => {
    const rect = hero.getBoundingClientRect();
    targetX = (event.clientX-rect.left)/rect.width*2-1;
    targetY = (event.clientY-rect.top)/rect.height*2-1;
  }, {passive:true});
  hero.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; schedule();}).observe(hero);
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',schedule);
  resize();
}
