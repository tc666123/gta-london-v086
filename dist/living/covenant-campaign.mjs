import {LondonCases} from './story-cases.mjs?v=0940';
import {PHASES,EVIDENCE,SPOTS,BEATS,DIALOGUE,PEOPLE,ENDINGS,CHOICES,RITUALS,text} from './covenant-script.mjs?v=0933';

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
  this.cases=new LondonCases(raw.cases);this.campaignVersion=4;this.phase=PHASES.includes(raw.phase)?raw.phase:'dormant';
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
  this.feedback=['observe-first','wrong-pair','wrong-tone','photo-angle','photo-distance','wrong-space','escort-wait','guardian-locked','scanned','recovered'].includes(raw.feedback)?raw.feedback:null;
  const old=Number(raw.campaignVersion||0)<4,advanced=!['dormant','rescue','carry','nora'].includes(this.phase),q=raw.story||{};
  this.story={rescueArmed:q.rescueArmed===true||old&&this.phase==='rescue'&&this.hold>0,careChoice:['triage','backpack'].includes(q.careChoice)?q.careChoice:null,filmObserved:q.filmObserved===true||old&&advanced,legacyComparison:q.legacyComparison===true||old&&this.phase==='archive',comparisons:cleanList(q.comparisons,['court-photo|film','gate-photo|palimpsest']),bellMistakes:Math.floor(num(q.bellMistakes,0,30)),escortHelped:q.escortHelped===true,consent:cleanList(q.consent,['restore','decline','later']),relinquished:q.relinquished===true};
  if(old&&this.has('palimpsest')&&!this.story.comparisons.includes('court-photo|film'))this.story.comparisons.push('court-photo|film');
  if(old&&this.has('archive-record')&&!this.story.comparisons.includes('gate-photo|palimpsest'))this.story.comparisons.push('gate-photo|palimpsest');
  this.story.riverAid=q.riverAid===true;
  this.story.riverWard=q.riverWard===true;
  this.story.pendingReturn=this.phase==='ritual'&&this.flags.verdict==='guardian'&&this.step===2&&q.pendingReturn===true&&this.story.consent.length===3;
  this._locations={};this._photographs=null;this.configure(options);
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
 configure(locations={}){if(Array.isArray(locations.photographs)&&locations.photographs.length===2&&locations.photographs.every(p=>['court-photo','gate-photo'].includes(p.id)&&point(p.position)&&point(p.lookAt)))this._photographs=locations.photographs.map(p=>({id:p.id,position:point(p.position),lookAt:point(p.lookAt),radius:num(p.radius,2,16,5)}));for(const [id,value]of Object.entries(locations||{})){if(id in SPOTS){if(point(value))this._locations[id]=point(value);else if(Array.isArray(value)&&value.length<=4&&value.every(point))this._locations[id]=value.map(point);}}return this;}
 spot(id){return clone(this._locations[id]||SPOTS[id]);}
 get photographs(){return clone(this._photographs||SPOTS.photographs);}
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
  if(this.phase==='carry'&&this.step===1)return [{id:'triage',label:text('先检查她的伤势','Check her injuries first'),enabled:true},{id:'backpack',label:text('让她留在安全处，回屋顶找急救包','Leave her safely; recover the first-aid bag'),enabled:true}];
  return (CHOICES[this.phase]||[]).map(([id,label])=>({id,label:clone(label),enabled:(id!=='guardian'||this.guardianAvailable)&&(this.phase!=='nora'||this.story.filmObserved),reason:this.phase==='nora'&&!this.story.filmObserved?text('先查看底片上被改写的腕带编号。','Inspect the altered wristband number on the film first.'):id==='guardian'&&!this.guardianAvailable?text('需要完成护送、河岸救援、同意条款，并获得 Nora 与 Mara 的信任。','Requires escort, riverbank rescue, the consent clause, and Nora’s and Mara’s trust.'):null}));
 }
 dialogue(language='zh',context={}){
  const lang=language==='en'?'en':'zh',lines=(DIALOGUE[this.phase]||[]).map(([speaker,line])=>({speaker,text:line[lang]}));
  const speaker=['nora','photograph'].includes(this.phase)?'nora':['archive','bell','passage','memory'].includes(this.phase)?'sam':'mara';
  if(this.phase==='witness'&&this.flags.injured)lines.unshift({speaker:'mara',text:text('我没能等到你。Nora 找到了我；我还可以作证，但这一次请跟上。','I could not wait for you. Nora found me. I can still testify; please keep up this time.')[lang]});
  if(this.phase==='verdict'&&this.flags.lead==='public')lines.unshift({speaker:'nora',text:text('你最先公开的线索已经无法收回。我们后来一起走过的路，决定我现在是否还能信任你。','Your first publication cannot be recalled. What we did together afterward decides whether I can trust you now.')[lang]});
  if(this.phase==='recovery'&&this.recoveryFrom==='infiltration')lines.unshift({speaker:'sam',text:text('回声层把你排出来之前，我抄下了你的签名。原件没能拿到；先帮河岸的人撑住结界，我会把抄本带来。','Before the echo layer expelled you, I copied your signature. We lost the original. Help the people at the riverbank hold their ward; I will bring the copy.')[lang]});
  if(this.phase==='memory'&&this.flags.priority==='trace'&&this.has('pursuer-mark'))lines.unshift({speaker:'mara',text:text('你拿回了索引，我们带回了人。下次你决定追踪之前，至少告诉我你把多少风险留给了我们。','You brought back the index. We brought back the people. Next time you decide to chase, tell me how much risk you leave with us.')[lang]});
  if(this.phase==='memory'&&this.flags.priority==='trace'&&!this.has('pursuer-mark'))lines.unshift({speaker:'mara',text:text('没追上。回来帮忙那会儿，最后一副担架都用上了。','It got away. By the time you came back we were down to the last stretcher.')[lang]});
  if(this.phase==='memory'&&this.flags.priority==='rescue')lines.unshift({speaker:'nora',text:text('追踪者走了，原件也走了。但三处灯火还亮着；Sam 的旧副本足以证明那是谁的签名。','The pursuer and original page are gone. But the three lights remain. Sam’s old copy is enough to establish whose signature it is.')[lang]});
  if(this.phase==='memory'&&this.cases.done.rain)lines.push({speaker:'sam',text:({nora:text('Ellis 交给报社的样张上，十二个铅字槽都用过。','The print Ellis cleared for the paper shows twelve used type slots.'),mara:text('Mara 替 Ellis 核实了人数。我答应过，不把那次谈话入档。','Mara checked the count with Ellis. I promised to leave that conversation off file.'),sam:text('Ellis 的封袋还在我这里。没有许可，我不会拆。','I still have the envelope from Ellis. It stays sealed until I have permission.')})[this.cases.done.rain][lang]});
  if(this.phase==='verdict'&&this.cases.done.photographer)lines.push({speaker:'nora',text:(this.cases.done.photographer==='credit'?text('Arthur 父女俩来看了新展签。这回两个人都签了字。','Arthur and his daughter checked our new label. Both signed this time.'):text('Arthur 那面墙只剩冲洗单。居然有三个人认出了他女儿的笔迹。','Just a lab slip on Arthur’s wall. Three visitors recognised his daughter’s handwriting.'))[lang]});
  if(this.phase==='complete')lines.push({speaker:'narrator',text:ENDINGS[this.flags.ending].body[lang]});
  return lines;
 }
 get wake(){
  const anchor=this.spot(this.phase==='riverPursuit'?'riverRoute':'pursuit')[this.step];
  return [anchor[0]+Math.sin(this.elapsed*.9)*5,anchor[1],anchor[2]+(this.step===1?13:-13)];
 }
 get objective(){
  const [act,title,hint]=BEATS[this.phase];let mechanic='choice',target=null,targets=[],holdSeconds=0,radius=4,action=null;
  const p=this.phase;let customHint=null;
  if(p==='rescue'){mechanic='hold';target=this.spot('rescue');holdSeconds=3;action='shield';radius=5;}
  if(p==='carry'){target=this.spot('safe');radius=6;if(this.step===1){mechanic='choice';customHint=text('她站稳了，却还在找急救包。先问她哪里受伤，或让她留下、回屋顶确认。','She is steady, but looking for her first-aid bag. Check her injuries, or leave her here and return to the roof.');}else{mechanic='hold';holdSeconds=2;action=this.step===2?'recover-bag':'release';if(this.step===2){target=this.spot('rescue');customHint=text('Mara 在安全处等你。回屋顶取急救包；靠近包后按住交互键。','Mara is waiting safely. Return to the rooftop and hold interact beside the first-aid bag.');}}}
  if(p==='nora')target=this.spot('nora');
  if(p==='photograph'){mechanic='photo';targets=this.photographs.filter(t=>!this.has(t.id)).map(clone);target=targets[0]?.position;radius=targets[0]?.radius||4.4;action='photo';}
  if(p==='archive'){mechanic='evidence';target=[0,0,0];action='combine';}
  if(p==='witness'){mechanic=this.step===0?'hold':'escort';target=this.step===0?[...this.witnessPosition]:this.spot('nora');holdSeconds=3;action=this.step===0?'listen':'escort';radius=this.step===0?5:7;}
  if(p==='bell'){mechanic='tones';targets=clone(hallBells);target=targets[this.step].position;action='tone';radius=2.5;}
  if(p==='infiltration'){const quiet=this.flags.route==='stealth';mechanic=quiet?'stealth':'gates';targets=this.spot(quiet?'stealth':'pursuit');target=targets[this.step];holdSeconds=quiet?3:0;radius=quiet?5:7;action=quiet?'copy':'fly';}
  if(p==='riverChoice')target=this.spot('shelters')[0];
  if(p==='riverRescue'){
   targets=this.spot('shelters');target=targets[this.step];radius=6;
   if(this.step===0){mechanic='hold';holdSeconds=4;action='shield';}
   else if(this.step===1){mechanic=this.story.riverAid?'assist':'assess';action=this.story.riverAid?text('留在伤员旁','Stay close'):text('观察伤员','Check the casualty');customHint=this.story.riverAid?text('陪着伤员走到出口，不要飞离。','Stay on the ground beside the casualty until they reach the exit.'):text('落地听 Mara 的指示，安排接应。','Land and ask Mara to coordinate the handover.');}
   else{mechanic=this.story.riverWard?'hold':'direct';holdSeconds=this.story.riverWard?2:0;action=this.story.riverWard?'shield':text('判断来袭方向','Read the incoming surge');customHint=this.story.riverWard?text('方向正确，按住保护直到居民撤完。','Keep the ward up until everyone is out.'):text('查看卷来的光浪，从来袭侧展开防护。','Read the approaching wave and protect the exposed side.');}
  }
  if(p==='riverPursuit'){mechanic='gates';targets=this.spot('riverRoute');target=targets[this.step];action='fly';radius=7;}
  if(mechanic==='gates'){
   const turn=this.step===1?-1:1;
   target=[target[0]+Math.sin(this.elapsed*.72)*5*turn,target[1]+Math.sin(this.elapsed*.9)*1.8,target[2]+Math.cos(this.elapsed*.6)*3];
   customHint=text('追上金色印记，绕开橙色乱流。','Follow the gold mark and avoid the orange wake.');
  }
  if(p==='recovery'){mechanic='hold';target=this.spot('shelters')[0];holdSeconds=4;action='stabilize';radius=8;}
  if(p==='memory'){mechanic='evidence';target=[6.7,1.15,-18];action='combine';}
  if(p==='verdict'||p==='passage')target=[4.7,0,23];
  if(p==='ritual'){mechanic=this.flags.verdict==='break'&&this.step===0?'cut':this.flags.verdict==='guardian'?'consent':'ritual';targets=clone(hallRitual);target=targets[this.step];holdSeconds=mechanic==='ritual'?4:0;action=RITUALS[this.flags.verdict][this.step];radius=2.6;}
  if(p==='ritual'&&this.story.pendingReturn){mechanic='surrender';target=[0,0,-20];action=text('交还改写权','Surrender revision');customHint=text('三人的答复已保存。走近中央剑印，亲手交还改写权。','All three answers are safe. Return to the central mark to surrender the power of revision.');}
  if(p==='complete'||p==='dormant')mechanic=p;
  return {phase:p,act,title:clone(title),hint:clone(customHint||hint),space:this.space,mechanic,target,targets,radius,action,holdSeconds,hold:this.hold,step:this.step,progress:p==='photograph'?this.evidence.filter(e=>['court-photo','gate-photo'].includes(e)).length:this.step,total:['bell','infiltration','riverRescue','riverPursuit','ritual'].includes(p)?3:p==='photograph'?2:1,remaining:this.remaining,timed:!!timers[p]&&(p!=='rescue'||this.story.rescueArmed),grounded:(p==='carry'?this.step!==2:['witness','ritual'].includes(p)),feedback:this.feedback,ending:this.flags.ending?clone(ENDINGS[this.flags.ending]):null};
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
  if(event==='care'&&this.phase==='carry'&&this.step===1){if(payload.space!=='world'||!near(point(payload.position),this.spot('safe'),7,5)||!['triage','backpack'].includes(payload.id))return false;this.story.careChoice=payload.id;if(payload.id==='triage'){this.trust('mara',1);return this._go('nora');}this.step=2;this.hold=0;this.checkpoint=this.snapshot(false);return true;}
  if(event==='inspect-film'){if(this.phase!=='nora'||payload.space!=='interior:0'||payload.detail!=='wristband-revision')return false;this.story.filmObserved=true;return true;}
  if(event==='observe-comparison'){const key=(payload.ids||[]).slice().sort().join('|');if(this.phase!=='archive'||payload.space!==this.space||payload.hotspot!=='wristband-revision'||!['court-photo|film','gate-photo|palimpsest'].includes(key)||!this.has(...payload.ids)||!Number.isFinite(payload.opacity)||payload.opacity<.1||payload.opacity>.9)return false;if(!this.story.comparisons.includes(key))this.story.comparisons.push(key);return true;}
  if(event==='escort-help'&&this.phase==='witness'&&this.step===1&&!this.story.escortHelped&&payload.space==='world'&&near(point(payload.position),this.witnessPosition,4,5)){this.story.escortHelped=true;this.trust('mara',1);return true;}
  if(event==='river-plan'&&this.phase==='riverRescue'&&payload.space==='world'&&payload.grounded===true&&near(point(payload.position),this.objective.target,6)){
   if(this.objective.mechanic==='assess'&&payload.id==='support'){this.story.riverAid=true;return true;}
   if(this.objective.mechanic==='direct'&&payload.id===(this.flags.route==='pursuit'?'west':'east')){this.story.riverWard=true;return true;}
   return false;
  }
  if(event==='finale-action'&&this.phase==='ritual'&&payload.space===this.space&&near(point(payload.position),this.objective.target,2.6,4)){const kind=payload.kind;if(this.flags.verdict==='break'&&this.step===0&&kind==='cut'&&['knife','dagger'].includes(payload.weapon)){this.step++;this.hold=0;return true;}if(this.story.pendingReturn){
   if(kind!=='surrender')return false;
   this.story.pendingReturn=false;this.story.relinquished=true;this.step=3;
   return this._stepDone('ritual');
  }
  if(this.flags.verdict==='guardian'&&kind==='release'){const decision=['restore','decline','later'][this.step];if(!this.story.consent.includes(decision))this.story.consent.push(decision);if(this.step===2){this.story.pendingReturn=true;return true;}this.step++;return true;}return false;}
  if(event==='retake-photos'&&this.phase==='archive'&&payload.space===this.space){this.evidence=this.evidence.filter(id=>!['court-photo','gate-photo','palimpsest','archive-record','time-key'].includes(id));this.story.comparisons=[];this.story.legacyComparison=false;return this._go('photograph');}
  if(event==='photo')return this._photo(payload);
  if(event==='combine')return this._combine(payload);
  if(event==='tone'){
   if(this.phase!=='bell'||payload.space!=='interior:3')return false;
   const bell=hallBells.find(b=>b.id===payload.id);if(!bell||!near(point(payload.position),bell.position,2.5,4))return false;
   if(bell.id!==hallBells[this.step].id){this.story.bellMistakes=Math.min(30,this.story.bellMistakes+1);this.feedback='wrong-tone';return false;}
   this.step++;this.feedback=null;if(this.step===3){this.add('time-key');return this._go('passage');}return true;
  }
  if(event==='recall'&&this.phase==='witness'&&this.step===1){const pos=point(payload.position);if(payload.grounded!==true||payload.space&&payload.space!=='world'||!pos)return false;this.witnessPosition=pos;this.witnessWait=0;this.feedback='escort-wait';return true;}
  return false;
 }
 _photo({camera,direction,space='world'}){
  if(this.phase!=='photograph'||space!=='world')return false;
  const c=point(camera),d=point(direction);if(!c||!d)return false;
  const candidate=this.photographs.find(t=>!this.has(t.id)&&near(c,t.position,t.radius||16,8));
  if(!candidate){this.feedback='photo-distance';return false;}
  const toward=candidate.lookAt.map((v,i)=>v-c[i]);const length=Math.hypot(...toward),dl=Math.hypot(...d);
  if(!length||!dl||toward.reduce((sum,v,i)=>sum+v*d[i],0)/(length*dl)<.82){this.feedback='photo-angle';return false;}
  this.add(candidate.id);this.feedback=null;if(this.has('court-photo','gate-photo'))return this._go('archive');return true;
 }
 _combine({ids,space='world'}){
  if(!['archive','memory'].includes(this.phase)||space!==this.space||!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||!this.has(...ids))return false;
  const key=[...ids].sort().join('|');
  if(this.phase==='archive'&&!this.story.legacyComparison&&['court-photo|film','gate-photo|palimpsest'].includes(key)&&!this.story.comparisons.includes(key)){this.feedback='observe-first';return false;}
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
  if(p==='rescue'&&!this.story.rescueArmed&&context.holding===true&&near(pos,o.target,o.radius,5))this.story.rescueArmed=true;
  if(timers[p]&&(p!=='rescue'||this.story.rescueArmed)){this.remaining=Math.max(0,this.remaining-seconds);if(!this.remaining)return this._timeout();}
  if(p==='witness'&&this.step===1){
   const w=point(context.witnessPosition);if(w)this.witnessPosition=w;
   if(near(pos,this.witnessPosition,18,5)&&context.grounded)this.witnessWait=0;else this.witnessWait=Math.min(60,this.witnessWait+seconds);
   if(this.witnessWait>=8)this.feedback='escort-wait';
   if(near(pos,o.target,7,5)&&near(this.witnessPosition,o.target,8,5)&&context.grounded){this.flags.escorted=true;this.flags.witnessRecovered||=this.flags.injured;this.add('witness-statement');this.trust('mara',2);this.trust('nora',1);this._earn('act1');return this._go('bell');}
   return false;
  }
  const isNear=near(pos,o.target,o.radius,['gates'].includes(o.mechanic)?18:5);
  if(o.mechanic==='assist'&&context.evacuationClear===true&&context.grounded&&isNear){this.step++;return true;}
  if(o.mechanic==='gates'&&near(pos,this.wake,3.2,3.2)){
   this.remaining=Math.max(0,this.remaining-2*seconds);this.feedback='wake';return false;
  }
  if(this.feedback==='wake')this.feedback=null;
  if(o.mechanic==='gates'&&isNear){this.step++;return this._stepDone(p);}
  if(['hold','stealth','ritual'].includes(o.mechanic)){
   const groundedOK=!o.grounded||context.grounded===true;
   const quietOK=o.mechanic!=='stealth'||context.hidden===true;
   if(o.mechanic==='stealth'&&quietOK&&this.feedback==='scanned')this.feedback=null;
   if(isNear&&context.holding===true&&groundedOK&&quietOK)this.hold+=seconds;else this.hold=Math.max(0,this.hold-seconds*2);
   if(o.mechanic==='stealth'&&isNear&&context.holding&&!quietOK)this.feedback='scanned';
   if(this.hold+1e-6>=o.holdSeconds){if(p==='riverRescue'&&context.evacuationClear===false){this.hold=o.holdSeconds;return false;}this.hold=0;
    if(p==='rescue')return this._go('carry');
    if(p==='carry'){if(this.step===2){this.trust('mara',1);return this._go('nora');}this.flags.rescued=true;this.trust('mara',1);this.trust('nora',1);this.step=1;this.checkpoint=this.snapshot(false);return true;}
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
  const restored=new CovenantCampaign(saved,{...locations,photographs:this._photographs});const cases=this.cases;Object.assign(this,restored);this.cases=cases;this.rewarded=cleanList([...this.rewarded,...rewarded],rewardIds);this.earned=cleanList([...this.earned,...earned],rewardIds);this.checkpoint=saved;return true;
 }
 snapshot(checkpoint=true){return {campaignVersion:4,cases:checkpoint?this.cases.snapshot():undefined,story:clone(this.story),phase:this.phase,flags:{...this.flags},relationships:{...this.relationships},evidence:[...this.evidence],step:this.step,hold:this.hold,elapsed:this.elapsed,remaining:this.remaining,witnessPosition:[...this.witnessPosition],witnessWait:this.witnessWait,recoveryFrom:this.recoveryFrom,rewarded:[...this.rewarded],earned:[...this.earned],completed:[...this.completed],feedback:this.feedback,checkpoint:checkpoint&&this.checkpoint?clone({...this.checkpoint,checkpoint:null}):null};}
}
export {PEOPLE,ENDINGS};
