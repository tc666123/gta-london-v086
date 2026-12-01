import * as THREE from 'three';
// Bounded, deterministic additions to the original OSM streets. Geometry is
// generated here; it is not a survey or a photogrammetry asset.
export function addStreetDetails(W,bridge){
  const group=new THREE.Group();group.name='Living London / Strand street details';W.scene.add(group);
  const iron=new THREE.MeshStandardMaterial({color:0x333b3b,metalness:0.7,roughness:0.66});
  const points=[];
  for(const r of bridge.roads){
    if(r.kind!=='car'||r.bridge)continue;const pp=r.pp||r.p||r.pts;
    if(!pp)continue;
    for(let i=1;i<pp.length;i++){
      const a=pp[i-1],b=pp[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<9)continue;
      const tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len;
      for(let d=7;d<len;d+=24)for(const side of [-1,1]){
        const x=a[0]+tx*d-tz*(r.w/2-0.35)*side,z=a[1]+tz*d+tx*(r.w/2-0.35)*side;
        if(Math.hypot(x,z)>420||bridge.water(x,z)||bridge.nearBuilding(x,z))continue;
        points.push({x,z,y:(r.surfaceY||0.06)+0.008,yaw:Math.atan2(tx,tz)});
      }
    }
  }
  // Slots are actual geometry, combined into one instance draw call.
  const drainGeo=new THREE.BoxGeometry(0.045,0.018,0.46),drains=new THREE.InstancedMesh(drainGeo,iron,points.length*8);
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),pos=new THREE.Vector3(),scale=new THREE.Vector3(1,1,1);
  points.forEach((p,i)=>{q.setFromAxisAngle(new THREE.Vector3(0,1,0),p.yaw);for(let k=0;k<8;k++){
    pos.set(p.x+(k-3.5)*0.065*Math.cos(p.yaw),p.y,p.z-(k-3.5)*0.065*Math.sin(p.yaw));m.compose(pos,q,scale);drains.setMatrixAt(i*8+k,m);
  }});drains.receiveShadow=true;group.add(drains);
  return {group,drains:points.length};
}
