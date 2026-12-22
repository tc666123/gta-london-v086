import * as T from 'three';

// A shared finish for the opaque relief. Three sign bits in the linear
// instance tint select limestone, metal and lit lenses. No extra draw per
// material, no reflected copies of all of the window glass.
export function frontageMaterial(stone,night){
  const mat=new T.MeshStandardMaterial({roughness:.84});
  mat.name='Street masonry, joinery and cast metal';
  if(!stone?.diff){
    mat.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvColor.xyz=abs(vColor.xyz);');
    };
    return mat;
  }
  mat.onBeforeCompile=shader=>{
    shader.uniforms.frontStone={value:stone.diff};
    shader.uniforms.frontNight=night;
    shader.vertexShader='varying vec3 vFinish; varying vec2 vFaceUV;\n'+shader.vertexShader
      .replace('#include <color_vertex>',`#include <color_vertex>
        vFinish=1.-step(vec3(0.),instanceColor);
        vColor.xyz=abs(vColor.xyz);
        vec3 pt=(instanceMatrix*vec4(position,1.)).xyz;
        vec2 along=normalize(instanceMatrix[0].xz+vec2(.000001));
        vec2 right=vec2(-along.y,along.x);
        vFaceUV=vec2(abs(normal.x)>.5?dot(pt.xz,right):dot(pt.xz,along),
                     abs(normal.y)>.5?dot(pt.xz,right):pt.y)*.49;
        vColor.xyz*=mix(.68,1.,smoothstep(.0,.71,pt.y))*mix(.77,1.,step(-.5,normal.y));
      `);
    shader.fragmentShader='varying vec3 vFinish; varying vec2 vFaceUV; uniform sampler2D frontStone; uniform float frontNight;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 grain=texture2D(frontStone,vFaceUV).rgb;
        diffuseColor.rgb*=mix(vec3(1.),.36+.91*grain,vFinish.x);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(.64+.21*grain.r,.39,vFinish.y);`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        metalnessFactor=.63*vFinish.y;`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance+=vFinish.z*diffuseColor.rgb*(.47+frontNight*2.12);`);
  };
  mat.customProgramCacheKey=()=> 'street-relief-0950';
  return mat;
}

// Only the identified university frontage has lettering. The actual
// enterable shops retain their own labels and wayfinding in interiors.mjs.
export function signageMaterial(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=1024;c.height=256;
  const g=c.getContext('2d');
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#b4122b';g.fillRect(0,0,256,256);
  g.fillStyle='#fff9eb';g.font='bold 56px Georgia';g.fillText('KING’S',128,79);
  g.font='49px Georgia';g.fillText('College',128,132);
  g.font='34px Georgia';g.fillText('LONDON',128,184);
  g.fillStyle='#282b2c';g.fillRect(256,0,768,256);
  g.fillStyle='#f8f2e7';g.font='54px Georgia';g.fillText('King’s College London',640,66);
  g.fillStyle='#b4122b';g.fillRect(256,128,768,128);
  g.fillStyle='#fffafa';g.font='bold 39px Arial';g.fillText('S T R A N D    B U I L D I N G',640,194);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const material=new T.MeshStandardMaterial({map,roughness:.71,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.16});
  material.name='Strand Building entrance lettering';
  return material;
}

const swatches=new Map();
const stone=1,metal=2,lens=3;
export const finishes={stone,metal,lens};
function pigment(rgb,kind){
  const key=rgb*4+kind;
  let c=swatches.get(key);
  if(!c){
    const v=new T.Color(rgb);
    c=[kind===stone?-v.r:v.r,kind===metal?-v.g:v.g,kind===lens?-v.b:v.b];
    swatches.set(key,c);
  }
  return c;
}

// One instanced mesh per spatial tile plus one optional atlas draw. The
// edge orientation can be reversed by OSM winding. Use a right-handed local
// basis for each instance, so normals and lettering always face the pavement.
export function frontageBatch(){
  const transforms=[],colors=[],vertices=[],uv=[],idx=[];
  let windows=0;
  function frame(e,f){
    const {nx,nz}=e,tx=(e.c[0]-e.a[0])/e.L,tz=(e.c[1]-e.a[1])/e.L;
    const dir=tx*nz-tz*nx>0?1:-1;
    const ox=e.a[0]+nx*f.jit,oz=e.a[1]+nz*f.jit;
    function piece(u,y,w,h,d,rgb,kind=stone,off=d*.5,angle=0){
      const cs=Math.cos(angle),sn=Math.sin(angle)*dir;
      transforms.push(nz*w*cs,w*sn,-nx*w*cs,0,
                     -nz*h*sn,h*cs,nx*h*sn,0,
                      nx*d,0,nz*d,0,
                      ox+tx*u+nx*off,y,oz+tz*u+nz*off,1);
      const c=pigment(rgb,kind);colors.push(c[0],c[1],c[2]);
    }
    function sign(u,y,w,h,off,id){
      const i=vertices.length/3;
      const x=ox+tx*u+nx*off,z=oz+tz*u+nz*off;
      const [sx,sy,sw,sh]=id===0?[0,0,256,256]:[256,(id-1)*128,768,128];
      for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
        vertices.push(x+(a-.5)*nz*w,y+(b-.5)*h,z-(a-.5)*nx*w);
        uv.push((sx+4+a*(sw-8))/1024,1-(sy+4+(1-b)*(sh-8))/256);
      }
      idx.push(i,i+1,i+2,i,i+2,i+3);
    }
    return {piece,sign,dir,window:()=>windows++};
  }
  function build(cube,material,lettering,bounds){
    const group=new T.Group();
    group.name='Street-facing relief';
    if(transforms.length){
      const mesh=new T.InstancedMesh(cube,material,transforms.length/16);
      mesh.instanceMatrix.array.set(transforms);
      // These buffers are streamed in/out by tile. Keep them out of the
      // app's citywide per-instance camera/shadow compaction pass.
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors),3);
      mesh.name='Window reveals and grounded street entrances';
      mesh.castShadow=mesh.receiveShadow=true;if(bounds)mesh.boundingSphere=bounds;else mesh.computeBoundingSphere();group.add(mesh);
    }
    if(vertices.length&&lettering){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(idx);geo.computeVertexNormals();
      const labels=new T.Mesh(geo,lettering);
      labels.name='Strand Building plaques';labels.receiveShadow=true;group.add(labels);
    }
    group.userData.windows=windows;
    group.userData.parts=transforms.length/16;
    return group;
  }
  return {frame,build};
}
