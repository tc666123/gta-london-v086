import * as T from 'three';
// A cached render of the game's actual exterior, not an unrelated photograph or AI backdrop.
// Captured during venue preparation; street details are a preparation-time snapshot cached for this page session.
export async function installCityWindowView(room,W){
 if(!room.door||room.windowTarget)return;const candidates=[];room.scene.traverse(o=>{if(o.isMesh&&['Exterior daylight','Window daylight'].includes(o.material?.name))candidates.push(o);});if(!candidates.length)return;
 const renderer=W.renderer,visibility=W.living.visibility,enabled=visibility?.enabled,target=renderer.getRenderTarget(),shadowAuto=renderer.shadowMap.autoUpdate,shadowUpdate=renderer.shadowMap.needsUpdate;
 const size=matchMedia('(pointer: coarse)').matches?128:256,rt=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});const camera=new T.CubeCamera(.3,2400,rt);const d=room.door,offset=room.id===6?-54:3;camera.position.set(d.x+d.nx*offset,room.id===3?10.5:room.id===4?10:room.id===6?7:2.1,d.z+d.nz*offset);camera.layers.set(0);
 camera.updateMatrixWorld();camera.coordinateSystem=renderer.coordinateSystem;camera.updateCoordinateSystem();
 // Cull the exact same instances against each cube face, and yield between
 // faces. Restore renderer/visibility state before every yield and on failure.
 const previousCamera=visibility?.camera,mipmaps=rt.texture.generateMipmaps;
 const facePass=(face,compile=false)=>{
  const oldXr=renderer.xr.enabled;try{
   visibility?.setEnabled(true);visibility?.update(1,camera.children[face]);renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;renderer.xr.enabled=false;rt.texture.generateMipmaps=face===5?mipmaps:false;
   renderer.setRenderTarget(rt,face,0);return compile?renderer.compileAsync(W.scene,camera.children[face]):renderer.render(W.scene,camera.children[face]);
  }finally{renderer.setRenderTarget(target);renderer.xr.enabled=oldXr;renderer.shadowMap.autoUpdate=shadowAuto;renderer.shadowMap.needsUpdate=shadowUpdate;visibility?.setEnabled(enabled);if(enabled)visibility?.update(1,previousCamera);}
 };
 try{
  // The promise is awaited AFTER render state has been restored, so cancellation
  // can return to the street safely while the driver finishes compiling.
  if(renderer.compileAsync)await facePass(0,true);
  for(let face=0;face<6;face++){facePass(face);await new Promise(resolve=>setTimeout(resolve,0));}
 }catch(error){rt.dispose();throw error;}finally{rt.texture.generateMipmaps=mipmaps;}rt.texture.needsPMREMUpdate=true;

 const rotation=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationY(room.worldFrame?.yaw??Math.atan2(d.nx,d.nz)));
 const material=new T.ShaderMaterial({name:'Window / actual city panorama',uniforms:{uCity:{value:rt.texture},uRotation:{value:rotation}},vertexShader:'varying vec3 vRay;void main(){vec4 world=modelMatrix*vec4(position,1.);vRay=world.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*world;}',fragmentShader:'varying vec3 vRay;uniform samplerCube uCity;uniform mat3 uRotation;void main(){gl_FragColor=vec4(textureCube(uCity,normalize(uRotation*vRay+vec3(.00001))).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',depthWrite:true});
 candidates.forEach(o=>o.material=material);room.windowTarget=rt;room.windowMaterial=material;room.windowViewSource={x:camera.position.x,y:camera.position.y,z:camera.position.z,type:'cached in-engine panorama'};
}
