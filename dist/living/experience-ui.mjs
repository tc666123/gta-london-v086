import * as THREE from 'three';
import {WEAPONS} from './inventory.mjs';
import {uiText} from './sacred-experience.mjs?v=0959';
import {etching} from './journeys59.mjs?v=0959';
const KEYS=new Set(['Digit1','Digit2','Digit3','Digit4','Digit5','KeyE','KeyB','KeyU','KeyJ','KeyO','KeyG','KeyP','KeyK','KeyR','F8']);
export class ExperienceUI{
 constructor(W,inventory){this.W=W;this.inventory=inventory;this.age=0;this.menuOpen=false;this.wheelOpen=false;
  const root=this.root=document.createElement('div');root.id='experience';root.innerHTML=`
  <header class="ex-brand"><b>GTA LONDON</b><span>翼临伦敦</span></header>
  <nav class="ex-tools" aria-label="游戏工具"><button data-action="main-menu" class="ex-home" aria-label="返回主菜单"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 9.5 10 3l7 6.5M5 8.5V17h4v-5h2v5h4V8.5"/></svg><span data-ui-zh="主菜单" data-ui-en="Home">主菜单</span></button><button data-action="map"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m2 4 5-2 6 2 5-2v14l-5 2-6-2-5 2V4Zm5-2v14m6-12v14"/></svg>地图 <kbd>N</kbd></button><button data-action="guide"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4C7 2 4 2 2 3v14c3-1 6-1 8 1 2-2 5-2 8-1V3c-3-1-6-1-8 1Zm0 0v14"/></svg>操作 <kbd>F1</kbd></button><button data-action="photo"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 6h4l2-3h5l2 3h3v11H2V6Z"/><circle cx="10" cy="11" r="3"/></svg>摄影 <kbd>F8</kbd></button><button data-action="menu"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 4v12M14 4v12"/></svg>菜单 <kbd>Esc</kbd></button></nav>
  <section class="ex-vitals" aria-label="玩家状态"><div><span>生命</span><meter id="ex-health" min="0" max="100" value="100"></meter><output id="ex-hp">100</output></div><div><span>护甲</span><meter id="ex-armour" min="0" max="100" value="0"></meter><output id="ex-ap">0</output></div></section>
  <section class="ex-weapon"><span id="ex-weapon-name">徒手</span><strong id="ex-ammo" aria-label="无限使用">∞</strong><small id="ex-reserve">按住 Tab 选择武器</small></section>
  <div id="ex-context" class="ex-context"></div><div id="ex-pursuit" class="ex-pursuit" hidden></div><div id="ex-clock" class="ex-clock"></div>
  <dialog id="ex-menu" aria-label="暂停菜单"><div class="ex-menu-head"><span>GTA LONDON</span><button data-action="resume" aria-label="返回游戏">×</button></div><h2>继续你的伦敦旅程</h2><p>游戏已暂停。设置会立即应用。</p><div class="ex-menu-actions"><button data-action="resume">继续游戏 <kbd>Esc</kbd></button><button data-action="environment">环境与画质</button><button data-action="map">城市地图 <kbd>N</kbd></button><button data-action="interiors" data-ui-zh="室内入口" data-ui-en="Interior entrances">室内入口</button><button data-action="photo">摄影模式 <kbd>F8</kbd></button><button data-action="main-menu" data-ui-zh="返回主菜单" data-ui-en="Exit to main menu">返回主菜单</button></div><details open><summary>旅程与挑战</summary><p id="ex-objective"></p><p id="ex-places"></p><p id="ex-challenges"></p><button data-action="drive-challenge">开始 / 重试驾驶挑战</button><small id="ex-save-status">进度保存在当前浏览器。</small></details><details id="field-guide"><summary>操作手册</summary></details><p class="ex-muted">摄影自由镜头：左键旋转、右键平移、滚轮推拉。<br>画面为游戏模拟；建筑内部如有开放均为虚构设计。</p></dialog>
  <div id="ex-wheel" class="ex-wheel" role="dialog" aria-label="武器选择" hidden><div class="ex-wheel-core"><span>武器</span><b id="ex-wheel-name">徒手</b><small>松开 Tab 返回</small></div>${Object.entries(WEAPONS).map(([id,w],i)=>`<button data-weapon="${id}" style="--angle:${i*60-90}deg" aria-label="选择${w.name}，无限使用">${etching(id)}<b>${w.name}</b><small data-ammo="${id}">∞</small></button>`).join('')}</div>
  <div id="ex-dead" class="ex-dead" hidden><h2>暂时失去行动能力</h2><p>返回安全地点继续探索。</p><button data-action="respawn">返回 Strand</button> <button data-action="main-menu" data-ui-zh="返回主菜单" data-ui-en="Exit to main menu">返回主菜单</button></div>`;document.body.append(root);
  this.guide=document.querySelector('#field-guide');
  const audit=document.createElement('a');audit.href='./map-audit.html';audit.target='_blank';audit.textContent='地图真实性校核';audit.style.cssText='display:block;color:#dac18b;margin:14px 0';root.querySelector('#ex-menu').append(audit);
  const sidebar=document.createElement('aside');sidebar.id='ex-sidebar';sidebar.hidden=true;sidebar.setAttribute('aria-label','装备列表');
  sidebar.innerHTML='<header><h2>装备</h2><button data-action="weapons" aria-label="关闭装备列表">×</button></header>'+Object.entries(WEAPONS).map(([id,w])=>`<button data-weapon="${id}" aria-label="选择${w.name}，无限使用">${etching(id)}<b>${w.name}</b><small>∞</small></button>`).join('');root.append(sidebar);
  const equipment=document.createElement('button');equipment.dataset.action='weapons';equipment.innerHTML='<span data-ui-zh="更换装备 · I" data-ui-en="Change gear · I">更换装备 · I</span>';this.gear=equipment;equipment.setAttribute('aria-label','打开装备列表');root.querySelector('.ex-weapon').prepend(equipment);
  root.querySelectorAll('#ex-wheel [data-weapon]').forEach((b,i)=>b.style.setProperty('--angle',(i*360/Object.keys(WEAPONS).length-90)+'deg'));
  const rows=[
   ['街头','W A S D','悬浮滑移','Shift / 空格','加速滑移 / 跃升','E','上车、下车、进入建筑、交谈或交付','V / [ ]','第一或第三人称 / 调整跟随距离'],
   ['翼行','Q','展开双翼 / 自动降落；再按可取消降落','W A S D','飞行转向，松开悬停','空格 / C','上升 / 下降','Shift + W / Shift + C',uiText('高空持续前推加速巡航，松开方向悬停 / 俯冲','Hold forward at altitude for fast cruise, release to hover / Dive')],
   ['战斗','左键轻按','出拳、挥剑或使用装备；长按拖动只观察','右键','持枪切换瞄准；持近战武器按住蓄力，释放重击','滚轮 / Shift + 滚轮','切换装备 / 拉近拉远镜头','按住 Tab / 点击装备','轮盘 / 鼠标装备列表','J / O','徒手快捷键 / 近身抢劫'],
   ['驾驶','W S / A D','油门、刹车或倒车 / 转向','空格 / E','手刹 / 下车','V / C','自有车切视角；街车 V 换车、C 切视角','R / M','返回路面 / 电台开关'],
   ['地图与摄影','N','选任务、地标或点地图，再确认导航','F8','进入或退出摄影','拖动 / 滚轮','摄影时左键旋转、右键平移，滚轮推拉','T / H','时间流动 / 隐藏界面'],
   ['其他模式','1 / 2 / 3','环绕观察 / 悬浮探索 / 自由摄影机','4 / 5','交通车辆 / 自有车辆','G / P / K','本地双人 / 手机控制器 / 行动报告','F / Enter / /','车辆道具 / 二号玩家交互 / 二号玩家投掷'],
  ];
  this.renderGuide=()=>{const bindings=Lkeys();this.guide.querySelectorAll('section').forEach(s=>s.remove());
   for(const [title,...items] of rows){const section=document.createElement('section'),h=document.createElement('h3');h.textContent=title;section.append(h);const dl=document.createElement('dl');for(let i=0;i<items.length;i+=2){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=items[i].replace(/\b[WASDEVJRUNQ]\b/g,k=>bindings['Key'+k]?.replace('Key','')||k);dd.textContent=items[i+1];dl.append(dt,dd)}section.append(dl);this.guide.append(section)}};
  function Lkeys(){try{return JSON.parse(localStorage.getItem('strand-keys-v07'))||{}}catch{return {}}}
  this.guide.ontoggle=()=>{if(this.guide.open)this.renderGuide()};this.renderGuide();
  this.damageCanvas=document.createElement('canvas');this.damageCanvas.id='ex-npc-bars';document.body.append(this.damageCanvas);this.ctx=this.damageCanvas.getContext('2d');this.project=new THREE.Vector3();
  root.addEventListener('pointerover',e=>{const b=e.target.closest('[data-weapon]');if(this.wheelOpen&&b){inventory.equip(b.dataset.weapon);this.refreshWheel()}});
  root.addEventListener('click',e=>{const w=e.target.closest('[data-weapon]');if(w){W.living?.resetAim?.();inventory.equip(w.dataset.weapon);this.refreshWheel();if(this.sidebarOpen)this.sidebar(false);return}const b=e.target.closest('[data-action]');if(b?.dataset.action==='weapons'){this.sidebar(!this.sidebarOpen);return;}if(b)this.action(b.dataset.action)});
  addEventListener('keydown',e=>{
   if(document.querySelector('#loading')||document.querySelector('#wardrobe-frame')){if(e.code==='Escape'){const back=document.querySelector('#arrival-study button');if(back){e.preventDefault();back.click()}}e.stopImmediatePropagation();return;}
   if(e.code==='F1'&&!e.repeat&&(!W.living?.photo||W.living?.photoActor)&&!this.wheelOpen&&!document.querySelector('#room-dialog')?.open){e.preventDefault();e.stopImmediatePropagation();this.action('guide');return;}
   if(document.body.classList.contains('ex-map-open')){
    if(['Escape','KeyN'].includes(e.code)){e.preventDefault();if(!e.repeat)this.map(false)}
    e.stopImmediatePropagation();return;
   }
   if(document.querySelector('#story-background[open],#story-memory[open]'))return;
   const typing=/INPUT|SELECT|TEXTAREA/.test(e.target.tagName);if(typing){if(this.menuOpen&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();this.menu(false)}return;}
   if(document.querySelector('#room-dialog')?.open&&e.code!=='Escape'){e.stopImmediatePropagation();return;}
   if(e.code==='KeyI'&&!e.repeat&&(!W.living?.photo||W.living?.photoActor)){e.preventDefault();e.stopImmediatePropagation();this.sidebar(!this.sidebarOpen);return;}
   if(this.sidebarOpen){if(e.code==='Escape'){this.sidebar(false);e.preventDefault();}e.stopImmediatePropagation();return;}
   if(e.code==='Tab'&&!this.menuOpen){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&!this.menuOpen&&(!W.living?.photo||W.living?.photoActor))this.wheel(true);return}
   if(this.wheelOpen&&/^Digit[1-7]$/.test(e.code)){e.preventDefault();e.stopImmediatePropagation();inventory.equip(Object.keys(WEAPONS)[+e.code.slice(-1)-1]);this.refreshWheel();return}
   if(e.code==='Escape'&&document.querySelector('#room-dialog')?.open){e.preventDefault();e.stopImmediatePropagation();W.living.interiors.choose('close');return;}
   // Photo dialogs own Escape before the world menu/photo toggle handles it.
   if(e.code==='Escape'&&(W.living?.album?.open||W.living?.album?.stage?.hidden===false))return;
   if(e.code==='Escape'&&W.living?.photoCamera?.panel?.open){e.preventDefault();e.stopImmediatePropagation();W.living.photoCamera.panel.open=false;return;}
   if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(this.wheelOpen)this.wheel(false);else if(W.living?.photo)W.living.togglePhoto();else this.menu(!this.menuOpen);return}
   if(e.code==='KeyN'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();this.action('map');return}
   if(this.menuOpen&&['Enter','Space','Tab','ArrowUp','ArrowDown'].includes(e.code)){e.stopImmediatePropagation();return}
   if(this.menuOpen||this.wheelOpen||(e.repeat&&KEYS.has(e.code))){e.preventDefault();e.stopImmediatePropagation();return}
  },true);
  addEventListener('keyup',e=>{if(e.code==='Tab'){e.preventDefault();e.stopImmediatePropagation();this.wheel(false)}},true);
  addEventListener('blur',()=>this.wheel(false));
 }
 action(action){const L=this.W.living;if(!L)return;if(action==='main-menu'){this.exitDialog();return}
  if(action==='interiors'){this.menu(false);L.gps?.openInteriors();return}if(action==='guide'){this.map(false);this.menu(true);this.guide.open=true;this.renderGuide();this.guide.scrollIntoView({block:'start'});return}if(action==='drive-challenge'){L.progress.startDrive();L.lastChallengePos=null;L.challengeHealth=this.inventory.health;L.challengeStars=L.crimes.stars;L.challengeCrashed=false;this.menu(false)}if(action==='menu')this.menu(!this.menuOpen);if(action==='resume')this.menu(false);if(action==='environment'){this.menu(false);L.panel.hidden=false;document.exitPointerLock?.();}if(action==='photo'){this.menu(false);this.wheel(false);L.togglePhoto()}if(action==='map'){this.map(!document.body.classList.contains('ex-map-open'))}if(action==='respawn'){this.inventory.respawn();this.W.living.respawn?.();if(this.lastHint!==hint){this.lastHint=hint;document.querySelector('#ex-reserve').textContent=hint}document.querySelector('#ex-dead').hidden=true}}
 sidebar(open){if(open){this.menu(false);this.wheel(false);document.body.classList.remove('ex-map-open');document.exitPointerLock?.();this.W.living?.bridge.clearInput();this.W.living?.resetAim?.();}this.sidebarOpen=open;document.querySelector('#ex-sidebar').hidden=!open;this.refreshWheel();if(this.W.living)this.W.living.paused=open||this.menuOpen||this.wheelOpen||!!document.querySelector('#room-dialog')?.open}
 map(open){if(open&&this.sidebarOpen)this.sidebar(false);this.menu(false);if(open){document.exitPointerLock?.();this.W.living.bridge.clearInput();this.W.living.resetAim?.()}document.body.classList.toggle('ex-map-open',open);this.W.living.paused=open||this.wheelOpen||!!document.querySelector('#room-dialog')?.open}
 menu(open){if(open&&this.sidebarOpen)this.sidebar(false);this.menuOpen=open;const d=document.querySelector('#ex-menu');if(open){this.W.living?.resetAim?.();d.showModal();document.exitPointerLock?.();this.W.living?.bridge.clearInput()}else if(d.open)d.close();if(this.W.living)this.W.living.paused=this.menuOpen||this.wheelOpen||document.body.classList.contains('ex-map-open')||!!document.querySelector('#room-dialog')?.open}
 wheel(open){if(open&&this.sidebarOpen)this.sidebar(false);this.wheelOpen=open;document.querySelector('#ex-wheel').hidden=!open;if(open){this.W.living?.resetAim?.();document.exitPointerLock?.();this.W.living?.bridge.clearInput();this.refreshWheel()}if(this.W.living)this.W.living.paused=this.menuOpen||this.wheelOpen||document.body.classList.contains('ex-map-open')||!!document.querySelector('#room-dialog')?.open}
 refreshWheel(){const inv=this.inventory;document.querySelector('#ex-wheel-name').textContent=WEAPONS[inv.current].name;for(const b of this.root.querySelectorAll('[data-weapon]'))b.classList.toggle('selected',b.dataset.weapon===inv.current)}
 update(dt){this.age+=dt;if(this.age<.2)return;this.age=0;const inv=this.inventory,L=this.W.living;
  document.querySelector('#ex-health').value=inv.health;document.querySelector('#ex-hp').textContent=Math.ceil(inv.health);document.querySelector('#ex-armour').value=inv.armour;document.querySelector('#ex-ap').textContent=Math.ceil(inv.armour);
  const w=WEAPONS[inv.current];
  if(this.lastGear!==inv.current){this.lastGear=inv.current;this.gear.querySelector('svg')?.remove();this.gear.insertAdjacentHTML('afterbegin',etching(inv.current));document.querySelector('#ex-weapon-name').textContent=w.name;}
  const weaponHint=inv.current==='grenade'?'左键投掷':w.capacity?'左键射击 · 右键瞄准':'短按左键轻击 · 按住右键蓄力';
  const hint=L?.chargeStarted!=null?'蓄力 '+Math.round((L.charge||0)*100)+'% · 松开右键':inv.cooldown>0?'动作回收中':weaponHint;if(this.lastHint!==hint){this.lastHint=hint;document.querySelector('#ex-reserve').textContent=hint}document.querySelector('#ex-dead').hidden=inv.alive;
  if(L){const h=L.state.hours;document.querySelector('#ex-clock').textContent=`${String(Math.floor(h)).padStart(2,'0')}:${String(Math.floor(h%1*60)).padStart(2,'0')} UTC · ${L.el('weather').selectedOptions[0]?.textContent.split(' / ')[0]}`;
   const p=L.pursuit,el=document.querySelector('#ex-pursuit');el.hidden=!p?.level;if(p?.level){el.dataset.state=p.state;el.textContent=p.state==='search'?`警方搜索中 · ${Math.ceil(p.searchLeft)}s`:p.state==='dispatch'?'目击者报警 · 警方正在响应':'警方正在追捕';}
   if(L.progress){document.querySelector('#ex-objective').textContent=L.campaign?.enabled?(L.campaign.objectiveText||uiText('剧情模式 · 可从誓约手记继续','Story mode · continue in the journal')):uiText('自由体验 · 探索、驾驶、摄影与室内观览；主线不会自动开始。','Explore, drive, photograph and visit interiors. The story will not start automatically.');document.querySelector('#ex-places').textContent=(L.interiors?.rooms||[]).map(r=>r.name+' · 距你 '+Math.round(Math.hypot(r.door.x-(L.gps?.position()||L.W.camera.position).x,r.door.z-(L.gps?.position()||L.W.camera.position).z))+' m').join(' / ');const d=L.progress.driving;document.querySelector('#ex-challenges').textContent=`摄影地点 ${L.progress.photos.length}/6 · 驾驶 ${L.progress.driveDone?'已完成':d?d.state+' · '+Math.floor(d.distance)+'/500 m · '+Math.ceil(d.time)+' s':'500 m / 90 s，无碰撞或新增通缉'}`;}
   const mode=L.drive?.getMode(),flying=!!window.game?.player?.flight,mobile=document.body.classList.contains('touch-input');document.querySelector('#ex-context').textContent=mobile?(!flying&&L.interiors?.near&&!L.interiors.active?uiText('点交互进入 ','Tap Interact to enter ')+L.interiors.near.name:flying?uiText('点加速并向前推可巡航 · 松杆悬停','Boost + forward to cruise · Release to hover'):L.interiors?.active?uiText('拖动观察 · 靠近柜台点交互','Drag to look · Tap Interact near the counter'):mode==='walk'?uiText('左侧移动 · 右侧观察 · 点飞行展开双翼','Move left · Look right · Tap Fly to take off'):uiText('摇杆驾驶 · 交互下车 · 视角切换','Stick to drive · Interact to exit · View to switch')):(!flying&&L.interiors?.prompt)||(flying?uiText('Q 降落 · 空格 / C 升降 · Shift+W 巡航 · Shift+C 俯冲','Q land · Space / C height · Shift+W cruise · Shift+C dive'):mode==='walk'?'E 交互 / 上车 · Q 展翼 · F1 操作手册':mode==='strand'||mode==='drive'?'E 下车 · V / C 驾驶视角':'');
  }
  const c=this.damageCanvas;if(c.width!==innerWidth||c.height!==innerHeight){c.width=innerWidth;c.height=innerHeight}const ctx=this.ctx;ctx.clearRect(0,0,c.width,c.height);
  if(L?.bridge.getPeds&&!L.photo){let count=0;for(const p of L.bridge.getPeds()){if(!Number.isFinite(p.x)||p.health==null||p.health>=100||p.health<=0||++count>20)continue;this.project.set(p.x,(p.y||0)+2.1,p.z);if(this.project.distanceTo(this.W.camera.position)>35)continue;this.project.project(this.W.camera);if(this.project.z>1||this.project.z<0)continue;const x=(this.project.x*.5+.5)*c.width,y=(-this.project.y*.5+.5)*c.height;ctx.fillStyle='#14222c';ctx.fillRect(x-21,y,42,4);ctx.fillStyle='#b9cda8';ctx.fillRect(x-20,y+1,40*p.health/100,2)}}
 }
}

