// Optional stories belong to the campaign save, outside its retry checkpoints.
// Reframe two views, protect a walking witness, intercept and return a drifting
// rescue sling, or collect then order a printer's memories. Rejections cost no
// evidence. Only the sling is timed, from launch to handover, with local retry.
const t=(zh,en)=>({zh,en});
const pick=(x,keys)=>keys.includes(x)?x:null;
const limit=(x,max)=>Number.isFinite(x)?Math.max(0,Math.min(max,x)):0;
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const near=(a,b,r)=>valid(a)&&valid(b)&&Math.hypot(a[0]-b[0],a[2]-b[2])<=r&&Math.abs(a[1]-b[1])<=r;
const blend=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
export const STORIES={
 photographer:{title:t('最后的摄影师','The Last Photographer'),name:'Arthur',intro:t('我退休那天在萨默塞特府拍了两张。冲洗单上有我和女儿的名字，展签上只剩我。帮我照着取景线重拍。','On my last shift I took two frames at Somerset House. My daughter and I both signed the lab slip. Only my name made the wall label. Match my framing marks.'),unlock:t('和 Nora 见面后','After meeting Nora'),choices:{
 credit:[t('凭冲洗单为父女共同署名','Restore both credits from the lab slip'),t('Nora 把父女俩的名字印回展签。展览推迟了一周。','Nora reprinted the label with both names. The show opened a week late.')],
 private:[t('把完整底片交还家人，不办展','Return the negatives and cancel the show'),t('父女俩收回了底片。Nora 在空墙上挂了一张冲洗单的匿名副本。','The family took the negatives home. Nora hung an anonymous copy of the slip on the empty wall.')] }},
 rain:{title:t('雨夜证人','Witness in the Rain'),name:'Ellis',intro:t('我在印刷厂值夜班。那晚我亲手排了十二个名字。记者在门口等。送我过街，别让他们拍到我的工牌。','I set twelve names in type on the night shift. The press are waiting by the door. Walk me over, please. Keep my work badge out of shot.'),unlock:t('救援序章结束后','After the rooftop emergency'),choices:{
 nora:[t('Nora 调开镜头 · 保护范围更宽','Nora redirects the cameras · wider cover'),t('Ellis 亲自裁掉工牌，给了 Nora 一张可刊登的排字样张。','Ellis cropped the badge and gave Nora a proof cleared for print.')],
 mara:[t('Mara 接应 · 缩短陪行路程','Mara meets you halfway · shorter crossing'),t('Ellis 只愿当面对 Mara 说。十二人的人数得到核实，没有留下录音。','Ellis confirmed the count of twelve in person to Mara. No recording was made.')],
 sam:[t('Sam 送来密封袋 · 可暂时离开结界','Sam brings a sealed pouch · cover can lapse'),t('Sam 收下有签名的封袋。只有 Ellis 能授权拆封。','Sam filed the signed envelope. Only Ellis can authorise opening it.')]}},
 river:{title:t('河岸守护','The River Guardian'),name:'Jo',intro:t('我是码头调度员 Jo。暴风把救援吊篮吹离了岸。选一条接应线，飞到吊篮旁按交互，再把人送回我身边。','Jo, pier dispatcher. A squall tore our rescue sling loose. Choose a line, fly alongside, press interact to catch the sling and bring the passenger back to me.'),unlock:t('取得底片后','After obtaining the film'),choices:{
 fast:[t('短绳 · 近处截住，限时 45 秒','Short line · close interception, 45 seconds'),t('Jo 把备用长绳留在渡口。下次撤离可以直接从水边接人。','Jo left the spare long line at the pier for the next evacuation.')],
 high:[t('长绳 · 远处高空接应，限时 75 秒','Long line · high interception, 75 seconds'),t('吊篮避开了风口。Jo 把留下的短绳交给桥下的志愿队。','The sling cleared the gusts. Jo handed the spare short line to the volunteers under the bridge.')]}},
 oath:{title:t('失落的誓言','The Lost Oath'),name:'Kit',intro:t('我替避难所印过第一批回执。三处剑印里各留了一小段。找到它们，按当晚发生的先后把它们接起来。','I printed the first shelter receipts. Three sword marks hold scraps of that shift. Find them and put the night back in order.'),unlock:t('取得档案记录后','After finding the archive record'),choices:{
 amber:[t('留下铜印 · 琥珀金','Keep the brass stamp · amber'),t('Kit 把铜印交给你。此后任务印记会泛起琥珀金光。','Kit gave you the brass stamp. Your quest marks now glow amber.')],
 blue:[t('留下复写纸 · 月光蓝','Keep the carbon copy · moon blue'),t('你留下了那张复写纸。此后任务印记会泛起月光蓝。','You kept the carbon copy. Your quest marks now glow moon blue.')]}}
};
export const FRAGMENTS=[
 t('灯熄了以后，我摸黑把回执塞进她手里。','Once the lamp went out, I slipped the receipt into her hand in the dark.'),
 t('开门以前，守门人点起了灯。','Before opening the doors, the porter lit a lamp.'),
 t('门开了。风把灯吹灭了。','The doors opened. A draught blew the lamp out.')
];
export const CASE_IDS=Object.keys(STORIES);
export class LondonCases{
 constructor(raw={}){
  const q=raw||{};
  this.done=Object.fromEntries(CASE_IDS.map(k=>[k,pick(q.done?.[k],Object.keys(STORIES[k].choices))]));
  this.active=pick(q.active,CASE_IDS);
  if(this.done[this.active])this.active=null;
  this.frames=Math.floor(limit(q.frames,2));
  this.helper=pick(q.helper,Object.keys(STORIES.rain.choices));
  this.crossing=this.helper?limit(q.crossing,1):0;
  this.line=pick(q.line,['fast','high']);
  this.time=this.line?limit(q.time,this.line==='fast'?45:75):0;
  if(!this.time)this.line=null;
  this.caught=!!this.line&&q.caught===true;
  this.seals=[...new Set((Array.isArray(q.seals)?q.seals:[]).filter(i=>[0,1,2].includes(i)))];
  this.order=0;
  this.sites=null;
 }
 snapshot(){
  const {active,frames,helper,crossing,line,time,caught}=this;
  return {active,frames,helper,crossing,line,time,caught,seals:[...this.seals],done:{...this.done}};
 }
 unlocked(id,s){
  if(!s.active||['rescue','carry'].includes(s.phase))return false;
  return id==='photographer'||id==='river'?s.has('film'):id==='oath'?s.has('archive-record'):id==='rain';
 }
 start(id,s){
  if(!this.unlocked(id,s)||this.done[id])return false;
  this.active=id;
  return true;
 }
 get walker(){
  const {start,end}=this.sites.rain;
  return blend(start,end,this.crossing*(this.helper==='mara'?.58:1));
 }
 get sling(){
  const {high,fast}=this.sites.river;
  const p=[...(this.line==='high'?high:fast)];
  p[0]+=Math.sin(this.time*.45)*4;
  p[1]+=Math.sin(this.time*.8)*1.2;
  return p;
 }
 get objective(){
  const id=this.active;
  if(!id||!this.sites)return null;
  const make=(mechanic,target,hint,action,radius=4)=>({phase:id,title:STORIES[id].title,space:'world',mechanic,target,hint,action,radius});
  if(id==='photographer'){
   const frame=this.sites.frames[Math.min(this.frames,1)];
   if(this.frames===2)return make('credits',frame.position,t('两张照片都拍好了。核对冲洗单。','Both views captured. Check the print slip.'),t('核对署名','Compare credits'),7);
   return make('reframe',frame.position,t('沿旧构图线调整方向，十字重合后拍摄。','Turn until the two crosses overlap, then take the shot.'),t('打开旧取景框','Open viewfinder'),6);
  }
  if(id==='rain'){
   if(!this.helper)return make('contact',this.walker,t('找到 Ellis，商量谁来接应。','Find Ellis and arrange a contact.'),t('询问 Ellis','Speak with Ellis'));
   if(this.crossing>=1)return make('statement',this.walker,t('让 Ellis 决定是否留下证词。','Let Ellis decide what to share.'),t('听取答复','Hear the reply'),6);
   return make('cross',this.walker,t('落地陪行，紧跟 Ellis 并按住保护。','Land and hold cover as you walk alongside Ellis.'),t('按住保护 · 陪行','Hold to cover · keep up'),this.helper==='nora'?7:4);
  }
  if(id==='river'){
   const dock=this.sites.river.dock;
   if(!this.line)return make('launch',dock,t('和 Jo 确认接应线，出发才开始计时。','Choose a rescue line with Jo. Time starts at launch.'),t('选择接应线','Choose a line'),6);
   if(this.caught)return make('return',dock,t('回到 Jo 的位置，降到地面附近交接。','Return to Jo and descend for handover.'),t('交接吊篮','Hand over sling'),7);
   return make('catch',this.sling,t('展翼追上漂移的吊篮，靠近后接住。','Fly alongside the drifting sling and catch it.'),t('接住吊篮','Catch sling'),7);
  }
  return this.seals.length===3?make('sequence',this.sites.seals[this.seals[2]],t('按事件发生的先后复原回执。','Put the receipt fragments in chronological order.'),t('复原回执','Order fragments'),6):
   make('collect',this.sites.seals[[0,1,2].find(i=>!this.seals.includes(i))],t('前往未收集的剑印。顺序不限。','Visit the missing marks in any order.'),t('读取剑印','Read the mark'),5);
 }
 nearby(p){
  const o=this.objective;
  if(!o)return false;
  if(o.mechanic==='collect')return this.sites.seals.some((s,i)=>!this.seals.includes(i)&&near(s,p,5));
  return near(p,o.target,o.radius);
 }
 match(camera,direction){
  if(this.active!=='photographer'||this.frames>=2||!valid(direction))return false;
  const frame=this.sites.frames[this.frames];
  if(!near(camera,frame.position,7))return false;
  const d=frame.aim.map((v,i)=>v-camera[i]),len=Math.hypot(...d)*Math.hypot(...direction);
  return len>0&&d.reduce((sum,v,i)=>sum+v*direction[i],0)/len>.997;
 }
 act(action,{position,space='world',choice,airborne=false}={}){
  if(space!=='world'||!this.nearby(position))return false;
  const o=this.objective,id=this.active;
  if(o.mechanic!==action)return false;
  if(action==='contact'&&Object.hasOwn(STORIES.rain.choices,choice)){this.helper=choice;return true;}
  if(action==='launch'&&['fast','high'].includes(choice)){this.line=choice;this.time=choice==='fast'?45:75;return true;}
  if(action==='catch'&&airborne){this.caught=true;return true;}
  if(action==='collect'){
   const i=this.sites.seals.findIndex((s,i)=>!this.seals.includes(i)&&near(position,s,5));
   if(i<0)return false;
   this.seals.push(i);return true;
  }
  if(action==='sequence'&&this.order<3){
   if(choice!==[1,2,0][this.order]){this.order=0;return false;}
   this.order++;return true;
  }
  if(action==='statement')choice=this.helper;
  else if(action==='return')choice=this.line;
  else if(!['sequence','credits'].includes(action))return false;
  if(!Object.hasOwn(STORIES[id].choices,choice))return false;
  this.done[id]=choice;this.active=null;return true;
 }
 tick(dt,{position,grounded,holding,paused,space='world'}){
  if(paused||space!=='world'||!this.active||!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(1,dt);
  if(this.active==='rain'&&this.helper&&this.crossing<1&&grounded&&this.nearby(position)){
   const pace=holding?1:this.helper==='sam'&&this.crossing>0?.4:0;
   this.crossing=Math.min(1,this.crossing+pace*dt/(this.helper==='mara'?7:12));
   if(this.crossing>=1)return 'arrival';
  }
  if(this.active==='river'&&this.line){
   this.time=Math.max(0,this.time-dt);
   if(this.time===0){this.caught=false;this.line=null;return 'retry';}
  }
 }
}
