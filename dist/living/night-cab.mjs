// Optional original-fiction driving investigation. No real-night gate or crime.
const words=(zh,en)=>({zh,en});
const copy=o=>JSON.parse(JSON.stringify(o));
const clamp=(n,a,b,f=0)=>Number.isFinite(n)?Math.max(a,Math.min(b,n)):f;
const point=v=>{const p=Array.isArray(v)?v:v&&[v.x,v.y,v.z];return p?.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<10000)?[...p]:null;};
const DEFAULTS={pickup:[-120,0,-20],scenic:[[-235,0,35],[-310,0,120],[-430,0,230]],shortcut:[[-155,0,-45],[-235,0,-25],[-310,0,10]]};
const REWARD='night-cab-case';
const LABELS=[words('第一站：停稳，再播放','First stop: park, then play'),words('第二站：核对缺失的十三秒','Second stop: check the missing thirteen seconds'),words('第三站：核对最后一段记录','Third stop: check the final record')];
const SCRIPT={
 "pickup": [
  {
   "speaker": "Ed",
   "text": {
    "zh": "我是 Ed，这辆车的司机。昨晚的预约又响了，可下单的人三年前就不再坐我的车。",
    "en": "Ed. I drive this cab. Last night’s booking came through again. The woman who made it stopped riding with me three years ago."
   },
   "recorded": false
  },
  {
   "speaker": "Ed",
   "text": {
    "zh": "这回你开，我坐副驾调录音。先在路边停稳，别挡住后面的车。",
    "en": "You drive this time; I’ll work the recording from the passenger seat. Pull in safely first. Don’t block the traffic."
   },
   "recorded": false
  }
 ],
 "route": [
  {
   "speaker": "Ed",
   "text": {
    "zh": "Imogen 的录音留了两条线。沿河停车，能听完她的话；走近路，可以赶上计价器跳段的时间，但会漏掉一部分解释。",
    "en": "Imogen’s recording gives us two routes. Stop along the river and we can hear her out. Take the shortcut and we can time the meter fault, but we’ll miss part of her explanation."
   },
   "recorded": false
  }
 ],
 "departure": [
  {
   "speaker": "Ed",
   "text": {
    "zh": "先到标记的停车点。录音还没开始，别把车停在路中央等。",
    "en": "Head for the marked stop. The recording hasn’t started yet. No need to wait in the middle of the road."
   },
   "recorded": false
  }
 ],
 "scenic": [
  {
   "speaker": "Imogen",
   "text": {
    "zh": "别开到我家门口。前面路口停就好。我丈夫还不知道我来过这里。",
    "en": "Not outside my house. The next junction will do. My husband doesn’t know I’ve been here."
   },
   "recorded": true
  },
  {
   "speaker": "Ed",
   "text": {
    "zh": "听时间码。不是别人剪掉了那十三秒，是她按了暂停。她还在车上，我记得后视镜里有她。",
    "en": "Watch the timecode. Nobody cut those thirteen seconds; she pressed pause. She was still in the cab. I remember her in the mirror."
   },
   "recorded": false
  },
  {
   "speaker": "Imogen",
   "text": {
    "zh": "这段话可以交给 Nora。地址那段不要放。如果有人问，先让我自己跟他们说。",
    "en": "You can give this part to Nora. Leave out the address. If anyone asks, let me speak to them first."
   },
   "recorded": true
  }
 ],
 "shortcut": [
  {
   "speaker": "Ed",
   "text": {
    "zh": "就是这个转角。车还在走，计价器却少了十三秒。先记时间，别替它编理由。",
    "en": "This corner. The cab keeps moving, but the meter loses thirteen seconds. Log the time before we start explaining it."
   },
   "recorded": false
  },
  {
   "speaker": "Imogen",
   "text": {
    "zh": "……不用等我到门口。那一段，把门牌……",
    "en": "…you don’t have to wait outside. That part—the house number…"
   },
   "recorded": true
  },
  {
   "speaker": "Ed",
   "text": {
    "zh": "计价记录齐了，授权那段没收完整。Sam 能拿它对修订时间，Nora 不能拿它替 Imogen 表态。",
    "en": "We have the meter record, but not the whole permission. Sam can use it to check revision times. Nora can’t use it to speak for Imogen."
   },
   "recorded": false
  }
 ],
 "complete": [
  {
   "speaker": "Ed",
   "text": {
    "zh": "车费付过了。想再核一遍路线就说，我不会拿同一张单再收你一次。",
    "en": "The fare is paid. Say if you want to check the route again. I’m not charging the same booking twice."
   },
   "recorded": false
  }
 ]
};

