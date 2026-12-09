export const DEFAULT_BUDGET=256*1024*1024;
export const itemBytes=i=>(i.blob?.size||0)+(i.thumb?.length||0)*2+1024;
export class AlbumBudgetError extends Error{constructor(used,required,budget){super('Album storage budget exceeded');Object.assign(this,{name:'AlbumBudgetError',used,required,budget});}}
export class Store{
 constructor({indexedDB=globalThis.indexedDB,budget=DEFAULT_BUDGET}={}){this.indexedDB=indexedDB;this.budget=budget;this.mem=[];this.db=null;this.queue=Promise.resolve();this.ready=this.open();}
 open(){return new Promise(resolve=>{try{const r=this.indexedDB?.open('gta-london-album',1);if(!r){resolve();return;}r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('items'))r.result.createObjectStore('items',{keyPath:'id'});};r.onsuccess=()=>{this.db=r.result;this.db.onversionchange=()=>{this.db.close();this.db=null;};resolve();};r.onerror=r.onblocked=()=>resolve();}catch{resolve();}});}
 async all(){await this.ready;if(!this.db)return [...this.mem];return new Promise((resolve,reject)=>{try{const tx=this.db.transaction('items','readonly'),q=tx.objectStore('items').getAll();q.onsuccess=()=>resolve(q.result||[]);q.onerror=()=>reject(q.error);}catch(e){reject(e);}});}
 async stats(){const items=await this.all();return {bytes:items.reduce((n,i)=>n+itemBytes(i),0),photos:items.filter(i=>i.type==='photo').length,clips:items.filter(i=>i.type==='clip').length,budget:this.budget,persistent:!!this.db};}
 put(item){const job=this.queue.then(()=>this.commit(item));this.queue=job.catch(()=>{});return job;}
 async commit(item){await this.ready;const items=await this.all(),old=items.find(i=>i.id===item.id);
  // A content digest deduplicates byte-identical originals, never different edits.
  if(!old&&item.blob&&globalThis.crypto?.subtle){const digest=await crypto.subtle.digest('SHA-256',await item.blob.arrayBuffer());item.digest=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');const same=items.find(i=>i.digest===item.digest&&i.type===item.type);if(same)return {item:same,duplicate:true,persistent:!!this.db};}
  const used=items.reduce((n,i)=>n+itemBytes(i),0),required=itemBytes(item)-(old?itemBytes(old):0),budget=this.db?this.budget:Math.min(this.budget,32*1024*1024);
  if(required>0&&used+required>budget)throw new AlbumBudgetError(used,required,budget);
  if(!this.db){const i=this.mem.findIndex(m=>m.id===item.id);if(i<0)this.mem.push(item);else this.mem[i]=item;return {item,persistent:false};}
  await new Promise((resolve,reject)=>{const tx=this.db.transaction('items','readwrite');tx.objectStore('items').put(item);tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||new Error('Album write failed'));});return {item,persistent:true};
 }
 async del(id){await this.ready;if(!this.db){this.mem=this.mem.filter(i=>i.id!==id);return;}await new Promise((resolve,reject)=>{const tx=this.db.transaction('items','readwrite');tx.objectStore('items').delete(id);tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error||new Error('Album delete failed'));});}
}
