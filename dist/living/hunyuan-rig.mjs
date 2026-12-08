// Fit the approved Hunyuan surface to the existing game joint contract.
// Source geometry/UVs remain intact; weights are reproducible in source space.
import * as T from 'three';
import {curveCapeWeights} from './cape-skinning.mjs?v=0896';
export function fitHunyuanRig(asset,manifest,skin){
 const scene=asset.scene;scene.updateMatrixWorld(true);
 const bodySource=scene.getObjectByName('HunyuanBody'),swordSource=scene.getObjectByName('HunyuanSword');
 if(!bodySource?.isMesh||!swordSource?.isMesh)throw Error('Hunyuan body/sword surface is missing');
 const root=new T.Group();root.name='Hunyuan Archangel';
 const presentation=new T.Group();presentation.name='Hunyuan levitation rig';root.add(presentation);
 root.userData.asset='archangel-hunyuan';root.userData.sourceFaces=1997856;
 const joints={},bones=[],indices={};
 const add=(name,parent,world)=>{const b=new T.Bone();b.name=name;const owner=parent?joints[parent]:presentation;
  if(parent){const p=owner.userData.restWorld;b.position.set(world[0]-p[0],world[1]-p[1],world[2]-p[2])}else b.position.fromArray(world);
  b.userData.restWorld=world;owner.add(b);joints[name]=b;indices[name]=bones.length;bones.push(b);return b;};
 for(const bone of manifest.rigBones)add(bone.name,bone.parent,bone.head);
 const capeChains={};for(const [side,s]of [['L',1],['R',-1]]){const rootBone=indices['Train'+side];if(rootBone===undefined)continue;add('TrainMid'+side,'Train'+side,[s*.22,.75,-.035]);add('TrainTip'+side,'TrainMid'+side,[s*.24,.46,-.06]);capeChains[rootBone]=[rootBone,indices['TrainMid'+side],indices['TrainTip'+side]];}
 root.userData.chestHeight=joints.Chest.position.y;
 const geometry=bodySource.geometry.clone().applyMatrix4(bodySource.matrixWorld),positions=geometry.attributes.position;
 const skinIndex=new Uint16Array(skin.indices),skinWeight=new Float32Array(skin.weights),flex=new Float32Array(positions.array);
 if(positions.count!==manifest.rigVertices||skinIndex.length!==positions.count*4||skinWeight.length!==positions.count*4)throw Error('Hunyuan surface and skin pack do not match');
 const scale=manifest.sourceScale,foot=manifest.footOffset;
 const capeWeights=new Float32Array(positions.count),capeIndices=new Set(bones.map((bone,i)=>/^Train/.test(bone.name)?i:-1));
  const wingIndices=new Set(manifest.rigBones.map((b,i)=>/^(Wing|PrimaryFeathers|SecondaryFeathers|Coverts)/.test(b.name)?i:-1));
 for(let i=0;i<positions.count;i++){
  const X=positions.getX(i);let wing=0,cloth=0;
  for(let j=0;j<4;j++)if(capeChains[skinIndex[i*4+j]]&&skinWeight[i*4+j]>.05){curveCapeWeights(skinIndex,skinWeight,i*4,positions.getY(i),capeChains);break;}
  for(let j=0;j<4;j++){const bone=skinIndex[i*4+j];if(wingIndices.has(bone))wing+=skinWeight[i*4+j];if(capeIndices.has(bone))cloth+=skinWeight[i*4+j]}
  capeWeights[i]=T.MathUtils.smoothstep(cloth,.15,.7);
   const span=Math.max(0,(Math.abs(X)-.27)/2.2),bend=Math.min(1,span)**1.85*wing;
  flex[i*3+1]+=.19*bend;flex[i*3+2]-=.28*bend;
 }
 geometry.setAttribute('capeWeight',new T.Float32BufferAttribute(capeWeights,1));
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndex,4));geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(skinWeight,4));
 geometry.morphAttributes.position=[new T.Float32BufferAttribute(flex,3)];geometry.morphTargetsRelative=false;
 const body=new T.SkinnedMesh(geometry,bodySource.material);body.name='Hunyuan animated surface';body.castShadow=body.receiveShadow=true;body.frustumCulled=false;
 body.updateMorphTargets();body.morphTargetDictionary={'Feather flex':0};presentation.add(body);
 root.updateMatrixWorld(true);body.bind(new T.Skeleton(bones));
 // Keep the exact original blade surface while making weapon switching independent.
 const anchor=new T.Vector3(-.092,.225,.089).multiplyScalar(scale);anchor.y+=foot;
 const tip=new T.Vector3(-.254,.0465,.1773).multiplyScalar(scale);tip.y+=foot;
 const direction=tip.clone().sub(anchor).normalize(),orientation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),direction);
 const sword=new T.Group();sword.name='Sword';sword.position.copy(anchor).sub(new T.Vector3(...joints.ElbowR.userData.restWorld));sword.quaternion.copy(orientation);joints.ElbowR.add(sword);joints.Sword=sword;
 const swordGeometry=swordSource.geometry.clone().applyMatrix4(swordSource.matrixWorld);
 swordGeometry.applyMatrix4(new T.Matrix4().compose(anchor,orientation,new T.Vector3(1,1,1)).invert());
 const blade=new T.Mesh(swordGeometry,swordSource.material);blade.name='Approved Hunyuan sword';blade.castShadow=true;sword.add(blade);
 root.userData.rig={joints:Object.keys(joints),vertices:positions.count,sourceScale:scale};
 const grip=new T.Vector3(-.091,.225,.061).multiplyScalar(scale);grip.y+=foot;grip.sub(new T.Vector3(...joints.ElbowR.userData.restWorld));
 root.userData.rigRevision=manifest.rigRevision;
 root.userData.clothRevision='stream-chain-1';
 return {root,joints,gripOffset:grip,body,presentation};
}
