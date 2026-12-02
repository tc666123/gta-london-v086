// game/audio.js - game sounds made with Web Audio (no sound files needed).
//   engine hum (pitch follows speed, turns into a chiptune buzz in 1997 mode),
//   crash, pickup, mission passed/failed, warp, throw, thud, NICKED.
// Browsers only allow sound after the first key press / tap, so we start then.

let ctx = null, master = null, output = null, engine = null, combatMix = null;
let meter = null, meterSamples = null, observedPeak = 0, overFullScaleWindows = 0;
const voiceLimit = 12;
const combatHeadroom = 1.28;
const activeVoices = new Set(), combatBuffers = new Map(), variantIndices = new Map(), captures = new Map();
const played = {weapon:{}, impact:{}};
const counters = {stolen:0, dropped:0, outOfRange:0};
let peakVoices = 0, combatScale = 1;

function start() {
  if (ctx) {
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
    return;
  }
  try {
    const AudioContextType=globalThis.AudioContext??globalThis.webkitAudioContext;
    ctx = new AudioContextType();
    master = ctx.createGain();
    master.gain.value = 0.5;
    output = ctx.createDynamicsCompressor();
    output.threshold.value = -1.5;
    output.knee.value = 0;
    output.ratio.value = 18;
    output.attack.value = 0.001;
    output.release.value = 0.065;
    master.connect(output).connect(ctx.destination);
    combatMix = ctx.createGain();
    combatMix.connect(master);
    meter = ctx.createAnalyser();
    meter.fftSize = 1024;
    meterSamples = new Float32Array(meter.fftSize);
    output.connect(meter);
    // Engine: a low buzzing oscillator through a muffling filter.
    const osc = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    osc.type = 'sawtooth';
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    gain.gain.value = 0;
    osc.connect(filter).connect(gain).connect(master);
    osc.start();
    engine = { osc, gain, filter };
  } catch { ctx = master = output = combatMix = meter = null; }
}
globalThis.addEventListener?.('keydown', start);
globalThis.addEventListener?.('pointerdown', start);
export function prepareAudio(){start();ctx?.suspend().catch(()=>{});}

export function stopAudioCapture(stream){
  const destination=captures.get(stream);
  if(!destination)return false;
  captures.delete(stream);
  output.disconnect(destination);
  for(const track of stream.getTracks())track.stop();
  return true;
}

export function captureAudio(){
  if(!ctx||ctx.state==='closed'||!ctx.createMediaStreamDestination)return null;
  for(const stream of captures.keys())if(!stream.getTracks().some(track=>track.readyState==='live'))stopAudioCapture(stream);
  const destination=ctx.createMediaStreamDestination();
  output.connect(destination);
  const {stream}=destination;
  captures.set(stream,destination);
  for(const track of stream.getAudioTracks())track.addEventListener('ended',()=>stopAudioCapture(stream),{once:true});
  return stream;
}

export function audioDiagnostics(){
  let currentPeak=0;
  if(meter&&ctx?.state==='running'){
    meter.getFloatTimeDomainData(meterSamples);
    for(const sample of meterSamples)currentPeak=Math.max(currentPeak,Math.abs(sample));
    observedPeak=Math.max(observedPeak,currentPeak);
    if(currentPeak>=1)overFullScaleWindows++;
  }
  return {state:ctx?.state??'uninitialized',activeVoices:activeVoices.size,voiceLimit,peakVoices,
    played:{weapon:{...played.weapon},impact:{...played.impact}},counters:{...counters},
    cachedBuffers:combatBuffers.size,captures:captures.size,
    clipping:{currentPeak,observedPeak,overFullScaleWindows,
      estimatedCombatPeak:peakCombatSum()*combatScale*(master?.gain.value??0),limiterReductionDb:output?.reduction??0}};
}

/** A short beep: frequency (Hz), length (s), wave type, start delay (s), volume. */
function tone(freq, len, type = 'square', delay = 0, vol = 0.15, slideTo = null) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + len + 0.05);
  o.onended=()=>{o.disconnect();g.disconnect();};
}

/** A burst of noise (crashes, whooshes). */
function noise(len, vol = 0.3, filterFreq = 800, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf;
  f.type = 'lowpass';
  f.frequency.value = filterFreq;
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t);
  src.onended=()=>{src.disconnect();f.disconnect();g.disconnect();};
}

const decay=(t,seconds)=>Math.exp(-t/seconds);
const pulse=(t,delay,seconds)=>t<delay?0:decay(t-delay,seconds);
const sine=(frequency,time)=>Math.sin(2*Math.PI*frequency*time);
const sweep=(t,first,last,seconds)=>sine(1,last*t+(first-last)*seconds*(1-decay(t,seconds)));

