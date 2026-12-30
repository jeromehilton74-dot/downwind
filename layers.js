/* Which layers show, and the sheet that switches them */
import {$,$$,sheet} from './ui.js';
import {S,put,save} from './store.js';
import {duck} from './spots.js';
import {LY} from './tiles.js';
import {G,flip,map} from './map.js';
import {drawLines} from './survey.js';
import {drawOwners} from './owners.js';

export function drawLayers(){
  const s=S.set;flip(LY.air,s.base==='air');flip(LY.close,s.base==='air');flip(LY.topo,s.base==='topo');if(s.base!=='air')$('#busy').hidden=true;
  flip(LY.contours,s.contours&&s.base==='air');flip(LY.creeks,s.creeks&&s.base==='air');flip(G.lines,s.lines);flip(G.owners,s.owners);flip(G.scent,s.scent);
  document.documentElement.classList.toggle('red',s.red);drawLines();drawOwners();
}
$('#b-layers').onclick=()=>{
  const o=(k,t)=>`<button class="opt ${S.set[k]?'on':''}" data-k="${k}" aria-pressed="${!!S.set[k]}"><span>${t}</span><i></i></button>`;
  sheet('Map layers',`<div class="row" style="margin-top:0"><button class="btn ${S.set.base==='air'?'hot':''}" data-b="air">Aerial photo</button><button class="btn ${S.set.base==='topo'?'hot':''}" data-b="topo">Topo map</button></div>
  ${o('creeks','Creeks and ponds')}${o('contours','Hill contours')}${o('owners','Property lines and owners')}${o('lines','Section lines and numbers')}${o('quarters','Quarter and 40-acre lines')}${o('scent',duck()?'Where ducks come from':'Scent cones')}${o('red','Red light, easy on night eyes')}
  <p class="dim sm"><b>Property lines</b> come from the county tax maps, by way of the state. Zoom in to see them. They need signal, and they won't settle a boundary with a neighbor.</p><p class="dim sm"><b>Section, quarter and 40-acre lines</b> are survey guides, not property lines. They can sit 50 feet or more off the real fence.</p>`);
};
$('#sheet-in').addEventListener('click',async e=>{
  const k=e.target.closest('[data-k]'),b=e.target.closest('[data-b]');
  if(k){S.set[k.dataset.k]=!S.set[k.dataset.k];k.classList.toggle('on');k.setAttribute('aria-pressed',S.set[k.dataset.k])}
  else if(b){S.set.base=b.dataset.b;$$('[data-b]').forEach(q=>q.classList.toggle('hot',q===b))}
  else return;
  drawLayers();save('set');
});
map.on('moveend',()=>{drawLines();drawOwners();S.view=[map.getCenter().lat,map.getCenter().lng,map.getZoom()];put('view',S.view).catch(()=>{})});
