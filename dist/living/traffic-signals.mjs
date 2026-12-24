// UK Highway Code, light signals controlling traffic. Timing is simulated.
// https://www.gov.uk/guidance/the-highway-code/light-signals-controlling-traffic
const phaseOffset = 19;
const cycle = phaseOffset * 2;
const stopLineSetback = 3;
const crossingSetback = 3.5;
const crossingHalfDepth = 1.6;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const roadGrip = grip => clamp(grip, .5, 1);
const cycleTime = (time, axis) => ((time + axis * phaseOffset) % cycle + cycle) % cycle;

export const axisFor = (tx, tz) => Math.abs(tx) > Math.abs(tz) ? 0 : 1;

export function lightAt(time, axis) {
  const step = cycleTime(time, axis);
  if (step < 12) return 'green';
  if (step < 15) return 'amber';
  if (step < 36) return 'red';
  return 'red-amber';
}

export function signalLampMask(phase) {
  return [phase === 'red' || phase === 'red-amber', phase === 'amber' || phase === 'red-amber',
    phase === 'green' || phase === 'green-arrow'];
}

export function pedestrianLightAt(time, axis) {
  const step = cycleTime(time, axis);
  // Allow a start after the end of the vehicle amber, leaving time before
  // red with amber. Anyone still on the crossing can continue on red.
  return step >= 16 && step < 30 ? 'green' : 'red';
}

export function signalAllowsEntry(phase, {
  gap = Infinity, speed = 0, grip = 1, junctionClear = true, movement, allowedTurns = [],
} = {}) {
  if (!junctionClear) return false;
  if (phase === 'green') return true;
  if (phase === 'green-arrow') return allowedTurns.includes(movement);
  if (phase !== 'amber' || speed <= .05) return false;
  const stoppingDistance = speed * .35 + speed ** 2 / (2 * 6 * roadGrip(grip));
  return gap < stoppingDistance;
}

function indexRoadEdges(edges) {
  const roads = new Map();
  for (const edge of edges) {
    if (!roads.has(edge.r)) roads.set(edge.r, []);
    roads.get(edge.r).push(edge);
  }
  return roads;
}

function projectOnEdge(edge, x, z, limit) {
  let result = null;
  let best = limit * limit;
  for (let i = 1; i < edge.pts.length; i++) {
    const [ax, az] = edge.pts[i - 1];
    const [bx, bz] = edge.pts[i];
    const dx = bx - ax;
    const dz = bz - az;
    const lengthSquared = dx * dx + dz * dz;
    if (!lengthSquared) continue;
    const fraction = clamp(((x - ax) * dx + (z - az) * dz) / lengthSquared, 0, 1);
    const distanceSquared = (x - ax - fraction * dx) ** 2 + (z - az - fraction * dz) ** 2;
    if (distanceSquared > best) continue;
    best = distanceSquared;
    result = edge.cum[i - 1] + fraction * Math.sqrt(lengthSquared);
  }
  return result;
}

export function bindTrafficControls({ signalPoints, crossingPoints, vehicleEdges, pedestrianEdges, frame }) {
  const vehicleRoads = indexRoadEdges(vehicleEdges);
  const pedestrianRoads = indexRoadEdges(pedestrianEdges);
  for (const [x, z] of signalPoints) {
    const road = frame(x, z, 8);
    if (!road || road.r.kind !== 'car') continue;
    for (const edge of vehicleRoads.get(road.r) ?? []) {
      const at = projectOnEdge(edge, road.px, road.pz, 1.5);
      if (at === null || edge.sig.some(signal => Math.abs(signal.at - at) < 1)) continue;
      edge.sig.push({ at, axis: axisFor(road.tx, road.tz), x: road.px, z: road.pz });
    }
  }

  const crossings = [];
  for (const [x, z, kind] of crossingPoints) {
    const road = frame(x, z, 6);
    if (!road || road.r.kind !== 'car' || !vehicleRoads.has(road.r)) continue;
    const crossing = {
      id: crossings.length, kind, x: road.px, z: road.pz, tx: road.tx, tz: road.tz,
      axis: axisFor(road.tx, road.tz), halfWidth: road.r.w * .5,
      crossers: new Set(), waiters: new Set(),
    };
    let bound = false;
    for (const roads of [vehicleRoads, pedestrianRoads]) {
      for (const edge of roads.get(road.r) ?? []) {
        const at = projectOnEdge(edge, crossing.x, crossing.z, 1.5);
        if (at === null) continue;
        edge.crossings ??= [];
        if (edge.crossings.some(entry => Math.abs(entry.at - at) < 1.2 && entry.crossing.kind === kind)) continue;
        edge.crossings.push({ at, crossing });
        bound = true;
      }
    }
    if (bound) crossings.push(crossing);
  }
  return { crossings };
}

