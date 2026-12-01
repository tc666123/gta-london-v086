import { createLocationRegistry, locationAt } from './location-registry.mjs';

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
  element.lang = 'en';
  element.setAttribute('role', 'status');
  element.setAttribute('aria-atomic', 'true');
  element.style.setProperty('--location-duration', `${visibleSeconds}s`);

  const title = doc.createElement('div');
  title.className = 'location-banner-title';
  const description = doc.createElement('div');
  description.className = 'location-banner-description';
  element.append(title, description);
  root.append(element);
  let displayed = null;

  function show(place) {
    if (place === displayed) return;
    displayed = place;
    if (!place) {
      element.removeAttribute('data-active');
      title.textContent = '';
      description.textContent = '';
      return;
    }

    const objectiveBottom = doc.getElementById('mission')?.getBoundingClientRect().bottom ?? 0;
    element.style.setProperty('--location-objective-bottom', `${objectiveBottom}px`);
    title.textContent = place.displayName;
    description.textContent = place.description ?? '';
    element.setAttribute('data-active', '');
  }

  return {
    update(position, dt, mode) {
      const place = tracker.update(position, dt, mode);
      show(place);
      return place;
    },
    reset() {
      tracker.reset();
      show(null);
    },
  };
}
