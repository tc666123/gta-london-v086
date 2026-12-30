import * as T from 'three';
import {craft,ashlar} from './civic.mjs?v=0955b';
const PI=Math.PI,tau=PI*2;
export function greatCourt(){
 const scene=new T.Scene(),blocks=[],stone=0xeee4d1,edge=0xfff9ed,shade=0xb6a791,brass=0xc49a62,oak=0x553327,glass=0x30434b;
 function inscription(title,x,y,z,w,h,yaw=0){
  const c=document.createElement('canvas');c.width=1536;c.height=162;
  const ctx=c.getContext('2d');ctx.font='64px Georgia';ctx.textAlign='center';ctx.fillStyle='#302f2c';ctx.fillText(title,768,101,1500);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  p.rotation.y=yaw;p.position.set(x,y,z);scene.add(p);
 }
 inscription('R E A D I N G   R O O M',0,5.65,19.58,12,1.24);
 inscription('1    ·    E N L I G H T E N M E N T',35.11,6.29,0,8,.86,-PI/2);
 inscription('4    ·    E G Y P T I A N    S C U L P T U R E',-35.11,6.29,0,9,.96,PI/2);
 const sky=new T.HemisphereLight(0xf3faff,0xffebcd,1.48),key=new T.DirectionalLight(0xfff6df,1.45);
 key.position.set(-29,43,19);scene.add(key,sky);scene.background=new T.Color(0xbfd8ec);
 const k=craft(scene,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.78,...ashlar()}));
 const trim=craft(scene,new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.22,side:T.DoubleSide}));
 const {box,turn,part}=k,solid=(x,z,w,d)=>blocks.push({x,z,w,d});
 // Elliptical rise between the circular drum and four straight perimeter cornices.
 const grid=[],bars=[],n=80,m=18;
 for(let i=0;i<n;i++){
  const side=Math.floor(i/20),u=i%20/10-1;
  const x=[u,1,-u,-1][side]*36,z=[-1,u,1,-u][side]*46,a=Math.atan2(z,x);
  const row=[];grid.push(row);
  for(let j=0;j<=m;j++){
   const t=j/m,b=a+(j%2)*.032*Math.sin(t*PI);
   row.push(new T.Vector3((1-t)*19.4*Math.cos(b)+t*x,21.8-7.4*t+3.95*Math.sin(PI*t),(1-t)*19.4*Math.sin(b)+t*z));
  }
 }
 const panes=[];
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const a=grid[i][j],b=grid[(i+1)%n][j],c=grid[(i+1)%n][j+1],d=grid[i][j+1];
  bars.push([a,b],[a,d],j%2?[b,d]:[a,c]);
  for(const v of j%2?[a,b,d,b,c,d]:[a,b,c,a,c,d])panes.push(...v.toArray());
 }
 const lattice=new T.InstancedMesh(new T.CylinderGeometry(.061,.061,1,5),new T.MeshStandardMaterial({color:0xc6ccd0,roughness:.53}),bars.length);
 const rod=new T.Object3D(),up=new T.Vector3(0,1,0);
 bars.forEach(([a,b],i)=>{rod.position.lerpVectors(a,b,.5);rod.scale.y=a.distanceTo(b);rod.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());rod.updateMatrix();lattice.setMatrixAt(i,rod.matrix)});
 const roof=new T.BufferGeometry();roof.setAttribute('position',new T.Float32BufferAttribute(panes,3));roof.computeVertexNormals();
 const light=new T.MeshBasicMaterial({color:0xd5edff,side:T.DoubleSide});
 light.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 latticeP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlatticeP=position;');
  s.fragmentShader='varying vec3 latticeP;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float q=smoothstep(-40.,30.,latticeP.z-latticeP.x);
   diffuseColor.rgb*=mix(vec3(.34,.58,.8),vec3(1.7,1.7,1.45),q)*(.76+.32*smoothstep(14.,21.,latticeP.y));`);
 };
 scene.add(lattice,new T.Mesh(roof,light));
 // Soft skylight projection and contact darkening, without a per-frame shadow atlas.
 const floor=new T.MeshStandardMaterial({color:0xe9dfce,roughness:.53,...ashlar()});
 floor.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 court;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncourt=position.xy;');
  s.fragmentShader='varying vec2 court;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 h=abs(court);float wall=min(36.-h.x,46.-h.y);
   vec2 cell=abs(fract(court*vec2(.8,1.6)+.5)-.5);
   float line=smoothstep(.0,.018+fwidth(cell.x),min(cell.x,cell.y));
   float bounce=smoothstep(0.,4.,min(wall,length(court)-19.3));
   vec2 p=court+vec2(-8.,10.);
   float sun=smoothstep(20.,22.,length(p))*smoothstep(0.,2.,min(35.-abs(p.x),45.-abs(p.y)));
   vec3 beam=abs(fract(vec3(p.x*.28,p.y*.31+p.x*.14,p.y*.31-p.x*.14)+.5)-.5);
   diffuseColor.rgb*=(.89+.11*line)*(.58+.31*bounce+sun*(.16+.19*smoothstep(.0,.058,min(beam.x,min(beam.y,beam.z)))));
  `);
 };
 const paving=new T.Mesh(new T.PlaneGeometry(72,92),floor);paving.rotation.x=-PI/2;scene.add(paving);
 turn(0,0,0,[[19.68,0],[19.68,.36],[19.43,.45],[19.43,20.9],[19.61,21],[19.61,22],[0,22]],stone,144);
 for(let j=1;j<32;j++)trim.part(new T.TorusGeometry(19.43,.018,4,144),0,j*.663,0,shade,0,0,PI/2);
 for(let j=-21;j<=21;j++){const w=Math.sqrt(Math.max(0,19.68**2-Math.max(0,Math.abs(j*.9)-.45)**2));solid(0,j*.9,w*2,.91)}
 for(const s of [-1,1]){
  for(let j=0;j<62;j++){
   const a=s*(.35+j*.022);
   trim.box(23.08*Math.sin(a),1.35+.154*j,23.08*Math.cos(a),.548,.049,.08,glass,s*Math.atan2(.154,.022*23.08),a);
   if(j%4===0)trim.box(23.08*Math.sin(a),1.245+.154*j,23.08*Math.cos(a),.035,.25,.043,glass,0,a);
  }
  for(let i=0;i<62;i++){
   const a=s*(.35+i*.022),x=21.42*Math.sin(a),z=21.42*Math.cos(a),h=i*.154;
   box(x,h*.5+.08,z,.544,h+.16,3.54,stone,0,a);
   box(23.08*Math.sin(a),h*.5+.59,23.08*Math.cos(a),.54,h+1.18,.25,stone,0,a);
   trim.box(23.08*Math.sin(a),h+1.2,23.08*Math.cos(a),.56,.062,.29,shade,0,a);
   if(i%2===0)solid(x,z,4.06,4.06);
  }
  {
   box(0,2.25,19.5*s,10,4.5,.35,glass);
   for(let i=-4;i<=4;i++)trim.box(i*1.18,2.26,19.7*s,.086,4.54,.12,brass);
   for(const y of [.14,3.28,4.52])trim.box(0,y,19.68*s,10,.11,.14,brass);
  }
  for(const j of [-1,1]){
   box(j*20,7.2,46*s,32,14.4,.56,stone);
   box(j*36,7.2,s*24.5,.56,14.4,43,stone);solid(j*36,s*24.5,1.12,43);
  }
  for(let i=-3;i<=3;i++){
   const x=i*1.07;
   trim.box(x,2.32,s*45.76,.073,4.66,.16,brass);
  }
  box(0,9.5,s*46,8,9.8,.56,stone);box(0,2.3,s*46,8,4.6,.32,glass);
  box(s*36,9.55,0,.57,9.7,6,stone);
  for(const axis of [0,1]){
   const wall=(x,y,w,h,d,c,off)=>axis?box(s*(36-off),y,x,d,h,w,c):box(x,y,s*(46-off),w,h,d,c);
   const n=axis?10:8;
   for(let j=-n;j<=n;j++){
    const x=j*4.32;
    wall(x,9.23,2.37,4.55,.23,shade,.34);wall(x,9.23,2.06,4.18,.18,glass,.48);
    for(let u=-2;u<=2;u++)wall(x+u*.47,9.23,.047,4.23,.07,stone,.59);
    for(let i=-3;i<=3;i++)wall(x,9.23+i*.62,2.15,.047,.068,stone,.59);
    for(const h of [7,11.46])wall(x,h,2.69,.16,.56,edge,.48);
    if(Math.abs(j)>1){wall(x,2.42,2.5,4.84,.24,shade,.34);wall(x,2.35,2.13,4.7,.18,glass,.48);wall(x,4.86,2.91,.25,.53,edge,.58)}
   }
   for(const h of [5.22,5.72,12.12,13.38,14.16])wall(0,h,axis?92:72,.25,.78,edge,.47);
  }
  const x=s*42;
  box(x,-.1,0,12,.2,63,s>0?0x946448:shade);box(x,10,0,12,.3,63,stone);
  box(s*48,5,0,.5,10,63,stone);
  for(const end of [-1,1])box(x,5,31.5*end,12,10,.4,stone);
  solid(s*42,39,12,16);solid(s*42,-39,12,16);
  for(let j=-5;j<=5;j++){
   const z=j*5.55;
   box(x,9.5,z,12,.58,.53,edge);if(j<5){box(x,9.78,z+2.63,5,.1,4.3,edge);
   const pane=new T.Mesh(new T.PlaneGeometry(4.86,4.21),new T.MeshBasicMaterial({color:0xfff8dd}));
   pane.position.set(x,9.7,z+2.72);pane.rotation.x=PI/2;scene.add(pane)}
   for(const q of [-1,1]){
    const u=x+q*5.07;
    turn(u,0,z,[[.56,0],[.56,.42],[.43,.51],[.34,8.17],[.54,8.54],[.54,9.33]],stone,16);solid(u,z,1.14,1.14);
    if(Math.abs(j)>0||q===s){
     if(s>0){
      box(u+q*.44,4,z,1,8,5.44,oak);solid(u,z,1.51,5.46);
      for(let a=0;a<12;a++){
       box(u-q*.15,.53+a*.61,z,.24,.1,5.44,0x855738);
       for(let t=0;t<8;t++)box(u-q*.07,.82+a*.61,z-2.24+t*.64,.16,.46,.612,[0x703b30,0x765733,0x4b4530,0x3a4643][(a+t+j+8)%4]);
      }
     }else box(u+q*.55,4,z,.19,8,5.4,shade);
    }
   }
   if(j%2!==0){
    const u=x+(j>0?.56:-.56);
    solid(u,z,2.2,2.2);box(u,.49,z,2.2,.98,2.2,s>0?oak:shade);
    if(s>0){
     trim.turn(u,.98,z,[[.57,0],[.57,.12],[.28,.19],[.31,.41],[.58,.62],[.63,.97],[.27,1.35],[.27,1.56],[.38,1.6],[.38,1.68],[.26,1.68],[.24,1.13]],brass,32);
     for(const d of [-1,1])trim.part(new T.TorusGeometry(.32,.043,6,24),u+d*.49,2.12,z,brass);
    }else{
     const profile=new T.LatheGeometry([[0,0],[.97,0],[1,.34],[.79,.47],[.87,1.4],[.65,2.38],[.64,3.24],[.92,3.43],[1.02,3.78],[0,3.78]].map(([x,y])=>new T.Vector2(x,y)),24);
     part(profile,u,.98,z,0x94735a);
     for(let a=0;a<18;a++){
      const angle=tau*a/18;
      trim.box(u+.712*Math.sin(angle),3.29,z+.712*Math.cos(angle),.049,1.92,.049,0x473530,0,angle);
     }
     for(let t=0;t<5;t++)turn(u,4.2+t*.095,z,[[.65+t*.09,0],[.74+t*.09,.072]],0x795640,24);
    }
   }
  }
 }
 solid(0,32,.75,.76);
 k.finish('Great Court · limestone, gallery fronts and stairs');trim.finish('Great Court · joinery');
 return {scene,blocks,bounds:{minX:-47.4,maxX:47.4,minZ:-45.24,maxZ:45.24},entry:{x:0,y:1.65,z:42,yaw:0},exit:{x:0,z:45,radius:2.6},npcPosition:{x:0,z:32},talkPosition:{x:0,z:33},detailState:'ready',updateLighting(alt){const a=T.MathUtils.smoothstep(alt,-9,24);sky.intensity=.74+.66*a;key.intensity=.32+a*1.36;light.color.setHex(0x324860).lerp(new T.Color(0xd5edff),a)}};
}
