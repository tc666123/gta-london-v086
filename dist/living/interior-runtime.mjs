import * as T from '../vendor/three/build/three.module.js';
// Compile the actual hero with the venue's real lights/environment before the
// user gets control. A temporary object clone shares existing GPU resources;
// the real avatar never leaves the world during asynchronous preparation.
export async function warmInteriorHero(room,hero,renderer,camera,{cancelled=()=>false}={}){
 if(room.heroPrepared||!hero?.root)return;const proxy=hero.root.clone(true);proxy.visible=true;
 proxy.traverse(o=>o.layers.enable(0));room.scene.add(proxy);
 const timings=room.warmTimings={},start=performance.now();
 try{
  const textures=new Set();room.scene.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)for(const v of Object.values(m))if(v?.isTexture)textures.add(v);});
  if(renderer.initTexture)for(const texture of textures){if(cancelled())return;renderer.initTexture(texture);await new Promise(resolve=>setTimeout(resolve,0));}room.preparedTextures=textures.size;timings.upload=performance.now()-start;
  const compileAt=performance.now();await renderer.compileAsync(room.scene,camera);timings.compile=performance.now()-compileAt;const renderAt=performance.now();
  if(cancelled())return;
  if(renderer.getRenderTarget){
   const previous=renderer.getRenderTarget(),viewport=renderer.getViewport(new T.Vector4()),scissor=renderer.getScissor(new T.Vector4()),scissorTest=renderer.getScissorTest(),view=camera.clone(false),e=room.entry||{x:0,y:1.65,z:4.5};
   view.layers.enable(0);view.position.set(e.x,e.y+.5,e.z+1);view.lookAt(e.x,e.y,-3);proxy.position.set(e.x,0,e.z);
   // Warm the SAME display/tone-mapping shader variant beneath the loading
   // curtain. An offscreen target silently selects a second shader variant.
   try{renderer.setRenderTarget(null);renderer.setViewport(0,0,64,64);renderer.setScissorTest(false);renderer.render(room.scene,view);}
   finally{renderer.setRenderTarget(previous);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);}
  }
  timings.render=performance.now()-renderAt;room.heroPrepared=true;
 }
 finally{proxy.removeFromParent();}
}
