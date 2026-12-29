const osm = 'https://www.openstreetmap.org/copyright';

// Margins define gameplay arrival zones in metres around retained map features.
// Only issue titles for named features in this map. No nearest-name fallback.
const civic = [
 ['British Museum','大英博物馆'],['Wilkins Building','伦敦大学学院 · 威尔金斯主楼'],
 ["St Paul's Cathedral",'圣保罗大教堂'],['Royal Courts of Justice','皇家司法院'],
 ['Royal Festival Hall','皇家节日音乐厅'],['Tate Modern','泰特现代美术馆'],
 ['Charing Cross Railway Station','查令十字车站'],['St Martin-in-the-Fields','圣马田教堂'],
 ['St Mary le Strand','河岸圣玛丽教堂']
];
const streets = [
 ['Waterloo Bridge','滑铁卢桥'],['Westminster Bridge','威斯敏斯特桥'],['Millennium Bridge','千禧桥'],
 ['Blackfriars Bridge','黑衣修士桥'],['Golden Jubilee Bridge','金禧桥'],['Southwark Bridge','南华克桥'],
 ['Lambeth Bridge','兰贝斯桥'],['London Bridge','伦敦桥'],['Victoria Embankment','维多利亚堤岸'],
 ['Trafalgar Square','特拉法加广场'],['Covent Garden','考文特花园'],['Whitehall','白厅街'],
 ['Piccadilly Circus','皮卡迪利广场'],['Fleet Street','舰队街'],['The Mall','林荫路'],
 ['Regent Street','摄政街'],['Oxford Street','牛津街'],['Aldwych','奥德维奇'],
 ['Charing Cross Road','查令十字路'],['Holborn','霍尔本'],['Ludgate Hill','卢德盖特山'],
 ['Southwark Street','南华克街'],['Westminster Bridge Road','威斯敏斯特桥路']
];
const mappedPlaces = [
 ...[...civic,...streets].map(([name,zh],i)=>{
   const building=i<civic.length, bridge=name.endsWith(' Bridge');
   return {id:name.toLowerCase().replaceAll("'","").replaceAll(' ','-'), name,zh,
    type:building?'landmark':bridge?'bridge':'street',collection:building?'b':'roads',
    margin:building?9:bridge?6:10,maxHeight:building?50:30,priority:building?46:bridge?15:8,
    ...(name==='Millennium Bridge'?{since:2000}:{}),reference:osm};
 }),

  {
    id: 'strand', zh: '河岸街', name: 'Strand', type: 'street', collection: 'roads',
    margin: 12, maxHeight: 24, priority: 10, reference: osm,
  },
  {
    id: 'westminster', zh: '威斯敏斯特', name: 'Parliament Square', displayName: 'Westminster',
    description: 'Parliament Square', type: 'vicinity', collection: 'roads',
    margin: 12, maxHeight: 24, priority: 20, reference: osm,
  },
  {
    id: 'somerset-house', zh: '萨默塞特府', name: 'Somerset House', type: 'landmark', collection: 'b',
    margin: 6, maxHeight: 35, priority: 55,
    reference: 'https://historicengland.org.uk/listing/the-list/list-entry/1237041',
  },
  {
    id: 'palace-of-westminster', zh: '威斯敏斯特宫', name: 'Palace of Westminster', type: 'landmark', collection: 'b',
    margin: 9, maxHeight: 42, priority: 50,
    reference: 'https://www.parliament.uk/about/living-heritage/building/palace/architecture/palacestructure/towers-of-parliament/',
  },
  {
    id: 'westminster-abbey', zh: '威斯敏斯特教堂', name: 'Westminster Abbey', type: 'landmark', collection: 'b',
    margin: 12, maxHeight: 38, priority: 60,
    reference: 'https://www.westminster-abbey.org/history/explore-our-history/architecture',
  },
  {
    id: 'elizabeth-tower', zh: '伊丽莎白塔', name: 'Elizabeth Tower', type: 'landmark', collection: 'b',
    margin: 16, maxHeight: 57, priority: 70,
    reference: 'https://www.parliament.uk/about/living-heritage/building/palace/big-ben/facts-figures/',
  },
];

