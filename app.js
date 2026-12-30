/* Starts the app: the tabs, the deer and duck switch, and the first draw */
import {$,$$,sheet,shut} from './ui.js';
import {S,loadSaved,save} from './store.js';
import {duck,modeSw} from './spots.js';
import {map} from './map.js';
import {drawLayers} from './layers.js';
import {drawPins} from './pins.js';
import {drawShapes} from './land.js';
import {loadWx,onForecast} from './weather.js';
import {setWind} from './wind.js';
import {drawDeer} from './deer-sits.js';
import {deerLog} from './deer-log.js';
import {drawDucks} from './duck-sits.js';
import {duckLog} from './duck-log.js';
import {drawMore} from './season.js';
import {startUpdates} from './update.js';
import './taps.js';
import './gps.js';
import './offline.js';

const drawSits=()=>duck()?drawDucks():drawDeer(),drawLog=()=>duck()?duckLog():deerLog();
const views={map:()=>map.invalidateSize(),sits:()=>{drawSits();loadWx()},log:drawLog,more:drawMore};
$$('nav button').forEach(b=>b.onclick=()=>{$$('nav button').forEach(q=>q.classList.toggle('on',q===b));$$('.view').forEach(q=>q.classList.toggle('on',q.id==='v-'+b.dataset.v));views[b.dataset.v]()});
const home=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
await loadSaved();
if(S.view)map.setView([S.view[0],S.view[1]],S.view[2]);
function showMode(){$('#modebar').innerHTML=modeSw();document.documentElement.classList.toggle('ducks',duck())}
document.addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b||b.dataset.mode===S.set.mode)return;S.set.mode=b.dataset.mode;save('set');showMode();shut();drawPins();setWind();loadWx();views[$('nav .on').dataset.v]()});
onForecast(()=>{setWind();if($('#v-sits').classList.contains('on'))drawSits()});
showMode();
drawLayers();
drawPins();
drawShapes();
setWind();
loadWx();
setInterval(()=>{setWind();if($('#v-sits').classList.contains('on'))drawSits()},6e4);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){setWind();loadWx()}});
startUpdates();
if(!home&&/iPhone|iPad/.test(navigator.userAgent))sheet('Put Downwind on your Home Screen',`<p>Do this before you add pins. The Home Screen app keeps its own data, so pins you add here in Safari won't show there.</p><p>1. Tap <b>Share</b> in Safari.</p><p>2. Tap <b>Add to Home Screen</b>, then <b>Add</b>.</p><p>3. Open <b>Downwind</b> from your Home Screen.</p><div class="row"><button class="btn" data-close>Just look around</button></div>`);
