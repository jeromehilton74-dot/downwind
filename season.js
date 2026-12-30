/* The Season tab */
import * as X from './lib.js';
import {$,$$,tm,toast} from './ui.js';
import {S,live,save} from './store.js';
import {duck,modeSw} from './spots.js';
import {landSheet} from './land.js';
import {wxPoint} from './weather.js';
import {duckRules} from './duck-rules.js';
import {backup,restore} from './backup.js';
import {VER,checkNow} from './update.js';

export function drawMore(){
  const n=new Date(),ll=wxPoint().map(Number),s=X.sunFor(n,...ll),m=X.moonFor(n,...ll),se=X.seasonState(n),open=se.filter(q=>q.state==='open'),next=se.find(q=>q.state==='next');
  const D=x=>X.fromIso(x).toLocaleDateString([],{month:'short',day:'numeric'});
  const top=duck()?duckRules(ll):`<h1>${open.length?open.map(q=>q.n).join(' and ')+' open':next?`${next.n} opens ${D(next.a)}`:'Deer season is closed'}</h1>
  ${open.some(q=>q.gun)?'<p>A deer gun season is open, so wear hunter orange, bow hunters too.</p>':open.length?'':next?'':'<p class="dim">Check the Wildlife Department for next season\'s dates.</p>'}
  ${se.map(q=>`<div class="sea ${q.state}"><b>${q.n}</b><span>${D(q.a)} to ${D(q.b)}</span><span class="sm" style="grid-column:1/-1">${q.d}${q.state==='open'?`. ${q.left===0?'Last day':q.left+(q.left===1?' day left':' days left')}`:''}</span></div>`).join('')}
  <p class="dim sm">2026-27 dates, checked ${X.SEASONS.checked}. Antlerless limits change by zone. <a href="${X.SEASONS.url}" target="_blank" rel="noopener noreferrer">Wildlife Department deer page</a></p>
  <h2>Today's light</h2><div class="sun"><div><b>${tm(s.first)}</b>Legal light starts</div><div><b>${tm(s.last)}</b>Legal light ends</div><div><b>${tm(s.rise)}</b>Sunrise</div><div><b>${tm(s.set)}</b>Sunset</div><div><b>${tm(m.rise)}</b>Moonrise</div><div><b>${tm(m.set)}</b>Moonset</div></div><p class="dim">${m.name}, ${m.lit}% lit</p>`;
  $('#v-more').innerHTML=`${modeSw()}${top}
  <h2>Your land</h2><p>Have a file with your land lines in it? Add it here. It only adds lines.</p><div class="row"><button class="btn hot" id="ld-open">Add a land file</button></div>
  <h2>Your data</h2><p>Your deer and duck pins, land and log are only on this phone. Nobody else can see them, and nobody can get them back if the phone is lost, so save a copy now and then.</p><div class="row"><button class="btn" id="bk-out">Back up</button><label class="btn" for="bk-in" style="margin:0">Restore a backup</label><input id="bk-in" type="file" accept=".json,application/json" hidden></div>
  <p class="dim sm" id="room"></p>
  <h2>App</h2><p>Version ${VER}. Updates keep your pins, land, log and saved maps.</p><div class="row"><button class="btn" id="ver-go">${live.newer?'Update now':'Check for update'}</button></div>
  <p class="dim sm">Maps: USGS and USDA. Property lines: Oklahoma's OKMaps, from county tax maps. Survey grid: Bureau of Land Management. Forecast: National Weather Service. Asking them for a map or forecast shows them the area you're looking at, never your pins.</p>`;
  $$('[data-kit]').forEach(b=>b.onclick=()=>{const k=b.dataset.kit;S.set.kit={...S.set.kit,[k]:!S.set.kit?.[k]};b.classList.toggle('on',S.set.kit[k]);b.setAttribute('aria-pressed',S.set.kit[k]);save('set')});
  $('#ver-go').onclick=()=>live.newer?live.saving?toast('Still saving a map. Try again when it finishes.'):location.reload():checkNow();$('#ld-open').onclick=landSheet;$('#bk-out').onclick=backup;$('#bk-in').onchange=e=>e.target.files[0]&&restore(e.target.files[0]);
  navigator.storage?.estimate?.().then(q=>{if($('#room'))$('#room').textContent=`Saved maps and data use ${Math.round((q.usage||0)/1e6)} MB on this phone.`}).catch(()=>{});
}
