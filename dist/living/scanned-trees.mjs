import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
// The scanned crown retains branches and separate alpha-tested leaf cards.
// Distance changes geometry detail, never the material or lighting model.
export async function loadScannedTrees(){
 const loader=new GLTFLoader();return Promise.all(['runtime','mid','far'].map(async name=>{
  const {scene}=await loader.loadAsync('./assets/models/tree_small_02/'+name+'.gltf');scene.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(scene),scale=7.5/(box.max.y-box.min.y),center=box.getCenter(new THREE.Vector3());
  const normalize=new THREE.Matrix4().makeScale(scale,scale,scale).multiply(new THREE.Matrix4().makeTranslation(-center.x,-box.min.y,-center.z));
  const parts=[];scene.traverse(o=>{if(!o.isMesh)return;const geometry=o.geometry.clone();
   // gltfpack quantizes attributes. Baking a world matrix into an integer
   // attribute would truncate transformed positions and corrupt the crown.
   for(const name of ['position','normal','tangent']){const a=geometry.getAttribute(name);if(!a)continue;const f=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)f[i*a.itemSize+j]=a[['getX','getY','getZ','getW'][j]](i);geometry.setAttribute(name,new THREE.BufferAttribute(f,a.itemSize));}
   geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(normalize,o.matrixWorld));geometry.computeBoundingSphere();const material=o.material.clone();material.envMapIntensity=.45;material.alphaToCoverage=true;material.roughness=Math.max(.55,material.roughness);parts.push({geometry,material})});return parts;
 }));
}
export class ScannedTrees{
 constructor(scene,lods,positions){this.frustum=new THREE.Frustum();this.shadow=new THREE.Frustum();this.clip=new THREE.Matrix4();this.bound=new THREE.Sphere();this.positions=positions;this.timer=1;this.matrix=new THREE.Matrix4();this.q=new THREE.Quaternion();this.p=new THREE.Vector3();this.scale=new THREE.Vector3();this.axis=new THREE.Vector3(0,1,0);
  const clock=this.clock={value:0},wind=this.wind={value:0},autumn=this.autumn={value:0};
  // Bend after the instance rotation in the vertex stage, in both shadow
  // and colour passes. The trunk remains pinned and each crown has a phase.
  const bend=shader=>{
   Object.assign(shader.uniforms,{treeClock:clock,treeWind:wind,treeAutumn:autumn});
   shader.vertexShader='uniform float treeClock,treeWind,treeAutumn;varying float canopyTone;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec2 originXZ=instanceMatrix[3].xz;
    float gust=dot(originXZ,vec2(.092,.076))+treeClock;
    float influence=smoothstep(1.45,8.1,position.y);
    float lean=sin(gust*1.24)+.43*sin(gust*2.65+position.y*.42);
    vec3 bendVec=vec3(.95,0.,-.32)*lean*treeWind*influence;
    transformed+=vec3(dot(instanceMatrix[0].xyz,bendVec),0.,dot(instanceMatrix[2].xyz,bendVec));
    canopyTone=treeAutumn*smoothstep(-.96,.88,sin(dot(originXZ,vec2(.74,1.37)))+.32*influence);`);
  };
  this.lods=lods.map((parts,i)=>parts.map(({geometry,material})=>{const m=new THREE.InstancedMesh(geometry,material,positions.length);m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:material.map,alphaMap:material.alphaMap,alphaTest:material.alphaTest});
    m.customDepthMaterial.onBeforeCompile=bend;
    const leaf=/leav|canopy/i.test(material.name);
    material.onBeforeCompile=shader=>{bend(shader);if(leaf)shader.fragmentShader='varying float canopyTone;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.64,.78,.19)*dot(diffuseColor.rgb,vec3(.27,.61,.12)),canopyTone);`);};
    material.customProgramCacheKey=()=>leaf?'canopy-season':'tree-bark';
    m.name='Poly Haven scanned tree / LOD '+i;// Narrower pass gets a contiguous prefix. Reflections keep the union.
    m.onBeforeShadow=(renderer,object,camera,lightCam)=>{
      if(lightCam===this.lightCam){m.userData.full=m.count;m.count=m.userData.shadowCount;}
    };
    m.onAfterShadow=()=>{if(m.userData.full!=null){m.count=m.userData.full;m.userData.full=null;}};
    m.onBeforeRender=(renderer,scene,camera)=>{
      if(this.lightCam&&camera===this.viewCam){m.userData.restoreView=m.count;m.count=m.userData.viewCount;}
    };
    m.onAfterRender=()=>{if(m.userData.restoreView!=null){m.count=m.userData.restoreView;m.userData.restoreView=null;}};
    m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);return m}));
 }
 update(dt,camera,shadowCamera=null){this.timer+=dt;
  const w=globalThis.CityWorld?.living?.state;
  if(!globalThis.CityWorld?.living?.photo||globalThis.CityWorld.living.photoActor)this.clock.value+=dt;
  this.wind.value=Math.min(.18,.012*(w?.wind||0));
  const month=Number(w?.date?.slice?.(5,7));this.autumn.value=month===9?.36:month===10?.92:month===11?.78:0;
  if(!shadowCamera&&!this.lightCam&&this.timer<.35)return;this.viewCam=camera;this.timer=0;
  if(shadowCamera){camera.updateMatrixWorld();this.frustum.setFromProjectionMatrix(this.clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));this.shadow.setFromProjectionMatrix(this.clip.multiplyMatrices(shadowCamera.projectionMatrix,shadowCamera.matrixWorldInverse));}this.lightCam=shadowCamera;
  const count=[0,0,0],shadows=[0,0,0];
  this.order??=this.lods.map(()=>({last:new Int32Array(this.positions.length).fill(-1),current:new Int32Array(this.positions.length),extra:new Int32Array(this.positions.length),unseen:new Int32Array(this.positions.length),n:0,off:0}));
  for(const a of this.order)a.n=a.off=0;
  for(let i=0;i<this.positions.length;i++){
   const [x,z]=this.positions[i],d2=(x-camera.position.x)**2+(z-camera.position.z)**2;
   if(d2>250000)continue;
   const lod=d2<85**2?0:d2<210**2?1:2,batch=this.order[lod];
   this.bound.center.set(x,4,z);this.bound.radius=8;
   const seen=!shadowCamera||(this.frustum.intersectsSphere(this.bound)&&!this.sight?.hides(x,z,9,14));
   if(!shadowCamera||this.shadow.intersectsSphere(this.bound)){
     if(seen)batch.current[shadows[lod]++]=i;else batch.unseen[batch.off++]=i;
   }else if(seen)batch.extra[batch.n++]=i;
  }
  for(let i=0;i<this.lods.length;i++){
   const parts=this.lods[i],batch=this.order[i],N=count[i]=shadows[i]+batch.n+batch.off;
   const viewFirst=batch.n<batch.off;
   const a=viewFirst?batch.extra:batch.unseen,b=viewFirst?batch.unseen:batch.extra;
   const split=shadows[i]+Math.min(batch.n,batch.off);
   let changed=false;
   for(let k=0;k<N;k++){
    const id=k<shadows[i]?batch.current[k]:k<split?a[k-shadows[i]]:b[k-split];
    if(batch.last[k]===id)continue;
    changed=true;batch.last[k]=id;
    const [x,z]=this.positions[id],seed=Math.abs(Math.sin(x*3.17+z*1.71));
    this.p.set(x,0,z);this.scale.setScalar(.85+seed*.3);
    this.q.setFromAxisAngle(this.axis,seed*6.28);this.matrix.compose(this.p,this.q,this.scale);
    for(const m of parts)m.setMatrixAt(k,this.matrix);
   }
   for(const m of parts){m.count=N;m.userData.shadowCount=viewFirst?N:split;m.userData.viewCount=viewFirst?split:N;if(changed)m.instanceMatrix.needsUpdate=true;}
  }
  this.visibleCounts=count;
 }
}
