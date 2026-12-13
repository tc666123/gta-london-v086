import {entryInfo} from './entrance-catalog.mjs';
import { createLocationRegistry, locationAt } from './location-registry.mjs?v=0940';

const gameplayModes = new Set(['walk', 'drive', 'strand', 'flight']);
const dwellSeconds = 1.35;
const visibleSeconds = 3.2;
const cooldownSeconds = 4.8;
const repeatSeconds = 14;

export function createLocationTracker({
  registry, getYear = () => 2026, groundHeight = () => 0, isWater,
}) {
  const lastAnnouncement = new Map();
  let clock = 0;
  let nextAnnouncement = 0;
  let lastPosition = null;
  let visit = null;
  let visitAnnounced = false;
  let pending = null;
  let pendingFor = 0;
  let banner = null;
  let hideAt = 0;

  function clearPending() {
    pending = null;
    pendingFor = 0;
  }

  function reset() {
    lastAnnouncement.clear();
    nextAnnouncement = 0;
    clock = 0;
    lastPosition = null;
    visit = null;
    visitAnnounced = false;
    banner = null;
    hideAt = 0;
    clearPending();
  }

  function update(position, dt, mode) {
    if (!gameplayModes.has(mode) || !position ||
        !Number.isFinite(position.x) || !Number.isFinite(position.y) || !Number.isFinite(position.z)) {
      clearPending();
      banner = null;
      return null;
    }

    const delta = Number.isFinite(dt) ? Math.max(0, Math.min(.2, dt)) : 0;
    const { x, y, z } = position;
    // This exceeds the distance reachable by gameplay movement over one update.
    if (lastPosition && Math.hypot(x - lastPosition.x, y - lastPosition.y, z - lastPosition.z) > 40) reset();
    lastPosition = { x, y, z };
    clock += delta;

    const height = y - groundHeight(x, z);
    const match = locationAt(registry, position, { retained: visit, height, year: getYear(), isWater });
    if (match === visit) {
      clearPending();
    } else {
      if (match !== pending) {
        pending = match;
        pendingFor = 0;
      } else {
        pendingFor += delta;
      }
      if (!match || pendingFor >= dwellSeconds) {
        visit = match;
        visitAnnounced = match !== null && clock < (lastAnnouncement.get(match.id) ?? -Infinity) + repeatSeconds;
        clearPending();
      }
    }

    if (banner && (clock >= hideAt || banner !== match)) banner = null;
    if (visit && visit === match && !visitAnnounced && clock >= nextAnnouncement) {
      banner = visit;
      hideAt = clock + visibleSeconds;
      nextAnnouncement = clock + cooldownSeconds;
      lastAnnouncement.set(visit.id, clock);
      visitAnnounced = true;
    }
    return banner;
  }

  return { update, reset };
}

export function createLocationBanner({
  city, latLonToWorld, getYear, groundHeight, isWater, root = document.body,
}) {
  const registry = createLocationRegistry({ city, latLonToWorld });
  const tracker = createLocationTracker({ registry, getYear, groundHeight, isWater });
  const doc = root.ownerDocument;
  const element = doc.createElement('div');
  element.className = 'location-banner';
  element.dataset.noI18n = '';
  element.setAttribute('role','status');
  element.setAttribute('aria-atomic','true');
  element.style.setProperty('--location-duration',visibleSeconds+'s');
  element.innerHTML = `<div class="loc-crest" aria-hidden="true">
    <i></i><svg viewBox="-60 -22 120 44" fill="none" stroke="currentColor" stroke-width="1.1">
      <g id="loc-feathers"><path d="M-6 6 Q-24 -9 -57 -13 Q-49 -5 -34 -4 L-48 -4 Q-41 2 -26 3 L-36 4 Q-29 9 -16 9 L-23 11 L-9 13"/>
      <path d="M-49 -10 Q-22 -6 -8 8 M-36 -1 Q-20 1 -10 9 M-26 6 L-12 10"/></g>
      <use href="#loc-feathers" transform="scale(-1 1)"/>
      <circle r="12" stroke-opacity=".68"/><circle r="15" stroke-dasharray="1 3"/>
      <path d="M0 -19 L4 -4 12 0 4 4 0 20 -4 4 -12 0 -4 -4Z" fill="#e2aa60"/><path d="M0 -15 1 0 0 15 -1 0Z" fill="white" stroke="#fff7d7"/>
    </svg><i></i></div>
    <div class="location-banner-title" lang="en"></div>
    <div class="location-banner-description"></div>`;
  const title=element.children[1],subtitle=element.children[2];
  root.append(element);
  let displayed=null, lastRoom=null, roomAge=0;
  function show(place){
    if(displayed===place)return;
    displayed=place;
    element.removeAttribute('data-active');
    if (!place){title.textContent=subtitle.textContent='';return;}
    const name=place.displayName;
    title.textContent=name;
    const zh=globalThis.GtaPresentation?.language!=='en';
    subtitle.textContent=zh?place.zh:place.description||place.zh;
    subtitle.lang=zh||!place.description?'zh-Hans':'en';
    element.style.setProperty('--letters',Math.max(9,name.length));
    element.dataset.kind=place.type;
    void element.offsetWidth;
    element.setAttribute('data-active',place.id);
  }
  return {
    update(position, dt, mode, room=null, blocked=false) {
      if(!mode||blocked){show(null);tracker.update(null,0,null);return null;}
      if(room!==lastRoom){lastRoom=room;roomAge=0;show(null);tracker.update(null,0,null);}
      if(room){
        const prev=roomAge;roomAge+=Math.min(.2,Math.max(0,dt));
        if(prev<.45&&roomAge>=.45)show({id:'interior-'+room.id,type:'interior',displayName:entryInfo(room,'en').name,zh:entryInfo(room,'zh').name,description:'Interior'});
        if(roomAge>.45+visibleSeconds)show(null);
        return displayed;
      }
      const place=tracker.update(position,dt,mode);
      show(place);return place;
    },
    reset(){tracker.reset();lastRoom=null;roomAge=0;show(null);}
  };
}
