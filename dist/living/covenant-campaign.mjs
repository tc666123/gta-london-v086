import {PHASES,EVIDENCE,SPOTS,BEATS,DIALOGUE,PEOPLE,ENDINGS,CHOICES,RITUALS,text} from './covenant-script.mjs';

// Runtime contract: tick(dt,{position,space,holding,grounded,hidden,paused,
// witnessPosition}); space defaults to 'world'. Decisions are apply('choose',
// {id,space}); photographs use apply('photo',{camera,direction,solarAltitude});
// archive/memory combinations use apply('combine',{ids,space}); physical bell
// inputs use apply('tone',{id,position,space}). No economy is mutated here.
// configure({rescue:[x,y,z],safe:[...],nora:[...],archive:[...],witness:[...]})
// resolves staged world positions to actual walkable surfaces without saving
// runtime geometry. All arrays use [x,y,z]. Getters return detached data.
const clone=o=>JSON.parse(JSON.stringify(o));
const num=(v,min,max,fallback=0)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
const point=v=>{const a=Array.isArray(v)?v:v&&typeof v==='object'?[v.x,v.y,v.z]:null;return a?.length===3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<10000)?[...a]:null;};
const near=(a,b,r=4,vertical=5)=>!!a&&!!b&&Math.hypot(a[0]-b[0],a[2]-b[2])<=r&&Math.abs(a[1]-b[1])<=vertical;
const flagIds=['rescued','injured','witnessRecovered','escorted','sheltersSafe','recovered','infiltrationFailed'];
const rewardIds=['covenant-act1','covenant-act2','covenant-act3','covenant-finale'];
const timers={rescue:90,infiltration:120,riverRescue:90,riverPursuit:80};
const spaces={nora:'interior:0',archive:'interior:2',bell:'interior:3',memory:'interior:3',verdict:'interior:3',ritual:'interior:3',passage:'interior:3'};
const hallBells=[{id:'ebb',position:[-4,0,-20]},{id:'voice',position:[0,0,-20]},{id:'return',position:[4,0,-20]}];
const hallRitual=[[-4,0,-20],[0,0,-20],[4,0,-20]];
const rewardValue={'covenant-act1':15,'covenant-act2':20,'covenant-act3':25,'covenant-finale':40};
const cleanList=(a,allow)=>[...new Set((Array.isArray(a)?a:[]).filter(x=>allow.includes(x)))];

