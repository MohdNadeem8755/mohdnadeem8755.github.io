export function gateMesh(){
  const data=[];
  function panel(l,r,b,t,z,c){
    for(const [x,y] of [[l,b],[r,b],[r,t],[l,b],[r,t],[l,t]])data.push(x,y,z,...c);
  }
  panel(-1.4,1.4,.08,3.43,0,[.21,.29,.33]);
  for(let i=0;i<6;i++)panel(-1.36,1.36,.2+i*.48,.24+i*.48,-.012,[.42,.50,.52]);
  panel(-1.30,1.30,2.0,2.46,-.025,[.55,.77,.81]);
  return new Float32Array(data);
}
export function stepGate(open,dx,z,dt){
  const target=Math.abs(dx)<6.8&&z>0&&z<21?1:0;
  return open+Math.sign(target-open)*Math.min(Math.abs(target-open),dt*1.7);
}
export function hitsHeadquarters(dx,z,open){
  const offset=Math.abs(dx);
  if(offset>5.15||z<8.85||z>19.15)return false;
  if(offset>4.6||z>18.55)return true;
  return z<9.45 && offset>=Math.max(0,2.8*open-.09);
}
