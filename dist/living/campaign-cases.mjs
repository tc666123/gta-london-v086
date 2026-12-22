import * as T from 'three';
import {CASE_IDS,STORIES,FRAGMENTS} from './story-cases.mjs?v=0940';
import {storyChime} from './covenant-effects.mjs';
import {createCivilianHost} from './near-civilians.mjs?v=0950';
const lang=()=>globalThis.GtaPresentation?.language==='en'?'en':'zh';
const tr=(zh,en)=>lang()==='en'?en:zh;
const loc=q=>q[lang()];
const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.type='button';b.onclick=fn;return b;};
const line=(el,txt,cls='cp-copy')=>{const p=document.createElement('p');p.className=cls;p.textContent=txt;el.append(p);};
export class CaseDirector{
 constructor(D){
  this.D=D;this.hosts={};this.saveAge=0;
  addEventListener('gta-photo-captured',e=>{
   const q=this.q,d=e.detail;
   if(!D.caseTracking||q.active!=='photographer'||!D.L.photo||D.room||d?.type!=='photo'||q.frames===2)return;
   if(!q.match(d.camera,d.direction)){D.toast(tr('重合十字，再按快门。','Line up the crosses before taking the photo.'));return;}
   q.frames++;D.save();this.navigate();storyChime();
   D.toast(q.frames===2?tr('2/2 · 退出相机核对署名','2/2 · Exit the camera and compare credits'):tr('1/2 · 退出相机，前往第二机位','1/2 · Exit the camera for the second view'));
  });
 }
 get q(){return this.D.S.cases;}
 resolve(){
  const D=this.D,ground=D.L.gps.ground,p=D.W.scene.getObjectByName('Somerset House · south courtyard pavilion')?.position||{x:-65,z:62};
  const frames=[-1,1].map((sign,i)=>{
   const a=D.resolve([p.x+sign*12,0,p.z-22]);
   return {position:[a[0],1.75,a[2]],aim:[p.x,i?8:4,p.z]};
  });
  const start=D.S.spot('witness'),finish=D.S.spot('nora');
  let end=finish;
  outer:for(const r of [16,12,8,5]){
   for(let i=0;i<16;i++){
    const x=start[0]+Math.sin(i*Math.PI/8)*r,z=start[2]+Math.cos(i*Math.PI/8)*r;
    if(ground.segment([start[0],start[2]],[x,z])){end=[x,0,z];break outer;}
   }
  }
  const dock=D.resolve([-415,0,815]);
  this.q.sites={frames,rain:{start,end},river:{dock,fast:D.resolve([dock[0]+30,15,dock[2]+10],true),high:D.resolve([dock[0]+70,32,dock[2]-28],true)},seals:[D.S.spot('safe'),D.S.spot('archive'),D.resolve([-570,0,1050])]};
 }
 navigate(){
  const D=this.D,o=D.caseObjective;
  if(!o)return;
  D.L.gps.select(o.target[0],o.target[2],loc(o.title),'covenant',{owner:'story',y:o.target[1]});
  D.L.gps.commit();
 }
 book(body){
  const D=this.D,q=this.q;
  line(body,tr('接取支线会暂停主线计时。可随时返回，已完成的步骤会保留。','Following a case pauses the main clock. Switch at any time without losing completed steps.'),'cp-note');
  if(D.caseTracking)body.append(button(tr('暂停支线并返回主线','Resume main story'),()=>{D.tracking=true;D.L.gps.clear();D.close();D.navigate();D.save();}));
  for(const id of CASE_IDS){
   const data=STORIES[id],done=q.done[id],article=document.createElement('article');
   line(article,loc(data.title),'cp-heading');
   line(article,data.name+' · '+loc(data.intro));
   if(done)line(article,'✓ '+loc(data.choices[done][1]),'cp-cause');
   else if(!q.unlocked(id,D.S))line(article,loc(data.unlock),'cp-note');
   else{
    if(q.active===id)line(article,loc(q.objective.hint),'cp-cause');
    const b=button(q.active===id?tr('返回现场','Back to the scene'):tr('跟进这条线索','Follow this lead'),()=>{
     if(!q.start(id,D.S))return;
     D.tracking=false;D.cabTracking=false;
     D.witness&&(D.witness.root.visible=false);
     D.evacuees?.forEach(h=>h.root.visible=false);
     D.close();this.navigate();D.save();this.say(data.name,loc(data.intro));
    });
    b.dataset.caseStart=id;article.append(b);
   }
   if(id==='oath')for(const i of q.seals)line(article,loc(FRAGMENTS[i]),'cp-note');
   body.append(article,document.createElement('hr'));
  }
 }
 near(){
  const D=this.D;
  return D.caseTracking&&!D.room&&!D.L.paused&&!D.L.photo&&D.L.inventory.alive&&D.L.drive.getMode()==='walk'&&this.q.nearby(D.position);
 }
 say(speaker,text){
  const D=this.D;
  D.continuity.say({speaker,text});
  if(!D.history.some(h=>h.text===text)){D.history.push({speaker,text,phase:'side'});D.save();}
 }
 touch(){
  const D=this.D,q=this.q;
  if(!this.near())return;
  const o=q.objective,m=o.mechanic;
  if(m==='cross'){if(!D.grounded)D.toast(tr('请先落地。','Land first.'));return;}
  if(m==='reframe'){
   D.clearHeld();D.L.togglePhoto();D.L.setPhotoActor?.(false);
   const frame=q.sites.frames[q.frames],c=D.W.camera,controls=D.L.bridge.controls;
   c.position.fromArray(frame.position);controls.target.fromArray(frame.aim);controls.target.x+=q.frames?4:-4;controls.target.lerp(c.position,.9);controls.update();return;
  }
  if(m==='catch'&&!globalThis.game?.player?.flight){D.toast(tr('需要展翼飞行。','Unfold your wings to fly.'));return;}
  if(['catch','return','collect'].includes(m)){this.apply(m);return;}
  this.prompt();
 }
 prompt(error=false){
  const D=this.D,q=this.q,id=q.active,data=STORIES[id],m=q.objective.mechanic;
  D.clearHeld();D.L.paused=true;document.exitPointerLock?.();
  D.shell(data.name+' · '+loc(data.title),'<section class="cp-content"></section>');
  const body=D.dialog.querySelector('section');
  const choose=(label,value)=>{const b=button(label,()=>this.apply(m,value));b.className='cp-choice';b.dataset.caseChoice=value;body.append(b);};
  if(m==='sequence'&&q.order<3){
   line(body,error?tr('顺序不符。看清开门、点灯和熄灯的关系，再试一次。','That order cannot work. Check when the lamp went out and try again.'):tr('还原当晚的顺序','Reconstruct the shift')+' · '+q.order+' / 3');
   FRAGMENTS.forEach((a,i)=>{if(![1,2,0].slice(0,q.order).includes(i))choose(loc(a),i);});
  }else if(m==='statement'){
   line(body,loc(data.choices[q.helper][1]));
   choose(tr('尊重 Ellis 的决定','Accept Ellis’s terms'),q.helper);
  }else{
   line(body,m==='credits'?tr('冲洗单 17A · Arthur + Ada。展签 17A · Arthur。冲洗单背面写着：第二张由 Ada 按快门。','Lab slip 17A · Arthur + Ada. Wall label 17A · Arthur. The lab slip credits Ada with taking the second exposure.'):m==='sequence'?tr('门卫回来时没有问姓名，只问她要哪种纸。Kit 把两份回执都递给了她。','The porter came back and asked which paper she wanted. Kit offered her both copies.'):loc(data.intro));
   for(const [key,[label]]of Object.entries(data.choices))choose(loc(label),key);
  }
  if(!D.dialog.open)D.dialog.showModal();
  body.querySelector('button')?.focus({preventScroll:true});
 }
 apply(m,choice){
  const D=this.D,q=this.q,id=q.active,data=STORIES[id];
  if(!D.caseTracking||!q.act(m,{choice,space:D.space,position:D.position,airborne:!!globalThis.game?.player?.flight})){
   if(m==='sequence'&&D.caseTracking){storyChime('error');this.prompt(true);}return;
  }
  storyChime();D.fx.pulse();
  if(m==='sequence'&&q.active){this.prompt();return;}
  if(D.dialog.open)D.close();
  if(!q.active){
   const done=q.done[id];
   // Apply trust once and keep a main-checkpoint retry from stripping it.
   const person=id==='rain'?done:id==='photographer'?'nora':id==='river'?'mara':'sam';
   D.S.trust(person,1);
   if(D.S.checkpoint)D.S.checkpoint.relationships[person]=Math.min(3,D.S.checkpoint.relationships[person]+1);
   D.L.gps.clear();D.tracking=true;D.navigate();
   this.say(data.name,loc(data.choices[done][1]));
   D.toast(loc(data.title)+' ✓ · '+person[0].toUpperCase()+person.slice(1)+' +1');
  }else{
   this.navigate();
   this.say(data.name,m==='collect'?loc(FRAGMENTS[q.seals.at(-1)]):loc(q.objective.hint));
  }
  D.renderHud(true);D.save();
 }
 hud(){
  const D=this.D,q=this.q,o=q.objective;
  if(!o)return;
  D.button.textContent=tr('誓约手记','Covenant journal');D.hud.hidden=D.L.photo||D.L.paused;
  D.hud.querySelector('small').textContent=tr('伦敦支线','LONDON STORIES');
  D.hud.querySelector('strong').textContent=loc(o.title);
  D.hud.querySelector('p').textContent=loc(o.hint);
  const progress=q.active==='rain'?q.crossing:q.active==='oath'?q.seals.length/3:q.active==='photographer'?q.frames/2:q.caught?.5:0;
  D.hud.querySelector('output').textContent=q.active==='river'&&q.line?Math.ceil(q.time)+' s':Math.floor(progress*100)+'%';
  const meter=D.hud.querySelector('meter');meter.hidden=false;meter.value=progress;
  D.action.hidden=!this.near();
  D.action.textContent='E · '+loc(o.action)+(o.mechanic==='cross'?' '+Math.round(progress*100)+'%':'');
 }
 photoFrame(el){
  const D=this.D,q=this.q;
  el.hidden=!D.L.photo||q.active!=='photographer'||q.frames===2;
  if(el.hidden)return;
  const camera=D.W.camera,mark=el.querySelector('.cp-photo-target'),v=new T.Vector3().fromArray(q.sites.frames[q.frames].aim).project(camera);
  const aligned=q.match(camera.position.toArray(),camera.getWorldDirection(new T.Vector3()).toArray());
  mark.hidden=v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1;
  mark.style.left=(v.x+1)*50+'%';mark.style.top=(1-v.y)*50+'%';mark.dataset.aligned=String(aligned);
  mark.querySelector('small').textContent=aligned?tr('已对齐 · 拍摄','Aligned · shoot'):tr('旧构图','Old framing');
  el.querySelector('p').textContent=aligned?tr('按快门记录构图','Press the shutter'):tr('拖动相机，让小方框对准画面中心。','Drag the camera to centre the small square.');
  el.querySelector('button').hidden=true;
 }
 host(key,identity){
  if(!(key in this.hosts)){
   this.hosts[key]=null;
   createCivilianHost({identity}).then(h=>{h.root.visible=false;this.D.W.scene.add(h.root);this.hosts[key]=h;}).catch(()=>{this.hosts[key]=false;});
  }
  return this.hosts[key];
 }
 update(dt){
  const D=this.D,q=this.q;
  for(const h of Object.values(this.hosts))if(h)h.root.visible=false;
  if(!D.caseTracking)return;
  const visible=!D.room&&!D.L.photo,paused=D.L.paused||!visible||!D.L.inventory.alive||D.L.drive.getMode()!=='walk';
  const old=q.crossing,change=q.tick(dt,{position:D.position,grounded:D.grounded,holding:D.holding,paused,space:D.space});
  if(change){
   if(change==='retry')this.say('Jo',tr('没赶上。吊篮回到起点了，回来换线再试。','Missed the handover. Come back and rig another line.'));
   else this.say('Ellis',tr('到了，等一下。我想好了。','Here we are. Wait. I’ve decided.'));
   this.navigate();D.save();D.renderHud(true);
  }
  const o=q.objective,p=D.position;
  let shieldPosition=null;
  if(visible&&p&&['rain','river'].includes(q.active)){
   const rain=q.active==='rain',position=rain?q.walker:q.sites.river.dock;
   const h=this.host(q.active,rain?14:9);
   if(h){
    h.root.visible=true;h.root.position.fromArray(position);
    const target=rain&&old!==q.crossing?q.sites.rain.end:p;
    h.root.rotation.y=Math.atan2(target[0]-position[0],target[2]-position[2]);
    h.update(paused?0:dt,{speed:rain&&old!==q.crossing?1.25:0,mood:rain?'wary':'neutral'});
   }
   if(rain&&q.helper&&D.holding&&q.nearby(p))shieldPosition=q.walker;
   if(!rain&&q.line){
    const passenger=this.host('passenger',4);
    shieldPosition=q.caught?[p[0]+1.4,p[1],p[2]]:q.sling;
    if(passenger){passenger.root.visible=true;passenger.root.position.fromArray(shieldPosition);passenger.update(paused?0:dt,{mood:'wary'});}
   }
   if(!paused&&(q.line||q.helper)&&(this.saveAge+=dt)>3){this.saveAge=0;D.save();}
  }
  const targets=q.active==='oath'&&q.seals.length<3?q.sites.seals.filter((a,i)=>!q.seals.includes(i)):[o.target];
  D.fx.update(paused?0:dt,{scene:D.W.scene,visible,targets,shieldPosition,holding:shieldPosition?1:0,reducedMotion:D.reduced});
 }
}
