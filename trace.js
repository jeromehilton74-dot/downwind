/* Tracing land by tapping its corners, and measuring */
import * as X from './lib.js';
import {$,$$,sheet,shut,toast} from './ui.js';
import {S,live,save,uid} from './store.js';
import {G,map,setAim} from './map.js';
import {drawQuarters} from './survey.js';
import {drawShapes,landSheet} from './land.js';

/* trace and measure */
export function drawTrace(){
  G.trace.clearLayers();if(live.trace.length>2)L.polygon(live.trace,{color:'#ff7a1f',weight:0,fillOpacity:.15,interactive:false}).addTo(G.trace);
  L.polyline(live.trace,{color:'#ff7a1f',weight:3,interactive:false}).addTo(G.trace);live.trace.forEach(p=>L.circleMarker(p,{radius:5,color:'#fff',weight:2,fillColor:'#ff7a1f',fillOpacity:1,interactive:false}).addTo(G.trace));
  let m=0;live.trace.forEach((p,i)=>{if(i)m+=X.dist(live.trace[i-1],p)});
  $('#tr-out').textContent=!live.trace.length?'Tap the map to start':live.trace.length<3?X.feetText(m):`${X.feetText(m)}, ${X.acres(live.trace).toFixed(1)} acres`;
}
const setTrace=v=>{live.tracing=v;live.trace=[];setAim(false);$('#tracebar').hidden=!v;$('#windbar').hidden=v;$('#b-add').hidden=v;$('#b-trace').classList.toggle('on',v);drawTrace();drawQuarters()};
$('#b-trace').onclick=()=>{
  if(live.tracing||S.set.traced)return setTrace(!live.tracing);
  sheet('Draw your land',`<p>This draws your own lines on the map: your property, a fence or a trail. They stay on this phone and show with no signal.</p><p>1. Zoom in and tap each corner, going around.</p><p>2. Tap close to a corner of the thin dashed 40-acre squares and your point jumps onto it.</p><p>3. Tap <b>Save</b>. It works out the acres.</p><div class="row"><button class="btn" id="tr-file">I have a land file</button><button class="btn hot" id="tr-go">Start</button></div>`);
  $('#tr-go').onclick=()=>{S.set.traced=true;save('set');shut();setTrace(true);if(map.getZoom()<15)toast('Zoom in closer to see the 40-acre squares.')};$('#tr-file').onclick=landSheet;
};
$('#tr-undo').onclick=()=>{live.trace.pop();drawTrace()};
$('#tr-stop').onclick=()=>setTrace(false);
$('#tr-save').onclick=()=>{
  if(live.trace.length<2)return toast('Tap at least two points first.');
  const pts=live.trace.slice();
  sheet('Save this',`<label for="s-name">Name</label><input id="s-name" type="text" maxlength="60" placeholder="Our land"><div class="row">${pts.length>2?'<button class="btn hot" data-kind="land">Save as land</button>':''}<button class="btn" data-kind="line">Save as fence or trail</button></div>`);
  $$('[data-kind]').forEach(b=>b.onclick=async()=>{const kind=b.dataset.kind;S.shapes.push({id:uid(),name:$('#s-name').value.trim()||(kind==='land'?'Our land':'Trail'),kind,pts});await save('shapes');setTrace(false);drawShapes();shut()});
};
