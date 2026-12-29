import './police-radio.mjs';
import './i18n-dom.mjs?v=0959';
// Retry transient CDN errors for static assets only.
const baseFetch=globalThis.fetch.bind(globalThis);
globalThis.fetch=async function(input,options){let asset=false;try{const u=new URL(typeof input==='string'?input:input.url,location.href);asset=u.origin===location.origin&&u.pathname.includes('/assets/')&&(!options?.method||options.method==='GET')}catch{}if(!asset)return baseFetch(input,options);for(let attempt=0;;attempt++){try{const response=await baseFetch(input,options);if(attempt>=3||![429,502,503,504].includes(response.status))return response;response.body?.cancel().catch(()=>{});}catch(error){if(attempt>=3)throw error;}await new Promise(resolve=>setTimeout(resolve,500*2**attempt));}};
let language='zh';try{language=new URLSearchParams(location.search).get('lang')||localStorage.getItem('kclCityLang')||(/^zh/i.test(navigator.language||'')?'zh':'en')}catch{}language=language==='en'?'en':'zh';
if(matchMedia('(pointer: coarse)').matches){document.documentElement.classList.add('touch-surface');const fit=()=>{document.documentElement.style.setProperty('--touch-vw',(visualViewport?.width||document.documentElement.clientWidth)+'px');document.documentElement.style.setProperty('--touch-vh',(visualViewport?.height||innerHeight)+'px')};fit();visualViewport?.addEventListener('resize',fit);addEventListener('resize',fit);}
export const uiText=(zh,en)=>language==='en'?en:zh;
export function applyTranslations(root=document){for(const el of root.querySelectorAll('[data-ui-zh]')){const v=el.dataset[language==='en'?'uiEn':'uiZh']||el.dataset.uiZh;if(el.textContent!==v)el.textContent=v}}
export function setUiLanguage(next){language=next==='en'?'en':'zh';try{localStorage.setItem('kclCityLang',language)}catch{}document.documentElement.lang=language==='en'?'en':'zh-CN';applyTranslations();window.dispatchEvent(new CustomEvent('gta-ui-language',{detail:language}));window.dispatchEvent(new CustomEvent('gta-languagechange',{detail:language}));}

import {SacredScore} from './sacred-score.mjs?v=0959';
const music=new SacredScore({onUpdate:ensurePauseControls});
window.GtaPresentation={get language(){return language},setLanguage:setUiLanguage,music};
const controls=document.createElement('div');controls.className='presentation-controls';controls.innerHTML='<button id="edition-language" type="button" aria-label="Language" data-ui-zh="中文 / EN" data-ui-en="EN / ZH">EN / ZH</button><button id="edition-sound" type="button"></button>';
document.querySelector('#loading>header')?.append(controls);
const sound=controls.querySelector('#edition-sound');function soundLabel(){controls.querySelector('#edition-language').textContent=uiText('中文 / EN','EN / ZH');sound.textContent=music.enabled&&music.ctx?uiText('音乐 开','Music on'):uiText('启用音乐','Enable music');sound.setAttribute('aria-pressed',String(music.enabled&&!!music.ctx));sound.title=uiText('点击后启用原创环境配乐；场景变化时柔和过渡','Enable the original ambient score; it fades with each scene');const b=document.getElementById('score-toggle');if(b)b.textContent=music.enabled?uiText('环境配乐 · 开','Ambient score · On'):uiText('环境配乐 · 关','Ambient score · Off');}
function ensurePauseControls(){const menu=document.querySelector('#ex-menu .ex-menu-actions');if(!menu||document.getElementById('score-toggle'))return;const score=document.createElement('button');score.id='score-toggle';score.onclick=()=>{music.toggle();soundLabel()};const lang=document.createElement('button');lang.dataset.uiZh='语言 · 中文 / EN';lang.dataset.uiEn='Language · EN / ZH';lang.onclick=()=>setUiLanguage(language==='en'?'zh':'en');menu.append(score,lang);soundLabel();applyTranslations(menu);}
controls.querySelector('#edition-language').onclick=()=>setUiLanguage(language==='zh'?'en':'zh');sound.onclick=()=>{if(!music.ctx&&music.enabled)music.start();else music.toggle();soundLabel()};
const gesture=e=>{if(e.target?.closest?.('#edition-sound,#edition-language,.gta-lang-btn'))return;removeEventListener('pointerdown',gesture);removeEventListener('keydown',gesture);music.start();soundLabel()};addEventListener('pointerdown',gesture);addEventListener('keydown',gesture);
addEventListener('gta-ui-language',soundLabel);document.addEventListener('visibilitychange',()=>music.update(true));soundLabel();
// Only the visible main/menu controls are translated here; storyline content is separate.
addEventListener('gta-ui-language',()=>{const L=window.CityWorld?.living;if(!L)return;const pairs=[['map','地图','Map'],['guide','操作','Guide'],['photo','摄影','Photo'],['menu','菜单','Menu']];for(const [id,zh,en]of pairs){const b=document.querySelector('.ex-tools [data-action='+id+']');if(b){for(const n of b.childNodes)if(n.nodeType===3)n.textContent=uiText(zh,en)}}});
applyTranslations();
