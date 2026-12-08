// Keep the louder recorded sirens while leaving space for engines and rotor noise.
export function connectCityOutput(context,master){
 const limiter=context.createDynamicsCompressor();
 limiter.threshold.value=-5;limiter.knee.value=5;limiter.ratio.value=12;
 limiter.attack.value=.003;limiter.release.value=.2;
 // Web Audio's compressor applies automatic makeup gain. Reserve output margin
 // explicitly instead of treating compression as a guaranteed brick-wall ceiling.
 const headroom=context.createGain();headroom.gain.value=.75;
 master.connect(limiter).connect(headroom).connect(context.destination);return limiter;
}
