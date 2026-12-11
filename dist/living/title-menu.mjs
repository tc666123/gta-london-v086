import {uiText,applyTranslations} from './sacred-experience.mjs?v=089p4';
// Native buttons/dialogs keep mouse, keyboard and focus behaviour predictable.
export function titleMenu({study,quality,setQuality}){
 const loading=document.getElementById('loading'),actions=document.getElementById('edition-actions');
 const play=document.getElementById('edition-play');
 let saved=false;try{saved=!!localStorage.getItem('strand-progress-v1')}catch{}
 play.dataset.uiZh=saved?'继续游戏 ↗':'进入伦敦 ↗';play.dataset.uiEn=saved?'Continue ↗':'Enter London ↗';
 actions.insertAdjacentHTML('beforeend','<button id="edition-campaign">河潮之誓 · 剧情</button><button id="edition-new">新游戏</button><button id="edition-explore">自由探索</button><button id="edition-settings">设置</button>');
 for(const [id,zh,en]of [['edition-campaign','河潮之誓 · 剧情','The Thames Covenant'],['edition-view','角色图鉴','Character gallery'],['edition-new','新游戏','New journey'],['edition-explore','自由探索','Free roam'],['edition-settings','设置','Settings']]){const b=document.getElementById(id);b.dataset.uiZh=zh;b.dataset.uiEn=en;}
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
 const keys=e=>{if(modal.open||document.getElementById('arrival-study')||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return;const buttons=[...actions.querySelectorAll('button')];const index=buttons.indexOf(document.activeElement),direction=['ArrowUp','ArrowLeft'].includes(e.code)?-1:1;e.preventDefault();buttons[(index+direction+buttons.length)%buttons.length].focus()};
 loading.addEventListener('keydown',keys);
 return new Promise(resolve=>{
  const finish=mode=>{loading.removeEventListener('keydown',keys);modal.remove();resolve(mode)};
  play.onclick=()=>finish(saved?'continue':'story');document.getElementById('edition-campaign').onclick=()=>finish('campaign');document.getElementById('edition-explore').onclick=()=>finish('explore');play.focus({preventScroll:true});
 });
}
