import * as T from 'three';
import {craft,ashlar} from './civic.mjs?v=0955b';
// Jamb depth overlaps the sculpted plinth, with no paving tile outside the facade.
export function dressDoor(g,id,pbr){
 const monumental=id>=3,deep=id===3?3.42:id===4?2.9:1.1;
 const mat=new T.MeshStandardMaterial({vertexColors:true,...ashlar(),side:T.DoubleSide,roughness:.84});
 mat.normalScale.setScalar(.38);
 const k=craft(g,mat),limestone=id===3?0xd6bb94:id===6?0xf0e8d4:0xd6cbb8,iron=0x42382f,brass=0xe2ba72;
 if(monumental||id===2){
  const w=id===3?6.58:id===4?5.1:id===6?3.38:3.94;
  const top=id===3?5.02:3.94;
  k.box(0,top/2,-deep/2-.09,w,top,deep,limestone);
  if(id===3)for(const s of [-1,1]){
   k.box(s*5.06,1.72,-1.99,3.68,3.45,2.67,limestone);
   k.box(s*5.06,3.47,-1.96,3.82,.21,3.08,0xc1ab92);
   for(let j=0;j<7;j++)k.box(s*5.06,.29+j*.45,-.646,3.67,.015,.04,0x8e7e6c);
  }
  for(let i=1;i<top/.43;i++)k.box(0,i*.43,-.091,w,.014,.026,0x938373);
  k.box(0,top,-deep/2,w+.25,.22,deep+.55,limestone);
  k.box(0,top+.14,-deep/2,w+.33,.09,deep+.66,limestone);
  for(const s of [-1,1]){
   for(const h of [.22,.59,top-.43])k.box(s*(w/4+.64),h,.014,w/2-1.28,.121,.35,limestone);
   for(let i=0;i<7;i++)k.box(s*.26*(i+.5),top-.16,.144,.136,.23,.28,limestone);
  }
  k.box(0,1.39,-.06,1.93,2.82,.12,iron);
  if(monumental){
   for(const s of [-1,1]){
    for(let i=0;i<6;i++)k.box(s*1.09,.174+i*.335,.06,.38,.323,.46,limestone);
    k.box(s*1.1,1.99,.095,.51,.15,.53,limestone);
   }
   for(let i=0;i<=14;i++){
    const a=(i+.5)*Math.PI/15;
    k.box(1.098*Math.cos(a),1.94+1.098*Math.sin(a),.06,i===7?.55:.39,.201,.41,limestone,a);
   }
   for(const x of [-.51,-.19,.19,.51])for(const h of [.48,1.42,2.18])k.box(x,h,.098,.254,h===1.42?.9:.52,.043,0x493325);
   for(const x of [-.36,.36])for(const y of [.29,1.74])k.box(x,y,.126,.68,.044,.036,0x171a17);
  }
  for(const s of [-1,1]){
   const u=s*(w*.5-.28);
   k.box(u,top/2,.02,.46,top,.57,limestone);
   k.box(u,.36,.04,.64,.72,.68,limestone);k.box(u,top-.27,.04,.68,.24,.68,limestone);
   if(id===3)k.turn(u,top,0,[[.39,0],[.41,.38],[.29,.43],[.29,.81],[0,1.81]],limestone,8);
  }
 }
 for(const s of [-1,1]){
  const u=s*(id===3?2.03:id===6?1.26:1.45);
  k.box(u,2.4,.085,.09,.102,.61,iron);
  k.box(u,2.12,.346,.28,.41,.28,brass);
  k.turn(u,2.33,.346,[[.27,0],[.07,.19],[.04,.24],[0,.29]],iron,6);
  k.box(u,1.89,.346,.34,.062,.34,iron);
  for(const dx of [-.14,.14])k.box(u+dx,2.11,.493,.024,.43,.023,iron);
 }
 k.finish('Stone jambs and lantern brackets',128);
}
