import {pointAhead} from '../game/route.js';
import {entryInfo,interiorDestination} from './entrance-catalog.mjs?v=0910';
const language=()=>globalThis.GtaPresentation?.language==='en'?'en':'zh';
const words=(zh,en)=>language()==='en'?en:zh;
const metric=n=>n>=1000?(n/1000).toFixed(2)+' km':Math.ceil(n)+' m';
export class StreetNavigation{
 constructor({router,footRouter,ground,heading,airborne,getMode,position,rooms,mission,places,range,notify,openMap}){
  Object.assign(this,{router,footRouter,ground,heading,airborne,getMode,position,rooms,mission,places,range,notify,openMap});
  this.serial=0;this.autoTarget=null;
  this.pending=null;this.goal=null;this.path=null;this.age=0;this.remaining=0;
  const panel=document.createElement('section');panel.id='satnav';panel.innerHTML='<header><b>城市导航</b><button data-act="close" aria-label="关闭地图">×</button></header><select aria-label="选择目的地"><option value="">在地图上选点，或选择地点</option><option value="mission">当前配送目标</option></select><p role="status">选择目的地</p><div><button data-act="set" disabled>设置导航</button> <button data-act="clear">清除路线</button></div>';document.querySelector('#mapwrap').append(panel);this.panel=panel;this.label=panel.querySelector('p');
  this.roomGroup=document.createElement('optgroup');this.placeGroup=document.createElement('optgroup');panel.querySelector('select').append(this.roomGroup,this.placeGroup);
  this.rooms().forEach((r,i)=>this.roomGroup.append(new Option(r.name,String(i))));
  for(const [i,place] of places.entries())this.placeGroup.append(new Option(place.name,'place-'+i));
  this.roomList=document.createElement('section');this.roomList.className='interior-destinations';this.roomList.dataset.noI18n='';panel.querySelector('select').after(this.roomList);
  this.roomList.onclick=e=>{const button=e.target.closest('[data-room]');if(button)this.navigateInterior(+button.dataset.room)};
  this.refreshInteriors();addEventListener('gta-ui-language',()=>this.refreshInteriors());
  panel.querySelector('select').onchange=e=>{const id=e.target.value;if(!id)return;const place=id.startsWith('place-')?places[+id.slice(6)]:null;
   const r=id==='mission'?this.mission():place||this.rooms()[Number(id)]?.door;
   if(r)this.select(r.x,r.z,id==='mission'?r.name||'配送目标':place?.name||entryInfo(this.rooms()[Number(id)],language()).name,id);
   else{this.pending=null;this.label.textContent='当前没有配送目标';this.button(false)}};
  panel.onclick=e=>{const action=e.target.closest('button')?.dataset.act;if(action==='close')openMap(false);if(action==='set')this.commit();if(action==='clear'){this.serial++;this.goal=this.pending=this.path=null;this.autoTarget=null;this.remaining=0;this.label.textContent='路线已清除';this.button(false);panel.querySelector('select').value=''}};
  this.hud=document.createElement('output');this.hud.id='gps-distance';document.querySelector('#mapwrap').append(this.hud);
 }
 refreshInteriors(){
  this.roomGroup.label=words('可进入室内','Enterable interiors');this.placeGroup.label=words('室外地标与观赏点','Outdoor landmarks & viewpoints');
  this.roomList.replaceChildren();const title=document.createElement('h3');title.textContent=words('可进入室内 · '+this.rooms().length+' 处','Enterable interiors · '+this.rooms().length);this.roomList.append(title);
  for(const room of this.rooms()){const info=entryInfo(room,language()),button=document.createElement('button');button.type='button';button.dataset.room=room.id;const name=document.createElement('b'),desc=document.createElement('small'),action=document.createElement('span');name.textContent=info.name;desc.textContent=info.description;action.textContent=words('导航至门口 ↗','Navigate ↗');button.append(name,desc,action);this.roomList.append(button);const option=[...this.roomGroup.children].find(o=>o.value===String(room.id));if(option)option.textContent=info.name;}
  const note=document.createElement('p');note.className='interior-note';note.textContent=words('选择入口可导航至门口。金色门框可进入；实际开放空间见各入口说明。','Navigate to an entrance and enter at the gold doorway. See each venue description for the spaces available.');this.roomList.append(note);
 }
 commit(){if(!this.pending)return;this.goal=this.pending;this.pending=null;this.replan();this.onGoal?.(this.goal);this.button(false);this.openMap(false);}
 navigateInterior(id,options={}){const room=this.rooms().find(r=>r.id===id),dest=interiorDestination(room,language());if(!dest)return false;this.select(dest.x,dest.z,dest.label,dest.id,{...options,roomId:room.id});this.commit();return true;}
 openInteriors(){this.openMap(true);this.roomList.scrollIntoView({block:'nearest'});this.roomList.querySelector('button')?.focus();}
 button(on){this.panel.querySelector('[data-act=set]').disabled=!on}
 clear(){this.serial++;this.goal=this.pending=this.path=null;this.planning=false;this.remaining=0;this.hud.textContent='';this.label.textContent=words('路线已清除','Route cleared');this.button(false);}
 select(x,z,label='地图标记',id='pin',options={}){if(id==='pin'){const access=this.ground.approach(x,z);if(!access){this.pending=null;this.button(false);this.label.textContent='这处没有可达路面，请选择岸边或街道';return}if(Math.hypot(x-access.x,z-access.z)>1)label+=' · 附近可达处';({x,z}=access)}this.pending=Object.freeze({x,z,label,id,owner:options.owner||(id==='covenant'?'story':id==='night-cab'?'cab':id==='mission'?'delivery':'manual'),roomId:options.roomId,y:options.y||0,worldPosition:Object.freeze({x,z}),destinationType:this.rooms().some(r=>String(r.id)===id)?'interior':id==='mission'?'mission':id==='pin'?'pin':'place',interactionRadius:this.rooms().some(r=>String(r.id)===id)?3.2:4,state:'selected'});this.label.textContent=label+' · 确认后开始导航';this.button(true)}
 walking(){return this.getMode()==='walk'}
 replan(){const start=this.position(),g=this.goal;if(!g)return;
  const ticket=++this.serial;this.wasWalking=this.walking();this.age=0;this.path=null;this.planning=false;this.wasAirborne=!!this.airborne();if(this.wasAirborne){this.label.textContent=words('翼行 · 直达方位','Flight · direct bearing');return;}
  if(this.wasWalking){this.planning=true;this.planningTicket=ticket;this.label.textContent='正在计算可通行步道…';
    this.ground.route({x:start.x,z:start.z},g,()=>ticket!==this.serial).then(path=>{if(ticket!==this.serial){if(this.planningTicket===ticket)this.planning=false;return;}this.planning=false;this.path=path;this.approach=0;this.label.textContent=path?g.label+' · 步行路线':'暂未找到贯通步道'}).catch(error=>{if(this.planningTicket===ticket){this.planning=false;this.path=null;this.label.textContent='步道计算失败，请重新选点';}console.error(error)});return;}
  this.path=this.router.snappedRoute(start,g);
  const end=this.path?.at(-1);this.approach=end?Math.hypot(end[0]-g.x,end[1]-g.z):0;this.age=0;
  this.label.textContent=this.path?g.label+' · '+(this.wasWalking?'步行路线':'车行路线'):'暂无可行路线';if(!this.path)this.hud.textContent=this.label.textContent;
 }
 update(dt){const mission=this.mission();if(this.autoTarget!==mission){this.autoTarget=mission;if(!this.goal||this.goal.id==='mission'){this.serial++;this.path=null;this.goal=mission?{x:mission.x,z:mission.z,label:mission.name,id:'mission'}:null;if(this.goal)this.replan()}}if(!this.goal){this.hud.textContent='';return}const p=this.position(),g=this.goal;this.age+=dt;
  if(this.wasAirborne!==!!this.airborne())this.replan();this.direct=Math.hypot(p.x-g.x,p.z-g.z);this.bearing=Math.atan2(g.x-p.x,-(g.z-p.z))-this.heading();if(this.airborne()){this.hud.textContent=g.label+' · 水平 '+metric(this.direct);return}if(this.direct<(this.wasWalking?3:6)){this.serial++;this.planning=false;this.notify('已到达 · '+g.label);this.path=this.goal=null;this.remaining=0;this.hud.textContent='';this.label.textContent='已到达目的地';return}
  if(this.wasWalking!==this.walking())this.replan();if(!this.path){this.hud.textContent=g.label+' · 直线 '+metric(this.direct)+(this.planning?' · 正在规划':' · 未找到道路');return}
  const snap=pointAhead(this.path,p,0);if(this.age>1.3&&Math.hypot(p.x-snap.x,p.z-snap.z)>(this.wasWalking?4.5:17)){this.replan();if(!this.path)return}
  this.remaining=snap.remaining+Math.hypot(p.x-snap.x,p.z-snap.z);const aim=pointAhead(this.path,p,this.wasWalking?5:16);
  const turn=Math.atan2(aim.x-p.x,-(aim.z-p.z))-this.heading();const a=Math.atan2(Math.sin(turn),Math.cos(turn));
  if(this.wasWalking&&this.age>1.3&&!this.planning){this.ground.refresh();if(!this.ground.segment([p.x,p.z],[aim.x,aim.z])){this.replan();return;}}
  const instruction=Math.abs(a)<.40?'向前':Math.abs(a)>2.4?'向后转':a>0?'向右':'向左';
  this.hud.textContent=g.label+' · '+instruction+' · 沿路 '+metric(this.remaining)+(this.approach>4?'，下车步行 '+metric(this.approach):'');
 }
 draw(ctx){const to=v=>(v/this.range+1)*ctx.canvas.width/2;ctx.save();if(this.path){ctx.strokeStyle='#78e8dc';ctx.lineWidth=3;ctx.lineJoin='round';ctx.beginPath();this.path.forEach(([x,z],i)=>i?ctx.lineTo(to(x),to(z)):ctx.moveTo(to(x),to(z)));ctx.stroke()}
  const mark=(p,color,r)=>{if(!p)return;ctx.fillStyle=color;ctx.strokeStyle='#162323';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(to(p.x),to(p.z),r,0,Math.PI*2);ctx.fill();ctx.stroke()};
  if(document.body.classList.contains('ex-map-open'))for(const p of this.places)mark(p,'#c3c0d6',2);for(const r of this.rooms()){const x=to(r.door.x),y=to(r.door.z),s=7;ctx.fillStyle='#17242c';ctx.strokeStyle='#efd99a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-s/2,y+s/2);ctx.lineTo(x-s/2,y);ctx.arc(x,y,s/2,Math.PI,0);ctx.lineTo(x+s/2,y+s/2);ctx.closePath();ctx.fill();ctx.stroke();}mark(this.goal,'#78e8dc',5);mark(this.pending,'#fff2c2',5);ctx.restore()}
}
