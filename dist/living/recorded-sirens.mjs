const paths={wail:'london-police-wail.mp3',yelp:'london-police-yelp.mp3',hilo:'london-police-hilo.mp3'};
export async function loadSirenBuffers(context,fetcher=fetch){
 const buffers={};await Promise.all(Object.entries(paths).map(async([mode,file])=>{const response=await fetcher(new URL('../assets/audio/'+file,import.meta.url));if(!response.ok)throw Error('Siren recording unavailable');buffers[mode]=await context.decodeAudioData(await response.arrayBuffer())}));return buffers;
}
export function updateRecordedSiren(context,voice,buffers,{audible,distance,speed,doppler=1,index=0}){
 const t=context.currentTime;
 if(!audible){if(voice.sample){voice.sample.gain.gain.setTargetAtTime(0,t,.18);voice.sample.src.stop(t+.9);voice.sample=null}return;}
 const mode=distance>75?'wail':speed<3?'hilo':'yelp';
 if(!voice.sample||voice.sample.mode!==mode&&t>voice.sample.since+3){
  if(voice.sample){voice.sample.gain.gain.setTargetAtTime(0,t,.08);voice.sample.src.stop(t+.45)}
  const src=context.createBufferSource(),gain=context.createGain();src.buffer=buffers[mode];src.loop=true;gain.gain.value=0;src.connect(gain).connect(voice.filter);src.onended=()=>{src.disconnect();gain.disconnect()};src.start(t,(index*.67)%src.buffer.duration);gain.gain.setTargetAtTime(1,t,.12);voice.sample={src,gain,mode,since:t};
 }
 voice.sample.src.playbackRate.setTargetAtTime(Math.max(.82,Math.min(1.2,doppler))*(1+index*.004),t,.14);
}
