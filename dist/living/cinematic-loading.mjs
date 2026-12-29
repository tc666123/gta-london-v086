import {uiText,applyTranslations} from './sacred-experience.mjs?v=0959';
// Concept art belongs to the title/loading screen, never to in-game screenshots.
const overlay=document.getElementById('loading');
if(overlay){
 const art=overlay.querySelector('.edition-art');
 const scenes=[
  ['arrival','翼临伦敦','The fallen concord','68% 48%'],
  ['somerset','日光下的萨默塞特','Somerset House','57% 55%'],
  ['rain','雨夜 · 威斯敏斯特','A city of light and shadow','48% 48%'],
  ['cafe','烛光与密约','Between the light and the silence','48% 50%'],
 ];
 const url=id=>new URL('../assets/title/'+id+'.webp?v=2',import.meta.url).href;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 overlay.classList.add('has-cinematic');
 art.replaceChildren();
 const images=[0,1].map(()=>{const img=new Image();img.className='cinematic-slide';img.decoding='async';img.alt='';art.append(img);return img});
 const caption=document.createElement('aside');caption.className='cinematic-caption';caption.innerHTML='<small>THE ARCHANGEL CHRONICLES</small><strong></strong><span></span><nav aria-label="加载背景画面"></nav><em>视觉概念参考</em>';
 overlay.append(caption);
 const nav=caption.querySelector('nav'),buttons=scenes.map((scene,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','切换背景：'+scene[1]);b.onclick=()=>show(i);nav.append(b);return b});
 caption.querySelector('em').dataset.uiZh='视觉概念参考';caption.querySelector('em').dataset.uiEn='Visual concept art';const pause=document.createElement('button');pause.type='button';pause.className='cinematic-pause';nav.append(pause);
 const dust=document.createElement('div');dust.className='cinematic-dust';dust.setAttribute('aria-hidden','true');for(let i=0;i<12;i++){const mote=document.createElement('i');mote.style.cssText=`--x:${(i*37+13)%100}%;--delay:${-i*1.3}s;--duration:${14+i%5*3}s`;dust.append(mote)}art.append(dust);
 const crest=document.createElement('div');crest.className='edition-crest';crest.setAttribute('aria-hidden','true');crest.innerHTML='<svg viewBox="0 0 180 70" fill="none"><path d="M87 51C62 10 31 45 5 13c8 23 25 24 42 27-17 0-27-2-35-9 10 18 29 17 45 18-10 3-20 3-28 0 13 11 31 5 44 10M93 51c25-41 56-6 82-38-8 23-25 24-42 27 17 0 27-2 35-9-10 18-29 17-45 18 10 3 20 3 28 0-13 11-31 5-44 10" stroke="currentColor" stroke-width="1.4"/><path d="m90 25 8 18-8 24-8-24 8-18Z" stroke="currentColor"/><ellipse cx="90" cy="15" rx="15" ry="4" stroke="currentColor"/></svg>';
 overlay.querySelector('main').prepend(crest);
 let index=0,front=0,sequence=0,paused=reduced;
 function pauseLabel(){nav.setAttribute('aria-label',uiText('加载背景画面','Loading artwork'));buttons.forEach((b,i)=>b.setAttribute('aria-label',uiText('切换背景：'+scenes[i][1],'Show artwork: '+scenes[i][2])));pause.textContent=paused?uiText('播放','Play'):uiText('暂停','Pause');pause.setAttribute('aria-label',paused?uiText('播放背景轮换','Play background sequence'):uiText('暂停背景轮换','Pause background sequence'));pause.setAttribute('aria-pressed',String(paused))}
 pause.onclick=()=>{paused=!paused;pauseLabel()};addEventListener("gta-ui-language",pauseLabel);pauseLabel();
 async function show(next){
  const request=++sequence,scene=scenes[next],slot=images[1-front];slot.src=url(scene[0]);slot.style.objectPosition=scene[3];
  try{await slot.decode()}catch{return}
  if(request!==sequence||!overlay.isConnected)return;
  images[front].classList.remove('is-current');slot.classList.remove('is-current');void slot.offsetWidth;slot.classList.add('is-current');front=1-front;index=next;
  caption.querySelector('strong').dataset.uiZh=scene[1];caption.querySelector('strong').dataset.uiEn=scene[2];caption.querySelector('span').dataset.uiZh=scene[2];caption.querySelector('span').dataset.uiEn='London · Archangel Edition';applyTranslations(caption);buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  // Warm only the next image; do not fetch all large original boards at startup.
  const preload=new Image();preload.src=url(scenes[(index+1)%scenes.length][0]);
 }
 nav.addEventListener('keydown',e=>{if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.stopPropagation();e.preventDefault();show((index+(e.code==='ArrowRight'?1:scenes.length-1))%scenes.length)}});
 show(0);
 const timer=setInterval(()=>{if(!paused&&!document.hidden&&!overlay.classList.contains('arrival-study'))show((index+1)%scenes.length)},8000);
 const cleanup=new MutationObserver(()=>{if(!overlay.isConnected){clearInterval(timer);cleanup.disconnect()}});cleanup.observe(document.body,{childList:true});
}
