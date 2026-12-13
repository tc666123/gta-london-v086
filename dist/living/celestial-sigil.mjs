import * as T from 'three';
export function celestialSigil(){
 const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.translate(512,512);x.strokeStyle='#fff0c3';x.lineWidth=3.2;x.shadowColor='#ffc95b';x.shadowBlur=9;
 const circle=r=>{x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.stroke()};
 circle(403);circle(388);circle(325);circle(317);
 for(let i=0;i<72;i++){const a=i*Math.PI/36;x.save();x.rotate(a);x.lineWidth=i%6===0?3:1.4;x.beginPath();x.moveTo(0,394);x.lineTo(0,i%6===0?420:409);x.stroke();x.restore()}
 for(let i=0;i<12;i++){const a=i*Math.PI/6;x.save();x.rotate(a);x.beginPath();x.moveTo(-9,350);x.lineTo(0,365);x.lineTo(9,350);x.lineTo(0,335);x.closePath();x.stroke();x.restore()}
 for(const rotation of [0,Math.PI/3]){x.save();x.rotate(rotation);x.beginPath();for(let i=0;i<3;i++){const a=i*Math.PI*2/3-Math.PI/2;x.lineTo(Math.cos(a)*240,Math.sin(a)*240)}x.closePath();x.globalAlpha=.45;x.stroke();x.restore()}
 // A broken band of small star points echoes the arrival insignia.
 x.save();x.strokeStyle='#ffdf91';x.shadowBlur=14;
 for(let i=0;i<12;i++){
   x.rotate(Math.PI/6);x.lineWidth=4;x.beginPath();x.arc(0,0,286,.045,.48);x.stroke();
   x.lineWidth=2.4;x.beginPath();x.moveTo(0,248);x.lineTo(7,280);x.lineTo(26,286);x.lineTo(7,292);
   x.lineTo(0,315);x.lineTo(-7,292);x.lineTo(-26,286);x.lineTo(-7,280);x.closePath();x.stroke();
 }
 x.restore();x.shadowBlur=0;
 const g=x.createRadialGradient(0,0,20,0,0,478);
 g.addColorStop(0,'#ffc25c38');g.addColorStop(.63,'#ffbb4e10');g.addColorStop(.825,'#f7a64144');g.addColorStop(1,'#ffae4600');
 x.fillStyle=g;x.fillRect(-488,-488,976,976);
 const map=new T.CanvasTexture(c),material=new T.MeshBasicMaterial({map,color:0xffdb95,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const mesh=new T.Mesh(new T.PlaneGeometry(1.55,1.55),material);mesh.rotation.x=-Math.PI/2;mesh.name='Celestial arrival engraving';
 const time={value:0},pulse={value:0},positions=new Float32Array(20*3);
 const orbit=new T.Mesh(new T.RingGeometry(.37,.385,80),new T.ShaderMaterial({uniforms:{uTime:time,uPulse:pulse},vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uPulse;uniform float uTime;varying vec2 vP;void main(){float a=atan(vP.y,vP.x);float sweep=pow(.5+.5*cos(a*3.-uTime*.97),5.);gl_FragColor=vec4(1.,.77,.31,.17+.52*sweep+.24*uPulse);}',transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));orbit.position.z=.006;orbit.name='Flowing inner halo';mesh.add(orbit);
 for(let i=0;i<20;i++){const angle=i*2.39996,r=.22+(i%5)*.085;positions.set([Math.cos(angle)*r,Math.sin(angle)*r,i/20],i*3)}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));
 const dust=new T.Points(geometry,new T.ShaderMaterial({uniforms:{uTime:time,uPulse:pulse},vertexShader:'uniform float uPulse;uniform float uTime;varying float vFade;void main(){float t=fract(position.z+uTime*.09);vFade=sin(t*3.141593)*(.84+uPulse);vec3 p=vec3(position.xy*(.85+.15*t),.06+t*(.72+uPulse*.62));vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((22.+14.*uPulse)/max(1.,-mv.z),1.,7.);}',fragmentShader:'varying float vFade;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.)*vFade*.52;gl_FragColor=vec4(1.,.78,.35,a);}',transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}));dust.frustumCulled=false;dust.name='Ascending halo motes';mesh.add(dust);mesh.userData.time=time;mesh.userData.pulse=pulse;return mesh;
}
