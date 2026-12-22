import {uiText,applyTranslations} from './sacred-experience.mjs?v=089p4';
// Register before the game installs its window capture guard for loading.
// Only the focused title actions own the arrows. Native dialogs keep theirs.
function titleArrows(event){
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)||
    event.altKey||event.ctrlKey||event.metaKey||event.defaultPrevented)return;
 const actions=event.target?.closest?.('#loading.ready #edition-actions');
 if(!actions||actions.hidden||document.querySelector('#arrival-study,.edition-dialog[open]'))return;
 const buttons=[...actions.querySelectorAll('button:not([hidden]):not(:disabled)')]
   .filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility==='visible');
 const index=buttons.indexOf(document.activeElement);
 if(index<0)return;
 event.preventDefault();
 event.stopImmediatePropagation();
 const step=event.code==='ArrowUp'||event.code==='ArrowLeft'?-1:1;
 buttons[(index+step+buttons.length)%buttons.length].focus();
}
if(typeof window!=='undefined')window.addEventListener('keydown',titleArrows,true);
// Native buttons/dialogs keep mouse, keyboard and focus behaviour predictable.
export function titleMenu({study,quality,setQuality}){
 const loading=document.getElementById('loading'),actions=document.getElementById('edition-actions');
 const play=document.getElementById('edition-play');
 let saved=false,storySaved=false;try{const raw=localStorage.getItem('strand-progress-v1');saved=!!raw;storySaved=!!JSON.parse(raw||'{}').campaign?.phase&&JSON.parse(raw||'{}').campaign.phase!=='dormant';}catch{}
 play.dataset.uiZh=saved?'继续上次模式 ↗':'自由体验伦敦 ↗';play.dataset.uiEn=saved?'Continue last mode ↗':'Explore London ↗';
 actions.insertAdjacentHTML('beforeend','<button id="edition-campaign">剧情模式 · 河潮之誓</button><button id="edition-new">新游戏</button><button id="edition-explore">自由探索</button><button id="edition-settings">设置</button>');
 for(const [id,zh,en]of [['edition-campaign','剧情模式 · 河潮之誓','Story · The Thames Covenant'],['edition-view','角色图鉴','Character gallery'],['edition-new','重置游戏','Reset progress'],['edition-explore','自由探索 · 伦敦','Explore London'],['edition-settings','设置','Settings']]){const b=document.getElementById(id);b.dataset.uiZh=zh;b.dataset.uiEn=en;}
 // Put actual destinations first. A fresh profile used to show *two*
 // indistinguishable Explore buttons and a reset with nothing to reset.
 const explore=document.getElementById('edition-explore'),campaign=document.getElementById('edition-campaign');
 const reset=document.getElementById('edition-new');
 play.hidden=reset.hidden=!saved;
 actions.dataset.resume=String(saved);
 actions.append(play,explore,campaign,document.getElementById('edition-view'),document.getElementById('edition-settings'),reset);
 applyTranslations(actions);
 document.getElementById('edition-view').onclick=study;
 const modal=document.createElement('dialog');modal.className='edition-dialog';loading.append(modal);
 const show=(html)=>{modal.innerHTML=html;modal.showModal();modal.querySelector('button')?.focus()};
 document.getElementById('edition-new').onclick=()=>{
  show(uiText('<small>NEW JOURNEY</small><h2>开始新的伦敦旅程</h2><p>此操作会重置当前浏览器的故事进度、现金和收藏；画质与按键设置保留。</p><div><button data-cancel>返回</button><button data-reset>确认新游戏</button></div>','<small>NEW JOURNEY</small><h2>Begin a new journey</h2><p>This resets your story, cash and collections in this browser. Display and control settings are retained.</p><div><button data-cancel>Back</button><button data-reset>Start new game</button></div>'));
  modal.querySelector('[data-cancel]').onclick=()=>modal.close();modal.querySelector('[data-reset]').onclick=()=>{localStorage.removeItem('strand-progress-v1');location.reload()};
 };
 document.getElementById('edition-settings').onclick=()=>{
  show(uiText('<small>DISPLAY</small><h2>选择你的伦敦</h2><p>为这段旅程选择合适的画质。</p><label>画质 <select aria-label="主菜单画质"><option value="low">流畅</option><option value="mid">均衡</option><option value="high">精细</option><option value="cinematic">电影</option></select></label><p>电影模式适合摄影；均衡适合日常游玩。</p><button data-cancel>完成</button>','<small>DISPLAY</small><h2>Your London</h2><p>Choose the detail level for your journey.</p><label>Quality <select aria-label="Display quality"><option value="low">Low</option><option value="mid">Balanced</option><option value="high">High</option><option value="cinematic">Cinematic</option></select></label><p>Cinematic suits photography; Balanced suits everyday play.</p><button data-cancel>Done</button>'));
  const select=modal.querySelector('select');select.value=quality();select.onchange=()=>{setQuality(select.value);try{localStorage.setItem('gta-london-quality',select.value)}catch{}};modal.querySelector('button').onclick=()=>modal.close();
 };
 return new Promise(resolve=>{
  const finish=mode=>{window.removeEventListener('keydown',titleArrows,true);modal.remove();resolve(mode)};
  play.onclick=()=>finish(saved?'continue':'explore');document.getElementById('edition-campaign').onclick=()=>{if(!storySaved){finish('campaign');return;}show(uiText('<small>THE THAMES COVENANT</small><h2>选择剧情旅程</h2><p>可以继续原进度，也可以从序章重新体验。重新体验只替换剧情与证据进度，保留现金、收藏和自由体验位置；章节报酬不重复发放。</p><div><button data-story-continue>继续剧情</button><button data-story-new>从序章重新体验</button><button data-cancel>返回</button></div>','<small>THE THAMES COVENANT</small><h2>Your story journey</h2><p>Continue your story or restart at the prologue. Restart replaces story and evidence progress, retaining cash, collections and your Explore position. Chapter rewards cannot be claimed twice.</p><div><button data-story-continue>Continue story</button><button data-story-new>Restart at prologue</button><button data-cancel>Back</button></div>'));modal.querySelector('[data-story-continue]').onclick=()=>finish('campaign');modal.querySelector('[data-story-new]').onclick=()=>finish('campaign-new');modal.querySelector('[data-cancel]').onclick=()=>modal.close();};document.getElementById('edition-explore').onclick=()=>finish('explore');(saved?play:explore).focus({preventScroll:true});
 });
}
