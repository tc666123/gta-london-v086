import * as T from 'three';
// Consistent architectural wayfinding: twin arch rails, inset flowing veil and
// ground chevrons. No particle allocations, extra lights or postprocessing pass.
const cache={};
function shapes(){if(cache.path)return cache;
 const pts=[new T.Vector3(-.83,.05,.18),new T.Vector3(-.83,1.95,.18)];
 for(let i=1;i<=32;i++){const a=Math.PI-i*Math.PI/32;pts.push(new T.Vector3(.83*Math.cos(a),1.95+.83*Math.sin(a),.18))}
 pts.push(new T.Vector3(.83,.05,.18));
 const curve=new T.CatmullRomCurve3(pts,false,'centripetal');cache.path=new T.TubeGeometry(curve,100,.025,6,false);
 cache.veil=new T.PlaneGeometry(1.50,2.58);cache.chevrons=new T.BufferGeometry();
 const vertices=[];for(let j=0;j<3;j++){const z=.6+j*.38;for(const s of [-1,1])vertices.push(s*.28,.025,z+.14,0,.025,z-.05,s*.28,.025,z+.09,0,.025,z-.05,0,.025,z-.10,s*.28,.025,z+.09)}
 cache.chevrons.setAttribute('position',new T.Float32BufferAttribute(vertices,3));cache.chevrons.computeVertexNormals();return cache;
}
export function createEntrancePortal(parent,{exit=false,reducedMotion=false}={}){
 const geo=shapes(),root=new T.Group();root.name=exit?'Interior return portal':'Interior entrance portal';parent.add(root);
 const uniforms={time:{value:0},strength:{value:.65}};
 const railMat=new T.MeshBasicMaterial({color:new T.Color(1.55,1.03,.36),transparent:true,opacity:.8,depthWrite:false,toneMapped:false});
 const rail=new T.Mesh(geo.path,railMat);root.add(rail);const outer=new T.Mesh(geo.path,railMat);outer.scale.set(1.12,1.025,1);outer.position.z=-.025;root.add(outer);
 const veilMat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 vUv;uniform float time;uniform float strength;
 void main(){float x=(vUv.x-.5)*2.;float crown=.71+.29*sqrt(max(0.,1.-x*x));
 float mask=smoothstep(0.,.05,vUv.x)*(1.-smoothstep(.95,1.,vUv.x))*smoothstep(0.,.04,vUv.y)*(1.-smoothstep(crown-.025,crown,vUv.y));
 float flow=pow(max(0.,.5+.5*sin(vUv.y*24.-time*1.7+sin(vUv.x*11.)*.8)),10.);
 float seam=pow(max(0.,1.-abs(x)),8.);float alpha=mask*(.035+.055*flow+.045*seam)*strength;
 gl_FragColor=vec4(mix(vec3(.38,.47,.50),vec3(1.35,.94,.37),flow*.5+seam*.3),alpha);}`});
 const veil=new T.Mesh(geo.veil,veilMat);veil.position.set(0,1.38,.20);root.add(veil);
 const guideMat=new T.MeshBasicMaterial({color:new T.Color(1.4,1.0,.45),transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide,toneMapped:false});root.add(new T.Mesh(geo.chevrons,guideMat));
 const diamond=new T.Mesh(new T.OctahedronGeometry(.085,0),new T.MeshBasicMaterial({color:0xffe6ae,toneMapped:false}));diamond.position.set(0,2.98,.20);root.add(diamond);
 let time=0;return {root,update(dt,{visible=true,near=false}={}){root.visible=visible;if(!visible)return;time+=Math.min(.1,Math.max(0,dt));uniforms.time.value=reducedMotion?0:time;uniforms.strength.value=near?1:.65;
 railMat.opacity=(near?.95:.65)+(reducedMotion?0:.055*Math.sin(time*1.6));guideMat.opacity=near?.85:.5;diamond.position.y=2.98+(reducedMotion?0:Math.sin(time*1.2)*.035);},dispose(){root.removeFromParent();railMat.dispose();veilMat.dispose();guideMat.dispose();diamond.geometry.dispose();diamond.material.dispose();}};
}
