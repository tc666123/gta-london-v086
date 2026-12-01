import * as THREE from 'three';
import {HeightField} from './heightfield.mjs';
export class TerrainInspector{
 constructor(W){this.W=W;this.active=false;this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x182b36);this.ready=this.load();
  const panel=this.panel=document.createElement('aside');panel.id='terrain-info';panel.hidden=true;panel.innerHTML='<b>STRAND · 实测地形</b><p>Environment Agency · DTM 2022<br>源分辨率 1 m · 运行时 2 m<br>高程为 Ordnance Datum Newlyn 米值，无高度夸张。<br>仅地形勘察；道路和建筑碰撞仍未迁移。</p><p>拖动旋转 · 右键平移 · 滚轮缩放</p><small>© Environment Agency copyright/database right 2022 · OGL v3</small><button>返回游戏</button>';panel.querySelector('button').onclick=()=>this.close();document.body.append(panel);
 }
 async load(){const [meta,res]=await Promise.all([fetch('./assets/terrain/metadata.json').then(r=>r.json()),fetch('./assets/terrain/strand-dtm-2m.bin')]);if(!res.ok)throw new Error('Terrain data unavailable');this.field=new HeightField(meta,await res.arrayBuffer());
  const N=meta.size,span=(meta.size-1)*meta.runtimeStepMetres,geo=new THREE.PlaneGeometry(span,span,N-1,N-1);geo.rotateX(-Math.PI/2);const pos=geo.attributes.position,colors=new Float32Array(pos.count*3),color=new THREE.Color();
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),y=this.field.elevation(x,z);pos.setY(i,y);color.setHSL(.55-Math.max(0,Math.min(1,(y+3)/30))*.38,.26,.35+Math.max(0,Math.min(1,y/30))*.25);color.toArray(colors,i*3)}geo.setAttribute('color',new THREE.BufferAttribute(colors,3));geo.computeVertexNormals();this.scene.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide})));
  const sun=new THREE.DirectionalLight(0xfff0dd,2);sun.position.set(300,700,200);this.scene.add(sun,new THREE.HemisphereLight(0xc8e1ef,0x233b38,2));
  const marker=new THREE.Mesh(new THREE.ConeGeometry(10,35,12),new THREE.MeshBasicMaterial({color:0xe2b56c}));marker.position.set(0,meta.referenceHeight+30,0);this.scene.add(marker);await this.W.renderer.compileAsync(this.scene,this.W.camera);return this.field;
 }
 async open(){try{await this.ready;}catch(e){this.panel.hidden=false;this.panel.querySelector('p').textContent=e.message;return}const L=this.W.living;if(!L.photo)L.togglePhoto();L.panel.hidden=true;this.active=true;document.body.classList.add('terrain-inspect');this.panel.hidden=false;L.bridge.controls.target.set(0,this.field.meta.referenceHeight,0);this.W.camera.position.set(1050,850,1050);L.bridge.controls.update()}
 close(){this.active=false;this.panel.hidden=true;document.body.classList.remove('terrain-inspect');if(this.W.living.photo)this.W.living.togglePhoto()}
}