// Short dry layers. Reflections are baked into the cached buffers below.
const weaponSounds={
  pistol:{dry:.13,tail:.19,level:.86,reflection:.24,sample:(t,n)=>
    (.74*n.top+.60*n.mid)*decay(t,.010)+.64*sweep(t,175,74,.022)*decay(t,.031)
    +.28*n.low*decay(t,.047)+(.21*n.top+.12*sine(1780,t))*pulse(t,.032,.007)},
  smg:{dry:.084,tail:.125,level:.73,reflection:.16,sample:(t,n)=>
    (.90*n.top+.52*n.mid)*decay(t,.0065)+.42*sweep(t,193,101,.015)*decay(t,.016)
    +(.23*n.top+.13*sine(2350,t))*pulse(t,.020,.005)+.14*n.mid*pulse(t,.039,.008)},
  shotgun:{dry:.24,tail:.32,level:.98,reflection:.30,sample:(t,n)=>
    (.82*n.mid+.52*n.top)*decay(t,.020)+.88*sweep(t,119,42,.030)*decay(t,.062)
    +.73*n.low*decay(t,.083)+.25*n.mid*pulse(t,.010,.057)},
  knife:{dry:.290,tail:.10,level:.62,reflection:.15,sample:(t,n)=>{
    const rush=(1-decay(t,.042))*decay(t,.093),edge=(1-decay(t,.073))*decay(t,.052);
    return (n.mid*.54+n.low*.19)*rush+n.top*edge*.99
      +sweep(t,1520,660,.06)*edge*.023+sweep(t,117,62,.04)*edge*.11;
  }},
  dagger:{dry:.145,tail:.074,level:.50,reflection:.10,sample:(t,n)=>
    (.49*n.mid+.63*n.top+.035*sweep(t,1750,1120,.04))*(1-decay(t,.024))*decay(t,.045)},
  fists:{dry:.103,tail:.045,level:.43,reflection:.055,sample:(t,n)=>
    (.22*n.mid+.78*n.low+.11*sweep(t,142,64,.036))*(1-decay(t,.014))*decay(t,.034)},
  grenade:{dry:.18,tail:.085,level:.49,reflection:.12,sample:(t,n)=>
    (.44*n.mid+.43*n.low)*(1-decay(t,.025))*decay(t,.052)
    +(.19*n.top+.048*sine(2090,t))*pulse(t,.012,.020)},
};

const impactSounds={
  stone:{dry:.16,tail:.120,level:.58,reflection:.17,sample:(t,n)=>
    (.65*n.top+.44*n.mid)*decay(t,.009)+.34*sweep(t,310,102,.020)*decay(t,.027)
    +n.mid*(.27*pulse(t,.023,.013)+.17*pulse(t,.055,.012)+.11*pulse(t,.082,.015))},
  metal:{dry:.22,tail:.15,level:.58,reflection:.21,sample:(t,n)=>
    .65*n.top*decay(t,.007)+.24*n.mid*decay(t,.016)+
    (.35*sine(940,t)+.26*sine(1517,t)+.19*sine(2306,t)+.10*sine(3488,t))*decay(t,.058)},
  person:{dry:.119,tail:.071,level:.59,reflection:.08,sample:(t,n)=>
    (.75*n.low+.32*n.mid)*decay(t,.017)+.70*sweep(t,139,56,.021)*decay(t,.030)
    +.13*n.mid*pulse(t,.019,.015)},
  explosion:{dry:.82,tail:.58,level:1.0,reflection:.40,sample:(t,n)=>
    (.78*n.mid+.52*n.top)*decay(t,.018)+1.00*sweep(t,100,26,.06)*decay(t,.24)
    +.92*n.low*decay(t,.27)+.34*n.mid*(pulse(t,.05,.10)+.5*pulse(t,.14,.09)+.3*pulse(t,.26,.12))},
};

const reflections={street:[[.026,.26],[.059,-.16],[.113,.11]],room:[[.009,.53],[.019,-.31],[.034,.24],[.049,.13]]};

