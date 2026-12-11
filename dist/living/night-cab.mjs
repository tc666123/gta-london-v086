// Optional original-fiction driving investigation. No real-night gate or crime.
const words=(zh,en)=>({zh,en});
const copy=o=>JSON.parse(JSON.stringify(o));
const clamp=(n,a,b,f=0)=>Number.isFinite(n)?Math.max(a,Math.min(b,n)):f;
const point=v=>{const p=Array.isArray(v)?v:v&&[v.x,v.y,v.z];return p?.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<10000)?[...p]:null;};
const DEFAULTS={pickup:[-120,0,-20],scenic:[[-235,0,35],[-310,0,120],[-430,0,230]],shortcut:[[-155,0,-45],[-235,0,-25],[-310,0,10]]};
const REWARD='night-cab-case';
const LABELS=[words('旧车站：听完第一段录音','Old stand: hear the first recording'),words('第二次上客：寻找背景中的钟声','Second pickup: isolate the bell in the background'),words('终点：把选择权交还乘客','Destination: return the choice to the passenger')];
const SCRIPT={
 pickup:[words('Ed：这辆车每晚都收到同一个预约。不是闹鬼，是一段旧录音有人不肯删。你来开，我来听。','Ed: This cab receives the same booking every night. No ghost: an old recording someone refuses to delete. You drive; I will listen.'),words('这是誓约留下的夜行记忆，白天也能调查。使用一辆出租车，在路边安全停车，让 Ed 上车。','This is a night journey preserved by the fictional Covenant; you may investigate by day. Use a cab and stop safely at the kerb for Ed.')],
 route:[words('录音里的 Imogen 留了两条路。沿河能听见她亲口解释；捷径能让计价器和钟声对上，但她没有答应公开每一个停靠点。','Imogen left two routes in the recording. The river route contains her explanation. The shortcut aligns the meter with the bells, but she never agreed to disclose every stop.')],
 scenic:[words('Imogen：第一晚我让司机等等。我以为被记住就不会消失，后来发现，被记住也可能永远无法离开。','Imogen: The first night I asked the driver to wait. I thought being remembered meant I could not disappear. Later I learned it could also mean never being allowed to leave.'),words('Ed：背景里少了一声钟。是她自己关掉了录音，不是有人删除了她。你停下来之后，我们才听见呼吸声。','Ed: A bell is missing in the background. She stopped the recording herself; nobody erased her. Only when you stopped could we hear her breathing.'),words('Imogen：我同意你保留这段话，不同意你公布我的家。请告诉后来的人，缺失的地址也可能是一个答案。','Imogen: You may keep these words. You may not publish my home. Tell whoever comes later: a missing address can also be an answer.')],
 shortcut:[words('Ed：计价器每经过这个路口就少十三秒。数据能证明修订发生过，但证明不了谁愿意被找到。','Ed: The meter loses thirteen seconds at this junction. The data proves a revision happened, not who wants to be found.'),words('Ed：我们赶上了第三次钟声。背景里的门牌被刻意剪掉了；我可以把异常交给 Sam，但地址仍然归她。','Ed: We caught the third bell. The house number was deliberately cut from the recording. I can give Sam the anomaly; the address remains hers.'),words('Imogen：你走了捷径。那么把计价记录留下，把我的去处留给我。不是每个谜都欠你一个名字。','Imogen: You took the shortcut. Then keep the meter record and leave my destination to me. Not every mystery owes you a name.')],
};

