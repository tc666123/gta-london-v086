const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Ground movement retains its accepted free-look bearing. Flight uses the
// current view for directional input; mouse-only orbit never turns the body.
export function steerPlayer(p,input,dt){
 const first=!!p.view?.firstPerson,moving=Math.hypot(input.moveX,input.moveY)>.06,angle=Math.atan2(input.moveX,input.moveY);
 if(first||p.bodyYaw==null)p.bodyYaw=p.yaw;
 if(first||p.flight||!moving||p.moveAngle==null||Math.abs(wrap(angle-p.moveAngle))>.035){p.travelYaw=p.yaw;p.moveAngle=moving?angle:null;}
 const bearing=p.travelYaw??p.yaw,turn=wrap(bearing-angle-p.bodyYaw);
 p.bankTarget=moving&&!first?Math.max(-.65,Math.min(.65,turn)):0;
 if(moving&&!first)p.bodyYaw+=turn*(1-Math.exp(-Math.max(0,dt)*(p.flight?10:15)));
 return bearing;
}
