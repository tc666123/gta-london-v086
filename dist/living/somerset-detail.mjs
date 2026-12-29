import * as T from 'three';

// Historic England 1237041. Nine Strand bays, rusticated arcade, giant order,
// sash windows, oculi, lead roofs. The measurements of the ornament are estimates.
// The open carriageway follows the game’s original 6.8 m wide passage. The two
// flanking arches are glazed here since the GIS shell behind them is solid.
const gate={x:-114,z:-30,tx:.395,tz:.919};
const gateSpace=([x,z])=>[(x-gate.x)*gate.tz-(z-gate.z)*gate.tx,(x-gate.x)*gate.tx+(z-gate.z)*gate.tz];
export function strandFrontage(buildings){
  // Locate both ends against the same clipped footprint that carries collision.
  // This block is unnamed in the source data. Never extend it over the road.
  for(const b of buildings){
    const facade=b.renderFacade;
    if(!facade||facade.minH>.2||facade.top<14)continue;
    if(!facade.edges.some(e=>Math.abs(e.a[0]+112.8)<.15&&Math.abs(e.a[1]+28)<.15))continue;
    const street=[],court=[];
    for(const e of facade.edges){
      const [u,v]=gateSpace(e.a),[s,t]=gateSpace(e.c);
      if(Math.max(Math.abs(u),Math.abs(s))>23||Math.abs(u-s)<.2||Math.abs(t-v)>.065*Math.abs(u-s))continue;
      if(Math.max(Math.abs(v-2.35),Math.abs(t-2.35))<.55)street.push(e);
      if(Math.max(Math.abs(v-22.2),Math.abs(t-22.2))<.55)court.push(e);
    }
    const front=(edges,face)=>{
      const pts=edges.flatMap(e=>[e.a,e.c]).sort((a,b)=>gateSpace(a)[0]-gateSpace(b)[0]);
      if(!pts.length)return;
      const a=pts[0],c=pts.at(-1),[u,v]=gateSpace(a),[s,t]=gateSpace(c);
      if(u> -13||s<13)return;
      const d=v-u*(t-v)/(s-u),l=Math.hypot(c[0]-a[0],c[1]-a[1]);
      const yaw=Math.atan2(-face*(c[1]-a[1])/l,face*(c[0]-a[0])/l);
      return {x:gate.x+gate.tx*d,z:gate.z+gate.tz*d,yaw,half:Math.min(-u,s)-.13};
    };
    const north=front(street,-1),south=front(court,1);
    if(north&&south)return {north,south,facade,edges:new Set([...street,...court])};
  }
}