function makePath(encoded, closed) {
  const points = [];
  const bounds = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (let i = 0; i < encoded.length; i += 2) {
    const x = encoded[i] / 10;
    const z = encoded[i + 1] / 10;
    points.push({ x, z });
    bounds.minX = Math.min(bounds.minX, x);
    bounds.maxX = Math.max(bounds.maxX, x);
    bounds.minZ = Math.min(bounds.minZ, z);
    bounds.maxZ = Math.max(bounds.maxZ, z);
  }
  return { points, bounds, closed };
}

function distanceSquaredToSegment(x, z, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lengthSquared = dx * dx + dz * dz;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lengthSquared)) : 0;
  return (x - a.x - t * dx) ** 2 + (z - a.z - t * dz) ** 2;
}

function containsPath(path, { x, z }, margin) {
  const { bounds, points, closed } = path;
  if (x < bounds.minX - margin || x > bounds.maxX + margin ||
      z < bounds.minZ - margin || z > bounds.maxZ + margin) return false;

  let inside = false;
  const marginSquared = margin * margin;
  for (let i = closed ? 0 : 1, j = closed ? points.length - 1 : 0; i < points.length; j = i++) {
    const a = points[j];
    const b = points[i];
    if (distanceSquaredToSegment(x, z, a, b) <= marginSquared) return true;
    if (closed && (a.z > z) !== (b.z > z) && x < a.x + (z - a.z) * (b.x - a.x) / (b.z - a.z)) inside = !inside;
  }
  return inside;
}

function makeVicinity(latLonToWorld, lat, lon, radius) {
  const center = latLonToWorld(lat, lon);
  return {
    bounds: { type: 'vicinity', lat, lon, center, radius },
    contains: ({ x, z }, padding = 0) => (x - center.x) ** 2 + (z - center.z) ** 2 <= (radius + padding) ** 2,
  };
}

export function createLocationRegistry({ city, latLonToWorld }) {
  const registry = [];
  for (const { collection, margin, reference, ...place } of mappedPlaces) {
    const nameId = city.names.indexOf(place.name);
    if (nameId === -1) continue;
    const closed = collection === 'b';
    const paths = (city[collection] ?? [])
      .filter(feature => feature.n === nameId && !feature.pt && feature.repairOf == null)
      .map(feature => makePath(feature.p, closed));
    if (!paths.length) continue;

    // The named footprint leaves the open courtyard outside its outline. A
    // 25 m core stays inside the courtyard modeled in city-landmarks.js.
    const court = place.id === 'somerset-house' && latLonToWorld
      ? makeVicinity(latLonToWorld, 51.5110775, -.1171475, 25)
      : null;
    registry.push({
      displayName: place.name,
      ...place,
      source: {
        data: 'city-data.js', feature: `${collection}: ${place.name}`, reference, attribution: osm,
        ...(court && { supplemental: 'city-landmarks.js: Fountain Court, verified center in docs/landmarks.md' }),
      },
      bounds: { type: closed ? 'footprint' : 'road-corridor', margin, paths, ...(court && { court: court.bounds }) },
      contains: (point, padding = 0) => court?.contains(point, padding) ||
        paths.some(path => containsPath(path, point, margin + padding)),
    });
  }

  if (latLonToWorld && city.names.includes('London Eye')) {
    // The riverside waypoint is the in-game foot-travel check in index.html.
    // The small radius covers the promenade approach to the observation wheel.
    registry.push({
      id: 'london-eye', zh: '伦敦眼', name: 'London Eye', displayName: 'London Eye', type: 'vicinity',
      priority: 45, maxHeight: 38, since: 2000, landOnly: true,
      source: {
        data: 'index.html', feature: 'London Eye riverside foot-travel waypoint',
        reference: 'https://www.londoneye.com/about-us/history/',
      },
      ...makeVicinity(latLonToWorld, 51.50336, -.11965, 21),
    });
  }
  return registry.sort((a, b) => b.priority - a.priority);
}

export function locationAt(registry, point, {
  retained = null, year = 2026, isWater = () => false, height = point?.y,
} = {}) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.z) || !Number.isFinite(height)) return null;

  for (const place of registry) {
    const padding = place === retained ? 4 : 0;
    if (height < -4 - padding || height > place.maxHeight + padding || year < (place.since ?? 0)) continue;
    if (place.contains(point, padding) && (!place.landOnly || !isWater(point.x, point.z))) return place;
  }
  return null;
}
