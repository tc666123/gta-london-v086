const INFO=[
 ['Ember Café','Ember 咖啡馆','茶饮恢复 · 底片线索','Tea & recovery · Story clues','café'],
 ['Strand Corner Shop','Strand 街角商店','护甲补给','Armour supplies','shop'],
 ['Strand Civic Hall','Strand 社区大厅','档案线索 · 剧情交付','Archive clues · Story handover','archive']
];
export function entryInfo(room,language='zh'){
 const item=INFO[room.id]||[room.name,room.name,'室内体验','Interior','room'];
 return {name:item[language==='en'?0:1],description:item[language==='en'?3:2],kind:item[4],enterable:true};
}
export function interiorDestination(room,language='zh'){
 if(!room?.door||!Number.isFinite(room.door.x)||!Number.isFinite(room.door.z))return null;
 return {x:room.door.x,z:room.door.z,label:entryInfo(room,language).name,id:String(room.id),destinationType:'interior',roomId:room.id,interactionRadius:3.2};
}
