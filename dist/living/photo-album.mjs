import {createCanvasRecorder} from './canvas-recorder.mjs?v=0900';
import {Store,AlbumBudgetError,DEFAULT_BUDGET} from './album-store.mjs?v=0900';
import {installAlbumManagement} from './album-management.mjs?v=0900';
import {installPhotoActor} from './photo-actor.mjs?v=0900';
// Photo mode 2.0: camera HUD, colour-graded stills, short clips, and collectible "GTA LONDON" cards kept in an album.
// Everything is stored on the player's device (IndexedDB); nothing is uploaded.
import {PhotoCamera} from './photo-camera.mjs?v=0930';
const L10=s=>window.GtaI18n?.lang==='en'?window.GtaI18n.translate(String(s)):s;
const CSS=new URL('./photo-album.css?v=0892',import.meta.url).href;
const WEATHER={cloudy:'多云',lightRain:'小雨',clearing:'雨后放晴',clear:'晴天',overcast:'阴天',drizzle:'毛毛雨',rain:'降雨',storm:'暴雨',fog:'大雾'};
const RARITY=[{id:'common',zh:'普通',en:'COMMON',stars:1},{id:'rare',zh:'稀有',en:'RARE',stars:2},{id:'epic',zh:'史诗',en:'EPIC',stars:3},{id:'legendary',zh:'传说',en:'LEGENDARY',stars:5}];
// Per-pixel grades (so the saved file matches the live preview on every browser). [saturation, contrast, brightness, sepia, tint rgb]
const FILTERS={
 natural:{zh:'自然',css:'none',g:[1,1,1,0,[1,1,1]]},
 royal:{zh:'皇家金',css:'sepia(.28) saturate(1.25) contrast(1.08) brightness(1.02)',g:[1.25,1.08,1.02,.28,[1.04,1,.9]]},
 noir:{zh:'黑白',css:'grayscale(1) contrast(1.22) brightness(.96)',g:[0,1.22,.96,0,[1,1,1]]},
 film:{zh:'胶片',css:'sepia(.42) contrast(1.1) saturate(.9) brightness(1.03)',g:[.9,1.1,1.03,.42,[1.02,1,.94]]},
 cold:{zh:'冷雨',css:'saturate(.85) contrast(1.1) hue-rotate(-12deg) brightness(.98)',g:[.85,1.1,.98,0,[.93,1,1.1]]},
 neon:{zh:'霓虹',css:'saturate(1.7) contrast(1.18) brightness(1.04)',g:[1.7,1.18,1.04,0,[1,.98,1.06]]}
};
const $=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!==undefined)e.innerHTML=h;return e};
const pad=(n,l=4)=>String(n).padStart(l,'0');

// ---------- storage ----------