export class CabMystery{
 constructor(raw={}){
  if(!raw||typeof raw!=='object')raw={};this.version=2;
  this.phase=['dormant','pickup','route','drive','complete'].includes(raw.phase)?raw.phase:'dormant';
  this.route=['scenic','shortcut'].includes(raw.route)?raw.route:null;
  if(['drive','complete'].includes(this.phase)&&!this.route)this.phase='route';
  this.step=Math.floor(clamp(raw.step,0,2));this.heard=this.phase==='complete'?3:this.phase==='drive'?Math.min(this.step,Math.floor(clamp(raw.heard,0,3,this.step))):0;this.hold=clamp(raw.hold,0,3);this.speeding=clamp(raw.speeding,0,20);
  this.evidence=[...new Set((Array.isArray(raw.evidence)?raw.evidence:[]).filter(x=>['fare-consent','meter-pattern'].includes(x)))];
  this.relationships={mara:Math.round(clamp(raw.relationships?.mara,-1,1)),sam:Math.round(clamp(raw.relationships?.sam,-1,1)),ed:Math.round(clamp(raw.relationships?.ed,-1,2))};
  this.rewarded=raw.rewarded===true;this.feedback=['need-cab','slow-down','stopping','wrong-route'].includes(raw.feedback)?raw.feedback:null;
  this._locations=copy(DEFAULTS);this.checkpoint=raw.checkpoint&&typeof raw.checkpoint==='object'?new CabMystery({...raw.checkpoint,checkpoint:null}).snapshot(false):null;
 }
 configure(locations={}){const pickup=point(locations.pickup);if(pickup)this._locations.pickup=pickup;for(const id of ['scenic','shortcut'])if(Array.isArray(locations[id])&&locations[id].length===3&&locations[id].every(point))this._locations[id]=locations[id].map(point);return this;}
 get objective(){
  const drive=this.phase==='drive',pickup=this.phase==='pickup';
  const target=pickup?this._locations.pickup:drive?this._locations[this.route][this.step]:null;
  const hint=pickup?words('驾驶出租车靠近 Ed，在路边安全停住三秒。','Drive a cab to Ed and stop safely at the kerb for three seconds.'):this.phase==='route'?SCRIPT.route[0].text:drive?this.route==='scenic'?words('沿河慢行；在标记处停车三秒，听完录音。离开出租车会暂停取证。','Take the river route; stop at the mark for three seconds to hear the recording. Leaving the cab pauses the investigation.'):words('沿捷径追踪计价器节拍；通过每个标记时保持步行速度三秒。无需超速。','Trace the meter rhythm on the shortcut; remain at walking speed near each mark for three seconds. Speeding is unnecessary.'):this.phase==='complete'?words('调查完成：保留证据，同时尊重乘客未公开的地址。','Case closed: preserve the evidence and respect the passenger’s private address.'):words('可选驾驶支线。旧录音保留了夜晚的记忆，无需等待现实夜间。','Optional driving investigation. The recording preserves a night memory; no need to wait for night.');
  return {phase:this.phase,space:'world',title:words('夜行出租车','Night Cab'),hint:copy(hint),mechanic:pickup||drive?'drive-stop':this.phase==='route'?'choice':this.phase,target:target?[...target]:null,targets:drive?copy(this._locations[this.route]):[],step:this.step,total:3,hold:this.hold,holdSeconds:3,radius:pickup?9:12,maxSpeed:pickup||this.route==='scenic'?1.2:3.5,requiredMode:'drive',requiredKind:'cab',label:drive?copy(LABELS[this.step]):null,feedback:this.feedback,optional:true};
 }
 choices(){return this.phase==='route'?[{id:'scenic',enabled:true,label:words('沿河：停车聆听，获得自愿证词','River route: stop and listen for voluntary testimony')},{id:'shortcut',enabled:true,label:words('捷径：追踪计价节拍，保留匿名数据','Shortcut: follow meter rhythms and keep anonymous data')}]:[];}
 dialogue(language='zh'){
  const lang=language==='en'?'en':'zh';let lines;
  if(this.phase==='dormant'||this.phase==='pickup')lines=SCRIPT.pickup;
  else if(this.phase==='route')lines=SCRIPT.route;
  else if(this.phase==='drive')lines=this.heard?[SCRIPT[this.route][this.heard-1]]:SCRIPT.departure;
  else lines=[SCRIPT[this.route||'scenic'][2],...SCRIPT.complete];
  return lines.map(line=>({speaker:line.speaker,recorded:line.recorded,text:line.text[lang]}));
 }
 // A notebook may replay completed stops, never a future recording. The live
 // subtitle uses dialogue()[0], which is the stop just completed, not the next.
 transcript(language='zh'){
  const lang=language==='en'?'en':'zh',lines=[...SCRIPT.pickup];
  if(this.route){lines.push(...SCRIPT.route,...SCRIPT[this.route].slice(0,this.heard));if(this.phase==='complete')lines.push(...SCRIPT.complete);}
  return lines.map(line=>({speaker:line.speaker,recorded:line.recorded,text:line.text[lang]}));
 }

