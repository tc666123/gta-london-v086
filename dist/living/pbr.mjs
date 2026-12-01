import * as THREE from 'three';
export async function loadMaterials(){
  const loader=new THREE.TextureLoader();
  const load=async(name,color=false)=>{const t=await loader.loadAsync('./assets/pbr/'+name+'.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;return t};
  const material=async id=>({diff:await load(id+'_diff',true),normal:await load(id+'_nor_gl'),rough:await load(id+'_rough')});
  return {asphalt:await material('asphalt_02'),brick:await material('brick_wall_001'),paving:await material('paving'),stone:await material('stone')};
}
export const NORMAL_GLSL=`
vec3 llNormalMap(vec3 n,vec3 mapN,vec2 uv){
  vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);
  vec2 st0=dFdx(uv),st1=dFdy(uv);
  vec3 p1=cross(q1,n),p0=cross(n,q0);
  vec3 T=p1*st0.x+p0*st1.x,B=p1*st0.y+p0*st1.y;
  float inv=inversesqrt(max(max(dot(T,T),dot(B,B)),0.00000001));
  return normalize(T*inv*mapN.x+B*inv*mapN.y+n*mapN.z);
}`;
