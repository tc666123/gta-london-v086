import * as THREE from 'three';
import {updateSaloon,saloons} from './vehicle.mjs?v=0940';
import {CityAudio} from './audio.mjs?v=0950';

import {addStreetDetails} from './details.mjs';
import {WeatherSchedule} from './world-state.mjs?v=0950';
import {ExperienceUI} from './experience-ui.mjs?v=0959';
import {buildFacadeRelief} from './architecture.mjs?v=0959';
export const PHOTO_PLACES=[
  {name:'Strand · 国王学院',lat:51.5115,lon:-0.1160,offset:[70,55,90]},
  {name:'Somerset House · 萨默塞特宫',lat:51.5110775,lon:-0.1171475,offset:[-28,60,-68]},
  {name:'Bush House · 布什大楼',lat:51.513073,lon:-0.117364,offset:[-25,18,-68]},
  {name:'Trafalgar Square · 特拉法加广场',lat:51.508,lon:-0.1281,offset:[90,70,100]},
  {name:'Big Ben · 大本钟',lat:51.5007,lon:-0.1246,offset:[89,65,-75]},
  {name:'Royal Courts · 皇家司法院',lat:51.5134735,lon:-0.1135462,offset:[-18,30,58]},
];
const labels={cloudy:'多云 / Cloudy',lightRain:'小雨 / Light rain',clearing:'雨后放晴 / Clearing',clear:'晴天 / Clear',overcast:'阴天 / Overcast',drizzle:'毛毛雨 / Drizzle',rain:'降雨 / Rain',storm:'暴雨 / Storm',fog:'雾 / Fog'};
export class LivingLondon{
  constructor(W,state,bridge){
    this.W=W;this.state=state;this.bridge=bridge;this.photo=false;this.comfort=true;this.fps=0;this.frameTimes=[];this.elapsed=0;this.ticks=0;
    this.audio=new CityAudio(W);this.details=addStreetDetails(W,bridge);this.facades=buildFacadeRelief(W,bridge.buildings);this.schedule=new WeatherSchedule();this.makeUI();this.experience=new ExperienceUI(W,bridge.inventory);this.installInput();document.body.classList.add('ll-immersive');
  }
  makeUI(){
    const button=document.createElement('button');button.id='ll-open';button.textContent='环境 / 摄影';button.setAttribute('aria-expanded','false');document.body.append(button);
    const panel=this.panel=document.createElement('aside');panel.id='ll-panel';panel.hidden=true;panel.setAttribute('aria-label','GTA London environment and photography');
    panel.innerHTML=`<header><h2>GTA London</h2><button id="ll-close" aria-label="关闭面板">×</button></header>
      <div class="ll-note">STRAND · 51.5115° N · 0.1160° W<br>探索真实街道，观察时间和天气。</div>
      <h3>日期与环境 / Environment</h3>
      <label>日期 / Date <input id="ll-date" type="date" value="${this.state.date}"></label>
      <label>时间 / Time · UTC <input id="ll-time" type="range" min="0" max="23.99" step="0.01" value="${this.state.hours}"></label>
      <div class="ll-two"><label>时间流速 <select id="ll-speed"><option value="16" selected>90 分钟 / 昼夜</option><option value="24">60 分钟 / 昼夜</option><option value="12">120 分钟 / 昼夜</option><option value="1">真实伦敦时间</option></select></label><label>时钟 <button id="ll-play">开始时间</button></label></div>
      <label>天气 / Weather <select id="ll-weather">${Object.entries(labels).map(([k,v])=>`<option value="${k}" ${k===this.state.weather?'selected':''}>${v}</option>`).join('')}</select></label>
      <label><input id="ll-auto-weather" type="checkbox" checked> 自然天气演变（每 3–5 分钟决策）</label>
      <div class="ll-two"><label>雨量 <input id="ll-rain" type="range" min="0" max="1" step="0.01" value="${this.state.rain}"></label><label>云量 <input id="ll-cloud" type="range" min="0" max="1" step="0.01" value="${this.state.cloud}"></label></div>
      <label>风速 / Wind · m/s <input id="ll-wind" type="range" min="0" max="30" step="0.5" value="${this.state.wind}"></label>
      <output id="ll-status" aria-live="off"></output>
      <h3>摄影 / Photography</h3>
      <button id="ll-photo">进入摄影模式 · F8</button><button id="ll-capture">保存 PNG</button>
      <label>固定验收地点 <select id="ll-place"><option value="">选择地点…</option>${PHOTO_PLACES.map((p,i)=>`<option value="${i}">${p.name}</option>`).join('')}</select></label>
      <button id="ll-save-pose">记住镜头</button><button id="ll-restore-pose">恢复镜头</button>
      <label>视野 / Field of view <input id="ll-fov" type="range" min="25" max="95" step="1" value="58"></label>
      <label><input id="ll-dof" type="checkbox"> 景深 / Depth of field</label>
      <div class="ll-two"><label>对焦距离 · m <input id="ll-focus" type="range" min="1" max="250" step="1" value="25"></label><label>虚化强度 <input id="ll-aperture" type="range" min="0" max="0.0003" step="0.00001" value="0.00008"></label></div>
      <label><input id="ll-clean" type="checkbox"> 隐藏游戏界面 / Clean frame</label>
      <div class="ll-note">摄影时暂停玩法与环境。拖动旋转、右键平移、滚轮推拉；F8 返回。截图自动隐藏界面，位置与天气写入附带 JSON。</div>
      <button id="ll-terrain">查看 EA 实测地形</button><h3>画质与舒适性 / Display</h3>
      <label>画质 <select id="ll-quality"><option value="low">流畅 / Low</option><option value="mid" selected>均衡 / Balanced</option><option value="high">精细 / High</option><option value="cinematic">电影 / Cinematic</option></select></label>
      <label>分辨率比例 <input id="ll-resolution" type="range" min="0.5" max="1.5" step="0.25" value="1"></label>
      <label>城市环境音量 <input id="ll-volume" type="range" min="0" max="1" step="0.05" value="0.35"></label>
      <label><input id="ll-comfort" type="checkbox" checked> 减少驾驶镜头晃动</label>
      <label><input id="ll-original-ui" type="checkbox"> 显示原版完整面板与地名标签</label>
      <div class="ll-note">交通、任务、步行、分屏与手机控制沿用原游戏。日期使用 UTC；夏令时伦敦当地时间为 UTC+1。<br>地图 © OpenStreetMap contributors · ODbL</div>`;
    document.body.append(panel);const strip=this.strip=document.createElement('div');strip.id='ll-photo-strip';strip.hidden=true;strip.textContent='摄影模式 · 世界已暂停 / PHOTO MODE · F8 返回';const leave=document.createElement('button');leave.type='button';leave.textContent='退出 / Exit';leave.style.cssText='margin-left:12px;padding:5px 12px;min-height:32px;pointer-events:auto;cursor:pointer;background:#1d3a46;color:#f1ead6;border:1px solid #9fb5bb;border-radius:4px;font:inherit';leave.onclick=()=>this.togglePhoto();strip.append(leave);document.body.append(strip);
    const el=id=>panel.querySelector('#ll-'+id);this.el=el;
    button.onclick=()=>{panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));this.bridge.clearInput();document.exitPointerLock?.();};el('close').onclick=()=>{panel.hidden=true;button.setAttribute('aria-expanded','false');button.focus()};
    const clock=()=>{const c=this.bridge.getClock();this.bridge.setClock(el('date').value,+el('time').value,c.playing,+el('speed').value/60);};
    el('date').onchange=()=>{try{clock();el('date').setCustomValidity('')}catch{el('date').setCustomValidity('请输入有效日期');el('date').reportValidity();}};el('time').oninput=clock;el('speed').onchange=()=>{this.state.realTime=el('speed').value==='1';clock();};
    el('play').onclick=()=>{const c=this.bridge.getClock();this.bridge.setClock(this.state.date,this.state.hours,!c.playing,c.speed);};
    el('weather').onchange=()=>{el('auto-weather').checked=false;this.state.setWeather(el('weather').value,{},this.photo);this.weatherCue=this.photo?0:5;for(const k of ['rain','cloud','wind'])el(k).value=this.state.target[k];if(this.photo)this.bridge.refreshLight();};
    for(const k of ['rain','cloud','wind'])el(k).oninput=()=>{this.state.setWeather(this.state.weather,{...this.state.target,[k]:+el(k).value},this.photo);if(this.photo)this.bridge.refreshLight();};
    el('terrain').onclick=()=>{this.interiors?.exit();this.terrainInspector?.open()};el('photo').onclick=()=>this.togglePhoto();el('capture').onclick=()=>this.capture();el('place').onchange=()=>{this.interiors?.exit();if(el('place').value==='')return;if(!this.photo)this.togglePhoto();const p=PHOTO_PLACES[+el('place').value];this.bridge.setFocus(p.lat,p.lon,p.offset);};
    el('save-pose').onclick=()=>{this.savedPose=this.pose();try{localStorage.setItem('livingLondonPose',JSON.stringify(this.savedPose))}catch{};};
    el('restore-pose').onclick=()=>{try{const pose=this.savedPose||JSON.parse(localStorage.getItem('livingLondonPose'));if(pose){if(!this.photo)this.togglePhoto();this.restorePose(pose)}}catch{}};
    el('fov').oninput=()=>{this.W.camera.fov=+el('fov').value;this.W.camera.updateProjectionMatrix()};
    el('dof').onchange=()=>this.bridge.dof.enabled=this.photo&&el('dof').checked;
    el('focus').oninput=()=>this.bridge.dof.uniforms.focus.value=+el('focus').value;
    el('aperture').oninput=()=>this.bridge.dof.uniforms.aperture.value=+el('aperture').value;
    el('clean').onchange=()=>document.body.classList.toggle('ll-clean',el('clean').checked);
    el('quality').onchange=()=>{this.resolutionOverride=null;this.bridge.setQuality(el('quality').value);el('resolution').value=this.W.renderer.getPixelRatio();};
    el('resolution').oninput=()=>{const r=+el('resolution').value;this.resolutionOverride=r;this.W.renderer.setPixelRatio(r);this.bridge.composer.setPixelRatio(r);dispatchEvent(new Event('resize'));};
    el('volume').oninput=()=>{this.audio.volume=+el('volume').value;this.audio.start()};el('comfort').onchange=()=>this.comfort=el('comfort').checked;
    el('original-ui').onchange=()=>document.body.classList.toggle('ll-immersive',!el('original-ui').checked);
  }
  installInput(){
    const photoControl=target=>!!target?.closest?.('.pm-ui,.pm-live,.pm-stage,.pm-album,.pm-download,#ll-photo-strip,#cp-framing,#ce-workbench,#cp-dialog');
    // Capture before original bubble listeners. Text inputs cannot drive cars.
    for(const type of ['keydown','keyup'])addEventListener(type,e=>{
      if(e.code==='F8'&&type==='keydown'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();this.togglePhoto();return}
      if(this.photo&&(photoControl(e.target)||['F2','F9','F10'].includes(e.code)||e.code==='Escape'&&(this.album?.open||this.album?.stage?.hidden===false))){this.bridge.clearInput();return;}
      const typing=/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||this.panel.contains(e.target);
      if(typing||(this.photo&&!this.photoActor)){this.bridge.clearInput();e.stopImmediatePropagation();}
    },true);
    this.panel.addEventListener('pointerdown',()=>this.bridge.clearInput());
    this.panel.addEventListener('focusin',()=>this.bridge.clearInput());
    for(const type of ['click','pointerdown','input','change'])addEventListener(type,e=>{
      if(this.photo&&!this.photoActor&&!photoControl(e.target)&&!this.terrainInspector?.panel.contains(e.target)&&!this.panel.contains(e.target)&&e.target.id!=='ll-open'&&!this.W.renderer.domElement.contains(e.target)){
        e.preventDefault();e.stopImmediatePropagation();
      }
    },true);
  }
  pose(){return {position:this.W.camera.position.toArray(),quaternion:this.W.camera.quaternion.toArray(),target:this.bridge.controls.target.toArray(),fov:this.W.camera.fov}}
  restorePose(p){this.W.camera.position.fromArray(p.position);this.W.camera.quaternion.fromArray(p.quaternion);this.W.camera.fov=p.fov;this.W.camera.updateProjectionMatrix();this.bridge.controls.target.fromArray(p.target);this.bridge.controls.update();}
  togglePhoto(){
    if(this.terrainInspector?.active){this.terrainInspector.active=false;this.terrainInspector.panel.hidden=true;document.body.classList.remove('terrain-inspect');}
    const c=this.bridge.controls;this.bridge.clearInput();document.exitPointerLock?.();
    if(!this.photo){
      this.returnPose=this.pose();this.returnControls=c.enabled;this.returnClock=this.bridge.getClock();this.returnRealTime=this.state.realTime;this.state.realTime=false;this.photo=true;c.enabled=true;
      if(this.photoCamera)this.photoCamera.enter();else{const direction=new THREE.Vector3();this.W.camera.getWorldDirection(direction);c.target.copy(this.W.camera.position).addScaledVector(direction,25);c.update();}
    }else{this.setPhotoActor?.(false);this.photoCamera?.exit();this.photo=false;this.state.realTime=this.returnRealTime;this.restorePose(this.returnPose);c.enabled=this.returnControls;this.bridge.setClock(this.state.date,this.state.hours,this.returnClock.playing,this.returnClock.speed);}
    this.el('photo').textContent=this.photo?'返回游戏 · F8':'进入摄影模式 · F8';this.strip.hidden=!this.photo;
    this.bridge.dof.enabled=this.photo&&this.el('dof').checked;
    window.dispatchEvent(new CustomEvent('gta-photo',{detail:{on:this.photo}}));
  }
  async capture(){
    const wasHidden=document.body.classList.contains('hidden-ui');
    document.body.classList.add('ll-hide-tools','hidden-ui');
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const download=(url,name)=>{const a=document.createElement('a');a.className='pm-download';a.href=url;a.download=name;a.click()};
    try{
      const name='living-london-'+this.state.date+'-'+this.state.hours.toFixed(2);
      const blob=await this.W.captureFrame(canvas=>new Promise(r=>canvas.toBlob(r,'image/png')));
      if(!blob)throw new Error('Screenshot unavailable');const url=URL.createObjectURL(blob);download(url,name+'.png');setTimeout(()=>URL.revokeObjectURL(url),10000);
      this.onPhotograph?.();
      this.lastCapture={pose:this.pose(),environment:this.state.snapshot(),quality:{pixelRatio:this.W.renderer.getPixelRatio()},timestamp:new Date().toISOString()};
      const meta=URL.createObjectURL(new Blob([JSON.stringify(this.lastCapture,null,2)],{type:'application/json'}));download(meta,name+'.json');setTimeout(()=>URL.revokeObjectURL(meta),10000);
    }finally{document.body.classList.remove('ll-hide-tools');if(!wasHidden)document.body.classList.remove('hidden-ui');}
  }
  update(dt,elapsed){
    // A deliberate sky selection settles over a few seconds. Automatic fronts
    // retain the original, much slower transition and the wet road history.
    if(this.weatherCue>0&&!this.paused){
      this.weatherCue=Math.max(0,this.weatherCue-dt);
      const mix=1-Math.exp(-dt);
      for(const key of ['cloud','wind','rain','mist'])this.state[key]+=(this.state.target[key]-this.state[key])*mix;
    }
    this.experience.update(dt);this.progressAge=(this.progressAge||0)+dt;
    if(this.progressAge>3){this.progressAge=0;this.saveProgress?.();}
    if(this.progress?.driving?.state==='active'&&!this.photo&&!this.paused){const pos=this.drive.getMode()==='strand'?this.drive.car.position:this.W.player.group?.position;const moving=['strand','drive'].includes(this.drive.getMode());const d=moving&&pos&&this.lastChallengePos?Math.hypot(pos.x-this.lastChallengePos.x,pos.z-this.lastChallengePos.z):0;const crashed=this.challengeCrashed||this.inventory.health<this.challengeHealth||this.crimes.stars>this.challengeStars;if(this.progress.drive(dt,d,crashed)){this.bridge.reward?.(10);this.saveProgress?.();}this.lastChallengePos=pos?{x:pos.x,z:pos.z}:null;this.challengeHealth=this.inventory.health;this.challengeCrashed=false;}
if(!this.photo&&!this.paused&&this.el('auto-weather').checked){const next=this.schedule.update(dt,this.state.weather);if(next){this.state.setWeather(next);this.el('weather').value=next;}}
    this.elapsed+=elapsed;this.ticks++;this.frameTimes.push(elapsed*1000);if(this.frameTimes.length>300)this.frameTimes.shift();
    if(this.elapsed>0.5){this.fps=this.ticks/this.elapsed;this.elapsed=0;this.ticks=0;
      const h=this.state.hours;this.el('status').textContent=`${this.state.date} · ${String(Math.floor(h)).padStart(2,'0')}:${String(Math.floor(h%1*60)).padStart(2,'0')} UTC\n太阳 ${this.state.solar.altitude.toFixed(1)}° · 湿度 ${Math.round(this.state.wetness*100)}% · 积水 ${Math.round(this.state.puddles*100)}%\n${this.fps.toFixed(1)} FPS · ${this.W.renderer.info.render.calls} draw calls`;
      if(document.activeElement!==this.el('time'))this.el('time').value=h;if(document.activeElement!==this.el('date'))this.el('date').value=this.state.date;
      this.el('play').textContent=this.bridge.getClock().playing?'暂停时间':'开始时间';
    }
    this.audio.update(dt,this.state,this.bridge.getCabin());

    this.simTime=(this.simTime||0)+((this.photo&&!this.photoActor)||this.paused?0:dt);
    for(const o of saloons)if(o.visible&&o.parent){const own=this.drive?.car?.mesh===o;updateSaloon(o,this.state,this.simTime,own?(this.drive.car._lastSteer||0):0,own&&this.drive.car.braking);}
    this.details.group.visible=this.W.camera.position.y<450;
  }
}
