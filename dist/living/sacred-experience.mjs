// Retry transient CDN errors for static assets only.
const baseFetch=globalThis.fetch.bind(globalThis);
globalThis.fetch=async function(input,options){let asset=false;try{const u=new URL(typeof input==='string'?input:input.url,location.href);asset=u.origin===location.origin&&u.pathname.includes('/assets/')&&(!options?.method||options.method==='GET')}catch{}if(!asset)return baseFetch(input,options);for(let attempt=0;;attempt++){try{const response=await baseFetch(input,options);if(attempt>=3||![429,502,503,504].includes(response.status))return response;response.body?.cancel().catch(()=>{});}catch(error){if(attempt>=3)throw error;}await new Promise(resolve=>setTimeout(resolve,500*2**attempt));}};
let language='zh';try{language=new URLSearchParams(location.search).get('lang')||localStorage.getItem('kclCityLang')||'zh'}catch{}language=language==='en'?'en':'zh';
if(matchMedia('(pointer: coarse)').matches){document.documentElement.classList.add('touch-surface');const fit=()=>{document.documentElement.style.setProperty('--touch-vw',(visualViewport?.width||document.documentElement.clientWidth)+'px');document.documentElement.style.setProperty('--touch-vh',(visualViewport?.height||innerHeight)+'px')};fit();visualViewport?.addEventListener('resize',fit);addEventListener('resize',fit);}
export const uiText=(zh,en)=>language==='en'?en:zh;
export function applyTranslations(root=document){for(const el of root.querySelectorAll('[data-ui-zh]'))el.textContent=el.dataset[language==='en'?'uiEn':'uiZh']||el.dataset.uiZh;}
export function setUiLanguage(next){language=next==='en'?'en':'zh';try{localStorage.setItem('kclCityLang',language)}catch{}document.documentElement.lang=language==='en'?'en':'zh-CN';applyTranslations();window.dispatchEvent(new CustomEvent('gta-ui-language',{detail:language}));window.dispatchEvent(new CustomEvent('gta-languagechange',{detail:language}));}

// Original, locally synthesized score. No paid API, downloads or copyrighted tracks.
class SacredScore{
 constructor(){this.ctx=null;this.enabled=true;this.profile='loading';this.next=0;this.bar=0;this.notes=0;this.radioActive=false;try{this.enabled=localStorage.getItem('gta-score-muted')!=='1'}catch{}this.timer=setInterval(()=>this.update(),450);}
 start(){if(!this.enabled)return;try{if(!this.ctx){const c=this.ctx=new AudioContext();this.master=c.createGain();this.master.gain.value=.20;const limiter=c.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=8;limiter.attack.value=.025;limiter.release.value=.5;this.master.connect(limiter);limiter.connect(c.destination);this.layers=[];for(let i=0;i<3;i++){const gain=c.createGain();gain.gain.value=0;const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=[480,1500,2600][i];gain.connect(filter);filter.connect(this.master);const voices=[];for(let j=0;j<4;j++){const osc=c.createOscillator();osc.type=i===1?'triangle':'sine';osc.frequency.value=110*Math.pow(2,[0,7,12,15][j]/12);osc.detune.value=(j%2?1:-1)*(i+1)*3;osc.connect(gain);osc.start();voices.push(osc)}this.layers.push({gain,voices})}this.next=c.currentTime+.1;}this.ctx.resume();this.update(true)}catch{}}
 toggle(){this.enabled=!this.enabled;try{localStorage.setItem('gta-score-muted',this.enabled?'0':'1')}catch{}if(this.enabled)this.start();else if(this.ctx)this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.5);return this.enabled;}
 setRadioActive(on){this.radioActive=on;this.update(true)}
 update(force=false){
  ensurePauseControls();
  const loading=document.getElementById('loading'),L=window.CityWorld?.living;
  const next=loading?(loading.classList.contains('ready')?'ready':'loading'):L?.interiors?.active?'interior':window.game?.player?.flight?'flight':L?.state?.rain>.25?'rain':(L?.state?.solar?.altitude??20)<0?'night':'day';
  if(!this.ctx||this.ctx.state!=='running')return;const c=this.ctx,t=c.currentTime;
  if(next!==this.profile||force){this.profile=next;const gains={loading:[.045,.002,.001],ready:[.025,.021,.009],day:[.018,.009,.004],rain:[.032,.006,.002],night:[.028,.004,.006],interior:[.012,.011,.007],flight:[.021,.022,.01]}[next];this.layers.forEach((l,i)=>l.gain.gain.setTargetAtTime(gains[i],t,1.8));}
  this.master.gain.setTargetAtTime(this.enabled&&!this.radioActive&&!document.hidden ? .20 : 0,t,1);
  if(!this.enabled||this.radioActive||document.hidden)return;
  if(t>=this.next){const chords=[[0,7,12,15],[8,12,15,19],[3,7,12,19],[10,14,17,22]],chord=chords[Math.floor(this.bar/2)%4];for(let i=0;i<this.layers.length;i++)this.layers[i].voices.forEach((o,j)=>o.frequency.setTargetAtTime(110*Math.pow(2,(chord[j]+(i===2?12:0))/12),t,.9));
   if(next!=='loading'&&this.notes<6){const note=chord[[2,1,3,2][this.bar%4]]+12;this.bell(110*Math.pow(2,note/12),next==='ready'?.035:.017)}this.bar++;this.next=t+3.8;
  }
 }
 bell(hz,volume){const c=this.ctx,t=c.currentTime;this.notes++;const g=c.createGain(),o=c.createOscillator();o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.045);g.gain.exponentialRampToValueAtTime(.0001,t+3.3);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+3.4);o.onended=()=>{o.disconnect();g.disconnect();this.notes--};}
 diagnostics(){return {state:this.ctx?.state||'waiting-for-gesture',profile:this.profile,enabled:this.enabled,activeBellVoices:this.notes,padVoices:this.layers?12:0};}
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
