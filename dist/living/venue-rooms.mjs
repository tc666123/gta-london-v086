import * as T from 'three';
import {craft,ashlar} from './civic.mjs?v=0955b';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

function sign(text){
 const c=document.createElement('canvas');c.width=1024;c.height=128;
 const ctx=c.getContext('2d');ctx.fillStyle='#30251b';ctx.fillRect(0,0,1024,128);
 ctx.fillStyle='#efd8a8';ctx.font='47px Georgia';ctx.textAlign='center';ctx.fillText(text,512,81,985);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
export async function roomStudy(W,gallery,pbr){
 const scene=new T.Scene(),blocks=[],gold=0xb88d4e,ivory=0xf1e6ce,oak=0x543320;
 scene.background=new T.Color(0xbccad1);
 const env=new RoomEnvironment(),gen=new T.PMREMGenerator(W.renderer),target=gen.fromScene(env,.05);
 scene.environment=target.texture;scene.environmentIntensity=.32;env.dispose();gen.dispose();
 const masonry=craft(scene,new T.MeshStandardMaterial({vertexColors:true,roughness:.83,...ashlar(),side:T.DoubleSide}));
 const gilt=craft(scene,new T.MeshStandardMaterial({vertexColors:true,metalness:.72,roughness:.35}));
 const wood=craft(scene,new T.MeshStandardMaterial({vertexColors:true,roughness:.58}));
 const {box}=masonry;
 const light=new T.MeshBasicMaterial({color:0xfff3d6});
 function panel(x,y,z,w,h,mat,angle=0,tilt=0){
  const p=new T.Mesh(new T.PlaneGeometry(w,h),mat);p.position.set(x,y,z);p.rotation.set(tilt,angle,0);scene.add(p);
 }
 const loader=new T.TextureLoader();
 const floor=await loader.loadAsync('./assets/interiors/westminster-hall/'+(gallery?'dark_wooden_planks':'large_floor_tiles_02')+'/diff.jpg');
 floor.colorSpace=T.SRGBColorSpace;floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(5,8);floor.anisotropy=4;
 const base=new T.MeshStandardMaterial({map:floor,roughness:gallery?.51:.31});
 if(!gallery)base.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 p=vMapUv*vec2(3.2,3.);
    vec2 cell=vec2(p.x+p.y,p.x-p.y);
    float checker=mod(dot(floor(cell),vec2(1.)),2.);
    diffuseColor.rgb=mix(vec3(.036,.039,.041),diffuseColor.rgb*1.7,.82-.76*checker);
    diffuseColor.rgb*=1.-.48*smoothstep(.478,.497,max(abs(fract(cell.x)-.5),abs(fract(cell.y)-.5)));`);
 };
 panel(0,0,0,16,24,base,0,-Math.PI/2);
 const back=gallery?0x853535:0xe6dcc5;
 for(const s of [-1,1]){
  // Real openings from the main room, centred on the bay between pilasters.
  for(const [z,d] of [[-5.5,13],[8,8]]){
   box(s*8.1,4,z,.22,8,d,back);blocks.push({x:s*8,z,w:1.13,d});
  }
  box(s*8.1,6.2,2.5,.22,3.6,3,back);
  for(const z of [.94,4.06])box(s*8,2.25,z,.84,4.5,.25,ivory);
  box(s*8,4.5,2.5,1,.28,3.6,ivory);
 box(0,4,s*12.1,16,8,.22,back);
  for(const [h,w,d,c] of [[.14,.27,.25,oak],[1.03,.12,.26,gold],[6.3,.35,.51,ivory],[6.64,.17,.68,gold],[7.3,.49,.95,ivory]]){
   if(h>5)wood.box(s*(8-d*.5),h,0,d,w,24,c);
   else for(const [z,size] of [[-5.5,13],[8,8]])wood.box(s*(8-d*.5),h,z,d,w,size,c);wood.box(0,h,s*(12-d*.5),16,w,d,c);
  }
  for(let i=-5;i<=5;i++){
   wood.box(i*1.41,.56,s*11.9,1.36,.85,.13,oak);
   wood.box(i*1.41,.56,s*11.82,1.24,.68,.04,0x69412b);
  }
  for(let i=-8;i<=8;i++)if(i<1||i>2)wood.box(s*7.9,.56,i*1.4,.18,.86,1.34,oak);
  for(const z of [-10,-5,0,5,10]){
   box(s*7.73,3.28,z,.57,6.49,.76,ivory);box(s*7.73,.32,z,.68,.64,.86,ivory);box(s*7.66,6.1,z,.73,.39,1.03,ivory);
   if(gallery){
    if(z===0||z===10)continue;
    wood.box(s*7.81,3.79,z+2.18,.19,4.62,3.35,0x762c28);
    for(const h of [1.49,6.04])gilt.box(s*7.67,h,z+2.18,.14,.052,3.65,gold);
   }else{
    masonry.turn(s*4.64,0,z,[[.59,0],[.59,.36],[.46,.48],[.37,5.71],[.53,5.99],[.59,6.34]],ivory,24);
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6;
     masonry.orb(s*4.64+.426*Math.cos(a),5.89,z+.426*Math.sin(a),.117,.33,.119,ivory);
    }
    blocks.push({x:s*4.64,z,w:1.09,d:1.09});
    box(s*4.64,6.67,0,.92,.69,24,ivory);
    if(z<10&&z!==0){
     wood.box(s*7.88,3.43,z+2.5,.19,4.45,3.35,0x465363);
     for(let i=-2;i<=2;i++)wood.box(s*7.73,3.44,z+2.5+i*.64,.13,4.39,.062,ivory);
     for(let i=0;i<7;i++)wood.box(s*7.73,1.29+i*.72,z+2.5,.13,.063,3.32,ivory);
    }
   }
  }
 }
 box(0,8.2,0,16.4,.34,24,ivory);
 for(let i=-4;i<=4;i++)for(const x of [-4.9,0,4.9]){
  panel(x,7.94,i*2.49,4.52,2.31,gallery&&x===0?light:new T.MeshStandardMaterial({color:0xd3c4ad}),0,Math.PI/2);
  box(x,7.82,i*2.49+1.22,5,.29,.17,ivory);
  for(const s of [-1,1])gilt.box(x+s*2.34,7.81,i*2.49,.081,.11,2.46,gold);
 }
 for(const z of [-8,0,8]){
  if(!gallery){
   gilt.turn(0,5.76,z,[[.3,0],[.53,.21],[.45,1.13],[.19,1.4],[.04,1.5],[.04,2.26]],gold);
   const m=new T.Mesh(new T.CylinderGeometry(.441,.521,.85,12),light);m.position.set(0,6.44,z);scene.add(m);
  }
  const lamp=new T.PointLight(0xffdcaa,gallery?42:60,16);lamp.position.set(0,5.65,z);scene.add(lamp);
 }
 const sky=new T.HemisphereLight(0xfff9ee,0xd2b89b,.98);scene.add(sky);
 const key=new T.DirectionalLight(0xffe5ca,1.07);key.position.set(-3,8,5);scene.add(key);
 if(gallery){
  await Promise.all([['turner','J. M. W. Turner    ·    The Fighting Temeraire',0],['rain','Turner    ·    Rain, Steam and Speed',-1],['hay','John Constable    ·    The Hay Wain',1]].map(async([file,label,s])=>{
   const t=await loader.loadAsync('./assets/interiors/collection/'+file+'.jpg');t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;
   const w=s?3.61:5.45,h=w*t.image.height/t.image.width,z=s?-2.5:-11.63,x=s*7.54,angle=-s*Math.PI/2;
   panel(x,3.61,z,w,h,new T.MeshBasicMaterial({map:t}),angle);
   panel(x,3.61-h/2-.52,z,1.68,.21,new T.MeshBasicMaterial({map:sign(label)}),angle);
   for(const side of [-1,1])for(const [d,r,c] of [[.04,.07,0xf9dca5],[.15,.18,0xa57330],[.26,.05,0xe4b768]]){
    const u=side*(w/2+d);
    gilt.box(x+(s?0:u),3.61,z+(s?u:0),s?r*1.72:r,h+2*d,s?r:r*1.72,c);
    gilt.box(x,3.61+side*(h/2+d),z,s?r*1.72:w+2*d,r,s?w+2*d:r*1.72,c);
   }
  }));
  for(const x of [-3,3]){
   wood.box(x,.45,3,1,.24,3.3,0x55352d);blocks.push({x,z:3,w:1,d:3.3});
   for(const u of [-.38,.38])for(const z of [1.6,4.4])wood.box(x+u,.21,z,.14,.42,.14,oak);
  }
 }else{
  for(const x of [-4,0,4]){
   const daylight=new T.MeshBasicMaterial({name:'Window daylight',color:0xb4c0cc});
   panel(x,2.63,-11.7,2.91,5.22,daylight);
   for(const i of [-1.5,0,1.5])wood.box(x+i,2.63,-11.57,.135,5.26,.21,oak);
   for(let i=1;i<7;i++)wood.box(x,.74*i,-11.56,3,.069,.12,oak);
   wood.box(x,.42,-11.58,3,.86,.18,oak);
   box(x,5.36,-11.64,3.45,.24,.68,ivory);
  }
  panel(0,5.84,-11.54,4.24,.49,new T.MeshBasicMaterial({map:sign('S O M E R S E T   H O U S E')}));
 }
 const titles=['Holbein   ·   The Ambassadors','Van Eyck   ·   The Arnolfini Portrait','The Wilton Diptych','Botticelli   ·   Venus and Mars','Seurat   ·   Bathers at Asnières','Van Gogh   ·   Sunflowers','Stubbs   ·   Whistlejacket','Canaletto   ·   A Regatta on the Grand Canal'];
 const paintings=gallery?await Promise.all(titles.map((_,i)=>loader.loadAsync('./assets/interiors/collection/exhibit'+i+'.webp'))):[];
 for(const s of [-1,1]){
  const cx=s*15.1,plaster=gallery?(s<0?0x364c45:0x384458):0xe6d6be;
  panel(cx,0,0,14.2,24,base,0,-Math.PI/2);
  box(cx,8.2,0,14.2,.34,24,ivory);
  box(s*22.24,4,0,.28,8,24,plaster);
  for(const x of [s*8.28,s*22])for(const z of [-9.1,-6.2,-3.3,-.4,5.6,8.5]){

   wood.box(x,.54,z,.2,1.06,2.88,oak);
   wood.box(x+(Math.abs(x)<10?s:-s)*.102,.58,z,.045,.64,2.45,0x73523c);
  }
  for(const z of [-11.78,11.78])for(const j of [-2,-1,0,1,2]){
   wood.box(cx+2.74*j,.58,z,2.68,.83,.22,oak);
   wood.box(cx+2.74*j,.58,z*.99,2.46,.64,.061,0x79583b);
  }
  for(const j of [-1,1]){
    const z=j*4.5;
    const shaft=new T.PointLight(0xffe6bb,gallery?22:35,13);
    shaft.position.set(cx,5.95,z);scene.add(shaft);
  }
  for(const a of [-1,1])box(cx,4,12.1*a,14.2,8,.23,plaster);
  for(const [h,w,d,c] of [[.19,.38,.25,oak],[1.05,.14,.32,gold],[6.48,.33,.4,ivory],[6.8,.08,.53,gold],[7.12,.31,.76,ivory],[7.47,.33,.96,ivory]]){
   wood.box(s*(22.11-d/2),h,0,d,w,24,c);
   for(const a of [-1,1])wood.box(cx,h,a*(12-d/2),14.2,w,d,c);
  }
  for(let j=-2;j<=2;j++){
   const z=j*4.65;
   for(let i=-1;i<=1;i++){
    panel(cx+i*3.92,7.935,z,3.62,4.15,gallery&&i===0?light:new T.MeshStandardMaterial({color:0xa9997a}),0,Math.PI/2);
    gilt.box(cx+i*3.92,7.85,z+2.13,3.85,.13,.105,gold);
    box(cx+i*3.92+1.93,7.76,z,.19,.44,4.68,ivory);
   }
   if(j!==0){
    for(const x of [s*8.42,s*21.9]){
     if(Math.abs(x)>20&&gallery)continue;
     box(x,3.32,z,.37,6.44,.6,ivory);
     box(x,.29,z,.51,.58,.79,ivory);
     for(const y of [.63,6.22])box(x,y,z,.59,.33,.86,ivory);
    }
   }
  }
  if(gallery){
   for(let j=0;j<4;j++){
    const idx=(s>0?4:0)+j,t=paintings[idx];t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;
    const w=Math.min(5.3,3.86*t.image.width/t.image.height),h=w*t.image.height/t.image.width;
    const side=j>=2,z=side?(j===2?-5.5:5.5):j===0?-11.58:11.58,x=side?s*21.67:cx,yaw=side?-s*Math.PI/2:j===0?0:Math.PI;
    panel(x,3.68,z,w,h,new T.MeshBasicMaterial({map:t}),yaw);
    panel(x,3.68-h/2-.48,z,2,.25,new T.MeshBasicMaterial({map:sign(titles[idx])}),yaw);
    for(const a of [-1,1])for(const [d,r,c] of [[.035,.067,0xffe7b1],[.12,.119,0x996532],[.21,.067,0xeec578],[.262,.04,0x593720]]){
     gilt.box(x+(side?0:a*(w/2+d)),3.68,z+(side?a*(w/2+d):0),r,h+2*d,r*1.94,c,0,yaw);
     gilt.box(x,3.68+a*(h/2+d),z,w+2*d,r,r*1.94,c,0,yaw);
    }
   }
   for(const z of [-4,4]){
    wood.box(cx,.48,z,1,.18,3.45,0x692f23);blocks.push({x:cx,z,w:1,d:3.45});
    for(const u of [-1.46,1.46])wood.box(cx,.21,z+u,.83,.43,.16,oak);
   }
  }else{
   for(let i=-2;i<=2;i++){
    const x=cx+2.62*i;
    panel(x,3.31,-11.7,1.9,4.44,new T.MeshBasicMaterial({name:'Window daylight',color:0xbcd8df}));
    for(const u of [-1,-.33,.33,1])wood.box(x+u,3.3,-11.61,.067,4.5,.13,oak);
    for(let j=0;j<=6;j++)wood.box(x,1.1+.74*j,-11.61,2.04,.066,.14,oak);
    box(x,5.71,-11.61,2.46,.21,.64,ivory);
    for(const a of [-1,1])gilt.box(x+a,3.52,11.73,.054,4.15,.09,gold);
    for(const y of [1.47,5.57])gilt.box(x,y,11.73,2.06,.055,.09,gold);
   }
   for(const z of [-6,0,6]){
    const lower=[[.42,0],[.42,.24],[.32,.41],[.26,5.94],[.4,6.31],[.48,6.43],[.48,7.18]];
    for(const u of [-4.13,4.13]){
     masonry.turn(cx+u,0,z,lower,ivory,24);blocks.push({x:cx+u,z,w:.88,d:.88});
    }
    box(cx,7.49,z,14,.82,.63,ivory);
    gilt.turn(cx,4.65,z,[[.09,0],[.25,.22],[.58,.32],[.56,.4],[.36,.61],[.04,.98],[.04,2.46]],gold);
    for(let a=0;a<8;a++){
     const u=cx+.52*Math.sin(a*Math.PI/4),v=z+.52*Math.cos(a*Math.PI/4);
     gilt.box(u,5.14,v,.065,.31,.065,gold);panel(u,5.34,v,.094,.21,light);
    }
   }
  }
 }
 wood.box(0,1.52,11.82,2.5,3.05,.34,oak);
 // Contact shading in room coordinates. Keep the central sightline open.
 const prior=base.onBeforeCompile;
 base.onBeforeCompile=function(s,r){
  prior.call(this,s,r);
  s.vertexShader='varying vec2 floorXZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloorXZ=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader='varying vec2 floorXZ;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {vec2 p=vec2(abs(floorXZ.x),floorXZ.y);
   float edge=min(12.-abs(p.y),22.-p.x);
   edge=min(edge,max(abs(p.x-8.),1.47-abs(p.y-2.5)));
   float foot=${gallery?'min(length(max(abs(vec2(p.x-3.,p.y-3.))-vec2(.45,1.49),vec2(0.))),length(max(abs(vec2(p.x-15.1,abs(p.y)-4.))-vec2(.49,1.6),vec2(0.))))':'min(length(vec2(p.x-4.64,mod(p.y+2.5,5.)-2.5)),length(vec2(abs(p.x-15.1)-4.13,mod(p.y+3.,6.)-3.)))-.43'};
   diffuseColor.rgb*=.36+.64*smoothstep(0.,1.55,min(foot,edge));
   diffuseColor.rgb*=.81+.19*smoothstep(0.,3.4,edge);}
  `);
 };
 base.customProgramCacheKey=()=>gallery?'collection-wood':'seamens-marble';
 masonry.finish('Plasterwork');wood.finish('Joinery');gilt.finish('Gilt and brass');
 blocks.push({x:0,z:-3.9,w:.66,d:.64});
 return {scene,blocks,entry:{x:0,y:1.65,z:7,yaw:0},exit:{x:0,z:11.48,radius:2.32},bounds:{minX:-21.44,maxX:21.44,minZ:-11.53,maxZ:11.61},
  npcPosition:{x:0,z:-3.9},talkPosition:{x:0,z:-2.61},detailState:'ready',updateLighting(alt){sky.intensity=.68+.43*T.MathUtils.smoothstep(alt,-6,20)}};
}