export class PhotoAlbum{
 constructor(W){
  this.W=W;this.store=new Store();try{const m=+localStorage.getItem('gta-album-budget-mb');if([64,128,256,512,1024].includes(m))this.store.budget=m*1048576;}catch{}this.items=[];this.filter='natural';this.recording=null;this.grid=false;this.on=false;
  if(!document.getElementById('pm-css')){const l=$('link');l.id='pm-css';l.rel='stylesheet';l.href=CSS;document.head.append(l)}
  setInterval(()=>{const t=document.querySelector('.location-banner-title')?.textContent.trim();if(t)this.lastPlace=t},1000);this.buildUi();this.store.ready.then(()=>this.reload());
  window.addEventListener('gta-photo',e=>this.setPhoto(!!e.detail?.on));
  addEventListener('keydown',e=>{if(e.repeat||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName))return;
   if(e.code==='F9'){e.preventDefault();this.recording?this.stopClip():this.startClip()}
   else if(e.code==='F10'){e.preventDefault();this.shoot()}
   else if(e.code==='Escape'&&!this.album.hidden){e.preventDefault();e.stopImmediatePropagation();this.closeAlbum()}
   else if(e.code==='Escape'&&!this.stage.hidden){e.preventDefault();e.stopImmediatePropagation();this.stage.click()}},true);
  this.injectNav();
 }
 async reload(){this.items=(await this.store.all()).sort((a,b)=>b.ts-a.ts);this.refreshBadge()}
 // ---------- UI ----------
 buildUi(){
  const ui=this.ui=$('div','pm-ui','');ui.hidden=true;ui.innerHTML=`
   <div class="pm-grid" aria-hidden="true"></div><div class="pm-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
   <div class="pm-top"><span class="pm-tag">摄影模式<small>PHOTO MODE</small></span><span class="pm-rec" hidden><b></b><output>00:00</output></span><button class="pm-exit" type="button">退出 <small>F8</small></button></div>
   <div class="pm-bar">
    <button class="pm-side pm-filter" type="button" aria-label="切换滤镜"><span class="pm-ico">◐</span><b>自然</b><small>滤镜</small></button>
    <button class="pm-side pm-gridbtn" type="button" aria-label="构图线"><span class="pm-ico">▦</span><b>构图线</b><small>关</small></button>
    <button class="pm-shutter" type="button" aria-label="拍照"><i></i></button>
    <button class="pm-side pm-clip" type="button" aria-label="录制短片"><span class="pm-ico"><u></u></span><b>录像</b><small>15 秒</small></button>
    <button class="pm-side pm-albumbtn" type="button" aria-label="打开相册"><span class="pm-ico">▤</span><b>相册</b><small class="pm-count">0</small></button>
   </div>
   <p class="pm-hint">左键环绕 · 右键平移 · 滚轮推拉 · 右上角可调镜头 &nbsp;|&nbsp; 游戏中 F10 快拍 · F9 录像</p>`;
  document.body.append(ui);
  const q=s=>ui.querySelector(s);this.q=q;this.camera=this.W.living.photoCamera=new PhotoCamera(this.W,ui);installPhotoActor(this.W.living,ui);
  q('.pm-exit').onclick=()=>this.W.living?.togglePhoto();
  q('.pm-shutter').onclick=()=>this.shoot();
  q('.pm-filter').onclick=()=>this.cycleFilter();
  q('.pm-gridbtn').onclick=()=>{this.grid=!this.grid;ui.classList.toggle('grid',this.grid);q('.pm-gridbtn small').textContent=this.grid?'开':'关'};
  q('.pm-clip').onclick=()=>this.recording?this.stopClip():this.startClip();
  q('.pm-albumbtn').onclick=()=>this.openAlbum();
  // in-game recording indicator
  const live=this.live=$('div','pm-live','<b></b><span>REC</span><output>00:00</output><button type="button">停止</button>');live.hidden=true;live.querySelector('button').onclick=()=>this.stopClip();document.body.append(live);
  this.flashEl=$('div','pm-flash');this.flashEl.setAttribute('aria-hidden','true');document.body.append(this.flashEl);
  const stage=this.stage=$('div','pm-stage');stage.hidden=true;document.body.append(stage);
  const album=this.album=$('div','pm-album');album.hidden=true;album.setAttribute('role','dialog');album.setAttribute('aria-label','相册');document.body.append(album);
 }
 get open(){return !this.album.hidden}
 injectNav(){const add=()=>{const nav=document.querySelector('.ex-tools');if(!nav||nav.querySelector('.ex-album'))return !!nav;const b=$('button','ex-album','<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="5" width="14" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="10" cy="10.5" r="2.7" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M7.5 5 8.6 3h2.8l1.1 2" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><span>相册</span><kbd>F10</kbd>');b.type='button';b.setAttribute('aria-label','相册与快拍');b.onclick=e=>{e.stopPropagation();this.openAlbum()};nav.append(b);return true};if(!add()){let n=0;const iv=setInterval(()=>{if(add()||++n>40)clearInterval(iv)},500)}}
 setPhoto(on){this.on=on;this.ui.hidden=!on;document.body.classList.toggle('pm-on',on);if(!on&&this.recording)this.stopClip();this.applyFilter()}
 applyFilter(){const c=this.W.renderer.domElement,f=this.on?FILTERS[this.filter].css:'none';c.style.filter=f==='none'?'':f}
 cycleFilter(){const keys=Object.keys(FILTERS);this.filter=keys[(keys.indexOf(this.filter)+1)%keys.length];this.q('.pm-filter b').textContent=FILTERS[this.filter].zh;this.applyFilter()}
 refreshBadge(){const n=this.items.length;this.ui.querySelector('.pm-count').textContent=String(n);document.querySelectorAll('.ex-album').forEach(b=>b.dataset.count=n||'')}
 // ---------- context for card ----------
 context(){
  const L=this.W.living,st=L?.state,h=st?((st.hours%24)+24)%24:12,heat=L?.heat,cam=this.W.camera,tags=[];let score=0;
  const title=(document.querySelector('.location-banner-title')?.textContent||'').trim()||this.lastPlace||'伦敦 · London',sub=(document.querySelector('#street')?.firstChild?.textContent||'').trim()||(document.querySelector('.location-banner-description')?.textContent||'').trim();
  const night=h<5.5||h>=20.5,golden=(h>=5.5&&h<8)||(h>=17&&h<20.5);if(night){tags.push('夜景');score+=1}else if(golden){tags.push('黄金时刻');score+=1}
  const wx=st?.weather||'clear';if(['rain','storm','lightRain','drizzle','fog'].includes(wx)){tags.push(WEATHER[wx]||'雨天');score+=1}if(wx==='storm'){score+=1}
  const inView=p=>{const v=p.clone().project(cam);return v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1};
  const hs=heat?.heliState?.();if(hs?.on&&inView(hs.pos)){tags.push('空中支援入镜');score+=2}
  if(L?.pursuit?.level>0){tags.push('通缉 '+L.pursuit.level+'★');score+=1}
  const fx=L&&this.W.effects;if(fx?.fx?.slots?.some(s=>s.active&&s.t<3.5)){tags.push('爆炸瞬间');score+=2}
  if(heat?.wrecks?.some(w=>w.fire<w.life*.5&&inView(w.g.position))){tags.push('燃烧残骸');score+=1}
  if(cam.position.y>45){tags.push('高空视角');score+=1}
  if(title&&title!=='伦敦 · London'){tags.push('地标');score+=1}
  if(!tags.length)tags.push(night?'夜晚':'白天','街拍');else if(tags.length<2)tags.push('街拍');
  const rarity=score>=5?3:score>=3?2:score>=2?1:0;
  const hh=Math.floor(h),mm=Math.floor((h-hh)*60);
  return {title,sub,time:`${pad(hh,2)}:${pad(mm,2)}`,date:st?.date||new Date().toISOString().slice(0,10),weather:WEATHER[wx]||wx,tags:tags.slice(0,4),rarity,score};
 }
 // ---------- stills ----------
 grade(ctx,w,h,fKey){
  const f=FILTERS[fKey];if(!f||fKey==='natural')return;const [sat,con,bri,sep,tint]=f.g,d=ctx.getImageData(0,0,w,h),p=d.data;
  for(let i=0;i<p.length;i+=4){let r=p[i]/255,g=p[i+1]/255,b=p[i+2]/255;const l=.2126*r+.7152*g+.0722*b;
   r=l+(r-l)*sat;g=l+(g-l)*sat;b=l+(b-l)*sat;
   if(sep){const sr=l*1.07+.04,sg=l*.9+.02,sb=l*.68;r+=(sr-r)*sep;g+=(sg-g)*sep;b+=(sb-b)*sep}
   r=((r-.5)*con+.5)*bri*tint[0];g=((g-.5)*con+.5)*bri*tint[1];b=((b-.5)*con+.5)*bri*tint[2];
   p[i]=Math.max(0,Math.min(255,r*255));p[i+1]=Math.max(0,Math.min(255,g*255));p[i+2]=Math.max(0,Math.min(255,b*255))}
  ctx.putImageData(d,0,0);
 }
 snapshotCanvas(maxW=1600){
  const src=this.W.renderer.domElement,s=Math.min(1,maxW/src.width),w=Math.round(src.width*s),h=Math.round(src.height*s),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(src,0,0,w,h);this.grade(x,w,h,this.on?this.filter:'natural');return c;
 }
 async shoot(){
  if(this.busy||!this.W.renderer)return;this.busy=true;
  try{
   this.shutterSound();this.flash();
   let capturePose;const ctxInfo=this.context(),canvas=await this.W.captureFrame(()=>{capturePose={camera:this.W.camera.position.toArray(),direction:this.W.camera.getWorldDirection(new this.W.THREE.Vector3()).toArray(),view:this.W.camera.matrixWorldInverse.toArray(),projection:this.W.camera.projectionMatrix.toArray()};return this.snapshotCanvas();}),blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.9)),th=document.createElement('canvas'),ts=Math.min(1,520/canvas.width);th.width=Math.round(canvas.width*ts);th.height=Math.round(canvas.height*ts);th.getContext('2d').drawImage(canvas,0,0,th.width,th.height);
   const item=await this.save({type:'photo',capturePose,blob,thumb:th.toDataURL('image/jpeg',.82),filter:this.on?this.filter:'natural',...ctxInfo});
   if(item?.saved!==false)this.reveal(item);
  }catch(e){console.warn('photo failed',e)}finally{setTimeout(()=>this.busy=false,450)}
 }
 async save(item){
  const serial=(this.items.reduce((m,i)=>Math.max(m,i.serial||0),0))+1;item={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),ts:Date.now(),serial,fav:false,...item};
  window.dispatchEvent(new CustomEvent('gta-photo-captured',{detail:{...item.capturePose,id:item.id,type:item.type,camera:item.capturePose?.camera||this.W.camera.position.toArray(),direction:item.capturePose?.direction||this.W.camera.getWorldDirection(new this.W.THREE.Vector3()).toArray()}}));
  const captureId=item.id;try{const result=await this.store.put(item);item=result.item;if(!result.duplicate)this.items.unshift(item);this.refreshBadge();if(!result.persistent)this.toast('当前相册仅保存在内存，请及时导出原件。');window.dispatchEvent(new CustomEvent('gta-photo-saved',{detail:{item,captureId,position:globalThis.game?.player?.pos?.toArray(),camera:this.W.camera.position.toArray(),target:this.W.living.bridge.controls.target.toArray()}}));return item;}
  catch(error){this.lastSaveError=error.message;this.toast(error instanceof AlbumBudgetError?'相册预算已满，本次原件将下载；请在相册导出/清理或调整预算。':'相册保存失败，本次原件将下载，请检查存储空间。');this.download(item.blob,'gta-london-unsaved-'+item.id+(item.type==='clip'?(item.blob.type.includes('mp4')?'.mp4':'.webm'):'.jpg'));return {...item,saved:false};}
 }
 // ---------- clips ----------
 async startClip(){
  if(this.recording||this.clipStarting)return;
  if(this.on&&!this.W.living.interiors?.active)this.W.living.setPhotoActor?.(true);
  this.clipStarting=true;const src=this.W.renderer.domElement,video=document.createElement('canvas');video.width=src.width;video.height=src.height;
  const ctx=video.getContext('2d',{alpha:false}),info=this.context(),diagnostics=this.lastRecording={frames:0,chunks:0,bytes:0,width:video.width,height:video.height};
  let rec,thumb,start=0,lastFrame=-Infinity,finished=false;
  const cleanup=()=>{clearInterval(this.recTimer);this.recording=null;this.setRecUi(false);const ctrl=this.W.living?.bridge?.controls;if(ctrl&&this._autoRot!==undefined){ctrl.autoRotate=this._autoRot;ctrl.autoRotateSpeed=this._autoSpeed;this._autoRot=undefined;}};
  const fail=error=>{if(finished)return;finished=true;diagnostics.error=error?.message||String(error);try{rec?.stop();}catch{}cleanup();this.toast('录像失败：'+diagnostics.error);};
  try{
   thumb=await this.W.captureFrame(canvas=>{ctx.drawImage(canvas,0,0);return this.snapshotCanvas(520).toDataURL('image/jpeg',.82);});
   rec=await createCanvasRecorder(video,diagnostics,async blob=>{if(finished)return;finished=true;diagnostics.finalBytes=blob.size;cleanup();if(blob.size<2000){diagnostics.error='empty-video';this.toast('未捕获到视频画面，请重试');return;}const item=await this.save({type:'clip',blob,thumb,filter:'natural',duration:Math.round((performance.now()-start)/1000),...info,tags:['短片',...info.tags].slice(0,4)});if(item.saved!==false)this.reveal(item);},fail);
   this.recording=rec;start=performance.now();this.setRecUi(true);
   const copy=()=>{if(this.recording!==rec||rec.state!=='recording')return;this.W.captureFrame(canvas=>{if(this.recording!==rec||rec.state!=='recording')return;const now=performance.now();if(now-lastFrame<1000/30)return;lastFrame=now;ctx.drawImage(canvas,0,0,video.width,video.height);rec.frame(now-start);diagnostics.frames++;}).then(copy,fail);};copy();
   const ctrl=this.W.living?.bridge?.controls;if(ctrl&&this.on&&!this.W.living.photoActor&&this.camera.settings.recordOrbit){this._autoRot=ctrl.autoRotate;this._autoSpeed=ctrl.autoRotateSpeed;ctrl.autoRotate=true;ctrl.autoRotateSpeed=.65;}
   this.recTimer=setInterval(()=>{const seconds=(performance.now()-start)/1000,t=`${pad(Math.floor(seconds/60),2)}:${pad(Math.floor(seconds%60),2)}`;this.q('.pm-rec output').textContent=t;this.live.querySelector('output').textContent=t;this.q('.pm-clip').style.setProperty('--prog',Math.min(100,seconds/15*100).toFixed(1)+'%');if(seconds>=15)this.stopClip();},200);
  }catch(error){fail(error);}finally{this.clipStarting=false;}
 }
 stopClip(){try{this.recording?.state!=='inactive'&&this.recording?.stop()}catch{}}
 setRecUi(on){this.q('.pm-rec').hidden=!on;this.ui.classList.toggle('recording',on);this.live.hidden=!on||this.on;this.q('.pm-clip b').textContent=on?'停止':'录像';if(!on)this.q('.pm-clip').style.setProperty('--prog','0%')}
 // ---------- feedback ----------
 flash(){this.flashEl.classList.remove('go');void this.flashEl.offsetWidth;this.flashEl.classList.add('go')}
 audioCtx(){try{return this.ac??=new (window.AudioContext||window.webkitAudioContext)()}catch{return null}}
 shutterSound(rare=0){const c=this.audioCtx();if(!c)return;c.resume?.();const t=c.currentTime,n=c.createBufferSource(),b=c.createBuffer(1,c.sampleRate*.12,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);n.buffer=b;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=3200;f.Q.value=.7;const g=c.createGain();g.gain.value=.35;n.connect(f).connect(g).connect(c.destination);n.start(t);
  const o=c.createOscillator(),og=c.createGain();o.type='triangle';o.frequency.setValueAtTime(180,t+.05);o.frequency.exponentialRampToValueAtTime(70,t+.14);og.gain.setValueAtTime(.0001,t+.05);og.gain.exponentialRampToValueAtTime(.22,t+.06);og.gain.exponentialRampToValueAtTime(.0001,t+.18);o.connect(og).connect(c.destination);o.start(t+.05);o.stop(t+.2)}
 chime(level){const c=this.audioCtx();if(!c||level<1)return;const t=c.currentTime+.25,notes=[[659,784,988],[587,784,988,1175],[523,659,784,1047,1319]][Math.min(2,level-1)];notes.forEach((fr,i)=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=fr;const s=t+i*.09;g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.09,s+.02);g.gain.exponentialRampToValueAtTime(.0001,s+1.4);o.connect(g).connect(c.destination);o.start(s);o.stop(s+1.5)})}
 toast(msg){const t=$('div','pm-toast',msg);document.body.append(t);setTimeout(()=>t.classList.add('out'),1800);setTimeout(()=>t.remove(),2400)}
 // ---------- card ----------
 cardEl(item,{big=false}={}){
  const r=RARITY[item.rarity||0],a=$('article',`pm-card r-${r.id}${big?' big':''}`);a.tabIndex=0;
  a.innerHTML=`<div class="pm-card-in"><header><span>GTA LONDON</span><span>No.${pad(item.serial||0)}</span></header>
   <figure><img alt="${(item.title||'').replace(/"/g,'')}" src="${item.thumb}">${item.type==='clip'?`<span class="pm-play">▶ ${item.duration||0}s</span>`:''}<i class="pm-filt">${FILTERS[item.filter||'natural']?.zh||''}</i></figure>
   <h3>${item.title||'伦敦'}</h3><p class="sub">${item.sub||''}</p>
   <ul class="tags">${(item.tags||[]).map(t=>`<li>${t}</li>`).join('')}</ul>
   <footer><span class="rar">${'★'.repeat(r.stars)} ${r.zh} · ${r.en}</span><time>${(item.date||'').slice(5)} ${item.time||''} · ${item.weather||''}</time></footer></div><i class="pm-foil"></i><i class="pm-sheen"></i>`;
  if(item.fav)a.classList.add('fav');
  const tilt=e=>{const b=a.getBoundingClientRect(),x=((e.clientX-b.left)/b.width)||0,y=((e.clientY-b.top)/b.height)||0;a.style.setProperty('--mx',(x*100).toFixed(1)+'%');a.style.setProperty('--my',(y*100).toFixed(1)+'%');a.style.setProperty('--rx',((.5-y)*14).toFixed(2)+'deg');a.style.setProperty('--ry',((x-.5)*18).toFixed(2)+'deg')};
  a.addEventListener('pointermove',tilt);a.addEventListener('pointerleave',()=>{a.style.setProperty('--rx','0deg');a.style.setProperty('--ry','0deg')});
  return a;
 }
 reveal(item){
  const st=this.stage;st.hidden=false;st.innerHTML='';const r=RARITY[item.rarity||0],card=this.cardEl(item,{big:true});
  const label=$('div','pm-saved',`<b>已收藏 · SAVED</b><span>${'★'.repeat(r.stars)} ${r.zh}</span>`);st.className=`pm-stage r-${r.id}`;st.append(card,label);
  requestAnimationFrame(()=>st.classList.add('in'));this.chime(item.rarity+1);
  const close=()=>{if(st.hidden)return;st.classList.add('out');const b=(this.on?this.q('.pm-albumbtn'):document.querySelector('.ex-album'))?.getBoundingClientRect();if(b){const cb=card.getBoundingClientRect();card.style.transition='transform .6s cubic-bezier(.5,0,.2,1),opacity .6s';card.style.transform=`translate(${b.left+b.width/2-(cb.left+cb.width/2)}px,${b.top+b.height/2-(cb.top+cb.height/2)}px) scale(.08)`;card.style.opacity='0'}setTimeout(()=>{st.hidden=true;st.innerHTML='';st.classList.remove('in','out')},650)};
  st.onclick=close;clearTimeout(this._rt);this._rt=setTimeout(close,3400+item.rarity*600);
 }
 // ---------- album ----------
 openAlbum(){
  if(this.recording)return;this.album.hidden=false;document.body.classList.add('pm-album-open');document.exitPointerLock?.();this.tab=this.tab||'all';this.renderAlbum();this.album.querySelector('.pm-close')?.focus();
 }
 closeAlbum(){for(const v of this.album.querySelectorAll('video')){v.pause();if(v.src.startsWith('blob:'))URL.revokeObjectURL(v.src);}this.album.hidden=true;document.body.classList.remove('pm-album-open')}
 renderAlbum(){
  const a=this.album,items=this.items,counts=RARITY.map((r,i)=>items.filter(x=>(x.rarity||0)===i).length),tab=this.tab;
  const list=items.filter(i=>tab==='all'||(tab==='photo'&&i.type==='photo')||(tab==='clip'&&i.type==='clip')||(tab==='fav'&&i.fav));
  a.innerHTML=`<div class="pm-album-in"><header><div><h2>相册 <small>COLLECTION</small></h2><p>${items.length} 张 · ${counts[3]} 传说 · ${counts[2]} 史诗 · ${counts[1]} 稀有</p></div>
   <nav class="pm-tabs" role="tablist">${[['all','全部'],['photo','照片'],['clip','短片'],['fav','收藏']].map(([k,t])=>`<button role="tab" aria-selected="${k===tab}" data-tab="${k}">${t}</button>`).join('')}</nav><button class="pm-close" type="button" aria-label="关闭">×</button></header>
   <div class="pm-cards">${list.length?'':`<div class="pm-empty"><b>还没有作品</b><span>进入摄影模式（F8）拍照 / 录像，或游戏中按 F10 快拍、F9 录像。<br>夜景、雨天、爆炸、直升机入镜都能提升卡片稀有度。</span></div>`}</div></div>`;
  const wrap=a.querySelector('.pm-cards');list.forEach((it,i)=>{const c=this.cardEl(it);c.style.setProperty('--i',i);c.onclick=()=>this.view(it);c.onkeydown=e=>{if(e.key==='Enter')this.view(it)};wrap.append(c)});
  installAlbumManagement(this,list);
  a.querySelectorAll('.pm-tabs button').forEach(b=>b.onclick=()=>{this.tab=b.dataset.tab;this.renderAlbum()});a.querySelector('.pm-close').onclick=()=>this.closeAlbum();
 }
 view(item){
  const a=this.album,list=this.items.filter(i=>this.tab==='all'||(this.tab==='photo'&&i.type==='photo')||(this.tab==='clip'&&i.type==='clip')||(this.tab==='fav'&&i.fav));let idx=Math.max(0,list.findIndex(i=>i.id===item.id));
  const v=$('div','pm-view');a.append(v);
  const cleanupVideo=()=>{for(const video of v.querySelectorAll('video')){video.pause();if(video.src.startsWith('blob:'))URL.revokeObjectURL(video.src);}};const draw=()=>{cleanupVideo();const it=list[idx];if(!it){v.remove();this.renderAlbum();return}v.innerHTML='';
   const card=this.cardEl(it,{big:true});card.classList.add('pm-hero');
   const bar=$('div','pm-actions',`<button data-a="prev" aria-label="上一张">‹</button><button data-a="fav">${it.fav?'♥ 已收藏':'♡ 收藏'}</button><button data-a="card">保存卡片</button><button data-a="orig">${it.type==='clip'?'保存视频':'保存原图'}</button>${it.type==='clip'?'<button data-a="play">▶ 播放</button>':''}<button data-a="del" class="danger">删除</button><button data-a="next" aria-label="下一张">›</button><button data-a="back">返回</button>`);
   v.append(card,bar);
   bar.onclick=async e=>{const k=e.target.closest('button')?.dataset.a;if(!k)return;
    if(k==='prev'){idx=(idx-1+list.length)%list.length;draw()}else if(k==='next'){idx=(idx+1)%list.length;draw()}else if(k==='back'){cleanupVideo();v.remove();this.renderAlbum()}
    else if(k==='fav'){it.fav=!it.fav;await this.store.put(it);draw()}
    else if(k==='del'){if(!confirm('删除这张作品？'))return;await this.store.del(it.id);this.items=this.items.filter(x=>x.id!==it.id);list.splice(idx,1);idx=Math.min(idx,list.length-1);this.refreshBadge();draw()}
    else if(k==='orig'){this.download(it.blob,`gta-london-${pad(it.serial)}.${it.type==='clip'?(String(it.blob.type).includes('mp4')?'mp4':'webm'):'jpg'}`)}
    else if(k==='card'){this.download(await this.renderCard(it),`gta-london-card-${pad(it.serial)}.png`)}
    else if(k==='play'){const url=URL.createObjectURL(it.blob),vid=$('video','pm-video');vid.src=url;vid.controls=true;vid.autoplay=true;vid.playsInline=true;const w=$('div','pm-player');const x=$('button','pm-pclose','×');x.onclick=()=>{vid.pause();URL.revokeObjectURL(url);w.remove()};w.append(vid,x);v.append(w)}};
   let sx=0;v.ontouchstart=e=>sx=e.touches[0].clientX;v.ontouchend=e=>{const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>70){idx=(idx+(dx<0?1:-1)+list.length)%list.length;draw()}};
  };draw();
 }
 download(blob,name){const u=URL.createObjectURL(blob),a=$('a','pm-download');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),8000)}
 async renderCard(item){
  const W=840,H=1180,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),r=RARITY[item.rarity||0],col={common:'#c4ccd8',rare:'#6db3ff',epic:'#c283ff',legendary:'#ffd36b'}[r.id];
  const bg=x.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#0b1422');bg.addColorStop(.55,'#101c30');bg.addColorStop(1,'#070b13');x.fillStyle=bg;x.fillRect(0,0,W,H);
  x.strokeStyle=col;x.lineWidth=6;x.strokeRect(18,18,W-36,H-36);x.lineWidth=1.5;x.strokeRect(34,34,W-68,H-68);
  x.fillStyle=col;x.font='600 26px "Cinzel","Times New Roman",serif';x.textBaseline='alphabetic';x.fillText('GTA LONDON',64,86);x.textAlign='right';x.fillText('No.'+pad(item.serial||0),W-64,86);x.textAlign='left';
  const imageUrl=item.type==='clip'?item.thumb:URL.createObjectURL(item.blob);const img=await new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=imageUrl});if(item.type!=='clip')URL.revokeObjectURL(imageUrl);
  const px=64,py=112,pw=W-128,ph=700;x.save();x.beginPath();x.rect(px,py,pw,ph);x.clip();if(img){const s=Math.max(pw/img.width,ph/img.height),w=img.width*s,h=img.height*s;x.drawImage(img,px+(pw-w)/2,py+(ph-h)/2,w,h)}x.restore();x.strokeStyle=col+'aa';x.lineWidth=2;x.strokeRect(px,py,pw,ph);
  const g=x.createLinearGradient(0,py+ph-220,0,py+ph);g.addColorStop(0,'rgba(7,11,19,0)');g.addColorStop(1,'rgba(7,11,19,.85)');x.fillStyle=g;x.fillRect(px,py+ph-220,pw,220);
  x.fillStyle='#f4e7c2';x.font='700 52px "Cinzel","Noto Serif SC","Songti SC",serif';x.fillText(L10(item.title||'London'),64,py+ph+82);
  x.fillStyle='#aab4c4';x.font='400 28px "Noto Sans SC",system-ui,sans-serif';x.fillText(L10(item.sub||''),64,py+ph+126);
  let tx=64;x.font='500 24px "Noto Sans SC",system-ui,sans-serif';for(const t0 of item.tags||[]){const t=L10(t0),w=x.measureText(t).width+34;x.strokeStyle=col+'99';x.lineWidth=1.5;x.beginPath();x.roundRect?.(tx,py+ph+152,w,40,20);x.stroke();x.fillStyle=col;x.fillText(t,tx+17,py+ph+180);tx+=w+12}
  x.fillStyle=col;x.font='700 30px "Cinzel","Times New Roman",serif';x.fillText('★'.repeat(r.stars)+' '+r.en,64,H-74);x.fillStyle='#8f9bb0';x.font='400 24px system-ui,sans-serif';x.textAlign='right';x.fillText(`${item.date||''} ${item.time||''} · ${item.weather||''}`,W-64,H-74);
  return new Promise(res=>c.toBlob(res,'image/png'));
 }
}
