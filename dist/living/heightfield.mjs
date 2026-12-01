export class HeightField{
 constructor(meta,buffer){this.meta=meta;if(buffer.byteLength!==meta.size*meta.size*2)throw new RangeError('Invalid heightfield length');this.values=new Int16Array(buffer)}
 elevation(x,z){const m=this.meta,u=(x-m.x0)/m.runtimeStepMetres,v=(z-m.z0)/m.runtimeStepMetres;if(u<0||v<0||u>m.size-1||v>m.size-1)return null;const i=Math.min(m.size-2,Math.floor(u)),j=Math.min(m.size-2,Math.floor(v)),a=u-i,b=v-j,at=(dx,dz)=>this.values[(j+dz)*m.size+i+dx]*m.heightScale;return (at(0,0)*(1-a)+at(1,0)*a)*(1-b)+(at(0,1)*(1-a)+at(1,1)*a)*b}
}
