export const SEARCH_SECONDS=[0,25,42,60,90,120];
export class PursuitState{
 constructor(){this.state='idle';this.level=0;this.age=0;this.lastKnown=null;this.searchLeft=0;this.observed=false}
 report(level,position,witnessed){if(!witnessed)return false;this.level=Math.max(this.level,level);this.lastKnown={x:position.x,z:position.z};if(this.state==='idle'||this.state==='escaped'){this.state='dispatch';this.age=0}else this.state='pursuit';return true}
 update(dt,visible,position){
  if(!this.level||this.state==='idle'||this.state==='escaped')return;this.age+=dt;this.observed=visible;
  if(this.state==='dispatch'&&this.age<3)return;
  if(visible){this.state='pursuit';this.lastKnown={x:position.x,z:position.z};this.searchLeft=SEARCH_SECONDS[this.level];return}
  if(this.state!=='search'){this.state='search';this.searchLeft=SEARCH_SECONDS[this.level]}
  this.searchLeft-=dt;if(this.searchLeft<=0){this.state='escaped';this.level=0;this.observed=false}
 }
 clear(){this.state='idle';this.level=0;this.lastKnown=null;this.age=0;this.searchLeft=0;this.observed=false}
}
