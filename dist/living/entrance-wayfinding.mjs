import * as T from 'three';
import {entryInfo} from './entrance-catalog.mjs?v=0959';
const lang=()=>globalThis.GtaPresentation?.language==='en'?'en':'zh';
const text=(zh,en)=>lang()==='en'?en:zh;
export class EntranceWayfinding{
 constructor(interiors){
  this.I=interiors;this.items=[];this.time=0;this.age=0;this.point=new T.Vector3();this.forward=new T.Vector3();this.delta=new T.Vector3();
  const el=this.el=document.createElement('div');el.id='entrance-labels';el.dataset.noI18n='';document.body.append(el);
  const exit=this.exit=document.createElement('button');exit.id='interior-exit';exit.type='button';exit.hidden=true;exit.dataset.noI18n='';exit.onclick=()=>interiors.exit();document.body.append(exit);
  const shortcut=this.shortcut=document.createElement('button');shortcut.id='interior-shortcut';shortcut.type='button';shortcut.dataset.noI18n='';shortcut.hidden=true;shortcut.onclick=()=>{const L=this.I.W.living;L.experience.menu(false);L.gps.openInteriors()};document.body.append(shortcut);
  addEventListener('gta-ui-language',()=>this.refresh());
 }
 add(room){const button=document.createElement('button');button.type='button';button.className='entrance-label';button.innerHTML='<small></small><b></b><span></span>';button.hidden=true;
  button.onclick=()=>{const L=this.I.W.living,p=this.I.bridge.position(),near=Math.hypot(room.door.x-p.x,room.door.z-p.z)<=3.2;
   if(near&&this.I.bridge.getMode()==='walk'&&!window.game?.player?.flight&&!L.photo&&!L.paused)this.I.enter(room);
   else L.gps?.navigateInterior(room.id);
  };this.el.append(button);this.items.push({room,button,near:false});this.refresh();
 }
 refresh(){const item=document.querySelector('#ex-menu [data-action="interiors"]');if(item){item.dataset.uiEn='Interior entrances · '+this.items.length;item.dataset.uiZh='室内入口 · '+this.items.length+' 处';item.textContent=text(item.dataset.uiZh,item.dataset.uiEn)}this.shortcut.textContent='⌑ '+text('室内入口','Enterable interiors')+' · '+this.items.length;this.shortcut.title=text('查看可进入的建筑并导航至金色门口','Find enterable buildings and navigate to their gold doorways');for(const {room,button}of this.items){const info=entryInfo(room,lang());button.querySelector('small').textContent=text('可进入 · 室内','ENTERABLE · INTERIOR');button.querySelector('b').textContent=info.name;button.setAttribute('aria-label',info.name+' · '+text('进入或导航至入口','Enter or navigate to entrance'));}}
 update(dt){const I=this.I,L=I.W.living;this.age+=dt;const sync=this.age>=.2;if(sync)this.age=0;
  const active=!!I.active;this.exit.hidden=!active||L.photo||I.dialog.open;
  this.shortcut.hidden=active||!this.items.length||!!document.getElementById('loading')||L.photo||L.paused||document.body.classList.contains('ex-map-open')||document.body.classList.contains('hidden-ui');
  if(active){if(sync)this.exit.textContent=this.exit.hasAttribute('data-compact')?text('返回街道','Exit venue'):'↩ '+text('返回街道','Return to street')+' · '+entryInfo(I.active,lang()).name;for(const it of this.items)it.button.hidden=true;return;}
  const p=I.bridge.position(),cam=I.W.camera,blocked=!!document.getElementById('loading')||L.photo||L.paused||document.body.classList.contains('ex-map-open')||document.body.classList.contains('hidden-ui');
  cam.getWorldDirection(this.forward);
  for(const item of this.items){const {room,button}=item,d=Math.hypot(p.x-room.door.x,p.z-room.door.z),visible=!blocked&&d<65;
   room.entrancePortal?.update(dt,{visible:visible||L.photo,near:d<4});
   if(!visible){button.hidden=true;continue;}
   this.point.set(room.door.x,3.7,room.door.z);this.delta.copy(this.point).sub(cam.position);
   if(this.delta.dot(this.forward)<=0){button.hidden=true;continue;}
   this.point.project(cam);if(Math.abs(this.point.x)>.90||Math.abs(this.point.y)>.84||this.point.z>1){button.hidden=true;continue;}
   const canEnter=d<=3.2&&I.bridge.getMode()==='walk'&&!window.game?.player?.flight;
   if(sync){item.occluded=d>4&&typeof I.W.raycast==='function'&&I.W.raycast(cam.position.x,cam.position.z,room.door.x,room.door.z)<Math.hypot(cam.position.x-room.door.x,cam.position.z-room.door.z)-1.4;
    button.querySelector('span').textContent=canEnter?text('E / 点击进入','E / Tap to enter'):Math.ceil(d)+' m · '+text('导航至入口','Navigate to entrance');button.classList.toggle('is-near',canEnter);}
   if(item.occluded){button.hidden=true;continue;}
   button.hidden=false;button.style.transform=`translate(-50%,-100%) translate(${(this.point.x*.5+.5)*innerWidth}px,${(-this.point.y*.5+.5)*innerHeight}px)`;
  }
 }
}
