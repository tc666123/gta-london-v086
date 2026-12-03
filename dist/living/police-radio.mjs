// British police radio dispatch: synthesized radio squelch + browser text-to-speech (en-GB). No downloaded or copyrighted audio.
const lines={
  1:['Control to all units. Suspect reported. Stand by for a description.','All received. Officer requires assistance, suspect making off.'],
  2:['All units, vehicle pursuit authorised. Suspect is violent. Approach with caution.','Units are responding. Suspect has failed to stop.'],
  3:['Air support is airborne. Searchlight on the suspect.','Any unit, any unit. Suspect is armed and dangerous.'],
  4:['Helicopter is cleared to engage. Authority for firearms has been granted.','Priority one. All units converge. Gunship is weapons hot.'],
  5:['Code zero. Weapons free. All units, all routes closed.','Suspect is hostile. Air unit is cleared for rockets.']
};
const lost={0:['Suspect lost. All units, stand down.'],more:['Suspect has broken contact. Maintain the search.']};
let prev=0,lastAt=-99,voice=null,pickN=0;
const pick=a=>a[Math.floor(Math.random()*a.length)];
function findVoice(){const all=window.speechSynthesis?.getVoices?.()||[];const uk=all.filter(v=>/en[-_]GB/i.test(v.lang));return uk.find(v=>/male|daniel|oliver|arthur/i.test(v.name)&&!/female/i.test(v.name))||uk[0]||null}
function squelch(open){const m=window.GtaPresentation?.music,c=m?.ctx;if(!c||c.state!=='running')return;const t=c.currentTime,g=c.createGain(),o=c.createOscillator(),n=c.createBufferSource(),bp=c.createBiquadFilter(),ng=c.createGain();
  const buf=c.createBuffer(1,Math.floor(c.sampleRate*.2),c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;n.buffer=buf;bp.type='bandpass';bp.frequency.value=1900;bp.Q.value=.8;ng.gain.setValueAtTime(.05,t);ng.gain.exponentialRampToValueAtTime(.0005,t+.16);
  o.frequency.value=open?1180:880;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.01);g.gain.setValueAtTime(.035,t+.07);g.gain.linearRampToValueAtTime(0,t+.09);
  o.connect(g).connect(c.destination);n.connect(bp).connect(ng).connect(c.destination);o.start(t);n.start(t);o.stop(t+.1);n.stop(t+.2)}
function say(text){if(document.hidden||!window.speechSynthesis)return;try{squelch(true);const u=new SpeechSynthesisUtterance(text);u.lang='en-GB';voice=voice||findVoice();if(voice)u.voice=voice;u.rate=.98;u.pitch=.7;u.volume=.75;u.onend=()=>squelch(false);setTimeout(()=>{try{speechSynthesis.cancel();speechSynthesis.speak(u)}catch{}},220)}catch{}}
window.speechSynthesis?.addEventListener?.('voiceschanged',()=>{voice=findVoice()});
window.addEventListener('gta-wanted',e=>{const level=e.detail?.level|0,now=performance.now()/1000;
  if(level===prev)return;const rising=level>prev;prev=level;if(now-lastAt<8)return;lastAt=now;
  if(rising){const street=document.querySelector('#street')?.firstChild?.textContent?.trim();say(pick(lines[Math.min(5,level)])+(street&&level===1?` Last seen on ${street}.`:''))}
  else say(pick(level===0?lost[0]:lost.more))});
