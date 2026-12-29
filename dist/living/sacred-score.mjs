// Original, locally synthesized score. No paid API, downloads or copyrighted tracks.
// "Sacred cinematic": formant choir + strings + sub drone, harp arpeggios, bell chimes and soft timpani over a hall reverb, in D minor (i - VI - III - VII).
const D3=146.83,BEAT=60/72,hz=n=>D3*Math.pow(2,n/12);
const CHORDS=[[0,7,12,15],[-4,3,8,12],[3,7,10,15],[-2,5,10,14]];
const LAYER_GAIN={loading:[.030,.016,.030],ready:[.085,.045,.045],day:[.048,.026,.030],rain:[.046,.028,.028],night:[.040,.030,.034],interior:[.020,.016,.016],flight:[.090,.050,.048]};
// Rendered scores (assets/audio). Title = sanctum only. In game the track follows where you are and what you do:
// pursuit > interior > flight > night / rain > area (strand: Strand & Somerset House, westminster: Parliament Square & the Tower, thames: the river banks & London Eye).
// Entries are [track, gain, low-pass Hz]. A missing area track quietly falls back to vigil.
const MIX={vespers:['vespers',.52,10500],loading:['sanctum',.34,5000],ready:['sanctum',.62,14000],flight:['skyward',.56,14000],interior:['interior',.46,3200],pursuit:['pursuit',.56,14000]};
const ZONE_MIX={strand:['strand',.52,14000],westminster:['westminster',.54,14000],thames:['thames',.52,14000]};
const ANCHORS=[['westminster',51.5007,-.1246,420],['westminster',51.4994,-.1273,300],['strand',51.5111,-.1171,330]];
const OLD_TRACKS=new Set(['sanctum','vigil','pursuit']);
const profileMix=(profile,zone)=>{const z=ZONE_MIX[zone]||ZONE_MIX.strand;
 if(profile==='day')return z;
 if(profile==='rain')return [z[0],z[1]*.82,3600];
 if(profile==='night')return zone==='westminster'?['westminster',.46,7000]:['nocturne',.5,9000];
 return MIX[profile]||z};
