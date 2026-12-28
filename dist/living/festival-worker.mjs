import {weave} from './festival-lights.mjs?v=0955b';
self.onmessage=({data:{key,args}})=>{
 const data=weave(...args),transfer=[];
 for(const k of ['wires','wc','beads','bc','seeds']){
  data[k]=new Float32Array(data[k]);transfer.push(data[k].buffer);
 }
 self.postMessage({key,data},transfer);
};
