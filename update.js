/* Getting new versions onto the phone */
import {$,toast} from './ui.js';
import {live} from './store.js';
import {map} from './map.js';

export const VER=8; // same number as V in sw.js
/* updates: a new version downloads by itself; this only offers the reload, and never while they're in the middle of something */
let reg=null,looked=0;
const busy=()=>live.saving||live.tracing||live.aiming||!$('#sheet').hidden||!!document.activeElement?.closest?.('input,textarea,select');
function updBar(){const b=$('#upd'),hide=!live.newer||busy();if(b.hidden!==hide){b.hidden=hide;map.invalidateSize()}}
const askVer=()=>navigator.serviceWorker?.controller?.postMessage('version');
async function look(){if(!reg||!navigator.onLine)return false;looked=Date.now();await reg.update();const w=reg.installing||reg.waiting;if(!w)return true;
  await new Promise(ok=>{const t=setTimeout(ok,30000),f=()=>{if(w.state==='activated'||w.state==='redundant'){clearTimeout(t);ok()}};w.addEventListener('statechange',f);f()});if(w.state!=='activated')throw Error('not in yet');live.newer=true;updBar();return true}
$('#upd').onclick=()=>{if(busy())return updBar();location.reload()};
export async function checkNow(){
  const b=$('#ver-go');b.disabled=true;b.textContent='Checking';let t;
  try{const ok=await look();t=live.newer?null:ok?'You have the newest version.':navigator.onLine?'Updates are not available in this browser.':'You need signal to check.'}catch{t='Could not check. Try again with better signal.'}
  if(!$('#ver-go'))return;$('#ver-go').disabled=false;
  if(live.newer){$('#ver-go').textContent='Update now';$('#ver-go').onclick=()=>live.saving?toast('Still saving a map. Try again when it finishes.'):location.reload()}else{$('#ver-go').textContent='Check for update';toast(t)}
}
export function startUpdates(){
  if(!('serviceWorker' in navigator))return;
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.version&&e.data.version!==VER){live.newer=true;updBar()}});
  navigator.serviceWorker.addEventListener('controllerchange',askVer);
  navigator.serviceWorker.register('sw.js').then(r=>{reg=r;askVer();look().catch(()=>{})}).catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){askVer();if(Date.now()-looked>6e4)look().catch(()=>{})}});
  setInterval(()=>{if(live.newer)updBar()},700);
}
