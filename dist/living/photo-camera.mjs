import * as T from 'three';

const KEY='gta-photo-camera-v1';
const defaults={rotate:.65,pan:.8,zoom:.75,fov:50,roll:0,smooth:false,recordOrbit:false};
export function readPhotoSettings(value={}){
 if(!value||typeof value!=='object')value={};const data={...defaults};
 for(const [key,min,max] of [['rotate',.15,2],['pan',.15,2],['zoom',.15,2],['fov',20,95],['roll',-45,45]])if(Number.isFinite(value[key]))data[key]=T.MathUtils.clamp(value[key],min,max);
 for(const key of ['smooth','recordOrbit'])data[key]=value[key]===true;
 return data;
}
const savedKeys=['minPolarAngle','maxPolarAngle','minAzimuthAngle','maxAzimuthAngle','minDistance','maxDistance','screenSpacePanning','rotateSpeed','panSpeed','zoomSpeed','enableDamping','dampingFactor','autoRotate','autoRotateSpeed','enablePan','enableRotate','enableZoom'];
export class PhotoCamera{
 constructor(W,host){
  this.W=W;this.controls=W.living.bridge.controls;this.camera=W.camera;this.on=false;
  let saved;try{saved=JSON.parse(localStorage.getItem(KEY))}catch{}this.settings=readPhotoSettings(saved);
  this.anchor=new T.Vector3();this.offset=new T.Vector3();this.direction=new T.Vector3();this.up=new T.Vector3();this.spherical=new T.Spherical();
  this.panel=document.createElement('details');this.panel.className='pm-camera';
  this.panel.innerHTML='<summary>镜头设置 <small>CAMERA</small></summary><div class="pm-camera-body"><div class="pm-presets">'+[['front','正面'],['back','背面'],['portrait','特写'],['wide','俯瞰']].map(([id,label])=>`<button type="button" data-preset="${id}">${label}</button>`).join('')+'</div>'+[
   ['yaw','水平角度',-180,180,1],['pitch','俯仰角度',-88,88,1],['distance','镜头距离',Math.log(.5),Math.log(2000),.01],['height','焦点高度',-2,8,.05],
   ['fov','视野 FOV',20,95,1],['roll','画面倾斜',-45,45,1],['rotate','旋转灵敏度',.15,2,.05],['pan','平移灵敏度',.15,2,.05],['zoom','推拉灵敏度',.15,2,.05]
  ].map(([key,label,min,max,step])=>`<label>${label}<output data-value="${key}"></output><input aria-label="${label}" data-camera="${key}" type="range" min="${min}" max="${max}" step="${step}"></label>`).join('')+
   '<label class="pm-camera-check"><input type="checkbox" data-camera="smooth">平滑惯性</label><label class="pm-camera-check"><input type="checkbox" data-camera="recordOrbit">录像时自动环绕（操作镜头即停止）</label><div class="pm-presets"><button type="button" data-camera-save>保存机位</button><button type="button" data-camera-load>恢复机位</button><button type="button" data-camera-reset>重置镜头</button></div><p>左键环绕 · 右键平移 · 滚轮推拉<br>触屏：单指环绕，双指平移 / 缩放。角度以焦点为中心，进入与退出会恢复游戏镜头。</p></div>';
  host.append(this.panel);
  this.panel.addEventListener('input',e=>{const key=e.target.dataset.camera;if(!key)return;this.stopOrbit();
   if(key in defaults){this.settings[key]=e.target.type==='checkbox'?e.target.checked:+e.target.value;this.configure();this.persist();}
   else{this.setFraming(key,+e.target.value)}this.sync();
  });
  this.panel.querySelectorAll('[data-preset]').forEach(button=>button.onclick=()=>this.preset(button.dataset.preset));
  this.panel.querySelector('[data-camera-reset]').onclick=()=>{this.settings={...defaults};this.configure();this.persist();this.preset('back')};
  this.panel.querySelector('[data-camera-save]').onclick=()=>{try{localStorage.setItem(KEY+'-pose',JSON.stringify({position:this.camera.position.toArray(),target:this.controls.target.toArray(),settings:this.settings}));this.feedback('机位已保存')}catch{this.feedback('机位无法保存')}};
  this.panel.querySelector('[data-camera-load]').onclick=()=>{try{const pose=JSON.parse(localStorage.getItem(KEY+'-pose'));if(!pose||![...pose.position,...pose.target].every(n=>Number.isFinite(n)&&Math.abs(n)<1e6))return;this.settle();this.camera.position.fromArray(pose.position);this.controls.target.fromArray(pose.target);this.settings=readPhotoSettings(pose.settings);this.configure();this.controls.update();this.sync();this.feedback('机位已恢复')}catch{this.feedback('尚未保存机位')}};
  this.controls.addEventListener('start',()=>{if(this.on)this.stopOrbit()});
  this.controls.addEventListener('change',()=>{if(this.on&&!this.editing)this.sync()});
 }
 persist(){try{localStorage.setItem(KEY,JSON.stringify(this.settings))}catch{}}
 feedback(message){this.W.living.album?.toast(message)}
 settle(){const c=this.controls,old=c.enableDamping;c.enableDamping=false;c.autoRotate=false;c.update();c.enableDamping=old;}
 stopOrbit(){this.controls.autoRotate=false;}
 configure(){const c=this.controls,s=this.settings;
  Object.assign(c,{minPolarAngle:T.MathUtils.degToRad(2),maxPolarAngle:T.MathUtils.degToRad(178),minAzimuthAngle:-Infinity,maxAzimuthAngle:Infinity,minDistance:.5,maxDistance:2000,screenSpacePanning:true,rotateSpeed:s.rotate,panSpeed:s.pan,zoomSpeed:s.zoom,enableDamping:s.smooth,dampingFactor:.12,enablePan:true,enableRotate:true,enableZoom:true});
  this.camera.fov=s.fov;this.camera.updateProjectionMatrix();
 }
 enter(){const c=this.controls;this.before=Object.fromEntries(savedKeys.map(key=>[key,c[key]]));this.beforeUp=this.camera.up.clone();this.settle();this.on=true;this.configure();this.preset('back');}
 exit(){this.on=false;this.settle();Object.assign(this.controls,this.before);this.camera.up.copy(this.beforeUp);this.panel.open=false;}
 heroFocus(){if(this.W.living.interiors?.active){this.anchor.copy(this.W.living.interiors.p);this.anchor.y=1.25;return this.anchor;}const hero=globalThis.game?.player?.pos||this.W.living.avatar?.root?.position||this.controls.target;this.anchor.copy(hero);this.anchor.y+=1.15;return this.anchor;}
 preset(name){this.settle();this.controls.target.copy(this.heroFocus());const hero=this.W.living.avatar?.root;const yaw=hero?Math.atan2(hero.getWorldDirection(this.direction).x,this.direction.z):(globalThis.game?.player?.yaw||0);
  const presets={front:[yaw,8,5.8],back:[yaw+Math.PI,10,6.2],portrait:[yaw,4,2.5],wide:[yaw+Math.PI*.65,48,24]};const [angle,elevation,distance]=presets[name]||presets.back;
  this.spherical.set(distance,T.MathUtils.degToRad(90-elevation),angle);this.camera.position.copy(this.controls.target).add(this.offset.setFromSpherical(this.spherical));this.update(0);this.sync();
 }
 setFraming(key,value){this.settle();const c=this.controls;this.offset.copy(this.camera.position).sub(c.target);this.spherical.setFromVector3(this.offset);
  if(key==='yaw')this.spherical.theta=T.MathUtils.degToRad(value);
  if(key==='pitch')this.spherical.phi=T.MathUtils.degToRad(90-value);
  if(key==='distance')this.spherical.radius=Math.exp(value);
  if(key==='height'){const base=globalThis.game?.player?.pos?.y||0;const dy=base+value-c.target.y;c.target.y+=dy;this.camera.position.y+=dy;}
  else this.camera.position.copy(c.target).add(this.offset.setFromSpherical(this.spherical));
  this.editing=true;this.update(0);this.editing=false;
 }
 update(dt){if(!this.on)return;this.direction.copy(this.controls.target).sub(this.camera.position).normalize();this.camera.up.set(0,1,0).applyAxisAngle(this.direction,T.MathUtils.degToRad(this.settings.roll));this.controls.update(dt);}
 sync(){const c=this.controls,offset=this.offset.copy(this.camera.position).sub(c.target),spherical=this.spherical.setFromVector3(offset);
  const values={...this.settings,yaw:((T.MathUtils.radToDeg(spherical.theta)+180)%360+360)%360-180,pitch:90-T.MathUtils.radToDeg(spherical.phi),distance:Math.log(Math.max(.5,spherical.radius)),height:c.target.y-(globalThis.game?.player?.pos?.y||0)};
  for(const input of this.panel.querySelectorAll('[data-camera]')){const key=input.dataset.camera,value=values[key];if(document.activeElement!==input){if(input.type==='checkbox')input.checked=value;else input.value=value}const output=this.panel.querySelector(`[data-value="${key}"]`);if(output)output.value=key==='distance'?spherical.radius.toFixed(1)+' m':typeof value==='number'?value.toFixed(key==='rotate'||key==='pan'||key==='zoom'?2:1):value;}
 }
}
