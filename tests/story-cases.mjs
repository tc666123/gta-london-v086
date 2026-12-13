import test from 'node:test';
import assert from 'node:assert/strict';
import {CovenantCampaign} from '../dist/living/covenant-campaign.mjs';
import {LondonCases,CASE_IDS,STORIES} from '../dist/living/story-cases.mjs';
import {Progress} from '../dist/living/progress.mjs';
const sites={rain:{start:[0,0,0],end:[0,0,16]},frames:[{position:[0,1,0],aim:[0,1,20]},{position:[18,1,0],aim:[0,1,20]}],river:{dock:[0,0,0],fast:[35,12,10],high:[80,30,15]},seals:[[12,0,0],[50,0,0],[80,0,0]]};
const played=()=>new CovenantCampaign({campaignVersion:4,phase:'memory',evidence:['film','archive-record']});
function run(id){
 const q=played().cases;q.sites=sites;assert(q.start(id,played()));return q;
}
const act=(q,choice,ctx={})=>q.act(q.objective.mechanic,{choice,position:q.objective.target,...ctx});
test('case triggers require actual story milestones and remain available after the epilogue',()=>{
 const s=new CovenantCampaign(),q=s.cases;
 for(const id of CASE_IDS){assert(!q.start(id,s));assert(STORIES[id].title.zh&&STORIES[id].title.en);for(const [,texts]of Object.entries(STORIES[id].choices))assert(texts.every(t=>t.en&&t.zh));}
 const after=new CovenantCampaign({...played().snapshot(),phase:'complete',flags:{verdict:'oath'}});
 for(const id of CASE_IDS)assert(q.start(id,after));
});
test('Arthur needs two physical vantage points and correct framing, not the main story photos',()=>{
 const q=run('photographer');assert(!q.match([0,1,0],[0,0,-1]));assert(!q.match([18,1,0],[0,0,1]));assert(!act(q,'credit'));
 assert(q.match([0,1,0],[0,0,1]));q.frames++;
 assert(!q.match([0,1,0],[0,0,1]));assert(q.match([18,1,0],[-18,0,20]));q.frames++;assert(!act(q,'credit',{space:'interior:0'}));assert(act(q,'credit'));assert.equal(q.done.photographer,'credit');assert(!q.start('photographer',played()));
});
test('Ellis waits for a contact and grounded cover. Contacts change radius, distance or cover continuity',()=>{
 for(const helper of ['nora','mara','sam']){
  const q=run('rain');assert(!act(q,'other'));assert(act(q,helper));
  assert.equal(q.objective.radius,helper==='nora'?7:4);
  for(const context of [{grounded:false,holding:true},{grounded:true,holding:false},{grounded:true,holding:true,paused:true}])q.tick(1,{position:q.walker,...context});
  assert.equal(q.crossing,0);
  q.tick(1,{position:q.walker,grounded:true,holding:true});const before=q.crossing;
  q.tick(1,{position:q.walker,grounded:true,holding:false});assert.equal(q.crossing>before,helper==='sam');
  for(let i=0;i<15;i++)q.tick(1,{position:q.walker,grounded:true,holding:true});
  assert.equal(q.objective.mechanic,'statement');assert.equal(q.walker[2],helper==='mara'?16*.58:16);assert(act(q));assert.equal(q.done.rain,helper);
  const s=played();s.cases=q;assert(s.dialogue('en').some(l=>l.text.includes('Ellis')));
 }
});
test('Jo requires flight interception followed by physical return. Timeout restarts just the rescue',()=>{
 const q=run('river');assert(act(q,'fast'));const p=q.sling;q.tick(1,{paused:true});assert.equal(q.time,45);
 q.tick(1,{});assert.notDeepEqual(q.sling,p);assert(!act(q));assert(act(q,undefined,{airborne:true}));assert(!act(q,undefined,{position:p}));
 for(let i=0;i<44;i++)q.tick(1,{});assert.equal(q.objective.mechanic,'launch');assert(!q.caught);assert(!q.done.river);
 assert(act(q,'high'));assert.equal(q.time,75);assert(act(q,undefined,{airborne:true}));
 const saved=new LondonCases(q.snapshot());saved.sites=sites;assert.equal(saved.objective.mechanic,'return');assert(act(saved));assert.equal(saved.done.river,'high');
});
test('nonlinear seal visits, order rejection and independent cosmetic unlock',()=>{
 const q=run('oath');
 for(const i of [2,0,1])assert(q.act('collect',{position:sites.seals[i]}));
 assert.deepEqual(q.seals,[2,0,1]);assert(!act(q,'blue'));assert(act(q,1));assert(!act(q,0));assert.equal(q.order,0);
 for(const i of [1,2,0])assert(act(q,i));
 assert(act(q,'blue'));assert.equal(q.done.oath,'blue');
});
test('progress serialisation and main retries preserve side stories and isolate the exploration mode',()=>{
 const s=played();s.checkpoint=s.snapshot(false);s.cases=run('river');assert(act(s.cases,'high'));
 const p=new Progress({experienceMode:'explore',campaign:s.snapshot()});const loaded=new Progress(JSON.parse(JSON.stringify(p.snapshot())));
 assert.equal(loaded.experienceMode,'explore');assert(loaded.campaign.retry());assert.equal(loaded.campaign.cases.line,'high');assert.equal(loaded.campaign.cases.active,'river');
 assert(!JSON.stringify(loaded.snapshot()).includes('"sites"'));
});
test('river assistance cannot advance by shielding or leaving the injured person. Protect the exposed side',()=>{
 for(const route of ['stealth','pursuit']){
  const s=new CovenantCampaign({campaignVersion:4,phase:'riverRescue',flags:{route},step:1,remaining:80});
  const ctx=()=>({position:s.objective.target,space:'world',holding:true,grounded:true,evacuationClear:true});
  for(let i=0;i<8;i++)s.tick(1,ctx());assert.equal(s.step,1);
  assert(!s.apply('river-plan',{...ctx(),id:'rush'}));assert(s.apply('river-plan',{...ctx(),id:'support'}));
  s.tick(1,{...ctx(),grounded:false});s.tick(1,{...ctx(),evacuationClear:false});assert.equal(s.step,1);
  s.tick(1,ctx());assert.equal(s.step,2);
  assert(!s.apply('river-plan',{...ctx(),id:route==='stealth'?'west':'east'}));assert(s.apply('river-plan',{...ctx(),id:route==='stealth'?'east':'west'}));
  s.tick(1,ctx());s.tick(1,ctx());assert.equal(s.phase,'memory');
 }
});
test('the Guardian must return to the central seal and explicitly surrender after three separate answers',()=>{
 let s=new CovenantCampaign({campaignVersion:4,phase:'ritual',flags:{verdict:'guardian'}});
 for(let i=0;i<3;i++)assert(s.apply('finale-action',{space:s.space,position:s.objective.target,kind:'release'}));
 s=new CovenantCampaign(s.snapshot());assert(!s.story.relinquished);assert.equal(s.objective.mechanic,'surrender');assert.equal(s.story.consent.length,3);
 assert(!s.apply('finale-action',{space:s.space,position:[4,0,-20],kind:'surrender'}));assert(s.apply('finale-action',{space:s.space,position:s.objective.target,kind:'surrender'}));assert(s.story.relinquished);assert.equal(s.phase,'complete');
});
test('a moving aerial mark and wake have different effects on the pursuit clock',()=>{
 const s=new CovenantCampaign({campaignVersion:4,phase:'riverPursuit',remaining:80});
 const a=s.objective.target;s.tick(.5,{position:s.wake});assert.notDeepEqual(a,s.objective.target);assert.equal(s.step,0);assert.equal(s.remaining,78.5);
 s.tick(.5,{position:s.objective.target});assert.equal(s.step,1);
});
