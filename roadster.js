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
  // Open cockpit keeps the seats, driver and wheel visible from the chase camera.
  function oval(x,y,z,rx,ry,rz,color){
    function vertex(row,col){
      const lat=(row/8-.5)*Math.PI,lon=col*Math.PI/8;
      return [x+rx*Math.cos(lat)*Math.cos(lon),y+ry*Math.sin(lat),z+rz*Math.cos(lat)*Math.sin(lon)];
    }
    for(let row=0;row<8;row++)for(let col=0;col<16;col++)
      panel(vertex(row,col),vertex(row,col+1),vertex(row+1,col+1),vertex(row+1,col),color,.84+.14*Math.sin((row+.5)*Math.PI/16)+.04*Math.cos(col*.39));
  }
  shell([[-.92,.74,.78,.86],[.59,.72,.78,.84]],0x20282b);
  for(const side of [-1,1]){
    oval(side*.36,.98,-.5,.27,.32,.12,0x44434a);
    oval(side*.36,1.24,-.51,.16,.13,.105,0x383940);
    oval(side*.94,1,.38,.13,.07,.13,0xde6639);
    oval(side*.79,.87,-.1,.10,.13,.77,0xef7447);
  }
  oval(.36,1.05,-.28,.23,.32,.145,0x345d68);
  oval(.36,1.49,-.26,.145,.19,.14,0xb57b59);
  oval(.36,1.61,-.29,.148,.105,.14,0x362e2c);
  oval(.36,1.48,-.125,.04,.046,.033,0xb57b59);
  for(const side of [-1,1]){
    oval(.36+side*.19,1.12,-.15,.071,.10,.19,0x345d68);
    oval(.36+side*.18,1.12,.06,.054,.06,.15,0xb57b59);
    oval(.36+side*.17,1.17,.19,.057,.066,.06,0xb57b59);
  }
  function wheelPoint(i,radius){const a=i*Math.PI/12;return [.36+Math.cos(a)*radius,1.14+Math.sin(a)*radius,.21+Math.sin(a)*radius*.3];}
  for(let i=0;i<24;i++)panel(wheelPoint(i,.22),wheelPoint(i+1,.22),wheelPoint(i+1,.187),wheelPoint(i,.187),0x25292d,1);
  panel([.16,1.13,.21],[.56,1.13,.21],[.47,1.17,.22],[.26,1.17,.22],0x60676b,1);
  // Low wind deflector, dashboard and rear tonneau.
  shell([[.46,.66,.79,.95],[.69,.68,.77,.90]],0x37444d);
  panel([-.71,.83,.69],[.71,.83,.69],[.66,1.10,.54],[-.66,1.10,.54],0x83aab5,.92);
  shell([[-1.38,.81,.78,.84],[-.8,.75,.78,.90]],0xe66a3c);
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
  for(const side of [-.97,0,.97])for(const end of [-1.9,0,1.9]){
    if(!allowed(x+side*cos+end*sin,z-side*sin+end*cos)){car.speed=0;return;}
  }
  Object.assign(car,{x,z,yaw});
}
