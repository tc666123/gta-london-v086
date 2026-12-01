import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';

// A local reflection pass for the central wet paving. Only courtyard architecture
// and the current hero participate, keeping a wet close-up independent of city size.
export function installCourtFloor(scene,pbr){
 const court=scene.getObjectByName('Somerset House · Fountain Court');
 if(!court)return ()=>{};
 const mat=new T.MeshStandardMaterial({map:pbr.paving.diff,normalMap:pbr.paving.normal,roughnessMap:pbr.paving.rough,roughness:.81,color:0xb6b2a6});
 mat.normalScale.setScalar(.46);
 const ground=new T.PlaneGeometry(53.7,67.7),uv=ground.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*23,uv.getY(i)*29);
 const paving=new T.Mesh(ground,mat);paving.rotation.x=-Math.PI/2;paving.position.y=.087;paving.receiveShadow=true;court.add(paving);
 scene.traverse(o=>{if(o.name.startsWith('Somerset House'))o.traverse(m=>m.layers.enable(7))});
 const shader=Reflector.ReflectorShader;
 const custom={...shader,uniforms:{...shader.uniforms,wet:{value:0},stamp:{value:0},rough:{value:null}},
  vertexShader:shader.vertexShader.replace('void main()', 'varying vec2 floorUv;varying vec3 vWorldFloor;\nvoid main()').replace('vUv = textureMatrix','floorUv = uv; vWorldFloor=(modelMatrix*vec4(position,1.)).xyz; vUv = textureMatrix'),
  fragmentShader:shader.fragmentShader.replace('void main()', 'varying vec2 floorUv;varying vec3 vWorldFloor;uniform float wet;uniform float stamp;uniform sampler2D rough;\nvoid main()').replace('vec4 base = texture2DProj( tDiffuse, vUv );','float n=texture2D(rough,floorUv*vec2(17.,21.)).g;float basins=.5+.25*sin(floorUv.x*24.+floorUv.y*9.)+.25*cos(floorUv.y*33.-floorUv.x*7.);vec2 wobble=vec2(sin(floorUv.y*520.+stamp*.9),cos(floorUv.x*470.-stamp))*.00055;vec4 base=texture2D(tDiffuse,vUv.xy/vUv.w+wobble);').replace('vec4( blendOverlay( base.rgb, color ), 1.0 )','vec4(base.rgb,wet*smoothstep(.50,.90,basins+.13*(1.-n))*mix(.20,.57,pow(1.-clamp(dot(normalize(cameraPosition-vWorldFloor),vec3(0.,1.,0.)),0.,1.),3.)))')};
 const mirror=new Reflector(new T.PlaneGeometry(53.6,67.6),{textureWidth:768,textureHeight:512,multisample:0,clipBias:.003,shader:custom});
 mirror.rotation.x=-Math.PI/2;mirror.position.y=.093;mirror.material.transparent=true;mirror.material.depthWrite=false;mirror.renderOrder=2;
 mirror.camera.layers.set(7);mirror.material.uniforms.rough.value=pbr.paving.rough;court.add(mirror);
 const draw=mirror.onBeforeRender;let last=-1000,hero=null;
 mirror.onBeforeRender=function(renderer,scene,camera){const now=performance.now();if(now-last<90)return;last=now;draw.call(this,renderer,scene,camera)};
 return function update(camera,world,avatar,time){
  if(avatar&&avatar!==hero){hero=avatar;hero.traverse(o=>o.layers.enable(7))}
  const wet=world.wetness;mat.roughness=.87-wet*.41;mirror.visible=wet>.26&&camera.position.distanceToSquared(court.position)<115**2;
  mirror.material.uniforms.wet.value=Math.min(1,wet*.60+world.puddles*.64);mirror.material.uniforms.stamp.value=time;
 };
}
