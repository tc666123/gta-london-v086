// Player preferences stay on this device. Use the live foot graph and clock.
const shapes={
 knife:'M2 15l13-4h61l-1-7 4 1 4 8h18l4-3 5 5-5 5-4-3H83l-4 8-4 1 1-7H15Z M11 15h62M81 15h20',
 dagger:'M21 15l17-6 29 3 4-7 3 1-1 7h15l3-2 5 4-5 4-3-2H73l1 7-3 1-4-7-29 3Z M30 15h37',
 pistol:'M32 5h46l2-3 3 2 2 8-6 2 5 14H71l-3-8H58l-3-6H32Z M58 14l2 4h7l-1-4Z M35 11h45 M70 6l1 4m3-4 1 4m3-4 1 4',
 smg:'M8 10h14V7h15l2-4h3v4h27v4h22l7-5h4v17h-5l-6-9H72l-6 4 4 10H59l-3-9h-6l-1-4h-4l1 13h-8l-1-13H22v-2H8Z M25 10h7M53 11h12',
 shotgun:'M1 9h46l3-2h21l3 5 33 3v12l-22-5-13-6-5 4h-9l-3-5H43v2H24v-5H1Z M3 11h43 M59 14v3h7l2-3Z',
 grenade:'M51 9V5h12l6 4 4 11-3 1-4-10-5-2v2q9 7 1 16H49q-9-10 2-18Z M47 16h18M47 22h18M54 11v15m5-15v15 M52 6a4 4 0 1 1-2-4Z',
 fists:'M45 16V8q1-5 5-2 4-7 8-1 4-3 6 2 7-2 5 9l-5 11H51L41 16q-2-6 4-5Z M45 16h13l-2 5M51 6v7m7-8v8m6-6v7'
};
export function etching(id){return '<svg class="etch" viewBox="0 0 112 32" aria-hidden="true"><path fill-rule="evenodd" d="'+shapes[id]+'"/></svg>'}
export function landing(ground,target,radius){
 if(!target||![target.x,target.z].every(Number.isFinite)||Math.hypot(target.x,target.z)>radius-3)return null;
 ground.refresh();
 for(let r=0;r<=15;r++){
  const count=r?Math.max(8,4*r):1;
  for(let n=0;n<count;n++){
   const t=n*2*Math.PI/count,x=target.x+Math.cos(t)*r,z=target.z+Math.sin(t)*r;
   if(Math.hypot(x,z)<radius-2&&ground.clear(x,z)&&!ground.street(x,z))return {x,z}
  }
 }
 return null;
}
export function journeys(L,getPlayer,eligible){
 const gps=L.gps,ui=L.experience,el=k=>L.el(k),tr=(zh,en)=>window.GtaPresentation?.language==='en'?en:zh;
 const q=s=>document.querySelector(s);
 const b=document.createElement('button');b.id='trip-access';
 const update=()=>{b.textContent=tr('旅程','Travel');b.title=tr('瞬移、天气与飞行','Fast travel, weather and flight')};
 update();addEventListener('gta-ui-language',()=>{update();if(!panel.hidden){panel.hidden=true;b.click()}});
 const panel=document.createElement('section');panel.id='trip-settings';panel.hidden=true;panel.dataset.noI18n='';
 q('#ex-menu .ex-menu-actions').prepend(b);b.after(panel);
 const pin=b.cloneNode();pin.id='trip-pin';pin.type='button';q('#satnav [data-act="set"]')?.parentElement?.after(pin);if(!pin.isConnected)q('#satnav').append(pin);
 const name=()=>pin.textContent=tr('瞬移至所选地点','Travel to selection');
 name();addEventListener('gta-ui-language',name);
 let speed=84;try{speed=Math.min(120,Math.max(54,Number(localStorage.getItem('wingCruise'))||84))}catch{}
 if(getPlayer())getPlayer().cruiseLimit=speed;
 // Use the same centres and rotations as the actual cable spans.
 const stops=[[-1709,-180,.538],[-1560,-465,1.7327963]];
 function jump(target,special){
  const p=getPlayer();
  if(!p||!gps.walking()||L.interiors.active||L.photo||L.campaign?.enabled||L.progress?.driving?.state==='active'||!eligible()||!ui.inventory.alive||L.pursuit?.level)
   return tr('请在自由探索的室外步行或飞行时使用，先结束任务和追捕。','Use outdoors on foot or in flight in Explore. Finish missions and lose the police first.');
  if(!target||target.owner&&target.owner!=='manual')return tr('先在地图上选择地点。','Pick a destination on the map first.');
  const spot=landing(gps.ground,target,gps.range);
  if(!spot)return tr('附近没有安全落点，请选临近街道。','No safe landing nearby. Choose a neighbouring street.');
  L.bridge.clearInput();L.resetAim?.();p.flight=null;p.pos.set(spot.x,0,spot.z);p.vy=0;p.vel.multiplyScalar(0);p.grounded=true;p.travelYaw=null;if(p.view)p.view.snap=true;
  if(special){
   const [x,z,angle]=special;
   p.yaw=Math.atan2(spot.x-x+Math.sin(angle)*32,spot.z-z+Math.cos(angle)*32);p.pitch=.19;
   L.state.realTime=false;el('speed').value='16';el('date').value='2026-12-20';el('time').value=19;L.bridge.setClock('2026-12-20',19,false,16/60);
   el('weather').value='clear';el('weather').onchange();L.state.setWeather?.('clear',{},true);
  }
  gps.clear();ui.map(false);panel.hidden=true;
  return '';
 }
 pin.onclick=()=>{const error=jump(gps.pending||gps.goal);if(error)gps.label.textContent=error};
 const link=b.cloneNode();link.id='trip-link';
 const mount=()=>{const tools=q('.ex-tools');if(!tools)return;tools.insertBefore(link,q('#journey-more')||null);link.onclick=()=>{panel.hidden=true;ui.menu(true);b.click()};};
 const label=()=>{link.textContent=b.textContent;link.title=b.title;link.setAttribute('aria-label',b.title)};
 label();addEventListener('gta-ui-language',label);requestAnimationFrame(mount);
 b.onclick=()=>{
  panel.hidden=!panel.hidden;if(panel.hidden)return;
  panel.innerHTML='<label>'+tr('高空巡航 · 按住 Shift 前进','Cruise · hold Shift + forward')+' <output></output><input type="range" min="54" max="120" step="3"></label><label>'+tr('天气','Weather')+' <select></select></label><button>'+tr('摄政街 · 天使灯','Regent Street · Angels')+'</button><button>'+tr('牛津街 · 星灯','Oxford Street · Stars')+'</button><small>'+tr('灯饰之旅会设为十二月晴夜 19:00。普通瞬移请打开地图选点。','Lights trips set a clear December night at 19:00. For other destinations, select a point on the map.')+'</small><output role="status"></output>';
  const range=panel.querySelector('input'),out=panel.querySelector('output'),sel=panel.querySelector('select');
  range.value=speed;out.textContent=speed+' m/s';range.oninput=()=>{speed=+range.value;if(getPlayer())getPlayer().cruiseLimit=speed;out.textContent=speed+' m/s';try{localStorage.setItem('wingCruise',speed)}catch{}};
  sel.add(new Option(tr('自动','Auto'),'auto'));
  const names=['Cloudy','Light rain','Clearing','Clear','Overcast','Drizzle','Rain','Storm','Fog'];
  [...el('weather').options].forEach((v,i)=>sel.add(new Option(tr(v.textContent.split(' / ')[0],names[i]),v.value)));
  sel.value=el('auto-weather').checked?'auto':el('weather').value||'auto';
  sel.onchange=()=>{if(sel.value==='auto'){L.weatherCue=0;el('auto-weather').checked=true;}else{el('weather').value=sel.value;el('weather').onchange()}};
  panel.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{const s=stops[i],angle=s[2];panel.lastChild.textContent=jump({x:s[0]+Math.sin(angle)*18,z:s[1]+Math.cos(angle)*18},s)});
  panel.scrollIntoView({block:'nearest'});
 };
 q('#ex-menu').addEventListener('close',()=>panel.hidden=true);
}
