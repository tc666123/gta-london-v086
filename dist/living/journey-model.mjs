// Metres in the retained game/GIS frame: north is -Z, east is +X.
export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const point=p=>Array.isArray(p)?p:p&&[p.x,p.y||0,p.z];
const label=(q,language)=>typeof q==='string'?q:q?.[language]||q?.en||'';
const localRoom=id=>'interior:'+id;
export function journeyTarget({story,cab,goal,room,rooms=[],language='zh'}){
 const zh=language!=='en',space=room?localRoom(room.id):'world';
 const active=story?.tracking&&story.active&&!['dormant','complete'].includes(story.objective?.phase);
 const storyRoom=active&&/^interior:/.test(story.objective.space)?Number(story.objective.space.split(':')[1]):null;
 const inferredStory=goal&&!goal.owner&&active&&(goal.id==='covenant'||storyRoom!==null&&String(storyRoom)===goal.id);
 const manual=goal&&(goal.owner==='manual'||!goal.owner&&!inferredStory&&!['mission','night-cab'].includes(goal.id));
 let target;
 if(manual)target={position:[goal.x,goal.y||0,goal.z],space:'world',label:goal.label,owner:'manual',kind:goal.destinationType||'place',radius:goal.interactionRadius||4,roomId:goal.roomId};
 else if(cab?.tracking&&cab.objective?.target)target={position:point(cab.objective.target),space:'world',label:label(cab.objective.title,language),owner:'cab',kind:'taxi',radius:cab.objective.radius||5};
 else if(active){const o=story.objective;target={position:point(o.target),space:o.space,label:label(o.title,language),owner:'story',kind:o.mechanic,radius:o.radius||4,roomId:storyRoom};}
 else if(goal&&goal.owner!=='story'&&goal.owner!=='cab'&&!inferredStory)target={position:[goal.x,goal.y||0,goal.z],space:'world',label:goal.label,owner:goal.id==='mission'?'delivery':'manual',kind:goal.destinationType||'place',radius:goal.interactionRadius||4,roomId:goal.roomId};
 if(!target?.position)return null;
 if(room&&target.space!==space){const exit=room.exit||{x:0,z:5.05};return {...target,position:[exit.x,0,exit.z],space,stage:'exit',label:zh?'返回街道':'Return to the street',nextLabel:target.label,radius:3};}
 if(target.space!==space){const destination=rooms.find(r=>localRoom(r.id)===target.space);if(!destination?.door)return null;return {...target,position:[destination.door.x,0,destination.door.z],space:'world',stage:'enter',label:label(destination.displayName||destination.name,language),nextLabel:target.label,roomId:destination.id,kind:'interior',radius:3.2};}
 if(target.space==='world'&&target.kind==='interior')target.stage='enter';
 return {...target,stage:target.stage||'objective'};
}
export function journeyMetrics({position,target,heading=0,airborne=false,room=false,pathAim=null,pathRemaining=null}){
 if(!target?.position||!position)return null;const p=point(position),t=target.position,dx=t[0]-p[0],dz=t[2]-p[2],horizontal=Math.hypot(dx,dz),height=t[1]-(p[1]-(room?1.65:0));
 const alongRoute=!airborne&&Number.isFinite(pathRemaining),needsRoute=alongRoute&&pathRemaining>target.radius+1.5;
 const aim=!airborne&&pathAim&&(horizontal>target.radius||needsRoute)?[pathAim.x,0,pathAim.z]:t;
 const nextBearing=Math.atan2(aim[0]-p[0],-(aim[2]-p[2])),bearing=Math.atan2(dx,-dz),relative=wrapAngle(bearing-heading),routeRelative=wrapAngle(nextBearing-heading);
 const near=horizontal<=target.radius&&Math.abs(height)<3.6&&!needsRoute;
 return {horizontal,height,distance:Math.hypot(horizontal,height),bearing,relative,routeRelative,near,airborne,routeDistance:!airborne&&Number.isFinite(pathRemaining)?Math.max(horizontal,pathRemaining):null};
}
export function edgeAnchor(angle,width,height,insets={left:60,right:60,top:140,bottom:130}){
 const left=insets.left,right=width-insets.right,top=insets.top,bottom=height-insets.bottom,cx=(left+right)/2,cy=(top+bottom)/2,dx=Math.sin(angle),dy=-Math.cos(angle),scale=Math.min((right-left)/2/Math.max(.0001,Math.abs(dx)),(bottom-top)/2/Math.max(.0001,Math.abs(dy)));
 return{x:cx+dx*scale,y:cy+dy*scale};
}
export function formatMetres(value,language='zh'){const n=Math.max(0,Number(value)||0);return n>=1000?(n/1000).toFixed(n>=10000?1:2)+' km':Math.round(n)+' m';}

// Fit the complete marker label, not just its icon, around active UI surfaces.
// If the screen has no safe region, compass + route panel remain authoritative.
export function clearMarkerAnchor(anchor,width,height,obstacles,{width:mw=120,height:mh=80,gap=12}={}){
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),hx=mw/2,hy=mh/2,left=hx+12,right=width-hx-12,top=hy+12,bottom=height-hy-12;
 if(right<left||bottom<top)return null;
 const points=[{x:clamp(anchor.x,left,right),y:clamp(anchor.y,top,bottom)}];
 for(let y=top;y<=bottom;y+=24)for(let x=left;x<=right;x+=24)points.push({x,y});
 const clear=p=>!obstacles.some(r=>p.x+hx+gap>r.left&&p.x-hx-gap<r.right&&p.y+hy+gap>r.top&&p.y-hy-gap<r.bottom);
 if(clear(points[0]))return{...points[0],displaced:Math.hypot(points[0].x-anchor.x,points[0].y-anchor.y)>18};
 let best=null,cost=Infinity;for(const p of points){if(!clear(p))continue;const d=(p.x-anchor.x)**2+(p.y-anchor.y)**2;if(d<cost){best=p;cost=d;}}
 return best?{...best,displaced:Math.hypot(best.x-anchor.x,best.y-anchor.y)>18}:null;
}
