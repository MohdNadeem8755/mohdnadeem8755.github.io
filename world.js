import {buildCampus} from './campus-mesh.js';

const stations = [
  {x:-11, name:'GeneVISTA', field:'Genomic interpretation lab', story:'Yahan ek variant ki ClinVar history, ClinGen evidence aur model ke class estimates explore kar sakte ho. Teenon views researcher ko classification ke peeche ki reasoning samajhne mein help karte hain.', repo:'GeneVISTA-AI-Powered-Genomic-Variant-Interpretation-Disease-Prediction-Platform'},
  {x:11, name:'ResistMap AI', field:'AMR surveillance lab', story:'Cohorts compare karo aur dekho ki antimicrobial resistance models ko kaise evaluate kiya gaya. Hindi–English dashboard mein development results aur pending independent validation ka status saath milta hai.', repo:'Resistmap_AI'}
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
    uniform vec3 eye; uniform vec2 angles; uniform float aspect;
    varying vec3 tone; varying float distanceToEye;
    void main(){
      vec3 p=position-eye;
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
  const geometry=new Float32Array(mesh.solid.length+mesh.glass.length);
  geometry.set(mesh.solid);geometry.set(mesh.glass,mesh.solid.length);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW);
  ['position','color'].forEach((name,i)=>{
    const loc=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,i*12);
  });
  const uniform=name=>gl.getUniformLocation(program,name);
  const eye=uniform('eye'),angles=uniform('angles'),aspect=uniform('aspect'),opacity=uniform('opacity');
  gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  return (camera,w,h)=>{
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(eye,camera.x,camera.y,camera.z);gl.uniform2f(angles,camera.yaw,camera.pitch);
    gl.uniform1f(aspect,w/h);
    gl.uniform1f(opacity,1);gl.drawArrays(gl.TRIANGLES,0,mesh.solid.length/6);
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
  let playing=false,near=null,drag=null,raf=0,visible=true,last=0;
  function allowed(x,z) {
    if(Math.abs(x)>20 || z< -15 || z>26)return false;
    if(Math.abs(x)<5.3 && z>15.2 && z<22.8)return false;
    return !stations.some(s=>Math.abs(x-s.x)<4.65 && z>9.8 && z<18.2);
  }
  function move(dt) {
    const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
    const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    cam.yaw+=(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*1.65;
    const stride=dt*6/Math.max(1,Math.hypot(forward,side));
    const nx=cam.x+stride*(Math.sin(cam.yaw)*forward+Math.cos(cam.yaw)*side);
    const nz=cam.z+stride*(Math.cos(cam.yaw)*forward-Math.sin(cam.yaw)*side);
    if(allowed(nx,cam.z))cam.x=nx;
    if(allowed(cam.x,nz))cam.z=nz;
    near=stations.find(s=>Math.hypot(cam.x-s.x,cam.z-9)<5)||null;
    inspect.hidden=!near;
    if(near)inspect.textContent='Explore '+near.name+' ↗';
  }
  function schedule(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame);}
  function frame(time) {
    raf=0;
    if(!visible||document.hidden)return;
    const dt=Math.min(.05,(time-last)/1000);last=time;
    if(playing&&!dialog.open)move(dt);
    if(!playing&&!reduce.matches)cam.yaw=Math.sin(time*.00015)*.085;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    render(cam,w,h);
    stations.forEach((s,i)=>{
      const dx=s.x-cam.x,dz=14-cam.z,dy=8-cam.y;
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
    playing=false;keys.clear();drag=null;near=null;ui.hidden=true;
    hero.classList.remove('playing');Object.assign(cam,{x:0,y:3.9,z:-15,yaw:0,pitch:-.04});
    if(dialog.open)dialog.close();
    enter.focus({preventScroll:true});schedule();
  }
  function visit(){
    if(!near||dialog.open)return;
    keys.clear();find('.lab-kind').textContent=near.field;dialog.querySelector('h2').textContent=near.name;
    find('.lab-story').textContent=near.story;dialog.querySelector('a').href='https://github.com/MohdNadeem8755/'+near.repo;
    dialog.showModal();
  }
  enter.hidden=false;
  enter.onclick=()=>{
    playing=true;hero.classList.add('playing');ui.hidden=false;inspect.hidden=true;
    Object.assign(cam,{x:0,y:1.85,z:-9,yaw:0,pitch:0});canvas.focus({preventScroll:true});schedule();
  };
  inspect.onclick=visit;leave.onclick=exitWorld;
  const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  hero.addEventListener('keydown',event=>{
    if(!playing||dialog.open||event.ctrlKey||event.altKey||event.metaKey)return;
    if(movement.includes(event.code)){event.preventDefault();keys.add(event.code);}
    if(event.code==='KeyE'&&!event.repeat)visit();
    if(event.code==='Escape')exitWorld();
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>keys.clear());
  hero.addEventListener('focusout',e=>{if(!hero.contains(e.relatedTarget))keys.clear();});
  canvas.onpointerdown=e=>{if(!playing)return;canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];};
  canvas.onpointermove=e=>{
    if(!drag)return;
    cam.yaw+=(e.clientX-drag[0])*.005;cam.pitch=Math.min(.85,Math.max(-.85,cam.pitch-(e.clientY-drag[1])*.004));
    drag=[e.clientX,e.clientY];
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  pad.onpointerdown=e=>{const button=e.target.closest('[data-key]');if(button){e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(button.dataset.key);}};
  pad.addEventListener('lostpointercapture',e=>keys.delete(e.target.dataset.key));
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(!visible)keys.clear();schedule();}).observe(hero);
  document.addEventListener('visibilitychange',()=>{keys.clear();schedule();});
  reduce.addEventListener('change',schedule);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();exitWorld();enter.hidden=true;visible=false;});
  canvas.addEventListener('webglcontextrestored',()=>{render=createRenderer(canvas);enter.hidden=!render;visible=true;schedule();});
  resize();
}