function makeCombatBuffer(profile,seed,space){
  const rate=ctx.sampleRate;
  const dry=new Float32Array(Math.ceil(profile.dry*rate));
  const buffer=ctx.createBuffer(1,Math.ceil((profile.dry+profile.tail)*rate),rate);
  const samples=buffer.getChannelData(0);
  const onePole=hz=>1-Math.exp(-2*Math.PI*hz/rate);
  const lowRate=onePole(265),midRate=onePole(2150),echoRate=onePole(space==='room'?3850:2300);
  const bands={top:0,mid:0,low:0};
  let low=0,mid=0,echo=0,peak=0;
  for(let i=0;i<dry.length;i++){
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    const white=seed/2147483648;
    low+=(white-low)*lowRate;mid+=(white-mid)*midRate;
    bands.low=low*2.45;bands.mid=(mid-low)*1.42;bands.top=white-mid;
    const t=i/rate;
    dry[i]=profile.sample(t,bands)*Math.min(1,i/5,(dry.length-i)/Math.ceil(rate*.017));
  }
  const delays=reflections[space].map(([seconds,gain])=>[Math.round(seconds*rate),gain]);
  for(let i=0;i<samples.length;i++){
    let reflected=0;
    for(const [delay,gain] of delays)reflected+=(dry[i-delay]??0)*gain;
    echo+=(reflected-echo)*echoRate;
    samples[i]=((dry[i]??0)+echo*profile.reflection)*Math.min(1,(samples.length-i)/Math.ceil(rate*.016));
    peak=Math.max(peak,Math.abs(samples[i]));
  }
  const normalization=peak>0?.91/peak:1;
  for(let i=0;i<samples.length;i++)samples[i]*=normalization;
  return buffer;
}

function peakCombatSum(){
  let peak=0;
  for(const voice of activeVoices)peak+=voice.peak;
  return peak;
}

function balanceCombat(){
  const now=ctx.currentTime;
  const scale=Math.min(1,combatHeadroom/Math.max(combatHeadroom,peakCombatSum()));
  if(scale===combatScale)return;
  combatMix.gain.cancelScheduledValues(now);
  if(scale<combatScale)combatMix.gain.setValueAtTime(scale,now);
  else combatMix.gain.setTargetAtTime(scale,now,.022);
  combatScale=scale;
}

function releaseVoice(voice,cut=false){
  if(!activeVoices.delete(voice))return;
  voice.source.onended=null;
  if(cut)voice.source.stop();
  for(const node of voice.nodes)node.disconnect();
  balanceCombat();
}

const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));

function spatialSound({position,listener,direction},maxDistance){
  const ears=listener?.position??listener;
  if(!position||!ears)return {gain:1,pan:0,distance:0};
  const x=position.x-ears.x,y=(position.y??0)-(ears.y??0),z=position.z-ears.z;
  const distance=Math.hypot(x,y,z);
  if(!Number.isFinite(distance))return {gain:1,pan:0,distance:0};
  if(distance>=maxDistance)return null;
  const right=listener?.matrixWorld?.elements;
  const lateral=right?x*right[0]+y*right[1]+z*right[2]:x;
  const pan=clamp(lateral/Math.max(distance,1.8),-.87,.87);
  const alignment=direction&&distance>2?-(x*direction.x+y*(direction.y??0)+z*direction.z)/distance:0;
  const facing=1+.12*clamp(alignment||0,-1,1)*clamp((distance-2)/8,0,1);
  const edge=clamp((maxDistance-distance)/12,0,1);
  return {gain:facing*edge/(1+(distance/8.5)**1.42),pan,distance};
}

function playCombat(group,name,profile,options){
  if(ctx?.state!=='running')return;
  options??={};
  const spatial=spatialSound(options,group==='weapon'?80:48);
  if(!spatial){counters.outOfRange++;return;}
  const power=Number.isFinite(options.power)?clamp(options.power,0,1.28):1;
  const level=profile.level*spatial.gain*power;
  if(level<.004)return;
  const priority=level+(group==='weapon'?.18:0);
  if(activeVoices.size>=voiceLimit){
    let weakest=null;
    for(const voice of activeVoices)if(!weakest||voice.priority<weakest.priority)weakest=voice;
    if(weakest.priority>priority){counters.dropped++;return;}
    releaseVoice(weakest,true);
    counters.stolen++;
  }
  const space=options.space==='room'?'room':'street';
  const index=variantIndices.get(name)??0;
  variantIndices.set(name,(index+1)%3);
  const key=`${name}/${space}/${index}`;
  if(!combatBuffers.has(key)){
    const seed=Array.from(key).reduce((v,c)=>Math.imul(v^c.charCodeAt(0),16777619),2166136261);
    combatBuffers.set(key,makeCombatBuffer(profile,seed,space));
  }
  const source=ctx.createBufferSource(),nodes=[source];
  source.buffer=combatBuffers.get(key);
  source.playbackRate.value=[1,.975,1.032][index];
  let tail=source;
  if(spatial.distance>3){
    const air=ctx.createBiquadFilter();
    air.type='lowpass';air.frequency.value=Math.min(ctx.sampleRate*.45,11800/(1+spatial.distance*.105));
    tail=tail.connect(air);nodes.push(air);
  }
  if(ctx.createStereoPanner){
    const stereo=ctx.createStereoPanner();stereo.pan.value=spatial.pan;
    tail=tail.connect(stereo);nodes.push(stereo);
  }
  const gain=ctx.createGain();gain.gain.value=level;
  tail.connect(gain).connect(combatMix);nodes.push(gain);
  const voice={source,nodes,peak:level,priority};
  activeVoices.add(voice);balanceCombat();
  peakVoices=Math.max(peakVoices,activeVoices.size);
  played[group][name]=(played[group][name]??0)+1;
  source.onended=()=>releaseVoice(voice);
  source.start();
}

