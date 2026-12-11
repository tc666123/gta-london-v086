// Original fiction. Real London locations are a stage; the Covenant is invented.
export const text=(zh,en)=>({zh,en});
export const CAMPAIGN_TITLE=text('河潮之誓','The Thames Covenant');
export const FICTION_NOTICE=text('原创幻想：誓约、钟室与人物事件均属虚构；现实地图错误不是剧情。','Original fantasy: the Covenant, echo chamber and character events are invented; map errors are not story events.');
export const PHASES=['dormant','rescue','carry','nora','photograph','archive','witness','bell','passage','infiltration','riverChoice','riverRescue','riverPursuit','recovery','memory','verdict','ritual','complete'];
export const EVIDENCE={
 film:text('Nora 的双重曝光底片','Nora’s double-exposure film'),
 'court-photo':text('庭院：同一扇门，不同的影子','Courtyard: one door, two shadows'),
 'gate-photo':text('正门：被擦去的人名','Entrance: the erased names'),
 'palimpsest':text('叠印：被删除的是人的选择','Palimpsest: people’s choices were removed'),
 'archive-record':text('档案：每十三次钟声一次修订','Archive: a revision every thirteenth bell'),
 'witness-statement':text('Mara 的自主证词','Mara’s voluntary testimony'),
 'time-key':text('钟序：退潮—人声—归还','Bell sequence: ebb—voice—return'),
 'keeper-record':text('守誓者记录：你的签名','Keeper record: your own signature'),
 'pursuer-mark':text('追踪者的记忆索引','The pursuer’s memory index'),
 'passengers-safe':text('河岸三处避难结界','Three riverbank shelters secured'),
 'consent-clause':text('首誓：受护者有权拒绝','First oath: the protected may refuse'),
};
// These are authored gameplay staging points, not claims of surveyed entrances.
// Runtime may resolve ground-level points to nearby walkable public surface.
export const SPOTS={
 rescue:[-150,18,112],safe:[-120,0,-20],nora:[-70,0,-35],archive:[140,0,-100],witness:[-340,0,-55],
 photographs:[{id:'court-photo',position:[-114,2,70],lookAt:[-112,13,138]},{id:'gate-photo',position:[-114,2,-25],lookAt:[-114,12,30]}],
 bells:[{id:'ebb',position:[-555,0,1110]},{id:'voice',position:[-535,0,1120]},{id:'return',position:[-515,0,1110]}],
 stealth:[[-555,0,1100],[-530,0,1080],[-505,0,1100]],
 pursuit:[[-520,14,1080],[-450,22,1020],[-380,12,960]],
 shelters:[[-300,0,890],[-270,0,860],[-240,0,830]],
 riverRoute:[[-310,14,900],[-260,20,840],[-210,12,780]],
 memory:[-185,0,730],ritual:[[-200,0,730],[-185,0,710],[-170,0,730]],
};
export const BEATS={
 dormant:[0,text('你不必替城市作出所有选择。','You need not make every choice for this city.'),text('开始原创主线。自由探索与原有任务仍可继续。','Begin the original campaign. Free exploration and existing activities remain available.')],
 rescue:[1,text('序幕 · 坠落的守誓者','Prelude · The Fallen Keeper'),text('飞到受困证人身边，持续施放保护三秒。金色裂隙正在收缩。','Fly to the stranded witness and hold protection for three seconds. The golden breach is closing.')],
 carry:[1,text('序幕 · 先问她的名字','Prelude · Ask Her Name'),text('Mara 愿意接受你的保护。带她回安全街道，落地后解除结界。','Mara accepts your protection. Bring her to the safe street and release the shield after landing.')],
 nora:[1,text('第一幕 · 底片中的失落之城','Act I · The City in the Film'),text('到 Ember Café 听 Nora 的请求：先保护拍摄者，还是让市民立刻知情？','At Ember Café, hear Nora’s request: protect the photographer first, or inform the public immediately?')],
 photograph:[1,text('第一幕 · 两次曝光','Act I · Two Exposures'),text('拍下庭院南立面与 Strand 正门。镜头要对准门廊，光线需足以辨认人名；两张照片相互印证。','Photograph the southern courtyard façade and the Strand entrance. Frame the doorways in readable daylight; the two views corroborate each other.')],
 archive:[1,text('第一幕 · 被删掉的选择','Act I · The Removed Choices'),text('Sam 允许你查阅叠印档案。先把底片与庭院照片组合，再将叠印与正门照片交叉比对。','Sam grants access to the palimpsest archive. Pair the film with the courtyard photo, then cross-check the palimpsest against the entrance photo.')],
 witness:[1,text('第一幕 · 雨夜证人','Act I · Witness in the Rain'),text('Mara 不愿成为另一个被“保护”到失去声音的人。先听她说，再陪她到咖啡馆安全屋；不要把她抛在身后。','Mara refuses to be protected into silence. Hear her first, then accompany her to the café refuge; stay close enough for her to follow.')],
 bell:[2,text('第二幕 · 第十三声钟响','Act II · The Thirteenth Bell'),text('Westminster 的三枚回声印记只在虚构的誓约层显现。按档案的钟序触碰它们：退潮让位于人声，人声必须被归还。','Three echo marks appear in the fictional Covenant layer at Westminster. Follow the archive’s sequence: ebb gives way to voice; voice must be returned.')],
 passage:[2,text('第二幕 · 谁可以开启钟室','Act II · Who May Open the Chamber'),text('Sam 能暂时压住回声巡卫，也能让你把追踪引开。选择潜行取证，或飞行穿过追踪环。','Sam can briefly suppress the echo wardens, or you can draw their pursuit away. Choose quiet investigation or an aerial pursuit route.')],
 infiltration:[2,text('第二幕 · 守誓者的签名','Act II · The Keeper’s Signature'),text('在虚构回声层取回三段记录。潜行时在扫描间隙靠近印记并持续取证；追逐时依次穿过空中引导环。','Recover three records in the fictional echo layer. On the quiet route, approach between sweeps and hold to copy; on the pursuit route, fly through the guide rings in order.')],
 riverChoice:[3,text('第三幕 · 泰晤士河的回声','Act III · Echoes on the Thames'),text('河岸结界正在熄灭，追踪者带着最后一页记忆逃离。Mara 拒绝命令你：先保护人群，还是亲自追踪？','The riverbank shelters are fading. A pursuer escapes with the last memory page. Mara refuses to command you: protect the crowd first, or follow the pursuer yourself?')],
 riverRescue:[3,text('第三幕 · 三处灯火','Act III · Three Lights'),text('在三处避难印记持续支撑结界。每完成一处，人群就能自行撤离。','Hold the ward at each of three shelter marks. Every completed ward lets people evacuate on their own.')],
 riverPursuit:[3,text('第三幕 · 不属于你的记忆','Act III · A Memory You Do Not Own'),text('依次穿过三道空中回声环，截取追踪者的索引。Mara 正带人撤离；之后仍需确认他们安全。','Cross the three aerial echo rings in sequence to intercept the index. Mara is evacuating the crowd; you must still verify their safety afterward.')],
 recovery:[3,text('第三幕 · 失败不是终点','Act III · Failure Is Not the End'),text('回声已经转移，故事仍能继续。靠近河岸的公共安全点，支撑残存结界，让幸存者回报情况。也可重试最近检查点。','The echo has moved, but the story continues. At the public refuge, sustain the remaining ward so survivors can report in. You can also retry the latest checkpoint.')],
 memory:[4,text('第四幕 · 誓约之前','Act IV · Before the Covenant'),text('你的旧签名不是神授的权力，而是一次忘记询问的救援。把守誓者记录与 Mara 的证词组合，找回被删去的同意条款。','Your old signature was not divine authority: it was a rescue that forgot to ask. Combine the keeper record with Mara’s testimony to recover the erased consent clause.')],
 verdict:[4,text('第四幕 · 审判与自由','Act IV · Judgment and Freedom'),text('选择谁拥有明天。守誓维持秩序，破誓公开全部记忆；守护需要此前取得的信任、同意与实际救援。','Choose who owns tomorrow. The Oath preserves order; the Break releases all memories. The Guardian requires earned trust, consent and practical rescue.')],
 ritual:[4,text('第四幕 · 亲手完成的誓言','Act IV · An Oath Made by Hand'),text('到三处印记亲自完成行动。未完成的仪式不会自动替你作出结局。','Complete the actions yourself at the three marks. An unfinished ritual will not choose an ending for you.')],
 complete:[4,text('尾声 · 伦敦继续醒来','Epilogue · London Wakes Again'),text('人物记得你如何抵达这里。主线已经结束，城市生活继续。','The people remember how you reached this point. The campaign has ended; life in the city continues.')],
};
export const PEOPLE={
 nora:{name:'Nora',role:text('咖啡馆经营者，独立摄影师','Café owner and independent photographer'),goal:text('让失踪者被记住，同时保护仍活着的人。','Keep the missing remembered while protecting the living.'),temperament:text('谨慎、直率，不接受善意代替同意。','Cautious and direct; refuses kindness as a substitute for consent.')},
 sam:{name:'Sam',role:text('社区档案员，曾经的守誓见证人','Community archivist and former witness to the Covenant'),goal:text('保存能被质询的记录，而不是保存自己的清白。','Preserve records people can question, rather than his own innocence.'),temperament:text('温和、精确，习惯用程序掩盖犹豫。','Gentle and precise; hides hesitation behind procedure.')},
 mara:{name:'Mara',role:text('夜班急救志愿者，裂隙目击者','Night-shift first-aid volunteer and breach witness'),goal:text('让被救的人保有拒绝和作证的权利。','Keep the rescued free to refuse and to testify.'),temperament:text('务实、倔强，会在危险中帮助别人。','Practical and stubborn; helps others in danger.')},
};
export const DIALOGUE={
 rescue:[['mara',text('别替我决定。你能带我下去，而不是把我封在这里吗？','Don’t decide for me. Can you bring me down instead of sealing me in here?')]],
 carry:[['mara',text('我叫 Mara。你可以忘记自己的名字，别忘记先问别人的。','My name is Mara. You can forget your own name; don’t forget to ask ours.')]],
 nora:[['nora',text('底片里的门消失了，人还在。你要公开的不是一道奇观，是她可能再也无法隐藏的身份。','The door in the film vanished. The person did not. What you publish is not a spectacle; it is an identity she may never hide again.')],['nora',text('保护不是永远替她闭嘴。公开也不是替所有人决定风险。告诉我，你打算先承担什么？','Protection does not mean silencing her forever. Publication does not let you decide everyone’s risk. Tell me which responsibility you will take first.')]],
 photograph:[['nora',text('先找光线，再找角度。正门的名字和庭院的影子，单独看都可能骗人。','Find the light, then the angle. The names at the entrance and shadows in the court can each mislead you alone.')]],
 archive:[['sam',text('这里记录的不是一条不存在的街，是一群没有被允许离开的人。每次修订，地图保持正确，他们的选择却被删掉。','This records no nonexistent street. It records people who were not allowed to leave. Each revision keeps the map intact and erases their choice.')],['sam',text('两张独立照片才是证据。把底片与庭院叠印，再用正门的人名检验它；不要因为我说得好听就相信我。','Two independent views make evidence. Overlay the film with the court, then test it against the names at the entrance. Do not believe me because I speak well.')]],
 witness:[['mara',text('那晚我想回去救人，誓约替我选了安全。你若真想帮忙，陪我走一段；不要带着我的证词飞走。','That night I wanted to go back for someone. The Covenant chose safety for me. If you want to help, walk with me. Don’t fly away carrying my testimony.')]],
 bell:[['sam',text('钟室不在现实钟楼内。你看见的是誓约自己的回声：退潮、人声、归还。最后一拍不是命令，是让人开口。','This chamber is not inside the real tower. It is the Covenant’s own echo: ebb, voice, return. The last beat is no command. It lets someone speak.')]],
 passage:[['sam',text('我以前替秩序保存证据，今天替能够反对它的人保存。走安静的路，我能隐藏你的光；走追逐的路，别把危险带回街上。','I once kept records for order. Today I keep them for those who may oppose it. Take the quiet route and I can hide your light. Take the chase and keep it away from the street.')]],
 infiltration:[['sam',text('签名是你的。你曾要求：先稳定城市，等安全了再问他们。可“等安全”从未结束。','The signature is yours. You asked to stabilize the city first and consult people when it was safe. But “when it was safe” never came.')]],
 riverChoice:[['mara',text('我能带人撤离，但不能保证每个人都跟上。你可以追那一页；只是别再把“我没有别的选择”写进记录。','I can lead an evacuation. I cannot promise everyone keeps up. You may chase that page. Just don’t write “I had no choice” in the record again.')]],
 riverRescue:[['mara',text('这次别把人留在光里。撑住出口，让他们自己走出去。','This time don’t keep them in the light. Hold the exits open so they can leave on their own.')]],
 riverPursuit:[['nora',text('索引不是人命。拿到它以后，回来看看那些没有出现在画面里的人。','An index is not a life. Once you have it, come back for the people outside the frame.')]],
 recovery:[['mara',text('你迟到了，但我们还在。帮我撑住这一处；承认失败，比删掉失败的人更有用。','You are late, but we are here. Help me hold this place. Admitting failure is more useful than erasing the people it hurt.')]],
 memory:[['sam',text('第一份誓言有一句被你删掉的话：“受护者可以拒绝。”这不是漏洞，是誓言成立的条件。','The first oath contains a sentence you erased: “The protected may refuse.” That is not a loophole. It is what makes an oath valid.')],['mara',text('我会作证。但不要把我的同意，当成所有人的同意。','I will testify. Do not mistake my consent for everyone’s consent.')]],
 verdict:[['nora',text('封存会保住今天，却让失踪者继续没有名字。全部公开能归还记忆，却不能保证每个人都准备好了。','Sealing this preserves today and leaves the missing unnamed. Releasing everything returns memories without knowing whether people are ready.')],['mara',text('还有一种保护：让每个人决定要不要取回自己的记忆。你得放弃替我们更改答案的力量。','There is another protection: let each person choose whether to recover their own memory. You must give up the power to change our answers.')]],
 ritual:[['sam',text('记录已经打开。现在每一步都由你亲手完成，也由我们看着完成。','The record is open. Now perform each step yourself, with us here to witness it.')]],
};
export const ENDINGS={
 oath:{title:text('守誓 · 安静的代价','The Oath · The Price of Quiet'),body:text('钟声归于十二。城市恢复稳定，失踪者的记忆继续封存。Sam 留下可被下一代质询的密封目录；Nora 拒绝替你赞美这份平静。你仍是守誓者，也必须记得谁付出了代价。','The bells return to twelve. The city stabilizes; the missing remain sealed in memory. Sam leaves a sealed catalogue for a future generation to question. Nora will not praise this quiet. You remain a keeper, responsible for remembering who paid for it.')},
 break:{title:text('破誓 · 没有替人写好的明天','The Break · An Unwritten Tomorrow'),body:text('你斩断最后的修订索引。被删去的记忆同时归来，城市迎来短暂混乱，也终于能够争论自己的过去。Nora 建立公开档案，Mara 组织互助；你失去了替他们恢复旧秩序的权力。','You sever the final revision index. Erased memories return together, bringing confusion and the freedom to contest the past. Nora opens a public archive; Mara organizes mutual aid. You lose the power to restore the old order for them.')},
 guardian:{title:text('守护 · 可以拒绝的光','The Guardian · A Light One May Refuse'),body:text('你将圣剑的修订权交还河潮，留下只会在请求时回应的庇护。市民逐个选择是否取回记忆；选择缓慢，也并不一致。Mara 留在你身边作证，Nora 保管匿名档案。你保留羽翼，却再也不能替任何人改写答案。','You surrender the sword’s power of revision, leaving shelter that answers only when asked. Citizens choose, one by one, whether to reclaim their memories. Their choices are slow and unequal. Mara remains to witness; Nora keeps an anonymous archive. Your wings remain, but you can never rewrite another person’s answer.')},
};
export const CHOICES={
 nora:[['protect',text('先保护身份；以两处独立照片核实','Protect the identity first; corroborate two views')],['public',text('先公开线索；承担暴露身份的后果','Publish the lead first; accept the cost of exposure')]],
 passage:[['stealth',text('压住圣光，在巡卫扫描间隙取证','Suppress your light and copy between warden sweeps')],['pursuit',text('展开羽翼，沿空中回声环引开追踪','Spread your wings and draw pursuit through the aerial rings')]],
 riverChoice:[['rescue',text('先撑住三处避难结界；放走追踪者','Hold the three shelters first; let the pursuer go')],['trace',text('先截取记忆索引；让 Mara 带人撤离','Intercept the memory index; let Mara lead evacuation')]],
 verdict:[['oath',text('守誓：封存修订索引，维持稳定','Oath: seal the revision index and preserve stability')],['break',text('破誓：斩断索引，归还所有记忆','Break: sever the index and release every memory')],['guardian',text('守护：归还修订权，让每个人自行选择','Guardian: surrender revision and let each person choose')]],
};
export const RITUALS={
 oath:[text('接住钟声','Catch the bell'),text('封存索引','Seal the index'),text('铭记代价','Remember the cost')],
 break:[text('显露索引','Expose the index'),text('斩断修订','Sever revision'),text('放归记忆','Release memory')],
 guardian:[text('听取同意','Hear consent'),text('归还修订权','Surrender revision'),text('开放庇护','Open the shelter')],
};
