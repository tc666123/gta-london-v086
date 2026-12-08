export function towerLevel(distance,mobile=false){if(!Number.isFinite(distance)||distance>650)return null;return distance<(mobile?260:110)?mobile?'mid':'near':distance<280?'mid':'far';}
export function liveClockLayers(tower){return tower.children.filter(o=>o.isGroup&&o.children.some(c=>c.isMesh&&c.geometry?.type==='CircleGeometry'));}
