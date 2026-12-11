import {BEAT_GUIDANCE} from './covenant-script.mjs?v=0920';
import {normalizeBindings} from './bindings.mjs';
export const STORY_BINDINGS=Object.freeze({flight:'Q',interact:'E',photo:'F8',shutter:'F10'});
export function currentStoryBindings(storage=globalThis.localStorage){let value={};try{value=normalizeBindings(JSON.parse(storage?.getItem('strand-keys-v07')||'{}'));}catch{}const code=value.KeyE||'KeyE';return {...STORY_BINDINGS,interact:code.startsWith('Key')?code.slice(3):code};}
export class CampaignGuidance{
 constructor(raw={}){raw=raw&&typeof raw==='object'?raw:{};this.settings={hints:raw.hints!=='minimal'?'adaptive':'minimal',text:['instant','normal','slow'].includes(raw.text)?raw.text:'normal',captions:raw.captions!==false,camera:raw.camera!==false};this.key='';this.stall=0;this.level=0;this.failures=0;this.previousDistance=Infinity;}
 update(dt,c){const key=c.phase+':'+c.step;if(key!==this.key){this.key=key;this.stall=0;this.level=0;this.failures=0;this.previousDistance=c.distance;this.feedback=null;}
  if(c.paused)return;if(Number.isFinite(c.distance)&&this.previousDistance-c.distance>2){this.stall=0;this.previousDistance=c.distance;}else this.stall=Math.min(120,this.stall+Math.max(0,Math.min(dt,1)));
  if(c.feedback&&c.feedback!==this.feedback){this.failures++;this.feedback=c.feedback;}if(!c.feedback)this.feedback=null;
 }
 ask(){this.level=Math.min(3,this.level+1);return this.level;}
 describe(c,lang='zh',bindings=STORY_BINDINGS){const tr=(zh,en)=>lang==='en'?en:zh,local=q=>q?.[lang]||'',meta=BEAT_GUIDANCE[c.phase==='carry'&&c.step===1?'aftercare':c.phase]||{};let brief=local(meta.next),detail=local(meta.askHint),why=local(meta.why);
  if(c.space!==c.objectiveSpace)brief=tr('先跟随导航到入口，再进入室内。','Follow navigation to the entrance, then go inside.');
  else if(c.phase==='rescue'){brief=c.distance>8?tr(`看向屋顶求救光，按 ${bindings.flight} 展翼；沿标记上升。`,`Look for the rooftop distress light. Press ${bindings.flight} to unfold your wings and ascend.`):tr(`靠近 Mara，按住 ${bindings.interact} 展开保护。`,`Approach Mara and hold ${bindings.interact} to protect her.`);detail=tr('教学期间不计时。开始保护后危险计时才启动；离开可暂停追踪，手记能重试。','There is no tutorial countdown. Danger starts when protection begins. Pause tracking or retry through the journal.');}
  else if(c.phase==='carry'&&c.step===0)brief=tr('把她带到安全标记，落地后按住交互解除结界。','Bring her to the safe marker. Land, then hold interact to release the shield.');
  else if(c.phase==='nora'&&!c.filmObserved)brief=tr('和 Nora 交谈后，打开底片；放大、翻转并检查腕带。','Talk to Nora, open the film, then zoom, flip and examine the wristband.');
  else if(c.phase==='photograph'){brief=c.distance>9?tr('按导航到标记机位，寻找 Nora 的证物铭牌。','Follow navigation to the camera spot and find Nora’s evidence plaque.'):!c.photo?tr(`按 ${bindings.photo} 打开相机，对准铭牌编号。`,`Press ${bindings.photo} to open the camera and frame the plaque number.`):c.aligned?tr(`已对齐，按 ${bindings.shutter} 拍下实际画面。`,`Aligned. Press ${bindings.shutter} to capture this view.`):tr('把取景标记放入画面；可用「辅助构图」对准。','Bring the frame marker into view, or use Align camera.');detail=tr('不限制白天或天气。距离和朝向都会显示反馈；两张照片均保存在相册。','Any time or weather works. Distance and framing feedback are visible; both pictures are saved to the album.');}
  else if(c.phase==='bell'){brief=tr('听三道印记的声音，与档案中的节拍对照。','Listen to the three marks and compare them with the archive rhythm.');detail=this.level>=3?tr('档案记录的先后是：退潮 → 人声 → 归还。走近对应印记再触碰。','The archive gives: ebb → voice → return. Approach each corresponding mark before touching it.'):this.level>=2||c.bellMistakes>=2?tr('先听低沉潮音，再找接近呼吸的人声；已经正确的部分会保留。','Start with the low tidal note, then the breath-like voice. Correct progress is retained.'):tr('音色与地面符号对应；也可在手记重听档案，字幕会描述每种声音。','Each timbre has a floor symbol. Replay the archive in the journal; captions describe each sound.');}
  else if(c.feedback==='escort-wait')brief=tr('Mara 停下了。回到她身边，或在手记选择安全会合。','Mara has stopped. Return to her, or regroup safely through the journal.');
  else if(c.feedback==='scanned')brief=tr('巡卫正在看向这里。退到建筑遮挡后，等警戒降低再取证。','The warden is watching this spot. Use building cover and wait for alert to fall.');
  if(c.mobile)brief=brief.replace(/按 Q 展翼/g,'点按「展翼」').replace(/按住 [A-Za-z]+/g,'长按屏幕交互按钮').replace(/按 F8 打开相机/g,'点按「摄影」打开相机').replace(/按 F10 拍下实际画面/g,'点按快门拍下实际画面').replace(/Press Q to unfold your wings/g,'Tap Flight to unfold your wings').replace(/hold [A-Z][A-Za-z]*/g,'hold the interaction button').replace(/Press F8 to open the camera/g,'Tap Photo to open the camera').replace(/press F10 to capture this view/g,'tap the shutter to capture this view');
  return {brief,why,detail,success:local(meta.success),level:this.level,prompt:this.settings.hints==='adaptive'&&(this.stall>25||this.failures>=2),showDetail:this.level>0};
 }
}
