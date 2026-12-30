/* What a tap on the map does, and the Add pin button */
import * as X from './lib.js';
import {$,esc,sheet,toast} from './ui.js';
import {S,live,save} from './store.js';
import {newPin} from './spots.js';
import {map,setAim} from './map.js';
import {inside,secs,snap} from './survey.js';
import {pinSheet} from './pins.js';
import {drawTrace} from './trace.js';

$('#b-add').onclick=()=>{if(!live.aiming){setAim(true);toast('Move the map until the ring is on the spot.');return}const c=map.getCenter();setAim(false);$('#toast').hidden=true;pinSheet(newPin(c))};
$('#b-cancel').onclick=()=>{setAim(false);$('#toast').hidden=true};
let tapT;
map.on('dblclick',()=>clearTimeout(tapT));
map.on('click',e=>{
  clearTimeout(tapT);if(!live.tracing&&!live.aiming){tapT=setTimeout(()=>spotSheet(e),260);return}
  if(live.tracing){live.trace.push(snap(e.latlng));drawTrace();return}
  map.panTo(e.latlng);
});
function spotSheet(e){
  const s=[...secs.values()].find(s=>inside(e.latlng,s.pts)),tw=s&&X.township(s.pl);
  sheet('This spot',`${tw?`<p>Section <b>${esc(s.n)}</b>, Township <b>${tw.t}</b>, Range <b>${tw.r}</b></p><label for="sp-co">County</label><input id="sp-co" type="text" maxlength="30" autocapitalize="words" value="${esc(S.set.county||'')}"><p class="dim sm">With property lines on, zoom in and the owner's name shows on the map. For more, open the county assessor's search, pick <b>S-T-R</b>, and enter those three.</p><div class="row"><a class="btn" id="sp-own" target="_blank" rel="noopener noreferrer">Owner search</a></div>`:'<p class="dim">Zoom in with section lines turned on to get the section, township and range for an owner search.</p>'}
  ${live.here?`<p>${X.feetText(X.dist(live.here,[e.latlng.lat,e.latlng.lng]))} from you</p>`:''}<div class="row"><button class="btn hot" id="sp-pin">Drop a pin here</button></div>`);
  if($('#sp-own')){const co=$('#sp-co'),go=$('#sp-own'),fix=()=>{const c=co.value.trim().replace(/\s+county$/i,'').replace(/[^A-Za-z ]/g,'');if(c)go.href='https://www.actdatascout.com/RealProperty/Oklahoma/'+encodeURIComponent(c);else go.removeAttribute('href');return c};
    fix();co.oninput=fix;co.onchange=()=>{S.set.county=fix();save('set')};go.onclick=()=>{if(!fix())toast('Type your county first.')}}
  $('#sp-pin').onclick=()=>pinSheet(newPin(e.latlng));
}
