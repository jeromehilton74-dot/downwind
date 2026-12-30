/* Pins on the map and the sheet to edit one */
import * as X from './lib.js';
import * as D from './duck.js';
import {$,$$,esc,sheet,shut} from './ui.js';
import {S,keepHint,live,save} from './store.js';
import {SPOT,T,TD,duck,ic,isD,pname,typ} from './spots.js';
import {G} from './map.js';
import {snap} from './survey.js';
import {drawTrace} from './trace.js';
import {loadWx} from './weather.js';
import {drawScent} from './wind.js';
import {logSheet} from './deer-log.js';
import {duckSheet} from './duck-log.js';

/* pins */
export function drawPins(){
  G.pins.clearLayers();
  for(const p of S.pins){if(p.type!=='other'&&isD(p)!==duck())continue;const t=typ(p);
    L.marker([p.lat,p.lng],{icon:L.divIcon({className:'',iconSize:[34,34],iconAnchor:[17,40],html:`<div class="pin" style="--c:${t[1]}">${ic(t)}</div><div class="pinlab">${esc(pname(p))}</div>`}),alt:pname(p)}).on('click',e=>{if(live.tracing){live.trace.push(snap(e.latlng));drawTrace()}else pinSheet(p)}).addTo(G.pins)}
  drawScent();
}
export function pinSheet(p){
  const fresh=!S.pins.includes(p),dk=isD(p),way=dk?'face':'deer',d={...p,deer:[...(p.deer||[])],...(dk?{face:[...(p.face||[])]}:{})};
  const fd=dk?S.pins.filter(q=>!isD(q)&&q.type==='feeder').map(q=>X.dist([q.lat,q.lng],[p.lat,p.lng])).sort((a,b)=>a-b)[0]:undefined; // meters to the nearest feeder, for duck spots only
  const near=live.here&&!fresh?`<p class="dim">${X.feetText(X.dist(live.here,[p.lat,p.lng]))} from you</p>`:'';
  const draw=()=>{
    sheet(fresh?'New pin':esc(pname(p)),`${near}${fd<1610?`<div class="tip" style="background:var(--bg)"><b class="mid">Your feeder is ${X.feetText(fd)} away.</b><br>Ducks can't be hunted over bait, and a spot still counts as baited for 10 days after the last grain is gone. How far is far enough isn't a set number, so ask a game warden about this one.</div>`:''}<div class="types">${Object.entries(dk?TD:T).map(([k,t])=>`<button data-t="${k}" class="${d.type===k?'on':''}" style="--c:${t[1]}">${ic(t)}${t[0]}</button>`).join('')}</div>
    <label for="p-name">Name</label><input id="p-name" type="text" maxlength="60" placeholder="${dk?'North pond':'River stand'}" value="${esc(d.name)}">
    ${SPOT(d)?`<label>${dk?'Which way is your water or decoys?':'Where do the deer come from?'}</label><div class="rose">${X.DIRS.map(x=>`<button data-d="${x}" class="${d[way].includes(x)?'on':''}" aria-pressed="${d[way].includes(x)}">${x}</button>`).join('')}</div><p class="dim sm" id="p-winds"></p>`:''}
    <label for="p-notes">Notes</label><textarea id="p-notes" maxlength="2000">${esc(d.notes)}</textarea>
    <div class="row">${fresh?'<button class="btn" data-close>Cancel</button>':'<button class="btn del" id="p-del">Delete</button>'}${!fresh&&SPOT(p)?`<button class="btn" id="p-log">${dk?'Log a hunt':'Log a sit'}</button>`:''}<button class="btn hot" id="p-ok">Save</button></div>`);
    winds();
    $('#p-name').oninput=e=>d.name=e.target.value;$('#p-notes').oninput=e=>d.notes=e.target.value;
    $$('.types button').forEach(b=>b.onclick=()=>{d.type=b.dataset.t;draw()});
    $$('.rose button').forEach(b=>b.onclick=()=>{const x=b.dataset.d;d[way]=d[way].includes(x)?d[way].filter(q=>q!==x):[...d[way],x];b.classList.toggle('on');b.setAttribute('aria-pressed',d[way].includes(x));winds()});
    $('#p-ok').onclick=async()=>{d.name=d.name.trim();if(!SPOT(d))d[way]=[];Object.assign(p,d);if(fresh)S.pins.push(p);await save('pins');drawPins();shut();keepHint();loadWx()};
    if($('#p-del'))$('#p-del').onclick=e=>{if(e.target.dataset.sure){S.pins=S.pins.filter(q=>q!==p);save('pins').then(()=>{drawPins();shut()})}else{e.target.dataset.sure=1;e.target.textContent='Tap again to delete'}};
    if($('#p-log'))$('#p-log').onclick=()=>(dk?duckSheet:logSheet)({pin:p.id});
  };
  const winds=()=>{const w=$('#p-winds');if(!w)return;if(dk){const g=D.faceWinds(d.face);w.textContent=d.face.length?`Best winds here: ${g.join(', ')}. The wind is at your back and ducks land toward you.`:'Tap the way you look from where you sit. Ducks land into the wind, so the app can say which winds bring them in front of you.';return}const g=X.goodWinds(d.deer);w.textContent=!d.deer.length?'Tap each direction, looking out from this spot. The app then knows which winds work here.':g.length?`Good winds here: ${g.join(', ')}`:'No wind is clean with deer on that many sides.'};
  draw();
}
