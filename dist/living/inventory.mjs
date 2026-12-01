export const WEAPONS=Object.freeze({
 fists:{name:'徒手',damage:18,range:2,interval:.65,capacity:0,reload:0,pellets:1},
 pistol:{name:'手枪',damage:27,range:60,interval:.3,capacity:12,reload:1.5,pellets:1,spread:.009},
 smg:{name:'冲锋枪',damage:16,range:45,interval:.09,capacity:30,reload:2,pellets:1,spread:.025},
 shotgun:{name:'霰弹枪',damage:11,range:24,interval:.95,capacity:6,reload:2.6,pellets:7,spread:.075},
 knife:{name:'仪式剑',damage:36,range:1.6,interval:.55,capacity:0,reload:0,pellets:1},
 grenade:{name:'手榴弹',damage:85,range:25,interval:1.1,capacity:3,reload:0,pellets:1,blastRadius:7},
 dagger:{name:'短刃',damage:24,range:1.2,interval:.38,capacity:0,reload:0,pellets:1}
});

const unlimitedAmmo=Object.freeze(Object.fromEntries(
 Object.entries(WEAPONS).filter(([,weapon])=>weapon.capacity>0).map(([id])=>[id,Infinity])
));

export class Inventory{
 constructor(){this.current='fists';this.health=100;this.armour=0;this.cooldown=0;this.alive=true;this.money=0}
 get magazines(){return unlimitedAmmo}
 get reserve(){return unlimitedAmmo}
 get reloading(){return 0}
 equip(id){if(!Object.hasOwn(WEAPONS,id))throw new RangeError('Unknown weapon');this.current=id}
 update(dt){this.cooldown=Math.max(0,this.cooldown-dt)}
 fire(){
  if(!this.alive)return {ok:false,reason:'dead'};
  if(this.cooldown>0)return {ok:false,reason:'busy'};
  const weapon=WEAPONS[this.current];
  this.cooldown=weapon.interval;
  return {ok:true,...weapon,id:this.current};
 }
 damage(amount){amount=Number.isFinite(amount)?Math.max(0,amount):0;const armour=Math.min(this.armour,amount*.6);this.armour-=armour;this.health=Math.max(0,this.health-amount+armour);this.alive=this.health>0;return this.health}
 respawn(){this.health=100;this.armour=0;this.alive=true;this.cooldown=0}
 snapshot(){return {health:this.health,armour:this.armour,current:this.current}}
 restore(save){
  if(!save||typeof save!=='object')return;
  const percentage=(value,previous)=>Number.isFinite(value)?Math.max(0,Math.min(100,value)):previous;
  this.health=percentage(save.health,this.health);
  this.armour=percentage(save.armour,this.armour);
  if(Object.hasOwn(WEAPONS,save.current))this.current=save.current;
  this.alive=this.health>0;
  this.cooldown=0;
 }
}
