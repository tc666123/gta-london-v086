const TAU=Math.PI*2,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*(3-2*t);
export function wingClearanceTuck(surface,x,y,z){
 for(let i=0;i<8;i++){const angle=i*TAU/8;for(const distance of [1.2,2.5])if(surface(x+Math.cos(angle)*distance,z+Math.sin(angle)*distance)>y+.65)return .96;}
 return 0;
}
export const FLIGHT_PROFILES=Object.freeze({
 takeoff:{frequency:1.08,amplitude:.72,fold:.24,pitch:-.08},
 climb:{frequency:1.28,amplitude:.76,fold:.34,pitch:-.12},
 hover:{frequency:.92,amplitude:.59,fold:.27,pitch:0},
 fly:{frequency:1.05,amplitude:.53,fold:.24,pitch:.57},
 turn:{frequency:1.00,amplitude:.56,fold:.31,pitch:.54},
 glide:{frequency:.58,amplitude:.065,fold:.025,pitch:1.00},
 dive:{frequency:.64,amplitude:.045,fold:.035,pitch:1.28},
 braking:{frequency:.95,amplitude:.48,fold:.37,pitch:-.25},
 descent:{frequency:.80,amplitude:.40,fold:.28,pitch:.06},
 landing:{frequency:.90,amplitude:.47,fold:.33,pitch:-.18},
});
// A choreography model inspired by asymmetric power/recovery strokes. It does
// not solve aerodynamics. Physics and pose consume this same phase and power.
export function sampleFlightMotion(out,state,phase,speed=0,bank=0,altitude=10,age=10){
 const p=FLIGHT_PROFILES[state]||FLIGHT_PROFILES.hover,t=((phase%1)+1)%1;
 const down=t<.43,q=down?t/.43:(t-.43)/.57;
 out.stroke=down?1-2*ease(q):-1+2*ease(q);
 out.power=down?Math.sin(Math.PI*q)**2:0;
 out.recovery=down?0:Math.sin(Math.PI*q);
 out.frequency=p.frequency;out.phase=t;
 out.amplitude=p.amplitude*clamp(.66+altitude*.24,.66,1);
 out.elbow=p.fold*out.recovery;
 out.wrist=.14*Math.sin(TAU*t-.7)+out.recovery*.12;
 out.primary=.07*Math.sin(TAU*t-1.2)+out.recovery*.09;
 out.secondary=.04*Math.sin(TAU*t-.35);
 out.pitch=p.pitch*(state==='fly'||state==='turn'?clamp(speed/12,.2,1):1);
 out.bank=clamp(bank,-.65,.65);out.preparation=state==='takeoff'?1-ease(clamp(age/.3,0,1)):0;
 return out;
}
