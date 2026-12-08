// Reproduce the exact procedural texture bytes offline; no generated art service.
import fs from 'node:fs';
const three=new URL('../dist/vendor/three/build/three.module.js',import.meta.url).href;
const src=fs.readFileSync(new URL('../dist/living/vfx-pro.mjs',import.meta.url),'utf8').replace("from 'three'",`from '${three}'`);
const m=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const textures=[];for(let i=0;i<3;i++)textures.push(m.fireTexture(i),m.smokeTexture(i));textures.push(m.flareTexture());
const header=Buffer.alloc(12);header.writeUInt32BE(0x56465831,0);header.writeUInt32BE(128,4);header.writeUInt32BE(textures.length,8);
const file=new URL('../dist/assets/vfx/film-surfaces.rgba',import.meta.url);fs.mkdirSync(new URL('.',file),{recursive:true});
fs.writeFileSync(file,Buffer.concat([header,...textures.map(t=>Buffer.from(t.image.data))]));
console.log('Baked exact original fire/smoke/flare bytes:',fs.statSync(file).size);
