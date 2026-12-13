import test from 'node:test';
import assert from 'node:assert/strict';
import {CovenantCampaign} from '../dist/living/covenant-campaign.mjs';
import {SPOTS,PHASES,ENDINGS} from '../dist/living/covenant-script.mjs';

function choose(s,id){if(s.phase==='nora')s.apply('inspect-film',{detail:'wristband-revision',space:s.space});assert(s.apply('choose',{id,space:s.space}),s.phase+': '+id);}
function hold(s,extra={}){const o=s.objective;for(let i=0;i<Math.ceil(o.holdSeconds);i++)s.tick(1,{position:o.target,holding:true,grounded:true,hidden:true,space:o.space,...extra});if(s.phase==='carry'&&s.step===1)s.apply('care',{id:'triage',position:s.objective.target,space:'world'});}
function photo(s,id){const p=SPOTS.photographs.find(p=>p.id===id),direction=p.lookAt.map((v,i)=>v-p.position[i]);assert(s.apply('photo',{camera:p.position,direction,solarAltitude:-20}));}
function evidence(s,ids){if(s.phase==='archive')s.apply('observe-comparison',{ids,hotspot:'wristband-revision',opacity:.5,space:s.space});return s.apply('combine',{ids,space:s.space});}
function act1({lead='protect',rescue=true}={}){
 const s=new CovenantCampaign();assert(s.apply('start'));
 if(rescue){hold(s);assert.equal(s.phase,'carry');hold(s);}else {s.tick(1,{space:'world',position:s.objective.target,holding:true});for(let i=0;i<90;i++)s.tick(1,{space:'world'});}
 assert.equal(s.phase,'nora');choose(s,lead);photo(s,'court-photo');photo(s,'gate-photo');
 assert.equal(s.phase,'archive');assert(evidence(s,['film','court-photo']));assert(evidence(s,['palimpsest','gate-photo']));
 assert.equal(s.phase,'witness');hold(s);assert.equal(s.step,1);
 s.tick(1,{position:s.objective.target,witnessPosition:s.objective.target,grounded:true,space:'world'});
 assert.equal(s.phase,'bell');return s;
}
function act2(s,route='stealth'){
 for(const id of ['ebb','voice','return']){const mark=s.objective.targets.find(t=>t.id===id);assert(s.apply('tone',{id,position:mark.position,space:'interior:3'}));}
 assert.equal(s.phase,'passage');choose(s,route);
 for(let i=0;i<3;i++){if(route==='stealth')hold(s);else s.tick(1,{position:s.objective.target,space:'world'});}
 assert.equal(s.phase,'riverChoice');return s;
}
function act3(s,priority='rescue'){
 choose(s,priority);
 for(let i=0;i<3;i++){if(priority==='rescue'){
   const context={position:s.objective.target,space:s.space,grounded:true};
   if(i===1){assert(s.apply('river-plan',{...context,id:'support'}));s.tick(1,{...context,evacuationClear:true});}
   else{if(i===2)assert(s.apply('river-plan',{...context,id:s.flags.route==='pursuit'?'west':'east'}));hold(s);}
  }else s.tick(1,{position:s.objective.target,space:'world'});}
 if(priority==='trace'){assert.equal(s.phase,'recovery');hold(s);}
 assert.equal(s.phase,'memory');assert(evidence(s,['keeper-record','witness-statement']));assert.equal(s.phase,'verdict');return s;
}
function finish(s,id){choose(s,id);for(let i=0;i<3;i++){const o=s.objective;if(o.mechanic==='cut')s.apply('finale-action',{kind:'cut',position:o.target,space:o.space,weapon:'knife'});else if(o.mechanic==='consent')s.apply('finale-action',{kind:'release',position:o.target,space:o.space});else hold(s);}
 if(id==='guardian'){assert.equal(s.objective.mechanic,'surrender');assert(s.apply('finale-action',{kind:'surrender',position:s.objective.target,space:s.space}));}
 assert.equal(s.phase,'complete');assert.equal(s.flags.ending,id);return s;}