const PLUCK={loading:.014,ready:.070,day:.040,rain:.034,night:.032,interior:.022,flight:.062},DRUM={ready:.55,flight:.65,day:.30,rain:.24,night:.24};
export class SacredScore{
 constructor({onUpdate=()=>{}}={}){this.onUpdate=onUpdate;this.ctx=null;this.enabled=true;this.profile='loading';this.next=0;this.step=0;this.notes=0;this.radioActive=false;try{this.enabled=localStorage.getItem('gta-score-muted')!=='1'}catch{}this.timer=setInterval(()=>this.update(),250);}
 start(){if(!this.enabled)return;try{if(!this.ctx){
  const c=this.ctx=new (globalThis.AudioContext||globalThis.webkitAudioContext)({latencyHint:'playback',sampleRate:48000});
  this.master=c.createGain();this.master.gain.value=.30;
  const limiter=c.createDynamicsCompressor();limiter.threshold.value=-14;limiter.knee.value=12;limiter.ratio.value=6;limiter.attack.value=.02;limiter.release.value=.6;this.master.connect(limiter);limiter.connect(c.destination);
  this.trackLP=c.createBiquadFilter();this.trackLP.type='lowpass';this.trackLP.frequency.value=14000;this.trackLP.connect(this.master);this.buffers={};this.cur=null;this.curTrack='';this.trackFailed=false;
 }
 this.ctx.resume().then(()=>this.update(true)).catch(error=>{this.error=error.message});this.update(true)
 }catch(error){this.error=error.message}}
 initFallback(){if(this.layers)return;const c=this.ctx;
   // Cathedral-style reverb from a generated stereo impulse response.
   const len=Math.floor(c.sampleRate*3.2),ir=c.createBuffer(2,len,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let lp=0;for(let i=0;i<len;i++){lp+=((Math.random()*2-1)-lp)*.45;d[i]=lp*Math.pow(1-i/len,2.7)}}
   this.bus=c.createGain();const send=c.createBiquadFilter();send.type='lowpass';send.frequency.value=3400;const verb=c.createConvolver();verb.buffer=ir;const wet=c.createGain();wet.gain.value=.9;this.bus.connect(this.master);this.bus.connect(send);send.connect(verb);verb.connect(wet);wet.connect(this.master);
   const noise=c.createBuffer(1,Math.floor(c.sampleRate*.35),c.sampleRate),nd=noise.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;this.noiseBuf=noise;
   const layer=(out)=>{const gain=c.createGain();gain.gain.value=0;gain.connect(out);return gain};
   // Layer 0: choir ("ah" formants) with a gentle swell node and shared vibrato.
   const choirGain=layer(this.bus);this.swell=c.createGain();this.swell.connect(choirGain);const choirIn=c.createGain();choirIn.gain.value=.5;
   for(const [f,q,g] of [[700,7,1],[1220,9,.55],[2600,11,.28]]){const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;const bg=c.createGain();bg.gain.value=g;choirIn.connect(bp);bp.connect(bg);bg.connect(this.swell)}
   const vib=c.createOscillator(),vibDepth=c.createGain();vib.frequency.value=5.1;vibDepth.gain.value=7;vib.connect(vibDepth);vib.start();
   const choir=[];for(let j=0;j<8;j++){const o=c.createOscillator();o.type='sawtooth';o.detune.value=(j%2?1:-1)*5;vibDepth.connect(o.detune);o.connect(choirIn);o.start();choir.push(o)}
   // Layer 1: warm strings.  Layer 2: sub / root drone.
   const padGain=layer(this.bus),padLP=c.createBiquadFilter();padLP.type='lowpass';padLP.frequency.value=1500;padLP.connect(padGain);const pad=[];for(let j=0;j<4;j++){const o=c.createOscillator();o.type='sawtooth';o.detune.value=(j%2?1:-1)*6;o.connect(padLP);o.start();pad.push(o)}
   const subGain=layer(this.bus),sub=[];[['sine',0],['triangle',0],['sine',0]].forEach(([type])=>{const o=c.createOscillator();o.type=type;o.connect(subGain);o.start();sub.push(o)});
   this.layers=[{gain:choirGain,voices:choir},{gain:padGain,voices:pad},{gain:subGain,voices:sub}];this.step=0;this.next=c.currentTime+.15;this.retune(CHORDS[0],c.currentTime);
 }
 failTrack(name){if(!OLD_TRACKS.has(name)){(this.alias??={})[name]='vigil';this.buffers[name]=null;this.update(true);return}this.trackFailed=true;this.failedTrack=name;
  if(this.cur){const old=this.cur,t=this.ctx.currentTime;old.gain.gain.setTargetAtTime(0,t,.12);old.src.stop(t+1);old.src.onended=()=>{old.src.disconnect();old.gain.disconnect()};this.cur=null;this.curTrack=''}
  this.initFallback();this.update(true);
 }
 toggle(){this.enabled=!this.enabled;try{localStorage.setItem('gta-score-muted',this.enabled?'0':'1')}catch{}if(this.enabled)this.start();else if(this.ctx)this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.5);return this.enabled;}
 setRadioActive(on){this.radioActive=on;this.update(true)}
 retune(chord,t){const [choir,pad,sub]=this.layers.map(l=>l.voices);choir.forEach((o,j)=>o.frequency.setTargetAtTime(hz(chord[j>>1]),t,.45));pad.forEach((o,j)=>o.frequency.setTargetAtTime(hz(chord[j]+12),t,.6));[chord[0]-12,chord[0],chord[0]-5].forEach((n,j)=>sub[j].frequency.setTargetAtTime(hz(n),t,.5))}
 loadTrack(name){if(name in this.buffers)return;this.buffers[name]=null;try{const x=new XMLHttpRequest();x.open('GET',new URL('../assets/audio/'+name+'.mp3',import.meta.url).href);x.responseType='arraybuffer';x.timeout=15000;
  x.onload=()=>{if(x.status!==200){this.failTrack(name);return}this.ctx.decodeAudioData(x.response).then(b=>{this.buffers[name]=b;this.update(true)}).catch(()=>this.failTrack(name))};x.onerror=x.ontimeout=()=>this.failTrack(name);x.send()}catch{this.failTrack(name)}}
 applyTrack(profile,t){let [name,vol,lp]=profileMix(profile,this.zone);name=this.alias?.[name]||name;if(this.lastLP!==lp){this.lastLP=lp;this.trackLP.frequency.setTargetAtTime(lp,t,.8);}
  if(name!==this.curTrack){this.loadTrack(name);const buf=this.buffers[name];if(buf){const old=this.cur;if(old){old.gain.gain.setTargetAtTime(0,t,1.5);old.src.stop(t+8);old.src.onended=()=>{old.src.disconnect();old.gain.disconnect()}}
    const g=this.ctx.createGain();g.gain.value=0;g.connect(this.trackLP);const src=this.ctx.createBufferSource();src.buffer=buf;src.loop=true;src.connect(g);src.start(0,name==='vespers'||OLD_TRACKS.has(name)&&name!=='vigil'?0:Math.random()*buf.duration*.6);g.gain.setTargetAtTime(vol,t,2);this.cur={src,gain:g,vol};this.curTrack=name}}
  else if(this.cur&&this.cur.vol!==vol){this.cur.vol=vol;this.cur.gain.gain.setTargetAtTime(vol,t,1.2)}}
 areaZone(){const W=window.CityWorld,pos=window.game?.player?.pos;if(!W||!pos||!W.latLonToWorld)return this.zone||'strand';
  const now=performance.now();if(this.zoneAt&&now-this.zoneAt<900)return this.rawZone;this.zoneAt=now;
  let z='strand';let best=1e9;this.anchors??=ANCHORS.map(([id,la,lo,r])=>{const w=W.latLonToWorld(la,lo);return {id,x:w.x,z:w.z,r}});
  for(const a of this.anchors){const d=Math.hypot(pos.x-a.x,pos.z-a.z);if(d<a.r&&d<best){best=d;z=a.id}}
  if(W.isWater&&pos.y<30){let wet=false;for(const d of [14,32,52])for(let k=0;k<8&&!wet;k++){const an=k*Math.PI/4;wet=W.isWater(pos.x+Math.cos(an)*d,pos.z+Math.sin(an)*d)}if(wet&&z!=='westminster')z='thames'}
  return this.rawZone=z}
 update(force=false){
  this.onUpdate();
  const loading=document.getElementById('loading'),L=window.CityWorld?.living;
  const next=loading?(loading.classList.contains('ready')?'ready':'loading'):L?.interiors?.active?'interior':window.game?.player?.flight?'flight':L?.state?.rain>.25?'rain':(L?.state?.solar?.altitude??20)<0?'night':'day';
  const mood=next!=='loading'&&next!=='ready'&&next!=='interior'&&window.game?.wanted?.level>0?'pursuit':next;
  if(!this.ctx||this.ctx.state!=='running')return;const c=this.ctx,t=c.currentTime;
  { const raw=mood==='day'||mood==='rain'||mood==='night'?this.areaZone():this.zone||'strand';
    if(!this.zone)this.zone=raw;else if(raw!==this.zone){if(raw!==this.pendZone){this.pendZone=raw;this.pendSince=t}else if(t-this.pendSince>4&&t-(this.zoneSince||0)>24){this.zone=raw;this.zoneSince=t}}else this.pendZone=null }
  if(mood!==this.profile||force){this.profile=mood;this.layers?.forEach((l,i)=>l.gain.gain.setTargetAtTime(this.trackFailed?(LAYER_GAIN[mood]||LAYER_GAIN.day)[i]:0,t,1.8))}
  const live=this.enabled&&!this.radioActive&&!document.hidden;
  const dialogue=!!L?.interiors?.dialog?.open||!!L?.campaign?.isTalking||!!L?.campaign?.continuity?.workbench?.dialog.open;const target=live?(this.trackFailed?.30:1)*(dialogue?.48:1):0;if(force||this.lastMaster!==target){this.lastMaster=target;this.master.gain.setTargetAtTime(target,t,1);}
  if(!live)return;
  if(!this.trackFailed){this.applyTrack(mood==='interior'&&[4,7].includes(L?.interiors?.active?.id)?'vespers':mood,t);return}
  if(this.next<t-1)this.next=t+.1; // never replay a backlog after the tab was hidden
  while(this.next<t+1.2){this.schedule(this.next);this.next+=BEAT}
 }
 schedule(tt){const p=this.profile,pos=this.step%8,ci=Math.floor(this.step/8)%4,chord=CHORDS[ci];
  if(pos===0){this.retune(chord,tt);this.swell.gain.setTargetAtTime(1.55,tt,.7);this.swell.gain.setTargetAtTime(1,tt+3.2,1.4);
   if(p!=='loading')this.bell(hz(chord[(ci+1)%4]+24),p==='ready'||p==='flight'?.05:.026,tt);
   if(DRUM[p]&&(ci%2===0||p==='flight'||p==='ready'))this.drum(tt,DRUM[p])}
  if(pos===4&&(p==='flight'||p==='ready'))this.drum(tt,DRUM[p]*.55);
  if(PLUCK[p]&&this.notes<14&&(p!=='loading'||pos%2===0))this.pluck(hz(chord[[0,1,2,3,2,1,3,2][pos]]+12+(pos===3||pos===7?12:0)),tt,PLUCK[p]);
  this.step++}
 voice(nodes,end){this.notes++;const last=nodes[0];last.onended=()=>{this.notes--;nodes.forEach(n=>{try{n.disconnect()}catch{}})};}
 pluck(f,tt,vol){const c=this.ctx,g=c.createGain(),a=c.createOscillator(),b=c.createOscillator(),bg=c.createGain();a.type='triangle';a.frequency.value=f;b.type='sine';b.frequency.value=f*2;bg.gain.value=.35;g.gain.setValueAtTime(0,tt);g.gain.linearRampToValueAtTime(vol,tt+.006);g.gain.exponentialRampToValueAtTime(.0001,tt+1.9);a.connect(g);b.connect(bg).connect(g);g.connect(this.bus);a.start(tt);b.start(tt);a.stop(tt+2);b.stop(tt+2);this.voice([a,b,g,bg]);}
 bell(f,vol,tt){const c=this.ctx,g=c.createGain(),a=c.createOscillator(),b=c.createOscillator(),bg=c.createGain();a.type='sine';a.frequency.value=f;b.type='sine';b.frequency.value=f*2.76;bg.gain.value=.18;g.gain.setValueAtTime(0,tt);g.gain.linearRampToValueAtTime(vol,tt+.01);g.gain.exponentialRampToValueAtTime(.0001,tt+4.2);a.connect(g);b.connect(bg).connect(g);g.connect(this.bus);a.start(tt);b.start(tt);a.stop(tt+4.3);b.stop(tt+4.3);this.voice([a,b,g,bg]);}
 drum(tt,vol){const c=this.ctx,o=c.createOscillator(),g=c.createGain(),n=c.createBufferSource(),nf=c.createBiquadFilter(),ng=c.createGain();o.type='sine';o.frequency.setValueAtTime(140,tt);o.frequency.exponentialRampToValueAtTime(58,tt+.35);g.gain.setValueAtTime(0,tt);g.gain.linearRampToValueAtTime(vol*.22,tt+.01);g.gain.exponentialRampToValueAtTime(.0001,tt+1.5);n.buffer=this.noiseBuf;nf.type='lowpass';nf.frequency.value=260;ng.gain.setValueAtTime(vol*.13,tt);ng.gain.exponentialRampToValueAtTime(.0001,tt+.3);o.connect(g);g.connect(this.bus);n.connect(nf);nf.connect(ng);ng.connect(this.bus);o.start(tt);n.start(tt);o.stop(tt+1.6);n.stop(tt+.35);this.voice([o,g,n,nf,ng]);}
 diagnostics(){return {state:this.ctx?.state||'waiting-for-gesture',profile:this.profile,enabled:this.enabled,activeBellVoices:this.notes,padVoices:this.layers?15:0};}
}
