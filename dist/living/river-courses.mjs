import {CatmullRomCurve3,Vector3} from 'three';
// Surveyed in game metres. Turn inside each reach: existing decks do not
// have the overhead clearance for two-storey boats at this waterline.
export const courses=[
 [[24,291],[92,248],[247,194],[418,166],[627,163],[694,181],[704,225],[656,250],[450,246],[270,268],[124,313],[54,352],[12,340]],
 [[-298,698],[-250,715],[-252,778],[-330,908],[-349,1040],[-379,1090],[-424,1065],[-429,982],[-412,862],[-360,752]],
 [[-430,1265],[-374,1295],[-385,1440],[-427,1640],[-443,1767],[-497,1796],[-532,1752],[-514,1580],[-476,1380]],
 [[-282,515],[-241,438],[-173,369],[-131,363],[-114,399],[-152,457],[-215,520]],
 [[974,170],[1067,166],[1138,199],[1112,261],[1020,247],[959,217]],
 [[1291,197],[1354,186],[1449,220],[1435,270],[1374,263],[1300,245]]
];
const wrap=(k,n)=>(k%n+n)%n;
export function makeCourse(nodes){
 const curve=new CatmullRomCurve3(nodes.map(([x,z])=>new Vector3(x,0,z)),true);
 curve.arcLengthDivisions=nodes.length*70;
 const length=curve.getLength(),n=Math.ceil(length/1.65),step=length/n;
 const samples=curve.getSpacedPoints(n),at=i=>samples[wrap(i,n)];
 const times=[0],velocity=[],turn=[];
 // Integrate travel time once so vessels slow BEFORE bends, stay in phase
 // and return through the seam without a change of heading or velocity.
 for(let i=0;i<n;i++){
  const a=at(i-10),b=at(i),c=at(i+10);
  turn[i]=Math.atan2((b.z-a.z)*(c.x-b.x)-(b.x-a.x)*(c.z-b.z),(b.z-a.z)*(c.z-b.z)+(b.x-a.x)*(c.x-b.x));
 }
 for(let i=0;i<n;i++){
  let bend=0;
  for(let k=-8;k<=18;k+=2)bend+=Math.abs(turn[wrap(i+k,n)])/14;
  velocity[i]=2.45+3.15/(1+18*bend*bend);
  times.push(times[i]+step/velocity[i]);
 }
 const period=times[n];
 function distance(t){
  const elapsed=wrap(t,period);let l=0,r=n;
  while(r-l>1){const m=(l+r)>>1;if(times[m]<=elapsed)l=m;else r=m}
  return l*step+(elapsed-times[l])*velocity[l];
 }
 function point(d,out){
  const t=wrap(d,length)/step,i=Math.floor(t);
  return out.copy(samples[i]).lerp(samples[i+1],t-i);
 }
 return {period,length,distance,point,turn:d=>turn[Math.floor(wrap(d,length)/step)],speed:d=>velocity[Math.floor(wrap(d,length)/step)]};
}
