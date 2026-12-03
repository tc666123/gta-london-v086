import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

// Reuse the loaded actor and the game's renderer: no duplicate model or context.
export function arrivalStage(renderer,avatar,worldControls,backdrop){
 const previousControls=worldControls?.enabled;if(worldControls)worldControls.enabled=false;
 const root=avatar.root,parent=root.parent,position=root.position.clone(),rotation=root.rotation.clone();
 const scene=new T.Scene();scene.background=new T.Color(0x171b1d);scene.fog=new T.Fog(0x171b1d,12,32);
 const camera=new T.PerspectiveCamera(34,1,.05,80);
 camera.layers.enable(1); // The playable avatar uses the third-person body layer.
 const key=new T.DirectionalLight(0xffe6bc,3.3);key.position.set(-3,5,4);
 const rim=new T.DirectionalLight(0xc5d8ed,2.2);rim.position.set(3,3,-2);
 const fill=new T.HemisphereLight(0xc7d7e7,0x453626,.85);scene.add(key,rim,fill,root);
 const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:0x2c3031,roughness:.7,metalness:.12}));floor.rotation.x=-Math.PI/2;floor.position.y=.02;scene.add(floor);
 // Character-gallery dressing: only visible while the gallery is open, so the title vignette is unchanged.
 let vignette=null,studyAge=0,dragging=false,resumeTimer=0;const _d=new T.Vector3(),_h=new T.Vector3(),studyKit=new T.Group();studyKit.visible=false;scene.add(studyKit);
 const gold=new T.DirectionalLight(0xffcf8a,0);scene.add(gold);
 const dome=(()=>{const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#02050a');gr.addColorStop(.30,'#08101a');gr.addColorStop(.43,'#2a2218');gr.addColorStop(.485,'#141414');gr.addColorStop(.5,'#0a0e12');gr.addColorStop(1,'#0a0e12');g.fillStyle=gr;g.fillRect(0,0,4,256);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.SphereGeometry(40,32,16),new T.MeshBasicMaterial({map:tex,side:T.BackSide,fog:false,toneMapped:false,depthWrite:false}));m.renderOrder=-10;return m})();studyKit.add(dome);
 const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'rgba(255,230,170,.9)');r.addColorStop(.32,'rgba(255,196,112,.30)');r.addColorStop(1,'rgba(255,180,90,0)');g.fillStyle=r;g.fillRect(0,0,256,256);const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false,opacity:0}));sp.scale.setScalar(12);return sp})();studyKit.add(halo);
 // Gallery atmosphere (replaces the old CSS dot grid): drifting gold motes, soft god-rays and a warm pool of light under the actor.
 const lowPower=matchMedia('(prefers-reduced-motion: reduce)').matches||/Mobi|Android/i.test(navigator.userAgent);
 const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,240,200,1)');r.addColorStop(.25,'rgba(255,205,125,.55)');r.addColorStop(1,'rgba(255,190,100,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
 const moteN=lowPower?40:110,moteGeo=new T.BufferGeometry(),motePos=new Float32Array(moteN*3),moteSeed=new Float32Array(moteN*3);
 for(let i=0;i<moteN;i++){const a=Math.random()*6.283,r=1.2+Math.random()*6.5;moteSeed[i*3]=a;moteSeed[i*3+1]=r;moteSeed[i*3+2]=Math.random();motePos[i*3]=Math.cos(a)*r;motePos[i*3+1]=Math.random()*7;motePos[i*3+2]=Math.sin(a)*r-1.5}
 moteGeo.setAttribute('position',new T.BufferAttribute(motePos,3));
 const motes=new T.Points(moteGeo,new T.PointsMaterial({map:glowTex,size:.16,color:0xffdca0,transparent:true,opacity:.75,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false}));motes.frustumCulled=false;studyKit.add(motes);
 const rayTex=(()=>{const c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d'),h=g.createLinearGradient(0,0,64,0);h.addColorStop(0,'rgba(255,214,140,0)');h.addColorStop(.5,'rgba(255,226,168,1)');h.addColorStop(1,'rgba(255,214,140,0)');g.fillStyle=h;g.fillRect(0,0,64,256);g.globalCompositeOperation='destination-in';const v=g.createLinearGradient(0,0,0,256);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(.22,'rgba(0,0,0,.9)');v.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=v;g.fillRect(0,0,64,256);return new T.CanvasTexture(c)})();
 const rays=new T.Group();for(let i=0;i<5;i++){const m=new T.Mesh(new T.PlaneGeometry(1.5+i%3*.7,11),new T.MeshBasicMaterial({map:rayTex,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false,toneMapped:false}));m.position.set((i-2)*1.7,4.2,-3.6-Math.abs(i-2)*.5);m.rotation.z=(i-2)*.16;m.userData.k=i;rays.add(m)}studyKit.add(rays);
 const pool=new T.Mesh(new T.CircleGeometry(4.2,48),new T.MeshBasicMaterial({map:glowTex,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false}));pool.rotation.x=-Math.PI/2;pool.position.set(.55,.035,0);studyKit.add(pool);
 // An authored title vignette, using the actual Somerset game asset. Shared
 // meshes/maps avoid a second download; this is not a geographical screenshot.
 if(backdrop){const building=(backdrop.levels?.[0]?.object||backdrop).clone(true);building.position.set(0,0,0);building.rotation.set(0,0,0);const b=new T.Box3().setFromObject(building),center=b.getCenter(new T.Vector3()),scale=.45;building.scale.multiplyScalar(scale);building.position.set(1-center.x*scale,-b.min.y*scale,-10-center.z*scale);building.name='Somerset title vignette';scene.add(building);vignette=building;}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const overlay=document.getElementById('loading');overlay.classList.add('live');
 const prevVisible=root.visible;root.visible=true;root.position.set(.55,0,0);root.rotation.set(0,-.08,0);avatar.arrival();root.userData.studio=1;
 const orbit=new OrbitControls(camera,renderer.domElement);orbit.enabled=false;orbit.enableDamping=true;orbit.enablePan=false;orbit.minDistance=3.2;orbit.maxDistance=12;orbit.maxPolarAngle=1.52;
 orbit.addEventListener('start',()=>{dragging=true;orbit.autoRotate=false;clearTimeout(resumeTimer)});
 orbit.addEventListener('end',()=>{dragging=false;clearTimeout(resumeTimer);resumeTimer=setTimeout(()=>{if(study&&!dragging&&!reduced)orbit.autoRotate=true},3500)});
 let stopped=false,request,last=0,time=0,study=null,previewLift=0;
 const leaveStudy=()=>{if(!study)return;study.remove();study=null;orbit.enabled=false;orbit.autoRotate=false;clearTimeout(resumeTimer);studyKit.visible=false;gold.intensity=0;studyAge=0;if(vignette)vignette.visible=true;scene.background.set(0x171b1d);scene.fog.color.set(0x171b1d);scene.fog.near=12;scene.fog.far=32;overlay.classList.remove('arrival-study');document.getElementById('edition-view').focus();};
 const esc=e=>{if(study&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();leaveStudy()}};addEventListener('keydown',esc,true);
 const render=stamp=>{
  if(stopped)return;request=requestAnimationFrame(render);
  if(stamp-last<1000/30||document.hidden||document.getElementById('wardrobe-frame')||(!study&&overlay.classList.contains('has-cinematic')))return;
  const dt=Math.min(.05,last?(stamp-last)/1000:.033);last=stamp;time+=dt;
  const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();
  const wide=w>800;if(!study){camera.position.set(.25,1.43,wide?8.4:10.5);camera.lookAt(wide?-.72:.3,1.42,0);}
  const selected=study?.querySelector('select').value||'idle',flight=['hover','glide','dive'].includes(selected)?selected:null;
  const previousLift=previewLift;previewLift=T.MathUtils.damp(previewLift,flight?1.6:0,5,dt);root.position.y=previewLift;if(study){camera.position.y+=previewLift-previousLift;orbit.target.y+=previewLift-previousLift;}root.rotation.y=study?0:-.08+(reduced?0:.08*Math.sin(time*.17));avatar.pose(dt,{showcase:selected==='idle',weapon:selected==='aim'?'pistol':'knife',aim:selected==='aim',flight,grounded:!flight,speed:selected==='walk'?1.7:selected==='run'?5:selected==='glide'?14:selected==='dive'?24:0,strike:selected==='strike'?{type:'knife',side:-1,age:time%1.4}:null});
  if(study){studyAge+=dt;const k=Math.min(1,studyAge/2.2),ease=1-Math.pow(1-k,3);
   if(!dragging&&studyAge<2.2){_d.copy(camera.position).sub(orbit.target);camera.position.copy(orbit.target).addScaledVector(_d,(11.4-(11.4-8.4)*ease)*Math.min(1.9,Math.max(1,.75/camera.aspect))/Math.max(.001,_d.length()))}
   _h.copy(orbit.target).sub(camera.position);_h.y=0;_h.normalize();
   for(let i=0;i<moteN;i++){const a=moteSeed[i*3]+time*.04*(.4+moteSeed[i*3+2]),r=moteSeed[i*3+1];motePos[i*3]=.55+Math.cos(a)*r;motePos[i*3+2]=Math.sin(a)*r-1.5;motePos[i*3+1]=(motePos[i*3+1]+dt*(.12+moteSeed[i*3+2]*.22))%7.5}moteGeo.attributes.position.needsUpdate=true;motes.material.opacity=.7*ease;
   rays.children.forEach(m=>{m.material.opacity=ease*(.075+.035*Math.sin(time*.5+m.userData.k*1.7))});pool.material.opacity=.5*ease*(.92+.08*Math.sin(time*1.1));
   halo.position.copy(orbit.target).addScaledVector(_h,2.4);halo.position.y=orbit.target.y+.8;halo.material.opacity=.62*ease*(.9+.1*Math.sin(time*1.4));
   gold.position.copy(orbit.target).addScaledVector(_h,4);gold.position.y=orbit.target.y+2.8;gold.intensity=1.6*ease;
   orbit.update();}
  renderer.info.reset();renderer.render(scene,camera);
 };
 request=requestAnimationFrame(render);
 const close=()=>{stopped=true;cancelAnimationFrame(request);leaveStudy();removeEventListener('keydown',esc,true);orbit.dispose();if(worldControls)worldControls.enabled=previousControls;root.removeFromParent();if(parent)parent.add(root);root.position.copy(position);root.rotation.copy(rotation);root.visible=prevVisible;root.userData.studio=0;floor.geometry.dispose();floor.material.dispose();clearTimeout(resumeTimer);studyKit.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});overlay.classList.remove('live');};
 close.study=()=>{if(study)return;study=document.createElement('section');study.id='arrival-study';study.setAttribute('aria-label','角色图鉴');study.innerHTML='<header><div><small>HUNYUAN · '+root.userData.artRevision+' · '+root.userData.rigRevision+'</small><h2>Archangel</h2></div><button type="button">返回</button></header><footer><span>拖动旋转 · 滚轮缩放 · Esc 返回</span><select aria-label="图鉴动作"><option value="idle">展翼</option><option value="walk">悬浮滑移</option><option value="run">疾速滑移</option><option value="hover">悬停</option><option value="glide">滑翔</option><option value="dive">俯冲</option><option value="strike">挥剑</option><option value="aim">瞄准</option></select></footer>';overlay.append(study);overlay.classList.add('arrival-study');study.querySelector('button').onclick=leaveStudy;study.querySelector('button').focus();camera.position.set(.55,1.7,8.4);orbit.target.set(.55,1.3,0);orbit.enabled=true;studyKit.visible=true;if(vignette)vignette.visible=false;scene.background.set(0x03060a);scene.fog.color.set(0x0a0e12);scene.fog.near=6;scene.fog.far=22;studyAge=0;dragging=false;orbit.autoRotateSpeed=1.5;orbit.maxDistance=24;orbit.autoRotate=!reduced;orbit.update();};
 return close;
}
