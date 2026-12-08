// Contact belongs to the fast-cut phase of the existing three-beat animation.
export const meleeDuration=id=>id==='knife'?.53:.47;
export class MeleeContactQueue{
  start(action,strike,equipped){this.pending={...action,strike,equipped,at:meleeDuration(action.attack.id)*.43};}
  take(strike,equipped,canAct){
    const p=this.pending;if(!p)return null;
    if(!canAct||p.strike!==strike||p.equipped!==equipped){this.pending=null;return null;}
    if(strike.age<p.at)return null;
    this.pending=null;return p;
  }
}
