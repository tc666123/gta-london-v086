import './police-radio.mjs';
// Retry transient CDN errors for static assets only.
const baseFetch=globalThis.fetch.bind(globalThis);
globalThis.fetch=async function(input,options){let asset=false;try{const u=new URL(typeof input==='string'?input:input.url,location.href);asset=u.origin===location.origin&&u.pathname.includes('/assets/')&&(!options?.method||options.method==='GET')}catch{}if(!asset)return baseFetch(input,options);for(let attempt=0;;attempt++){try{const response=await baseFetch(input,options);if(attempt>=3||![429,502,503,504].includes(response.status))return response;response.body?.cancel().catch(()=>{});}catch(error){if(attempt>=3)throw error;}await new Promise(resolve=>setTimeout(resolve,500*2**attempt));}};
let language='zh';try{language=new URLSearchParams(location.search).get('lang')||localStorage.getItem('kclCityLang')||'zh'}catch{}language=language==='en'?'en':'zh';
if(matchMedia('(pointer: coarse)').matches){document.documentElement.classList.add('touch-surface');const fit=()=>{document.documentElement.style.setProperty('--touch-vw',(visualViewport?.width||document.documentElement.clientWidth)+'px');document.documentElement.style.setProperty('--touch-vh',(visualViewport?.height||innerHeight)+'px')};fit();visualViewport?.addEventListener('resize',fit);addEventListener('resize',fit);}
export const uiText=(zh,en)=>language==='en'?en:zh;
export function applyTranslations(root=document){for(const el of root.querySelectorAll('[data-ui-zh]'))el.textContent=el.dataset[language==='en'?'uiEn':'uiZh']||el.dataset.uiZh;}
export function setUiLanguage(next){language=next==='en'?'en':'zh';try{localStorage.setItem('kclCityLang',language)}catch{}document.documentElement.lang=language==='en'?'en':'zh-CN';applyTranslations();window.dispatchEvent(new CustomEvent('gta-ui-language',{detail:language}));window.dispatchEvent(new CustomEvent('gta-languagechange',{detail:language}));}

