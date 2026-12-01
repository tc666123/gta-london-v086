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
 // An authored title vignette, using the actual Somerset game asset. Shared
 // meshes/maps avoid a second download; this is not a geographical screenshot.
 if(backdrop){const building=(backdrop.levels?.[0]?.object||backdrop).clone(true);building.position.set(0,0,0);building.rotation.set(0,0,0);const b=new T.Box3().setFromObject(building),center=b.getCenter(new T.Vector3()),scale=.45;building.scale.multiplyScalar(scale);building.position.set(1-center.x*scale,-b.min.y*scale,-10-center.z*scale);building.name='Somerset title vignette';scene.add(building);}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const overlay=document.getElementById('loading');overlay.classList.add('live');
 const prevVisible=root.visible;root.visible=true;root.position.set(.55,0,0);root.rotation.set(0,-.08,0);avatar.arrival();
 const orbit=new OrbitControls(camera,renderer.domElement);orbit.enabled=false;orbit.enableDamping=true;orbit.enablePan=false;orbit.minDistance=3.2;orbit.maxDistance=12;orbit.maxPolarAngle=1.52;
 let stopped=false,request,last=0,time=0,study=null,previewLift=0;
 const leaveStudy=()=>{if(!study)return;study.remove();study=null;orbit.enabled=false;overlay.classList.remove('arrival-study');document.getElementById('edition-view').focus();};
 const esc=e=>{if(study&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();leaveStudy()}};addEventListener('keydown',esc,true);
 const render=stamp=>{
  if(stopped)return;request=requestAnimationFrame(render);
  if(stamp-last<1000/30||document.hidden||document.getElementById('wardrobe-frame')||(!study&&overlay.classList.contains('has-cinematic')))return;
  const dt=Math.min(.05,last?(stamp-last)/1000:.033);last=stamp;time+=dt;
  const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();
  const wide=w>800;if(!study){camera.position.set(.25,1.43,wide?8.4:10.5);camera.lookAt(wide?-.72:.3,1.42,0);}
  const selected=study?.querySelector('select').value||'idle',flight=['hover','glide','dive'].includes(selected)?selected:null;
  const previousLift=previewLift;previewLift=T.MathUtils.damp(previewLift,flight?1.6:0,5,dt);root.position.y=previewLift;if(study){camera.position.y+=previewLift-previousLift;orbit.target.y+=previewLift-previousLift;}root.rotation.y=study?0:-.08+(reduced?0:.08*Math.sin(time*.17));avatar.pose(dt,{showcase:selected==='idle',weapon:selected==='aim'?'pistol':'knife',aim:selected==='aim',flight,grounded:!flight,speed:selected==='walk'?1.7:selected==='run'?5:selected==='glide'?14:selected==='dive'?24:0,strike:selected==='strike'?{type:'knife',side:-1,age:time%1.4}:null});
  if(study)orbit.update();
  renderer.info.reset();renderer.render(scene,camera);
 };
 request=requestAnimationFrame(render);
 const close=()=>{stopped=true;cancelAnimationFrame(request);leaveStudy();removeEventListener('keydown',esc,true);orbit.dispose();if(worldControls)worldControls.enabled=previousControls;root.removeFromParent();if(parent)parent.add(root);root.position.copy(position);root.rotation.copy(rotation);root.visible=prevVisible;floor.geometry.dispose();floor.material.dispose();overlay.classList.remove('live');};
 close.study=()=>{if(study)return;study=document.createElement('section');study.id='arrival-study';study.setAttribute('aria-label','角色图鉴');study.innerHTML='<header><div><small>HUNYUAN · '+root.userData.artRevision+' · '+root.userData.rigRevision+'</small><h2>Archangel</h2></div><button type="button">返回</button></header><footer><span>拖动旋转 · 滚轮缩放 · Esc 返回</span><select aria-label="图鉴动作"><option value="idle">展翼</option><option value="walk">悬浮滑移</option><option value="run">疾速滑移</option><option value="hover">悬停</option><option value="glide">滑翔</option><option value="dive">俯冲</option><option value="strike">挥剑</option><option value="aim">瞄准</option></select></footer>';overlay.append(study);overlay.classList.add('arrival-study');study.querySelector('button').onclick=leaveStudy;study.querySelector('button').focus();camera.position.set(.55,1.7,8.4);orbit.target.set(.55,1.3,0);orbit.enabled=true;orbit.update();};
 return close;
}