// Indexed material batches. Project stone UVs in metres in the facade frame
// rather than scaling one full texture over every varied-length block.
function workshop(masonry){
  const roles={
    stone:masonry.clone(),
    metal:new T.MeshStandardMaterial({metalness:.68,roughness:.42}),
    pane:new T.MeshStandardMaterial({roughness:.21,metalness:0,envMapIntensity:.85}),
    light:new T.MeshStandardMaterial({roughness:.32,emissive:0xffcd84,emissiveIntensity:1.05})
  };
  // Warm interiors appear behind selected panes, kept in one draw.
  // Use integral window centres for the occupancy key, not frame-time noise.
  const lit={value:0};
  roles.pane.onBeforeRender=()=>{
    const w=globalThis.CityWorld?.living?.state;
    lit.value=1-T.MathUtils.smoothstep(w?.solar?.altitude??26,-3,15);
    roles.light.emissiveIntensity=.26+lit.value*2.3;
  };
  roles.pane.onBeforeCompile=sh=>{
    sh.uniforms.eveningWindows=lit;
    sh.vertexShader='varying vec3 bayCoord;\n'+sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bayCoord=position;');
    sh.fragmentShader='varying vec3 bayCoord;uniform float eveningWindows;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float activity=smoothstep(.32,.7,fract(67.71*vColor.r+37.4*vColor.b));
      float drape=.87+.09*sin(bayCoord.x*16.)+.04*cos(bayCoord.x*7.);
      float pool=.58+.42*cos(.8*bayCoord.y+bayCoord.x*.27);
      totalEmissiveRadiance+=vec3(1.0,.535,.20)*(.045+.95*activity)*eveningWindows*drape*pool;`);
  };
  const batches={};
  for(const [id,mat] of Object.entries(roles)){
    mat.vertexColors=true;mat.color.setHex(0xffffff);
    batches[id]={p:[],n:[],uv:[],rgb:[],idx:[]};
  }
  const cube=new T.BoxGeometry(),q=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4(),
        normal=new T.Matrix3(),point=new T.Vector3(),axis=new T.Vector3(),tint=new T.Color();
  function piece(role,geo,x,y,z,color,w=1,h=1,d=1,angle=0){
    const {position:p,normal:n}=geo.attributes,b=batches[role],off=b.p.length/3;
    matrix.compose(point.set(x,y,z),q.setFromAxisAngle(axis.set(0,0,1),angle),scale.set(w,h,d));
    normal.getNormalMatrix(matrix);tint.setHex(color);
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i).applyMatrix4(matrix);
      axis.fromBufferAttribute(n,i).applyNormalMatrix(normal);
      b.p.push(point.x,point.y,point.z);b.n.push(axis.x,axis.y,axis.z);
      const blockTone=role==='stone'?(.94+.06*Math.sin(x*46.03+y*21.617+z*9.71)):1;
      const occlusion=blockTone*(1-.38*Math.max(0,-axis.y))*(role==='stone'?(.78+.22*T.MathUtils.smoothstep(point.z,.015,.39))*(.78+.22*T.MathUtils.smoothstep(point.y,0,1.4)):1);
      b.rgb.push(tint.r*occlusion,tint.g*occlusion,tint.b*occlusion);
      const side=Math.abs(axis.x)>Math.abs(axis.z);
      b.uv.push((side?point.z:point.x)*.46,(Math.abs(axis.y)>.7?(side?point.x:point.z):point.y)*.46);
    }
    // Skip only the buried rear cap of shallow applied trim on the elevation.
    // BoxGeometry has -Z last, and trim only rotates around the facade normal.
    const buried=geo===cube&&role==='stone'&&d<=.45&&z>0&&z<.65;
    if(geo.index)for(let i=0;i<geo.index.count-(buried?6:0);i++)b.idx.push(off+geo.index.getX(i));
    else for(let i=0;i<p.count;i++)b.idx.push(off+i);
  }
  const box=(x,y,z,w,h,d,color=0xe6ddcd,role='stone',angle=0)=>piece(role,cube,x,y,z,color,w,h,d,angle);
  const turn=(pts,segments=12)=>new T.LatheGeometry(pts.map(([r,h])=>new T.Vector2(r,h)),segments);
  const finish=name=>{
    const group=new T.Group();group.name=name;
    for(const [id,b] of Object.entries(batches)){
      if(!b.idx.length)continue;
      const g=new T.BufferGeometry();
      for(const [attr,data,n] of [['position',b.p,3],['normal',b.n,3],['uv',b.uv,2],['color',b.rgb,3]])g.setAttribute(attr,new T.Float32BufferAttribute(data,n));
      g.setIndex(b.idx);g.computeBoundingSphere();
      const mesh=new T.Mesh(g,roles[id]);mesh.name=name+' / '+id;
      mesh.receiveShadow=true;mesh.castShadow=id==='stone';mesh.layers.enable(7);group.add(mesh);
    }
    return group;
  };
  return {box,piece,turn,finish};
}

const pale=0xf0e8d6,shadow=0xb4aa97,iron=0x393b38,bronze=0x947141;
function archRing(kit,x,y,z,r,rise,thickness,depth,count){
  // Radial joints cut through the projecting voussoirs, not painted outlines.
  // Deform a single indexed topology per ring, avoiding hundreds of separate
  // shape triangulations while the city is starting up.
  const block=new T.BoxGeometry(),p=block.attributes.position,corners=p.array.slice();
  for(let i=0;i<count;i++){
    const key=i===(count-1)/2,t=thickness*(key?1.28:1);
    for(let j=0;j<p.count;j++){
      const add=corners[3*j]>0?t:0,a=Math.PI*(i+(corners[3*j+1]>0?.987:.013))/count;
      p.setXYZ(j,(r+add)*Math.cos(a),(rise+add)*Math.sin(a),corners[3*j+2]>0?depth+(key?.08:0):0);
    }
    block.computeVertexNormals();
    kit.piece('stone',block,x,y,z,key?pale:0xd9cdb7);
  }
}
function lantern({piece,box,turn},x,y,z){
  box(x,y+.02,z-.18,.085,.085,.48,iron,'metal');
  piece('metal',turn([[.018,-.39],[.05,-.32],[.16,-.23],[.15,-.19],[.02,-.19]],8),x,y,z,iron);
  piece('light',new T.CylinderGeometry(.165,.118,.37,8),x,y,z,0xffd497);
  piece('metal',turn([[.02,.18],[.215,.18],[.21,.215],[.06,.325],[.03,.42]],8),x,y,z,iron);
  for(const s of [-1,1])box(x+s*.102,y,z+.103,.024,.385,.024,iron,'metal',-s*.08);
}
function sash({box},x,y,z,w,h,i){
  const shade=[0x475659,0x3d494e,0x4a5352,0x3d4649,0x494947];
  box(x,y,z,w+.18,h+.22,.075,0x322e28);
  box(x,y,z+.048,w,h,.035,shade[Math.abs(i)%5],'pane');
  for(const s of [-1,1]){
    box(x+s*(w/2+.09),y,z+.142,.185,h+.32,.36);
    box(x+s*(w/2-.025),y,z+.17,.061,h,.078,0xbfb8a5);
    box(x+s*w/6,y,z+.121,.036,h,.046,0xb9b29e);
  }
  box(x,y-h/2-.105,z+.18,w+.62,.205,.49,pale);
  box(x,y+h/2+.09,z+.15,w+.49,.19,.4);
  for(let j=1;j<4;j++)box(x,y+h*(j/4-.5),z+.134,w,j===2?.079:.033,.054,0xcac4b5);
}
function pediment({box},x,y,z,w){
  box(x,y,z,w,.16,.52,pale);
  for(const s of [-1,1]){
    box(x+s*w*.25,y+.25,z,w*.535,.118,.43,pale,'stone',-s*Math.atan2(.48,w*.5));
    box(x+s*w*.33,y-.17,z,.16,.19,.27,shadow);
  }
}
function balustrade({box,piece,turn},a,b,y,z){
  const baluster=turn([[.105,0],[.105,.08],[.066,.12],[.117,.24],[.112,.29],[.06,.46],[.06,.54],[.104,.57],[.104,.64]],8);
  const n=Math.floor((b-a)/.44),c=(a+b)/2;
  box(c,y,z,b-a,.13,.5);box(c,y+.75,z,b-a,.16,.48,pale);
  for(let i=1;i<n;i++)piece('stone',baluster,a+i*(b-a)/n,y+.05,z,0xe5dfd0);
  for(const x of [a,b])box(x,y+.38,z,.46,.88,.54);
}
function strandElevation(kit,span,top,street){
  const {box,piece,turn}=kit;
  const base=5.3,hedge=3.46,entablature=top-1.22,orderHeight=entablature-base-.2;
  // Full depth spandrels and a genuinely open centre align with the in-game cut.
  box(0,(top+4.7)/2,.147,2*span,top-4.7,.37,0xe0d6c5);
  for(const s of [-1,1]){
    const w=span-hedge,x=s*(hedge+w*.5);
    box(x,2.35,.147,w,4.7,.37,0xbab09d);
    for(let j=0;j<10;j++)box(x,.234+j*.47,.347,w,.444,.143,j%3===1?0xded5c4:0xe5ddcf);
    box(x,.19,.35,w,.38,.53,shadow);
    box(s*(hedge+.19),1.41,.414,.38,2.82,.4,pale);
    for(let j=0;j<6;j++)box(s*(hedge+.225),.24+j*.47,.54,.45,.43,.22);
    // Continuous intrados across the projecting stonework and into the existing
    // 4.70 m high soffit. Even the lowest point is above pedestrian headroom.
    const haunch=new T.Shape();
    haunch.moveTo(0,4.706);haunch.lineTo(s*hedge,4.706);
    for(let i=0;i<=24;i++){
      const a=Math.PI*i/48;
      haunch.lineTo(s*hedge*Math.cos(a),2.82+1.87*Math.sin(a));
    }
    haunch.closePath();
    piece('stone',new T.ExtrudeGeometry(haunch,{depth:.905,bevelEnabled:false}),0,0,-.58,0xcabda6);
    for(const [yy,ww] of [[2.8,.28],[.36,.37]])box(s*3.76,yy,.41,.55,.15,ww+.22,pale);
  }
  archRing(kit,0,2.82,.329,hedge,1.87,.34,.355,21);
  for(const [y,h,d] of [[5.04,.18,.7],[5.25,.19,.93],[5.47,.15,.65],[entablature,.32,.93],[entablature+.34,.46,.81],[entablature+.7,.19,1.16],[entablature+.91,.23,1.43],[top-.07,.14,1.09]])box(0,y,.36,span*2+.08,h,d);
  const bays=street?[5.34,9.43,13.52,17.61]:[5.34,9.43,13.05];
  let idx=0;
  for(const s of [-1,1]){
    for(const u of bays){
      const x=u*s,w=2.27;
      // The flanking arched lights are closed behind glass. The central
      // entrance remains fully traversable from both approaches.
      box(x,1.81,.459,w,2.72,.07,0x334146,'pane');
      piece('pane',new T.CircleGeometry(w/2,18,0,Math.PI),x,3.16,.493,0x364044);
      archRing(kit,x,3.16,.426,w/2,w/2,.29,.26,13);
      for(const t of [-1,1]){
        box(x+t*(w/2+.133),1.77,.51,.26,2.83,.34);
        for(const r of [.37,.74])box(x+t*r,1.79,.533,.035,2.72,.058,0xb8b09c);
      }
      for(let i=0;i<5;i++)box(x,.47+i*.665,.536,w+.14,i===4?.122:.046,.067,0xbab3a5);
      for(let j=1;j<6;j++){
        const a=j*Math.PI/6;box(x+.567*Math.cos(a),3.16+.567*Math.sin(a),.534,1.134,.036,.046,0xb8b09d,'stone',a);
      }
      idx++;
    }
    const ends=street?18.99:14.38;
    const drain=new T.CylinderGeometry(.056,.056,entablature-.23,10);
    piece('metal',drain,s*ends,entablature*.5,.556,iron);
    for(let j=1;j<entablature;j+=2.25)box(s*ends,j,.545,.18,.064,.213,iron,'metal');
    lantern(kit,s*3.81,2.06,.97);
    balustrade(kit,s<0?-span:7.73,s<0?-7.73:span,top,.19);
  }
  const shaftHeight=orderHeight-.95,shaft=new T.CylinderGeometry(.334,.412,shaftHeight,64,1,true);
  const p=shaft.attributes.position;
  for(let i=0;i<p.count;i++){
    const s=.965+.035*Math.cos(16*Math.atan2(p.getX(i),p.getZ(i)));
    p.setXYZ(i,p.getX(i)*s,p.getY(i),p.getZ(i)*s);
  }
  shaft.computeVertexNormals();
  const capital=turn([[.336,0],[.408,.075],[.358,.153],[.388,.36],[.51,.485],[.526,.529],[.46,.58]],20);
  const foot=turn([[.52,0],[.52,.11],[.441,.137],[.485,.22],[.45,.305],[.41,.365]],20);
  const acanthus=new T.SphereGeometry(1,6,4);
  for(const x of [0,...bays,...bays.map(a=>-a)]){
    const y=base+orderHeight*.315;
    sash(kit,x,y,.378,1.94,orderHeight*.39,idx++);
    sash(kit,x,base+orderHeight*.831,.378,1.66,1.67,idx++);
    pediment(kit,x,y+orderHeight*.195+.32,.673,2.79);
  }
  for(const x of [-7.46,-2.64,2.64,7.46]){
    piece('stone',foot,x,5.45,.76,pale);
    piece('stone',shaft,x,5.81+shaftHeight*.5,.76,0xe9e1cf);
    piece('stone',capital,x,5.81+shaftHeight,.76,pale);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      piece('stone',acanthus,x+.384*Math.sin(a),5.81+shaftHeight+.265,.76+.384*Math.cos(a),pale,.096,.19,.096);
    }
    box(x,entablature-.19,.76,1.1,.29,1.1,pale);
    box(x,entablature+.14,.76,1.14,.38,1.13);
  }
  for(let j=-Math.floor(span/.48);j<=Math.floor(span/.48);j++)box(j*.48,entablature+.54,.864,.195,.235,.215,pale);
  box(0,top+1.045,-.57,15.56,2.12,2.03,0xe3dbcb);
  for(const x of [-5.29,0,5.29]){
    piece('pane',new T.CircleGeometry(.553,24),x,top+1.08,.455,0x324044);
    piece('stone',new T.TorusGeometry(.634,.106,8,32),x,top+1.08,.51,pale);
    for(const t of [-1,1])box(x+t*1.94,top+1.04,.49,.32,2.08,.245);
  }
  box(0,top+2.17,-.5,15.95,.24,2.57);box(0,top+2.34,-.5,16.14,.13,2.68,pale);
}
function pavilionDress(kit){
  const {box,piece,turn}=kit;
  // The approved south portico model remains untouched. All trim is local
  // to its origin, including the 1.2 m offset from installPavilion.
  // Projecting carved cornice, modillions and narrow lead drips on the south range.
  for(const s of [-1,1]){
    for(const [y,h,d,c] of [[16.11,.075,.31,shadow],[16.24,.118,.42,pale],[16.61,.11,.55,pale],[16.73,.045,.6,iron]]){
      box(s*16.82,y,.058,15.18,h,d,c);
    }
    for(let j=0;j<37;j++){
      const x=s*(9.46+j*.409);
      box(x,16.43,.17,.19,.244,.31);
      box(x,16.536,.219,.244,.077,.32,pale);
    }
    for(const centre of [11.35,15.13,18.91,22.69]){
      const x=s*centre;
      // Masonry returns, side hinges and worn stone at the threshold.
      for(const sign of [-1,1]){
       for(let j=0;j<7;j++)box(x+sign*1.45,.524+j*.475,.255,.372,.454,.324,j%2?pale:0xe5ddcb);
       for(const y of [.86,2.09])box(x+sign*1.12,y,.46,.158,.076,.071,iron,'metal');
       box(x+sign*1.46,3.621,.309,.55,.184,.417,pale);
      }
      box(x,.312,.845,2.81,.021,.28,shadow);
    }
  }
  const pulled=new T.CylinderGeometry(.023,.023,.34,10);
  for(const x of [0,-5.1,5.1,...[11.35,15.13,18.91,22.69].flatMap(a=>[-a,a])]){
    for(const s of [-1,1]){
      box(x+s*.21,1.29,.451,.117,.46,.029,bronze,'metal');
      piece('metal',pulled,x+s*.21,1.29,.503,0xb89758);
      for(const y of [1.148,1.432])box(x+s*.21,y,.469,.041,.041,.104,bronze,'metal');
    }
    box(x,.122,.826,3.17,.228,1.48,shadow);
    box(x,.212,.569,2.98,.208,.964,pale);
    if(Math.abs(x)>9)pediment(kit,x,10.85,.437,2.61);
  }
  for(const s of [-1,1]){
    for(const x of [9.36,13.24,17.02,20.80])lantern(kit,s*x,2.37,.67);
    // Lead roof apron over the existing gap between the pavilion and
    // OSM wall. Raised balusters meet the stone cornice, never the paving.
    const slope=new T.BoxGeometry(15.38,.17,4.95).rotateX(.553);
    piece('metal',slope,s*16.75,18.198,-2.12,0x586265);
    const seam=new T.BoxGeometry(.042,.076,4.94).rotateX(.553);
    for(let i=0;i<24;i++)piece('metal',seam,s*(9.21+.651*i),18.29,-2.12,0x697277);
    for(const a of [9.31,16.76])balustrade(kit,s<0?-(a+7.42):a,s<0?-a:a+7.42,16.93,.031);
    for(const u of [11.35,15.13,18.91,22.69]){
      box(s*u,18.16,-1.88,1.36,1.48,1.49,0x555e60,'metal');
      box(s*u,18.27,-1.126,1.07,.985,.038,0x2f4149,'pane');
      box(s*u,18.252,-1.09,.044,1.01,.061);
      box(s*u,18.252,-1.09,1.074,.044,.061);
      box(s*u,18.951,-1.814,1.58,.146,1.72,0x707d7d,'metal');
    }
    for(const x of [11.46,21.73]){
      box(s*x,20.057,-5.93,1.64,1.57,.91,0xc2b6a1);
      box(s*x,20.82,-5.93,1.78,.19,1.04);
      const chimney=turn([[.143,0],[.143,.34],[.165,.4],[.165,.45],[.116,.45],[.116,.01]],10);
      for(const a of [-.45,0,.45])piece('stone',chimney,s*x+a,20.914,-5.93,0x926753);
    }
  }
}
function addNear(parent,group,x,z,yaw,range){
  const lod=new T.LOD();lod.name=group.name+' / distance';lod.position.set(x,0,z);lod.rotation.y=yaw;
  lod.addLevel(group,0);lod.addLevel(new T.Group(),range,.07);parent.add(lod);
  return lod;
}
export function dressSomerset(scene,buildings){
  const anchor=scene.getObjectByName('Somerset House · south courtyard pavilion');
  const source=anchor?.levels[0]?.object;
  let masonry;source?.traverse(o=>{if(o.material?.name==='Carved stone')masonry=o.material;});
  if(!masonry)return;
  const southern=workshop(masonry);pavilionDress(southern);
  addNear(scene,southern.finish('Somerset House · south roof and entrances'),anchor.position.x,anchor.position.z,anchor.rotation.y,152);
  const block=strandFrontage(buildings);
  if(!block)return;
  for(const side of ['north','south']){
    const f=block[side],kit=workshop(masonry);
    strandElevation(kit,f.half,block.facade.top,side==='north');
    const name=side==='north'?'Strand entrance':'inner gate';
    addNear(scene,kit.finish('Somerset House · '+name),f.x,f.z,f.yaw,185);
  }
  return block.edges;
}
