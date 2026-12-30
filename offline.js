/* Saving an area of map for no signal */
import * as X from './lib.js';
import {$,sheet,toast} from './ui.js';
import {get,live,put} from './store.js';
import {LY,getTile} from './tiles.js';
import {map} from './map.js';
import {drawLines,near13,quarters,sections} from './survey.js';

/* save an area for no signal */
function wanted(b){
  const out=[],add=(k,z0,z1)=>{for(let z=z0;z<=z1;z++)for(let x=X.z2x(b.getWest(),z);x<=X.z2x(b.getEast(),z);x++)for(let y=X.z2y(b.getNorth(),z);y<=X.z2y(b.getSouth(),z);y++)out.push([k,z,x,y])};
  add('air',12,16);add('topo',13,16);add('creeks',14,16);add('contours',15,16);add('close',16,16);
  for(const [x,y] of near13(b))out.push(['sec',13,x,y],['qq',13,x,y]);return out;
}
const WAITS=[0,2000,5000,10000];
$('#b-save').onclick=()=>{
  if(live.saving)return toast('Still saving the last area.');
  const b=map.getBounds(),w=wanted(b),mi=(map.distance(b.getSouthWest(),b.getSouthEast())/1609.344).toFixed(1);
  if(w.length>700)return sheet('Zoom in a little',`<p>This view is ${mi} miles wide. Zoom in until just your hunting ground shows, then tap save again.</p><div class="row"><button class="btn hot" data-close>OK</button></div>`);
  sheet('Save for no signal',`<p>Keeps the aerial photo, topo, creeks, contours and survey lines for what's on screen, about ${mi} miles wide.</p><p class="dim sm">The state's property lines need signal. Your own land lines don't.</p><p class="dim sm" id="sv-out" role="status">${w.length} map pieces. Keep the app open until it finishes.</p><div class="bar"><b id="sv-bar" style="width:0;background:var(--hot)"></b></div><div class="row" id="sv-row"><button class="btn hot" id="sv-go">Save this area</button></div>`);
  let left=w;
  const run=async()=>{
    live.saving=true;$('#busy').hidden=true;$('#sv-row').innerHTML='<button class="btn hot" disabled>Saving</button>';let full=false;
    const say=t=>{const o=$('#sv-out'),r=$('#sv-bar');if(o){o.textContent=t;r.style.width=(w.length-left.length)/w.length*100+'%'}};
    for(const wait of WAITS){
      if(!left.length||full)break;
      if(wait){say(`Fetching the last ${left.length} again`);await new Promise(r=>setTimeout(r,wait))}
      const todo=left.slice();let i=0;
      const step=async()=>{while(i<todo.length&&!full){const j=todo[i++],[k,z,x,y]=j,key=`${k}/${z}/${x}/${y}`;
        try{
          if(k==='sec')await sections(x,y);else if(k==='qq')await quarters(x,y);
          else if(!await get(key,'tiles')){const blob=await getTile(k,z,x,y,AbortSignal.timeout(45000));try{await put(key,blob,'tiles')}catch{full=true;return}}
          left=left.filter(q=>q!==j);
        }catch{}
        say(`${w.length-left.length} of ${w.length} saved`)}};
      await Promise.all([step(),step(),step(),step()]);
    }
    live.saving=false;Object.values(LY).forEach(l=>map.hasLayer(l)&&l.redraw());drawLines();
    const n=left.length,pcs=n===1?'1 piece':`${n} pieces`,msg=full?'Your phone ran out of room for maps.':!n?'Saved. This area works with no signal.':n<=w.length*.1?`This area works with no signal. ${pcs} of ${w.length} would not load, so you may see a blank or blurry square.`:`Saved ${w.length-n} of ${w.length}. The map service is slow right now, so try again in a few minutes.`;
    if(!$('#sv-out'))return toast(msg,6000);
    say(msg);$('#sv-row').innerHTML=(n?'<button class="btn" id="sv-again">Try again</button>':'')+'<button class="btn hot" data-close>Done</button>';if(n)$('#sv-again').onclick=run;
  };
  $('#sv-go').onclick=run;
};