function gapToControl(vehicle, edge, forward, distance, at, setback) {
  const routeAt = forward ? at : edge.len - at;
  return distance + routeAt - vehicle.s - vehicle.len / 2 - setback;
}

export function stoppingGap(vehicle, time, { grip = 1, junctionClear = () => true } = {}) {
  const edge = vehicle.e;
  let gap = Infinity;
  function scanSignals(controlEdge,forward,routeDistance){
    for (const signal of controlEdge.sig ?? []) {
      const distance=gapToControl(vehicle,controlEdge,forward,routeDistance,signal.at,stopLineSetback);
      if(distance<-.15)continue;
      const phase=lightAt(time,signal.axis),allowed=signalAllowsEntry(phase,{
        gap:distance,speed:vehicle.v,grip,
        junctionClear:(phase!=='green'&&phase!=='amber')||distance>28||junctionClear(signal,vehicle,{edge:controlEdge,forward}),
      });
      if(!allowed)gap=Math.min(gap,Math.max(0,distance));
    }
  }
  scanSignals(edge,vehicle.fwd,0);
  if(vehicle.next)scanSignals(vehicle.next.e,vehicle.next.fwd,edge.len);

  function crossingGap(crossingEdge, forward, distance) {
    for (const { at, crossing } of crossingEdge.crossings ?? []) {
      const mustYield = crossing.crossers.size || (crossing.kind === 1 && crossing.waiters.size);
      if (!mustYield && (crossing.kind !== 2 || pedestrianLightAt(time, crossing.axis) !== 'green')) continue;
      const clearance = gapToControl(vehicle, crossingEdge, forward, distance, at, crossingSetback);
      if (clearance >= -.15) {
        gap = Math.min(gap, Math.max(0, clearance));
      } else if (crossing.crossers.size) {
        const distanceToCrossing = clearance + crossingSetback - crossingHalfDepth;
        if (distanceToCrossing >= -.15) gap = Math.min(gap, Math.max(0, distanceToCrossing));
      }
    }
  }

  crossingGap(edge, vehicle.fwd, 0);
  if (vehicle.next) crossingGap(vehicle.next.e, vehicle.next.fwd, edge.len);
  return gap;
}

export function followingSpeed(gap, grip = 1) {
  const wet = 1 - roadGrip(grip);
  return Math.max(0, (gap - 1.1 - 2.8 * wet) / (1.39 + 1.8 * wet));
}

export function speedAtStop(gap, grip = 1) {
  return gap <= .10 ? 0 : Math.min(Math.sqrt(8 * roadGrip(grip) * gap), gap * 1.4);
}

export function stepTrafficSpeed(speed, target, dt, grip = 1) {
  return speed + clamp(target - speed, -6 * roadGrip(grip) * dt, 2.5 * roadGrip(grip) * dt);
}

export function crossingHasTraffic(crossing, actor, grip = 1) {
  const dx = (actor.px ?? actor.x) - crossing.x;
  const dz = (actor.pz ?? actor.z) - crossing.z;
  const along = dx * crossing.tx + dz * crossing.tz;
  const across = dx * crossing.tz - dz * crossing.tx;
  if (Math.abs(across) > crossing.halfWidth + 1) return false;
  const heading = Math.sin(actor.yaw) * crossing.tx + Math.cos(actor.yaw) * crossing.tz;
  const extent = Math.abs(heading) * actor.len / 2 + (1 - Math.abs(heading)) * 1.25;
  const distance = Math.abs(along) - extent - crossingHalfDepth;
  if (distance <= 0) return true;
  const speed = actor.v ?? Math.hypot(actor.vx ?? 0, actor.vz ?? 0);
  const approaching = along * heading < 0;
  const reactionTime = crossing.kind === 0 ? 2.25 : 1;
  return approaching && speed > .15 && distance < speed * reactionTime + speed ** 2 / (12 * roadGrip(grip));
}