export class CovenantCampaign{
 constructor(raw={},options={}){
  if(!raw||typeof raw!=='object')raw={};
  const legacy=raw.storyVersion===2||(!raw.campaignVersion&&raw.phase&&['photograph','decision','complete','rescue','carry','nora','archive'].includes(raw.phase));
  if(legacy)raw=CovenantCampaign.migrate(raw);
  this.campaignVersion=3;this.phase=PHASES.includes(raw.phase)?raw.phase:'dormant';
  this.flags=Object.fromEntries(flagIds.map(k=>[k,raw.flags?.[k]===true]));
  this.flags.lead=['protect','public'].includes(raw.flags?.lead)?raw.flags.lead:null;
  this.flags.route=['stealth','pursuit'].includes(raw.flags?.route)?raw.flags.route:null;
  this.flags.priority=['rescue','trace'].includes(raw.flags?.priority)?raw.flags.priority:null;
  this.flags.verdict=['oath','break','guardian'].includes(raw.flags?.verdict)?raw.flags.verdict:null;
  this.flags.ending=this.phase==='complete'?this.flags.verdict:null;
  this.relationships=Object.fromEntries(['nora','sam','mara'].map(k=>[k,Math.round(num(raw.relationships?.[k],-3,3))]));
  this.evidence=cleanList(raw.evidence,Object.keys(EVIDENCE));
  this.step=Math.floor(num(raw.step,0,2));this.hold=num(raw.hold,0,4);this.elapsed=num(raw.elapsed,0,120);
  this.remaining=num(raw.remaining,0,timers[this.phase]||120,timers[this.phase]||0);
  this.witnessPosition=point(raw.witnessPosition)||[...SPOTS.witness];
  this.witnessWait=num(raw.witnessWait,0,60);this.recoveryFrom=['riverRescue','riverPursuit','infiltration'].includes(raw.recoveryFrom)?raw.recoveryFrom:null;
  this.rewarded=cleanList(raw.rewarded,rewardIds);this.earned=cleanList(raw.earned,rewardIds);
  this.completed=cleanList(raw.completed,['act1','act2','act3','act4']);
  this.feedback=['wrong-pair','wrong-tone','photo-angle','photo-distance','wrong-space','escort-wait','guardian-locked','scanned','recovered'].includes(raw.feedback)?raw.feedback:null;
  this._locations={};this.configure(options);
  this.checkpoint=raw.checkpoint&&typeof raw.checkpoint==='object'?new CovenantCampaign({...raw.checkpoint,checkpoint:null},options).snapshot(false):null;
  // Malformed/partial saves cannot leave an impossible verdict or empty timer.
  if(this.phase==='ritual'&&!this.flags.verdict)this.phase='verdict';
  if(this.phase==='infiltration'&&!this.flags.route)this.phase='passage';
  if(this.phase==='complete'&&!this.flags.verdict)this.phase='verdict';
  if(this.phase==='recovery'&&!this.recoveryFrom)this.recoveryFrom='riverRescue';
 }
 static migrate(old){
  const ev=old.evidence||[],flags=old.flags||{};
  const advanced=['archive','decision','complete'].includes(old.phase);
  const phase=old.phase==='complete'||old.phase==='decision'?'witness':old.phase==='archive'?'archive':PHASES.includes(old.phase)?old.phase:'dormant';
  return {campaignVersion:3,phase,remaining:old.remaining,relationships:old.relationships,
   flags:{rescued:flags.rescued,injured:flags.injured,lead:flags.lead,escorted:old.side?.status==='complete'},
   evidence:[...(ev.includes('film')?['film']:[]),...(ev.includes('courtyard-photo')?['court-photo','gate-photo']:[]),...(advanced?['film','court-photo','gate-photo','palimpsest','archive-record','time-key']:[]),...(ev.includes('witness-statement')?['witness-statement']:[])],
   earned:flags.rewarded?['covenant-act1']:[],rewarded:flags.rewarded?['covenant-act1']:[],step:0};
 }
 configure(locations={}){for(const [id,value]of Object.entries(locations||{})){if(id in SPOTS){if(point(value))this._locations[id]=point(value);else if(Array.isArray(value)&&value.length<=4&&value.every(point))this._locations[id]=value.map(point);}}return this;}
 spot(id){return clone(this._locations[id]||SPOTS[id]);}
 get active(){return this.phase!=='dormant';}
 get act(){return BEATS[this.phase][0];}
 get space(){return spaces[this.phase]||'world';}
 get guardianAvailable(){return this.flags.escorted&&this.flags.sheltersSafe&&this.has('consent-clause','witness-statement','keeper-record','time-key')&&this.relationships.nora>=1&&this.relationships.mara>=2;}
 has(...ids){return ids.every(id=>this.evidence.includes(id));}
 add(id){if(id in EVIDENCE&&!this.evidence.includes(id))this.evidence.push(id);}
 trust(id,delta){this.relationships[id]=num(this.relationships[id]+delta,-3,3);}
 _go(phase,checkpoint=true){this.phase=phase;this.step=0;this.hold=0;this.elapsed=0;this.feedback=null;this.remaining=timers[phase]||0;if(checkpoint)this.checkpoint=this.snapshot(false);return true;}
 _earn(act){if(!this.completed.includes(act))this.completed.push(act);const id='covenant-'+(act==='act4'?'finale':act);if(!this.earned.includes(id))this.earned.push(id);}
 pendingRewards(){return this.earned.filter(id=>!this.rewarded.includes(id)).map(id=>({id,amount:rewardValue[id]}));}
 claimReward(id){if(!this.earned.includes(id)||this.rewarded.includes(id))return false;this.rewarded.push(id);return true;}
 choices(){
  return (CHOICES[this.phase]||[]).map(([id,label])=>({id,label:clone(label),enabled:id!=='guardian'||this.guardianAvailable,reason:id==='guardian'&&!this.guardianAvailable?text('需要完成护送、河岸救援、同意条款，并获得 Nora 与 Mara 的信任。','Requires escort, riverbank rescue, the consent clause, and Nora’s and Mara’s trust.'):null}));
 }
 dialogue(language='zh',context={}){
  const lang=language==='en'?'en':'zh',lines=(DIALOGUE[this.phase]||[]).map(([speaker,line])=>({speaker,text:line[lang]}));
  const speaker=['nora','photograph'].includes(this.phase)?'nora':['archive','bell','passage','memory'].includes(this.phase)?'sam':'mara';
  if(this.phase==='witness'&&this.flags.injured)lines.unshift({speaker:'mara',text:text('我没能等到你。Nora 找到了我；我还可以作证，但这一次请跟上。','I could not wait for you. Nora found me. I can still testify; please keep up this time.')[lang]});
  if(this.phase==='verdict'&&this.flags.lead==='public')lines.unshift({speaker:'nora',text:text('你最先公开的线索已经无法收回。我们后来一起走过的路，决定我现在是否还能信任你。','Your first publication cannot be recalled. What we did together afterward decides whether I can trust you now.')[lang]});
  if(this.phase==='recovery'&&this.recoveryFrom==='infiltration')lines.unshift({speaker:'sam',text:text('回声层把你排出来之前，我抄下了你的签名。原件没能拿到；先帮河岸的人撑住结界，我会把抄本带来。','Before the echo layer expelled you, I copied your signature. We lost the original. Help the people at the riverbank hold their ward; I will bring the copy.')[lang]});
  if(this.phase==='memory'&&this.flags.priority==='trace')lines.unshift({speaker:'mara',text:text('你拿回了索引，我们带回了人。下次你决定追踪之前，至少告诉我你把多少风险留给了我们。','You brought back the index. We brought back the people. Next time you decide to chase, tell me how much risk you leave with us.')[lang]});
  if(this.phase==='memory'&&this.flags.priority==='rescue')lines.unshift({speaker:'nora',text:text('追踪者走了，原件也走了。但三处灯火还亮着；Sam 的旧副本足以证明那是谁的签名。','The pursuer and original page are gone. But the three lights remain. Sam’s old copy is enough to establish whose signature it is.')[lang]});
  if(context.weather==='rain'||context.weather==='storm')lines.push({speaker,text:text('雨声会盖住脚步，盖不住一次没有问出口的问题。','Rain can hide footsteps. It cannot hide a question we failed to ask.')[lang]});
  else if(context.night)lines.push({speaker,text:text('天黑了。需要查证的事情，明天仍会留在那里。','It is dark. What needs checking will still be there tomorrow.')[lang]});
  if(this.phase==='complete')lines.push({speaker:'narrator',text:ENDINGS[this.flags.ending].body[lang]});
  return lines;
 }
 get objective(){
  const [act,title,hint]=BEATS[this.phase];let mechanic='choice',target=null,targets=[],holdSeconds=0,radius=4,action=null;
  const p=this.phase;
  if(p==='rescue'){mechanic='hold';target=this.spot('rescue');holdSeconds=3;action='shield';radius=5;}
  if(p==='carry'){mechanic='hold';target=this.spot('safe');holdSeconds=2;action='release';radius=6;}
  if(p==='nora')target=this.spot('nora');
  if(p==='photograph'){mechanic='photo';targets=SPOTS.photographs.filter(t=>!this.has(t.id)).map(clone);target=targets[0]?.position;radius=16;action='photo';}
  if(p==='archive'){mechanic='evidence';target=[0,0,0];action='combine';}
  if(p==='witness'){mechanic=this.step===0?'hold':'escort';target=this.step===0?[...this.witnessPosition]:this.spot('nora');holdSeconds=3;action=this.step===0?'listen':'escort';radius=this.step===0?5:7;}
  if(p==='bell'){mechanic='tones';targets=clone(hallBells);target=targets[this.step].position;action='tone';radius=2.5;}
  if(p==='infiltration'){const quiet=this.flags.route==='stealth';mechanic=quiet?'stealth':'gates';targets=this.spot(quiet?'stealth':'pursuit');target=targets[this.step];holdSeconds=quiet?3:0;radius=quiet?5:12;action=quiet?'copy':'fly';}
  if(p==='riverChoice')target=this.spot('shelters')[0];
  if(p==='riverRescue'){mechanic='hold';targets=this.spot('shelters');target=targets[this.step];holdSeconds=4;action='shield';radius=6;}
  if(p==='riverPursuit'){mechanic='gates';targets=this.spot('riverRoute');target=targets[this.step];action='fly';radius=12;}
  if(p==='recovery'){mechanic='hold';target=this.spot('shelters')[0];holdSeconds=4;action='stabilize';radius=8;}
  if(p==='memory'){mechanic='evidence';target=[6.7,1.15,-18];action='combine';}
  if(p==='verdict'||p==='passage')target=[4.7,0,23];
  if(p==='ritual'){mechanic='ritual';targets=clone(hallRitual);target=targets[this.step];holdSeconds=4;action=RITUALS[this.flags.verdict][this.step];radius=2.6;}
  if(p==='complete'||p==='dormant')mechanic=p;
  return {phase:p,act,title:clone(title),hint:clone(hint),space:this.space,mechanic,target,targets,radius,action,holdSeconds,hold:this.hold,step:this.step,progress:p==='photograph'?this.evidence.filter(e=>['court-photo','gate-photo'].includes(e)).length:this.step,total:['bell','infiltration','riverRescue','riverPursuit','ritual'].includes(p)?3:p==='photograph'?2:1,remaining:this.remaining,timed:!!timers[p],grounded:['carry','witness','ritual'].includes(p),feedback:this.feedback,ending:this.flags.ending?clone(ENDINGS[this.flags.ending]):null};
 }
 apply(event,payload={}){
  if(!payload||typeof payload!=='object')payload={};
  if(event==='start')return this.phase==='dormant'&&this._go('rescue');
  if(event==='retry')return this.retry();
  if(event==='claimReward')return this.claimReward(payload.id);
  if(event==='choose'){
   if((payload.space||'world')!==this.space){this.feedback='wrong-space';return false;}
   const id=payload.id;if(!this.choices().some(c=>c.id===id&&c.enabled)){if(id==='guardian')this.feedback='guardian-locked';return false;}
   if(this.phase==='nora'){this.flags.lead=id;this.trust('nora',id==='protect'?1:-1);this.add('film');return this._go('photograph');}
   if(this.phase==='passage'){this.flags.route=id;this.trust('sam',id==='stealth'?1:0);return this._go('infiltration');}
   if(this.phase==='riverChoice'){this.flags.priority=id;return this._go(id==='rescue'?'riverRescue':'riverPursuit');}
   if(this.phase==='verdict'){this.flags.verdict=id;this.trust('sam',id==='oath'?1:id==='break'?-1:0);return this._go('ritual');}
   return false;
  }
  if(event==='photo')return this._photo(payload);
  if(event==='combine')return this._combine(payload);
  if(event==='tone'){
   if(this.phase!=='bell'||payload.space!=='interior:3')return false;
   const bell=hallBells.find(b=>b.id===payload.id);if(!bell||!near(point(payload.position),bell.position,2.5,4))return false;
   if(bell.id!==hallBells[this.step].id){this.step=0;this.feedback='wrong-tone';return false;}
   this.step++;this.feedback=null;if(this.step===3){this.add('time-key');return this._go('passage');}return true;
  }
  if(event==='recall'&&this.phase==='witness'&&this.step===1){const pos=point(payload.position);if(payload.grounded!==true||payload.space&&payload.space!=='world'||!pos)return false;this.witnessPosition=pos;this.witnessWait=0;this.feedback='escort-wait';return true;}
  return false;
 }
 _photo({camera,direction,space='world'}){
  if(this.phase!=='photograph'||space!=='world')return false;
  const c=point(camera),d=point(direction);if(!c||!d)return false;
  const candidate=SPOTS.photographs.find(t=>!this.has(t.id)&&near(c,t.position,16,15));
  if(!candidate){this.feedback='photo-distance';return false;}
  const toward=candidate.lookAt.map((v,i)=>v-c[i]);const length=Math.hypot(...toward),dl=Math.hypot(...d);
  if(!length||!dl||toward.reduce((sum,v,i)=>sum+v*d[i],0)/(length*dl)<.82){this.feedback='photo-angle';return false;}
  this.add(candidate.id);this.feedback=null;if(this.has('court-photo','gate-photo'))return this._go('archive');return true;
 }
 _combine({ids,space='world'}){
  if(!['archive','memory'].includes(this.phase)||space!==this.space||!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||!this.has(...ids))return false;
  const key=[...ids].sort().join('|');
  if(this.phase==='archive'){
   if(key===['film','court-photo'].sort().join('|')){this.add('palimpsest');this.feedback=null;return true;}
   if(key===['palimpsest','gate-photo'].sort().join('|')){this.add('archive-record');this.add('time-key');this.trust('sam',1);return this._go('witness');}
  }
  if(this.phase==='memory'&&key===['keeper-record','witness-statement'].sort().join('|')){this.add('consent-clause');return this._go('verdict');}
  this.feedback='wrong-pair';return false;
 }
 tick(dt,context={}){
  if(!Number.isFinite(dt)||dt<=0||context.paused||!this.active||this.phase==='complete')return false;
  const seconds=Math.min(dt,1),p=this.phase,o=this.objective,pos=point(context.position),space=context.space||'world';
  if(space!==o.space)return false;
  this.elapsed=num(this.elapsed+seconds,0,120);const oldStep=this.step;
  if(timers[p]){this.remaining=Math.max(0,this.remaining-seconds);if(!this.remaining)return this._timeout();}
  if(p==='witness'&&this.step===1){
   const w=point(context.witnessPosition);if(w)this.witnessPosition=w;
   if(near(pos,this.witnessPosition,18,5)&&context.grounded)this.witnessWait=0;else this.witnessWait=Math.min(60,this.witnessWait+seconds);
   if(this.witnessWait>=8)this.feedback='escort-wait';
   if(near(pos,o.target,7,5)&&near(this.witnessPosition,o.target,8,5)&&context.grounded){this.flags.escorted=true;this.flags.witnessRecovered||=this.flags.injured;this.add('witness-statement');this.trust('mara',2);this.trust('nora',1);this._earn('act1');return this._go('bell');}
   return false;
  }
  const isNear=near(pos,o.target,o.radius,['gates'].includes(o.mechanic)?18:5);
  if(o.mechanic==='gates'&&isNear){this.step++;return this._stepDone(p);}
  if(['hold','stealth','ritual'].includes(o.mechanic)){
   const groundedOK=!o.grounded||context.grounded===true;
   const quietOK=o.mechanic!=='stealth'||context.hidden===true;
   if(isNear&&context.holding===true&&groundedOK&&quietOK)this.hold+=seconds;else this.hold=Math.max(0,this.hold-seconds*2);
   if(o.mechanic==='stealth'&&isNear&&context.holding&&!quietOK)this.feedback='scanned';
   if(this.hold+1e-6>=o.holdSeconds){this.hold=0;
    if(p==='rescue')return this._go('carry');
    if(p==='carry'){this.flags.rescued=true;this.trust('mara',1);this.trust('nora',1);return this._go('nora');}
    if(p==='witness'){this.step=1;return true;}
    if(p==='recovery'){this.flags.recovered=true;this.feedback='recovered';if(this.recoveryFrom==='infiltration'){this.add('keeper-record');this._earn('act2');return this._go('riverChoice');}this.flags.sheltersSafe=true;this.add('passengers-safe');this.trust('mara',1);this._earn('act3');return this._go('memory');}
    this.step++;return this._stepDone(p);
   }
  }
  return this.step!==oldStep;
 }
 _stepDone(phase){
  if(this.step<3)return true;
  if(phase==='infiltration'){this.add('keeper-record');this._earn('act2');return this._go('riverChoice');}
  if(phase==='riverRescue'){this.flags.sheltersSafe=true;this.add('passengers-safe');this.trust('mara',1);this._earn('act3');return this._go('memory');}
  if(phase==='riverPursuit'){this.add('pursuer-mark');this.recoveryFrom='riverPursuit';return this._go('recovery',false);}
  if(phase==='ritual'){this.flags.ending=this.flags.verdict;this._earn('act4');return this._go('complete',false);}
  return false;
 }
 _timeout(){
  if(this.phase==='rescue'){this.flags.injured=true;this.trust('nora',-1);return this._go('nora',false);}
  this.recoveryFrom=this.phase;if(this.phase==='infiltration'){this.flags.infiltrationFailed=true;this.trust('sam',-1);}else this.trust('mara',-1);
  return this._go('recovery',false);
 }
 retry(){
  if(!this.checkpoint)return false;
  const rewarded=[...this.rewarded],earned=[...this.earned],saved=clone(this.checkpoint),locations=this._locations;
  const restored=new CovenantCampaign(saved,locations);Object.assign(this,restored);this.rewarded=cleanList([...this.rewarded,...rewarded],rewardIds);this.earned=cleanList([...this.earned,...earned],rewardIds);this.checkpoint=saved;return true;
 }
 snapshot(checkpoint=true){return {campaignVersion:3,phase:this.phase,flags:{...this.flags},relationships:{...this.relationships},evidence:[...this.evidence],step:this.step,hold:this.hold,elapsed:this.elapsed,remaining:this.remaining,witnessPosition:[...this.witnessPosition],witnessWait:this.witnessWait,recoveryFrom:this.recoveryFrom,rewarded:[...this.rewarded],earned:[...this.earned],completed:[...this.completed],feedback:this.feedback,checkpoint:checkpoint&&this.checkpoint?clone({...this.checkpoint,checkpoint:null}):null};}
}
export {PEOPLE,ENDINGS};
