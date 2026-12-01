import * as THREE from 'three';
// Original synthesized voices, no downloaded recordings. Eight spatial voices
// are reused; no allocation of AudioNodes in the frame loop.
export class CityAudio{
  constructor(W){this.W=W;this.volume=0.35;this.voices=[];this.tick=0;this.started=false;this.forward=new THREE.Vector3();this.up=new THREE.Vector3();this.rotation=new THREE.Quaternion();this.listenerPos=new THREE.Vector3();this.axis=new THREE.Vector3(0,1,0);
    const unlock=()=>this.start();addEventListener('pointerdown',unlock,{once:true});addEventListener('keydown',unlock,{once:true});
  }
  prepare(){this.start();this.ctx?.suspend().catch(()=>{});}
  start(){
    if(this.started){this.ctx?.resume();return}this.started=true;
    try{
      const c=this.ctx=new AudioContext();this.master=c.createGain();this.master.gain.value=this.volume;this.master.connect(c.destination);
      this.cabin=c.createBiquadFilter();this.cabin.type='lowpass';this.cabin.frequency.value=12000;this.cabin.connect(this.master);
      const buffer=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=buffer.getChannelData(0);let brown=0;
      for(let i=0;i<d.length;i++){brown=(brown+Math.random()*0.04-0.02)/1.02;d[i]=brown*5;}
      const src=c.createBufferSource();src.buffer=buffer;src.loop=true;this.rainGain=c.createGain();this.rainGain.gain.value=0;
      const high=c.createBiquadFilter();high.type='highpass';high.frequency.value=500;src.connect(high).connect(this.rainGain).connect(this.cabin);src.start();
      for(let i=0;i<8;i++){
        const osc=c.createOscillator(),filter=c.createBiquadFilter(),gain=c.createGain(),panner=c.createPanner();
        osc.type='sawtooth';osc.frequency.value=45;filter.type='lowpass';filter.frequency.value=250;gain.gain.value=0;
        Object.assign(panner,{panningModel:'HRTF',distanceModel:'inverse',refDistance:5,maxDistance:180,rolloffFactor:1.5});
        osc.connect(filter).connect(gain).connect(panner).connect(this.cabin);osc.start();this.voices.push({osc,filter,gain,panner});
      }
      this.sirens=[];
      for(let i=0;i<2;i++){
        const osc=c.createOscillator(),gain=c.createGain(),panner=c.createPanner(),filter=c.createBiquadFilter();
        osc.type='triangle';gain.gain.value=0;filter.type='lowpass';filter.frequency.value=2100;
        Object.assign(panner,{panningModel:'HRTF',distanceModel:'inverse',refDistance:7,maxDistance:260,rolloffFactor:1.3});
        osc.connect(filter).connect(gain).connect(panner).connect(this.cabin);osc.start();this.sirens.push({osc,gain,panner,filter});
      }c.resume();
    }catch(e){this.error=e.message;}
  }
  update(dt,state,cabin){
    if(!this.ctx)return;const c=this.ctx,t=c.currentTime,cam=this.W.camera,p=this.listenerPos.copy(cam.position),l=c.listener;const room=this.W.living?.interiors?.active;if(room){const d=room.door,yaw=d.yaw,x=p.x,z=p.z-4.5;p.set(d.x+x*Math.cos(yaw)+z*Math.sin(yaw),p.y,d.z+z*Math.cos(yaw)-x*Math.sin(yaw));}
    this.master.gain.setTargetAtTime(this.volume,t,0.15);this.cabin.frequency.setTargetAtTime(cabin?900:14000,t,0.2);
    this.rainGain.gain.setTargetAtTime((state.rain*0.38+state.wind/300)*(cabin?0.35:1),t,0.2);
    if(l.positionX){for(const [key,val] of [['positionX',p.x],['positionY',p.y],['positionZ',p.z]])l[key].value=val;
      cam.getWorldQuaternion(this.rotation);this.forward.set(0,0,-1).applyQuaternion(this.rotation);this.up.set(0,1,0).applyQuaternion(this.rotation);if(room)this.forward.applyAxisAngle(this.axis,room.door.yaw);
      for(const a of ['X','Y','Z']){l['forward'+a].value=this.forward[a.toLowerCase()];l['up'+a].value=this.up[a.toLowerCase()];}}
    this.tick+=dt;if(this.tick<0.15)return;this.tick=0;
    const patrols=(window.game?.squad||[]).filter(v=>v.active).sort((a,b)=>a.car.position.distanceToSquared(p)-b.car.position.distanceToSquared(p));
    this.sirens?.forEach((voice,i)=>{
      const patrol=patrols[i],pos=patrol?.car.position,distance=pos?.distanceTo(p)??Infinity;
      const audible=!!patrol&&distance<260&&(this.W.living?.pursuit?.level||0)>0;
      const blocked=audible&&this.W.raycast(p.x,p.z,pos.x,pos.z)<Math.hypot(pos.x-p.x,pos.z-p.z)-1;
      voice.gain.gain.setTargetAtTime(audible?(blocked?.016:.045):0,t,.23);
      voice.filter.frequency.setTargetAtTime(blocked?650:2400,t,.2);
      if(!audible)return;
      const cycle=(t+i*.4)%12,yelp=cycle>8,freq=yelp?900+360*Math.sin(t*18):720+420*Math.sin(t*2.4);
      voice.osc.frequency.setTargetAtTime(freq,t,.035);
      voice.panner.positionX.value=pos.x;voice.panner.positionY.value=1.4;voice.panner.positionZ.value=pos.z;
    });
    const nearby=this.W.traffic().filter(v=>!v.parked&&v.type!=='bike'&&Math.hypot(v.x-p.x,v.z-p.z)<180).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,8);
    this.voices.forEach((v,i)=>{const car=nearby[i];v.gain.gain.setTargetAtTime(car?(cabin?0.012:0.025):0,t,0.15);if(!car)return;
      v.osc.frequency.setTargetAtTime(35+Math.abs(car.speed)*6,t,0.12);v.filter.frequency.setTargetAtTime(200+Math.abs(car.speed)*25,t,0.12);
      v.panner.positionX.value=car.x;v.panner.positionY.value=1;v.panner.positionZ.value=car.z;
    });
  }
}