test('authored four-act campaign is actually completable with each of three earned endings',()=>{
 for(const ending of ['oath','break','guardian']){
  const s=finish(act3(act2(act1())),ending);
  assert.deepEqual(s.completed,['act1','act2','act3','act4']);
  assert.equal(s.objective.ending.body.en,ENDINGS[ending].body.en);
  assert.equal(s.pendingRewards().length,4);assert(s.dialogue('en').some(l=>l.speaker==='narrator'));
 }
});
test('public disclosure costs trust, while practical rescue and escort can repair it',()=>{
 const a=act1(),b=act1({lead:'public'});assert(a.relationships.nora>b.relationships.nora);
 act3(act2(a));act3(act2(b));assert(a.guardianAvailable);assert(b.guardianAvailable);
 const c=act3(act2(act1({lead:'public',rescue:false})));assert.equal(c.guardianAvailable,false);
 assert.equal(c.apply('choose',{id:'guardian',space:c.space}),false);assert.equal(c.phase,'verdict');finish(c,'break');
});
test('rescue failure produces surviving injured witness and a route to the complete story',()=>{
 const s=act1({rescue:false});assert(s.flags.injured);assert(s.flags.witnessRecovered);assert(s.flags.escorted);assert(!s.flags.rescued);
 act3(act2(s));assert(s.guardianAvailable);finish(s,'guardian');
});
test('two independent photographs validate camera position and angle without night/weather softlock',()=>{
 const s=new CovenantCampaign();s.apply('start');hold(s);hold(s);choose(s,'protect');
 assert.equal(s.apply('photo',{camera:[0,0,0],direction:[0,0,1]}),false);assert.equal(s.feedback,'photo-distance');
 const p=SPOTS.photographs[0];assert.equal(s.apply('photo',{camera:p.position,direction:[0,0,-1]}),false);assert.equal(s.feedback,'photo-angle');
 photo(s,p.id);assert.equal(s.phase,'photograph');assert.equal(s.apply('photo',{camera:p.position,direction:p.lookAt.map((v,i)=>v-p.position[i])}),false);
 photo(s,'gate-photo');assert.equal(s.phase,'archive');
});
test('evidence puzzle requires held independent evidence, actual combinations and correct room',()=>{
 const s=new CovenantCampaign({campaignVersion:3,phase:'archive',evidence:['film','court-photo','gate-photo']});
 assert.equal(s.apply('combine',{ids:['film','court-photo'],space:'world'}),false);
 assert.equal(evidence(s,['film','gate-photo']),false);assert.equal(s.feedback,'wrong-pair');
 assert.equal(evidence(s,['palimpsest','gate-photo']),false);assert(evidence(s,['film','court-photo']));
 assert(evidence(s,['palimpsest','gate-photo']));assert.equal(s.phase,'witness');
});
test('bell puzzle requires physical hall position and inferred order, with immediate recoverable reset',()=>{
 const s=act1();assert.equal(s.apply('tone',{id:'ebb',position:[-4,0,-20],space:'world'}),false);
 assert.equal(s.apply('tone',{id:'return',position:[4,0,-20],space:'interior:3'}),false);assert.equal(s.step,0);
 assert.equal(s.apply('tone',{id:'ebb',position:[99,0,99],space:'interior:3'}),false);
 act2(s);assert(s.has('time-key','keeper-record'));
});
test('holds require real proximity and appropriate controls, with no advance from another coordinate space',()=>{
 const s=new CovenantCampaign({}, {rescue:[-10,40,20]});s.apply('start');
 for(let i=0;i<5;i++)s.tick(1,{position:[-10,40,20],space:'interior:3',holding:true});assert.equal(s.remaining,90);
 for(let i=0;i<5;i++)s.tick(1,{position:[-10,0,20],holding:true});assert.equal(s.phase,'rescue');
 hold(s);assert.equal(s.phase,'carry');hold(s,{grounded:false});assert.equal(s.phase,'carry');hold(s);assert.equal(s.phase,'nora');
});
test('witness falls behind safely, can be recalled, and escort cannot complete without the witness',()=>{
 const s=new CovenantCampaign({campaignVersion:3,phase:'witness'});hold(s);
 for(let i=0;i<10;i++)s.tick(1,{position:[100,0,100],grounded:false});assert.equal(s.feedback,'escort-wait');
 s.tick(1,{position:s.objective.target,grounded:true});assert.equal(s.phase,'witness');
 assert.equal(s.apply('recall',{position:s.objective.target,grounded:false}),false);
 assert(s.apply('recall',{position:s.objective.target,grounded:true,space:'world'}));
 s.tick(1,{position:s.objective.target,grounded:true});assert.equal(s.phase,'bell');
});
test('stealth and chase are different playable verbs; both timeouts always retain a playable continuation',()=>{
 const quiet=act1();for(const id of ['ebb','voice','return'])quiet.apply('tone',{id,position:quiet.objective.targets.find(t=>t.id===id).position,space:'interior:3'});choose(quiet,'stealth');
 hold(quiet,{hidden:false});assert.equal(quiet.step,0);assert.equal(quiet.feedback,'scanned');
 for(let i=0;i<120;i++)quiet.tick(1,{space:'world'});assert.equal(quiet.phase,'recovery');assert(quiet.flags.infiltrationFailed);
 hold(quiet);assert.equal(quiet.phase,'riverChoice');act3(quiet);finish(quiet,'oath');
 const chase=act2(act1(),'pursuit');act3(chase,'trace');assert(chase.has('pursuer-mark','passengers-safe'));finish(chase,'break');
});
test('river rescue and pursuit timeouts never leave an unwinnable timer or missing memory evidence',()=>{
 for(const priority of ['rescue','trace']){const s=act2(act1());choose(s,priority);for(let i=0;i<100;i++)s.tick(1,{space:'world'});assert.equal(s.phase,'recovery');hold(s);assert.equal(s.phase,'memory');assert(evidence(s,['keeper-record','witness-statement']));finish(s,'oath');}
});
test('save/load preserves an in-progress physical ritual and rewards cannot be farmed by retry',()=>{
 const s=act3(act2(act1()));const reward=s.pendingRewards()[0];assert(s.claimReward(reward.id));assert.equal(s.claimReward(reward.id),false);choose(s,'guardian');s.apply('finale-action',{kind:'release',position:s.objective.target,space:s.space});
 const saved=JSON.parse(JSON.stringify(s.snapshot())),loaded=new CovenantCampaign(saved);assert.equal(loaded.phase,'ritual');assert.equal(loaded.step,1);for(let i=0;i<2;i++)loaded.apply('finale-action',{kind:'release',position:loaded.objective.target,space:loaded.space});assert.equal(loaded.objective.mechanic,'surrender');assert(loaded.apply('finale-action',{kind:'surrender',position:loaded.objective.target,space:loaded.space}));assert.equal(loaded.phase,'complete');
 for(const r of loaded.pendingRewards())assert(loaded.claimReward(r.id));assert.equal(loaded.pendingRewards().length,0);assert(loaded.retry());assert.equal(loaded.phase,'ritual');for(let i=0;i<3;i++)loaded.apply('finale-action',{kind:'release',position:loaded.objective.target,space:loaded.space});assert(loaded.apply('finale-action',{kind:'surrender',position:loaded.objective.target,space:loaded.space}));assert.equal(loaded.pendingRewards().length,0);
 assert.equal(JSON.stringify(loaded.snapshot()).length<8000,true);
});
test('latest rescue checkpoint survives failure and reload so players can retry without losing economy reward claims',()=>{
 const s=new CovenantCampaign();s.apply('start');s.tick(1,{position:s.objective.target,holding:true});for(let i=0;i<90;i++)s.tick(1,{});assert.equal(s.phase,'nora');const loaded=new CovenantCampaign(s.snapshot());assert(loaded.retry());assert.equal(loaded.phase,'rescue');assert.equal(loaded.remaining,90);assert.equal(loaded.flags.injured,false);
});
test('legacy v2 completion migrates into continuation, preserving evidence and already issued reward',()=>{
 const s=new CovenantCampaign({storyVersion:2,phase:'complete',flags:{rescued:true,lead:'protect',ending:'guardian',rewarded:true},evidence:['film','courtyard-photo','archive-record','witness-statement'],relationships:{nora:2,mara:2},side:{status:'complete'}});
 assert.equal(s.phase,'witness');assert(s.has('archive-record','film','court-photo','gate-photo','witness-statement'));assert(s.rewarded.includes('covenant-act1'));assert(!s.pendingRewards().some(r=>r.id==='covenant-act1'));assert.equal(s.relationships.nora,2);
});
test('save fields are bounded, copied and structurally safe',()=>{
 const raw={campaignVersion:3,phase:'forged',evidence:['film','film','bogus'],remaining:Infinity,relationships:{nora:1e9,sam:NaN},flags:{escorted:'yes'},step:500,checkpoint:{campaignVersion:3,phase:'rescue',checkpoint:{phase:'complete'}}};
 const s=new CovenantCampaign(raw);assert.equal(s.phase,'dormant');assert.deepEqual(s.evidence,['film']);assert.equal(s.relationships.nora,3);assert.equal(s.relationships.sam,0);assert.equal(s.flags.escorted,false);assert.equal(s.step,2);assert.equal(s.snapshot().checkpoint.checkpoint,null);
 const snapshot=s.snapshot();snapshot.evidence.push('fake');assert(!s.evidence.includes('fake'));
 for(const phase of PHASES){const q=new CovenantCampaign({campaignVersion:3,phase,flags:{verdict:'oath',route:'stealth'}});assert(q.objective.hint.en);assert(q.objective.hint.zh);assert.equal(typeof q.objective.space,'string');}
});
