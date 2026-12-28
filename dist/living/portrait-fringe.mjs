import * as T from 'three';
// Swept locks in the rest space of the existing ponytail; reuse its joint transform.
const cache=new Map();
export function sweep(model,role){
 if(!['nora','mara'].includes(role))return;
 let hair;model.traverse(o=>{if(o.isSkinnedMesh&&o.material.name?.includes('ponytail'))hair=o;});
 const head=model.getObjectByName('head'),i=hair?.skeleton.bones.indexOf(head);
 if(!head||i==null||i<0)return;
 if(!cache.has(role)){
  const positions=[],colours=[],index=[],nora=role==='nora',sign=nora?1:-1;
  const pigment=new T.Color(nora?0x503324:0x67432b);
  function band(path,width,tint){
   const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x*sign,y,z)));
   const first=positions.length/3;
   for(let i=0;i<=20;i++){
    const t=i/20,v=curve.getPoint(t),tan=curve.getTangent(t);
    const axis=new T.Vector3(-tan.y,tan.x,0).normalize();
    const w=width*(.04+Math.pow(Math.sin(Math.PI*t),.52));
    for(let k=-1;k<=1;k++){
     const p=v.clone().addScaledVector(axis,w*k);
     p.z+=w*(1-k*k)*.47;positions.push(...p.toArray());
     const light=tint*(.61+.33*(1-k*k)+.27*Math.sin(6*t));
     colours.push(pigment.r*light,pigment.g*light,pigment.b*light);
    }
    if(i)for(let k=0;k<2;k++){
     const a=first+(i-1)*3+k;index.push(a,a+1,a+3,a+1,a+4,a+3);
    }
   }
  }
  for(let j=0;j<64;j++){
   const f=j/63,h=Math.sin(j*47.7)*.0011,b=.87+.49*Math.cos(j*1.831);
   band([[-.038,1.646+.009*f,.096],[-.026,1.621+.032*f,.14-.017*f+h],[.021,1.599+.041*f,.15-.022*f+h],[.058,1.59+.041*f,.134-.012*f+h],[.078,1.57+.037*f,.105+h],[.083,1.547+.038*f,.066]],.0023,b);
   band([[-.022,1.651,.091],[-.041,1.616+.036*f,.136-.029*f+h],[-.066,1.599+.029*f,.116+h],[-.08,1.568+.03*f,.094],[-.079,1.552,.061]],.0023,b);
  }
  for(const s of [-1,1])for(let j=0;j<18;j++){
   const f=j/18,x=s*(.078+f*.007);
   band([[s*.061,1.62,.095],[x,1.576,.103-f*.012],[x*1.06,1.54,.097-f*.015],[x*.99,1.521,.105-f*.018],[x,1.493+.038*f,.102-f*.019]],.00085,.76+.43*Math.sin(j*4));
  }
  for(let j=0;j<13;j++){
   const f=j/13,d=.006*Math.sin(j*1.9);
   band([[-.032,1.636,.124],[-.02,1.618+d,.146],[.012,1.598+d,.15],[.042,1.59+d,.145],[.065,1.583+d-f*.009,.123]],.00038,.86+f*.46);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.setIndex(index);g.computeVertexNormals();
  g.applyMatrix4(new T.Matrix4().multiplyMatrices(hair.skeleton.boneInverses[i],hair.bindMatrix));
  cache.set(role,new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.66,envMapIntensity:.28})));
 }
 const fringe=cache.get(role).clone();fringe.name='Swept hair / '+role;head.add(fringe);
}
