import * as THREE from 'three';
// Keep first-use GPU work inside the loading phase without changing render quality.
export async function warmScene(renderer,scene,camera,{renderTarget=null,yieldTask=()=>new Promise(r=>setTimeout(r,0)),onProgress=()=>{}}={}){
 const start=performance.now(),textures=new Set(),selected=[],variants=new Set(),frustum=new THREE.Frustum();
 camera.updateMatrixWorld();frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 scene.traverse(object=>{if(!object.geometry||!object.material)return;
 const upload=object.visible&&camera.layers.test(object.layers)&&(!object.frustumCulled||frustum.intersectsObject(object));
 const shape=[object.type,!!object.instanceColor,object.receiveShadow,Object.keys(object.geometry.attributes).sort().join(','),Object.entries(object.geometry.morphAttributes).map(([k,v])=>k+v.length).join(',')].join('|');
 let needed=false;for(const mat of Array.isArray(object.material)?object.material:[object.material]){const key=mat.uuid+'|'+shape;if(!variants.has(key)){variants.add(key);needed=true}}if(!needed)return;selected.push(object);
 for(const material of Array.isArray(object.material)?object.material:[object.material]){
  if(!material||!upload)continue;for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
 }});
 onProgress('textures',0,textures.size);await yieldTask();
 let n=0;for(const texture of textures){renderer.initTexture(texture);onProgress('textures',++n,textures.size);await yieldTask();}
 onProgress('shaders',0,1);await yieldTask();
 // Tone mapping and output colour space are shader defines. Warming the screen
 // variant cannot warm the linear HDR target used by EffectComposer.
 const previous=renderer.getRenderTarget();
 try{
 renderer.setRenderTarget(renderTarget);
 const compilationScene=new THREE.Scene();compilationScene.traverse=visit=>{visit(compilationScene);selected.forEach(visit)};
 await renderer.compileAsync(compilationScene,camera,scene);
 // A shared material can have multiple programs (skin/instances/morphs). Three's
 // material set waits for its last variant; wait for all already-requested programs.
 if(renderer.extensions.has('KHR_parallel_shader_compile')){
  while(renderer.info.programs.some(program=>program.isReady&&!program.isReady()))await yieldTask();
 }
 }finally{renderer.setRenderTarget(previous);}
 onProgress('shaders',1,1);await yieldTask();
 return {selected:selected.length,textures:textures.size,programs:renderer.info.programs.length,ms:performance.now()-start};
}
