import * as THREE from 'three';
import {connectCityOutput} from './audio-output.mjs?v=0894';
import {loadSirenBuffers,updateRecordedSiren} from './recorded-sirens.mjs?v=0892';
// CC0 London police field recordings with a synthesized fallback. Eight engine voices
// are pooled; recording sources crossfade only when a siren mode changes.
export class CityAudio{
  constructor(W){this.W=W;this.volume=0.35;this.voices=[];this.tick=0;this.started=false;this.forward=new THREE.Vector3();this.up=new THREE.Vector3();this.rotation=new THREE.Quaternion();this.listenerPos=new THREE.Vector3();this.axis=new THREE.Vector3(0,1,0);
    const unlock=()=>this.start();addEventListener('pointerdown',unlock,{once:true});addEventListener('keydown',unlock,{once:true});
  }
  prepare(){this.start();this.ctx?.suspend().catch(()=>{});}
  start(){
    if(this.started){this.ctx?.resume();return}this.started=true;
    try{
      const c=this.ctx=new AudioContext({sampleRate:48000,latencyHint:'interactive'});this.master=c.createGain();this.master.gain.value=this.volume;this.limiter=connectCityOutput(c,this.master);
      this.cabin=c.createBiquadFilter();this.cabin.type='lowpass';this.cabin.frequency.value=12000;this.cabin.connect(this.master);
      // A single room send. Reflections decay rapidly behind hard glass in
      // the café, more slowly under the long roof and dome. No per-frame nodes.
      this.roomSend=c.createGain();this.roomSend.gain.value=0;
      const tail=c.createDelay(.4),absorb=c.createBiquadFilter(),loss=c.createGain();
      tail.delayTime.value=.083;absorb.frequency.value=2900;loss.gain.value=.32;
      this.cabin.connect(this.roomSend).connect(tail).connect(absorb).connect(this.master);
      absorb.connect(loss).connect(tail);this.absorb=absorb;this.loss=loss;
      const buffer=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=buffer.getChannelData(0);let brown=0;
      for(let i=0;i<d.length;i++){brown=(brown+Math.random()*0.04-0.02)/1.02;d[i]=brown*5;}
      const src=c.createBufferSource();src.buffer=buffer;src.loop=true;this.rainGain=c.createGain();this.rainGain.gain.value=0;
      const high=c.createBiquadFilter();high.type='highpass';high.frequency.value=500;src.connect(high).connect(this.rainGain).connect(this.cabin);src.start();
      // A single distant diesel and its cavitation, spatialised to the nearest
      // moving hull. Reuse the ambient noise bed and the game's volume/room bus.
      const band=c.createBiquadFilter(),spray=c.createBiquadFilter(),motor=c.createOscillator();
      const prop=c.createGain(),wash=c.createGain(),out=c.createGain(),pan=c.createStereoPanner();
      band.type='bandpass';band.Q.value=2.4;band.frequency.value=103;
      spray.type='bandpass';spray.frequency.value=1050;spray.Q.value=.65;
      wash.gain.value=.55;prop.gain.value=.033;out.gain.value=0;
      src.connect(band).connect(out);src.connect(spray).connect(wash).connect(out);
      motor.frequency.value=55;motor.connect(prop).connect(out);motor.start();
      out.connect(pan).connect(this.cabin);
      this.ferry={out,pan,band,motor,wash,next:0};
      for(let i=0;i<8;i++){
        const osc=c.createOscillator(),filter=c.createBiquadFilter(),gain=c.createGain(),panner=c.createPanner();
        osc.type='sawtooth';osc.frequency.value=45;filter.type='lowpass';filter.frequency.value=250;gain.gain.value=0;
        Object.assign(panner,{panningModel:'HRTF',distanceModel:'inverse',refDistance:5,maxDistance:180,rolloffFactor:1.5});
        osc.connect(filter).connect(gain).connect(panner).connect(this.cabin);osc.start();this.voices.push({osc,filter,gain,panner});
      }
      this.sirens=[];
      for(let i=0;i<4;i++){
        // Soft British two-tone (A4 / D5): sine body plus a quiet octave-down, rounded by a low-pass. No harsh upper harmonics.
        const osc=c.createOscillator(),sub=c.createOscillator(),subGain=c.createGain(),fallbackGain=c.createGain(),gain=c.createGain(),panner=c.createPanner(),filter=c.createBiquadFilter();fallbackGain.connect(filter);
        osc.type='sine';osc.frequency.value=440;sub.type='sine';sub.frequency.value=220;subGain.gain.value=.38;sub.connect(subGain).connect(fallbackGain);sub.start();gain.gain.value=0;filter.type='lowpass';filter.frequency.value=1500;
        Object.assign(panner,{panningModel:'HRTF',distanceModel:'inverse',refDistance:7,maxDistance:260,rolloffFactor:1.3});
        osc.connect(fallbackGain);filter.connect(gain).connect(panner).connect(this.cabin);osc.start();this.sirens.push({osc,sub,fallbackGain,gain,panner,filter,hi:false,next:0,pitch:[1,1.045,.965,1.09][i],dop:1,pos:new THREE.Vector3()});
      }
      // Pursuit soundscape: shared noise, per-car engines, and the helicopter (blade-slap, rotor thump, tail whine).
      const NB=this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate),nd=NB.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
      this.engines=[];
      for(let i=0;i<4;i++){const o1=c.createOscillator(),o2=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain(),pn=c.createPanner(),o2g=c.createGain();
        o1.type='sawtooth';o2.type='square';o1.frequency.value=48;o2.frequency.value=24;o2g.gain.value=.6;f.type='lowpass';f.frequency.value=260;f.Q.value=.7;g.gain.value=0;
        Object.assign(pn,{panningModel:'HRTF',distanceModel:'inverse',refDistance:8,maxDistance:240,rolloffFactor:1.4});
        o1.connect(f);o2.connect(o2g).connect(f);f.connect(g).connect(pn).connect(this.cabin);o1.start();o2.start();this.engines.push({o1,o2,f,g,pn,dop:1})}
      const hv=this.heli={};
      {const lfo=c.createOscillator(),lfo2=c.createOscillator(),mix=c.createGain(),filt=c.createBiquadFilter(),gain=c.createGain(),pn=c.createPanner();
       lfo.type='sine';lfo.frequency.value=12;lfo2.type='sine';lfo2.frequency.value=52;
       const slap=c.createBufferSource();slap.buffer=NB;slap.loop=true;const sbp=c.createBiquadFilter();sbp.type='bandpass';sbp.frequency.value=200;sbp.Q.value=.9;const sg=c.createGain(),sm=c.createGain();sg.gain.value=9;sm.gain.value=.5;const sl=c.createGain();sl.gain.value=.48;lfo.connect(sl).connect(sm.gain);slap.connect(sbp).connect(sg).connect(sm).connect(mix);
       const th=c.createOscillator(),tg=c.createGain(),tm=c.createGain();th.type='sine';th.frequency.value=46;tg.gain.value=.5;tm.gain.value=.5;const tl=c.createGain();tl.gain.value=.5;lfo.connect(tl).connect(tm.gain);th.connect(tm).connect(tg).connect(mix);
       const wn=c.createBufferSource();wn.buffer=NB;wn.loop=true;wn.playbackRate.value=1.3;const wbp=c.createBiquadFilter();wbp.type='bandpass';wbp.frequency.value=2500;wbp.Q.value=3;const wg=c.createGain(),wm=c.createGain();wg.gain.value=1.4;wm.gain.value=.55;const wl=c.createGain();wl.gain.value=.4;lfo2.connect(wl).connect(wm.gain);wn.connect(wbp).connect(wg).connect(wm).connect(mix);
       filt.type='lowpass';filt.frequency.value=7000;gain.gain.value=0;
       Object.assign(pn,{panningModel:'HRTF',distanceModel:'inverse',refDistance:34,maxDistance:520,rolloffFactor:1.0});
       mix.connect(filt).connect(gain).connect(pn).connect(this.cabin);slap.start();wn.start();th.start();lfo.start();lfo2.start();
       Object.assign(hv,{lfo,lfo2,th,slap,wn,filt,gain,pn,last:new THREE.Vector3(),have:false,dop:1})}
      this.live=0;c.resume();
    }catch(e){this.error=e.message;}
  }
  // Every pursuit vehicle is a positional voice: distance roll-off, HRTF panning, Doppler shift and building occlusion.
  pursuit(dt,t,p,muffled){
    this.pt=(this.pt||0)-dt;const lvl=this.W.living?.pursuit?.level||0;
    if(lvl>0&&!this.sirenLoading){this.sirenLoading=loadSirenBuffers(this.ctx).then(buffers=>{this.sirenBuffers=buffers;this.sirenSource='London CC0 field recording';}).catch(error=>{this.sirenError=error.message;});}
    if(this.pt<=0||!this.patrols){this.pt=.2;this.patrols=(window.game?.squad||[]).filter(v=>v.active&&v.car).sort((a,b)=>a.car.position.distanceToSquared(p)-b.car.position.distanceToSquared(p)).slice(0,4)}
    const rel=this._rel??=new THREE.Vector3(),C=343;
    for(let i=0;i<4;i++){
      const patrol=this.patrols[i],voice=this.sirens[i],eng=this.engines[i],car=patrol?.car,pos=car?.position;
      const dist=pos?Math.hypot(pos.x-p.x,pos.z-p.z):Infinity,audible=!!patrol&&dist<320&&lvl>0;
      let dop=1,blocked=false;
      if(audible){rel.set(pos.x-p.x,0,pos.z-p.z).normalize();const vr=(car.velocity?car.velocity.x*rel.x+car.velocity.z*rel.z:0);dop=C/(C+Math.max(-60,Math.min(60,vr)));
        blocked=this.W.raycast(p.x,p.z,pos.x,pos.z)<dist-1;voice.pos.copy(pos);
        for(const pn of [voice.panner,eng.pn]){pn.positionX.value=pos.x;pn.positionY.value=1.4;pn.positionZ.value=pos.z}
        const speed=car.velocity?Math.hypot(car.velocity.x,car.velocity.z):0;
        eng.o1.frequency.setTargetAtTime((36+speed*3.1)*dop,t,.1);eng.o2.frequency.setTargetAtTime((18+speed*1.55)*dop,t,.1);eng.f.frequency.setTargetAtTime(190+speed*26,t,.15)}
      voice.dop=dop;voice.on=audible;
      if(this.sirenBuffers){voice.fallbackGain.gain.setTargetAtTime(0,t,.15);updateRecordedSiren(this.ctx,voice,this.sirenBuffers,{audible,distance:dist,speed:car?.velocity?.length?.()||0,doppler:dop,index:i});}
      const m=muffled?.35:1;
      voice.gain.gain.setTargetAtTime(audible?(blocked?.08:this.sirenBuffers?2.2:.2)*m:0,t,.35);voice.filter.frequency.setTargetAtTime(blocked||muffled?700:this.sirenBuffers?6500:1500,t,.25);
      eng.g.gain.setTargetAtTime(audible?(blocked?.07:.2)*m:0,t,.3)}
    // helicopter
    const hs=this.W.living?.heat?.heliState?.(),h=this.heli;
    if(h){const on=!!hs?.on&&(lvl>=3||hs.dying);
      if(on){const hp=hs.pos;h.pn.positionX.value=hp.x;h.pn.positionY.value=hp.y;h.pn.positionZ.value=hp.z;
        let vr=0;if(h.have&&dt>0){rel.set(hp.x-p.x,hp.y-p.y,hp.z-p.z).normalize();vr=((hp.x-h.last.x)*rel.x+(hp.y-h.last.y)*rel.y+(hp.z-h.last.z)*rel.z)/dt}h.last.copy(hp);h.have=true;
        const dop=C/(C+Math.max(-70,Math.min(70,vr)));h.dop+=(dop-h.dop)*Math.min(1,dt*6);
        const rate=hs.dying?Math.max(4,(h.lfo.frequency.value||12)-dt*3):(11.4+Math.max(0,hs.level-3)*.9+(hs.burst?.7:0));
        h.lfo.frequency.setTargetAtTime(rate*h.dop,t,.15);h.lfo2.frequency.setTargetAtTime(52*h.dop,t,.2);h.th.frequency.setTargetAtTime((hs.dying?34:46)*h.dop,t,.2);h.slap.playbackRate.setTargetAtTime(h.dop,t,.2);h.wn.playbackRate.setTargetAtTime(1.3*h.dop*(hs.dying?.7:1),t,.3);
        h.filt.frequency.setTargetAtTime(muffled?700:7000,t,.25);h.gain.gain.setTargetAtTime((hs.dying?1.6:1.2)*(muffled?.5:1),t,.3)}
      else{h.have=false;h.gain.gain.setTargetAtTime(0,t,.4)}}
  }
  // One-shot positional sounds (gunfire / rockets) from the vehicle-combat module.
  burst(kind,pos){
    const c=this.ctx;if(!c||c.state!=='running'||this.live>16)return;const t=c.currentTime,rocket=kind==='rocket',len=rocket?1.7:.16;
    const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),pn=c.createPanner();src.buffer=this.noise;
    f.type=rocket?'bandpass':'lowpass';f.frequency.setValueAtTime(rocket?500:2800,t);if(rocket){f.frequency.exponentialRampToValueAtTime(2800,t+1.3);f.Q.value=1.1}else f.frequency.exponentialRampToValueAtTime(300,t+.14);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(rocket?.5:.55,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+len);
    Object.assign(pn,{panningModel:'HRTF',distanceModel:'inverse',refDistance:rocket?30:18,maxDistance:400,rolloffFactor:1.2});pn.positionX.value=pos.x;pn.positionY.value=pos.y||1.5;pn.positionZ.value=pos.z;
    src.connect(f).connect(g).connect(pn).connect(this.cabin);this.live++;src.onended=()=>{this.live--;pn.disconnect()};src.start(t,Math.random()*1.5);src.stop(t+len+.05);
    if(!rocket){const o=c.createOscillator(),og=c.createGain(),pn2=c.createPanner();o.type='sine';o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(48,t+.1);og.gain.setValueAtTime(.5,t);og.gain.exponentialRampToValueAtTime(.001,t+.12);Object.assign(pn2,{panningModel:'HRTF',distanceModel:'inverse',refDistance:18,maxDistance:400,rolloffFactor:1.2});pn2.positionX.value=pos.x;pn2.positionY.value=pos.y||1.5;pn2.positionZ.value=pos.z;o.connect(og).connect(pn2).connect(this.cabin);o.start(t);o.stop(t+.15);o.onended=()=>pn2.disconnect()}
  }
  update(dt,state,cabin){
    if(!this.ctx)return;const c=this.ctx,t=c.currentTime,cam=this.W.camera,p=this.listenerPos.copy(cam.position),l=c.listener;const room=this.W.living?.interiors?.active;if(room){const d=room.door,yaw=d.yaw,x=p.x,z=p.z-4.5;p.set(d.x+x*Math.cos(yaw)+z*Math.sin(yaw),p.y,d.z+z*Math.cos(yaw)-x*Math.sin(yaw));}
    this.master.gain.setTargetAtTime(this.volume,t,0.15);this.cabin.frequency.setTargetAtTime(room?1600:cabin?900:14000,t,0.2);
    if(this.lastRoom!==room){this.lastRoom=room;
      this.roomSend.gain.setTargetAtTime(room?[.075,.036,.11,.21,.28][room.id]??.08:0,t,.3);
      this.absorb.frequency.setTargetAtTime(room?.id===4?3800:2200,t,.2);
      this.loss.gain.setTargetAtTime(room?.id===4?.68:room?.id===3?.53:.22,t,.3);
    }
    if(this.ferry&&t>=this.ferry.next){
      const {out,pan,band,motor,wash}=this.ferry;
      this.ferry.next=t+.09;
      let near=null,d2=148*148;
      if(!room&&!this.W.living?.paused)for(const v of this.W.riverTraffic?.fleet||[]){
        const r=v.boat.position.distanceToSquared(p);
        if(r<d2){d2=r;near=v}
      }
      const d=Math.sqrt(d2);
      out.gain.setTargetAtTime(near?.boat?.visible ? .58*(1-d/148)**2:0,t,.23);
      if(near){
        const a=near.boat.position,b=near.speed||3;
        const side=(a.x-p.x)*cam.matrixWorld.elements[0]+(a.z-p.z)*cam.matrixWorld.elements[2];
        pan.pan.setTargetAtTime(Math.max(-.88,Math.min(.88,side/Math.max(1,d))),t,.15);
        band.frequency.setTargetAtTime(68+7*b,t,.37);motor.frequency.setTargetAtTime(39+3.7*b,t,.43);
        wash.gain.setTargetAtTime(.12+b*.097,t,.26);
      }
    }
    this.rainGain.gain.setTargetAtTime((state.rain*0.38+state.wind/300)*(room?.21:cabin?.35:1),t,0.2);
    if(l.positionX){for(const [key,val] of [['positionX',p.x],['positionY',p.y],['positionZ',p.z]])l[key].value=val;
      cam.getWorldQuaternion(this.rotation);this.forward.set(0,0,-1).applyQuaternion(this.rotation);this.up.set(0,1,0).applyQuaternion(this.rotation);if(room)this.forward.applyAxisAngle(this.axis,room.door.yaw);
      for(const a of ['X','Y','Z']){l['forward'+a].value=this.forward[a.toLowerCase()];l['up'+a].value=this.up[a.toLowerCase()];}}
    this.pursuit(dt,t,p,cabin||!!room);
    this.tick+=dt;if(this.tick<0.15)return;this.tick=0;
    const patrols=this.patrols;
    this.sirens?.forEach((voice,i)=>{
      if(this.sirenBuffers||voice.gain.gain.value<.0005&&!voice.on)return;
      if(voice.next<t)voice.next=t+i*.23;
      while(voice.next<t+.35){const f=(voice.hi?587.33:440)*voice.pitch*voice.dop;voice.osc.frequency.setTargetAtTime(f,voice.next,.05);voice.sub.frequency.setTargetAtTime(f/2,voice.next,.05);voice.hi=!voice.hi;voice.next+=.62}
    });
    const nearby=this.W.traffic().filter(v=>!v.parked&&v.type!=='bike'&&Math.hypot(v.x-p.x,v.z-p.z)<180).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,8);
    this.voices.forEach((v,i)=>{const car=nearby[i];v.gain.gain.setTargetAtTime(car?(cabin?0.012:0.025):0,t,0.15);if(!car)return;
      v.osc.frequency.setTargetAtTime((/bus|routemaster/.test(car.type)?25:35)+Math.abs(car.speed)*(/bus|routemaster/.test(car.type)?3.9:6),t,0.12);v.filter.frequency.setTargetAtTime(200+Math.abs(car.speed)*25,t,0.12);
      v.panner.positionX.value=car.x;v.panner.positionY.value=1;v.panner.positionZ.value=car.z;
    });
  }
}
