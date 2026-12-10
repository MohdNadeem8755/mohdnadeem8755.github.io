// Wood is stationary. Foliage is batched separately for the wind shader.
export function growTree(x,z,height,detailed,random,face,leaves){
  const tau=Math.PI*2;
  function limb(a,b,radius){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const len=Math.hypot(dx,dy,dz),horizontal=Math.hypot(dx,dz)||1;
    const ux=dz/horizontal,uz=-dx/horizontal;
    const v=[dy*uz/len,(dz*ux-dx*uz)/len,-dy*ux/len];
    function ring(p,r,i){
      const c=Math.cos(i*tau/5)*r,s=Math.sin(i*tau/5)*r;
      return [p[0]+ux*c+v[0]*s,p[1]+v[1]*s,p[2]+uz*c+v[2]*s];
    }
    for(let i=0;i<5;i++){
      const p=ring(a,radius,i),q=ring(a,radius,i+1);
      const u=ring(b,radius*.48,i),v=ring(b,radius*.48,i+1);
      face(p,q,u,0x665440,.83+.12*Math.cos(i));face(q,v,u,0x665440,.83+.12*Math.cos(i));
    }
  }
  function spray(p,r,count){
    for(let i=0;i<count;i++){
      const angle=random()*tau,rad=Math.sqrt(random())*r;
      const cx=p[0]+Math.cos(angle)*rad,cy=p[1]+(random()-.5)*r,cz=p[2]+Math.sin(angle)*rad;
      const size=(detailed?.27:.53)*(.7+.6*random())*height/6;
      const turn=random()*tau,dx=Math.cos(turn)*size,dz=Math.sin(turn)*size;
      const green=.23+.22*random(),tone=[green*.59,green+.085,green*.39];
      const tip=[cx+dx,cy+size*.42,cz+dz],base=[cx-dx,cy-size*.5,cz-dz];
      for(const v of [base,[cx-dz*.47,cy,cz+dx*.47],tip,base,tip,[cx+dz*.47,cy+.10*size,cz-dx*.47]])leaves.push(...v,...tone);
    }
  }
  const top=[x+.06*height,height*.96,z+.03*height];
  limb([x,0,z],top,height*.044);
  const branches=detailed?13:8;
  for(let i=0;i<branches;i++){
    const t=i/branches,a=i*2.4+random()*.55,spread=height*(.34-.17*t);
    const root=[x+.05*height*t,height*(.31+.57*t),z];
    const end=[root[0]+Math.cos(a)*spread,root[1]+height*.17,root[2]+Math.sin(a)*spread];
    limb(root,end,height*(.022-.012*t));
    for(const side of [-1,1]){
      const fork=a+side*.68;
      const tip=[end[0]+Math.cos(fork)*spread*.42,end[1]+height*.09,end[2]+Math.sin(fork)*spread*.42];
      if(detailed)limb(end,tip,height*.009);
      spray(tip,height*.145,detailed?34:7);
    }
  }
}
