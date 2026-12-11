import * as THREE from 'three';
import {createEntrancePortal} from './entrance-portal.mjs?v=0896';
import {EntranceWayfinding} from './entrance-wayfinding.mjs?v=0910';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {refineInterior} from './interior-detail.mjs?v=0910';
import {roomMove} from './room-physics.mjs?v=0910';
import {createCivilianHost} from './near-civilians.mjs?v=0910';
export class Interiors{
 constructor(W,bridge,progress){this.W=W;this.bridge=bridge;this.progress=progress;this.active=false;this.rooms=[];this.p=new THREE.Vector3(0,1.65,4);this.yaw=0;this.pitch=0;this.near=null;this.dialog=document.createElement('dialog');this.dialog.id='room-dialog';document.body.append(this.dialog);this.wayfinding=new EntranceWayfinding(this);this.ready=this.load();
  this.dialog.addEventListener('click',e=>{const b=e.target.closest('[data-choice]');if(b)this.choose(b.dataset.choice)});
  addEventListener('keydown',e=>{if(W.living?.photo||W.living?.paused||window.game?.player?.flight)return;if(e.code==='KeyE'&&!e.repeat&&(this.active||this.near)){e.preventDefault();e.stopImmediatePropagation();this.interact();}
   if(this.active&&(/Digit[1-5]/.test(e.code)||['KeyJ','KeyU','KeyO','KeyB','KeyG','KeyP','KeyK','KeyR'].includes(e.code))){e.preventDefault();e.stopImmediatePropagation()}
  },true);
 }
 async load(){
  const loader=new GLTFLoader(),[chair,table]=await Promise.all(['dining_chair_02','round_wooden_table_02'].map(id=>loader.loadAsync('./assets/models/'+id+'/'+id+'.gltf').then(g=>g.scene)));
  const names=['Ember Café','Strand Corner Shop','Strand Civic Hall'];const targets=[{x:-70,z:-35},{x:65,z:-55},{x:140,z:-100}];
  const kit=await loader.loadAsync('./assets/interiors/civic-archive-lod0.glb');
  for(let i=0;i<3;i++){const door=this.findDoor(targets[i]);if(!door)throw new Error('No reachable street entrance for '+names[i]);const room=this.buildRoom(i,names[i],chair,table);Object.assign(room,{door,name:names[i],id:i});this.rooms.push(room);this.makeDoor(room);this.wayfinding.add(room);const exitFrame=new THREE.Group();exitFrame.position.z=5.57;exitFrame.rotation.y=Math.PI;room.scene.add(exitFrame);room.exitPortal=createEntrancePortal(exitFrame,{exit:true,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});
   if(i===2){const architecture=kit.scene.clone(true);architecture.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});room.scene.add(architecture);} {const host=await createCivilianHost({identity:i+1});host.root.position.copy(room.npc.position);host.root.rotation.y=0;room.npc.removeFromParent();room.scene.add(host.root);room.npc=host.root;room.host=host;host.root.traverse(o=>{if(o.isMesh){o.material=o.material.clone();if(o.material.name.includes('original top'))o.material.color.setHex([0x343b3d,0x4c5965,0x36584d][i]);}});}
   await this.W.renderer.compileAsync(room.scene,this.W.camera)}
 }
 findDoor(target){let best=null,score=Infinity;for(const b of this.bridge.buildings){if(!b.ring||b.ring.length<3)continue;const ring=b.ring,cx=ring.reduce((s,p)=>s+p[0],0)/ring.length,cz=ring.reduce((s,p)=>s+p[1],0)/ring.length;if(Math.hypot(cx-target.x,cz-target.z)>150)continue;
   for(let j=0;j<ring.length;j++){const a=ring[j],c=ring[(j+1)%ring.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<4)continue;const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;let nx=-(c[1]-a[1])/len,nz=(c[0]-a[0])/len;if((cx-mx)*nx+(cz-mz)*nz>0){nx=-nx;nz=-nz}const x=mx+nx,z=mz+nz,road=this.W.nearestRoad(x,z,16);if(!road||this.W.isBuilding(x,z)||this.W.isWater(x,z)||this.rooms.some(r=>Math.hypot(r.door.x-x,r.door.z-z)<18))continue;const s=Math.hypot(x-target.x,z-target.z)+Math.hypot(road.x-x,road.z-z);if(s<score){score=s;best={x,z,nx,nz,yaw:Math.atan2(nx,nz)}}}
  }return best;
 }
 label(text,landmark=false){const c=document.createElement('canvas');c.width=1024;c.height=256;const g=c.getContext('2d');g.fillStyle='#17313b';g.fillRect(0,0,1024,256);g.strokeStyle='#c0ab7c';g.lineWidth=5;g.strokeRect(14,14,996,228);g.fillStyle='#f0e9d9';g.font='54px Georgia';g.textAlign='center';g.fillText(text,512,115);g.font='27px Segoe UI';g.fillStyle='#c7bb9d';g.fillText(landmark?'VISITOR ENTRANCE · E TO ENTER':'FICTIONAL INTERIOR · E TO ENTER',512,180);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
 makeDoor(room){const g=new THREE.Group(),d=room.door;g.position.set(d.x-d.nx*.7,0,d.z-d.nz*.7);g.rotation.y=d.yaw;
  const leaf=new THREE.Mesh(new THREE.BoxGeometry(1.45,2.55,.12),new THREE.MeshStandardMaterial({color:0x263a3c,roughness:.6}));leaf.position.y=1.275;g.add(leaf);const pane=new THREE.Mesh(new THREE.BoxGeometry(1.08,1.55,.02),new THREE.MeshStandardMaterial({color:0x182a31,roughness:.16,metalness:.2}));pane.position.set(0,1.6,.075);g.add(pane);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.7,.93),new THREE.MeshStandardMaterial({map:this.label(room.name,room.landmark),roughness:.8}));sign.position.set(0,3.12,.13);g.add(sign);g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});this.W.scene.add(g);room.entrancePortal=createEntrancePortal(g,{reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});
 }
 buildRoom(id,name,chair,table){const scene=new THREE.Scene();scene.background=new THREE.Color(0xb7c6ca);const blocks=[],floorMat=new THREE.MeshStandardMaterial({color:0xbab5aa,map:this.bridge.pbr.stone.diff,normalMap:this.bridge.pbr.stone.normal,normalScale:new THREE.Vector2(.3,.3),roughnessMap:this.bridge.pbr.stone.rough,roughness:.83}),wall=new THREE.MeshStandardMaterial({color:[0xaea18e,0x879797,0xc3bba8][id],roughness:.9}),wood=new THREE.MeshStandardMaterial({color:0x493b2a,roughness:.68});
  const box=(w,h,d,x,y,z,mat,collide=false)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);if(collide)blocks.push({x,z,w,d});return m};
  const floor=box(10,.15,12,0,-.08,0,floorMat),fp=floor.geometry.attributes.position,fu=floor.geometry.attributes.uv;for(let i=0;i<fp.count;i++)fu.setXY(i,fp.getX(i)/3,fp.getZ(i)/3);fu.needsUpdate=true;box(.2,3.7,12,-5,1.8,0,wall);box(.2,3.7,12,5,1.8,0,wall);box(10,3.7,.2,0,1.8,-6,wall);box(10,3.7,.2,0,1.8,6,wall);box(10,.2,12,0,3.7,0,wall);
  for(const side of [-1,1]){box(.06,2.25,3.3,side*4.87,2,-1,new THREE.MeshStandardMaterial({color:0xadc9d1,emissive:0x729eaa,emissiveIntensity:.18,roughness:.18}));box(.12,.1,3.6,side*4.82,.86,-1,wood);box(.13,2.3,.09,side*4.79,2,-1,wood)}
  const place=(asset,x,z,height,ry=0,solid=.6)=>{const obj=asset.clone(true),b=new THREE.Box3().setFromObject(obj),scale=height/(b.max.y-b.min.y),center=b.getCenter(new THREE.Vector3());obj.scale.setScalar(scale);obj.position.set(x-center.x*scale,-b.min.y*scale,z-center.z*scale);obj.rotation.y=ry;obj.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});scene.add(obj);blocks.push({x,z,w:solid,d:solid})};
  if(id===0)for(const x of [-2.7,2.7])for(const z of [0,2.6]){place(table,x,z,.75,0,1.1);place(chair,x,z+1,.9,Math.PI,.55);place(chair,x,z-1,.9,0,.55)}
  box(4.1,1,.75,0,.5,-2.6,wood,true);box(4.3,.09,.95,0,1.05,-2.6,new THREE.MeshStandardMaterial({color:0xb4ac97,roughness:.5}));
  if(id===1)for(const x of [-3.7,3.7]){box(.5,2.6,2,x,1.3,-4.4,wood,true);for(let k=0;k<3;k++)box(.6,.05,2.05,x,.5+k*.7,-4.4,wall)}
  const npc=new THREE.Mesh(this.bridge.npcGeometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86}));npc.position.set(0,0,-3.9);npc.rotation.y=Math.PI;scene.add(npc);
  const brass=new THREE.MeshStandardMaterial({color:0xbba16d,metalness:.72,roughness:.34}),plaster=new THREE.MeshStandardMaterial({color:0xd8cbb0,roughness:.87});
  for(const x of [-4.86,4.86]){box(.14,.19,11.9,x,.11,0,wood);box(.22,.16,11.9,x,3.46,0,plaster)}
  if(id===0){for(const x of [-2.6,2.6]){const lamp=new THREE.Mesh(new THREE.ConeGeometry(.35,.25,32,1,true),brass);lamp.position.set(x,2.74,.8);scene.add(lamp);box(.02,.85,.02,x,3.18,.8,wood);}}
  if(id===2){for(let j=0;j<6;j++){const x=(j-2.5)*1.25;box(1.2,1.48,.42,x,1.03,-5.58,wood);for(let k=0;k<4;k++){box(1.14,.30,.06,x,.5+k*.34,-5.32,plaster);box(.24,.035,.08,x,.53+k*.34,-5.27,brass)}}}
  const beforeDress=new Set(scene.children);this.dress(id,{scene,box,place,chair,table,wood,wall,brass,plaster,blocks});const dressing=scene.children.filter(o=>!beforeDress.has(o));
  const board=new THREE.Mesh(new THREE.PlaneGeometry(4,1),new THREE.MeshStandardMaterial({map:this.label(name)}));board.position.set(0,2.5,-5.85);scene.add(board);
  const ceiling=new THREE.PointLight([0xffcf8a,0xf2f7ff,0xffe4b8][id]||0xffd9a1,[25,30,24][id]||25,14,2);ceiling.position.set(0,3,0);scene.add(ceiling);
  const key=new THREE.DirectionalLight(0xe4f0f5,2.2);key.position.set(-4.6,2.8,-1);key.target.position.set(2,0,-1);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:20});key.shadow.normalBias=.025;scene.add(key,key.target);
  box(1.2,.045,.6,0,3.48,0,new THREE.MeshStandardMaterial({color:0xf5ead2,emissive:[0xffe0a8,0xf4f9ff,0xffe8b5][id]||0xffe8b5,emissiveIntensity:2}));
  if(id===0)for(const x of [-2.7,2.7])for(const z of [0,2.6]){const mug=new THREE.Mesh(new THREE.CylinderGeometry(.05,.045,.1,20),new THREE.MeshStandardMaterial({color:0xe8ded0,roughness:.22}));mug.position.set(x,.81,z);scene.add(mug);}
