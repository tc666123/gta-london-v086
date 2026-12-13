import * as T from 'three';

// All dimensions in metres. Only fixed props go into batchRoomStatic.
// No per-frame geometry, new lighting passes or remotely loaded props.
export function fitEmber(room,group,{metal,dark,ceramic,cupGeo,handleGeo,joinery}){
  const stoneware=new T.MeshStandardMaterial({color:0x355151,roughness:.38});
  const amber=new T.MeshStandardMaterial({color:0x753a1c,roughness:.22,envMapIntensity:.75});
  const linen=new T.MeshStandardMaterial({color:0xd7c6a4,roughness:.89});
  const bulb=new T.MeshStandardMaterial({color:0xffedca,emissive:0xffca73,emissiveIntensity:1,roughness:.27});
  const coffee=new T.MeshStandardMaterial({color:0x60321c,roughness:.28});
  const lathe=(pts,n=16)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n);
  function add(geo,mat,x,y,z){
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);
    o.castShadow=o.receiveShadow=mat!==bulb;group.add(o);return o;
  }
  const box=(w,h,d,x,y,z,mat)=>add(new T.BoxGeometry(w,h,d),mat,x,y,z);
  const disc=(r,h,x,y,z,mat)=>add(new T.CylinderGeometry(r,r,h,20),mat,x,y,z);

  // The original cone lamps had no shade interiors or bulbs. Reuse their lights
  // and pendants, replacing only the fixtures and old solid tabletop mugs.
  for(const o of [...room.scene.children]){
    if(!o.isMesh)continue;
    const {type,parameters:p}=o.geometry;
    if(type==='ConeGeometry'&&p.radius===.35||
       type==='CylinderGeometry'&&p.radiusTop===.05&&o.position.y===.81||
       type==='BoxGeometry'&&p.width===1.2&&p.height===.045&&o.position.y===3.48)o.removeFromParent();
  }
  const shade=lathe([[.319,0],[.326,.022],[.304,.026],[.282,.104],[.23,.178],[.153,.229],[.069,.251],[.056,.293],[.01,.293]],36);
  const diffuser=lathe([[.292,.024],[.269,.101],[.219,.168],[.144,.221],[.061,.243],[.01,.243]].reverse(),32);
  const opal=lathe([[.005,-.076],[.045,-.058],[.064,-.017],[.065,.009],[.044,.048],[.026,.097],[.006,.1]],20);
  // A shallow opaline bowl gives the ceiling fill a visible source.
  disc(.083,.112,0,3.545,1,metal);
  disc(.017,.173,0,3.428,1,dark);
  disc(.284,.033,0,3.341,1,metal);
  add(lathe([[.001,0],[.103,.012],[.191,.048],[.25,.094],[.266,.136]],32),bulb,0,3.196,1);
  for(const x of [-2.6,2.6]){
    add(shade,metal,x,2.603,.8);add(diffuser,ceramic,x,2.603,.8);
    add(opal,bulb,x,2.646,.8);disc(.032,.097,x,2.785,.8,dark);
    disc(.075,.062,x,3.57,.8,metal);
  }
  for(const x of [-1.3,0,1.3]){
    disc(.192,.035,x,.018,-1.55,dark);
    const foot=add(new T.TorusGeometry(.16,.012,6,24),metal,x,.283,-1.55);foot.rotation.x=Math.PI/2;
    box(.315,.017,.016,x,.283,-1.55,metal);
  }

  // Keep cups on their own shelf. A uniform grid straddled the gaps between
  // the three cabinets and left mugs suspended in the air beside the dividers.
  const tin=lathe([[.078,0],[.084,.012],[.084,.212],[.079,.228],[.065,.236],[.065,.25]],14);
  const bottle=lathe([[.04,0],[.049,.018],[.049,.193],[.044,.209],[.02,.236],[.017,.29],[.019,.305]],14);
  const label=new T.CylinderGeometry(.085,.085,.096,14,1,true);
  const lid=lathe([[.084,0],[.085,.018],[.072,.024],[.025,.024],[.018,.038],[.002,.038]],14);
  const cup=(x,y,z,mat)=>{
    add(cupGeo,mat,x,y,z);add(handleGeo,mat,x+.049,y+.046,z);
  };
  for(const [i,cx] of [-2.5,0,2.5].entries()){
    for(const y of [1.82,2.49])box(2.05,.014,.023,cx,y,-5.402,bulb);
    for(let k=0;k<5;k++){
      const x=cx-.839+.218*k,y=1.208;
      add(tin,(i+k)%3?stoneware:amber,x,y,-5.508);
      add(label,linen,x,y+.111,-5.508);add(lid,metal,x,y+.234,-5.508);
      const bx=cx+.224+.169*k,by=1.878;
      add(bottle,k%3?amber:stoneware,bx,by,-5.495);
      disc(.022,.031,bx,by+.306,-5.495,metal);
      disc(.05,.072,bx,by+.115,-5.495,linen);
    }
    for(let k=0;k<4;k++){
      const x=cx+.24+.197*k;
      cup(x,1.208,-5.51,ceramic);cup(cx-.875+.182*k,1.878,-5.516,k%2?ceramic:stoneware);
      if(i!==1)cup(cx-.77+.21*k,2.548,-5.516,ceramic);
    }
    for(let j=0;j<3;j++){
      box(.56,.025,.28,cx+.579,2.561+j*.026,-5.51,j%2?stoneware:ceramic);
    }
  }

  const plate=lathe([[.001,.001],[.057,.001],[.079,.006],[.097,.016],[.096,.022],[.068,.011],[.001,.009]],24);
  for(const [x,z] of [[-2.7,0],[2.7,0],[-2.7,2.6],[2.7,2.6]]){
    const cx=x+.096,cz=z+(x>0?.12:-.12);
    add(plate,ceramic,cx,.751,cz);cup(cx,.76,cz,ceramic);disc(.039,.0015,cx,.839,cz,coffee);
    disc(.0397,.001,cx,.84,cz,linen).scale.set(.79,1,.79);
    const paper=box(.14,.004,.205,x-.124,.753,z+.02,linen);paper.rotation.y=x*.08;
    const spoon=box(.01,.003,.137,x-.114,.758,z+.019,metal);spoon.rotation.y=x*.08;
    disc(.016,.004,x-.114+.061*Math.sin(x*.08),.759,z+.019+.061*Math.cos(x*.08),metal);
  }

  // Nora's rangefinder, film canisters and leather-bound contact book are
  // counter dressing, clear of the existing conversation position.
  const cx=-.888,cz=-2.543;
  box(.244,.024,.177,cx,1.145,cz,joinery);
  box(.224,.013,.173,cx,1.146,cz+.005,linen);
  box(.154,.083,.068,cx,1.201,cz,dark);
  box(.157,.018,.071,cx,1.247,cz,metal);
  for(const [r,d,offset,mat] of [[.041,.039,.047,metal],[.036,.049,.068,dark],[.038,.009,.093,metal],[.029,.006,.101,stoneware]]){
    disc(r,d,cx,1.202,cz+offset,mat).rotation.x=Math.PI/2;
  }
  disc(.016,.014,cx-.056,1.263,cz,metal);
  box(.034,.018,.014,cx+.045,1.245,cz+.034,dark);
  for(const offset of [-.16,-.203]){
    disc(.016,.057,cx+offset,1.162,cz,dark);disc(.0165,.037,cx+offset,1.162,cz,metal);
  }
  for(const x of [-1.73,-1.51,-1.29]){
    add(tin,stoneware,x,1.133,-2.699);add(lid,metal,x,1.367,-2.699);
    add(label,linen,x,1.244,-2.699);
  }
  // Rehang the café's own hand-lettered drinks board above the coffee cart.
  const menu=room.dressing?.find(o=>o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters.width===2.3);
  if(menu){
    menu.position.set(-4.68,2.34,-4.03);
    box(.063,1.374,2.38,-4.716,2.34,-4.03,joinery);
    group.add(menu);
  }
  // Keep the existing scanned cart and display furniture solid at floor level.
  room.blocks.push({x:-3.75,z:-3.85,w:1.22,d:.83});
  return group;
}
