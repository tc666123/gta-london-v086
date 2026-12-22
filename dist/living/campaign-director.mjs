import {CaseDirector} from './campaign-cases.mjs?v=0950';
import {connectedStaging} from './connected-staging.mjs?v=0934';
import {StoryPresentation} from './story-presentation.mjs?v=0940';
import {chapterForPhase} from './story-canon.mjs?v=0933';
import * as T from 'three';
import {installCampaignContinuity} from './campaign-continuity.mjs?v=0950';
import {EVIDENCE,PEOPLE,SPOTS,FICTION_NOTICE,CAMPAIGN_TITLE} from './covenant-script.mjs?v=0933';
import {CovenantEffects,storyChime} from './covenant-effects.mjs?v=0920';
import {createStoryPerson} from './story-characters.mjs?v=0950';
import {createCivilianHost} from './near-civilians.mjs?v=0950';
const language=()=>globalThis.GtaPresentation?.language==='en'?'en':'zh';
const say=(zh,en)=>language()==='en'?en:zh;
const local=entry=>typeof entry==='string'?entry:entry?.[language()]||'';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const distance=(a,b)=>a&&b?Math.hypot(a[0]-b[0],a[2]-b[2]):Infinity;
const at=(p,a)=>p.set(a[0],a[1],a[2]);
const NOTES={
 'stpauls-wren':['浴火重建','Rebuilding after the fire','圣保罗大教堂由 Christopher Wren 主导重建。这里以官方平面与建筑资料确定主要空间，雕刻和装饰为简化诠释，并非实景扫描。',"Christopher Wren led the rebuilding of St Paul's. The principal spaces here follow official plans and architectural references; sculpture and ornament are simplified, not scanned."],
 'stpauls-dome':['穹顶之下','Beneath the Dome','中央穹顶与交叉中殿构成圣保罗最具识别性的空间。现实中的穹顶为多层结构；本场景开放主层观览，不开放穹顶廊道或地下室。','The Dome and crossing define this central space. The real Dome has multiple structural shells. This interpretation opens the main floor, not the galleries or crypt.'],
 'stpauls-choir':['城市的声音','A living place of worship','深色木质唱诗席、暖光灯具与浅色石材形成对比。圣保罗至今仍是礼拜场所；本场景中的幻想剧情并非教堂史实。',"Dark timber stalls and warm lamps contrast with pale masonry. St Paul's remains a place of worship; the game's fantasy story is not Cathedral history."],
 'hall-history':['大厅的尺度','A hall at human scale','Westminster Hall 的内部长约73.2米、宽20.7米。本场景依据官方资料重建主要比例，细部为简化的游戏诠释。','Westminster Hall is approximately 73.2 metres long and 20.7 metres wide. This scene interprets its principal proportions from official references; details are simplified.'],
 'hall-roof':['无柱的橡木屋架','An uncolumned oak span','著名的锤梁屋顶建于14世纪末，以复杂木构跨越大厅。抬头可以观察横梁、拱形撑木与高窗。','The celebrated late-fourteenth-century hammerbeam roof spans the hall with compound timberwork. Look up at its beams, curved braces and high windows.'],
 'hall-archive':['建筑与虚构的边界','Heritage and fiction','这里的建筑历史与资料依据英国议会官方介绍；《河潮之誓》的印记、钟序、人物与记忆事件属于原创幻想。','Architectural context follows UK Parliament references. Covenant marks, bell sequences, characters and memory events are original fiction.']
};
export class CampaignDirector{
 constructor(W){
  this.W=W;this.L=W.living;this.S=this.L.progress.campaign;this.cab=this.L.progress.nightCab;this.tracking=this.S.active&&!this.S.cases.active;this.holding=false;this.age=0;this.phaseAge=0;this.lastPhase=null;this.lastStep=-1;this.selected=[];this.pendingPhotos=new Map();this.history=this.L.progress.campaignHistory;this.fx=new CovenantEffects(W.scene);this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./campaign-ui.css?v=0910',import.meta.url).href;document.head.append(css);const interfaceStyle=document.createElement('link');interfaceStyle.rel='stylesheet';interfaceStyle.href=new URL('./sacred-interface.css?v=0910',import.meta.url).href;document.head.append(interfaceStyle);
  this.button=document.createElement('button');this.button.id='cp-open';this.button.type='button';this.button.onclick=()=>this.open();document.body.append(this.button);
  this.hud=document.createElement('aside');this.hud.id='cp-hud';this.hud.hidden=true;this.hud.innerHTML='<small></small><strong></strong><p></p><meter min="0" max="1" value="0"></meter><output></output>';document.body.append(this.hud);
  this.action=document.createElement('button');this.action.id='cp-action';this.action.type='button';this.action.hidden=true;document.body.append(this.action);
  this.subtitle=document.createElement('p');this.subtitle.id='cp-subtitle';document.body.append(this.subtitle);
  this.dialog=document.createElement('dialog');this.dialog.id='cp-dialog';this.dialog.dataset.noI18n='';this.dialog.setAttribute('aria-label','The Thames Covenant / 河潮之誓');document.body.append(this.dialog);this.dialog.addEventListener('cancel',e=>{e.preventDefault();this.close();});
  const release=()=>{this.holding=false;};this.action.addEventListener('pointerdown',e=>{e.preventDefault();this.action.setPointerCapture(e.pointerId);this.holding=true;});for(const event of ['pointerup','pointercancel','lostpointercapture'])this.action.addEventListener(event,release);this.action.onclick=()=>this.touch();
  addEventListener('keydown',e=>{if(e.code!=='KeyE'||e.repeat||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)||this.dialog.open||this.L.paused)return;if(this.nearAction()){this.holding=true;this.touch();e.preventDefault();e.stopImmediatePropagation();}},true);
  addEventListener('keyup',e=>{if(e.code==='KeyE')release();},true);addEventListener('blur',release);document.addEventListener('visibilitychange',release);
  addEventListener('gta-photo-captured',e=>{if(!this.enabled||!this.tracking||e.detail?.type!=='photo'||this.room||this.continuity&&!this.continuity.validatePhoto(e.detail))return;const before=new Set(this.S.evidence),ok=this.S.apply('photo',{...e.detail,space:'world'});const id=this.S.evidence.find(k=>!before.has(k)&&['court-photo','gate-photo'].includes(k));if(id)this.pendingPhotos.set(e.detail.id,id);this.afterAction(ok);if(ok){this.navigate();this.toast(this.S.phase==='archive'?say('证物已记录 · 2/2 · 退出相机，前往档案室','Evidence recorded · 2/2 · exit camera and visit the archive'):say('证物已记录 · 1/2 · 退出相机，前往下一机位','Evidence recorded · 1/2 · exit camera for the next position'));}if(!ok&&this.S.phase==='photograph')this.toast(this.feedback());});
  addEventListener('gta-photo-saved',e=>{const id=this.pendingPhotos.get(e.detail?.captureId);if(id){this.L.progress.campaignPhotos[id]=e.detail.item.id;this.pendingPhotos.delete(e.detail.captureId);this.save();}});
  addEventListener('gta-ui-language',()=>{this.renderHud(true);if(this.dialog.open&&!this.isTalking)this.renderBook();});
  installCampaignContinuity(this);this.caseDirector=new CaseDirector(this);this.resolveLocations();W.onUpdate(dt=>this.update(dt));this.presentation=new StoryPresentation(this);this.renderHud(true);
 }
 get enabled(){return this.L.progress.experienceMode==='story';}
 get caseTracking(){return this.enabled&&!!this.S.cases.active&&!this.cabTracking;}
 get caseObjective(){return this.caseTracking?this.S.cases.objective:null;}
 get tracking(){return this.enabled&&this._tracking===true&&!this.caseTracking;}
 set tracking(value){this._tracking=value===true;if(value)this.S.cases.active=null;}
 get room(){return this.L.interiors?.active||null;}
 get space(){return this.room?'interior:'+this.room.id:'world';}
 get position(){const p=this.room?this.L.interiors.p:globalThis.game?.player?.pos;return p?[p.x,p.y,p.z]:null;}
 get grounded(){return !!this.room||(!globalThis.game?.player?.flight&&globalThis.game?.player?.grounded!==false);}
 get storyObjective(){const o=this.S.objective;if(o.space===this.space&&this.room){if(o.phase==='archive')o.target=[-1.6,1.15,.4];if(o.mechanic==='choice'&&this.room.npc)o.target=[this.room.npc.position.x,0,this.room.npc.position.z];}return o;}
 get objective(){return this.caseObjective||(this.cabTracking&&this.cab.phase!=='dormant'&&this.cab.phase!=='complete'?this.cab.objective:this.storyObjective);}
 get isTalking(){return !!this.conversation;}
 get objectiveText(){return this.caseTracking?local(this.caseObjective.title):this.tracking?local(this.storyObjective.title):null;}
 resolve(point,air=false){const [x,y,z]=point;if(air)return [x,Math.max(y,(this.L.flightSurface?.(x,z)||0)+10),z];const p=this.L.gps.ground.approach(x,z);return p?[p.x,0,p.z]:[x,y,z];}
 resolveLocations(){
  const I=this.L.interiors,nora=I.rooms[0].door,archive=I.rooms[2].door;
  const roofs=[[-150,112],[-170,112],[-190,100],[-160,45],[-110,150]].map(([x,z])=>[x,this.L.flightSurface(x,z),z]).filter(p=>p[1]>8&&p[1]<48);const rescue=roofs.sort((a,b)=>Math.hypot(a[0]+150,a[2]-112)-Math.hypot(b[0]+150,b[2]-112))[0]||SPOTS.rescue;
  const home=[nora.x,nora.z],bearing=Math.atan2(SPOTS.witness[2]-nora.z,SPOTS.witness[0]-nora.x);let witness=this.resolve(SPOTS.witness);let found=false;for(const radius of [100,75,50,35,20]){for(const turn of [0,.25,-.25,.5,-.5,1,-1,Math.PI/2,-Math.PI/2,Math.PI]){const a=bearing+turn,x=nora.x+Math.cos(a)*radius,z=nora.z+Math.sin(a)*radius;if(this.L.gps.ground.segment(home,[x,z])){witness=[x,0,z];found=true;break;}}if(found)break;}
  this.S.configure({rescue:[rescue[0],rescue[1]+.35,rescue[2]],safe:this.resolve(SPOTS.safe),nora:[nora.x,0,nora.z],archive:[archive.x,0,archive.z],witness,stealth:connectedStaging(SPOTS.stealth.map(p=>this.resolve(p)),{clear:(x,z)=>!this.W.isWater(x,z)&&!this.W.isBuilding(x,z)&&!this.W.collideCircle(x,z,.4).hit,segment:(a,b)=>this.L.gps.ground.segment(a,b)}),pursuit:SPOTS.pursuit.map(p=>this.resolve(p,true)),shelters:SPOTS.shelters.map(p=>this.resolve(p)),riverRoute:SPOTS.riverRoute.map(p=>this.resolve(p,true))});
  if(this.S.phase==='dormant'||this.S.phase==='witness'&&this.S.step===0&&distance(this.S.witnessPosition,SPOTS.witness)<8)this.S.witnessPosition=this.S.spot('witness');
  const road=p=>{const r=this.W.nearestRoad(p[0],p[2],180);return r?[r.x,0,r.z]:this.resolve(p);};this.caseDirector.resolve();this.cab.configure({pickup:road([-180,0,-35]),scenic:[[-400,0,300],[-660,0,1130],[-190,0,-35]].map(road),shortcut:[[-30,0,30],[-320,0,430],[-190,0,-35]].map(road)});
 }
 async ensureWitness(){if(this.witness)return this.witness;return this.witnessPromise??=createStoryPerson('mara').then(host=>{this.witness=host;host.root.visible=false;this.W.scene.add(host.root);return host;}).catch(e=>{this.witnessPromise=null;this.toast(say('人物资源加载失败，仍可重试。','Character loading failed. Please retry.'));throw e;});}
 startFromMenu(){this.presentation.setMode('campaign');}
 save(){this.L.progress.campaignHistory=this.history.slice(-80);this.L.saveProgress?.();}
 toast(message){this.L.album?.toast(message);}
 clearHeld(){this.holding=false;this.L.bridge.clearInput();}
 open(tab='story'){if(!this.enabled)return;this.tab=tab==='story'&&this.caseTracking?'cases':tab;this.clearHeld();this.L.experience.menu(false);this.returnPose=this.L.pose();this.L.paused=true;document.exitPointerLock?.();this.conversation=null;this.dialog.className='';this.renderBook();if(!this.dialog.open)this.dialog.showModal();}
 close(){clearInterval(this.typeTimer);this.conversation=null;document.body.classList.remove('cp-conversation','cp-journal');this.subtitle.hidden=false;if(this.dialog.open)this.dialog.close();if(this.talkPose){this.L.restorePose(this.talkPose);this.talkPose=null;}this.clearHeld();this.L.paused=!!this.L.interiors?.dialog.open||!!this.L.experience.menuOpen;this.renderHud(true);}
 shell(title,body,conversation=false){document.body.classList.toggle('cp-conversation',conversation);document.body.classList.toggle('cp-journal',!conversation);this.subtitle.hidden=true;this.hud.hidden=true;this.action.hidden=true;this.dialog.className=conversation?'is-conversation':'';this.dialog.innerHTML=`<header><div><small>${esc(conversation?'THE THAMES COVENANT':'GTA LONDON · STORY')}</small><h2>${esc(title)}</h2></div><button data-cp="close" aria-label="Close / 关闭">${say('返回','Back')} ×</button></header>${body}`;this.dialog.querySelector('[data-cp=close]').onclick=()=>this.close();}
 renderBook(){
  const s=this.S,o=this.storyObjective,tab=this.tab||'story';this.shell(local(CAMPAIGN_TITLE),`<nav class="cp-tabs" aria-label="Journal">${[['story',say('旅程','Journey')],['cases',say('伦敦支线','London stories')],['evidence',say('证据','Evidence')],['people',say('人物','People')],['cab',say('夜行出租车','Night Taxi')],['history',say('回看','Transcript')]].map(([id,label])=>`<button data-tab="${id}" aria-selected="${tab===id}">${label}</button>`).join('')}</nav><section class="cp-content"></section>`);this.dialog.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{this.tab=b.dataset.tab;this.selected=[];this.renderBook();});const body=this.dialog.querySelector('.cp-content');
  if(tab==='story'){
   body.innerHTML=`<div class="cp-kicker">${say('原创都市幻想 · 四幕主线','ORIGINAL URBAN FANTASY · FOUR ACTS')}</div><h3 class="cp-heading">${esc(local(o.title))}</h3><p class="cp-copy">${esc(local(o.hint))}</p><p class="cp-note">${esc(local(FICTION_NOTICE))}</p><p>${say('已完成','Completed')}: ${s.completed.length}/4 · ${say('证据','Evidence')}: ${s.evidence.length}</p><div class="cp-actions">${s.phase==='dormant'?`<button data-start>${say('开始：坠落的守誓者','Begin: The Fallen Keeper')}</button>`:`${s.phase!=='complete'?`<button data-follow>${say('导航并继续','Navigate and continue')}</button><button data-dialogue>${say('查看当前对话／线索','Current dialogue / clue')}</button><button data-track>${this.tracking?say('暂停剧情追踪','Pause story tracking'):say('恢复剧情追踪','Resume story tracking')}</button>`:''}<button data-retry>${say('重试本段检查点','Retry this checkpoint')}</button>`}<button data-evidence>${say('打开证据簿','Open evidence notebook')}</button>${s.phase==='witness'&&s.step===1?`<button data-recall>${say('让证人到附近安全位置会合','Regroup with witness on safe ground')}</button>`:''}</div>${o.ending?`<h3 class="cp-heading">${esc(local(o.ending.title))}</h3><p class="cp-copy">${esc(local(o.ending.body))}</p>`:''}`;
   body.querySelector('[data-recall]')?.addEventListener('click',()=>{if(this.space!=='world'||!this.grounded||this.W.isWater(this.position[0],this.position[2])){this.toast(say('请先到安全路面落地。','Land on safe ground first.'));return;}const near=this.resolve(this.position);this.S.apply('recall',{position:near,space:'world',grounded:true});this.witnessRoute=null;this.close();this.save();});
   body.querySelector('[data-start]')?.addEventListener('click',()=>{this.close();this.presentation.openBackground();});
   body.querySelector('[data-follow]')?.addEventListener('click',()=>{this.tracking=true;this.cabTracking=false;this.close();this.navigate();});body.querySelector('[data-evidence]').onclick=()=>{this.tab='evidence';this.renderBook();};
   body.querySelector('[data-track]')?.addEventListener('click',()=>{this.tracking=!this.tracking;this.close();this.save();});body.querySelector('[data-dialogue]')?.addEventListener('click',()=>{if(this.canDiscuss())this.beginConversation();else{this.close();this.navigate();this.toast(say('先到场与人物交谈；证据簿可随时回看。','Meet the person first; the notebook is available anywhere.'));}});
   body.querySelector('[data-retry]')?.addEventListener('click',()=>{this.S.apply('retry');this.evacuees?.forEach(h=>{h.departed=false;h.escapeAge=0;});if(!this.L.inventory.alive){this.L.inventory.respawn();this.L.respawn?.();}this.tracking=true;this.close();this.onTransition();});
  }else if(tab==='cases')this.caseDirector.book(body);else if(tab==='evidence')this.renderEvidence(body);
  else if(tab==='people'){body.innerHTML=Object.entries(PEOPLE).map(([id,p])=>`<article class="cp-person"><strong>${esc(p.name)}</strong><span>${say('信任','Trust')} ${s.relationships[id]}</span><p>${esc(local(p.role))}</p><p class="cp-copy">${esc(local(p.goal))}</p><small>${esc(local(p.temperament))}</small></article>`).join('');}
  else if(tab==='history'){body.innerHTML=this.history.length?this.history.map(line=>`<div class="cp-log"><small>${esc(line.speaker)}</small><div>${esc(line.text)}</div></div>`).join(''):`<p>${say('对话会保存在这里。','Dialogue will be recorded here.')}</p>`;}
  else this.renderCab(body);
 }
 renderEvidence(body){const s=this.S,can=this.space===s.space&&['archive','memory'].includes(s.phase)&&distance(this.position,this.storyObjective.target)<9;
  body.innerHTML=`<h3 class="cp-heading">${say('让证据互相作证','Let evidence corroborate evidence')}</h3><p class="cp-copy">${can?esc(local(s.objective.hint)):say('可以随时阅读。到档案桌或大厅工作台后，可选择两条证据进行交叉比对。','Read anywhere. At the archive or hall workbench, select two clues to cross-check.')}</p><div class="cp-evidence">${s.evidence.map(id=>`<button data-evidence-id="${id}" class="${this.selected.includes(id)?'selected':''}" aria-pressed="${this.selected.includes(id)}"><small>${say('线索','CLUE')} · ${s.evidence.indexOf(id)+1}</small>${this.L.album.items.find(i=>i.id===this.L.progress.campaignPhotos[id])?.thumb?`<img alt="${esc(local(EVIDENCE[id]))}" src="${esc(this.L.album.items.find(i=>i.id===this.L.progress.campaignPhotos[id]).thumb)}">`:''}${esc(local(EVIDENCE[id]))}</button>`).join('')}</div><p class="cp-feedback" role="status"></p><div class="cp-actions"><button data-combine ${can?'':'disabled'}>${say('比对所选两条证据','Cross-check two selected clues')}</button></div>`;
  body.querySelectorAll('[data-evidence-id]').forEach(b=>b.onclick=()=>{const id=b.dataset.evidenceId;this.selected.includes(id)?this.selected=this.selected.filter(q=>q!==id):this.selected.push(id);if(this.selected.length>2)this.selected.shift();this.renderBook();});
  body.querySelector('[data-combine]').onclick=()=>{const ok=s.apply('combine',{ids:[...this.selected],space:this.space});this.selected=[];this.save();if(ok){this.fx.pulse();storyChime();this.onTransition();}this.renderBook();this.dialog.querySelector('.cp-feedback').textContent=ok?say('比对成立。新的记录已加入证据簿。','Corroborated. A new record was added.'):say('这两条证据无法互相验证。先观察底片、照片与记录的关系。','These clues do not corroborate each other. Check the relation between the film, photographs and records.');};
 }
 renderCab(body){const c=this.cab,o=c.objective;body.innerHTML=`<div class="cp-kicker">${say('独立驾驶调查','OPTIONAL DRIVING INVESTIGATION')}</div><h3 class="cp-heading">${say('夜行出租车','The Night Passenger')}</h3><p class="cp-copy">${esc(local(o.hint||o.description||o.title))}</p><p>${say('真正驾驶出租车，到站减速停车，听乘客把话说完。沿河绕行和街巷近路留下不同线索。','Drive a taxi, slow down at stops and let the passenger finish speaking. The riverside and short route reveal different clues.')}</p><div class="cp-actions"><button data-cab-start>${c.phase==='dormant'?say('开始调查','Begin investigation'):say('继续调查','Continue investigation')}</button><button data-cab-call>${say('附近呼叫出租车并上车','Call a nearby taxi and board')}</button></div><div class="cp-copy">${c.dialogue(language()).map(line=>`<p>${esc(line.text)}</p>`).join('')}${c.evidence.length?`<p>${say('获得线索','Evidence')}: ${esc(c.evidence.map(id=>id==='fare-consent'?say('乘客自愿证词','Voluntary testimony'):say('计价器节拍记录','Meter rhythm record')).join(' · '))}</p>`:''}</div><div>${c.phase==='route'?c.choices().map(q=>`<button class="cp-choice" data-cab-choice="${q.id}">${esc(local(q.label))}</button>`).join(''):''}</div><p class="cp-note">${say('无需等待现实夜晚；不会取消主线存档。','No real-time night requirement. Main-story progress is preserved.')}</p>`;
  body.querySelector('[data-cab-start]').onclick=()=>{if(c.phase==='dormant')c.apply('start');this.S.cases.active=null;this.cabTracking=true;this.tracking=false;this.close();this.navigateCab();this.save();};body.querySelector('[data-cab-call]').onclick=()=>{this.close();if(this.room)this.L.interiors.exit();if(this.L.drive.getMode()!=='walk')this.W.setMode('walk');const p=globalThis.game.player.pos;this.W.setMode('drive','cab',{x:p.x,z:p.z});if(c.phase==='dormant')c.apply('start');this.S.cases.active=null;this.cabTracking=true;this.tracking=false;this.navigateCab();this.save();};body.querySelectorAll('[data-cab-choice]').forEach(b=>b.onclick=()=>{c.apply('choose',{id:b.dataset.cabChoice});this.close();this.navigateCab();this.save();});
 }
 canDiscuss(){if(!this.enabled||this.caseTracking)return false;const o=this.storyObjective;if(this.space!==o.space)return false;if(this.room)return this.L.interiors.nearTalk()||distance(this.position,o.target)<8;return distance(this.position,o.target)<8;}
 talk(room){if(this.caseTracking)return false;if(room.id===4){this.heritage('stpauls-wren');return true;}if(room.id===3&&(!this.enabled||!this.S.active)){this.heritage('hall-history');return true;}if(!this.enabled)return false;const expected=this.S.space==='interior:'+room.id;if(this.S.phase==='complete'&&[0,2,3].includes(room.id)||expected){this.beginConversation();return true;}return false;}
 beginConversation(){this.clearHeld();this.returnPose=this.L.pose();this.talkPose=this.L.pose();this.L.paused=true;document.exitPointerLock?.();let lines=this.S.dialogue(language(),{weather:this.L.state.weather,night:this.L.state.solar.altitude<0});if(!lines.length)lines=[{speaker:'Sam',text:local(this.storyObjective.hint)}];this.conversation={lines,index:0};this.renderConversation();if(!this.dialog.open)this.dialog.showModal();this.dialog.querySelector('[data-continue]')?.focus({preventScroll:true});this.focusSpeaker();}
 focusSpeaker(){if(this.continuity)return;const r=this.room;if(!r?.npc)return;const t=r.npc.position;this.W.camera.position.set(t.x+.75,1.6,t.z+2.1);this.W.camera.lookAt(t.x,1.5,t.z);r.npc.rotation.y=Math.atan2(.75,2.1);}
 renderConversation(){const c=this.conversation;if(!c)return;const line=c.lines[c.index],person=PEOPLE[line.speaker];this.shell(person?.name||line.speaker,`<section class="cp-content"><small>${esc(person?local(person.role):say('河潮之誓','THE THAMES COVENANT'))}</small><p class="cp-spoken"></p><div class="cp-dialog-actions"></div><small>${say('可随时返回。完整文本保存在手记的「回看」。','Leave at any time. Full text is stored in the journal transcript.')}</small></section>`,true);const textNode=this.dialog.querySelector('.cp-spoken');if(!this.history.some(h=>h.phase===this.S.phase&&h.text===line.text)){this.history.push({phase:this.S.phase,speaker:person?.name||line.speaker,text:line.text});if(this.history.length>80)this.history.shift();this.save();}
  let count=this.reduced||this.continuity?.guide.settings.text==='instant'?line.text.length:0;clearInterval(this.typeTimer);const draw=()=>{textNode.textContent=line.text.slice(0,count);};draw();if(count<line.text.length){let pause=0;this.typeTimer=setInterval(()=>{if(pause>0){pause--;return;}const c=line.text[count];count=Math.min(line.text.length,count+(language()==='en'?2:1));pause=/[。！？.!?]/.test(c)?7:/[，、,;；:：]/.test(c)?3:0;draw();if(count===line.text.length)clearInterval(this.typeTimer);},this.continuity?.guide.settings.text==='slow'?66:33);}
  const actions=this.dialog.querySelector('.cp-dialog-actions'),next=document.createElement('button');next.textContent=say('继续 / 显示全文','Continue / Reveal text');next.dataset.continue='';next.onclick=()=>{if(count<line.text.length){count=line.text.length;draw();clearInterval(this.typeTimer);return;}if(c.index<c.lines.length-1){c.index++;this.renderConversation();}else this.showDecisions(actions);};actions.append(next);const transcript=document.createElement('button');transcript.className='cp-secondary';transcript.textContent=say('回看对话','Transcript');transcript.onclick=()=>{this.conversation=null;this.tab='history';this.renderBook();};actions.append(transcript);
  if(c.index<c.lines.length-1&&!c.question){
   const skip=document.createElement('button');skip.dataset.skip='';skip.textContent=say('跳到决定','Skip to decision');
   skip.onclick=()=>{clearInterval(this.typeTimer);count=line.text.length;draw();for(const l of c.lines.slice(c.index+1))if(!this.history.some(h=>h.text===l.text))this.history.push({phase:this.S.phase,speaker:PEOPLE[l.speaker]?.name||l.speaker,text:l.text});this.save();this.showDecisions(actions);};
   actions.append(skip);
  }if(this.dialog.open)next.focus({preventScroll:true});
 }
 showDecisions(container){container.innerHTML='';const choices=this.S.choices();if(!choices.length){const b=document.createElement('button');b.textContent=['archive','memory'].includes(this.S.phase)?say('展开证据比对','Open evidence comparison'):say('返回现场','Return to the scene');b.onclick=()=>{if(['archive','memory'].includes(this.S.phase)){this.conversation=null;this.tab='evidence';this.dialog.className='';this.renderBook();}else this.close();};container.append(b);return;}
  for(const choice of choices){const b=document.createElement('button');b.className='cp-choice';b.dataset.campaignChoice=choice.id;b.disabled=!choice.enabled;b.innerHTML=esc(local(choice.label))+(choice.reason?`<small>${esc(local(choice.reason))}</small>`:'');b.onclick=()=>{const ok=this.S.apply('choose',{id:choice.id,space:this.space});if(ok){this.close();this.afterAction(true);this.navigate();}};container.append(b);}
 }
 heritage(id){const note=NOTES[id]||NOTES['hall-history'];this.clearHeld();this.L.experience.menu(false);this.L.paused=true;this.shell(language()==='en'?note[1]:note[0],`<section class="cp-content"><p class="cp-copy">${esc(language()==='en'?note[3]:note[2])}</p><small>${id.startsWith('stpauls-')?say('资料依据：St Paul’s Cathedral · City of London · 参考重建','Reference: St Paul’s Cathedral · City of London · authored interpretation'):say('资料依据：UK Parliament · 场景为游戏参考重建','Reference: UK Parliament · authored game reconstruction')}</small><div class="cp-actions"><button data-return>${say('继续观览','Continue exploring')}</button></div></section>`);this.dialog.querySelector('[data-return]').onclick=()=>this.close();if(!this.dialog.open)this.dialog.showModal();}
 currentNearNote(){if(![3,4].includes(this.room?.id))return null;return this.room.evidence?.find(n=>Math.hypot(this.L.interiors.p.x-n.position.x,this.L.interiors.p.z-n.position.z)<2.5);}
 nearAction(){if(this.L.photo||this.L.paused||this.dialog.open||!this.L.inventory.alive)return false;if(this.caseTracking)return this.caseDirector.near();if(this.currentNearNote())return true;if(!this.tracking)return false;const o=this.storyObjective;if(this.space!==o.space||!this.position)return false;if(o.mechanic==='tones')return o.targets.some(q=>distance(this.position,q.position)<2.5);return ['hold','stealth','ritual','evidence','choice','photo'].includes(o.mechanic)&&o.target&&distance(this.position,o.target)<o.radius&&Math.abs(this.position[1]-o.target[1])<5;}
 consumeInteract(){if(!this.nearAction())return false;this.holding=true;this.touch();return true;}
 storyActionNearby(){const o=this.storyObjective;return this.tracking&&this.space===o.space&&(o.mechanic==='tones'?o.targets.some(q=>distance(this.position,q.position)<2.5):o.target&&distance(this.position,o.target)<o.radius);}
 openPhoto(){if(!this.tracking||this.S.phase!=='photograph'||this.L.paused||this.room||!this.L.inventory.alive)return false;const o=this.storyObjective,p=this.position;if(Math.hypot(p[0]-o.target[0],p[2]-o.target[2])>o.radius)return false;this.clearHeld();if(!this.L.photo)this.L.togglePhoto();this.continuity.alignPhoto();return true;}
 touch(){const note=this.currentNearNote();if(note&&!(this.storyActionNearby()&&['tones','ritual','evidence'].includes(this.storyObjective.mechanic))){this.heritage(note.id);return;}if(!this.tracking)return;const s=this.S,o=this.storyObjective;if(this.space!==o.space)return;if(o.mechanic==='tones'){const q=o.targets.find(q=>distance(this.position,q.position)<2.5);if(q){const ok=s.apply('tone',{id:q.id,space:this.space,position:this.position});storyChime(ok?q.id:'error');this.afterAction(ok);if(!ok)this.toast(this.feedback());}}
  else if(o.mechanic==='photo'){this.openPhoto();}
  else if(o.mechanic==='evidence'){this.open('evidence');}
  else if(o.mechanic==='choice'&&this.canDiscuss())this.beginConversation();
 }
 feedback(){return ({'wrong-tone':say('这次音色与档案不符。已经正确的部分保留；可在手记重听，或请求提示。','That tone does not match the archive. Correct progress is retained. Replay the record or ask for a hint.'),'photo-distance':say('还不在旧照片的机位附近。请按导航找到机位。','Find the old camera position using navigation.'),'photo-angle':say('机位正确；请对准证物铭牌编号。','Position found. Frame the evidence plaque number.'),'scanned':say('巡卫正在扫描。等光束过去再持续取证。','Warden sweep active. Wait for the beam to pass before copying.')})[this.S.feedback]||say('观察手记中的线索。','Check the notebook clue.');}
 navigate(){if(this.caseTracking)return this.caseDirector.navigate();const o=this.storyObjective;if(!this.tracking||['dormant','complete'].includes(o.phase))return;if(o.space.startsWith('interior:')){if(this.space===o.space)return;return this.L.gps.navigateInterior(+o.space.split(':')[1],{owner:'story'});}if(o.target){this.L.gps.select(o.target[0],o.target[2],local(o.title),'covenant',{owner:'story',y:o.target[1]});this.L.gps.commit();}}
 navigateCab(){const o=this.cab.objective;if(o.target){this.L.gps.select(o.target[0],o.target[2],say('夜行出租车','Night Taxi'),'night-cab',{owner:'cab'});this.L.gps.commit();}}
 onTransition(){this.lastPhase=null;this.lastStep=-1;this.save();this.navigate();this.renderHud(true);}
 afterAction(ok){if(ok){this.fx.pulse();this.save();this.renderHud(true);}}
 async escortPath(){if(this.routeBusy||!this.witness)return;this.routeBusy=true;const from={x:this.S.witnessPosition[0],z:this.S.witnessPosition[2]},goal=this.S.spot('nora');try{const path=await this.L.gps.ground.route(from,{x:goal[0],z:goal[2]});this.blockedAge=0;this.witnessRoute=path?.map(p=>Array.isArray(p)?{x:p[0],z:p[1]}:p);this.routeIndex=0;}finally{this.routeBusy=false;}}
 moveWitness(dt){const s=this.S;if(!this.witness){if(s.active)this.ensureWitness().catch(()=>{});return;}const r=this.witness.root,p=this.position;r.visible=!this.room&&['rescue','carry','witness','complete'].includes(s.phase);let speed=0;
  if(s.phase==='rescue')at(r.position,s.spot('rescue'));
  else if(s.phase==='carry'&&p)r.position.set(p[0]+1.6,p[1]+.1,p[2]);
  else if(s.phase==='witness'){if(s.step===0){at(r.position,s.witnessPosition);}else{if(!this.witnessRoute&&!this.routeBusy)this.escortPath();const a=s.witnessPosition;if(this.grounded&&distance(p,a)<20){while(this.witnessRoute&&this.routeIndex<this.witnessRoute.length&&Math.hypot(this.witnessRoute[this.routeIndex].x-a[0],this.witnessRoute[this.routeIndex].z-a[2])<.7)this.routeIndex++;const next=this.witnessRoute?.[this.routeIndex]||{x:p[0],z:p[2]},dx=next.x-a[0],dz=next.z-a[2],d=Math.hypot(dx,dz);if(d>.7){const step=Math.min(d,dt*1.65),x=a[0]+dx/d*step,z=a[2]+dz/d*step;if(!this.W.isWater(x,z)&&!this.W.collideCircle(x,z,.26).hit&&!this.W.isBuilding(x,z)){a[0]=x;a[2]=z;r.rotation.y=Math.atan2(dx,dz);speed=1.65;this.blockedAge=0;}else{this.blockedAge=(this.blockedAge||0)+dt;if(this.blockedAge>2){this.witnessRoute=null;this.blockedAge=0;}}}}at(r.position,a);}}
  else if(s.phase==='complete')at(r.position,s.spot('nora'));
  if(r.visible){
   if(s.phase==='rescue'&&p)r.rotation.y=Math.atan2(p[0]-r.position.x,p[2]-r.position.z);
   this.witness.update(dt,{speed});
   if(s.phase==='rescue'&&!this.reduced){
    const arm=r.getObjectByName('upperarm_r');
    if(arm)arm.rotateX(-.85-.22*Math.sin(this.phaseAge*4));
   }
  }
 }
 async makeEvacuees(){if(this.evacuees||this.evacueesLoading)return;this.evacueesLoading=true;try{this.evacuees=await Promise.all([createCivilianHost({identity:7}),createCivilianHost({identity:11}),createStoryPerson('civilian')]);this.evacuees.forEach((h,i)=>{this.W.scene.add(h.root);const p=this.S.spot('shelters')[i];at(h.root.position,p);h.escapePoint=[...p];for(const [dx,dz]of [[6,0],[-6,0],[0,6],[0,-6]])if(this.L.gps.ground.segment([p[0],p[2]],[p[0]+dx,p[2]+dz])){h.escapePoint=[p[0]+dx,0,p[2]+dz];break;}h.escapeAge=0;});}finally{this.evacueesLoading=false;}}
 updateEvacuees(dt){const s=this.S,visible=['riverChoice','riverRescue','riverPursuit','recovery'].includes(s.phase)&&!this.room;if(visible&&!this.evacuees)this.makeEvacuees().catch(()=>{});this.evacuees?.forEach((h,i)=>{h.root.visible=visible;if(!visible)return;if(s.phase==='riverChoice')h.departed=false;const point=s.spot('shelters')[i],released=s.phase==='riverRescue'&&(s.step>i||s.step===i&&(i===1?s.story.riverAid:i===2?s.story.riverWard&&s.hold>=2:s.hold>=4)||h.departed);if(released)h.departed=true;if(!['riverChoice','riverRescue'].includes(s.phase))h.departed=false;const focused=this.position&&distance(this.position,point)<6&&this.grounded;
  const moving=released&&(s.step>i||(i===1?focused:s.hold>0));h.escapeAge=released?(h.escapeAge||0)+(moving?dt:0):0;const t=Math.min(1,h.escapeAge/[5,8,6][i]),exit=h.escapePoint||point;h.root.position.set(point[0]+(exit[0]-point[0])*t,0,point[2]+(exit[2]-point[2])*t);if(released)h.root.rotation.y=Math.atan2(exit[0]-point[0],exit[2]-point[2]);h.update(dt,{speed:moving&&t<1?(i===1?.75:1.2):0,mood:i===1?'wary':'neutral'});});}
 updateDriver(dt){
  const active=this.enabled&&this.cabTracking&&!this.room&&(this.cab.phase==='pickup'||this.cab.phase==='route');
  if(!active){if(this.driver)this.driver.root.visible=false;return;}
  const pickup=this.cab.phase==='pickup'?this.cab.objective.target:this.pickupPoint;
  if(!pickup)return;
  this.pickupPoint=pickup;
  const W=this.W,view=W.camera.position;
  const d2=(view.x-pickup[0])**2+(view.z-pickup[2])**2;
  if(d2>60**2){if(this.driver)this.driver.root.visible=false;return;}
  if(!this.driver){
   if(!this.driverPending){
    this.driverPending=createCivilianHost({identity:17,role:'ed'}).then(host=>{
     this.driver=host;host.root.name='Ed / Night Cab';host.root.visible=false;
     W.scene.add(host.root);
    }).catch(error=>{console.warn('Night Cab driver unavailable',error);});
   }
   return;
  }
  const root=this.driver.root;
  if(!this.driverPoint||this.driverPoint.x!==pickup[0]||this.driverPoint.z!==pickup[2]){
   const [px,,pz]=pickup,r=W.nearestRoad(px,pz,12);
   if(!r)return;
   // Keep the investigation trigger in the original lane. Place Ed on the
   // nearest clear verge outside that lane, with the trigger still in view.
   let point;
   verge:for(const forward of [0,1.5,-1.5,3,-3,5,-5,7,-7])for(const side of [1,-1]){
    const offset=side*(r.width*.5+1.12);
    const x=r.x+r.dirZ*offset+r.dirX*forward,z=r.z-r.dirX*offset+r.dirZ*forward;
    if(!W.isWater(x,z)&&!W.isBuilding(x,z)&&!W.collideCircle(x,z,.43).hit){point={x,z};break verge;}
   }
   if(!point)return;
   this.driverPoint={x:px,z:pz};
   root.position.set(point.x,.06,point.z);
   root.rotation.y=Math.atan2(px-point.x,pz-point.z);
  }
  root.visible=true;
  const observer=W.controlledVehicle()?.group?.position||view;
  const look=Math.atan2(observer.x-root.position.x,observer.z-root.position.z)-root.rotation.y;
  this.driver.update(dt,{talking:d2<24**2,look,reduced:this.reduced});
 }
 update(dt){
  this.updateDriver(dt);
  this.age+=dt;this.phaseAge+=dt;if(this.pendingMenu&&!document.getElementById('loading')){this.pendingMenu=false;if(this.enabled&&this.S.phase==='dormant')this.presentation.openBackground();}
  this.caseDirector.update(dt);if(!this.enabled){this.tracking=false;this.cabTracking=false;this.hud.hidden=this.action.hidden=this.button.hidden=true;this.subtitle.textContent='';this.witness&&(this.witness.root.visible=false);this.evacuees?.forEach(h=>h.root.visible=false);this.fx.update(dt,{scene:this.room?.scene||this.W.scene,visible:false});return;}
  const s=this.S,o=this.storyObjective,paused=this.L.paused||!this.L.inventory.alive||(this.L.photo&&!this.L.photoActor),before=s.phase+':'+s.step;
  if(this.tracking&&!paused){this.moveWitness(dt);const quiet=this.continuity?this.continuity.scenes.hidden(dt):true;this.scanning=!quiet;s.tick(dt,{position:this.position,space:this.space,holding:this.holding||!!this.L.interiors.bridge.key('KeyE'),grounded:this.grounded,hidden:quiet,paused:false,witnessPosition:this.witness?.root.position.toArray(),evacuationClear:s.phase!=='riverRescue'||(this.evacuees?.[s.step]?.escapeAge||0)>=([5,8,6][s.step]||5)});this.updateEvacuees(dt);}
  if(this.cabTracking&&!paused){const v=this.W.controlledVehicle(),speed=Math.hypot(this.W.player.vx||0,this.W.player.vz||0);const prior=this.cab.phase+':'+this.cab.step;this.cab.tick(dt,{position:v.group.position.toArray(),mode:v.mode,kind:v.kind,speed});if(prior!==this.cab.phase+':'+this.cab.step){storyChime();this.navigateCab();const line=this.cab.dialogue(language())[0];if(line){this.subtitle.textContent=line.speaker+' · '+line.text;this.subtitleAge=0;this.history.push({phase:'cab-'+this.cab.phase,speaker:line.speaker,text:line.text});}if(this.cab.phase==='route')this.open('cab');this.save();}}
  for(const reward of s.pendingRewards()){if(s.claimReward(reward.id)){this.L.interiors.bridge.pay(-reward.amount);this.toast(say('章节完成 · £','Chapter complete · £')+reward.amount);this.save();}}
  for(const reward of this.cab.pendingRewards()){if(this.cab.claimReward(reward.id)){this.L.interiors.bridge.pay(-reward.amount);for(const person of ['sam','mara'])this.S.trust(person,this.cab.relationships[person]||0);this.toast(say('驾驶调查完成 · £','Driving investigation complete · £')+reward.amount);this.save();}}
  if(before!==s.phase+':'+s.step){this.fx.pulse();storyChime();this.save();}
  if(this.lastPhase!==s.phase||this.lastStep!==s.step){const changed=this.lastPhase!==s.phase;this.lastPhase=s.phase;this.lastStep=s.step;if(changed){this.phaseAge=0;this.witnessRoute=null;const line=s.dialogue(language())[0];if(line){this.subtitle.textContent=(PEOPLE[line.speaker]?.name||line.speaker)+' · '+line.text;this.subtitleAge=0;}}if(this.tracking)this.navigate();this.renderHud(true);}
  this.subtitle.hidden=this.dialog.open;this.subtitleAge=(this.subtitleAge||0)+dt;if(this.subtitleAge>9)this.subtitle.textContent='';
  const scene=this.room?.scene||this.W.scene,valid=this.tracking&&this.space===s.space&&!this.L.photo&&!paused;let targets=[];if(valid){if(o.mechanic==='tones')targets=o.targets.map(q=>q.position);else if(o.target&&!['choice','escort','complete','dormant'].includes(o.mechanic))targets=[o.target];}
  if(!this.caseTracking)this.fx.update(dt,{scene,visible:valid,targets,holding:o.holdSeconds?s.hold/o.holdSeconds:0,shieldPosition:s.phase==='carry'&&this.witness?this.witness.root.position.toArray():['rescue','riverRescue'].includes(s.phase)&&s.hold>0?o.target:null,scanning:o.mechanic==='stealth'&&this.scanning,reducedMotion:this.reduced});
  this.button.hidden=!this.enabled||!!document.getElementById('loading')||this.L.photo||!!document.getElementById('interior-loading')&&!document.getElementById('interior-loading').hidden;document.body.classList.toggle('campaign-running',this.tracking&&s.active&&s.phase!=='complete');
  if(this.age>=.15){this.age=0;this.renderHud();}
 }
 renderHud(force=false){if(this.caseTracking)return this.caseDirector.hud();const s=this.S,o=this.cabTracking?this.cab.objective:s.objective;this.button.textContent=say('誓约手记','Covenant journal');this.hud.hidden=(!this.tracking&&!this.cabTracking)||this.L.photo||this.L.paused||s.phase==='dormant'&&!this.cabTracking||s.phase==='complete'&&!this.cabTracking;const titles=local(o.title),hint=local(o.hint||o.description);this.hud.querySelector('small').textContent=this.cabTracking?say('夜行出租车 · 驾驶调查','NIGHT TAXI · INVESTIGATION'):(language()==='zh'?(chapterForPhase(s.phase,s.recoveryFrom).number==='PROLOGUE'?'序章 · ':'')+chapterForPhase(s.phase,s.recoveryFrom).zh:chapterForPhase(s.phase,s.recoveryFrom).number+' · '+chapterForPhase(s.phase,s.recoveryFrom).en);this.hud.querySelector('strong').textContent=titles;this.hud.querySelector('p').textContent=hint;const meter=this.hud.querySelector('meter');meter.hidden=!o.holdSeconds;meter.value=(o.hold||0)/(o.holdSeconds||1);this.hud.querySelector('output').textContent=o.remaining>0&&o.timed!==false?Math.ceil(o.remaining)+'s':o.total>1?(o.progress||o.step||0)+' / '+o.total:'';if(this.room&&o.space===this.space&&o.target&&o.mechanic!=='tones'){const d=distance(this.position,o.target);this.hud.querySelector('output').textContent+=' · '+Math.ceil(d)+' m';}if(s.phase==='riverRescue'&&s.hold>=4)this.hud.querySelector('output').textContent=say('保护已稳定 · 等待居民通过','Shield stable · wait for people to pass');if(s.feedback==='wake')this.hud.querySelector('output').textContent=say('乱流减速 · 绕开橙色区域','Turbulence · leave the orange wake');
  if(s.feedback==='escort-wait')this.hud.querySelector('output').textContent=say('证人正在等候 · 手记可安全会合','Witness waiting · Regroup via the journal');
  const near=this.nearAction();this.action.hidden=!near||this.L.paused||this.L.photo;let action=this.currentNearNote()&&!(this.storyActionNearby()&&['tones','ritual','evidence'].includes(o.mechanic))?say('E · 阅读建筑资料','E · Read heritage note'):o.mechanic==='tones'?say('E · 触碰 · ','E · Touch · ')+({ebb:say('退潮','Ebb'),voice:say('人声','Voice'),return:say('归还','Return')}[o.targets.find(t=>distance(this.position,t.position)<2.5)?.id]||''):o.mechanic==='photo'?say('E · 打开相机取证','E · Open evidence camera'):o.mechanic==='evidence'?say('E · 打开证据比对','E · Compare evidence'):o.mechanic==='choice'?say('E · 交谈与选择','E · Talk and decide'):say('按住 E · ','Hold E · ')+({'recover-bag':say('取回急救包','Recover first-aid bag'),shield:say('施放保护','Protect'),release:say('解除结界','Release'),listen:say('听取证词','Listen'),copy:say('取证','Copy'),stabilize:say('支撑结界','Stabilise')}[o.action]||local(o.action)||say('完成印记','Complete the mark'));this.action.textContent=action;if(o.mechanic==='stealth')this.action.textContent+=this.scanning?say(' · 扫描中，等待',' · Sweep active; wait'):say(' · 安全间隙',' · Clear interval');
 }
}
