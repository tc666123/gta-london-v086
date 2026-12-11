import {CovenantCampaign} from './covenant-campaign.mjs?v=0910';
import {CabMystery} from './night-cab.mjs?v=0910';
import {CovenantState} from './covenant-state.mjs?v=0900';
export class Progress{
 constructor(save={}){if(!save||typeof save!=='object')save={};this.stage=Number.isInteger(save.stage)&&save.stage>=0&&save.stage<=4?save.stage:0;if(this.stage===3)this.stage=2;this.photos=[...new Set(Array.isArray(save.photos)?save.photos.filter(n=>Number.isInteger(n)&&n>=0&&n<6):[])];this.driveDone=save.driveDone===true;this.money=Number.isFinite(save.money)&&save.money>=0?Math.min(100000,save.money):0;this.driving=null;this.covenant=new CovenantState(save.covenant);this.campaign=new CovenantCampaign(save.campaign||save.covenant);this.nightCab=new CabMystery(save.nightCab);this.campaignPhotos=Object.fromEntries(Object.entries(save.campaignPhotos||{}).filter(([k,v])=>['court-photo','gate-photo'].includes(k)&&typeof v==='string'&&v.length<100));this.campaignHistory=(Array.isArray(save.campaignHistory)?save.campaignHistory:[]).filter(q=>q&&typeof q.text==='string'&&q.text.length<1500).slice(-80);}
 event(name){const next={delivery:[0,1],cafe:[1,2],release:[2,4],package:[2,3],escape:[3,4],arrest:[3,2]}[name];if(!next||this.stage!==next[0])return false;this.stage=next[1];return true}
 photo(id){if(!Number.isInteger(id)||id<0||id>=6||this.photos.includes(id))return false;this.photos.push(id);return true}
 startDrive(){if(this.driveDone)return false;this.driving={time:90,distance:0,state:'active'};return true}
 drive(dt,distance,crashed){const d=this.driving;if(!d||d.state!=='active')return false;d.time-=Math.max(0,dt);if(crashed||d.time<=0||distance>15){d.state='failed';return false}d.distance+=Math.max(0,distance);if(d.distance>=500){d.state='passed';this.driveDone=true;return true}return false}
 snapshot(){return {campaign:this.campaign.snapshot(),nightCab:this.nightCab.snapshot(),campaignHistory:this.campaignHistory,campaignPhotos:this.campaignPhotos,covenant:this.covenant.snapshot(),version:3,stage:this.stage,photos:[...this.photos],driveDone:this.driveDone,money:this.money}}
 get objective(){return ['第一章 · 初来乍到：完成任意一单原版配送。','第二章 · 遗失的底片：前往「Ember Café」，向店主询问。','第二章 · 线索：前往「Strand Civic Hall」询问档案员。','第三章 · 夜行底片：带着包裹摆脱追捕；被捕后可回大厅重试。','故事已完成 · 继续配送、摄影或驾驶挑战。'][this.stage]}
}
