import {gateMesh,stepGate,hitsHeadquarters} from './gate.js';
import {roadsterMesh,drive} from './roadster.js';
import {buildCampus} from './campus-mesh.js';

const stations = [
  {x:-11, name:'GeneVISTA', field:'Genomic interpretation lab', story:'Trace how a genetic variant was classified over time. Compare its ClinVar record with curated ClinGen evidence and the model’s estimates for five annotation classes.', repo:'GeneVISTA-AI-Powered-Genomic-Variant-Interpretation-Disease-Prediction-Platform'},
  {x:11, name:'ResistMap AI', field:'AMR surveillance lab', story:'Explore antimicrobial resistance data across bacterial cohorts. The dashboard shows each model’s development results alongside its independent validation status.', repo:'Resistmap_AI'}
];

function createRenderer(canvas) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true});
  if (!gl) return null;
  const program=gl.createProgram();
  function attach(type,source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,`attribute vec3 position,color;
    uniform float windTime; uniform float foliage; uniform vec3 vehicle; uniform vec3 eye; uniform vec2 angles; uniform float aspect;
    varying vec3 tone; varying float distanceToEye;
    void main(){
      float turn=vehicle.z;
      vec3 p=vec3(cos(turn)*position.x+sin(turn)*position.z+vehicle.x,position.y,
        -sin(turn)*position.x+cos(turn)*position.z+vehicle.y)-eye;
      if(foliage>.5){
        float gust=sin(windTime*1.5+position.x*.36+position.z*.21);
        float flutter=sin(windTime*3.3+position.z*2.6+position.y*1.2);
        p.x+=(.060*gust+.024*flutter)*min(2.,position.y*.3);
        p.z+=.038*gust; p.y+=.024*flutter;
      }
      float s=sin(angles.x), c=cos(angles.x);
      float forward=s*p.x+c*p.z;
      float up=p.y*cos(angles.y)-forward*sin(angles.y);
      float depth=p.y*sin(angles.y)+forward*cos(angles.y);
      gl_Position=vec4((c*p.x-s*p.z)*1.55/aspect,up*1.55,depth*1.001-0.14,depth);
      tone=color;distanceToEye=length(p);
    }`);
  attach(gl.FRAGMENT_SHADER,`precision mediump float;
    varying vec3 tone; varying float distanceToEye; uniform float opacity;
    void main(){float fog=smoothstep(16.,110.,distanceToEye)*.78;
      gl_FragColor=vec4(mix(tone,vec3(.62,.72,.80),fog),opacity);}
    `);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const mesh=buildCampus(),buffer=gl.createBuffer();
  const body=roadsterMesh(),doors=gateMesh();
  const doorStart=mesh.solid.length+mesh.glass.length+body.length;
  const leafStart=doorStart+doors.length;
  const geometry=new Float32Array(leafStart+mesh.leaves.length);
  geometry.set(mesh.solid);geometry.set(mesh.glass,mesh.solid.length);
  geometry.set(body,mesh.solid.length+mesh.glass.length);
  geometry.set(doors,doorStart);geometry.set(mesh.leaves,leafStart);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW);
  ['position','color'].forEach((name,i)=>{
    const loc=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,i*12);
  });
  const uniform=name=>gl.getUniformLocation(program,name);
  const vehicle=uniform('vehicle'),wind=uniform('windTime'),foliage=uniform('foliage');
  const eye=uniform('eye'),angles=uniform('angles'),aspect=uniform('aspect'),opacity=uniform('opacity');
  gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  return (camera,w,h,car,gates,seconds)=>{
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(eye,camera.x,camera.y,camera.z);gl.uniform2f(angles,camera.yaw,camera.pitch);
    gl.uniform1f(aspect,w/h);
    gl.uniform1f(opacity,1);gl.drawArrays(gl.TRIANGLES,0,mesh.solid.length/6);
    gl.uniform3f(vehicle,car.x,car.z,car.yaw);
    gl.drawArrays(gl.TRIANGLES,(mesh.solid.length+mesh.glass.length)/6,body.length/6);
    gl.uniform3f(vehicle,0,0,0);
    gl.uniform1f(foliage,1);gl.uniform1f(wind,seconds);
    gl.drawArrays(gl.TRIANGLES,leafStart/6,mesh.leaves.length/6);
    gl.uniform1f(foliage,0);
    stations.forEach((station,index)=>{
      for(const side of [-1,1]){
        gl.uniform3f(vehicle,station.x+side*(1.4+2.8*gates[index]),9.12,0);
        gl.drawArrays(gl.TRIANGLES,doorStart/6,doors.length/6);
      }
    });
    gl.uniform3f(vehicle,0,0,0);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);gl.uniform1f(opacity,.32);
    gl.drawArrays(gl.TRIANGLES,mesh.solid.length/6,mesh.glass.length/6);
    gl.depthMask(true);gl.disable(gl.BLEND);
  };
}