// Original, locally synthesized score. No paid API, downloads or copyrighted tracks.
// "Sacred cinematic": formant choir + strings + sub drone, harp arpeggios, bell chimes and soft timpani over a hall reverb, in D minor (i - VI - III - VII).
const D3=146.83,BEAT=60/72,hz=n=>D3*Math.pow(2,n/12);
const CHORDS=[[0,7,12,15],[-4,3,8,12],[3,7,10,15],[-2,5,10,14]];
const LAYER_GAIN={loading:[.030,.016,.030],ready:[.085,.045,.045],day:[.048,.026,.030],rain:[.046,.028,.028],night:[.040,.030,.034],interior:[.020,.016,.016],flight:[.090,.050,.048]};
// Rendered scores (assets/audio): sanctum = epic title/flight, vigil = calm exploration, pursuit = police chase. [track, gain, low-pass Hz]
const MIX={loading:['sanctum',.34,5000],ready:['sanctum',.62,14000],flight:['sanctum',.55,14000],day:['vigil',.5,14000],rain:['vigil',.42,3600],night:['vigil',.46,7000],interior:['vigil',.24,900],pursuit:['pursuit',.56,14000]};
const PLUCK={loading:.014,ready:.070,day:.040,rain:.034,night:.032,interior:.022,flight:.062},DRUM={ready:.55,flight:.65,day:.30,rain:.24,night:.24};
class SacredScore{
 constructor(){this.ctx=null;this.enabled=true;this.profile='loading';this.next=0;this.step=0;this.notes=0;this.radioActive=false;try{this.enabled=localStorage.getItem('gta-score-muted')!=='1'}catch{}this.timer=setInterval(()=>this.update(),250);}
 start(){if(!this.enabled)return;try{if(!this.ctx){const c=this.ctx=new (globalThis.AudioContext||globalThis.webkitAudioContext)();this.master=c.createGain();this.master.gain.value=.30;
   const limiter=c.createDynamicsCompressor();limiter.threshold.value=-14;limiter.knee.value=12;limiter.ratio.value=6;limiter.attack.value=.02;limiter.release.value=.6;this.master.connect(limiter);limiter.connect(c.destination);
   // Cathedral-style reverb from a generated stereo impulse response.
   const len=Math.floor(c.sampleRate*3.2),ir=c.createBuffer(2,len,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let lp=0;for(let i=0;i<len;i++){lp+=((Math.random()*2-1)-lp)*.45;d[i]=lp*Math.pow(1-i/len,2.7)}}
   this.bus=c.createGain();const send=c.createBiquadFilter();send.type='lowpass';send.frequency.value=3400;const verb=c.createConvolver();verb.buffer=ir;const wet=c.createGain();wet.gain.value=.9;this.bus.connect(this.master);this.bus.connect(send);send.connect(verb);verb.connect(wet);wet.connect(this.master);
   const noise=c.createBuffer(1,Math.floor(c.sampleRate*.35),c.sampleRate),nd=noise.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;this.noiseBuf=noise;
   this.trackLP=c.createBiquadFilter();this.trackLP.type='lowpass';this.trackLP.frequency.value=14000;this.trackLP.connect(this.master);this.buffers={};this.cur=null;this.curTrack='';this.trackFailed=false;
   const layer=(out)=>{const gain=c.createGain();gain.gain.value=0;gain.connect(out);return gain};
   // Layer 0: choir ("ah" formants) with a gentle swell node and shared vibrato.
   const choirGain=layer(this.bus);this.swell=c.createGain();this.swell.connect(choirGain);const choirIn=c.createGain();choirIn.gain.value=.5;
   for(const [f,q,g] of [[700,7,1],[1220,9,.55],[2600,11,.28]]){const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;const bg=c.createGain();bg.gain.value=g;choirIn.connect(bp);bp.connect(bg);bg.connect(this.swell)}
   const vib=c.createOscillator(),vibDepth=c.createGain();vib.frequency.value=5.1;vibDepth.gain.value=7;vib.connect(vibDepth);vib.start();
   const choir=[];for(let j=0;j<8;j++){const o=c.createOscillator();o.type='sawtooth';o.detune.value=(j%2?1:-1)*5;vibDepth.connect(o.detune);o.connect(choirIn);o.start();choir.push(o)}
   // Layer 1: warm strings.  Layer 2: sub / root drone.
   const padGain=layer(this.bus),padLP=c.createBiquadFilter();padLP.type='lowpass';padLP.frequency.value=1500;padLP.connect(padGain);const pad=[];for(let j=0;j<4;j++){const o=c.createOscillator();o.type='sawtooth';o.detune.value=(j%2?1:-1)*6;o.connect(padLP);o.start();pad.push(o)}
   const subGain=layer(this.bus),sub=[];[['sine',0],['triangle',0],['sine',0]].forEach(([type])=>{const o=c.createOscillator();o.type=type;o.connect(subGain);o.start();sub.push(o)});
   this.layers=[{gain:choirGain,voices:choir},{gain:padGain,voices:pad},{gain:subGain,voices:sub}];this.step=0;this.next=c.currentTime+.15;this.retune(CHORDS[0],c.currentTime)}
   this.ctx.resume();this.update(true)}catch{}}
 toggle(){this.enabled=!this.enabled;try{localStorage.setItem('gta-score-muted',this.enabled?'0':'1')}catch{}if(this.enabled)this.start();else if(this.ctx)this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.5);return this.enabled;}
 setRadioActive(on){this.radioActive=on;this.update(true)}
 retune(chord,t){const [choir,pad,sub]=this.layers.map(l=>l.voices);choir.forEach((o,j)=>o.frequency.setTargetAtTime(hz(chord[j>>1]),t,.45));pad.forEach((o,j)=>o.frequency.setTargetAtTime(hz(chord[j]+12),t,.6));[chord[0]-12,chord[0],chord[0]-5].forEach((n,j)=>sub[j].frequency.setTargetAtTime(hz(n),t,.5))}
 loadTrack(name){if(name in this.buffers)return;this.buffers[name]=null;try{const x=new XMLHttpRequest();x.open('GET',new URL('../assets/audio/'+name+'.mp3',import.meta.url).href);x.responseType='arraybuffer';
  x.onload=()=>{if(x.status!==200){this.trackFailed=true;return}this.ctx.decodeAudioData(x.response,b=>{this.buffers[name]=b},()=>{this.trackFailed=true})};x.onerror=()=>{this.trackFailed=true};x.send()}catch{this.trackFailed=true}}
 applyTrack(profile,t){const [name,vol,lp]=MIX[profile]||MIX.day;this.trackLP.frequency.setTargetAtTime(lp,t,.8);
  if(name!==this.curTrack){this.loadTrack(name);const buf=this.buffers[name];if(buf){const old=this.cur;if(old){old.gain.gain.setTargetAtTime(0,t,1.2);setTimeout(()=>{try{old.src.stop()}catch{}old.gain.disconnect()},6000)}
    const g=this.ctx.createGain();g.gain.value=0;g.connect(this.trackLP);const src=this.ctx.createBufferSource();src.buffer=buf;src.loop=true;src.connect(g);src.start(0,name==='vigil'?Math.random()*buf.duration*.5:0);g.gain.setTargetAtTime(vol,t,1.6);this.cur={src,gain:g};this.curTrack=name}}
  else if(this.cur)this.cur.gain.gain.setTargetAtTime(vol,t,1.2)}
 update(force=false){
  ensurePauseControls();
  const loading=document.getElementById('loading'),L=window.CityWorld?.living;
  const next=loading?(loading.classList.contains('ready')?'ready':'loading'):L?.interiors?.active?'interior':window.game?.player?.flight?'flight':L?.state?.rain>.25?'rain':(L?.state?.solar?.altitude??20)<0?'night':'day';
  const mood=next!=='loading'&&next!=='ready'&&next!=='interior'&&window.game?.wanted?.level>0?'pursuit':next;
  if(!this.ctx||this.ctx.state!=='running')return;const c=this.ctx,t=c.currentTime;
  if(mood!==this.profile||force){this.profile=mood;this.layers.forEach((l,i)=>l.gain.gain.setTargetAtTime(this.trackFailed?(LAYER_GAIN[mood]||LAYER_GAIN.day)[i]:0,t,1.8))}
  const live=this.enabled&&!this.radioActive&&!document.hidden;
  this.master.gain.setTargetAtTime(live?(this.trackFailed?.30:1):0,t,1);
  if(!live)return;
  if(!this.trackFailed){this.applyTrack(mood,t);return}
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
const music=new SacredScore();
window.GtaPresentation={get language(){return language},setLanguage:setUiLanguage,music};
const controls=document.createElement('div');controls.className='presentation-controls';controls.innerHTML='<button id="edition-language" type="button" aria-label="Language / 语言">中文 / EN</button><button id="edition-sound" type="button"></button>';
document.querySelector('#loading>header')?.append(controls);
const sound=controls.querySelector('#edition-sound');function soundLabel(){sound.textContent=music.enabled&&music.ctx?uiText('音乐 开','Music on'):uiText('启用音乐','Enable music');sound.setAttribute('aria-pressed',String(music.enabled&&!!music.ctx));sound.title=uiText('点击后启用原创环境配乐；场景变化时柔和过渡','Enable the original ambient score; it fades with each scene');const b=document.getElementById('score-toggle');if(b)b.textContent=music.enabled?uiText('环境配乐 · 开','Ambient score · On'):uiText('环境配乐 · 关','Ambient score · Off');}
function ensurePauseControls(){const menu=document.querySelector('#ex-menu .ex-menu-actions');if(!menu||document.getElementById('score-toggle'))return;const score=document.createElement('button');score.id='score-toggle';score.onclick=()=>{music.toggle();soundLabel()};const lang=document.createElement('button');lang.dataset.uiZh='语言 · 中文 / EN';lang.dataset.uiEn='Language · 中文 / EN';lang.onclick=()=>setUiLanguage(language==='en'?'zh':'en');menu.append(score,lang);soundLabel();applyTranslations(menu);}
controls.querySelector('#edition-language').onclick=()=>setUiLanguage(language==='zh'?'en':'zh');sound.onclick=()=>{if(!music.ctx&&music.enabled)music.start();else music.toggle();soundLabel()};
const gesture=()=>{music.start();soundLabel()};addEventListener('pointerdown',gesture,{once:true});addEventListener('keydown',gesture,{once:true});
addEventListener('gta-ui-language',soundLabel);document.addEventListener('visibilitychange',()=>music.update(true));soundLabel();
// Only the visible main/menu controls are translated here; storyline content is separate.
addEventListener('gta-ui-language',()=>{const L=window.CityWorld?.living;if(!L)return;const pairs=[['map','地图','Map'],['guide','操作','Guide'],['photo','摄影','Photo'],['menu','菜单','Menu']];for(const [id,zh,en]of pairs){const b=document.querySelector('.ex-tools [data-action='+id+']');if(b){for(const n of b.childNodes)if(n.nodeType===3)n.textContent=uiText(zh,en)}}});
applyTranslations();