 apply(event,payload={}){
  if(event==='start'&&this.phase==='dormant'){this.phase='pickup';this.hold=0;this.checkpoint=this.snapshot(false);return true;}
  if(event==='choose'&&this.phase==='route'&&['scenic','shortcut'].includes(payload?.id)){this.route=payload.id;this.phase='drive';this.step=0;this.heard=0;this.hold=0;this.speeding=0;this.feedback=null;this.checkpoint=this.snapshot(false);return true;}
  if(event==='retry'&&this.checkpoint){const rewarded=this.rewarded,locations=this._locations,saved=copy(this.checkpoint);Object.assign(this,new CabMystery(saved));this._locations=locations;this.rewarded||=rewarded;this.checkpoint=saved;return true;}
  if(event==='claimReward')return this.claimReward(payload?.id);
  return false;
 }
 tick(dt,context={}){
  if(!Number.isFinite(dt)||dt<=0||context.paused||!['pickup','drive'].includes(this.phase))return false;
  const d=Math.min(dt,1),pos=point(context.position),o=this.objective;
  if(context.mode!=='drive'||context.kind!=='cab'){this.feedback='need-cab';this.hold=0;return false;}
  if(!pos||!Number.isFinite(context.speed))return false;
  const close=Math.hypot(pos[0]-o.target[0],pos[2]-o.target[2])<=o.radius&&Math.abs(pos[1]-o.target[1])<6;
  if(!close){this.hold=0;this.feedback=null;return false;}
  if(Math.abs(context.speed)>o.maxSpeed){this.hold=0;this.feedback='slow-down';if(Math.abs(context.speed)>8)this.speeding=Math.min(20,this.speeding+d);return false;}
  this.feedback='stopping';this.hold+=d;if(this.hold+1e-6<3)return false;
  this.hold=0;this.feedback=null;
  if(this.phase==='pickup'){this.phase='route';return true;}
  this.heard=Math.max(this.heard,this.step+1);if(this.step<2){this.step++;return true;}
  this.phase='complete';const id=this.route==='scenic'?'fare-consent':'meter-pattern';if(!this.evidence.includes(id))this.evidence.push(id);
  this.relationships[this.route==='scenic'?'mara':'sam']=1;this.relationships.ed=this.speeding>=8?-1:2;return true;
 }
 pendingRewards(){return this.phase==='complete'&&!this.rewarded?[{id:REWARD,amount:18}]:[];}
 claimReward(id){if(id!==REWARD||this.phase!=='complete'||this.rewarded)return false;this.rewarded=true;return true;}
 snapshot(checkpoint=true){return {version:2,phase:this.phase,route:this.route,step:this.step,heard:this.heard,hold:this.hold,speeding:this.speeding,evidence:[...this.evidence],relationships:{...this.relationships},rewarded:this.rewarded,feedback:this.feedback,checkpoint:checkpoint&&this.checkpoint?copy({...this.checkpoint,checkpoint:null}):null};}
}

// Optional downstream reactions: evidence changes what can be registered or published.
export const CAB_FOLLOWUP={
 "fare-consent": {
  "sam": {
   "zh": "录音里明确说了哪段可以留下。我会照授权登记，地址那一栏留空。",
   "en": "The recording says exactly which part may be kept. I’ll register that permission and leave the address blank."
  },
  "nora": {
   "zh": "她愿意把这段话给我，那就先听她怎么说。照片上的地址我会遮住。",
   "en": "She agreed to give me these words. Then we listen to what she says. I’ll obscure the address in the photograph."
  }
 },
 "meter-pattern": {
  "sam": {
   "zh": "少掉的十三秒和修订栏对上了。这能证明记录被动过，不能证明 Imogen 同意公开身份。",
   "en": "The missing thirteen seconds match the revision entry. This proves the record was altered, not that Imogen agreed to be identified."
  },
  "nora": {
   "zh": "计价异常可以刊。她是谁、住哪里，先别根据一串时间替她回答。",
   "en": "We can publish the meter fault. A set of timestamps does not let us answer who she is or where she lives."
  }
 }
};
