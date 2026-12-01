// Native buttons/dialogs keep mouse, keyboard and focus behaviour predictable.
export function titleMenu({study,quality,setQuality}){
 const loading=document.getElementById('loading'),actions=document.getElementById('edition-actions');
 const play=document.getElementById('edition-play');
 let saved=false;try{saved=!!localStorage.getItem('strand-progress-v1')}catch{}
 play.textContent=saved?'继续游戏 ↗':'进入伦敦 ↗';
 actions.insertAdjacentHTML('beforeend','<button id="edition-new">新游戏</button><button id="edition-explore">自由探索</button><button id="edition-settings">设置</button>');
 document.getElementById('edition-view').onclick=study;
 const modal=document.createElement('dialog');modal.className='edition-dialog';loading.append(modal);
 const show=(html)=>{modal.innerHTML=html;modal.showModal();modal.querySelector('button')?.focus()};
 document.getElementById('edition-new').onclick=()=>{
  show('<small>NEW JOURNEY</small><h2>开始新的伦敦旅程</h2><p>此操作会重置当前浏览器的故事进度、现金和收藏；画质与按键设置保留。</p><div><button data-cancel>返回</button><button data-reset>确认新游戏</button></div>');
  modal.querySelector('[data-cancel]').onclick=()=>modal.close();modal.querySelector('[data-reset]').onclick=()=>{localStorage.removeItem('strand-progress-v1');location.reload()};
 };
 document.getElementById('edition-settings').onclick=()=>{
  show('<small>DISPLAY</small><h2>选择你的伦敦</h2><p>只调整渲染开销；移动、导航、翼部结构和武器逻辑保持一致。</p><label>画质 <select aria-label="主菜单画质"><option value="low">流畅</option><option value="mid">均衡</option><option value="high">精细</option><option value="cinematic">电影</option></select></label><p>电影模式提高像素密度与阴影精度，适合摄影；均衡适合日常游玩。</p><button data-cancel>完成</button>');
  const select=modal.querySelector('select');select.value=quality();select.onchange=()=>{setQuality(select.value);try{localStorage.setItem('gta-london-quality',select.value)}catch{}};modal.querySelector('button').onclick=()=>modal.close();
 };
 const keys=e=>{if(modal.open||document.getElementById('arrival-study')||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return;const buttons=[...actions.querySelectorAll('button')];const index=buttons.indexOf(document.activeElement),direction=['ArrowUp','ArrowLeft'].includes(e.code)?-1:1;e.preventDefault();buttons[(index+direction+buttons.length)%buttons.length].focus()};
 loading.addEventListener('keydown',keys);
 return new Promise(resolve=>{
  const finish=mode=>{loading.removeEventListener('keydown',keys);modal.remove();resolve(mode)};
  play.onclick=()=>finish(saved?'continue':'story');document.getElementById('edition-explore').onclick=()=>finish('explore');play.focus({preventScroll:true});
 });
}
