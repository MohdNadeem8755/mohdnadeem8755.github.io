// Geometry is in vehicle space, with +Z pointing toward the bonnet.
export function roadsterMesh() {
  const vertices=[];
  function triangle(a,b,c,hex,shade=1){
    const rgb=[16,8,0].map(shift=>((hex>>shift)&255)*shade/255);
    for(const point of [a,b,c])vertices.push(...point,...rgb);
  }
  function panel(a,b,c,d,color,shade){triangle(a,b,c,color,shade);triangle(a,c,d,color,shade);}
  function shell(sections,paint,top=paint){
    const rings=sections.map(([z,w,lo,hi])=>[[-w,lo,z],[w,lo,z],[w*.92,hi,z],[-w*.92,hi,z]]);
    for(let i=1;i<rings.length;i++)for(let side=0;side<4;side++){
      const a=rings[i-1],b=rings[i],j=(side+1)%4;
      panel(a[side],a[j],b[j],b[side],side===2?top:paint,[.55,.83,1,.72][side]);
    }
    for(const ring of [rings[0],rings.at(-1)])panel(...ring,paint,.86);
  }
  shell([[-1.89,.82,.36,.66],[-1.37,.96,.27,.82],[.56,.94,.27,.79],[1.61,.87,.31,.63],[1.88,.71,.37,.54]],0xf46938);
  shell([[-1.18,.74,.76,.79],[-.61,.68,.77,1.28],[.13,.65,.77,1.30],[.77,.76,.76,.79]],0x274556,0x547f90);
  shell([[-.62,.63,1.28,1.32],[.14,.61,1.30,1.34]],0xe56a39);
  shell([[-1.88,.72,.35,.44],[-1.94,.73,.37,.44]],0x232c35);
  for(const s of [-1,1]){
    panel([s*.28,.56,-1.897],[s*.78,.56,-1.897],[s*.75,.65,-1.897],[s*.28,.65,-1.897],0xff4240,1);
    panel([s*.31,.46,1.885],[s*.69,.46,1.885],[s*.65,.53,1.885],[s*.31,.53,1.885],0xf1ffff,1);
    for(const z of [-1.17,1.13]){
      const axle=s*.89, outer=s*1.01;
      function rim(x,i,r){const t=i*Math.PI/8;return [x,.41+Math.cos(t)*r,z+Math.sin(t)*r];}
      for(let i=0;i<16;i++){
        panel(rim(axle,i,.335),rim(outer,i,.335),rim(outer,i+1,.335),rim(axle,i+1,.335),0x283139,.85);
        panel(rim(outer,i,.335),rim(outer,i+1,.335),rim(outer,i+1,.194),rim(outer,i,.194),0x242b31,1);
        triangle([outer,.41,z],rim(outer,i,.194),rim(outer,i+1,.194),i%2?0x657580:0xc4cece);
      }
    }
  }
  return new Float32Array(vertices);
}

export function drive(car,keys,dt,allowed){
  const down=(a,b)=>keys.has(a)||keys.has(b);
  const gas=Number(down('KeyW','ArrowUp'))-Number(down('KeyS','ArrowDown'));
  const steer=Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'));
  const slowing=keys.has('Space')||!gas;
  if(slowing){
    const drag=keys.has('Space')?19:3.6;
    car.speed=Math.sign(car.speed)*Math.max(0,Math.abs(car.speed)-drag*dt);
  }else{
    const acceleration=gas*car.speed<0?14:7;
    car.speed=Math.max(-4,Math.min(12,car.speed+gas*acceleration*dt));
  }
  const yaw=car.yaw+steer*Math.tanh(car.speed/3)*1.55*dt;
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  const x=car.x+sin*car.speed*dt,z=car.z+cos*car.speed*dt;
  // Sample both axles and the centre so the body stops before entering an obstacle.
  for(const side of [-.97,.97])for(const end of [-1.9,0,1.9]){
    if(!allowed(x+side*cos+end*sin,z-side*sin+end*cos)){car.speed=0;return;}
  }
  Object.assign(car,{x,z,yaw});
}
