/** Third-person chase camera with wall pull-in. */

import * as THREE from 'three';

const _pivot = new THREE.Vector3();
const _target = new THREE.Vector3();
const _ideal = new THREE.Vector3();
const _head = new THREE.Vector3();
const _tmp = new THREE.Vector3();

const DEFAULT_D = 4.5;
const MIN_D = 2.5;
const MAX_D = 8;
const GROW_SPEED = 6;
const STEP = 0.25;
const SHORT = 0.35;
const MIN_Y = 0.4;
const HIDE_BODY_DIST = 1.0;
const ELEV_MIN = -0.35;
const ELEV_MAX = 1.2;

let ctx = null;

export function init(c) {
  ctx = c;
}

export function createViewState(camera) {
  return {
    camera: camera || null,
    distance: DEFAULT_D,
    pullD: DEFAULT_D,
    firstPerson: false,
    snap: true,
  };
}

export function snapChase(p) {
  if (p.view) p.view.snap = true;
}

function setIdeal(out, p, D, elev) {
  _pivot.set(p.pos.x, p.pos.y + 1.6, p.pos.z);
  const cosE = Math.cos(elev);
  const sinE = Math.sin(elev);
  out.set(
    _pivot.x + Math.sin(p.yaw) * D * cosE,
    _pivot.y + D * sinE,
    _pivot.z + Math.cos(p.yaw) * D * cosE
  );
  return out;
}

/** Max distance along pivot→ideal before hitting a blocked XZ sample (minus SHORT). */
function maxClearDist(p, ideal, blockedAt) {
  _pivot.set(p.pos.x, p.pos.y + 1.6, p.pos.z);
  const dx = ideal.x - _pivot.x;
  const dy = ideal.y - _pivot.y;
  const dz = ideal.z - _pivot.z;
  const dist3 = Math.hypot(dx, dy, dz);
  if (dist3 < 1e-4) return 0;

  const xzLen = Math.hypot(dx, dz);
  if (xzLen < 1e-4) return dist3;

  const steps = Math.max(1, Math.ceil(xzLen / STEP));
  let lastOk = 0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (blockedAt(_pivot.x + dx * t, _pivot.z + dz * t)) {
      const clearAlong = Math.max(0, lastOk * xzLen - SHORT);
      return (clearAlong / xzLen) * dist3;
    }
    lastOk = t;
  }
  return dist3;
}

function placeAtDist(out, p, D, elev) {
  setIdeal(out, p, D, elev);
  return out;
}

export function updateChaseCam(p, dt, blockedAt) {
  const view = p.view;
  const cam = view && view.camera;
  if (!cam) return;

  const L=window.CityWorld?.living,prefs=p.source?.cameraPrefs||{},ads=p.slot===0&&!!L?.aiming;
  const fov=view.firstPerson?(ads?prefs.firstFov*.83:prefs.firstFov):(ads?prefs.thirdFov*.83:prefs.thirdFov);
  if(Number.isFinite(fov)&&Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix();}
  if (p.input && p.input.camDist) {
    view.distance = ctx.clamp(view.distance + p.input.camDist * dt * 4, MIN_D, MAX_D);
  }

  const spd = Math.hypot(p.vel.x, p.vel.z);
  const bob =
    p.pos.y < 0.02 ? Math.sin(p.bob * 2) * 0.035 * (prefs.shake??1) * Math.min(1, spd / 1.5) : 0;

  cam.layers.enableAll();
  // Layer 7 is the courtyard reflector's secondary membership. It must
  // never bypass the local player's body mask when a wall pushes in.
  cam.layers.disable(7);
  cam.layers.disable(9 + p.slot);

  if (view.firstPerson) {
    cam.layers.disable(1 + p.slot);
    cam.position.set(p.pos.x, p.pos.y + 1.68 + bob, p.pos.z);
    cam.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
    view.pullD = view.distance;
    view.snap = false;
    if (p.body) p.body.visible = false;
    return;
  }

  if (p.body) p.body.visible = true;

  const combat=p.slot===0&&(ads||L?.strike?.age<.72);
  view.combatDistance=THREE.MathUtils.damp(view.combatDistance??view.distance,combat?Math.min(view.distance,3.6):view.distance,7,dt);
  const distance=view.combatDistance;
  const elev = ctx.clamp(-p.pitch, ELEV_MIN, ELEV_MAX);
  setIdeal(_ideal, p, distance, elev);
  if(p.flight&&L?.flightSurface)blockedAt=(x,z)=>L.flightSurface(x,z)>p.pos.y+.9;
  const clearD = maxClearDist(p, _ideal, blockedAt);
  const maxD = Math.min(distance, clearD);

  if (view.snap) {
    view.pullD = maxD;
    view.snap = false;
  } else if (maxD < view.pullD) {
    view.pullD = maxD;
  } else {
    view.pullD = Math.min(maxD, view.pullD + GROW_SPEED * dt);
  }

  placeAtDist(_tmp, p, view.pullD, elev);
  // Final safety: if this point is blocked, pull further in
  let d = view.pullD;
  if (blockedAt(_tmp.x, _tmp.z)) {
    d = maxClearDist(p, setIdeal(_ideal, p, distance, elev), blockedAt);
    view.pullD = Math.min(view.pullD, d);
    placeAtDist(_tmp, p, view.pullD, elev);
  }
  cam.position.copy(_tmp);
  if (cam.position.y < MIN_Y) cam.position.y = MIN_Y;

  _target.set(p.pos.x, p.pos.y + 1.45, p.pos.z);
  const shoulderTarget=combat?(prefs.left?-1:1)*.95:0;
  view.shoulder=THREE.MathUtils.damp(view.shoulder??0,shoulderTarget,9,dt);
  const sideX=Math.cos(p.yaw)*view.shoulder,sideZ=-Math.sin(p.yaw)*view.shoulder;
  if(!blockedAt(cam.position.x+sideX,cam.position.z+sideZ)){
    cam.position.x+=sideX;cam.position.z+=sideZ;
    _target.x+=sideX*.52;_target.z+=sideZ*.52;
  }
  // When the boom collapses, looking from head height at the chest
  // points almost straight down. Keep the requested yaw/pitch and use the
  // unobstructed eye point until the chase camera has room again.
  if(view.pullD < HIDE_BODY_DIST){
    cam.position.set(p.pos.x,p.pos.y+1.68,p.pos.z);
    cam.rotation.set(p.pitch,p.yaw,0,'YXZ');
    cam.layers.disable(1+p.slot);
    return;
  }
  if(ads){
    cam.rotation.set(p.pitch,p.yaw,0,'YXZ');
  }else cam.lookAt(_target);

  _head.set(p.pos.x, p.pos.y + 1.6, p.pos.z);
  if (cam.position.distanceTo(_head) < HIDE_BODY_DIST) cam.layers.disable(1 + p.slot);
  else cam.layers.enable(1 + p.slot);
}