export function mountWorld(hero) {
  const find=selector=>hero.querySelector(selector);
  const canvas=find('canvas'), enter=find('.enter'),leave=find('.leave'),ui=find('.game-ui');
  const inspect=find('.inspect'),dialog=find('dialog'),pad=find('.pad');
  let render;
  try {render=createRenderer(canvas);} catch(error){console.warn(error);}
  if(!render)return;
  const labels=stations.map(station=>{
    const label=document.createElement('span');label.textContent=station.name;
    find('.waypoints').append(label); return label;
  });
  const cam={x:0,y:3.9,z:-15,yaw:0,pitch:-.04};
  const keys=new Set(), reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const walk=find('.walk'),speed=find('.speed'),hint=find('.controls-hint');
  const car={x:1.4,z:-5,yaw:-.3,speed:0};
  const gates=stations.map(()=>0);
  let driving=false;
  let playing=false,near=null,drag=null,raf=0,visible=true,last=0;
  function allowed(x,z) {
    if(Math.abs(x)>20 || z< -15 || z>26)return false;
    if(Math.abs(x)<5.3 && z>15.2 && z<22.8)return false;
    return !stations.some((s,i)=>hitsHeadquarters(x-s.x,z,gates[i]));
  }
  function move(dt) {
    if(driving){
      drive(car,keys,dt,allowed);
      const sin=Math.sin(car.yaw),cos=Math.cos(car.yaw);
      let distance=1.9;
      for(let step=2.2;step<=5.31;step+=.3){
        const x=car.x-sin*step,z=car.z-cos*step;
        if(stations.some((s,i)=>hitsHeadquarters(x-s.x,z,gates[i])))break;
        distance=step;
      }
      Object.assign(cam,{x:car.x-sin*distance,z:car.z-cos*distance,y:2.85,yaw:car.yaw,pitch:-.21});
      speed.value=Math.round(Math.abs(car.speed)*3.6)+' km/h';
      updateStation(car.x,car.z,Math.abs(car.speed)<1);
      return;
    }
    const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    cam.yaw+=(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*1.65;
    const stride=dt*6/Math.max(1,Math.hypot(forward,side));
    const nx=cam.x+stride*(Math.sin(cam.yaw)*forward+Math.cos(cam.yaw)*side);
    const nz=cam.z+stride*(Math.cos(cam.yaw)*forward-Math.sin(cam.yaw)*side);
    if(allowed(nx,cam.z))cam.x=nx;
    if(allowed(cam.x,nz))cam.z=nz;
    updateStation(cam.x,cam.z,true);
  }
  function updateStation(x,z,stopped){
    near=stopped ? stations.find(s=>Math.abs(x-s.x)<4.6 && z>5 && z<18.6) : null;
    inspect.hidden=!near;
    if(near)inspect.textContent='Explore '+near.name+' ↗';
  }
  let scrolling = false, scrollTimer;
  addEventListener('scroll', () => {
    scrolling = true;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { scrolling = false; schedule(); }, 130);
  }, {passive:true});
  function schedule(){if(!raf&&visible&&!scrolling&&!document.hidden)raf=requestAnimationFrame(frame);}
  function frame(time) {
    raf=0;
    if(!visible||scrolling||document.hidden)return;
    const dt=Math.min(.05,(time-last)/1000);last=time;
    const visitor=driving?car:cam;
    stations.forEach((station,i)=>{gates[i]=stepGate(gates[i],visitor.x-station.x,visitor.z,dt);});
    if(playing&&!dialog.open)move(dt);
    if(!playing&&!reduce.matches)cam.yaw=Math.sin(time*.00015)*.085;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    render(cam,w,h,car,gates,reduce.matches?0:time*.001);
    stations.forEach((s,i)=>{
      const dx=s.x-cam.x,dz=14-cam.z,dy=11.5-cam.y;
      const forward=dx*Math.sin(cam.yaw)+dz*Math.cos(cam.yaw);
      const depth=forward*Math.cos(cam.pitch)+dy*Math.sin(cam.pitch);
      const px=w/2+(dx*Math.cos(cam.yaw)-dz*Math.sin(cam.yaw))*h*.775/depth;
      const py=h/2-(dy*Math.cos(cam.pitch)-forward*Math.sin(cam.pitch))*h*.775/depth;
      labels[i].hidden=depth<1||px<24||px>w-24||py<12||py>h;
      labels[i].style.transform='translate('+px+'px,'+py+'px) translate(-50%,-100%)';
    });
    if(playing||!reduce.matches)schedule();
  }
  function resize(){
    const scale=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale));canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale));schedule();
  }
  function exitWorld(){
    const origin=driving?enter:walk;
    driving=false;car.speed=0;hero.classList.remove('driving');playing=false;keys.clear();drag=null;near=null;ui.hidden=true;
    hero.classList.remove('playing');Object.assign(cam,{x:0,y:3.9,z:-15,yaw:0,pitch:-.04});
    if(dialog.open)dialog.close();
    origin.focus({preventScroll:true});schedule();
  }
  function visit(){
    if(!near||dialog.open)return;
    keys.clear();find('.lab-kind').textContent=near.field;dialog.querySelector('h2').textContent=near.name;
    find('.lab-story').textContent=near.story;dialog.querySelector('a').href='https://github.com/MohdNadeem8755/'+near.repo;
    dialog.showModal();
  }
  walk.hidden=enter.hidden=false;
  enter.onclick=()=>start(true);
  walk.onclick=()=>start(false);
  function start(byCar){
    driving=byCar;keys.clear();speed.hidden=!driving;
    hero.classList.toggle('driving',driving);
    hint.textContent=driving?'W / S accelerate or reverse · A / D steer · Space brake':'WASD to walk · Drag or ← → to look · E to inspect';
    const labels=driving?['Accelerate','Steer left','Brake or reverse','Steer right']:['Walk forward','Move left','Walk back','Move right'];
    pad.querySelectorAll('button').forEach((button,index)=>button.setAttribute('aria-label',labels[index]));
    if(driving)Object.assign(car,{x:0,z:-8,yaw:0,speed:0});
    playing=true;hero.classList.add('playing');ui.hidden=false;inspect.hidden=true;
    Object.assign(cam,{x:0,y:1.85,z:-9,yaw:0,pitch:0});canvas.focus({preventScroll:true});schedule();
  };
  inspect.onclick=visit;leave.onclick=exitWorld;
  const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  hero.addEventListener('keydown',event=>{
    if(!playing||dialog.open||event.ctrlKey||event.altKey||event.metaKey)return;
    if(movement.includes(event.code)||(driving&&event.code==='Space'&&event.target===canvas)){event.preventDefault();keys.add(event.code);}
    if(event.code==='KeyE'&&!event.repeat)visit();
    if(event.code==='Escape')exitWorld();
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>keys.clear());
  hero.addEventListener('focusout',e=>{if(!hero.contains(e.relatedTarget))keys.clear();});
  canvas.onpointerdown=e=>{if(!playing||driving)return;canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];};
  canvas.onpointermove=e=>{
    if(!drag)return;
    cam.yaw+=(e.clientX-drag[0])*.005;cam.pitch=Math.min(.85,Math.max(-.85,cam.pitch-(e.clientY-drag[1])*.004));
    drag=[e.clientX,e.clientY];
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  pad.onpointerdown=e=>{const button=e.target.closest('[data-key]');if(button){e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(button.dataset.key);}};
  pad.addEventListener('lostpointercapture',e=>keys.delete(e.target.dataset.key));
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(!visible)keys.clear();schedule();}).observe(hero.closest('.scroll-stage') || hero);
  document.addEventListener('visibilitychange',()=>{keys.clear();schedule();});
  reduce.addEventListener('change',schedule);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();exitWorld();walk.hidden=enter.hidden=true;visible=false;});
  canvas.addEventListener('webglcontextrestored',()=>{render=createRenderer(canvas);walk.hidden=enter.hidden=!render;visible=true;schedule();});
  resize();
}
