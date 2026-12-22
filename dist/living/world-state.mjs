// UTC throughout. Solar equations follow the low-order NOAA solar model.
const RAD=Math.PI/180;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:a));
export const WEATHER=Object.freeze({
  clear:{rain:0,cloud:0.08,wind:2},cloudy:{rain:0,cloud:.45,wind:3},overcast:{rain:0,cloud:0.92,wind:4},
  lightRain:{rain:.4,cloud:.9,wind:5},clearing:{rain:.02,cloud:.5,wind:3},
  drizzle:{rain:0.24,cloud:0.85,wind:4},rain:{rain:0.65,cloud:0.96,wind:8},
  storm:{rain:1,cloud:1,wind:16},fog:{rain:0,cloud:0.8,wind:1}
});
export function solarPosition(date,latitude=51.5115,longitude=-0.116){
  const jd=date.getTime()/86400000+2440587.5,t=(jd-2451545)/36525;
  const L=(280.46646+t*(36000.76983+0.0003032*t))%360;
  const M=357.52911+t*(35999.05029-0.0001537*t),e=0.016708634-t*(0.000042037+0.0000001267*t);
  const C=Math.sin(M*RAD)*(1.914602-t*(0.004817+0.000014*t))+Math.sin(2*M*RAD)*(0.019993-0.000101*t)+Math.sin(3*M*RAD)*0.000289;
  const omega=125.04-1934.136*t,lambda=L+C-0.00569-0.00478*Math.sin(omega*RAD);
  const ob=(23+(26+(21.448-t*(46.815+t*(0.00059-t*0.001813)))/60)/60+0.00256*Math.cos(omega*RAD))*RAD;
  const decl=Math.asin(Math.sin(ob)*Math.sin(lambda*RAD)),y=Math.tan(ob/2)**2;
  const eq=4/RAD*(y*Math.sin(2*L*RAD)-2*e*Math.sin(M*RAD)+4*e*y*Math.sin(M*RAD)*Math.cos(2*L*RAD)-0.5*y*y*Math.sin(4*L*RAD)-1.25*e*e*Math.sin(2*M*RAD));
  const minutes=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;
  const hourAngle=(((minutes+eq+4*longitude)%1440+1440)%1440/4-180)*RAD,lat=latitude*RAD;
  const altitude=Math.asin(clamp(Math.sin(lat)*Math.sin(decl)+Math.cos(lat)*Math.cos(decl)*Math.cos(hourAngle),-1,1))/RAD;
  const azimuth=(Math.atan2(Math.sin(hourAngle),Math.cos(hourAngle)*Math.sin(lat)-Math.tan(decl)*Math.cos(lat))/RAD+180+360)%360;
  return {altitude,azimuth};
}
export function qualityPreset(name){
  const p={low:{pixelRatio:0.75,shadowSize:1024,detailDistance:160},mid:{pixelRatio:1,shadowSize:2048,detailDistance:260},high:{pixelRatio:1.5,shadowSize:4096,detailDistance:400}}[name];
  if(!p)throw new RangeError('Unknown quality preset');return {...p};
}
export class WorldState{
  constructor({date='2026-06-21',hours=15.5,timeScale=16,playing=false,weather='overcast',wetness=0.15}={}){
    this.setClock(date,hours);this.timeScale=timeScale;this.playing=playing;this.wetness=clamp(wetness,0,1);this.puddles=0;
    this.setWeather(weather);Object.assign(this,this.target);this.solar=solarPosition(new Date(this.timestamp));
  }
  get date(){return new Date(this.timestamp).toISOString().slice(0,10)}
  get hours(){return (this.timestamp-Date.parse(this.date+'T00:00:00Z'))/3600000}
  setDayMinutes(minutes){if(![60,90,120].includes(minutes))throw new RangeError('Day must last 60, 90 or 120 minutes');this.timeScale=1440/minutes;this.realTime=false}
  setClock(date,hours){
    const t=Date.parse(date+'T00:00:00Z');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==date||!Number.isFinite(hours))throw new RangeError('Invalid UTC date/time');
    this.timestamp=t+clamp(hours,0,23.999999)*3600000;this.solar=solarPosition(new Date(this.timestamp));
  }
  setWeather(name,override={},immediate=false){
    if(!WEATHER[name])throw new RangeError('Unknown weather');this.weather=name;
    const p={...WEATHER[name],...override};this.target={mist:name==='fog'?1:0,rain:clamp(p.rain,0,1),cloud:clamp(p.cloud,0,1),wind:clamp(p.wind,0,30)};
    if(immediate)Object.assign(this,this.target);
  }
  update(dt){
    dt=clamp(dt,0,5);if(this.playing)this.timestamp=this.realTime?Date.now():this.timestamp+dt*clamp(this.timeScale,0,36000)*1000;
    const a=1-Math.exp(-dt/25);for(const k of ['rain','cloud','wind','mist'])this[k]+=(this.target[k]-this[k])*a;
    const dry=(0.0015+Math.max(0,this.solar.altitude)/18000)*(1-this.cloud*0.5);
    this.wetness=clamp(this.wetness+dt*(this.rain*0.014-dry*(1-this.rain)),0,1);
    this.puddles=clamp(this.puddles+dt*(Math.max(0,this.rain-0.3)*0.014-(1-this.rain)*0.0018),0,1);
    this.solar=solarPosition(new Date(this.timestamp));
  }
  get grip(){return 1-this.wetness*0.32-this.puddles*0.1}
  get trafficFactor(){return 1-this.rain*0.28-this.puddles*0.08}
  snapshot(){return {date:this.date,hours:this.hours,weather:this.weather,rain:this.rain,cloud:this.cloud,wind:this.wind,wetness:this.wetness,puddles:this.puddles,grip:this.grip,solar:{...this.solar}}}
}
export class WeatherSchedule{
 constructor(seed=1337){this.seed=seed;this.age=0;this.duration=this.nextDuration();this.history=[]}
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 nextDuration(){return 180+this.random()*120}
 update(dt,current){this.age+=dt;if(this.age<this.duration)return null;this.age=0;this.duration=this.nextDuration();
  const options={clear:['clear','cloudy'],cloudy:['cloudy','clear','overcast'],overcast:['overcast','drizzle','fog'],drizzle:['lightRain','overcast'],lightRain:['rain','drizzle','clearing'],rain:['lightRain','storm'],storm:['rain','lightRain'],fog:['overcast','cloudy'],clearing:['cloudy','clear']}[current]||['overcast'];
  const next=options[Math.floor(this.random()*options.length)];this.history.push({from:current,to:next,duration:this.duration});return next;
 }
}
