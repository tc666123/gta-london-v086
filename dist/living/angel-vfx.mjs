import * as T from 'three';
// Small, pooled, bone-anchored effects. No scene-wide postprocessing changes.
export function angelVfx(root,joints,body){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const c=document.createElement('canvas');c.width=128;c.height=32;const ctx=c.getContext('2d'),pixels=ctx.createImageData(128,32);
 for(let y=0;y<32;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4,a=Math.sin(Math.PI*y/31)**1.2*(1-x/127)**1.5;pixels.data.set([255,238,193,Math.round(a*180)],i)}ctx.putImageData(pixels,0,0);
 const ribbonMap=new T.CanvasTexture(c),wakes=[],historyLength=18;
 for(const [side,sign] of [['L',1],['R',-1]]){
  const p=new Float32Array(historyLength*6),uv=[],idx=[];
  for(let i=0;i<historyLength;i++){uv.push(i/(historyLength-1),0,i/(historyLength-1),1);if(i<historyLength-1){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map:ribbonMap,color:0xffdb9c,transparent:true,opacity:0,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,toneMapped:false}));m.name='Feather wake '+side;m.frustumCulled=false;m.visible=false;root.add(m);
  wakes.push({mesh:m,points:new Float32Array(historyLength*3),p,bone:joints['Wing'+side],tip:new T.Vector3(sign*2.15,.68,.015),initialized:false});
 }
 const glow=document.createElement('canvas');glow.width=glow.height=48;const gc=glow.getContext('2d'),grad=gc.createRadialGradient(24,24,0,24,24,24);grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.17,'rgba(255,244,205,.9)');grad.addColorStop(.55,'rgba(244,184,81,.16)');grad.addColorStop(1,'rgba(244,184,81,0)');gc.fillStyle=grad;gc.fillRect(0,0,48,48);
 const count=24,pos=new Float32Array(count*3),colors=new Float32Array(count*3),world=new Float32Array(count*3),vel=new Float32Array(count*3),life=new Float32Array(count);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));
 const sparks=new T.Points(geo,new T.PointsMaterial({map:new T.CanvasTexture(glow),size:reduced?.025:.045,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));sparks.name='Sacred blade afterglints';sparks.frustumCulled=false;sparks.visible=false;root.add(sparks);
 const chargeMesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffdda5,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),12);chargeMesh.name='Sword anticipation filaments';chargeMesh.frustumCulled=false;chargeMesh.visible=false;root.add(chargeMesh);
 const point=new T.Vector3(),local=new T.Vector3(),target=new T.Vector3(),scale=new T.Vector3(),matrix=new T.Matrix4(),inverse=new T.Matrix4(),rotation=new T.Quaternion();
 const shards=new T.InstancedMesh(new T.OctahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xffe6b6,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),count);shards.name='Blade release splinters';shards.visible=false;shards.frustumCulled=false;root.add(shards);
 let time=0,strength=0,lastAge=Infinity,lastType=null,emitted=false,particlesActive=false,wakeTick=0;
 return function update(dt,{flight,speed=0,charge=0,strike,weapon}){
  time+=dt;strength=T.MathUtils.damp(strength,flight&&speed>3&&!reduced?Math.min(.55,speed/28):0,5,dt);
  if(!strike||strike.age<lastAge||strike.type!==lastType)emitted=false;
  lastAge=strike?.age??Infinity;lastType=strike?.type;
  const release=weapon==='knife'&&strike?.type==='knife'&&strike.age>.16&&strike.age<.45&&!emitted;
  chargeMesh.visible=charge>.06&&weapon==='knife';
  if(strength<.012&&!chargeMesh.visible&&!release&&!particlesActive){for(const w of wakes){w.mesh.visible=false;w.initialized=false}return;}
  root.updateWorldMatrix(true,false);inverse.copy(root.matrixWorld).invert();wakeTick+=dt;
  for(const w of wakes){w.mesh.visible=strength>.012;w.mesh.material.opacity=strength;
   if(!w.mesh.visible){w.initialized=false;continue}point.copy(w.tip);w.bone.localToWorld(point);
   if(!w.initialized||point.distanceToSquared(target.fromArray(w.points,0))>36){for(let i=0;i<historyLength;i++)point.toArray(w.points,i*3);w.initialized=true}else if(wakeTick>=1/45){w.points.copyWithin(3,0,w.points.length-3);point.toArray(w.points,0)}
   for(let i=0;i<historyLength;i++){local.fromArray(w.points,i*3).applyMatrix4(inverse);const width=.018*(1-i/historyLength);w.p.set([local.x,local.y-width,local.z,local.x,local.y+width,local.z],i*6)}w.mesh.geometry.attributes.position.needsUpdate=true;
  }
  if(wakeTick>=1/45)wakeTick=0;
  if(chargeMesh.visible||release){joints.Sword.updateWorldMatrix(true,false);target.set(0,-1.12,0);joints.Sword.localToWorld(target);}
  if(chargeMesh.visible){point.set(0,-.10,0);joints.Sword.localToWorld(point);point.applyMatrix4(inverse);
   for(let i=0;i<12;i++){const t=(time*1.5+i/12)%1,r=.08*(1-t),a=i*2.39996;local.set(point.x+Math.cos(a)*r,point.y+(1-t)*.20,point.z+Math.sin(a)*r);scale.set(.0025,.014+.025*t,.0025).multiplyScalar(charge);rotation.setFromAxisAngle(T.Object3D.DEFAULT_UP,a);matrix.compose(local,rotation,scale);chargeMesh.setMatrixAt(i,matrix)}chargeMesh.instanceMatrix.needsUpdate=true;
  }
  if(release){emitted=true;
   for(let i=0;i<count;i++){const a=i*2.39996,r=.32+(i%5)*.15;target.toArray(world,i*3);vel[i*3]=Math.cos(a)*r;vel[i*3+1]=.18+(i%7)*.14;vel[i*3+2]=Math.sin(a)*r;life[i]=.28+(i%6)*.045;}
  }
  let active=false;for(let i=0;i<count;i++){const j=i*3;if(life[i]>0){active=true;life[i]-=dt;vel[j+1]-=dt*1.1;for(let k=0;k<3;k++)world[j+k]+=vel[j+k]*dt;local.fromArray(world,j).applyMatrix4(inverse);local.toArray(pos,j);const a=Math.max(0,Math.min(1,life[i]*3));colors.set([a,a*.81,a*.46],j);scale.set(.0025,.022+(i%3)*.009,.0025).multiplyScalar(a);rotation.setFromAxisAngle(T.Object3D.DEFAULT_UP,i+time*1.2);matrix.compose(local,rotation,scale);}else{colors.fill(0,j,j+3);matrix.makeScale(0,0,0)}shards.setMatrixAt(i,matrix)}sparks.visible=shards.visible=active;particlesActive=active;if(active){shards.instanceMatrix.needsUpdate=true;geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;}
 };
}