export class CabMystery{
 constructor(raw={}){
  if(!raw||typeof raw!=='object')raw={};this.version=1;
  this.phase=['dormant','pickup','route','drive','complete'].includes(raw.phase)?raw.phase:'dormant';
  this.route=['scenic','shortcut'].includes(raw.route)?raw.route:null;
  if(['drive','complete'].includes(this.phase)&&!this.route)this.phase='route';
  this.step=Math.floor(clamp(raw.step,0,2));this.hold=clamp(raw.hold,0,3);this.speeding=clamp(raw.speeding,0,20);
  this.evidence=[...new Set((Array.isArray(raw.evidence)?raw.evidence:[]).filter(x=>['fare-consent','meter-pattern'].includes(x)))];
  this.relationships={mara:Math.round(clamp(raw.relationships?.mara,-1,1)),sam:Math.round(clamp(raw.relationships?.sam,-1,1)),ed:Math.round(clamp(raw.relationships?.ed,-1,2))};
  this.rewarded=raw.rewarded===true;this.feedback=['need-cab','slow-down','stopping','wrong-route'].includes(raw.feedback)?raw.feedback:null;
  this._locations=copy(DEFAULTS);this.checkpoint=raw.checkpoint&&typeof raw.checkpoint==='object'?new CabMystery({...raw.checkpoint,checkpoint:null}).snapshot(false):null;
 }
 configure(locations={}){const pickup=point(locations.pickup);if(pickup)this._locations.pickup=pickup;for(const id of ['scenic','shortcut'])if(Array.isArray(locations[id])&&locations[id].length===3&&locations[id].every(point))this._locations[id]=locations[id].map(point);return this;}
 get objective(){
  const drive=this.phase==='drive',pickup=this.phase==='pickup';
  const target=pickup?this._locations.pickup:drive?this._locations[this.route][this.step]:null;
  const hint=pickup?words('驾驶出租车靠近 Ed，在路边安全停住三秒。','Drive a cab to Ed and stop safely at the kerb for three seconds.'):this.phase==='route'?SCRIPT.route[0]:drive?this.route==='scenic'?words('沿河慢行；在标记处停车三秒，听完录音。离开出租车会暂停取证。','Take the river route; stop at the mark for three seconds to hear the recording. Leaving the cab pauses the investigation.'):words('沿捷径追踪计价器节拍；通过每个标记时保持步行速度三秒。无需超速。','Trace the meter rhythm on the shortcut; remain at walking speed near each mark for three seconds. Speeding is unnecessary.'):this.phase==='complete'?words('调查完成：保留证据，同时尊重乘客未公开的地址。','Case closed: preserve the evidence and respect the passenger’s private address.'):words('可选驾驶支线。旧录音保留了夜晚的记忆，无需等待现实夜间。','Optional driving investigation. The recording preserves a night memory; no need to wait for night.');
  return {phase:this.phase,space:'world',title:words('夜行出租车','Night Cab'),hint:copy(hint),mechanic:pickup||drive?'drive-stop':this.phase==='route'?'choice':this.phase,target:target?[...target]:null,targets:drive?copy(this._locations[this.route]):[],step:this.step,total:3,hold:this.hold,holdSeconds:3,radius:pickup?9:12,maxSpeed:pickup||this.route==='scenic'?1.2:3.5,requiredMode:'drive',requiredKind:'cab',label:drive?copy(LABELS[this.step]):null,feedback:this.feedback,optional:true};
 }
 choices(){return this.phase==='route'?[{id:'scenic',enabled:true,label:words('沿河：停车聆听，获得自愿证词','River route: stop and listen for voluntary testimony')},{id:'shortcut',enabled:true,label:words('捷径：追踪计价节拍，保留匿名数据','Shortcut: follow meter rhythms and keep anonymous data')}]:[];}
 dialogue(language='zh'){
  const lang=language==='en'?'en':'zh';let lines=this.phase==='dormant'||this.phase==='pickup'?SCRIPT.pickup:this.phase==='route'?SCRIPT.route:this.phase==='drive'?[SCRIPT[this.route][this.step]]:[...SCRIPT[this.route||'scenic']];
  if(this.phase==='complete')lines=[...lines,words('Ed：车费已经付过一次了。你可以重听这条路，不能靠同一段记忆重复收费。','Ed: The fare has already been paid once. You may revisit the journey; the same memory cannot pay twice.')];
  return lines.map(line=>({speaker:'Ed / Imogen',text:line[lang]}));
 }
 apply(event,payload={}){
  if(event==='start'&&this.phase==='dormant'){this.phase='pickup';this.hold=0;this.checkpoint=this.snapshot(false);return true;}
  if(event==='choose'&&this.phase==='route'&&['scenic','shortcut'].includes(payload?.id)){this.route=payload.id;this.phase='drive';this.step=0;this.hold=0;this.speeding=0;this.feedback=null;this.checkpoint=this.snapshot(false);return true;}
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
  if(this.step<2){this.step++;return true;}
  this.phase='complete';const id=this.route==='scenic'?'fare-consent':'meter-pattern';if(!this.evidence.includes(id))this.evidence.push(id);
  this.relationships[this.route==='scenic'?'mara':'sam']=1;this.relationships.ed=this.speeding>=8?-1:2;return true;
 }
 pendingRewards(){return this.phase==='complete'&&!this.rewarded?[{id:REWARD,amount:18}]:[];}
 claimReward(id){if(id!==REWARD||this.phase!=='complete'||this.rewarded)return false;this.rewarded=true;return true;}
 snapshot(checkpoint=true){return {version:1,phase:this.phase,route:this.route,step:this.step,hold:this.hold,speeding:this.speeding,evidence:[...this.evidence],relationships:{...this.relationships},rewarded:this.rewarded,feedback:this.feedback,checkpoint:checkpoint&&this.checkpoint?copy({...this.checkpoint,checkpoint:null}):null};}
}
