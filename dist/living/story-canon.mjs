// Canonical chapter names follow the user's complete narrative design, not objective labels.
export const CHAPTERS=[
 {id:'prologue',number:'PROLOGUE',zh:'坠落的守誓者',en:'The Fallen Keeper',phases:['dormant','rescue','carry']},
 {id:'act1',number:'ACT I',zh:'底片中的失落之城',en:'The City Beneath the Film',phases:['nora','photograph','archive','witness']},
 {id:'act2',number:'ACT II',zh:'第十三声钟响',en:'The Thirteenth Bell',phases:['bell','passage','infiltration']},
 {id:'act3',number:'ACT III',zh:'泰晤士河的回声',en:'Echoes of the Thames',phases:['riverChoice','riverRescue','riverPursuit','recovery']},
 {id:'act4',number:'ACT IV',zh:'审判与自由',en:'Judgement and Freedom',phases:['memory','verdict','ritual']},
 {id:'epilogue',number:'EPILOGUE',zh:'余波',en:'What Remains',phases:['complete']}
];
export const chapterForPhase=(phase,recoveryFrom)=>CHAPTERS.find(c=>c.phases.includes(phase==='recovery'&&recoveryFrom==='infiltration'?'infiltration':phase))||CHAPTERS[0];
export const BACKGROUND=[
 {key:'the-oath',label:'THE THAMES COVENANT',zhTitle:'一座仍在醒来的城市',enTitle:'A city still waking',zh:'多年前，一场暴雨让伦敦的救援陷入瘫痪。守誓者与人类见证者建立了「河潮之誓」，暂时保护等待救援的人。',en:'Years ago, a violent storm overwhelmed London’s rescue services. A Keeper and human witnesses formed the Thames Covenant to shelter people until help could reach them.'},
 {key:'the-erasure',label:'LONDON · AFTER THE RAIN',zhTitle:'有些名字，正在消失',enTitle:'Some names are disappearing',zh:'那场灾难已经过去，誓约却没有结束。城市照常运转，登记簿与记忆开始出现空白：有人仍然活着，却再也没有人记得他们的名字。',en:'The disaster passed, but the Covenant never ended. The city goes on. Gaps appear in its registers and memories: people are still alive, yet their names are being forgotten.'},
 {key:'the-keeper',label:'THE FALLEN KEEPER',zhTitle:'而你，也忘记了一部分过去',enTitle:'You, too, have forgotten',zh:'你是最后一位守誓者。雨后的黄昏，你在伦敦醒来，只剩羽翼、圣剑与零碎记忆。远处屋顶，一束手电光正在求救。先找到那个人。',en:'You are the Last Keeper. You wake in London after the rain with wings, a sword and fragments of memory. A wavering light calls from a rooftop. Find the person who needs help.'}
];
export const FALLEN_MEANING={zh:'「坠落」是失去绝对权威与部分记忆后的重新出发，不是持续下坠。你的使命，需要在这座城市重新理解。',en:'“Fallen” means beginning again without absolute authority or a complete memory. It is not an endless physical fall. Your purpose must be rediscovered in this city.'};
export const MODE_COPY={story:{zh:'剧情模式',en:'Story mode'},explore:{zh:'自由体验',en:'Explore London'}};
export function resolveExperienceMode(choice,saved='explore'){return ['campaign','campaign-new'].includes(choice)?'story':choice==='continue'&&saved==='story'?'story':'explore';}
export function cleanModeCheckpoint(p){return p&&[p.x,p.y??0,p.z,p.yaw??0].every(Number.isFinite)&&Math.hypot(p.x,p.z)<5000&&Math.abs(p.y??0)<2000?{x:p.x,y:Math.max(0,p.y??0),z:p.z,yaw:p.yaw??0,airborne:p.airborne===true}:null;}
