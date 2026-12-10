// Static, flat-shaded landscape. All geometry is uploaded in a single vertex buffer.
export function buildCampus() {
  const vertices = [];
  const glass = [];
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
  for(let i=0;i<560;i++) {
    const x=(random()-.5)*120,z=(random()-.5)*120;
    if(Math.abs(x)<23 && z>-17 && z<29)continue;
    const h=2+random()*6;
    box(x,0,z,.3,h*.4,.3,0x594d47);
    for(let j=0;j<3;j++)cone(x,h*(.18+j*.20),z,h*(.31-j*.055),h*(.55-j*.035),j===2?0x446959:0x345347,5);
  }
  box(0,0,5,5,.06,40,0xb49e8a);
  box(0,.015,7,28,.065,3.6,0xb49e8a);
  // Reflecting pool and inset courtyard stonework.
  box(0,.06,19,10,.14,7,0xc7b8a8);
  box(0,.205,19,9.3,.04,6.3,0x659a9e);
  for(let i=0;i<38;i++)box((random()-.5)*8.4,.25,16.1+random()*5.8,.2+random(),.006,.035,0xb1ccc0);
  for (const side of [-1,1]) {
    const x=side*11,z=14,accent=side<0?0x9ce6e4:0xffcb87;
    box(x,0,z,9,.4,8,0x897f77);
    // The glazed facade has real interior depth, lit plinths and a dark rear wall.
    box(x,.4,z+3.2,8,3.8,.22,0x354656);
    for(const edge of [-1,1])box(x+edge*3.94,.4,z,.16,3.8,6.5,0x536777);
    box(x,.4,z,7.8,.12,6.4,0x98b4bf);
    for(const offset of [-2,0,2]) {
      box(x+offset,.52,z,.95,.5,1,0x506370);
      cone(x+offset,1.02,z,.45,1.45,accent,6);
      box(x+offset,2.9,z+2.98,1.43,.08,.16,accent);
    }
    const front=z-3.36;
    const tint=side<0?[.50,.86,.94]:[.69,.70,.98];
    for(const [dx,y] of [[-3.9,.55],[3.9,.55],[3.9,3.97],[-3.9,.55],[3.9,3.97],[-3.9,3.97]])
      glass.push(x+dx,y,front,...tint);
    for(let j=-3;j<=3;j++) box(x+j,.7,z-3.47,.13,3.3,.24,0x424d50);
    box(x,4,z,9.2,.4,7.8,0xc5bcac);
    box(x,4.41,z,8.9,.1,7.6,accent);
    box(x,.4,z-4,4,.18,2,0xb0aba0);
    for(let j=0;j<7;j++)box(x-3+j,4.5,z+.4,.25,.65,3.3,0x687477);
    // A helix over GeneVISTA and a stepped beacon over ResistMap.
    if(side<0) {
      for(let j=0;j<28;j++){
        const a=j*.34,dx=Math.cos(a)*.92,dz=Math.sin(a)*.92;
        for(const s of [-1,1])box(x+s*dx,4.7+j*.1,z+s*dz,.27,.20,.27,s>0?accent:0xddbaff);
      }
    } else {
      for(let j=0;j<4;j++)box(x,4.6+j*.6,z,2.8-j*.52,.45,2.8-j*.52,accent);
    }
    for(let j=0;j<6;j++){
      const pz=-11+j*5.3;
      box(side*3.1,0,pz,.18,1.3,.18,0x544e4d);
      box(side*3.1,1.3,pz,.32,.22,.32,0xffe3a1);
    }
    for(let j=0;j<4;j++){
      const tx=side*(17+j%2*2.8),tz=-5+j*8;
      box(tx,0,tz,.56,3,.56,0x685444);
      cone(tx,1.4,tz,2.7,6,0x486957);
      cone(tx,3.6,tz,1.9,5,0x4c7961);
    }
  }
  return {solid:new Float32Array(vertices),glass:new Float32Array(glass)};
}
