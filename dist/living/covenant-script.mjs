// Original fiction. Real London locations are a stage; the Covenant is invented.
export const text=(zh,en)=>({zh,en});
export const CAMPAIGN_TITLE=text('河潮之誓','The Thames Covenant');
export const FICTION_NOTICE=text('原创幻想：誓约、钟室与人物事件均属虚构；现实地图错误不是剧情。','Original fantasy: the Covenant, echo chamber and character events are invented; map errors are not story events.');
export const PHASES=['dormant','rescue','carry','nora','photograph','archive','witness','bell','passage','infiltration','riverChoice','riverRescue','riverPursuit','recovery','memory','verdict','ritual','complete'];
export const EVIDENCE={
 film:text('Nora 的双重曝光底片','Nora’s double-exposure film'),
 'court-photo':text('现场照片一：原始登记牌','Field photo I: the original seal'),
 'gate-photo':text('现场照片二：修订痕迹','Field photo II: the revision marks'),
 'palimpsest':text('叠印：同一编号被写了两次','Overlay: the same entry was written twice'),
 'archive-record':text('档案：每十三次钟声一次修订','Archive: a revision every thirteenth bell'),
 'witness-statement':text('Mara 的自主证词','Mara’s voluntary testimony'),
 'time-key':text('档案附带的三段残缺录音','Three fragments from the archive recording'),
 'keeper-record':text('旧记录：熟悉的圣剑印记','Old record: a familiar sword mark'),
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
 "dormant": [
  0,
  {
   "zh": "雨后的伦敦",
   "en": "London After the Rain"
  },
  {
   "zh": "沿街看看。屋顶那束晃动的光，似乎在向人求助。",
   "en": "Take a look around. A wavering light on the roof seems to be calling for help."
  }
 ],
 "rescue": [
  0,
  {
   "zh": "序章 · 坠落的守誓者",
   "en": "Prologue · The Fallen Keeper"
  },
  {
   "zh": "屋顶有人被困。接近求救的 Mara，展开保护，让她离开破损边缘。",
   "en": "Mara is stranded on the roof. Approach her and open a shield so she can leave the damaged edge."
  }
 ],
 "carry": [
  0,
  {
   "zh": "序章 · 先到安全路面",
   "en": "Prologue · Get Her to Safety"
  },
  {
   "zh": "带 Mara 到标记的安全街道。落地后解除保护，确认她站稳，再听听她要找什么。",
   "en": "Bring Mara to the marked safe street. Land, lower the shield and make sure she can stand before asking what she needs."
  }
 ],
 "aftercare": [
  0,
  {
   "zh": "序章 · 她还在回头看",
   "en": "Prologue · She Is Still Looking Back"
  },
  {
   "zh": "Mara 的急救包留在屋顶。先检查她的伤，或替她回去取包；两种做法都能继续调查。",
   "en": "Mara left her first-aid bag on the roof. Check her injury first, or retrieve the bag for her. Either approach keeps the investigation open."
  }
 ],
 "nora": [
  1,
  {
   "zh": "第一幕 · 底片中的失落之城",
   "en": "Act I · The City Beneath the Film"
  },
  {
   "zh": "Mara 说 Nora 留着昨夜的照片。到 Ember Café，亲自查看底片上的登记编号。",
   "en": "Mara says Nora kept last night’s photographs. Go to Ember Café and inspect the registration mark on the film yourself."
  }
 ],
 "photograph": [
  1,
  {
   "zh": "第一幕 · 重现两次曝光",
   "en": "Act I · Recreate the Exposures"
  },
  {
   "zh": "按机位引导拍下两处登记牌。观察取景框里的对齐反馈，再按快门；不限定白天。",
   "en": "Use the camera-position guides to photograph both registration plaques. Watch the framing feedback before taking each picture. No daylight requirement."
  }
 ],
 "archive": [
  1,
  {
   "zh": "第一幕 · 一个编号，两份记录",
   "en": "Act I · One Entry, Two Records"
  },
  {
   "zh": "把底片和现场照片带给 Sam。在档案桌对齐登记牌，找出被重新覆盖的那一处。",
   "en": "Bring the film and field photographs to Sam. At the archive table, align the registration plaques and find the detail that was overwritten."
  }
 ],
 "witness": [
  1,
  {
   "zh": "第一幕 · 陪 Mara 走回店里",
   "en": "Act I · Walk Back with Mara"
  },
  {
   "zh": "Mara 想亲自核对签到簿。先听她说清楚，再陪她回咖啡馆；她停下时，等等她。",
   "en": "Mara wants to check the sign-in book herself. Hear her out, then walk with her to the café. Wait when she needs to stop."
  }
 ],
 "bell": [
  2,
  {
   "zh": "第二幕 · 第十三声钟响",
   "en": "Act II · The Thirteenth Bell"
  },
  {
   "zh": "大厅里出现了记录投出的回声层。听取三道印记的声音，结合档案片段寻找顺序。",
   "en": "The record has projected an echo layer into the hall. Listen to the three marks and use the archive fragments to work out their order."
  }
 ],
 "passage": [
  2,
  {
   "zh": "第二幕 · 把原件带出来",
   "en": "Act II · Bring Out the Original"
  },
  {
   "zh": "钟声打开了原件库。Sam 提供两条路：避开巡卫取证，或从空中把追踪引开。",
   "en": "The bells opened the original-record store. Sam offers two routes: evade the wardens to copy it, or draw pursuit away through the air."
  }
 ],
 "infiltration": [
  2,
  {
   "zh": "第二幕 · 不该在这里的印记",
   "en": "Act II · A Mark That Should Not Be Here"
  },
  {
   "zh": "取回三段原始记录。安静路线需观察扫描与掩体；空中路线需跟住可见目标。",
   "en": "Recover three parts of the original record. On foot, watch the scanner and cover. In the air, stay with the visible target."
  }
 ],
 "riverChoice": [
  3,
  {
   "zh": "第三幕 · 泰晤士河的回声",
   "en": "Act III · Echoes of the Thames"
  },
  {
   "zh": "河岸出口正在失稳，携带索引的回声正在远离。先看清人群与追踪目标，再听 Mara 的安排。",
   "en": "The riverbank exits are failing while the echo carrying the index pulls away. Check the crowd and the target, then hear Mara’s plan."
  }
 ],
 "riverRescue": [
  3,
  {
   "zh": "第三幕 · 让他们走出去",
   "en": "Act III · Let Them Get Out"
  },
  {
   "zh": "观察三处避难点各自的危险，完成对应援助。确认人确实离开后，再前往下一处。",
   "en": "Check the danger at each refuge and give the help it needs. Make sure people have left before moving to the next site."
  }
 ],
 "riverPursuit": [
  3,
  {
   "zh": "第三幕 · 追上那页索引",
   "en": "Act III · Catch the Index"
  },
  {
   "zh": "跟住携带索引的回声，留意它改变方向。Mara 正带人撤离，回程仍要确认他们的情况。",
   "en": "Follow the echo carrying the index and watch its turns. Mara is leading the evacuation; check on the people when you return."
  }
 ],
 "recovery": [
  3,
  {
   "zh": "第三幕 · 还来得及补救",
   "en": "Act III · There Is Still Time to Help"
  },
  {
   "zh": "Mara 留在河岸，Sam 保存了一份抄本。到安全点核实伤员和残存记录；也可重试本段。",
   "en": "Mara stayed at the riverbank and Sam kept a copy. At the safe point, check the injured and the surviving record. You may also retry this section."
  }
 ],
 "memory": [
  4,
  {
   "zh": "第四幕 · 审判与自由",
   "en": "Act IV · Judgement and Freedom"
  },
  {
   "zh": "原件上有你的圣剑印记。把它与 Mara 的证词对照，找出被划去的签认条件。",
   "en": "The original bears your sword’s mark. Compare it with Mara’s statement and find the condition crossed out of the agreement."
  }
 ],
 "verdict": [
  4,
  {
   "zh": "第四幕 · 在他们面前回答",
   "en": "Act IV · Answer in Front of Them"
  },
  {
   "zh": "听完 Nora、Mara 和 Sam 各自的担忧。可以再查证据，弄清每条路的代价后再决定。",
   "en": "Hear Nora, Mara and Sam’s concerns. You can review the evidence before deciding what each course will cost."
  }
 ],
 "ritual": [
  4,
  {
   "zh": "第四幕 · 把回答变成行动",
   "en": "Act IV · Put Your Answer into Action"
  },
  {
   "zh": "按已选择的方案处理现场节点。观察人物和空间的变化，完成最后一步。",
   "en": "Carry out your chosen plan at the nodes. Watch the people and the space respond, then finish the final action."
  }
 ],
 "complete": [
  4,
  {
   "zh": "尾声 · 余波",
   "en": "Epilogue · What Remains"
  },
  {
   "zh": "街上的人正在处理刚刚发生的事。你仍可以走近他们，听听各自留下的话。",
   "en": "People in the street are dealing with what just happened. You can still approach them and hear what they have to say."
  }
 ]
};
export const PEOPLE={
 "nora": {
  "name": "Nora",
  "role": {
   "zh": "咖啡馆经营者、独立摄影师",
   "en": "Café proprietor and independent photographer"
  },
  "goal": {
   "zh": "查清照片拍到了谁，同时不让自己的报道伤到当事人。",
   "en": "Find out who is in the photograph without letting her reporting put them at risk."
  },
  "temperament": {
   "zh": "眼尖，话里带刺；会藏底片，也会要求别人拿出原件。",
   "en": "Sharp-eyed and dry; she hides negatives and asks other people for originals."
  }
 },
 "sam": {
  "name": "Sam",
  "role": {
   "zh": "社区档案员",
   "en": "Community archivist"
  },
  "goal": {
   "zh": "核清登记牌编号和移交时间，却不愿解释自己为何认得那个印记。",
   "en": "Check the registration plaque numbers and transfer times, while avoiding why he recognises the mark."
  },
  "temperament": {
   "zh": "用词谨慎；紧张时会把同一页纸反复理齐。",
   "en": "Careful with words; when nervous, he keeps straightening the same sheet of paper."
  }
 },
 "mara": {
  "name": "Mara",
  "role": {
   "zh": "夜班急救志愿者、裂隙目击者",
   "en": "Night-shift first-aid volunteer and breach witness"
  },
  "goal": {
   "zh": "找回急救包和失联名单，确认其他人安全到家。",
   "en": "Recover her first-aid bag and missing-person list, and check that the others got home."
  },
  "temperament": {
   "zh": "务实，受伤了也先看别人；熟悉以后会开很干的玩笑。",
   "en": "Practical; even injured, she checks on others first. Trust brings out her dry humour."
  }
 }
};
export const DIALOGUE={
 "rescue": [
  [
   "mara",
   {
    "zh": "这里！别踩那道裂口。靠近一点，我的腿使不上劲。",
    "en": "Over here! Stay off that crack. Come closer. My leg won’t hold me."
   }
  ],
  [
   "mara",
   {
    "zh": "先挡住那束光，我能自己挪过去。",
    "en": "Block that light first. I can move across if you hold it."
   }
  ]
 ],
 "carry": [
  [
   "mara",
   {
    "zh": "我叫 Mara。慢点，落到平地上就行。我还不想再坐一次急救车。",
    "en": "Mara. That’s my name. Easy—level ground will do. I’d rather not need another ambulance."
   }
  ],
  [
   "mara",
   {
    "zh": "我的急救包还在屋顶。昨晚名单有十二个人，今天只剩十一个名字。那个人还和我说过话，可我想不起她叫什么。Nora 可能留着照片。",
    "en": "My first-aid bag is still up there. Twelve people last night; eleven names today. One of them spoke to me, but I can’t remember her name. Nora may have photographs."
   }
  ]
 ],
 "nora": [
  [
   "nora",
   {
    "zh": "你是来找昨晚的照片？Mara 刚给我打过电话。咖啡等会儿，先看这张底片。",
    "en": "You’re here about last night’s photographs? Mara just called. Coffee can wait—look at this negative first."
   }
  ],
  [
   "nora",
   {
    "zh": "放大手腕附近的急救腕带，再翻到背面看回执。你看见了什么？我不先替你念。",
    "en": "Enlarge the first-aid wristband by the wrist, then turn it over for the receipt. What do you see? I’m not reading it for you."
   }
  ],
  [
   "nora",
   {
    "zh": "我可以现在把线索发出去，其他目击者也许会来找我们。但 Mara 的脸也会跟着传开。",
    "en": "I could publish the lead now. Other witnesses might come forward. Mara’s face would travel with it."
   }
  ],
  [
   "nora",
   {
    "zh": "或者先遮住她的身份，我去联系名单上的人。慢一点，她下班时不用被陌生人堵住。",
    "en": "Or we hide her identity while I contact the people on the list. Slower, but strangers won’t be waiting after her shift."
   }
  ]
 ],
 "photograph": [
  [
   "nora",
   {
    "zh": "别拍一整栋楼。两处登记牌要拍清楚，边上的编号和划痕都得留下。",
    "en": "Don’t give me a whole building. Get both registration plaques clearly, including the numbers and scratches beside them."
   }
  ],
  [
   "nora",
   {
    "zh": "带回原图，Sam 的移交簿才能逐项对上。滤镜救不了一张没对准的照片。",
    "en": "Bring the originals so Sam can match them against the transfer book. A filter won’t rescue a badly framed photograph."
   }
  ]
 ],
 "archive": [
  [
   "sam",
   {
    "zh": "先放这里，别把底片从袋里倒出来。哪张是现场拍的？",
    "en": "Put them here. Please don’t tip the negative out of its sleeve. Which one did you take on site?"
   }
  ],
  [
   "sam",
   {
    "zh": "把登记牌边缘叠在一起，再移动一点。你要找的是改写痕迹，不是房子哪里盖错了。",
    "en": "Overlay the edges of the registration plaques, then shift one a little. Look for an overwritten entry, not a fault in the building."
   }
  ],
  [
   "sam",
   {
    "zh": "移交人的名字没换，修订栏却多出了一次登记。那个时间……我得把原簿拿来。",
    "en": "The person handing it over is the same, but there is another entry in the revision column. That time… I need the original register."
   }
  ],
  [
   "sam",
   {
    "zh": "Mara 是最后一个签过字的人。她就在街上。先让她自己把那一晚说清楚，我不会替她填。",
    "en": "Mara signed last. She is outside. Let her describe that night herself. I won’t fill it in for her."
   }
  ]
 ],
 "witness": [
  [
   "mara",
   {
    "zh": "走慢一点，我还能走。你带我飞过去，我就看不清沿街的门牌了。",
    "en": "Slow down. I can walk. If you fly me there, I can’t check the house numbers."
   }
  ],
  [
   "mara",
   {
    "zh": "昨晚就在这个路口。那个穿蓝色外套的女人还问，救援结束后能不能给家里打电话。我记得她的声音，可签到簿里没有她的名字。",
    "en": "It was at this junction. The woman in a blue coat asked if she could call home after the rescue. I remember her voice, but her name is not in the book."
   }
  ],
  [
   "mara",
   {
    "zh": "Nora 店里有签到簿。我想自己核一遍，然后再签你的证词。手还抖着，你等等。",
    "en": "Nora has the sign-in book. I want to check it myself before signing a statement. My hand is still shaking. Give me a moment."
   }
  ]
 ],
 "bell": [
  [
   "sam",
   {
    "zh": "这不是现实建筑里的钟房，是记录投出来的一层回声。你没有闯进议会的工作区。",
    "en": "This is a layer projected by the record, not a real bell room. You haven’t wandered into a working part of Parliament."
   }
  ],
  [
   "sam",
   {
    "zh": "档案里缺了半段录音。这里的印记能把声音接上。先听，别急着按。",
    "en": "Half the archive recording is missing. These marks can supply the sounds. Listen first. Don’t rush to touch them."
   }
  ],
  [
   "sam",
   {
    "zh": "每选对一段，前面的痕迹会留下。错了也能重新听，不必从头猜起。",
    "en": "Each matching fragment leaves a trace. If one is wrong, listen again. You don’t have to guess everything from the start."
   }
  ]
 ],
 "passage": [
  [
   "sam",
   {
    "zh": "门开了。原件在巡卫那一侧。我以前来过……这件事我应该早说。",
    "en": "It’s open. The original is beyond the wardens. I have been here before… I should have said that sooner."
   }
  ],
  [
   "sam",
   {
    "zh": "我能暂时遮住你的圣光，让你从扫描之间取证。另一条路要你飞出去，把追踪引离行人。",
    "en": "I can damp your light while you copy between sweeps. The other route takes you airborne to draw pursuit away from the pedestrians."
   }
  ],
  [
   "sam",
   {
    "zh": "先把那页带出来。上面的剑柄印记，我认得。",
    "en": "Get the page out first. I recognise the sword-hilt mark on it."
   }
  ]
 ],
 "infiltration": [
  [
   "sam",
   {
    "zh": "只拿原始记录。会重复的那些影像是副本，跟着它们走会绕回来。",
    "en": "Take the original record. The repeating images are copies. Follow them and you’ll loop back."
   }
  ],
  [
   "sam",
   {
    "zh": "每一段取到后，手记里都会留下页码。失手也别丢下已拿到的记录，我还留着抄写通道。",
    "en": "Each part leaves a page number in your journal. Keep what you have if something goes wrong. I still have a copying channel open."
   }
  ]
 ],
 "riverChoice": [
  [
   "sam",
   {
    "zh": "那页上的印记和你剑柄上一样。我不是今天才认出来的。先别问——河岸在报警。",
    "en": "The mark on that page matches your sword hilt. I didn’t only recognise it today. Wait—the riverbank alarm is sounding."
   }
  ],
  [
   "mara",
   {
    "zh": "看左边，出口在闪。右边那道回声带着索引走了。你能追上，我追不上。",
    "en": "Look left. The exit is flickering. The echo on the right has the index. You can catch it. I can’t."
   }
  ],
  [
   "mara",
   {
    "zh": "你留下，我们能把出口撑稳。你去追，我就带人撤；走得慢的那几个，我不能保证都赶得上。",
    "en": "Stay, and we can hold the exits. Chase it, and I’ll lead people out. I can’t promise the slower ones will all keep up."
   }
  ],
  [
   "mara",
   {
    "zh": "告诉我你往哪边走，我才能安排。",
    "en": "Tell me which way you’re going so I can plan."
   }
  ]
 ],
 "riverRescue": [
  [
   "mara",
   {
    "zh": "先撑住出口，让他们一个一个过去。别把人留在结界里面。",
    "en": "Hold the exit first. Let them through one at a time. Don’t leave people inside the ward."
   }
  ],
  [
   "mara",
   {
    "zh": "还有个走得慢的。等我扶住他，你再去下一处。",
    "en": "There is someone who can’t move quickly. Let me get an arm under them before you go on."
   }
  ]
 ],
 "riverPursuit": [
  [
   "mara",
   {
    "zh": "我带他们往有灯的街口走。拿到索引就回来，别追第二道影子。",
    "en": "I’m taking them to the lit junction. Get the index and come back. Don’t follow a second shadow."
   }
  ],
  [
   "nora",
   {
    "zh": "拍到索引就够了，不用替我找一个漂亮的结局。我在接伤员。",
    "en": "The index is enough. Don’t hunt for a neat ending on my account. I’m helping with the injured."
   }
  ]
 ],
 "recovery": [
  [
   "mara",
   {
    "zh": "这里。我们把能走动的人带过来了，还有名字没核完。你先撑住门，我再进去一趟。",
    "en": "Here. We got the people who could walk through, but the list isn’t checked yet. Hold the doorway while I go back."
   }
  ],
  [
   "sam",
   {
    "zh": "抄本在我手里，原件丢失的部分我会注明。不要重写成一次成功的行动。",
    "en": "I have the copy. I’ll mark the parts we lost with the original. We are not recording this as an unqualified success."
   }
  ]
 ],
 "memory": [
  [
   "sam",
   {
    "zh": "停电那晚，救护车过不来。你让我把人先安置在封印里，说等安全以后再问他们。",
    "en": "The ambulances couldn’t get through that night. You told me to shelter people inside the seal and ask them when it was safe."
   }
  ],
  [
   "sam",
   {
    "zh": "原来的条款写着“本人可以拒绝”。那行是我划掉的。你看过修改，也签了字。",
    "en": "The original said they could refuse. I crossed that line out. You saw the change and signed it."
   }
  ],
  [
   "nora",
   {
    "zh": "别用“我们”省掉名字。谁划的，谁签的，都得记下来。",
    "en": "Don’t hide names inside “we”. Write down who crossed it out and who signed."
   }
  ],
  [
   "mara",
   {
    "zh": "把我的证词放到旁边。原件里写着我被安全送达，签到簿却没有我的签名。",
    "en": "Put my statement beside it. The original says I arrived safely, but the sign-in book has no signature from me."
   }
  ],
  [
   "sam",
   {
    "zh": "对上那一栏，才能恢复原来的条件。这次不由我替谁填字。",
    "en": "Match that entry and we can recover the original condition. This time I am not filling it in for anyone."
   }
  ]
 ],
 "verdict": [
  [
   "nora",
   {
    "zh": "封起来，今晚就能止住。可那些还在名单之外的人，明早仍然查不到。",
    "en": "Seal it and tonight settles down. But the people missing from the list will still be missing tomorrow."
   }
  ],
  [
   "sam",
   {
    "zh": "全部拆掉，记录会一起回来。我们找得到名字，也可能同时收到几千份互相矛盾的求助。",
    "en": "Break it and all the records return together. We recover the names, and may receive thousands of conflicting calls for help at once."
   }
  ],
  [
   "mara",
   {
    "zh": "逐个问也不是轻省办法。有的人会拒绝，家属还得等。要有人一直在这里接他们。",
    "en": "Asking one at a time isn’t easy either. Some will refuse. Their families will still be waiting. Someone has to stay and help."
   }
  ],
  [
   "sam",
   {
    "zh": "那样做，你就不能再用剑替别人更改决定。连把他们改回“安全”也不行。",
    "en": "If you do that, the sword can no longer change a person’s decision. Not even to change them back to “safe”."
   }
  ],
  [
   "nora",
   {
    "zh": "你可以再看看原件。我们等你把要付的代价说清楚。",
    "en": "You can look at the original again. We’ll wait while you decide which cost you can answer for."
   }
  ]
 ],
 "ritual": [
  [
   "sam",
   {
    "zh": "原件已经固定在这里。按你选的办法处理它，我们会看着，也会留下记录。",
    "en": "The original is secured here. Carry out the plan you chose. We will watch, and we will keep the record."
   }
  ]
 ]
};
export const CARE_DIALOGUE={
 "ask": [
  [
   "mara",
   {
    "zh": "先别走。包还在栏杆后面，名单在最外层口袋。我听见下一层有人叫，后来没声了。",
    "en": "Wait. The bag is behind the railing; the list is in its outside pocket. Someone called from the floor below. Then it went quiet."
   }
  ],
  [
   "mara",
   {
    "zh": "你先看我的腿也行，替我取包也行。告诉我一声，别忽然又把我抱起来。",
    "en": "Check my leg first, or get the bag for me. Just tell me. Don’t suddenly pick me up again."
   }
  ]
 ],
 "triage": [
  [
   "mara",
   {
    "zh": "能活动，应该没断。谢谢。Nora 店里有冰袋，也有昨晚的照片。我们先去找她。",
    "en": "It moves. Probably not broken. Thank you. Nora has ice packs at her café, and photographs from last night. Let’s go to her."
   }
  ]
 ],
 "backpack": [
  [
   "mara",
   {
    "zh": "对，就是这个。名单没湿。你把包递给我就好，我自己拿得动。",
    "en": "That’s it. The list is dry. Just pass me the bag; I can carry it."
   }
  ],
  [
   "mara",
   {
    "zh": "第一页有 Nora 的电话。她拍了最后一批撤离的人，店就在 Strand 上。",
    "en": "Nora’s number is on the first page. She photographed the last group to leave. Her café is on the Strand."
   }
  ]
 ]
};
export const FILM_DIALOGUE={
 "before": [
  [
   "nora",
   {
    "zh": "先看急救腕带和回执，别猜那个人是谁。缩放、翻面都可以，底片不会因此坏掉。",
    "en": "Look at the first-aid wristband and receipt before guessing who it is. Zoom or turn it over. You won’t damage the negative."
   }
  ]
 ],
 "after": [
  [
   "nora",
   {
    "zh": "你也看见了。底层还露着 E17，上面却补成 E71。边上那道裂口没变，是同一条腕带。",
    "en": "You see it too. E17 is still visible underneath, but someone has written E71 over it. The tear at the edge is unchanged. It is the same wristband."
   }
  ],
  [
   "nora",
   {
    "zh": "我需要现场原图，不是一张圈了字的转发图。拍清楚两处登记牌，再找 Sam 核移交时间。",
    "en": "I need original field photographs, not a repost with a circle on it. Get both registration plaques clearly, then ask Sam to check the transfer time."
   }
  ]
 ]
};
export const ENDINGS={
 "oath": {
  "title": {
   "zh": "守誓 · 被封存的名字",
   "en": "The Oath · Names Under Seal"
  },
  "body": {
   "zh": "你封住修订节点，街口的灯恢复稳定。Sam 把仍未获准公开的名字放入密封目录，亲笔注明这次决定。Mara 带伤员离开，Nora 收起相机，没有参加庆祝。城市可以度过今晚；你仍要面对那些明早查不到亲人的家属。",
   "en": "You seal the revision nodes and the streetlights settle. Sam places the names still withheld from public view in a sealed catalogue and signs this decision himself. Mara leaves with the injured. Nora puts her camera away and declines the celebration. The city gets through tonight; tomorrow, families will still ask for the people they cannot find."
  }
 },
 "break": {
  "title": {
   "zh": "破誓 · 同时回来的声音",
   "en": "The Break · Voices Returning Together"
  },
  "body": {
   "zh": "圣剑切断修订机构，街上的人同时想起被抹去的事。有人认出失踪亲人，有人争执，有人坐在路边再也走不动。Mara 开始分发急救物资，Nora 建立公开核实台，Sam 接过第一摞互相矛盾的记录。你归还了记忆，也失去了替他们恢复旧秩序的捷径。",
   "en": "The sword severs the revision mechanism. People remember at once. Some recognise missing relatives; some argue; some sit down and cannot move. Mara distributes first-aid supplies. Nora sets up a public verification desk. Sam accepts the first stack of conflicting accounts. You have returned their memories and lost the shortcut that could impose the old order again."
  }
 },
 "guardian": {
  "title": {
   "zh": "守护 · 有人仍然说不",
   "en": "The Guardian · Someone Still Says No"
  },
  "body": {
   "zh": "你解除强制封印，把圣剑的改写权交还河潮。有人接过自己的记录，有人摇头离开；一位家属等到天亮，仍没等来同意。Mara 留下接应，Nora 保管不公开的原件，Sam 为每个不同决定另立一栏。你保留羽翼，却再也不能把他们的回答改成你希望的样子。这条路慢，也没有让所有人满意。",
   "en": "You release the compulsory seals and surrender the sword’s power of revision. Some take their records; others shake their heads and leave. One relative waits until dawn without receiving consent. Mara stays to help. Nora keeps the unpublished originals. Sam opens a separate entry for each decision. Your wings remain, but you can no longer make their answers suit your hopes. This way is slow, and it does not satisfy everyone."
  }
 }
};
export const CHOICES={
 "nora": [
  [
   "protect",
   {
    "zh": "先遮住 Mara 的身份，再找证人",
    "en": "Hide Mara’s identity, then contact the witnesses"
   }
  ],
  [
   "public",
   {
    "zh": "现在发布原始线索，让目击者来找我们",
    "en": "Publish the raw lead now so witnesses can find us"
   }
  ]
 ],
 "passage": [
  [
   "stealth",
   {
    "zh": "替我遮光，我从巡卫之间取原件",
    "en": "Damp my light. I’ll copy between the wardens"
   }
  ],
  [
   "pursuit",
   {
    "zh": "我从空中引开追踪，你守住抄写通道",
    "en": "I’ll draw pursuit into the air. Keep the copy channel open"
   }
  ]
 ],
 "riverChoice": [
  [
   "rescue",
   {
    "zh": "我留下撑出口；原件可能追不回来了",
    "en": "I’ll hold the exits. We may lose the original"
   }
  ],
  [
   "trace",
   {
    "zh": "我追索引。Mara，请先带人撤",
    "en": "I’ll follow the index. Mara, lead the evacuation"
   }
  ]
 ],
 "verdict": [
  [
   "oath",
   {
    "zh": "封住节点，先止住今晚的危险",
    "en": "Seal the nodes and stop tonight’s danger"
   }
  ],
  [
   "break",
   {
    "zh": "切断修订机构，让记录同时回来",
    "en": "Sever revision and return the records together"
   }
  ],
  [
   "guardian",
   {
    "zh": "逐个解除强制封印，放下改写权",
    "en": "Release each compulsory seal and surrender revision"
   }
  ]
 ]
};
export const RITUALS={
 "oath": [
  {
   "zh": "稳住失控节点",
   "en": "Stabilise the failing node"
  },
  {
   "zh": "封存仍未公开的记录",
   "en": "Seal the withheld records"
  },
  {
   "zh": "在目录上留下这次决定",
   "en": "Record this decision in the catalogue"
  }
 ],
 "break": [
  {
   "zh": "显露修订机构",
   "en": "Expose the revision mechanism"
  },
  {
   "zh": "用圣剑切断修订",
   "en": "Sever revision with the sword"
  },
  {
   "zh": "稳住回归记忆的空间",
   "en": "Stabilise the returning memories"
  }
 ],
 "guardian": [
  {
   "zh": "听取各自的回答",
   "en": "Hear each person’s answer"
  },
  {
   "zh": "解除强制封印",
   "en": "Release the compulsory seals"
  },
  {
   "zh": "交还圣剑的改写权",
   "en": "Surrender the sword’s power of revision"
  }
 ]
};
export const BEAT_GUIDANCE={
 "dormant": {
  "why": {
   "zh": "钟声少了一拍，屋顶出现求救信号。",
   "en": "A bell missed a beat and a distress light appeared on the roof."
  },
  "next": {
   "zh": "先观察附近，再接近求救信号。",
   "en": "Look around, then approach the distress light."
  },
  "success": {
   "zh": "找到屋顶上的 Mara。",
   "en": "Find Mara on the roof."
  },
  "askHint": {
   "zh": "找不到信号时，可开启目标导航；不会因此失去奖励。",
   "en": "If you lose the light, turn on objective navigation. It does not reduce rewards."
  }
 },
 "rescue": {
  "why": {
   "zh": "Mara 的腿受伤，没法跨过屋顶裂口。",
   "en": "Mara has injured her leg and cannot cross the damaged roof."
  },
  "next": {
   "zh": "用当前的飞行操作升到她的高度，在近处展开保护。",
   "en": "Use your current flight controls to reach her height, then open protection nearby."
  },
  "success": {
   "zh": "在接应范围内稳定保护到完成。",
   "en": "Maintain protection within reach until the rescue completes."
  },
  "askHint": {
   "zh": "先确认高度。只在街上对准屋顶，不算接近了她。",
   "en": "Check your altitude first. Looking at the roof from the street is not the same as reaching her."
  }
 },
 "carry": {
  "why": {
   "zh": "Mara 已离开裂口，还需要在安全路面站稳。",
   "en": "Mara is clear of the crack but needs somewhere safe to stand."
  },
  "next": {
   "zh": "回到安全街道，先降落，再解除保护。",
   "en": "Return to the safe street, land, then lower protection."
  },
  "success": {
   "zh": "Mara 在安全点落地，能告诉你下一步。",
   "en": "Mara reaches safe ground and can tell you what she needs next."
  },
  "askHint": {
   "zh": "飞到标记上方还不够；落地后再完成交接。",
   "en": "Hovering above the marker is not enough. Land before finishing the transfer."
  }
 },
 "aftercare": {
  "why": {
   "zh": "急救包里有昨夜名单，Mara 也需要处理伤口。",
   "en": "The first-aid bag holds last night’s list, and Mara needs her injury checked."
  },
  "next": {
   "zh": "选择先检查伤口，或替她回屋顶取包。",
   "en": "Choose to check her injury first or fetch the bag from the roof."
  },
  "success": {
   "zh": "两条路都会得到 Nora 的线索，人物会记得你的做法。",
   "en": "Both routes lead to Nora. Mara will remember how you helped."
  },
  "askHint": {
   "zh": "这是援助次序，不是隐藏的善恶题。可以按现场需要决定。",
   "en": "This chooses the order of help, not a hidden morality score. Decide what the situation needs."
  }
 },
 "nora": {
  "why": {
   "zh": "Nora 拍下了最后一批撤离者，底片和回执可能不一致。",
   "en": "Nora photographed the last evacuees. Her film and receipt may not agree."
  },
  "next": {
   "zh": "走近 Nora，检查底片，再讨论怎样处理线索。",
   "en": "Approach Nora, inspect the film, then discuss what to do with the lead."
  },
  "success": {
   "zh": "亲自找到编号异常，并作出知情选择。",
   "en": "Find the registration discrepancy yourself and make an informed choice."
  },
  "askHint": {
   "zh": "先放大急救腕带；看不清时可调曝光，再翻到背面检查回执。",
   "en": "Enlarge the first-aid wristband. Adjust exposure if needed, then turn it over to inspect the receipt."
  }
 },
 "photograph": {
  "why": {
   "zh": "底片不能单独证明现场记录被改过。",
   "en": "The film alone cannot prove that the field record changed."
  },
  "next": {
   "zh": "按机位指引拍摄两处登记牌，保留原图。",
   "en": "Use the camera guides to photograph both registration plaques and keep the originals."
  },
  "success": {
   "zh": "取得两张位置与朝向正确的实拍照片。",
   "en": "Capture both field photos with the correct position and framing."
  },
  "askHint": {
   "zh": "在正确机位附近看取景对齐提示；夜晚不阻止取证。",
   "en": "Near the camera position, watch the alignment feedback. Night does not block the evidence."
  }
 },
 "archive": {
  "why": {
   "zh": "Sam 的移交簿能核对哪一处被覆盖。",
   "en": "Sam’s transfer book can show which entry was overwritten."
  },
  "next": {
   "zh": "在档案桌选择相关证据，叠加、对齐，再标出异常。",
   "en": "At the archive table, select related evidence, overlay and align it, then mark the discrepancy."
  },
  "success": {
   "zh": "用可见差异支持比对结果，而不是猜卡片组合。",
   "en": "Support the comparison with a visible difference rather than guessing card pairs."
  },
  "askHint": {
   "zh": "先看登记牌边缘是否重合，再观察同一格里的编号和墨迹。",
   "en": "Align the plaque edges first, then inspect the number and ink in the same entry."
  }
 },
 "witness": {
  "why": {
   "zh": "Mara 要自己核对签到簿，才愿意签证词。",
   "en": "Mara wants to check the sign-in book herself before signing a statement."
  },
  "next": {
   "zh": "先听她说，再在地面陪她回咖啡馆。",
   "en": "Hear her out, then accompany her back to the café on foot."
  },
  "success": {
   "zh": "两人一同到达，她完成核对并自愿作证。",
   "en": "Arrive together so she can check the book and choose to testify."
  },
  "askHint": {
   "zh": "她停下或落后时靠近等一等。若确实卡住，可在安全路面召回。",
   "en": "Wait nearby if she stops or falls behind. If she gets stuck, recall her on safe ground."
  }
 },
 "bell": {
  "why": {
   "zh": "档案录音缺了声音，回声印记能补上残段。",
   "en": "The archive recording is incomplete. The echo marks can supply its missing sounds."
  },
  "next": {
   "zh": "重听录音，逐个辨认声音与符号。",
   "en": "Replay the recording and identify each sound and symbol."
  },
  "success": {
   "zh": "把三段声音接成与档案一致的一句记录。",
   "en": "Join the three sounds into the sequence described by the archive."
  },
  "askHint": {
   "zh": "先区分低沉潮声、短促人声和明亮钟音，再看档案里的先后关系。",
   "en": "First distinguish the low tide, brief voice and clear bell, then check the order implied by the archive."
  }
 },
 "passage": {
  "why": {
   "zh": "原件库已经打开，但巡卫仍在保护它。",
   "en": "The original-record store is open, but its wardens remain active."
  },
  "next": {
   "zh": "听清两条路的风险，选一种取证办法。",
   "en": "Hear the risks of both routes and choose a way to obtain the record."
  },
  "success": {
   "zh": "确定路线并开始取得原始记录。",
   "en": "Choose a route and start recovering the original record."
  },
  "askHint": {
   "zh": "安静路线重观察，空中路线重飞行；两者都可取得关键记录。",
   "en": "The quiet route rewards observation; the aerial route rewards flight control. Both can recover the key record."
  }
 },
 "infiltration": {
  "why": {
   "zh": "三段原始记录能拼出封印的签认人。",
   "en": "Three parts of the original record identify who authorised the registration plaque."
  },
  "next": {
   "zh": "按照所选路线，观察巡卫或跟住追踪目标。",
   "en": "Use your chosen route: observe the wardens or follow the moving target."
  },
  "success": {
   "zh": "完整取回三段记录。",
   "en": "Recover all three parts."
  },
  "askHint": {
   "zh": "被发现后先退开或找掩体；飞行时看目标的下一次转向，不必一直冲刺。",
   "en": "If spotted, retreat or use cover. In flight, watch the target’s next turn; constant boosting is unnecessary."
  }
 },
 "riverChoice": {
  "why": {
   "zh": "出口失稳时，携带索引的回声也正在离开。",
   "en": "The exits are failing while the echo with the index is leaving."
  },
  "next": {
   "zh": "先观察现场，再告诉 Mara 你会留守还是追踪。",
   "en": "Look at the situation, then tell Mara whether you will stay or pursue."
  },
  "success": {
   "zh": "明确分工，让另一侧的人知道该怎么行动。",
   "en": "Make a clear plan so the others know what to do."
  },
  "askHint": {
   "zh": "留下更稳妥地护住出口；追踪可保全原件，但 Mara 要独自承担撤离。",
   "en": "Staying helps secure the exits. Pursuit preserves the original, while Mara takes responsibility for the evacuation."
  }
 },
 "riverRescue": {
  "why": {
   "zh": "三处避难点面对的危险并不相同。",
   "en": "The three refuges face different dangers."
  },
  "next": {
   "zh": "观察出口、伤员和结界，按现场需要给予援助。",
   "en": "Check the exits, the injured and the ward, then give the help needed."
  },
  "success": {
   "zh": "让每处的人安全离开，并确认最后一人。",
   "en": "Get people out of each refuge and check the last person."
  },
  "askHint": {
   "zh": "不要只看任务光点；观察正在等待或走不动的人。",
   "en": "Do not watch only the task marker. Look for people waiting or struggling to move."
  }
 },
 "riverPursuit": {
  "why": {
   "zh": "索引中的原始时间戳正在被带离。",
   "en": "The original timestamp in the index is being carried away."
  },
  "next": {
   "zh": "跟住可见回声，预判转向并避开障碍。",
   "en": "Follow the visible echo, anticipate its turns and avoid obstacles."
  },
  "success": {
   "zh": "截取索引后回到河岸确认撤离情况。",
   "en": "Intercept the index, then return to check the evacuation."
  },
  "askHint": {
   "zh": "距离拉开时先回到安全航线；不需要贴着建筑缝隙追。",
   "en": "If you fall behind, return to the safe flight line. You do not need to skim narrow building gaps."
  }
 },
 "recovery": {
  "why": {
   "zh": "部分人和记录已被保住，但还有具体损失待确认。",
   "en": "Some people and records survived, but the losses still need checking."
  },
  "next": {
   "zh": "到 Mara 的安全点，补稳出口并核实留下的人。",
   "en": "Go to Mara’s safe point, steady the exit and check who remains."
  },
  "success": {
   "zh": "带走幸存者的回报和注明缺失的抄本。",
   "en": "Obtain the survivors’ report and the copy with its missing parts marked."
  },
  "askHint": {
   "zh": "可以继续补救，也可以重试最近检查点；旧奖励不会因此重复发放。",
   "en": "You may recover from this or retry the latest checkpoint. Earlier rewards are not paid again."
  }
 },
 "memory": {
  "why": {
   "zh": "圣剑印记把旧记录与你联系起来，Mara 的证词能检验原件。",
   "en": "The sword mark connects you to the old record. Mara’s statement can test what it claims."
  },
  "next": {
   "zh": "在大厅工作台对照记录与证词，找出被划去的条件。",
   "en": "At the hall workbench, compare the record and statement and find the crossed-out condition."
  },
  "success": {
   "zh": "恢复可核对的原始条款，再进入最终讨论。",
   "en": "Recover a verifiable original condition before the final discussion."
  },
  "askHint": {
   "zh": "关注“安全送达”与“本人签认”是否说的是同一回事。",
   "en": "Check whether “arrived safely” and “signed in person” establish the same thing."
  }
 },
 "verdict": {
  "why": {
   "zh": "止险、公开和逐人确认各有代价。",
   "en": "Containment, full disclosure and individual choice each carry a cost."
  },
  "next": {
   "zh": "听三人的意见；可先回看证据与缺少的证词。",
   "en": "Hear all three people. You may review the evidence and missing testimony first."
  },
  "success": {
   "zh": "理解可预见的后果后，明确选择一个方案。",
   "en": "Choose a plan after understanding its foreseeable consequences."
  },
  "askHint": {
   "zh": "第三条路需要真实援助、可信证词和同意条款。条件不足时先查手记说明。",
   "en": "The third course needs practical help, reliable testimony and the consent clause. Check the journal for anything missing."
  }
 },
 "ritual": {
  "why": {
   "zh": "最后的决定需要由你亲自落实。",
   "en": "The final decision must be carried out by you."
  },
  "next": {
   "zh": "查看所选方案对应的行动，观察现场反应。",
   "en": "Follow the actions for your chosen plan and watch the scene respond."
  },
  "success": {
   "zh": "完成最后一步，并看见人物对结果的反应。",
   "en": "Finish the final step and see how the people respond."
  },
  "askHint": {
   "zh": "若不确定，查看当前节点的动作提示；离开不会自动替你选结局。",
   "en": "If unsure, read the action at the current node. Leaving does not choose an ending for you."
  }
 },
 "complete": {
  "why": {
   "zh": "你的决定已经留下后果。",
   "en": "Your decision has left consequences."
  },
  "next": {
   "zh": "自由走动，回访人物或查看结局档案。",
   "en": "Explore freely, revisit the people or read the ending record."
  },
  "success": {
   "zh": "保留已完成的故事与城市后续状态。",
   "en": "Keep the completed story and its aftermath."
  },
  "askHint": {
   "zh": "可以继续其他任务。无需重新开档才能离开剧情。",
   "en": "Other activities remain available. You do not need a new save to leave the campaign."
  }
 }
};
export const NARRATIVE_REACTIONS={
 "protect": [
  [
   "nora",
   {
    "zh": "我先把 Mara 的脸遮住。联系证人要花点时间，你拍照时顺便确认两处登记牌都还在。",
    "en": "I’ll obscure Mara’s face first. Contacting the witnesses will take time. While you photograph the registration plaques, check that both are still there."
   }
  ]
 ],
 "public": [
  [
   "nora",
   {
    "zh": "发出去了。已经有人回了时间戳。我会跟 Mara 解释，你也得听她怎么说。",
    "en": "It’s out. Someone has already replied with a timestamp. I’ll explain to Mara. You need to hear what she says too."
   }
  ]
 ],
 "recordRecovered": [
  [
   "sam",
   {
    "zh": "停一下。这个剑柄印记，和你手里的一样。",
    "en": "Wait. That sword-hilt mark matches the one you carry."
   }
  ],
  [
   "sam",
   {
    "zh": "我认得它，却没让你先看原簿。这件事我会当面解释。",
    "en": "I recognised it and still didn’t show you the register. I owe you an explanation in person."
   }
  ]
 ],
 "escort": [
  [
   "mara",
   {
    "zh": "到了。让我自己翻到那一页……好，这句可以记下来。我愿意签。",
    "en": "We’re here. Let me turn to the page myself… All right. You can record that. I’ll sign it."
   }
  ]
 ],
 "rescuePriority": [
  [
   "mara",
   {
    "zh": "出口稳了。那位走得慢的也过来了。索引没追上，但这几个名字可以核掉了。",
    "en": "The exit is holding. The slower one made it through too. We lost the index, but we can check these names off."
   }
  ]
 ],
 "tracePriority": [
  [
   "mara",
   {
    "zh": "我们撤出来了。有人扭了脚，包裹还留在河边；不是所有东西都保住了。把你拿到的原件给 Sam。",
    "en": "We got out. Someone turned an ankle, and bags are still by the river. We didn’t save everything. Take the original you recovered to Sam."
   }
  ]
 ]
};
