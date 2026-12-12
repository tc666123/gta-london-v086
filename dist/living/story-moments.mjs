const t=(zh,en)=>({zh,en});
// These are short in-engine memory/communication beats, not pre-rendered footage.
export const MOMENTS={
 record:{label:t('记忆残片 · 圣剑的印记','Memory fragment · The sword mark'),lines:[
 ['sam',t('带出的记录上，印记和你圣剑护手上的一样。我认得它。','The mark on the recovered record matches your sword’s guard. I recognise it.')],
 ['echo',t('“名单来不及核了。” …… “先把他们保护起来。” 暴雨和敲门声之后，记忆只剩空白。','“There is no time to check the list.” … “Protect them first.” Beyond rain and knocking, the memory is blank.')],
 ['sam',t('留下印记的人是你。可那晚到底发生了什么，必须核对记录和证词，不能靠我一句话。','You left the mark. But what happened that night must be checked against the records and testimony. My word alone is not enough.')],
 ['mara',t('河岸有人被困！出口正在失稳。带上记录，快来。','People are trapped by the river! The exits are failing. Bring the record. We need you.')]
 ]},
 aftermath:{label:t('河岸余波 · 不同的回答','Riverbank aftermath · Different answers'),lines:[
 ['survivor',t('我想起来了……她是我的姐姐。请让我先给家里打个电话。','I remember… she is my sister. Please let me call home first.')],
 ['resident',t('别把那份记录打开。我知道你想帮忙，但我现在不想看。','Do not open that record. I know you want to help. I do not want to see it now.')],
 ['mara',t('把这两个回答都记下来。Sam 留着旧副本，我们去大厅核对。','Record both answers. Sam has the old copy. We will check it at the hall.')]
 ]},
 memory:{label:t('记忆复现 · 原始誓约','Memory returns · The first Covenant'),lines:[
 ['sam',t('那晚救护车过不来，下一批伤员已经到了。我删掉了“本人可以拒绝”。你看过修改，也签了字。','The ambulances could not get through. More injured people were arriving. I removed “the person may refuse”. You saw the change and signed it.')],
 ['keeper',t('你用圣剑留下金色印记，先把他们安置进保护。你当时真心想救人，却没有留下明确的终止与重新询问的办法。','You left a golden mark with your sword and placed them in protection. You meant to save lives. You left no clear endpoint or way to ask again.')],
 ['mara',t('过去不能重来。现在这份证词是我自己决定给你的。接下来，先听完每个人，再回答。','We cannot redo the past. I chose to give you this statement. Before you answer now, hear everyone out.')]
 ]}
};
export function nextStoryMoment(s,seen=[]){if(s.phase==='riverChoice'&&s.has('keeper-record')&&!seen.includes('record'))return'record';if(s.phase==='memory'&&!seen.includes('aftermath'))return'aftermath';if(s.phase==='verdict'&&!seen.includes('memory'))return'memory';return null;}

export const MOMENT_SPEAKERS={sam:t('Sam','Sam'),mara:t('Mara','Mara'),echo:t('记忆中的声音','A remembered voice'),survivor:t('获救居民','A survivor'),resident:t('另一位居民','Another resident'),keeper:t('守誓者的记忆','The Keeper’s memory')};
