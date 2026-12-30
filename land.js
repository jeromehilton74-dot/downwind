/* Land, fences and trails: drawing them, and adding them from a land file */
import * as X from './lib.js';
import {$,esc,sheet,shut,toast} from './ui.js';
import {S,keepHint,live,save,uid} from './store.js';
import {G,map} from './map.js';

export function drawShapes(){G.shapes.clearLayers();for(const s of S.shapes)(s.kind==='line'?L.polyline(s.pts,{color:'#fff',weight:3,dashArray:'6 6'}):L.polygon(s.pts,{color:'#ff7a1f',weight:3,fillOpacity:.04})).on('click',e=>{if(live.tracing)return;L.DomEvent.stop(e);shapeSheet(s)}).addTo(G.shapes)}
function shapeSheet(s){
  let m=0;s.pts.forEach((p,i)=>{if(i)m+=X.dist(s.pts[i-1],p)});if(s.kind==='land')m+=X.dist(s.pts.at(-1),s.pts[0]);
  sheet(esc(s.name),`<p>${s.kind==='land'?`About ${X.acres(s.pts).toFixed(1)} acres, ${X.feetText(m)} around.`:X.feetText(m)+' long.'}</p><div class="row"><button class="btn del" id="sh-del">Delete</button><button class="btn" data-close>Keep</button></div>`);
  $('#sh-del').onclick=async()=>{S.shapes=S.shapes.filter(x=>x!==s);await save('shapes');drawShapes();shut()};
}
/* a land file only adds lines. It never touches pins, sits or land already on the map */
export function landSheet(){
  sheet('Add a land file',`<p>Adds land lines someone made for you. Your pins, log and other lines stay as they are.</p><div class="row"><label class="btn hot" for="ld-in" style="margin:0">Choose the file</label><input id="ld-in" type="file" accept=".json,.geojson,application/json,application/geo+json" hidden></div><label for="ld-txt">Or paste its text here</label><textarea id="ld-txt"></textarea><div class="row"><button class="btn" data-close>Cancel</button><button class="btn" id="ld-ok">Add pasted land</button></div>`);
  $('#ld-in').onchange=async e=>{if(e.target.files[0])addLand(await e.target.files[0].text())};$('#ld-ok').onclick=()=>addLand($('#ld-txt').value);
}
export async function addLand(t){
  let got;try{got=X.cleanLand(JSON.parse(t.trim()))}catch(e){return toast(/^That/.test(e.message)?e.message:'That is not a land file. Choose the .json file you were sent.',6000)}
  const same=(a,b)=>a.pts.length===b.pts.length&&a.pts.every((p,i)=>X.dist(p,b.pts[i])<.5),fresh=got.filter(g=>!S.shapes.some(s=>same(s,g)));
  if(fresh.length){S.shapes=[...S.shapes,...fresh.map(g=>({id:uid(),...g}))];await save('shapes');drawShapes();keepHint()}
  shut();$('nav [data-v=map]').click();map.fitBounds(L.latLngBounds(got.flatMap(g=>g.pts)),{padding:[30,30],maxZoom:17});
  toast(fresh.length?`Added ${fresh.map(g=>g.name).join(' and ')}. Your pins and log are the same.`:'That land is already on your map.',6000);
}