export function clearPedestrianCrossing(pedestrian) {
  const state = pedestrian.crossing;
  if (!state) return;
  state.crossing.crossers.delete(pedestrian);
  state.crossing.waiters.delete(pedestrian);
  pedestrian.crossing = null;
}

function pedestrianPose({ crossing, from, distance }, walking, state) {
  const side = Math.sign(from);
  const offset = from - side * distance;
  return {
    x: crossing.x + crossing.tz * offset, z: crossing.z - crossing.tx * offset,
    y: .07, yaw: Math.atan2(-side * crossing.tz, side * crossing.tx), walking,
    state, crossingId: crossing.id,
  };
}

export function updatePedestrianCrossing(pedestrian, {
  time, dt, speed = pedestrian.v, clear = () => true, walkable = () => true,
}) {
  if (pedestrian.crossing && pedestrian.crossing.edge !== pedestrian.e) clearPedestrianCrossing(pedestrian);
  let current = pedestrian.crossing;
  if (!current) {
    if (pedestrian.useCrossings === false || time < (pedestrian.crossingCooldown ?? 0)) return null;
    for (const { at, crossing } of pedestrian.e.crossings ?? []) {
      const anchor = pedestrian.fwd ? at : pedestrian.e.len - at;
      const delta = anchor - pedestrian.s;
      if (delta < -.07 || delta > speed * dt + .1) continue;
      const side = (pedestrian.fwd ? 1 : -1) * pedestrian.side;
      const from = side * (crossing.halfWidth + pedestrian.off);
      const length = Math.abs(from) * 2;
      current = { crossing, edge: pedestrian.e, anchor, from, length, distance: 0, since: time, entered: false };
      const kerb=pedestrianPose(current,false);
      if(Number.isFinite(pedestrian.x)&&Math.hypot(kerb.x-pedestrian.x,kerb.z-pedestrian.z)>speed*dt+.15){
        current=null;continue;
      }
      let traversable=true;
      // Both kerbs can be clear while a bollard/wall blocks the middle. Do not
      // reserve a crossing that the pedestrian cannot finish (and lock traffic).
      const samples=Math.max(2,Math.ceil(length/.3));
      for(let n=0;n<=samples;n++){const point=pedestrianPose({...current,distance:length*n/samples},false);if(!walkable(point.x,point.z)){traversable=false;break;}}
      if(!traversable){pedestrian.crossingCooldown=time+5;return null;}
      pedestrian.crossing = current;
      pedestrian.s = anchor;
      crossing.waiters.add(pedestrian);
      break;
    }
    if (!current) return null;
  }

  const { crossing } = current;
  if (!current.entered) {
    const permits = crossing.kind !== 2 || pedestrianLightAt(time, crossing.axis) === 'green';
    if (!permits || !clear(crossing)) {
      if (time - current.since > cycle + 4) {
        clearPedestrianCrossing(pedestrian);
        pedestrian.crossingCooldown = time + 8;
        return null;
      }
      return pedestrianPose(current, false, crossing.kind === 2 ? 'waiting-signal' : 'waiting-gap');
    }
    current.entered = true;
    crossing.waiters.delete(pedestrian);
    crossing.crossers.add(pedestrian);
  }

  const distance = Math.min(current.length, current.distance + speed * dt);
  const pose = pedestrianPose({ ...current, distance }, true, 'crossing');
  if (!walkable(pose.x, pose.z)) return pedestrianPose(current, false, 'crossing');
  current.distance = distance;
  if (distance === current.length) {
    pedestrian.side *= -1;
    pedestrian.s = current.anchor + .12;
    pedestrian.crossingCooldown = time + 8;
    clearPedestrianCrossing(pedestrian);
  }
  return pose;
}