export const sfx = {
  weapon(type,options={}){
    const name=Object.hasOwn(weaponSounds,type)?type:'pistol';
    playCombat('weapon',name,weaponSounds[name],options);
  },
  impact(material,options={}){
    const name=Object.hasOwn(impactSounds,material)?material:'stone';
    playCombat('impact',name,impactSounds[name],options);
  },
  /** 90s dial-up modem: dialling beeps, answer tone, handshake warble, the famous screech. */
  dialup() {
    [[697, 1209], [770, 1336], [852, 1477], [941, 1336], [697, 1336], [770, 1477]]
      .forEach(([a, b], i) => { tone(a, 0.09, 'sine', i * 0.12, 0.12); tone(b, 0.09, 'sine', i * 0.12, 0.12); });
    const t = 0.85;
    tone(2100, 0.5, 'sine', t, 0.1);
    tone(1200, 0.25, 'square', t + 0.55, 0.06, 2400);
    tone(2400, 0.25, 'square', t + 0.8, 0.06, 1000);
    noise(0.9, 0.18, 6000, t + 1.05);
    tone(1800, 0.9, 'sawtooth', t + 1.05, 0.05, 600);
  },
  /** British phone ring (double ring). */
  ring() { [0, 0.6].forEach((d) => { tone(400, 0.4, 'sine', d, 0.1); tone(450, 0.4, 'sine', d, 0.1); }); },
  crash() { noise(0.45, 0.6, 500); tone(90, 0.3, 'sine', 0, 0.3, 40); },
  pickup() { tone(660, 0.12); tone(990, 0.2, 'square', 0.1); },
  passed() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'square', i * 0.12, 0.13)); },
  failed() { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', i * 0.18, 0.18)); },
  warp() { tone(200, 0.7, 'sawtooth', 0, 0.12, 2400); noise(0.6, 0.2, 3000, 0.1); },
  throw() { noise(0.35, 0.25, 2500); tone(500, 0.3, 'triangle', 0, 0.08, 150); },
  /** Concussion ring after a close blast. */
  stun(power=1){if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime,g=ctx.createGain(),a=ctx.createOscillator(),b=ctx.createOscillator();a.frequency.value=4300;b.frequency.value=3180;g.gain.setValueAtTime(0,t+.12);g.gain.linearRampToValueAtTime(.045*Math.min(1,power),t+.2);g.gain.exponentialRampToValueAtTime(.0008,t+2.1);a.connect(g);b.connect(g);g.connect(master);a.start(t);b.start(t);a.stop(t+2.2);b.stop(t+2.2);a.onended=()=>{a.disconnect();b.disconnect();g.disconnect()}},
  thud() { tone(70, 0.5, 'sine', 0, 0.5, 30); noise(0.3, 0.4, 300); },
  nicked() { [880, 660, 880, 660].forEach((f, i) => tone(f, 0.18, 'square', i * 0.2, 0.12)); tone(80, 0.8, 'sawtooth', 0.8, 0.2, 40); },
  scan() { [880, 1175, 1568].forEach((f, i) => tone(f, 0.1, 'square', i * 0.07, 0.1)); },

  /** Call every frame: engine pitch from speed (m/s). retro = chiptune engine. */
  engine(speed, driving, retro) {
    if (!engine) return;
    const s = Math.min(1, Math.abs(speed) / 24);
    engine.osc.type = retro ? 'square' : 'sawtooth';
    engine.osc.frequency.setTargetAtTime(45 + s * 110, ctx.currentTime, 0.1);
    engine.filter.frequency.setTargetAtTime(retro ? 1800 : 400 + s * 900, ctx.currentTime, 0.1);
    engine.gain.gain.setTargetAtTime(driving ? 0.04 + s * 0.05 : 0, ctx.currentTime, 0.15);
  },
};
