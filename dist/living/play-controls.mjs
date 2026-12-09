const ranges={horizontal:[.1,3,1,.1],vertical:[.1,3,1,.1],aim:[.1,3,.7,.1],firstFov:[50,98,75,1],thirdFov:[50,98,70,1],distance:[2.5,8,5.3,.1],shake:[0,1,.55,.05],tapMs:[140,400,210,10],dragPixels:[3,15,6,1]};
const labels={horizontal:'水平灵敏度',vertical:'垂直灵敏度',aim:'瞄准灵敏度',firstFov:'第一人称视野',thirdFov:'第三人称视野',distance:'跟随距离',shake:'步行镜头起伏',tapMs:'轻按时限（毫秒）',dragPixels:'拖动阈值（像素）'};
export function readControls(storage){let src={};try{src=JSON.parse(storage.getItem('strand-camera-v07')||'{}')||{}}catch{}const data={};for(const [k,[min,max,def]] of Object.entries(ranges))data[k]=Number.isFinite(src[k])?Math.min(max,Math.max(min,src[k])):def;data.invert=src.invert===true;data.left=src.left===true;return data}
export function inputContext(L){if(!L||document.querySelector('#loading')||document.querySelector('#wardrobe-frame')||L.panel&&!L.panel.hidden||L.experience?.menuOpen)return 'PAUSED';if(document.querySelector('#room-dialog')?.open)return 'DIALOGUE';if(document.body.classList.contains('ex-map-open'))return 'MAP';if(L.experience?.wheelOpen)return 'WEAPON_WHEEL';if(L.experience?.sidebarOpen)return 'WEAPON_SIDEBAR';if(L.photo&&!L.photoActor)return 'PHOTO';if(L.paused)return 'PAUSED';if(L.interiors?.active)return 'INTERIOR';if(L.drive.getMode()==='walk')return L.aiming?'AIMING':'ON_FOOT';return L.drive.getMode()==='strand'||L.drive.getMode()==='drive'?'DRIVING':'OBSERVE'}
export function installControls(L,kb,getPlayer,canvas,attack){
 let data=readControls(localStorage);const box=document.createElement('details');box.id='controls-v07';box.innerHTML='<summary>操控 · 鼠标与镜头</summary>'+Object.entries(ranges).map(([k,[a,b,_,s]])=>'<label>'+labels[k]+' <output></output><input data-key="'+k+'" type="range" min="'+a+'" max="'+b+'" step="'+s+'"></label>').join('')+'<label><input data-key="invert" type="checkbox">反转垂直方向</label><label><input data-key="left" type="checkbox">左肩瞄准</label><button type="button" data-reset>恢复镜头默认值</button>';document.querySelector('#ex-menu .ex-menu-actions').after(box);
 function apply(){L.cameraPrefs=data;kb.cameraPrefs=data;const p=getPlayer();if(p?.view)p.view.distance=data.distance;for(const el of box.querySelectorAll('input')){const k=el.dataset.key;if(el.type==='checkbox')el.checked=data[k];else{el.value=data[k];el.previousElementSibling.value=data[k]}}}
 function save(){try{localStorage.setItem('strand-camera-v07',JSON.stringify(data))}catch{}apply()}
 box.oninput=e=>{const k=e.target.dataset.key;if(k){data[k]=e.target.type==='checkbox'?e.target.checked:+e.target.value;save()}};box.querySelector('[data-reset]').onclick=()=>{data=readControls({getItem:()=>null});save()};apply();
 let pending=null;
 const reset=()=>{pending=null;L.aiming=false;L.triggerHeld=false;L.chargeStarted=null;L.charge=0;canvas.classList.remove('aiming');document.body.classList.remove('is-aiming')};
 const ready=()=>['ON_FOOT','AIMING'].includes(inputContext(L))&&L.inventory.alive;
 const melee=()=>['fists','knife','dagger'].includes(L.inventory.current);
 canvas.addEventListener('mousedown',e=>{
   if(!ready())return;
   if(e.button===2){
     if(melee()){L.chargeStarted=performance.now();L.charge=0;}
     else{pending=null;L.triggerHeld=false;L.aiming=!L.aiming;document.body.classList.toggle('is-aiming',L.aiming);}
   }
   if(e.button===0){
     if(L.aiming&&!melee()){L.triggerHeld=L.inventory.current==='smg';attack();return;}
     pending={started:performance.now(),distance:0,weapon:L.inventory.current};
   }
 });
 addEventListener('mousemove',e=>{if(pending)pending.distance+=Math.hypot(e.movementX,e.movementY)});
 addEventListener('mouseup',e=>{
   if(e.button===0){
     L.triggerHeld=false;const tap=pending;pending=null;
     if(tap&&ready()&&tap.weapon===L.inventory.current&&tap.distance<data.dragPixels&&performance.now()-tap.started<=data.tapMs)attack();
   }
   if(e.button===2&&L.chargeStarted!=null){
     const amount=Math.min(1,(performance.now()-L.chargeStarted)/1100);
     L.chargeStarted=null;L.charge=0;
     if(ready()&&melee())attack(amount);
   }
 });
 addEventListener('blur',reset);document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==canvas)reset()});
 L.W.onUpdate(()=>{
   if(!ready()){if(pending||L.aiming||L.triggerHeld||L.chargeStarted!=null)reset();return;}
   if(L.chargeStarted!=null)L.charge=Math.min(1,(performance.now()-L.chargeStarted)/1100);
   L.combatContext=L.chargeStarted!=null?'MELEE_CHARGING':melee()?'MELEE_EQUIPPED':L.aiming?'FIREARM_ADS':'FIREARM_HIP';
 });
 let nextScroll=0;
 const slots=['fists','knife','pistol','smg','shotgun','grenade','dagger'];
 canvas.addEventListener('wheel',e=>{
   if(!ready()||!e.deltaY)return;e.preventDefault();
   if(e.shiftKey){data.distance=Math.min(8,Math.max(2.5,data.distance+Math.sign(e.deltaY)*.3));save();return;}
   if(performance.now()<nextScroll)return;nextScroll=performance.now()+145;
   reset();const i=slots.indexOf(L.inventory.current);L.inventory.equip(slots[(i+Math.sign(e.deltaY)+slots.length)%slots.length]);
 },{passive:false});
 L.cameraPrefs=data;L.context=()=>inputContext(L);L.resetAim=reset;
}
