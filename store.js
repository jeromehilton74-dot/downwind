/* What the app remembers. Everything stays on this phone */
import {toast} from './ui.js';

export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
export const live={saving:false,tracing:false,trace:[],aiming:false,here:null,newer:false}; // what's going on right now, never saved
const DB=new Promise((ok,no)=>{const r=indexedDB.open('downwind',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('tiles')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const db=async(store,mode,f)=>{const d=await DB;return new Promise((ok,no)=>{const t=d.transaction(store,mode),q=f(t.objectStore(store));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})};
export const get=(k,s='kv')=>db(s,'readonly',o=>o.get(k)),put=(k,v,s='kv')=>db(s,'readwrite',o=>o.put(v,k));
export const S={pins:[],shapes:[],log:[],set:{base:'air',contours:false,creeks:true,lines:true,owners:true,quarters:false,scent:true,red:false,mode:'deer',kit:{}},wx:null,view:null};
export async function save(k){try{await put(k,S[k])}catch(e){toast('Your phone would not save that. Check free storage, then try again.');throw e}}
export function keepHint(){navigator.storage?.persist?.().catch(()=>{})}
export async function loadSaved(){for(const k of ['pins','shapes','log','set','wx','view','draft','draftD']){const v=await get(k).catch(()=>null);if(v)S[k]=k==='set'?{...S.set,...v}:v}}
