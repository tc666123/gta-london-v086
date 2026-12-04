// Read WebGL pixels in the render task, before the browser discards its buffer.
export function createFrameCapture(canvas){
 const pending=[];
 return {
  capture(read){return new Promise((resolve,reject)=>pending.push({read,resolve,reject}))},
  flush(){for(const job of pending.splice(0)){try{job.resolve(job.read(canvas))}catch(error){job.reject(error)}}},
 };
}
