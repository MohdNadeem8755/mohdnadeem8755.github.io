import {growTree} from './trees.js';
// Static, flat-shaded landscape. All geometry is uploaded in a single vertex buffer.
export function buildCampus() {
  const vertices = [];
  const glass = [], leaves = [];
  let seed = 5381;
  function random() {seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296;}
  function face(a,b,c,color,shade=1) {
    const rgb = [16,8,0].map(shift => ((color >> shift) & 255) / 255 * shade);
    for (const p of [a,b,c]) vertices.push(...p,...rgb);
  }
  function quad(a,b,c,d,color,shade=1) {face(a,b,c,color,shade);face(a,c,d,color,shade);}
  function box(x,y,z,w,h,d,color) {
    const l=x-w/2,r=x+w/2,n=z-d/2,f=z+d/2,t=y+h;
    quad([l,t,n],[r,t,n],[r,t,f],[l,t,f],color,1.12);
    quad([l,y,n],[r,y,n],[r,t,n],[l,t,n],color,.94);
    quad([l,y,f],[r,y,f],[r,t,f],[l,t,f],color,.74);
    quad([l,y,n],[l,y,f],[l,t,f],[l,t,n],color,.75);
    quad([r,y,n],[r,y,f],[r,t,f],[r,t,n],color,.84);
  }
  function cone(x,y,z,r,h,color,sides=7) {
    for(let i=0;i<sides;i++) {
      const a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides;
      face([x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x,y+h,z],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],color,.72+.26*Math.cos(a+1.2));
    }
  }
  box(0,-1,0,260,.95,260,0x526058);
  // One continuous surface carries both rock and snow. Each shared vertex
  // has the same position and colour on both sides of a triangle edge.
  function mountainPoint(angle, t) {
    const wave = Math.sin;
    const ridge = .62 + .07 * wave(5 * angle + .7) + .035 * wave(11 * angle);
    const crest = 24 + 6 * wave(3 * angle - 1) + 5 * wave(7 * angle)
      + 3.6 * wave(13 * angle + 2) + 2 * wave(19 * angle - .8);
    const radius = 43 + 66 * t + 3 * wave(4 * angle) + 2 * wave(9 * angle);
    const profile = Math.max(0, 1 - Math.abs(t - ridge) / (t < ridge ? ridge : 1 - ridge));
    const gullies = Math.abs(wave(16 * angle + 2.1 * t + wave(5 * angle)))
      + .38 * Math.abs(wave(29 * angle - 4 * t));
    const height = -1 + crest * Math.pow(profile, 1.32)
      - 5 * gullies * Math.sin(Math.PI * profile);
    return [radius * Math.cos(angle), height, radius * Math.sin(angle)];
  }
  const slices = 240, bands = 22;
  const rings = [];
  const clamp = x => Math.max(0, Math.min(1, x));
  for (let band = 0; band <= bands; band++) {
    const ring = [];
    const t = band / bands;
    for (let i = 0; i < slices; i++) {
      const angle = i * Math.PI * 2 / slices;
      const point = mountainPoint(angle,t);
      const a = mountainPoint(angle + .002,t);
      const b = mountainPoint(angle,Math.min(1,t + .002));
      if (t === 1) {
        const prev = mountainPoint(angle,t - .002);
        for (let k = 0; k < 3; k++) b[k] = 2 * point[k] - prev[k];
      }
      const [ax,ay,az] = a.map((v,k) => v - point[k]);
      const [bx,by,bz] = b.map((v,k) => v - point[k]);
      const nx = ay*bz-az*by, ny = az*bx-ax*bz, nz = ax*by-ay*bx;
      const length = Math.hypot(nx,ny,nz);
      const light = .68 + .32 * Math.max(0,(.48*nx+.8*ny-.35*nz)/length);
      const snow = clamp((point[1] - 18 + 5*(ny/length-.7) + 1.6*Math.sin(11*angle))/5);
      const rock = clamp((point[1]-3)/10);
      const base = [.27+.18*rock,.35+.10*rock,.32+.16*rock];
      const colour = base.map((v,k) => light * (v + ([.90,.94,.96][k]-v)*snow));
      ring.push([...point,...colour]);
    }
    rings.push(ring);
  }
  for (let j = 0; j < bands; j++) {
    for (let i = 0; i < slices; i++) {
      const next = (i+1)%slices;
      const a = rings[j][i], b = rings[j][next], c = rings[j+1][next], d = rings[j+1][i];
      vertices.push(...a,...b,...c,...a,...c,...d);
    }
  }
  seed = 282124697; // Keep the established forest and courtyard layout.
  for(let i=0;i<245;i++) {
    const x=(random()-.5)*120,z=(random()-.5)*120;
    if(Math.abs(x)<23 && z>-17 && z<29)continue;
    const h=2+random()*6;
    growTree(x,z,h,false,random,face,leaves);
  }
  box(0,0,5,5,.06,40,0xb49e8a);
  box(0,.015,7,28,.065,3.6,0xb49e8a);
  // Reflecting pool and inset courtyard stonework.
  box(0,.06,19,10,.14,7,0xc7b8a8);
  box(0,.205,19,9.3,.04,6.3,0x659a9e);
  for(let i=0;i<38;i++)box((random()-.5)*8.4,.25,16.1+random()*5.8,.2+random(),.006,.035,0xb1ccc0);
  for (const side of [-1,1]) {
    const x=side*11,z=14,accent=side<0?0x9ce6e4:0xffcb87;
    // Open ground-floor vehicle bay beneath a glazed office level.
    box(x,-.06,z,10,.14,10,0x858d92);
    box(x,.08,z+4.8,10,7.45,.32,0x405263);
    for(const edge of [-1,1]){
      box(x+edge*4.85,.08,z,.30,7.45,9.8,0x435460);
      box(x+edge*3.9,.08,z-4.8,2.15,3.4,.28,0x596e79);
      box(x+edge*2.86,.08,z-4.98,.12,3.42,.19,accent);
      box(x+edge*3.9,.15,z,.35,.10,7.6,0xc8c3a7);
    }
    box(x,3.52,z,10.6,.34,10.1,0x99a7ac);
    box(x,7.38,z,10.8,.32,10.4,0x788c97);
    box(x,7.7,z,10.65,.09,10.2,accent);
    box(x,3.32,z-5.12,6.25,.17,1.1,0x657d85);
    for(let j=-4;j<=4;j+=2){
      box(x+j,3.88,z-4.83,.09,3.50,.13,0xacb6b5);
      box(x+j,4.05,z+.7,1.1,.16,.7,0x8d8380);
      box(x+j,4.22,z+.7,.64,.43,.09,0x455565);
    }
    for(const floor of [1,5])box(x,floor+1.1,z+4.59,7.8,.13,.15,accent);
    const front=z-4.79,tint=side<0?[.54,.86,.91]:[.65,.72,.91];
    for(const [dx,y] of [[-4.7,3.87],[4.7,3.87],[4.7,7.38],[-4.7,3.87],[4.7,7.38],[-4.7,7.38]])
      glass.push(x+dx,y,front,...tint);
    for(let stripe=0;stripe<3;stripe++)box(x,.089,z+2+stripe*.53,3.7,.009,.12,0xe6c677);
    // A helix over GeneVISTA and a stepped beacon over ResistMap.
    if(side<0) {
      for(let j=0;j<28;j++){
        const a=j*.34,dx=Math.cos(a)*.92,dz=Math.sin(a)*.92;
        for(const s of [-1,1])box(x+s*dx,7.85+j*.1,z+s*dz,.27,.20,.27,s>0?accent:0xddbaff);
      }
    } else {
      for(let j=0;j<4;j++)box(x,7.85+j*.6,z,2.8-j*.52,.45,2.8-j*.52,accent);
    }
    for(let j=0;j<6;j++){
      const pz=-11+j*5.3;
      box(side*3.1,0,pz,.18,1.3,.18,0x544e4d);
      box(side*3.1,1.3,pz,.32,.22,.32,0xffe3a1);
    }
    for(let j=0;j<4;j++){
      const tx=side*(17+j%2*2.8),tz=-5+j*8;
      growTree(tx,tz,6.8+random()*1.2,true,random,face,leaves);
    }
  }
  return {solid:new Float32Array(vertices),glass:new Float32Array(glass),leaves:new Float32Array(leaves)};
}
