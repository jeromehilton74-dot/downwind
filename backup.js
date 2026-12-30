/* Saving a copy of your data, and putting it back */
import * as X from './lib.js';
import {toast} from './ui.js';
import {S,save} from './store.js';
import {drawPins} from './pins.js';
import {addLand,drawShapes} from './land.js';

export async function backup(){
  const t=JSON.stringify({app:'downwind',v:1,made:new Date().toISOString(),pins:S.pins,shapes:S.shapes,log:S.log}),f=new File([t],`downwind-${X.iso(new Date())}.json`,{type:'application/json'});
  try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);
}
export async function restore(f){
  try{const t=await f.text();if(X.isLand(JSON.parse(t)))return addLand(t);
    const j=X.cleanBackup(JSON.parse(t)),mix=(a,b)=>[...a.filter(p=>!b.some(q=>q.id===p.id)),...b];
    for(const k of ['pins','shapes','log']){S[k]=mix(S[k],j[k]);await save(k)}
    drawPins();drawShapes();toast(`Restored ${j.pins.length} pins and ${j.log.length} log entries`);
  }catch(e){toast(/Downwind/.test(e.message)?e.message:'That file could not be read.')}
}
