import test from 'node:test';
import assert from 'node:assert/strict';
import {PHASES,BEATS,DIALOGUE,BEAT_GUIDANCE,CARE_DIALOGUE,FILM_DIALOGUE,ENDINGS} from '../dist/living/covenant-script.mjs';
import {CabMystery,CAB_FOLLOWUP} from '../dist/living/night-cab.mjs';
const stop=s=>{for(let n=0;n<3;n++)s.tick(1,{position:s.objective.target,mode:'drive',kind:'cab',speed:0});};
function drive(route='scenic'){const s=new CabMystery();s.apply('start');stop(s);s.apply('choose',{id:route});return s;}

test('every live story stage has bilingual motivation, next action, success and optional help',()=>{
 for(const phase of PHASES){assert(BEATS[phase],phase);for(const key of ['why','next','success','askHint'])for(const lang of ['zh','en'])assert(BEAT_GUIDANCE[phase]?.[key]?.[lang]?.trim(),phase+'/'+key+'/'+lang);}
 assert(CARE_DIALOGUE.ask.length&&CARE_DIALOGUE.triage.length&&CARE_DIALOGUE.backpack.length);assert(FILM_DIALOGUE.before.length&&FILM_DIALOGUE.after.length);
});
test('opening dialogue withholds the old signature motive; bell HUD does not print the puzzle answer',()=>{
 const early=['rescue','carry','nora','photograph','archive','witness'].flatMap(p=>DIALOGUE[p]).map(q=>q[1].en).join(' ');
 assert(!/you (?:erased|signed)|the signature is yours|give up the power to change our answers/i.test(early));
 assert(!/ebb.*voice.*return/i.test(BEATS.bell[2].en));assert(!/退潮.*人声.*归还/.test(BEATS.bell[2].zh));
 assert(!/readable daylight/.test(BEATS.photograph[2].en));
 assert(DIALOGUE.memory.some(([speaker,line])=>speaker==='sam'&&/I crossed that line out/.test(line.en)));
 assert(/waits|not satisfy/.test(ENDINGS.guardian.body.en));
});
test('cab never reveals a stop recording before the player physically finishes that stop',()=>{
 const s=drive();assert.equal(s.heard,0);assert(s.dialogue('en').every(q=>q.speaker==='Ed'&&!q.recorded));
 assert(!s.transcript('en').some(q=>/outside my house/.test(q.text)));
 stop(s);assert.equal(s.heard,1);assert.equal(s.dialogue('en')[0].speaker,'Imogen');assert.equal(s.dialogue('en')[0].recorded,true);
 assert(s.transcript('en').some(q=>/outside my house/.test(q.text)));assert(!s.transcript('en').some(q=>/Watch the timecode/.test(q.text)));
 stop(s);assert.equal(s.heard,2);assert.equal(s.dialogue('en')[0].speaker,'Ed');assert.equal(s.dialogue('en')[0].recorded,false);
 assert(!s.transcript('en').some(q=>/give this part to Nora/.test(q.text)));
 stop(s);assert.equal(s.heard,3);assert.equal(s.phase,'complete');assert.equal(s.dialogue('en')[0].speaker,'Imogen');
 assert(s.transcript('en').some(q=>/give this part to Nora/.test(q.text)));
 for(const line of s.transcript('zh')){assert(['Ed','Imogen'].includes(line.speaker));assert(!/^(Ed|Imogen)[:：]/.test(line.text));}
});
test('cab transcript survives save, derives old saves safely, and cannot unlock a forged future stop',()=>{
 const s=drive('shortcut');stop(s);const loaded=new CabMystery(JSON.parse(JSON.stringify(s.snapshot())));assert.equal(loaded.heard,1);assert.deepEqual(loaded.transcript('en'),s.transcript('en'));
 const old=new CabMystery({version:1,phase:'drive',route:'scenic',step:2});assert.equal(old.heard,2);assert(!old.transcript('en').some(q=>/give this part to Nora/.test(q.text)));
 const forged=new CabMystery({version:2,phase:'drive',route:'scenic',step:0,heard:3});assert.equal(forged.heard,0);assert(forged.dialogue('en').every(q=>!q.recorded));
});
test('different cab evidence supports different downstream registration and publication facts',()=>{
 for(const evidence of ['fare-consent','meter-pattern'])for(const person of ['nora','sam'])for(const lang of ['zh','en'])assert(CAB_FOLLOWUP[evidence][person][lang]);
 assert.notEqual(CAB_FOLLOWUP['fare-consent'].sam.en,CAB_FOLLOWUP['meter-pattern'].sam.en);
 assert(/permission|address/.test(CAB_FOLLOWUP['fare-consent'].sam.en));assert(/revision|altered/.test(CAB_FOLLOWUP['meter-pattern'].sam.en));
});
