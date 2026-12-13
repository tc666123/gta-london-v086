// game/policeCar.js - a police car that chases you when the police alert is on.
//
// It's a normal DrivableCar (same physics as yours) driven by a tiny "AI":
// follow the road graph around walls, and reverse out if stuck.
// It drives a bit slower than you, so you can get away. Touch = NICKED.
// It gets stopped by giant roadblocks (your thrown scanned object!).

import * as THREE from 'three';
import {StreetProp} from '../living/street-props.mjs?v=0940';
import { DrivableCar } from './car.js?v=0940';
import { nearestPatrolPoint, route } from './police.js';

const CATCH_DISTANCE = 3.6; // metres between car centres = caught

export class PoliceCar {
  constructor(scene, blockedAt, roads, raycast) {
    this.scene = scene;
    this.blockedAt = blockedAt;
    this.roads = roads;
    this.raycast = raycast;
    this.car = null;
    this.active = false;
    this.stuckTime = 0;
    this.reverseTime = 0;
    this.blocked = false; // crashed into a roadblock
    this.gentle = false; // intro mission: chase close behind but never catch
    this.boost = 1; // more wanted stars = faster police
  }

  /** Appear `back` m behind the target car (and `side` m to the side) and start chasing. */
  start(target, freeSpot, back = 45, side = 0) {
    const f = target.forward();
    const behind = { x: target.position.x - f.x * back - f.z * side, z: target.position.z - f.z * back + f.x * side };
    const spawn = this.roads.length ? nearestPatrolPoint(this.roads, behind) : behind;
    const p = freeSpot(spawn.x, spawn.z);
    if (!this.car) {
      this.car = new DrivableCar(p.x, p.z, target.heading, this.blockedAt, 0xf2f4f8);
      this.lights = addLightBar(this.car.mesh);
      for(const l of this.car.mesh.userData.headlights)l.visible=false;
      this.scene.add(this.car.mesh);
    }
    this.car.position.set(p.x, 0, p.z);
    this.car.mesh.rotation.y = target.heading;
    this.car.velocity.set(0, 0, 0);
    this.car.mesh.visible = true;
    this.active = true;
    this.hp = undefined;
    this.dead = false;
    this.blocked = false;
    this.stuckTime = 0;
    this.reverseTime = 0;
    this.replan = 0;
    this.path = [];
  }

  stop() {
    this.active = false;
    if (this.car) this.car.mesh.visible = false;
  }

  /**
   * One frame of chasing. target = the car to chase.
   * Returns 'caught' when it touches the target, otherwise null.
   */
  update(dt, target) {
    if (!this.active) return null;
    // Alternating blue strobes.
    const blink = Math.floor(performance.now() / 180) % 2;
    this.lights[0].material.color.setHex(blink ? 0x1a4dff : 0x111133);
    this.lights[1].material.color.setHex(blink ? 0x111133 : 0x398aff);
    if (this.blocked) { this.car.update(dt, { throttle: 0, brake: 1, steer: 0, handbrake: true }); return null; }

    const c = this.car;
    const dx = target.position.x - c.position.x, dz = target.position.z - c.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < CATCH_DISTANCE && !this.gentle) return 'caught';

    const aim = this.waypoint(dt, c.position, target.position);
    const want = Math.atan2(c.position.x - aim.x, c.position.z - aim.z);
    let diff = want - c.heading;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // -PI..PI
    let input = { throttle: Math.min(1, (Math.abs(diff) > 1.2 ? 0.6 : 0.85) * this.boost), brake: 0, steer: THREE.MathUtils.clamp(diff * 2.5, -1, 1), handbrake: false };

    // Stuck against a wall? Reverse for a second with the wheel turned the other way.
    const holding = this.gentle && dist < 12; // waiting behind you on purpose (intro mission)
    if (Math.abs(c.speed) < 1 && !holding) this.stuckTime += dt; else this.stuckTime = 0;
    if (this.stuckTime > 1.2) { this.reverseTime = 1; this.stuckTime = 0; }
    if (this.reverseTime > 0) {
      this.reverseTime -= dt;
      input = { throttle: 0, brake: 1, steer: -input.steer, handbrake: false };
    }
    // Gentle mode: hang back ~12 m behind you (scary, but can't catch you).
    if (holding) input = { throttle: 0, brake: c.speed > 0.5 ? 0.6 : 0, steer: input.steer, handbrake: false };
    c.update(dt, input);
    return null;
  }

  waypoint(dt, from, target) {
    if (!this.roads.length || this.raycast(from.x, from.z, target.x, target.z) === Infinity) {
      this.replan = 0;
      return target;
    }
    this.replan -= dt;
    if (this.replan <= 0) {
      this.path = route(nearestPatrolPoint(this.roads, from), nearestPatrolPoint(this.roads, target));
      this.replan = 0.5;
    }
    while (this.path.length > 1 && Math.hypot(from.x - this.path[0].x, from.z - this.path[0].z) < 3) {
      this.path.shift();
    }
    return this.path[0] ?? target;
  }
}

// Battenburg panels hug the side sills, leaving the wheel wells unobstructed.
function addLightBar(mesh) {
  const panels=new StreetProp();
  const yellow=0xdde749,blue=0x164991;
  for(const sign of [-1,1]){
    for(let i=0;i<5;i++)for(let j=0;j<2;j++){
      panels.box(.012,.187,.397,.878*sign,.568+j*.191,(i-2)*.4,(i+j)%2?yellow:blue);
    }
    panels.box(.017,.038,3.72,.873*sign,.831,0,yellow);
    panels.box(.064,.08,.178,sign*.44,1.55,.3,0x22252c);
  }
  panels.box(1.19,.039,.202,0,1.591,.3,0x232c37,.013);
  panels.box(.27,.071,.178,0,1.64,.3,0x99a1a4,.018);
  const lights=[-1,1].map(side=>{
    const bar=new StreetProp();
    bar.box(.434,.071,.188,0,0,0,0xffffff,.025);
    const lamp=bar.finish('Roof strobe',new THREE.MeshBasicMaterial({color:0x225eff}));
    lamp.position.set(side*.366,1.64,.3);
    mesh.add(lamp);
    return lamp;
  });
  mesh.add(panels.finish('Patrol / reflective side panels'));
  return lights;
}
