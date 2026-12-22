// CPU visibility for street plantings. Only reject a whole tree when the
// complete grown crown fits behind one unbroken, opaque, street-level wall.
// No sampling, no depth readbacks, no effect on the light's shadow frustum.
export function streetSight(blocks,cut=null){
 const cells=new Map(),active=[];
 for(const b of blocks){
  const f=b.renderFacade;
  if(!f||b.geometrySuppressed||b.hp||b.sky||b.pt||f.onWater||f.landmark||f.minH!==0||f.top<10)continue;
  for(const {a,c,L,isHole,nx,nz} of f.edges){
   if(isHole||L<8||L>145)continue;
   const x=(a[0]+c[0])*.5,z=(a[1]+c[1])*.5;
   // Exclude the divided courtyard gates and their approaches.
   if(cut&&Math.hypot(x+103,z)<150+L*.5&&cut({a,c,L}).some(e=>e.portal))continue;
   const k=Math.floor(x/96)+','+Math.floor(z/96);
   if(!cells.has(k))cells.set(k,[]);
   cells.get(k).push({x:x+nx*f.jit,z:z+nz*f.jit,nx,nz,r:L*.5-.36,top:f.top-.6});
  }
 }
 let eyeX=1e8,eyeZ=1e8,eyeY=1e8;
 function update(p){
  if(p.x===eyeX&&p.z===eyeZ&&p.y===eyeY)return;
  eyeX=p.x;eyeZ=p.z;eyeY=p.y;active.length=0;
  if(eyeY<.35||eyeY>28)return;
  const ix=Math.floor(p.x/96),iz=Math.floor(p.z/96);
  for(let a=ix-1;a<=ix+1;a++)for(let b=iz-1;b<=iz+1;b++){
   const local=cells.get(a+','+b);if(!local)continue;
   for(const w of local){
    const x=eyeX-w.x,z=eyeZ-w.z;
    const d=w.nx*x+w.nz*z,h=w.top-eyeY;
    if(d<1.2||d>54||h<1||x*x+z*z>8100)continue;
    const u=x*w.nz-z*w.nx;
    if(Math.abs(u)>w.r+d*2)continue;
    w.d=d;w.left=(-u-w.r)/d;w.right=(-u+w.r)/d;w.slope=h/d;
    w.lo=Math.hypot(1,w.left);w.hi=Math.hypot(1,w.right);
    w.score=Math.atan(w.right)-Math.atan(w.left);active.push(w);
   }
  }
  active.sort((a,b)=>b.score-a.score);if(active.length>10)active.length=10;
 }
 function hides(x,z,r,top){
  const dx=x-eyeX,dz=z-eyeZ;
  for(let i=0;i<active.length;i++){
   const w=active[i],depth=-(w.nx*dx+w.nz*dz);
   if(depth-r<=w.d||eyeY+(depth-r)*w.slope<=top)continue;
   const t=w.nz*dx-w.nx*dz;
   if(t-w.left*depth>r*w.lo&&w.right*depth-t>r*w.hi)return true;
  }
  return false;
 }
 return {update,hides};
}