const sky=new THREE.HemisphereLight(0xd8e9ee,0x413629,1);scene.add(sky);return {scene,blocks,ceiling,sky,npc,key,dressing};
 }
 // Venue dressing: each fictional interior gets props that suit what it is (café, corner shop, civic archive hall).
 dress(id,c){const {scene,box,place,chair,wood,brass,plaster,blocks}=c;
  const M=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.7,...o}),cyl=(rt,rb,h,x,y,z,mat,seg=20)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m};
  const sheet=(w,h,px,draw,x,y,z,ry)=>{const cv=document.createElement('canvas');cv.width=px;cv.height=Math.round(px*h/w);const g=cv.getContext('2d');draw(g,cv.width,cv.height);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),M(0xffffff,{map:t,roughness:.9}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m};
  const solid=(x,z,w,d)=>blocks.push({x,z,w,d});
  if(id===0){ // Ember Café: espresso bar, pastry case, stools, plants, chalk menu, window benches
   box(.9,.46,.5,-1.2,1.33,-2.6,M(0x9ea6a9,{metalness:.8,roughness:.28}));for(const x of [-1.45,-1.2,-.95])cyl(.05,.05,.16,x,1.1,-2.38,M(0x2b2b2b,{metalness:.7,roughness:.3}));cyl(.015,.015,.3,-.85,1.45,-2.42,M(0xd0d4d6,{metalness:.9,roughness:.25}),8);
   box(1.1,.5,.55,1.15,1.35,-2.6,M(0xcfe6ee,{transparent:true,opacity:.35,roughness:.08,emissive:0xffe2b0,emissiveIntensity:.28}));for(let k=0;k<3;k++)for(let j=0;j<4;j++)box(.18,.07,.18,.78+j*.25,1.2+k*.12,-2.6,M([0xc58a4a,0xe0b777,0x8a4b2b,0xdba06a][(j+k)%4]));
   for(const x of [-1.3,0,1.3]){cyl(.2,.2,.05,x,.72,-1.55,M(0x2f3a3d));cyl(.03,.03,.7,x,.36,-1.55,M(0x3a3a3a),10);solid(x,-1.55,.42,.42)}
   for(const [x,z] of [[-4.3,-5.2],[4.3,-5.2],[-4.3,4.7],[4.3,4.7]]){cyl(.26,.2,.42,x,.21,z,M(0x7a4a32));const f=new THREE.Mesh(new THREE.SphereGeometry(.42,14,10),M(0x3f6b3a,{roughness:.95}));f.scale.set(1,1.25,1);f.position.set(x,.95,z);f.castShadow=true;scene.add(f);solid(x,z,.6,.6)}
   sheet(2.3,1.3,512,(g,w,h)=>{g.fillStyle='#22302b';g.fillRect(0,0,w,h);g.strokeStyle='#8a6a3b';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#efe9d6';g.font='bold 44px Georgia';g.textAlign='center';g.fillText('EMBER CAFÉ',w/2,70);g.font='28px Georgia';g.textAlign='left';[['Hot tea','£2'],['Flat white','£3'],['Filter coffee','£2'],['Toast & jam','£3']].forEach(([a,b],i)=>{g.fillText(a,50,130+i*52);g.textAlign='right';g.fillText(b,w-50,130+i*52);g.textAlign='left'})},-4.83,1.95,-3.7,Math.PI/2);
   for(const side of [-1,1]){box(.5,.45,3.3,side*4.55,.23,-1,wood);box(.46,.12,3.2,side*4.55,.5,-1,M(0x7b3a33));solid(side*4.55,-1,.55,3.3)}
  }else if(id===1){ // Strand Corner Shop: gondola aisles, chiller, baskets, offer signs
   const pal=[0xc83a2c,0xe7c14a,0x2f7d57,0x2d5c9a,0xf0ead6,0xd77a2f,0x8a2f6a],n=2*4*9*2,im=new THREE.InstancedMesh(new THREE.BoxGeometry(.3,.22,.2),M(0xffffff,{roughness:.55}),n),m4=new THREE.Matrix4(),col=new THREE.Color();let q=0;
   for(const gx of [-2.5,2.5]){box(.5,1.55,3.6,gx,.78,1.2,wood);solid(gx,1.2,.6,3.7);for(let lv=0;lv<4;lv++){box(.62,.04,3.5,gx,.3+lv*.36,1.2,M(0xb8b3a6));for(let k=0;k<9;k++)for(const f of [-1,1]){m4.makeTranslation(gx+f*.2,.45+lv*.36,-.4+k*.37);im.setMatrixAt(q,m4);im.setColorAt(q++,col.setHex(pal[(k*3+lv*2+(f>0?1:0)+(gx>0?2:0))%pal.length]))}}}
   im.count=q;im.castShadow=true;scene.add(im);
   box(.8,2.1,1.8,-4.5,1.05,3.1,M(0x23303a),true);box(.04,1.8,1.5,-4.08,1.1,3.1,M(0xdff2ff,{emissive:0xbfe6ff,emissiveIntensity:1.3,roughness:.1}));
   for(let k=0;k<3;k++)box(.45,.16,.32,2.4,.1+k*.17,-1.5,M(0xc83a2c),k===0);
   for(const x of [-2.5,2.5])sheet(1.3,.55,256,(g,w,h)=>{g.fillStyle='#f4efe0';g.fillRect(0,0,w,h);g.fillStyle='#c83a2c';g.fillRect(0,0,w,16);g.fillStyle='#1d1d1d';g.font='bold 44px Segoe UI';g.textAlign='center';g.fillText(x<0?'MILK  £1':'TEA  £2',w/2,h*.68)},x,2.85,-.9,0);
   box(.9,.05,.55,1.55,1.1,-2.45,M(0x2c2f33,{metalness:.4,roughness:.4}));
  }else{ // Strand Civic Hall: reading tables, lamps, runner, notice board
   box(1.5,.02,8.4,0,.015,.2,M(0x6b2430,{roughness:.95}));
   for(const side of [-1,1]){const tx=side*2.7;box(1.2,.08,3.2,tx,.78,.4,wood);for(const lx of [-.5,.5])for(const lz of [-1.4,1.4])box(.07,.78,.07,tx+lx,.39,.4+lz,wood);solid(tx,.4,1.3,3.3);
    for(const z of [-.6,.4,1.4]){place(chair,tx-side*1.0,z,.9,side*Math.PI/2+Math.PI,.5);place(chair,tx+side*1.0,z,.9,side*Math.PI/2,.5)}
    for(const z of [-.5,1.3]){cyl(.1,.16,.2,tx,1.0,z,M(0x2d5a3d,{metalness:.2}));cyl(.015,.015,.15,tx,.9,z,brass,6);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.05,10,8),M(0xfff0c8,{emissive:0xffe2a0,emissiveIntensity:2.2}));bulb.position.set(tx,.94,z);scene.add(bulb)}
    for(const z of [-.3,.9])box(.3,.015,.22,tx+side*.15,.83,z,M(0xf1ead6))}
   sheet(2.6,1.5,512,(g,w,h)=>{g.fillStyle='#8a6a43';g.fillRect(0,0,w,h);g.strokeStyle='#4b3722';g.lineWidth=12;g.strokeRect(6,6,w-12,h-12);const cols=['#f4efe0','#e7d9a8','#cfe0d6','#f1d3c8'];for(let i=0;i<9;i++){g.save();g.translate(60+(i%5)*95,70+Math.floor(i/5)*150);g.rotate((i*37%11-5)*.015);g.fillStyle=cols[i%4];g.fillRect(0,0,78,100);g.fillStyle='#555';for(let l=0;l<6;l++)g.fillRect(8,12+l*14,50+(l*13+i*7)%20,3);g.fillStyle='#b32';g.beginPath();g.arc(39,6,5,0,7);g.fill();g.restore()}},4.83,1.95,-3.2,-Math.PI/2);
   sheet(1.1,1.9,256,(g,w,h)=>{g.fillStyle='#6b2430';g.fillRect(0,0,w,h);g.fillStyle='#d8c58a';g.fillRect(14,14,w-28,6);g.fillRect(14,h-20,w-28,6);g.font='bold 30px Georgia';g.textAlign='center';g.fillText('STRAND',w/2,h*.38);g.fillText('CIVIC',w/2,h*.38+40);g.fillText('HALL',w/2,h*.38+80)},-4.83,2.3,2.7,Math.PI/2);
  }
 }
 nearExit(){const e=this.active?.exit;return e?Math.hypot(this.p.x-e.x,this.p.z-e.z)<e.radius:this.p.z>3.8;}
 nearTalk(){const p=this.active?.talkPosition||{x:0,y:1.65,z:-3.3};return Math.hypot(this.p.x-p.x,this.p.z-p.z)<3.3;}
 interact(){if(this.W.living.campaign?.consumeInteract())return true;if(this.active){if(this.nearExit())this.exit();else if(this.nearTalk())this.talk();return true;}if(this.near&&this.bridge.getMode()==='walk'){this.enter(this.near);return true;}return false;}
 async enter(room){
  if(!room||this.loading||!this.bridge.inventory.alive)return;const L=this.W.living;if(L.photo||L.paused||this.bridge.getMode()!=='walk')return;
  if(room.load&&!room.scene){const ticket=++this.loadTicket|| (this.loadTicket=1);this.loading=room;L.paused=true;this.bridge.clearInput();
   const overlay=this.loadingOverlay??=Object.assign(document.createElement('div'),{id:'interior-loading'});overlay.style.cssText='position:fixed;inset:0;z-index:90;background:#09121aee;color:#ead7b0;display:grid;place-content:center;text-align:center;font:20px/1.8 Georgia,serif';overlay.innerHTML='<p>GTA LONDON</p><small>正在准备室内 · Preparing the interior…</small><button type="button" style="margin:24px;padding:12px;background:#24333e;color:#eed6a0;border:1px solid #a59063">返回街道 / Cancel</button>';overlay.querySelector('button').onclick=()=>this.exit();document.body.append(overlay);overlay.hidden=false;
   try{await room.load();}catch(error){room.scene=null;room.detailState='failed';room.detailError=error.message;L.album?.toast('室内加载失败，已保留街道位置。请重试。');}
   finally{if(this.loadTicket===ticket){this.loading=null;L.paused=false;overlay.hidden=true;}}
   if(this.loadTicket!==ticket||!room.scene)return;
  }
  this.saved=L.pose();this.active=room;room.world=this.W;
  if(!room.landmark&&!room.detailPromise){room.detailState='loading';room.detailPromise=refineInterior(room,this.W.renderer,this.W.camera).catch(e=>{room.detailState='fallback';room.detailError=e.message;});}
  const e=room.entry||{x:0,y:1.65,z:4.5,yaw:0};this.p.set(e.x,e.y,e.z);this.yaw=e.yaw||0;this.pitch=0;this.bridge.clearInput();document.body.classList.add('in-interior');document.body.dataset.venue=String(room.id);this.W.camera.fov=67;this.W.camera.updateProjectionMatrix();this.update(.001);this.wayfinding.exit.textContent='↩ '+(globalThis.GtaPresentation?.language==='en'?'Return to street':'返回街道');
 }
 exit(){if(this.loading){this.loadTicket=(this.loadTicket||0)+1;this.loading=null;this.loadingOverlay.hidden=true;this.W.living.paused=false;return;}if(!this.active)return;this.W.living.campaign?.close();this.active=false;this.bridge.clearInput();this.W.living.restorePose(this.saved);document.body.classList.remove('in-interior');delete document.body.dataset.venue;this.wayfinding.exit.hidden=true;if(this.dialog.open)this.dialog.close();this.W.living.paused=false;}
 talk(){const r=this.active;if(!r)return;if(this.W.living.campaign?.talk(r))return;this.W.living.experience.menu(false);this.W.living.paused=true;this.bridge.clearInput();document.exitPointerLock?.();const stage=this.progress.stage;this.dialog.innerHTML=`<small>${r.name} · 虚构场所</small><h2>${['店主 Nora','店员 Ellis','档案员 Sam'][r.id]}</h2><p>${r.id===0?'昨晚，摄影师玛拉把河岸商户的最后一卷底片交给了我。我送到社区大厅寄存了，回执上是我的名字。告诉 Sam，登记号是 E17。':r.id===1?'店里有护甲供应。配送报酬可以用来添置护甲。':stage===2?'E17，确实登记在 Nora 名下。我可以复核回执，登记后把底片交给你。你如果直接带走信封，我必须报警。':'这里保管社区遗失物。先去咖啡馆问问底片的线索。'}</p><div>${r.id===0?'<button data-choice="clue">询问底片线索</button><button data-choice="tea">热茶 · £2 · 恢复生命</button>':r.id===1?'<button data-choice="armour">护甲 50 · £10</button>':stage===2?'<button data-choice="release">核对 E17 回执，签收底片</button><button data-choice="package">直接带走 · 会报警</button>':''}<button data-choice="close">结束交谈</button></div><output></output>`;this.addChat(r);if(r.id===0&&this.canDeliver?.()){
    this.dialog.querySelector('p').textContent='你是来送回执的吧？玛拉正在等影展的底片。先把收件单给我，我帮你找寄存号。';
    const btn=document.createElement('button');btn.dataset.choice='deliver';btn.textContent='交付收件单';this.dialog.querySelector('div').prepend(btn)}
   this.W.living.covenant?.decorate(this.active,this.dialog);this.dialog.showModal();this.talkAge=0;this.beforeTalk=this.W.camera.position.clone();this.beforeRotation=this.W.camera.quaternion.clone();}
 // Small-talk interactions: optional, never change the story state. Lines rotate so repeat visits feel different.
 addChat(r){const set=[[['chat','聊聊店里的常客'],['weather','问问外面的天气'],['tip','留 £1 小费']],[['snack','小吃 · £3 · 恢复30生命'],['ask','向 Ellis 打听附近的情况']],[['history','听 Sam 讲讲这栋楼'],['lost','看看失物登记簿']]][r.id]||[];
  this.dialog.querySelector('[data-choice=close]')?.insertAdjacentHTML('beforebegin',set.map(([k,t])=>`<button data-choice="${k}">${t}</button>`).join(''))}
 chat(choice){const r=this.active;if(!r||!['chat','weather','tip','snack','ask','history','lost'].includes(choice))return false;
  const B=this.bridge,inv=B.inventory,out=this.dialog.querySelector('output'),L=this.W.living,n=this.talkN=(this.talkN||0)+1,pick=a=>a[n%a.length];
  const rain=(L?.state?.rain||0)>.25,night=(L?.state?.solar?.altitude??20)<0,wind=L?.state?.wind||0;
  const lines={
   chat:['Nora：常客里有位老先生，每天九点准时点一杯热茶，坐在窗边看河岸那边的钟楼。','Nora：对街的快递员今早骑得飞快，说是怕被巡逻队盯上。','Nora：摄影师玛拉每次都坐靠窗那桌，说这里的窗光最适合看底片。'],
   weather:[rain?'Nora：外面在下雨，这种天气热茶卖得最好，窗上的水汽都被客人呵成了画。':night?'Nora：夜里人少，河边风凉。要是赶路，喝完再走。':wind>8?'Nora：风有点大，河岸那边尤其。把兜帽戴好。':'Nora：天气不错，窗边的位子一会儿就满了。'],
   history:['Sam：Strand 这个名字来自古英语里的“河岸”，早年这条街就紧贴着泰晤士河。','Sam：Somerset House 原是都铎时期的宫殿，现存的大部分建筑建于18世纪后期，设计者是威廉·钱伯斯。','Sam：人们常把伊丽莎白塔叫“大本钟”，其实“Big Ben”指的是塔里面那口大钟。'],
   lost:['Sam：登记簿上有三把雨伞、一只左手手套，还有一本没人来认领的伦敦地图。','Sam：上周有人落下一只旧相机，里面是半卷没冲洗的底片——不过那不是你要找的那卷。','Sam：每件遗失物保管三十天。时间一到，就送去慈善商店。'],
   ask:['Ellis：河边风大，别在桥上逗留；有警车靠近就先躲到巷子里。','Ellis：想买护甲就趁早，赶上配送高峰货会卖得很快。','Ellis：Strand 往东走能看到 Somerset House 的庭院，那边很安静，适合歇一会儿。']}[choice];
  if(choice==='tip'){if(B.money()<1){out.textContent='余额不足。';return true}B.pay(1);B.save();out.textContent=pick(['Nora 笑着把零钱放进罐子：“祝你一路平安。”','Nora：“谢谢，下次来我多送你一块饼干。”']);return true}
  if(choice==='snack'){if(inv.health>=100){out.textContent='当前状态已满，无需购买。';return true}if(B.money()<3){out.textContent='余额不足：完成配送可以赚取报酬。';return true}B.pay(3);inv.health=Math.min(100,inv.health+30);B.save();out.textContent=pick(['Ellis 递给你一个热腾腾的馅饼。生命 +30。','Ellis 塞给你一包巧克力饼干。生命 +30。']);return true}
  out.textContent=pick(lines||['……']);return true}
 choose(choice){if(choice.startsWith('covenant-')&&this.W.living.covenant)return this.W.living.covenant.choose(choice,this.dialog);if(choice!=='close'&&this.chat(choice))return;if(choice==='close'){this.dialog.close();if(this.beforeTalk){this.W.camera.position.copy(this.beforeTalk);this.W.camera.quaternion.copy(this.beforeRotation);this.beforeTalk=null} this.W.living.paused=false;return}const B=this.bridge,inv=B.inventory,out=this.dialog.querySelector('output');if(choice==='deliver'&&this.active?.id===0&&this.deliver?.()){out.textContent='配送已完成。Nora 收好单据，打开了寄存记录。';this.dialog.querySelector('[data-choice=deliver]').disabled=true;return}if(choice==='release'&&this.active?.id===2&&this.progress.event('release')){B.pay(-15);B.save();out.textContent='Sam 在移交簿上签了字。底片已交还玛拉 · 故事完成 · £15';this.dialog.querySelectorAll('[data-choice=release],[data-choice=package]').forEach(b=>b.disabled=true);return}if(choice==='clue'){this.progress.event('cafe');out.textContent=this.progress.objective;B.save();return}if(choice==='package'){if(this.progress.event('package')){B.crime('robbery','story-negative',0,true);B.save()}this.dialog.close();this.W.living.paused=false;this.exit();return}if(choice==='armour'&&inv.armour>=100||choice==='tea'&&inv.health>=100){out.textContent='当前状态已满，无需购买。';return}const price={tea:2,armour:10}[choice];if(!price)return;if(B.money()<price){out.textContent='余额不足：完成配送可以赚取报酬。';return}B.pay(price);if(choice==='tea'){inv.health=100;inv.alive=true}if(choice==='armour')inv.armour=Math.min(100,inv.armour+50);out.textContent='已完成。';B.save()}
 update(dt){const L=this.W.living;this.wayfinding.update(dt);if(this.active)this.active.exitPortal?.update(dt,{visible:!L.photo,near:this.nearExit()});if(this.active){const r=this.active;r.host?.update(dt,{talking:this.dialog.open||this.W.living.campaign?.isTalking});if(this.dialog.open&&this.beforeTalk){this.talkAge=Math.min(1,this.talkAge+dt*1.3);const t=this.talkAge*this.talkAge*(3-2*this.talkAge);
   this.W.camera.position.lerpVectors(this.beforeTalk,new THREE.Vector3(.66,1.58,-1.72),t);this.W.camera.lookAt(0,1.49,-3.9);r.npc.rotation.y=Math.atan2(this.W.camera.position.x-r.npc.position.x,this.W.camera.position.z-r.npc.position.z)+.025*Math.sin(performance.now()*.002);
  }if(!L.photo&&!L.paused){const input=this.bridge.look(),k=this.bridge.key;this.yaw+=input.lookYaw+(k('KeyQ')?dt:0);this.pitch=THREE.MathUtils.clamp(this.pitch+input.lookPitch,-1.15,1.15);const f=(k('KeyW')?1:0)-(k('KeyS')?1:0),a=(k('KeyD')?1:0)-(k('KeyA')?1:0),len=Math.hypot(f,a)||1,step=dt*2.8/len;const pos=roomMove(this.p,(-Math.sin(this.yaw)*f+Math.cos(this.yaw)*a)*step,(-Math.cos(this.yaw)*f-Math.sin(this.yaw)*a)*step,r.blocks,.28,r.bounds);this.p.x=pos.x;this.p.z=pos.z;this.W.camera.position.copy(this.p);this.W.camera.rotation.set(this.pitch,this.yaw,0,'YXZ');}if(r.updateLighting)r.updateLighting(L.state.solar.altitude);else{r.sky.intensity=.35+Math.min(.35,Math.max(0,L.state.solar.altitude)/90);r.ceiling.intensity=[25,30,24][r.id]||25;r.key.intensity=Math.max(0,L.state.solar.altitude)/20;}return}
  const p=this.bridge.position();this.near=this.bridge.getMode()==='walk'?this.rooms.find(r=>Math.hypot(r.door.x-p.x,r.door.z-p.z)<3.2):null;
 }
 get prompt(){return this.active?this.nearExit()?'E 返回街道':this.nearTalk()?'E 交谈 / 查看线索':'WASD 行走 · 按住鼠标转向 · 靠近柜台按 E':this.near?'E 进入 '+this.near.name:null}
}