// Return-to-main-menu confirmation (works from the HUD button, pause menu and death screen).
ExperienceUI.prototype.exitDialog=function(){const L=this.W.living,en=window.GtaPresentation?.language==='en',t=en?{h:'Return to the main menu?',p:'Your progress is saved automatically. You can continue from the main menu at any time.',y:'Save & return',n:'Keep playing'}:{h:'返回主菜单？',p:'进度会自动保存，随时可以从主菜单继续游戏。',y:'保存并返回',n:'继续游戏'};
 let d=document.getElementById('ex-exit');if(d)d.remove();d=document.createElement('dialog');d.id='ex-exit';d.innerHTML=`<p class="ex-exit-eyebrow">GTA LONDON</p><h2>${t.h}</h2><p>${t.p}</p><div><button type="button" data-exit="yes">${t.y}</button><button type="button" data-exit="no">${t.n}</button></div>`;document.body.append(d);
 const resume=()=>{if(L)L.paused=!!(this.menuOpen||this.wheelOpen||document.body.classList.contains('ex-map-open'))};
 d.addEventListener('click',e=>{const b=e.target.closest('[data-exit]');if(!b)return;if(b.dataset.exit==='no'){d.close();return}try{L?.saveProgress?.()}catch{}const u=new URL(location.href);u.searchParams.delete('skipIntro');u.searchParams.delete('reconnect');u.searchParams.set('menu',Date.now());location.assign(u)});
 d.addEventListener('close',resume);document.exitPointerLock?.();L?.bridge?.clearInput?.();if(L)L.paused=true;d.showModal();d.querySelector('[data-exit=no]').focus()};
