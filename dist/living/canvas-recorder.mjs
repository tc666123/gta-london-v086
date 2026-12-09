// Encode rendered frames directly; captureStream can emit empty clips on some GPU/driver combinations.
// This records the game image, without microphone or system audio.
export async function createCanvasRecorder(canvas,diagnostics,onFinish,onError){
 if(globalThis.VideoEncoder&&globalThis.VideoFrame){
  const base={width:canvas.width,height:canvas.height,bitrate:8e6,framerate:30,latencyMode:'realtime'};
  let config;
  for(const codec of ['vp09.00.10.08','vp8']){try{const q=await VideoEncoder.isConfigSupported({...base,codec});if(q.supported){config=q.config;break;}}catch{}}
  if(config){
   const {Muxer,ArrayBufferTarget}=await import('../vendor/webm-muxer.mjs');const target=new ArrayBufferTarget();
   const muxer=new Muxer({target,video:{codec:config.codec==='vp8'?'V_VP8':'V_VP9',width:canvas.width,height:canvas.height,frameRate:30},firstTimestampBehavior:'offset'});
   let state='recording',lastKey=-Infinity,failed=false;
   const encoder=new VideoEncoder({output(chunk,meta){muxer.addVideoChunk(chunk,meta);diagnostics.chunks++;diagnostics.bytes+=chunk.byteLength;},error(error){failed=true;onError(error);}});encoder.configure(config);
   diagnostics.backend='WebCodecs';diagnostics.mime='video/webm';diagnostics.codec=config.codec;
   return {get state(){return state;},frame(timestamp){if(state!=='recording'||encoder.state!=='configured')return;if(encoder.encodeQueueSize>3){diagnostics.dropped=(diagnostics.dropped||0)+1;return;}const frame=new VideoFrame(canvas,{timestamp:Math.round(timestamp*1000)});try{const key=timestamp-lastKey>=2000;encoder.encode(frame,{keyFrame:key});if(key)lastKey=timestamp;}finally{frame.close();}},async stop(){if(state!=='recording')return;state='stopping';try{if(!failed)await encoder.flush();if(failed)throw Error('Video encoder failed');muxer.finalize();await onFinish(new Blob([target.buffer],{type:'video/webm'}));}catch(e){onError(e);}finally{if(encoder.state!=='closed')encoder.close();state='inactive';}}};
  }
 }
 if(!globalThis.MediaRecorder||!canvas.captureStream)throw Error('此浏览器不支持录像');
 const type=['video/webm;codecs=vp9','video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
 const stream=canvas.captureStream(30),chunks=[];let recorder;
 try{recorder=new MediaRecorder(stream,{...(type?{mimeType:type}:{}),videoBitsPerSecond:8e6});}catch(e){stream.getTracks().forEach(t=>t.stop());throw e;}
 diagnostics.backend='MediaRecorder';diagnostics.mime=recorder.mimeType;
 recorder.ondataavailable=e=>{if(e.data.size){chunks.push(e.data);diagnostics.chunks++;diagnostics.bytes+=e.data.size;}};
 recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());onFinish(new Blob(chunks,{type:recorder.mimeType}));};
 recorder.onerror=e=>{stream.getTracks().forEach(t=>t.stop());onError(e.error||Error('Video recorder failed'));};
 recorder.start(250);return {get state(){return recorder.state;},frame(){},stop(){if(recorder.state!=='inactive')recorder.stop();}};
}
