const INFO=[
 ['Ember Café','Ember 咖啡馆','茶饮恢复 · 底片线索','Tea & recovery · Story clues','café'],
 ['Strand Corner Shop','Strand 街角商店','护甲补给','Armour supplies','shop'],
 ['Strand Civic Hall','Strand 社区大厅','档案线索 · 剧情交付','Archive clues · Story handover','archive']
];
export function entryInfo(room,language='zh'){
 const item=room.id===8?['British Museum','大英博物馆','大中庭 · 东西展厅','Great Court · East and west galleries','landmark']:room.id===7?['Westminster Abbey','威斯敏斯特教堂','北门 · 大回廊 · 圣母礼拜堂','North door · Cloisters · Lady Chapel','landmark']:room.id===5?['National Gallery','国家美术馆','风景画 · 东西展厅','Landscapes · East and west galleries','landmark']:room.id===6?['Somerset House · Seamen’s Hall','萨默塞特宫 · 水手大厅','水手大厅 · 两侧临河展厅','South Wing · Hall and riverside rooms','landmark']:room.id===4?["St Paul's Cathedral",'圣保罗大教堂','穹顶 · 中殿 · 唱诗席 · 参考重建','Dome · Nave · Quire · Authored interpretation','landmark']:room.id===3?['Westminster Hall','威斯敏斯特大厅','锤梁屋架 · 建筑观览 · 誓约剧情','Hammerbeam roof · Heritage visit · Covenant story','landmark']:INFO[room.id]||[room.name,room.name,'室内体验','Interior','room'];
 return {name:item[language==='en'?0:1],description:item[language==='en'?3:2],kind:item[4],enterable:true};
}
export function interiorDestination(room,language='zh'){
 if(!room?.door||!Number.isFinite(room.door.x)||!Number.isFinite(room.door.z))return null;
 return {x:room.door.x,z:room.door.z,label:entryInfo(room,language).name,id:String(room.id),destinationType:'interior',roomId:room.id,interactionRadius:3.2};
}
