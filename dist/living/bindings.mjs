// Translate physical keys before the legacy listeners. Preserve native input in panels and forms.
const actions={KeyW:'前进',KeyS:'后退',KeyA:'向左',KeyD:'向右',KeyE:'交互 / 上下车',KeyV:'切换视角',KeyR:'车辆复位',KeyU:'使用装备',KeyN:'地图',Space:'跳跃',Tab:'武器轮盘'};
const choices=[...Object.keys(actions),'KeyI','KeyL','KeyY','KeyZ','KeyX'];
const name=k=>k.startsWith('Key')?k.slice(3):k;
export function normalizeBindings(raw){if(!raw||typeof raw!=='object')return {};const valid={};for(const k of Object.keys(actions))if(choices.includes(raw[k]))valid[k]=raw[k];const used=new Set();for(const k of Object.keys(actions)){const v=valid[k]||k;if(used.has(v))return {};used.add(v)}return valid}
export function installBindings(){let binds={};try{binds=normalizeBindings(JSON.parse(localStorage.getItem('strand-keys-v07')))}catch{}
 const active=new Map();
 function translate(e){
  if(e.__strandMapped||document.querySelector('#loading'))return;
  let code=active.get(e.code);
  if(e.type==='keydown'&&!code){
   const context=window.CityWorld?.living?.context?.();
   if(document.activeElement?.closest?.('input,select,textarea,#ll-panel')||['PAUSED','PHOTO','DIALOGUE'].includes(context))return;
   const input=Object.keys(actions).find(k=>(binds[k]||k)===e.code);
   if(!input&&!Object.hasOwn(actions,e.code))return;
   code=input||'Unassigned';if(code===e.code)return;active.set(e.code,code);
  }
  if(!code)return;
  if(e.type==='keyup')active.delete(e.code);e.preventDefault();e.stopImmediatePropagation();
  if(code==='Unassigned')return;const mapped=new KeyboardEvent(e.type,{code,key:name(code),repeat:e.repeat,bubbles:true,cancelable:true,shiftKey:e.shiftKey});mapped.__strandMapped=true;
  (e.target||document.body).dispatchEvent(mapped);
 }
 for(const type of ['keydown','keyup'])addEventListener(type,translate,true);
 addEventListener('blur',()=>active.clear());
 return ()=>{const d=document.createElement('details');d.id='key-bindings';d.innerHTML='<summary>键位分配</summary>';const controls=new Map();
 for(const [k,label] of Object.entries(actions)){const row=document.createElement('label'),el=document.createElement('select');row.textContent=label;el.setAttribute('aria-label',label);for(const candidate of choices)el.add(new Option(name(candidate),candidate));el.value=binds[k]||k;controls.set(k,el);row.append(el);d.append(row);
  el.onchange=()=>{const old=binds[k]||k,dupe=Object.keys(actions).find(act=>act!==k&&(binds[act]||act)===el.value);if(dupe){binds[dupe]=old;controls.get(dupe).value=old}binds[k]=el.value;save()};}
 function save(){try{localStorage.setItem('strand-keys-v07',JSON.stringify(binds))}catch{}}
 const reset=document.createElement('button');reset.textContent='恢复默认键位';reset.onclick=()=>{binds={};for(const [k,el] of controls)el.value=k;save()};d.append(reset);document.querySelector('#controls-v07').after(d)};
}
