import * as X from './lib.js';
import {hear} from './hear.js';
import * as D from './duck.js';
const VER=7; // same number as V in sw.js
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const tm=d=>d?d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'none';
const wd=d=>d.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'});

/* ---------- storage: everything stays on this phone ---------- */
const DB=new Promise((ok,no)=>{const r=indexedDB.open('downwind',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('tiles')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const db=async(store,mode,f)=>{const d=await DB;return new Promise((ok,no)=>{const t=d.transaction(store,mode),q=f(t.objectStore(store));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})};
const get=(k,s='kv')=>db(s,'readonly',o=>o.get(k)),put=(k,v,s='kv')=>db(s,'readwrite',o=>o.put(v,k));
const S={pins:[],shapes:[],log:[],set:{base:'air',contours:false,creeks:true,lines:true,owners:true,quarters:false,scent:true,red:false,mode:'deer',kit:{}},wx:null,view:null};
async function save(k){try{await put(k,S[k])}catch(e){toast('Your phone would not save that. Check free storage, then try again.');throw e}}

/* ---------- small ui ---------- */
let toastT;function toast(t,ms=3500){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);if(ms)toastT=setTimeout(()=>e.hidden=true,ms)}
const XB='<button class="x" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
function sheet(title,html){$('#sheet-in').innerHTML=`<div class="top"><h2>${title}</h2>${XB}</div>${html}`;$('#sheet').hidden=false;$('#sheet-in').scrollTop=0}
const shut=()=>{$('#sheet').hidden=true};
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet'||e.target.closest('[data-close]'))shut()});

const T={
 stand:['Tree stand','#ff9b52','<path d="M8 21V3M14 21V3M8 8h6M8 13h6M8 18h6M14 6h6"/>'],
 blind:['Blind','#ffb36b','<path d="M3 20 12 5l9 15zM10 20v-5h4v5"/>'],
 chair:['Chair spot','#ffc98f','<path d="M7 4v9h10M7 20v-7M17 20v-7M7 9h8"/>'],
 feeder:['Feeder','#f0d25a','<path d="M7 4h10v7l-3 3h-4l-3-3zM9 14l-3 7M15 14l3 7"/>'],
 scrape:['Scrape','#d99a6c','<path d="M4 17c5 4 11 4 16 0M8 5v7M12 4v8M16 5v7"/>'],
 rub:['Rub','#d8b98a','<path d="M9 3v18M15 3v18M9 9l6 2M9 13l6 2"/>'],
 bed:['Bedding','#a9cf86','<path d="M12 3 6 11h3l-4 6h14l-4-6h3zM12 17v4"/>'],
 cross:['Crossing','#e8e2cf','<path d="M3 8h18M3 14h18M6 5v14M18 5v14M12 21V11M9 14l3-3 3 3"/>'],
 food:['Food or field','#c6dc72','<path d="M12 21V8M12 12c-4 0-6-2-6-6 4 0 6 2 6 6zM12 16c4 0 6-2 6-6-4 0-6 2-6 6z"/>'],
 cam:['Trail cam','#8ecbe6','<path d="M4 7h4l2-2h4l2 2h4v12H4z"/><circle cx="12" cy="13" r="3.4"/>'],
 water:['Water','#7fbfe8','<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>'],
 other:['Gate, truck, other','#ffffff','<path d="M6 21V4h12l-3 4 3 4H6"/>']};
const TD={
 blind:['Duck blind','#ffb36b','<path d="M3 19h18M5 19v-7h14v7M5 12l2-5M10 12V6M14 12l1-6M19 12l-2-4"/>'],
 pond:['Pond','#7fbfe8','<ellipse cx="12" cy="13" rx="9" ry="5.5"/><path d="M8 13c1-1 2-1 3 0s2 1 3 0"/>'],
 slough:['Slough or marsh','#9fd0b8','<path d="M3 18h18M6 18c0-5-1-8-2-10M9 18V6M9 6v4M14 18c0-5 1-8 2-10M18 18v-6"/>'],
 river:['River or creek','#6fb4dc','<path d="M8 3c5 4-5 6 0 10s-3 5 0 8M15 3c5 4-5 6 0 10s-3 5 0 8"/>'],
 field:['Field','#c6dc72','<path d="M12 21V8M12 12c-4 0-6-2-6-6 4 0 6 2 6 6zM12 16c4 0 6-2 6-6-4 0-6 2-6 6z"/>'],
 roost:['Roost','#c9b6ea','<path d="M19 14A8 8 0 1 1 10 5a6.5 6.5 0 0 0 9 9z"/>'],
 cam:['Trail cam','#8ecbe6','<path d="M4 7h4l2-2h4l2 2h4v12H4z"/><circle cx="12" cy="13" r="3.4"/>'],
 other:['Gate, truck, other','#ffffff','<path d="M6 21V4h12l-3 4 3 4H6"/>']};
const duck=()=>S.set.mode==='duck',isD=p=>p.g==='duck',typ=p=>(isD(p)?TD:T)[p.type]||T.other;
const ic=t=>`<svg viewBox="0 0 24 24">${t[2]}</svg>`;
const modeSw=()=>`<div class="mode" role="group" aria-label="What you're hunting"><button data-mode="deer" aria-pressed="${!duck()}">Deer</button><button data-mode="duck" aria-pressed="${duck()}">Ducks</button></div>`;
const SPOT=p=>(isD(p)?['blind','pond','slough','river','field']:['stand','blind','chair']).includes(p.type);
const spots=()=>S.pins.filter(p=>isD(p)===duck()&&SPOT(p));
const pname=p=>p.name||typ(p)[0];
const newPin=ll=>({id:uid(),type:duck()?'blind':'stand',name:'',notes:'',lat:ll.lat,lng:ll.lng,deer:[],...(duck()?{g:'duck',face:[]}:{})});

/* ---------- map ---------- */
let saving=false;
const HOME=[35.5,-97.5]; // middle of Oklahoma until they find themselves
const map=L.map('map',{zoomControl:false,maxZoom:20,minZoom:5,tap:false}).setView(HOME,7);
map.attributionControl.setPrefix('');
const N='https://basemap.nationalmap.gov/arcgis/rest/services/';
const SRC={
 air:(z,x,y)=>`${N}USGSImageryOnly/MapServer/tile/${z}/${y}/${x}`,
 topo:(z,x,y)=>`${N}USGSTopo/MapServer/tile/${z}/${y}/${x}`,
 creeks:(z,x,y)=>`${N}USGSHydroCached/MapServer/tile/${z}/${y}/${x}`,
 close:(z,x,y)=>`https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?bbox=${X.tileBox(z,x,y)}&bboxSR=3857&imageSR=3857&size=1024,1024&format=jpg&f=image`,
 contours:(z,x,y)=>`https://carto.nationalmap.gov/arcgis/rest/services/contours/MapServer/export?bbox=${X.tileBox(z,x,y)}&bboxSR=3857&imageSR=3857&size=512,512&dpi=192&format=png32&transparent=true&f=image`};
async function getTile(k,z,x,y,sig){
  const r=await fetch(SRC[k](z,x,y),{signal:sig,credentials:'omit'});
  if(!r.ok)throw Error(r.status);const b=await r.blob();
  if(!/^image\//.test(b.type))throw Error('not a picture');return b;
}
const Kept=L.GridLayer.extend({
  createTile(c,done){
    const i=document.createElement('img'),k=this.options.k,key=`${k}/${c.z}/${c.x}/${c.y}`,stop=new AbortController();
    i.alt='';i.stop=stop;
    const show=b=>{const u=URL.createObjectURL(b);i.onload=()=>{URL.revokeObjectURL(u);done(null,i)};i.onerror=()=>{URL.revokeObjectURL(u);done(Error('bad tile'),i)};i.src=u};
    const pull=()=>getTile(k,c.z,c.x,c.y,stop.signal);
    get(key,'tiles').catch(()=>null).then(b=>b||pull().catch(e=>{if(stop.signal.aborted)throw e;return new Promise(r=>setTimeout(r,2500)).then(()=>{if(stop.signal.aborted)throw e;return pull()})})).then(show).catch(e=>done(e,i));
    return i;
  }});
const lay=(k,o)=>{const l=new Kept({k,maxZoom:20,maxNativeZoom:16,attribution:'USGS, USDA',...o});l.on('tileunload',e=>e.tile.stop?.abort());return l};
const LY={air:lay('air',{zIndex:1}),topo:lay('topo',{zIndex:1}),close:lay('close',{zIndex:2,minZoom:17,minNativeZoom:16}),contours:lay('contours',{zIndex:3,minZoom:14}),creeks:lay('creeks',{zIndex:4,minZoom:12})};
LY.close.on('loading',()=>{$('#busy').hidden=saving}).on('load',()=>{$('#busy').hidden=true});
const G={lines:L.layerGroup(),quarters:L.layerGroup().addTo(map),owners:L.layerGroup(),shapes:L.layerGroup().addTo(map),scent:L.layerGroup().addTo(map),pins:L.layerGroup().addTo(map),me:L.layerGroup().addTo(map),trace:L.layerGroup().addTo(map)};
map.on('zoomend',()=>{if(map.getZoom()<17)$('#busy').hidden=true});
const flip=(l,on)=>{if(on&&!map.hasLayer(l))map.addLayer(l);if(!on&&map.hasLayer(l))map.removeLayer(l)};
function drawLayers(){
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

/* section lines */
const secs=new Map();let lineT;
async function sections(x,y,z=13){
  const key=`sec/${x}/${y}`;let g=await get(key,'tiles').catch(()=>null);
  if(!g){
    const [n,w]=X.tileLL(z,x,y),[s,e]=X.tileLL(z,x+1,y+1);
    const u=`https://gis.blm.gov/arcgis/rest/services/Cadastral/BLM_Natl_PLSS_CadNSDI/MapServer/2/query?geometry=${[w,s,e,n]}&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=PLSSID,FRSTDIVID,FRSTDIVLAB&returnGeometry=true&outSR=4326&f=geojson`;
    const r=await fetch(u,{credentials:'omit'});if(!r.ok)throw Error(r.status);const j=await r.json();
    if(!Array.isArray(j.features))throw Error('no sections');
    g=j.features.filter(f=>f.geometry?.type==='Polygon').map(f=>({id:f.properties.FRSTDIVID,pl:f.properties.PLSSID,n:f.properties.FRSTDIVLAB,pts:f.geometry.coordinates[0].map(c=>[c[1],c[0]])}));
    if(g.length)put(key,g,'tiles').catch(()=>{});
  }
  g.forEach(s=>secs.set(s.id,s));
}
/* quarter-quarters: 40-acre survey squares, also the corners that tracing snaps to */
const qqs=new Map(),qqAt=8e3;
async function quarters(x,y,z=13){
  const key=`qq/${x}/${y}`;let g=await get(key,'tiles').catch(()=>null);
  if(!g){
    const [n,w]=X.tileLL(z,x,y),[s,e]=X.tileLL(z,x+1,y+1);
    const u=`https://gis.blm.gov/arcgis/rest/services/Cadastral/BLM_Natl_PLSS_CadNSDI/MapServer/3/query?geometry=${[w,s,e,n]}&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=OBJECTID,SECDIVLAB&returnGeometry=true&geometryPrecision=7&outSR=4326&f=geojson`;
    const r=await fetch(u,{credentials:'omit',signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error(r.status);const j=await r.json();
    if(!Array.isArray(j.features))throw Error('no quarters');
    g=j.features.filter(f=>f.geometry?.type==='Polygon').map(f=>({id:f.id??f.properties.OBJECTID,n:f.properties.SECDIVLAB,pts:f.geometry.coordinates[0].map(c=>[c[1],c[0]])}));
    if(g.length)put(key,g,'tiles').catch(()=>{});
  }
  if(qqs.size>qqAt)qqs.clear();g.forEach(q=>qqs.set(q.id,q));
}
const near13=b=>{const q=[];for(let x=X.z2x(b.getWest(),13);x<=X.z2x(b.getEast(),13);x++)for(let y=X.z2y(b.getNorth(),13);y<=X.z2y(b.getSouth(),13);y++)q.push([x,y]);return q};
let quarT;const quarOn=()=>(S.set.quarters||tracing)&&map.getZoom()>=15;
function drawQuarters(){clearTimeout(quarT);quarT=setTimeout(async()=>{
  if(!quarOn()){G.quarters.clearLayers();return}
  await Promise.allSettled(near13(map.getBounds()).map(c=>quarters(...c)));
  if(!quarOn())return;G.quarters.clearLayers();const b=map.getBounds();
  for(const q of qqs.values()){const p=L.polygon(q.pts,{color:'#ffe27a',weight:1,opacity:.7,dashArray:'3 5',fill:false,interactive:false});if(p.getBounds().intersects(b))G.quarters.addLayer(p)}
},250)}
/* a tap close to a survey corner, or a corner of land already drawn, lands on it */
function snap(ll){
  if(map.getZoom()<15)return [ll.lat,ll.lng];
  const at=map.latLngToContainerPoint(ll);let best=20,hit=null;
  const lists=[...S.shapes.map(s=>s.pts),...[...qqs.values()].map(q=>q.pts),...[...secs.values()].map(q=>q.pts)],b=map.getBounds().pad(.1);
  for(const l of lists)for(const p of l){if(!b.contains(p))continue;const d=at.distanceTo(map.latLngToContainerPoint(p));if(d<best){best=d;hit=p}}
  return hit?[hit[0],hit[1]]:[ll.lat,ll.lng];
}

/* property lines and owner names: a picture from the state's public map service, viewed live and never saved */
let ownT,ownPic=null,ownN=0;
function drawOwners(){clearTimeout(ownT);ownT=setTimeout(()=>{
  const z=map.getZoom(),me=++ownN,clear=()=>{G.owners.clearLayers();ownPic=null};
  if(!S.set.owners||z<14||!navigator.onLine)return clear();
  const m=map.getSize(),k=Math.min(2,devicePixelRatio||1),b=map.getBounds(),c=map.options.crs,sw=c.project(b.getSouthWest()),ne=c.project(b.getNorthEast());
  const u='https://okmaps.org/geoserver/wms?'+new URLSearchParams({SERVICE:'WMS',VERSION:'1.1.1',REQUEST:'GetMap',LAYERS:'ogi_wms:Statewide_Parcels',STYLES:'',SRS:'EPSG:900913',BBOX:[sw.x,sw.y,ne.x,ne.y].map(v=>v.toFixed(2)).join(),WIDTH:Math.round(m.x*k),HEIGHT:Math.round(m.y*k),FORMAT:'image/png',TRANSPARENT:'TRUE',FORMAT_OPTIONS:`dpi:${Math.round(90*k)}`});
  const pic=L.imageOverlay(u,b,{zIndex:5,opacity:0,interactive:false,attribution:'OKMaps'});
  pic.on('load',()=>{if(me!==ownN){G.owners.removeLayer(pic);return}if(ownPic)G.owners.removeLayer(ownPic);ownPic=pic;pic.setOpacity(1)}).on('error',()=>G.owners.removeLayer(pic));
  G.owners.addLayer(pic);
},500)}
addEventListener('online',()=>drawOwners());

function drawLines(){drawQuarters();clearTimeout(lineT);lineT=setTimeout(async()=>{
  if(!S.set.lines||map.getZoom()<13){G.lines.clearLayers();return}
  const b=map.getBounds(),x0=X.z2x(b.getWest(),13),x1=X.z2x(b.getEast(),13),y0=X.z2y(b.getNorth(),13),y1=X.z2y(b.getSouth(),13),q=[];
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)q.push(sections(x,y));
  await Promise.allSettled(q);
  if(!S.set.lines||map.getZoom()<13)return;
  G.lines.clearLayers();
  for(const s of secs.values()){const p=L.polygon(s.pts,{color:'#ffe27a',weight:1.6,opacity:.85,fill:false,interactive:false});if(!p.getBounds().intersects(map.getBounds()))continue;G.lines.addLayer(p);
    G.lines.addLayer(L.marker(p.getBounds().getCenter(),{interactive:false,keyboard:false,icon:L.divIcon({className:'seclab',html:esc(s.n)})}))}
},250)}
const inside=(ll,p)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((a>ll.lat)!==(c>ll.lat)&&ll.lng<(d-b)*(ll.lat-a)/(c-a)+b)r=!r}return r};
map.on('moveend',()=>{drawLines();drawOwners();S.view=[map.getCenter().lat,map.getCenter().lng,map.getZoom()];put('view',S.view).catch(()=>{})});

/* pins */
function drawPins(){
  G.pins.clearLayers();
  for(const p of S.pins){if(p.type!=='other'&&isD(p)!==duck())continue;const t=typ(p);
    L.marker([p.lat,p.lng],{icon:L.divIcon({className:'',iconSize:[34,34],iconAnchor:[17,40],html:`<div class="pin" style="--c:${t[1]}">${ic(t)}</div><div class="pinlab">${esc(pname(p))}</div>`}),alt:pname(p)}).on('click',e=>{if(tracing){trace.push(snap(e.latlng));drawTrace()}else pinSheet(p)}).addTo(G.pins)}
  drawScent();
}
function drawShapes(){G.shapes.clearLayers();for(const s of S.shapes)(s.kind==='line'?L.polyline(s.pts,{color:'#fff',weight:3,dashArray:'6 6'}):L.polygon(s.pts,{color:'#ff7a1f',weight:3,fillOpacity:.04})).on('click',e=>{if(tracing)return;L.DomEvent.stop(e);shapeSheet(s)}).addTo(G.shapes)}
function shapeSheet(s){
  let m=0;s.pts.forEach((p,i)=>{if(i)m+=X.dist(s.pts[i-1],p)});if(s.kind==='land')m+=X.dist(s.pts.at(-1),s.pts[0]);
  sheet(esc(s.name),`<p>${s.kind==='land'?`About ${X.acres(s.pts).toFixed(1)} acres, ${X.feetText(m)} around.`:X.feetText(m)+' long.'}</p><div class="row"><button class="btn del" id="sh-del">Delete</button><button class="btn" data-close>Keep</button></div>`);
  $('#sh-del').onclick=async()=>{S.shapes=S.shapes.filter(x=>x!==s);await save('shapes');drawShapes();shut()};
}
function pinSheet(p){
  const fresh=!S.pins.includes(p),dk=isD(p),way=dk?'face':'deer',d={...p,deer:[...(p.deer||[])],...(dk?{face:[...(p.face||[])]}:{})};
  const fd=dk&&S.pins.filter(q=>!isD(q)&&q.type==='feeder').map(q=>X.dist([q.lat,q.lng],[p.lat,p.lng])).sort((a,b)=>a-b)[0];
  const near=here&&!fresh?`<p class="dim">${X.feetText(X.dist(here,[p.lat,p.lng]))} from you</p>`:'';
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
let aiming=false;
const setAim=v=>{aiming=v;$('#aim').hidden=!v;$('#b-add').lastChild.textContent=v?'Drop it here':'Add pin'};
$('#b-add').onclick=()=>{if(!aiming){setAim(true);toast('Move the map until the ring is on the spot.');return}const c=map.getCenter();setAim(false);$('#toast').hidden=true;pinSheet(newPin(c))};
let tapT;map.on('dblclick',()=>clearTimeout(tapT));
map.on('click',e=>{
  clearTimeout(tapT);if(!tracing&&!aiming){tapT=setTimeout(()=>spotSheet(e),260);return}
  if(tracing){trace.push(snap(e.latlng));drawTrace();return}
  map.panTo(e.latlng);
});
function spotSheet(e){
  const s=[...secs.values()].find(s=>inside(e.latlng,s.pts)),tw=s&&X.township(s.pl);
  sheet('This spot',`${tw?`<p>Section <b>${esc(s.n)}</b>, Township <b>${tw.t}</b>, Range <b>${tw.r}</b></p><label for="sp-co">County</label><input id="sp-co" type="text" maxlength="30" autocapitalize="words" value="${esc(S.set.county||'')}"><p class="dim sm">With property lines on, zoom in and the owner's name shows on the map. For more, open the county assessor's search, pick <b>S-T-R</b>, and enter those three.</p><div class="row"><a class="btn" id="sp-own" target="_blank" rel="noopener noreferrer">Owner search</a></div>`:'<p class="dim">Zoom in with section lines turned on to get the section, township and range for an owner search.</p>'}
  ${here?`<p>${X.feetText(X.dist(here,[e.latlng.lat,e.latlng.lng]))} from you</p>`:''}<div class="row"><button class="btn hot" id="sp-pin">Drop a pin here</button></div>`);
  if($('#sp-own')){const co=$('#sp-co'),go=$('#sp-own'),fix=()=>{const c=co.value.trim().replace(/\s+county$/i,'').replace(/[^A-Za-z ]/g,'');if(c)go.href='https://www.actdatascout.com/RealProperty/Oklahoma/'+encodeURIComponent(c);else go.removeAttribute('href');return c};
    fix();co.oninput=fix;co.onchange=()=>{S.set.county=fix();save('set')};go.onclick=()=>{if(!fix())toast('Type your county first.')}}
  $('#sp-pin').onclick=()=>pinSheet(newPin(e.latlng));
}

/* gps */
let here=null,watch=null;
$('#b-gps').onclick=()=>{
  if(!navigator.geolocation)return toast('This browser has no location.');
  if(watch!=null){if(here)map.setView(here,Math.max(map.getZoom(),16));return}
  toast('Finding you');let first=true;$('#b-gps').classList.add('on');
  watch=navigator.geolocation.watchPosition(p=>{here=[p.coords.latitude,p.coords.longitude];G.me.clearLayers();
    L.circle(here,{radius:p.coords.accuracy,color:'#2f8fff',weight:1,fillOpacity:.08,interactive:false}).addTo(G.me);L.marker(here,{interactive:false,keyboard:false,icon:L.divIcon({className:'me',iconSize:[18,18]})}).addTo(G.me);
    if(first){first=false;$('#toast').hidden=true;map.setView(here,Math.max(map.getZoom(),16));loadWx()}},
  e=>{navigator.geolocation.clearWatch(watch);watch=null;$('#b-gps').classList.remove('on');toast(e.code===1?'Location is off for this app. Turn it on in iPhone Settings, Privacy, Location Services, Safari Websites.':'No GPS fix yet. Try again in the open.',6000)},{enableHighAccuracy:true,maximumAge:5000,timeout:30000});
};

/* trace and measure */
let tracing=false,trace=[];
function drawTrace(){
  G.trace.clearLayers();if(trace.length>2)L.polygon(trace,{color:'#ff7a1f',weight:0,fillOpacity:.15,interactive:false}).addTo(G.trace);
  L.polyline(trace,{color:'#ff7a1f',weight:3,interactive:false}).addTo(G.trace);trace.forEach(p=>L.circleMarker(p,{radius:5,color:'#fff',weight:2,fillColor:'#ff7a1f',fillOpacity:1,interactive:false}).addTo(G.trace));
  let m=0;trace.forEach((p,i)=>{if(i)m+=X.dist(trace[i-1],p)});
  $('#tr-out').textContent=!trace.length?'Tap the map to start':trace.length<3?X.feetText(m):`${X.feetText(m)}, ${X.acres(trace).toFixed(1)} acres`;
}
const setTrace=v=>{tracing=v;trace=[];setAim(false);$('#tracebar').hidden=!v;$('#windbar').hidden=v;$('#b-add').hidden=v;$('#b-trace').classList.toggle('on',v);drawTrace();drawQuarters()};
$('#b-trace').onclick=()=>{
  if(tracing||S.set.traced)return setTrace(!tracing);
  sheet('Draw your land',`<p>This draws your own lines on the map: your property, a fence or a trail. They stay on this phone and show with no signal.</p><p>1. Zoom in and tap each corner, going around.</p><p>2. Tap close to a corner of the thin dashed 40-acre squares and your point jumps onto it.</p><p>3. Tap <b>Save</b>. It works out the acres.</p><div class="row"><button class="btn" id="tr-file">I have a land file</button><button class="btn hot" id="tr-go">Start</button></div>`);
  $('#tr-go').onclick=()=>{S.set.traced=true;save('set');shut();setTrace(true);if(map.getZoom()<15)toast('Zoom in closer to see the 40-acre squares.')};$('#tr-file').onclick=landSheet;
};$('#tr-undo').onclick=()=>{trace.pop();drawTrace()};$('#tr-stop').onclick=()=>setTrace(false);
$('#tr-save').onclick=()=>{
  if(trace.length<2)return toast('Tap at least two points first.');
  const pts=trace.slice();
  sheet('Save this',`<label for="s-name">Name</label><input id="s-name" type="text" maxlength="60" placeholder="Our land"><div class="row">${pts.length>2?'<button class="btn hot" data-kind="land">Save as land</button>':''}<button class="btn" data-kind="line">Save as fence or trail</button></div>`);
  $$('[data-kind]').forEach(b=>b.onclick=async()=>{const kind=b.dataset.kind;S.shapes.push({id:uid(),name:$('#s-name').value.trim()||(kind==='land'?'Our land':'Trail'),kind,pts});await save('shapes');setTrace(false);drawShapes();shut()});
};

/* save an area for no signal */
function wanted(b){
  const out=[],add=(k,z0,z1)=>{for(let z=z0;z<=z1;z++)for(let x=X.z2x(b.getWest(),z);x<=X.z2x(b.getEast(),z);x++)for(let y=X.z2y(b.getNorth(),z);y<=X.z2y(b.getSouth(),z);y++)out.push([k,z,x,y])};
  add('air',12,16);add('topo',13,16);add('creeks',14,16);add('contours',15,16);add('close',16,16);
  for(const [x,y] of near13(b))out.push(['sec',13,x,y],['qq',13,x,y]);return out;
}
const WAITS=[0,2000,5000,10000];
$('#b-save').onclick=()=>{
  if(saving)return toast('Still saving the last area.');
  const b=map.getBounds(),w=wanted(b),mi=(map.distance(b.getSouthWest(),b.getSouthEast())/1609.344).toFixed(1);
  if(w.length>700)return sheet('Zoom in a little',`<p>This view is ${mi} miles wide. Zoom in until just your hunting ground shows, then tap save again.</p><div class="row"><button class="btn hot" data-close>OK</button></div>`);
  sheet('Save for no signal',`<p>Keeps the aerial photo, topo, creeks, contours and survey lines for what's on screen, about ${mi} miles wide.</p><p class="dim sm">The state's property lines need signal. Your own land lines don't.</p><p class="dim sm" id="sv-out" role="status">${w.length} map pieces. Keep the app open until it finishes.</p><div class="bar"><b id="sv-bar" style="width:0;background:var(--hot)"></b></div><div class="row" id="sv-row"><button class="btn hot" id="sv-go">Save this area</button></div>`);
  let left=w;
  const run=async()=>{
    saving=true;$('#busy').hidden=true;$('#sv-row').innerHTML='<button class="btn hot" disabled>Saving</button>';let full=false;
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
    saving=false;Object.values(LY).forEach(l=>map.hasLayer(l)&&l.redraw());drawLines();
    const n=left.length,pcs=n===1?'1 piece':`${n} pieces`,msg=full?'Your phone ran out of room for maps.':!n?'Saved. This area works with no signal.':n<=w.length*.1?`This area works with no signal. ${pcs} of ${w.length} would not load, so you may see a blank or blurry square.`:`Saved ${w.length-n} of ${w.length}. The map service is slow right now, so try again in a few minutes.`;
    if(!$('#sv-out'))return toast(msg,6000);
    say(msg);$('#sv-row').innerHTML=(n?'<button class="btn" id="sv-again">Try again</button>':'')+'<button class="btn hot" data-close>Done</button>';if(n)$('#sv-again').onclick=run;
  };
  $('#sv-go').onclick=run;
};

/* ---------- weather: National Weather Service ---------- */
const wxPoint=()=>{const m=spots(),s=m.length?m:S.pins.filter(SPOT),c=s.length?[s.reduce((a,p)=>a+p.lat,0)/s.length,s.reduce((a,p)=>a+p.lng,0)/s.length]:S.view||HOME,had=S.wx?.k?.split(',');
  if(s.length&&had?.length===2&&X.dist(c,had.map(Number))<8000)return had; // deer and duck spots on the same land share one forecast
  return c.slice(0,2).map(v=>String(+v.toFixed(2)))};
let wxBusy=null;
function loadWx(force){return wxBusy??=(async()=>{
  const at=wxPoint(),k=at.join();
  if(!force&&S.wx?.k===k&&Date.now()-S.wx.got<HOUR45)return;
  try{
    const J=async u=>{const r=await fetch(u,{headers:{Accept:'application/geo+json'},credentials:'omit'});if(!r.ok)throw Error(r.status);return r.json()};
    let grid=S.wx?.k===k?S.wx.grid:null;
    if(!grid){grid=(await J(`https://api.weather.gov/points/${k}`)).properties.forecastGridData;if(!grid.startsWith('https://api.weather.gov/'))throw Error('odd address')}
    const p=(await J(grid)).properties,h=X.parseGrid(p);
    if(!Object.values(h).some(q=>q.dir!=null))throw Error('no wind');
    S.wx={k,grid,h,got:Date.now(),made:p.updateTime};put('wx',S.wx).catch(()=>{});
  }catch(e){console.warn('weather',e.message);S.wxErr=true;return}
  S.wxErr=false;
})().finally(()=>{wxBusy=null;setWind();if($('#v-sits').classList.contains('on'))drawSits()})}
const HOUR45=45*6e4;
const wxAt=t=>S.wx?.h?.[Math.floor(t/X.HOUR)];
const pickT=()=>Math.floor(Date.now()/X.HOUR)*X.HOUR+(+$('#wb-hour').value)*X.HOUR;
function setWind(){
  const n=+$('#wb-hour').value,t=pickT(),h=wxAt(t),d=new Date(t);
  $('#wb-time').textContent=(n?d.toLocaleDateString([],{weekday:'short'})+' '+d.toLocaleTimeString([],{hour:'numeric'}):'Now')+(h?`, ${Math.round(h.f)}°`:'');
  $('#wb-wind').textContent=h?`${X.dirName(h.dir)} ${Math.round(h.mph)}${h.gust>h.mph+3?` gust ${Math.round(h.gust)}`:' mph'}`:S.wxErr?'No forecast':'Loading wind';
  $('#wb-arrow').style.transform=`rotate(${h?h.dir:0}deg)`;$('#wb-arrow').style.opacity=h?1:.25;drawScent();
}
$('#wb-hour').oninput=setWind;
const VC={good:'#9fd06a',mid:'#f0c14b',bad:'#ff7b63',na:'#8ecbe6'};
function drawScent(){
  G.scent.clearLayers();const h=wxAt(pickT());if(!h||map.getZoom()<14)return;
  if(duck()){                                    // ducks land into the wind: the wedge is the side they come from, the arrow is the way they fly
    const from=D.fromSide(h.dir),calm=h.mph<4,w=calm?60:26,far=330;
    for(const p of spots()){const c=[p.lat,p.lng],v=D.duckVerdict(h,p.face),pts=[c];for(let a=-w;a<=w;a+=4)pts.push(X.move(c,from+a,far));
      L.polygon(pts,{color:VC[v],weight:1.5,fillOpacity:.26,interactive:false}).addTo(G.scent);
      if(!calm){const tip=X.move(c,from,110);L.polyline([X.move(c,from,far*.88),tip],{color:'#fff',weight:3,interactive:false}).addTo(G.scent);L.polyline([X.move(tip,from-32,48),tip,X.move(tip,from+32,48)],{color:'#fff',weight:3,interactive:false}).addTo(G.scent)}}
    return}
  const to=h.dir+180,w=h.mph<4?48:h.mph<8?30:22,far=h.mph<4?160:300;
  for(const p of spots()){const v=X.hourVerdict(h,p.deer),c=[p.lat,p.lng],pts=[c];for(let a=-w;a<=w;a+=4)pts.push(X.move(c,to+a,far));
    L.polygon(pts,{color:VC[v],weight:1.5,fillOpacity:.32,interactive:false}).addTo(G.scent)}
}
map.on('zoomend',drawScent);

/* ---------- sits ---------- */
const arrow=d=>`<svg viewBox="0 0 24 24" style="transform:rotate(${Math.round(d)}deg)" aria-hidden="true"><path d="M12 2v19M6 15l6 6 6-6"/></svg>`;
const LV={good:'Good',mid:'Fair',bad:'Poor'};
function windows(day,ll){const s=duck()?D.duckLight(day,...ll):X.sunFor(day,...ll);return {s,am:[s.first,new Date(+s.rise+3*X.HOUR)],pm:[new Date(+s.set-3*X.HOUR),s.last]}}
const hr=t=>new Date(t).toLocaleTimeString([],{hour:'numeric'}),span=(a,b)=>{const f=t=>{const d=new Date(Math.round(t/18e5)*18e5);return d.toLocaleTimeString([],d.getMinutes()?{hour:'numeric',minute:'2-digit'}:{hour:'numeric'})},p=f(a),q=f(b);return p.slice(-2)===q.slice(-2)?p.replace(/\s?[AP]M$/i,'')+' to '+q:p+' to '+q};
const VR={good:0,mid:1,bad:2,na:3};
const spotAt=h=>{let b=null;for(const p of spots()){const v=X.hourVerdict(h,p.deer);if(!b||VR[v]<VR[b.v])b={p,v}}return b};
function strip(i,day,ll){
  const hs=X.stirDay(day,...ll,S.wx?.h),runs=X.bestRuns(hs),now=Date.now(),live=runs.filter(q=>q.b>now),dots=spots().some(p=>p.deer?.length)&&hs.some(h=>h.h?.dir!=null),cd=X.colder(day,...ll,S.wx?.h);
  return `<button class="stir" data-stir="${i}"><p><b>${live.length?`Most movement ${span(live[0].a,live[0].b)}`:'Best hours are past'}</b>${live[1]?`<span class="dim">, then ${span(live[1].a,live[1].b)}</span>`:''}</p>
  <div class="bars" aria-hidden="true">${hs.map(h=>`<span class="${h.b<now?'gone':live.some(q=>h.a>=q.a&&h.b<=q.b)?'top':''}"><i style="height:${Math.round(h.v*.62)}px"></i><em>${new Date(h.t).getHours()%3?'':hr(h.t).replace(/\s?([AP])M/i,(m,c)=>c.toLowerCase())}</em>${dots?`<u class="${spotAt(h.h)?.v||'na'}"></u>`:''}</span>`).join('')}</div>
  ${cd>=10?`<p class="dim sm">${Math.round(cd)}° colder than the day before</p>`:''}</button>`;
}
function stirSheet(i){
  const n=new Date(),day=new Date(n.getFullYear(),n.getMonth(),n.getDate()+i,12),ll=wxPoint().map(Number),hs=X.stirDay(day,...ll,S.wx?.h);
  sheet(`${wd(day)}, hour by hour`,`<div class="hh dim sm"><span>Hour</span><span>Stir</span><span>Wind</span><span>Best spot for the wind</span></div>${hs.map(h=>{const b=h.h?.dir!=null?spotAt(h.h):null;return `<div class="hh"><span>${hr(h.t)}</span><b class="stv">${X.five(h.v)}</b><span>${h.h?.dir!=null?`${X.dirName(h.h.dir)} ${Math.round(h.h.mph)}, ${Math.round(h.h.f)}°`:'no forecast'}</span><span class="${b?.v||''}">${b&&b.v!=='na'?b.v==='bad'?'Wrong wind everywhere':esc(pname(b.p)):''}</span></div>`}).join('')}
  <h2>What Stir means</h2><p>An estimate of how many deer in 100 are up and moving that hour. It's built from GPS collar studies, not from your land, so trust your own log over it.</p>
  <p>It uses the time of day, how cold it is and the rut. Evening and morning beat midday, cold gets deer up at midday, and heat slows the evening.</p>
  <p class="dim sm">Left out: moon, air pressure, wind, rain and how sharp a cold front is. A study of 32 collared deer in Oklahoma found the moon did nothing and weather did little, and other studies disagree on wind and rain. That's why most days here look alike. Sources: Webb and others 2010 (Oklahoma), Goethlich, Auburn University (South Carolina), Oklahoma Wildlife Department for peak rut near November 15.</p>`);
}
function drawSits(){
  if(duck())return drawDucks();
  const v=$('#v-sits'),ll=wxPoint().map(Number),now=new Date(),w0=windows(now,ll);
  const lit=now>=w0.s.first&&now<=w0.s.last,mins=t=>{const m=Math.max(0,Math.round((t-now)/6e4));return m>=60?`${Math.floor(m/60)} h ${m%60} min`:`${m} min`};
  const tom=X.sunFor(new Date(now.getFullYear(),now.getMonth(),now.getDate()+1),...ll);
  let h=`<div class="now">${modeSw()}<h1>${lit?`Legal light ends ${tm(w0.s.last)}`:now<w0.s.first?`Legal light starts ${tm(w0.s.first)}`:`Legal light starts ${tm(tom.first)}`}</h1><p>${lit?mins(w0.s.last)+' left today':now<w0.s.first?`In ${mins(w0.s.first)}`:`Tomorrow, in ${mins(tom.first)}`}</p>${lit?`<div class="bar"><b style="width:${(now-w0.s.first)/(w0.s.last-w0.s.first)*100}%"></b></div>`:''}</div>`;
  const st=spots(),set=st.filter(s=>s.deer?.length);
  if(!st.length)h+=`<div class="tip">Add your stands and blinds on the map, and say which way the deer come from. Then each sit below names the best spot for the wind.</div>`;
  else if(set.length<st.length)h+=`<div class="tip">${st.length-set.length} of your ${st.length} spots still ${st.length-set.length===1?'needs':'need'} the direction deer come from. Tap the pin on the map to add it.</div>`;
  h+=`<div class="key"><p><i class="kb"></i><span><b>Stir</b>, the bars: how much deer should be moving. It's an estimate.</span></p>${set.length?'<p><i class="kd"></i><span><b>Dots</b>: how good the wind is at your best spot that hour</span></p>':''}</div>`;
  if(!S.wx){h+=`<p>${S.wxErr?'I can\'t reach the National Weather Service. The rest of the app still works.':'Loading the forecast.'}</p>${S.wxErr?'<button class="btn" id="wx-go">Try again</button>':''}`;
    for(let i=0;i<7;i++){const day=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i,12);if(X.sunFor(day,...ll).last>now)h+=`<div class="day"><h3>${i===0?'Today':i===1?'Tomorrow':wd(day)}</h3>${strip(i,day,ll)}</div>`}}
  else{
    if(S.wxErr||S.wx.k!==wxPoint().join())h+=`<p class="mid sm">Showing the last forecast this phone got, ${esc(new Date(S.wx.got).toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'}))}.</p>`;
    for(let i=0;i<7;i++){
      const day=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i,12),w=windows(day,ll);let rows='';
      for(const k of ['am','pm']){
        if(w[k][1]<now)continue;const hs=X.hoursIn(S.wx.h,...w[k]);if(hs.length<2)continue;
        const rk=X.rankStands(hs,st),r=X.rateSit(hs,rk),best=rk.filter(q=>q.level!=='bad').slice(0,2),stv=X.stirOver(...w[k],...ll,S.wx.h),clash=rk.length&&!best.length&&stv>=55;
        rows+=`<button class="sit" data-day="${i}" data-w="${k}"><em>${k==='am'?'AM':'PM'}<small class="${r.level}">${LV[r.level]}</small></em>${arrow(r.dir)}<div><p><b>${X.dirName(r.dir)} ${Math.round(r.mph)} mph</b>, ${Math.round(r.f0)}° to ${Math.round(r.f1)}°</p>${best.length?`<p>Best: ${best.map(q=>esc(pname(q.s))).join(', then ')}</p>`:''}${clash?'<p class="bad">Deer should be moving, but the wind is wrong for every spot.</p>':''}${(w=>w.length?`<p class="dim sm">${esc(w.join(', '))}</p>`:'')(clash?r.why.filter(x=>!x.startsWith('wrong wind')):r.why)}</div></button>`;
      }
      if(w.s.last>now)h+=`<div class="day"><h3>${i===0?'Today':i===1?'Tomorrow':wd(day)}<span>Sun ${tm(w.s.rise)} to ${tm(w.s.set)}</span></h3>${strip(i,day,ll)}${rows}</div>`;
    }
    h+=`<p class="dim sm">Good, Fair and Poor rate the wind, gusts and rain for your spots. They say nothing about movement, that's the bars. Moon phase is in neither, because collar studies in Oklahoma and Mississippi found it made no real difference. Forecast: National Weather Service, ${esc(new Date(S.wx.made).toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'}))}.</p>`;
  }
  v.innerHTML=h;if($('#wx-go'))$('#wx-go').onclick=()=>loadWx(true);
  v.querySelectorAll('.stir').forEach(b=>b.onclick=()=>stirSheet(+b.dataset.stir));
  v.querySelectorAll('.sit').forEach(b=>b.onclick=()=>sitSheet(+b.dataset.day,b.dataset.w));
}
function sitSheet(i,k){
  const n=new Date(),day=new Date(n.getFullYear(),n.getMonth(),n.getDate()+i,12),ll=wxPoint().map(Number),w=windows(day,ll)[k],hs=X.hoursIn(S.wx.h,...w),rk=X.rankStands(hs,spots());
  const hr0=t=>hr(t).replace(/\s?[AP]M/i,'');
  sheet(`${wd(day)}, ${k==='am'?'morning':'evening'}`,`<p class="dim">Legal light ${k==='am'?'starts '+tm(w[0]):'ends '+tm(w[1])}</p>
  ${hs.map(h=>`<p>${new Date(h.t).toLocaleTimeString([],{hour:'numeric'})}: ${X.dirName(h.dir)} ${Math.round(h.mph)} mph${h.gust>h.mph+3?`, gusts ${Math.round(h.gust)}`:''}, ${Math.round(h.f)}°${h.pop>=20?`, ${Math.round(h.pop)}% rain`:''}</p>`).join('')}
  <h2>Your spots</h2>${rk.length?rk.map(q=>`<div class="stand"><b>${esc(pname(q.s))}</b><span class="${q.level}">${LV[q.level]}</span><div class="hrs">${q.hv.map((x,j)=>`<span class="${x}">${hr0(hs[j].t)}</span>`).join('')}</div></div>`).join('')+'<p class="dim sm">Green: your scent blows clear of the deer. Yellow: close, or the wind is light. Red: it blows right to them.</p>':'<p class="dim">Add a stand or blind on the map, with the direction deer come from.</p>'}`);
}

/* ---------- log ---------- */
function drawLog(){
  if(duck())return duckLog();
  const l=S.log.filter(e=>!isD(e)).sort((a,b)=>b.date.localeCompare(a.date)||(b.when>a.when?1:-1)),nm=e=>{const p=S.pins.find(p=>p.id===e.pin);return p?pname(p):e.spot||'Spot not set'},seen=e=>(e.does||0)+(e.bucks||0)+(e.other||0),told=e=>e.does!=null||e.bucks!=null||e.other!=null,cl=l.filter(told);
  const by=f=>{const m={};for(const e of cl){const k=f(e);if(k==null)continue;(m[k]??=[0,0]);m[k][0]++;m[k][1]+=seen(e)}return Object.entries(m).map(([k,[n,d]])=>({k,n,a:d/n})).sort((a,b)=>b.a-a.a)};
  const bars=r=>{const mx=Math.max(...r.map(q=>q.a),1);return r.map(q=>`<div class="stat"><span>${esc(q.k)}</span><div class="t"><b style="width:${q.a/mx*100}%"></b></div><span>${q.a.toFixed(1)} <small class="dim">in ${q.n}</small></span></div>`).join('')};
  const d=cl.reduce((a,e)=>a+seen(e),0),say=e=>{const o=[];if(e.bucks!=null)o.push(`${e.bucks} ${e.bucks===1?'buck':'bucks'}`);if(e.does!=null)o.push(`${e.does} ${e.does===1?'doe':'does'}`);if(e.other)o.push(`${e.other} more deer`);return o.join(', ')||'Deer count not set'};
  $('#v-log').innerHTML=`${modeSw()}<h1>${l.length?`${d} deer in ${l.length} ${l.length===1?'sit':'sits'}`:'Hunt log'}</h1><p class="dim">${l.length?`${l.filter(e=>e.took).length} taken`:'Log each sit, even the empty ones. After a few, this shows which spots and winds pay off on your land.'}</p>
  <label for="lg-say">What happened?</label><textarea id="lg-say" maxlength="2000" placeholder="Sat the creek stand this morning, saw two does and a small buck">${esc(S.draft||'')}</textarea>
  <p class="dim sm">Tap the box, then the mic on your keyboard, and just say it. You check it before it saves.</p>
  <div class="row" style="margin-top:10px"><button class="btn hot" id="lg-hear">Fill in my log</button><button class="btn" id="lg-new">By hand</button></div>
  ${l.length>1?`<h2>Deer per sit, by spot</h2>${bars(by(e=>nm(e)==='Spot not set'?null:nm(e)))}${l.some(e=>e.wx)?`<h2>Deer per sit, by wind</h2>${bars(by(e=>e.wx?X.dirName(e.wx.dir)+' wind':null))}`:''}`:''}
  ${cl.filter(e=>e.stir!=null).length>1?`<h2>Is Stir right on your land?</h2>${bars([['Stir under 55',0,55],['55 to 64',55,65],['65 and up',65,101]].map(([k,a,b])=>{const g=cl.filter(e=>e.stir!=null&&e.stir>=a&&e.stir<b);return g.length&&{k,n:g.length,a:g.reduce((s,e)=>s+seen(e),0)/g.length}}).filter(Boolean))}<p class="dim sm">Deer seen per sit at each score. If it works here, the bars grow as you go down. Give it 20 sits or so.</p>`:''}
  ${l.length?'<h2>Sits</h2>':''}${l.map(e=>`<button class="ent" data-e="${esc(e.id)}"><b>${esc(nm(e))}</b>${e.took?' <span class="good">took one</span>':''}<br><span class="dim">${wd(X.fromIso(e.date))}, ${e.when==='am'?'morning':'evening'}${e.wx?`, ${X.dirName(e.wx.dir)} ${Math.round(e.wx.mph)} mph, ${Math.round(e.wx.f)}°`:''}${e.stir!=null?`, Stir ${X.five(e.stir)}`:''}</span><br>${say(e)}${e.notes?`<br><span class="dim">${esc(e.notes)}</span>`:''}</button>`).join('')}`;
  $('#lg-say').oninput=e=>{S.draft=e.target.value;put('draft',S.draft).catch(()=>{})};
  $('#lg-hear').onclick=()=>{const t=$('#lg-say').value.trim();if(!t)return toast('Say or type what happened first.');$('#lg-say').blur();const h=hear(t,spots());logSheet({...h,pin:h.pin||'',date:h.date?X.iso(h.date):'',when:h.when||'',said:true})};
  $('#lg-new').onclick=()=>logSheet({});$$('.ent').forEach(b=>b.onclick=()=>logSheet(S.log.find(e=>e.id===b.dataset.e)));
}
function logSheet(e){
  const fresh=!e.id,n=new Date(),d={id:uid(),pin:spots()[0]?.id||'',spot:'',date:X.iso(n),when:n.getHours()<12?'am':'pm',does:0,bucks:0,other:0,took:false,notes:'',wx:null,...e},said=d.said,ask=d.ask||[];delete d.said;delete d.ask;if(e.id)d.id=e.id;d.other??=e.id?0:null;const n0=v=>v==null?'?':v;
  const o=spots().map(p=>`<option value="${esc(p.id)}" ${p.id===d.pin?'selected':''}>${esc(pname(p))}</option>`).join('');
  sheet(said?'Check this':fresh?'Log a sit':'Edit sit',`${said?ask.length?`<div class="tip" style="background:var(--bg)"><b class="mid">I left these blank</b><br>${ask.map(esc).join('<br>')}</div>`:'<p class="dim">Fix anything I got wrong, then save.</p>':''}<label for="l-pin">Spot</label><select id="l-pin">${o}<option value="" ${S.pins.some(p=>p.id===d.pin)?'':'selected'}>${esc(d.spot||(said?'Pick a spot':'Somewhere else'))}</option></select>
  <div class="two"><div><label for="l-date">Date</label><input id="l-date" type="date" value="${d.date}" max="${X.iso(n)}"></div><div><label for="l-when">Sit</label><select id="l-when">${d.when?'':'<option value="" selected>Pick one</option>'}<option value="am" ${d.when==='am'?'selected':''}>Morning</option><option value="pm" ${d.when==='pm'?'selected':''}>Evening</option></select></div>
  ${['bucks','does','other'].map(k=>`<div><label>${{bucks:'Bucks seen',does:'Does seen',other:'Other deer'}[k]}</label><div class="step"><button data-s="${k}" data-n="-1" aria-label="One less">−</button><output id="o-${k}">${n0(d[k])}</output><button data-s="${k}" data-n="1" aria-label="One more">+</button></div></div>`).join('')}</div>
  <button class="opt ${d.took?'on':''}" id="l-took" aria-pressed="${d.took}"><span>Took a deer</span><i></i></button><p class="dim sm" id="l-chk" ${d.took?'':'hidden'}>Report it to the Wildlife Department within 24 hours of leaving the hunt area.</p>
  <label for="l-notes">Notes</label><textarea id="l-notes" maxlength="2000">${esc(d.notes)}</textarea>
  <div class="row">${fresh?'':'<button class="btn del" id="l-del">Delete</button>'}<button class="btn hot" id="l-ok">Save</button></div>`);
  $$('[data-s]').forEach(b=>b.onclick=()=>{const k=b.dataset.s;d[k]=Math.max(0,(d[k]||0)+ +b.dataset.n);$('#o-'+k).textContent=d[k]});
  $('#l-took').onclick=x=>{d.took=!d.took;x.currentTarget.classList.toggle('on',d.took);x.currentTarget.setAttribute('aria-pressed',d.took);$('#l-chk').hidden=!d.took};
  $('#l-ok').onclick=async()=>{
    if(!$('#l-date').value||!$('#l-when').value)return toast(!$('#l-date').value?'Pick the day first.':'Pick morning or evening first.');
    const was=d.date+d.when;d.pin=$('#l-pin').value;const p=S.pins.find(p=>p.id===d.pin);if(p)d.spot=pname(p);d.date=$('#l-date').value||d.date;d.when=$('#l-when').value;d.notes=$('#l-notes').value.trim();
    if(!d.wx||d.stir==null||was!==d.date+d.when){const ll=wxPoint().map(Number),w=windows(X.fromIso(d.date),ll)[d.when],hs=S.wx?X.hoursIn(S.wx.h,...w):[];d.wx=hs.length?{dir:X.meanDir(hs),mph:hs.reduce((a,h)=>a+h.mph,0)/hs.length,f:hs.reduce((a,h)=>a+h.f,0)/hs.length}:null;d.stir=X.stirOver(...w,...ll,S.wx?.h)}
    S.log=[...S.log.filter(q=>q.id!==d.id),d];await save('log');if(said){S.draft='';put('draft','').catch(()=>{})}shut();drawLog();toast('Logged');
  };
  if($('#l-del'))$('#l-del').onclick=async()=>{S.log=S.log.filter(q=>q.id!==d.id);await save('log');shut();drawLog()};
}

/* ---------- ducks: sits, log and rules ---------- */
const near10=v=>v>=6.5?'good':v>=4.5?'mid':'dim',day0=i=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate()+i,12)},dstr=x=>X.fromIso(x).toLocaleDateString([],{month:'short',day:'numeric'});
const setup=(dir,mph)=>mph<4?'Light wind, so ducks can come from any side.':`Set up on the ${X.dirName(dir)} side with the wind at your back. Ducks should come from the ${X.dirName(D.fromSide(dir))}.`;
const spanX=(a,b)=>{const f=t=>{const d=new Date(t);return d.toLocaleTimeString([],d.getMinutes()?{hour:'numeric',minute:'2-digit'}:{hour:'numeric'})},p=f(a),q=f(b);return p.slice(-2)===q.slice(-2)?p.replace(/\s?[AP]M$/i,'')+' to '+q:p+' to '+q}; // exact, so it never runs past sunset
const ICE={skim:'Small ponds could skim over with ice by morning.',lock:'Small ponds could freeze up. Look for moving or deeper water.'};
const best=hs=>spots().filter(p=>p.face?.length).map(p=>{const v=hs.map(h=>D.duckVerdict(h,p.face)),k=v.reduce((a,x)=>a+({good:2,mid:1}[x]||0),0)/(2*Math.max(1,v.length));return {p,k,v}}).sort((a,b)=>b.k-a.k);
function drawDucks(){
  const v=$('#v-sits'),ll=wxPoint().map(Number),z=D.zoneAt(...ll),now=new Date(),mins=t=>{const m=Math.max(0,Math.round((t-now)/6e4));return m>=60?`${Math.floor(m/60)} h ${m%60} min`:`${m} min`};
  let i=0,s=null;for(;i<60;i++){const q=D.duckSeason(day0(i),z).state;if(q==='over'){i=60;break}const l=D.duckLight(day0(i),...ll);if(q!=='closed'&&l.last>now){s=l;break}}
  const lit=s&&i===0&&now>=s.first,st=spots(),set=st.filter(p=>p.face?.length);
  let h=`<div class="now">${modeSw()}<h1>${!s?'Duck season is closed':lit?`Shooting hours end ${tm(s.last)}`:`Shooting hours start ${tm(s.first)}`}</h1><p>${!s?'The dates I have are on the Season tab':lit?mins(s.last)+' left today':i===0?`In ${mins(s.first)}`:i===1?`Tomorrow, in ${mins(s.first)}`:`${wd(day0(i))}, the next open day`}</p>${lit?`<div class="bar"><b style="width:${(now-s.first)/(s.last-s.first)*100}%"></b></div>`:''}</div>`;
  if(!st.length)h+='<div class="tip">Add your ponds, sloughs and blinds on the map. Each hunt below then says which spot fits the wind.</div>';
  else if(set.length<st.length)h+=`<div class="tip">${st.length-set.length} of your ${st.length} duck spots still ${st.length-set.length===1?'needs':'need'} the way your water or decoys lie. Tap the pin on the map to add it.</div>`;
  h+='<div class="key"><p><i class="kb"></i><span><b>Flight</b>, the bars: how busy the sky could be. It\'s an estimate.</span></p></div>';
  if(!S.wx)h+=`<p>${S.wxErr?'I can\'t reach the National Weather Service. The rest of the app still works.':'Loading the forecast.'}</p>${S.wxErr?'<button class="btn" id="wx-go">Try again</button>':''}`;
  else if(S.wxErr||S.wx.k!==wxPoint().join())h+=`<p class="mid sm">Showing the last forecast this phone got, ${esc(new Date(S.wx.got).toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'}))}.</p>`;
  for(let i=0;i<7;i++){
    const day=day0(i),w=windows(day,ll),sn=D.duckSeason(day,z);if(w.s.last<now)continue;
    const nm=i===0?'Today':i===1?'Tomorrow':wd(day);
    if(sn.state==='closed'||sn.state==='over'){h+=`<div class="day"><h3>${nm}<span>Duck season closed</span></h3></div>`;continue}
    const hs=D.flightDay(day,...ll,S.wx?.h),runs=X.bestRuns(hs).filter(q=>q.b>now),push=D.coldPush(day,S.wx?.h),ice=D.iceBy(day,S.wx?.h);let rows='';
    if(S.wx)for(const k of ['am','pm']){if(w[k][1]<now)continue;const xs=X.hoursIn(S.wx.h,...w[k]);if(xs.length<2)continue;
      const dir=X.meanDir(xs),mph=xs.reduce((a,q)=>a+(q.mph||0),0)/xs.length,g=Math.max(...xs.map(q=>q.gust??q.mph??0)),pop=Math.max(...xs.map(q=>q.pop||0)),f=D.flightOver(...w[k],...ll,S.wx.h)/10,b=best(xs).filter(q=>q.k>=.5).slice(0,2),why=[];
      if(g>=30)why.push(`gusts to ${Math.round(g)}, rough on open water`);if(pop>=30)why.push(`${Math.round(pop)}% chance of rain`);
      rows+=`<button class="sit" data-day="${i}"><em>${k==='am'?'AM':'PM'}<small class="${near10(f)}">${Math.round(f)} of 10</small></em>${arrow(dir)}<div><p><b>${X.dirName(dir)} ${Math.round(mph)} mph</b>, ${Math.round(xs[0].f)}° to ${Math.round(xs.at(-1).f)}°</p>${b.length?`<p>Best: ${b.map(q=>esc(pname(q.p))).join(', then ')}</p>`:''}<p class="${b.length?'dim sm':''}">${setup(dir,mph)}</p>${why.length?`<p class="dim sm">${why.join(', ').replace(/^./,c=>c.toUpperCase())}</p>`:''}</div></button>`}
    h+=`<div class="day"><h3>${nm}<span>${sn.state==='special'?'Youth, veterans, active military only':`${tm(w.s.first)} to ${tm(w.s.last)}`}</span></h3><button class="stir" data-fly="${i}"><p><b>${runs.length?`Busiest ${spanX(runs[0].a,runs[0].b)}`:'Best hours are past'}</b>${runs[1]?`<span class="dim">, then ${spanX(runs[1].a,runs[1].b)}</span>`:''}</p>
    <div class="bars" aria-hidden="true">${hs.map(q=>`<span class="${q.b<now?'gone':runs.some(r=>q.a>=r.a&&q.b<=r.b)?'top':''}"><i style="height:${Math.round(q.v*.66)}px"></i><em>${new Date(q.t).getHours()%3?'':hr(q.t).replace(/\s?([AP])M/i,(m,c)=>c.toLowerCase())}</em></span>`).join('')}</div>
    ${push>=10?`<p class="sm">${Math.round(push)}° colder than the day before. A cold snap like that can push new ducks in.</p>`:''}${ice?`<p class="mid sm">${ICE[ice]}</p>`:''}</button>${rows}</div>`;
  }
  if(S.wx)h+=`<p class="dim sm">Forecast: National Weather Service, ${esc(new Date(S.wx.made).toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'}))}. Ice notes are a rough guess from the forecast. They don't know what's already frozen, and they never mean ice is safe to walk on.</p>`;
  v.innerHTML=h;if($('#wx-go'))$('#wx-go').onclick=()=>loadWx(true);
  v.querySelectorAll('[data-fly],.sit').forEach(b=>b.onclick=()=>flySheet(+(b.dataset.fly??b.dataset.day)));
}
function flySheet(i){
  const day=day0(i),ll=wxPoint().map(Number),hs=D.flightDay(day,...ll,S.wx?.h),s=D.duckLight(day,...ll);
  sheet(`${wd(day)}, hour by hour`,`<p class="dim">Shooting hours ${tm(s.first)} to ${tm(s.last)}, sunset</p><div class="hh dim sm"><span>Hour</span><span>Flight</span><span>Wind</span><span>Ducks come from</span></div>${hs.map(h=>{const b=h.h?.dir!=null?best([h.h])[0]:null;return `<div class="hh"><span>${hr(h.t)}</span><b class="stv">${D.ten(h.v)}</b><span>${h.h?.dir!=null?`${X.dirName(h.h.dir)} ${Math.round(h.h.mph)}, ${Math.round(h.h.f)}°`:'no forecast'}</span><span>${h.h?.dir==null?'':h.h.mph<4?'Any side':X.dirName(D.fromSide(h.h.dir))}${b&&b.k>=.5?`<br><span class="good sm">${esc(pname(b.p))}</span>`:''}</span></div>`}).join('')}
  <h2>What Flight means</h2><p>An estimate, from 0 to 10, of how much ducks should be flying that hour. It comes from studies of ducks with GPS tags, not from your ponds, so trust your own log over it.</p>
  <p>Dawn and the end of the day beat midday. Rising wind and rain get more ducks up. A day at least 10° colder than the one before adds a little, because cold moves ducks south.</p>
  <p class="dim sm">The studies back up what helps and what doesn't. How many points each one is worth is our own estimate. Left out: clouds (two studies found no clear effect), the moon, air pressure (the free forecast rarely has it) and hunting pressure, which matters a lot but can't be seen from here. Sources: Highway and others 2024 (western Tennessee), Pearse and others 2023, Weller and others 2022, Schummer and others 2010, Stafford and others 2010 (Illinois).</p>`);
}
function limitBox(birds,date,ll){
  const st=D.duckSeason(date,D.zoneAt(...ll)).state;
  if(st==='over')return '<p class="dim sm">I don\'t have limits for that date. Check the Wildlife Department.</p>';
  if(st==='closed')return '<p class="mid sm">The dates I have show duck season closed that day. Check the date.</p>';
  return D.against(birds).map(x=>`<p class="${x.level==='over'?'bad':x.level==='at'?'mid':'dim'}">${x.text}${x.level==='over'?' Check your count.':''}</p>`).join('')+(st==='special'?'<p class="dim sm">That day is for youth, veterans and active military only.</p>':'');
}
const dayBirds=(date,not)=>S.log.filter(e=>isD(e)&&e.date===date&&e.id!==not).map(e=>e.birds);
const sayBirds=b=>{const o=D.KINDS.filter(([k])=>b?.[k]).map(([k])=>`${b[k]} ${D.kindName(k,b[k]).toLowerCase()}`);return o.join(', ')};
function duckLog(){
  const l=S.log.filter(isD).sort((a,b)=>b.date.localeCompare(a.date)||(b.when>a.when?1:-1)),nm=e=>{const p=S.pins.find(p=>p.id===e.pin);return p?pname(p):e.spot||'Spot not set'},cl=l.filter(e=>e.birds),shot=cl.reduce((a,e)=>a+D.ducksIn(e.birds),0),ll=wxPoint().map(Number),t=X.iso(new Date()),td=D.addUp(dayBirds(t));
  const avg=(ls,val,key)=>{const m={};for(const e of ls){const k=key(e);if(k==null)continue;(m[k]??=[0,0]);m[k][0]++;m[k][1]+=val(e)}return Object.entries(m).map(([k,[n,d]])=>({k,n,a:d/n}))};
  const bars=r=>{const mx=Math.max(...r.map(q=>q.a),1);return r.map(q=>`<div class="stat"><span>${esc(q.k)}</span><div class="t"><b style="width:${q.a/mx*100}%"></b></div><span>${q.a.toFixed(1)} <small class="dim">in ${q.n}</small></span></div>`).join('')},top=r=>r.sort((a,b)=>b.a-a.a),n=e=>D.ducksIn(e.birds),fl=cl.filter(e=>e.fly!=null&&e.seen!=null);
  $('#v-log').innerHTML=`${modeSw()}<h1>${l.length?`${shot} ${shot===1?'duck':'ducks'} in ${l.length} ${l.length===1?'hunt':'hunts'}`:'Duck log'}</h1><p class="dim">${l.length?sayBirds(D.addUp(cl.map(e=>e.birds)))||'None shot yet':'Log each hunt, even the empty ones. It counts your birds against the daily limit.'}</p>
  ${Object.keys(td).length?`<div class="tip"><b>Today: ${sayBirds(td)}</b>${limitBox(td,t,ll)}</div>`:''}
  <label for="lg-say">What happened?</label><textarea id="lg-say" maxlength="2000" placeholder="North pond this morning, two mallards and a teal, one hen">${esc(S.draftD||'')}</textarea>
  <p class="dim sm">Tap the box, then the mic on your keyboard, and just say it. You check it before it saves.</p>
  <div class="row" style="margin-top:10px"><button class="btn hot" id="lg-hear">Fill in my log</button><button class="btn" id="lg-new">By hand</button></div>
  ${cl.length>1?`<h2>Ducks per hunt, by spot</h2>${bars(top(avg(cl,n,e=>nm(e)==='Spot not set'?null:nm(e))))}${cl.some(e=>e.wx)?`<h2>Ducks per hunt, by wind</h2>${bars(top(avg(cl,n,e=>e.wx?X.dirName(e.wx.dir)+' wind':null)))}`:''}`:''}
  ${fl.length>1?`<h2>Is Flight right on your water?</h2>${bars(['Flight under 4','4 to 6','7 and up'].flatMap((k,i)=>avg(fl.filter(e=>(D.ten(e.fly)<4?0:D.ten(e.fly)<7?1:2)===i),e=>e.seen,()=>k)))}<p class="dim sm">Ducks seen per hunt at each score. If it works here, the bars grow as you go down.</p>`:''}
  ${l.length?'<h2>Hunts</h2>':''}${l.map(e=>`<button class="ent" data-e="${esc(e.id)}"><b>${esc(nm(e))}</b><br><span class="dim">${wd(X.fromIso(e.date))}, ${e.when==='am'?'morning':'evening'}${e.wx?`, ${X.dirName(e.wx.dir)} ${Math.round(e.wx.mph)} mph, ${Math.round(e.wx.f)}°`:''}${e.fly!=null?`, Flight ${D.ten(e.fly)}`:''}</span><br>${e.birds?sayBirds(e.birds)||'No ducks':'Duck count not set'}${e.seen!=null?`, saw ${e.seen}`:''}${e.notes?`<br><span class="dim">${esc(e.notes)}</span>`:''}</button>`).join('')}`;
  $('#lg-say').oninput=e=>{S.draftD=e.target.value;put('draftD',S.draftD).catch(()=>{})};
  $('#lg-hear').onclick=()=>{const t=$('#lg-say').value.trim();if(!t)return toast('Say or type what happened first.');$('#lg-say').blur();const h=D.hearDucks(t,spots().map(p=>({...p,name:p.name||(p.type==='blind'?'':typ(p)[0].split(' ')[0])})));duckSheet({...h,pin:h.pin||'',date:h.date?X.iso(h.date):'',when:h.when||'',said:true})};
  $('#lg-new').onclick=()=>duckSheet({});$$('.ent').forEach(b=>b.onclick=()=>duckSheet(S.log.find(e=>e.id===b.dataset.e)));
}
function duckSheet(e){
  const fresh=!e.id,n=new Date(),said=e.said,ask=e.ask||[],d={id:e.id||uid(),g:'duck',pin:e.pin??(spots()[0]?.id||''),spot:e.spot||'',date:e.date??X.iso(n),when:e.when??(n.getHours()<12?'am':'pm'),birds:{...(e.birds||{})},seen:e.seen??null,notes:e.notes||'',wx:e.wx||null,fly:e.fly??null};
  let known=fresh?!said||e.none||Object.keys(d.birds).length>0:!!e.birds;const ll=wxPoint().map(Number),o=spots().map(p=>`<option value="${esc(p.id)}" ${p.id===d.pin?'selected':''}>${esc(pname(p))}</option>`).join('');
  const show=new Set(Object.keys(d.birds).length?Object.keys(d.birds):['malD','malH','teal','gad','wood']);
  sheet(said?'Check this':fresh?'Log a duck hunt':'Edit hunt',`${said?ask.length?`<div class="tip" style="background:var(--bg)"><b class="mid">Check these</b><br>${ask.map(esc).join('<br>')}</div>`:'<p class="dim">Fix anything I got wrong, then save.</p>':''}<label for="l-pin">Spot</label><select id="l-pin">${o}<option value="" ${S.pins.some(p=>p.id===d.pin)?'':'selected'}>${esc(d.spot||(said?'Pick a spot':'Somewhere else'))}</option></select>
  <div class="two"><div><label for="l-date">Date</label><input id="l-date" type="date" value="${d.date}" max="${X.iso(n)}"></div><div><label for="l-when">Hunt</label><select id="l-when">${d.when?'':'<option value="" selected>Pick one</option>'}<option value="am" ${d.when==='am'?'selected':''}>Morning</option><option value="pm" ${d.when==='pm'?'selected':''}>Evening</option></select></div></div>
  <label>Ducks you shot</label><div id="l-birds"></div><select id="l-add" aria-label="Add another kind"></select><div id="l-lim" role="status"></div>
  <label for="l-seen">Ducks you saw, if you know</label><input id="l-seen" type="number" inputmode="numeric" min="0" max="99999" value="${d.seen??''}">
  <label for="l-notes">Notes</label><textarea id="l-notes" maxlength="2000">${esc(d.notes)}</textarea>
  <div class="row">${fresh?'':'<button class="btn del" id="l-del">Delete</button>'}<button class="btn hot" id="l-ok">Save</button></div>`);
  const lim=()=>{const dt=$('#l-date').value,had=dayBirds(dt,d.id).filter(Boolean),t=D.addUp([...had,d.birds]);$('#l-lim').innerHTML=dt&&Object.keys(t).length?(had.some(b=>D.ducksIn(b)||b.coot)?`<p class="dim sm">With your other hunt that day: ${sayBirds(t)}</p>`:'')+limitBox(t,dt,ll):''};
  const draw=()=>{
    $('#l-birds').innerHTML=D.KINDS.filter(([k])=>show.has(k)).map(([k,a])=>`<div class="bird"><span>${a}</span><div class="step"><button data-b="${k}" data-n="-1" aria-label="One less ${a}">−</button><output>${known?d.birds[k]||0:'?'}</output><button data-b="${k}" data-n="1" aria-label="One more ${a}">+</button></div></div>`).join('');
    $('#l-add').innerHTML='<option value="">Add another kind</option>'+D.KINDS.filter(([k])=>!show.has(k)).map(([k,a])=>`<option value="${k}">${a}</option>`).join('');
    $$('[data-b]').forEach(b=>b.onclick=()=>{const k=b.dataset.b,v=Math.max(0,(d.birds[k]||0)+ +b.dataset.n);known=true;if(v)d.birds[k]=v;else delete d.birds[k];draw()});lim()};
  $('#l-add').onchange=x=>{const k=x.target.value;if(!k)return;show.add(k);known=true;d.birds[k]=1;draw()};$('#l-date').onchange=lim;draw();
  $('#l-ok').onclick=async()=>{
    if(!$('#l-date').value||!$('#l-when').value)return toast(!$('#l-date').value?'Pick the day first.':'Pick morning or evening first.');
    const was=(e.date||'')+(e.when||'');d.pin=$('#l-pin').value;const p=S.pins.find(p=>p.id===d.pin);if(p)d.spot=pname(p);d.date=$('#l-date').value;d.when=$('#l-when').value;d.notes=$('#l-notes').value.trim();const sv=$('#l-seen').value;d.seen=sv===''?null:Math.max(0,Math.round(+sv)||0);
    if(!d.wx||d.fly==null||was!==d.date+d.when){const w=windows(X.fromIso(d.date),ll)[d.when],hs=S.wx?X.hoursIn(S.wx.h,...w):[];d.wx=hs.length?{dir:X.meanDir(hs),mph:hs.reduce((a,h)=>a+h.mph,0)/hs.length,f:hs.reduce((a,h)=>a+h.f,0)/hs.length}:null;d.fly=hs.length?D.flightOver(...w,...ll,S.wx.h):null}
    S.log=[...S.log.filter(q=>q.id!==d.id),{...d,birds:known?d.birds:null}];await save('log');if(said){S.draftD='';put('draftD','').catch(()=>{})}shut();drawLog();toast('Logged');
  };
  if($('#l-del'))$('#l-del').onclick=async()=>{S.log=S.log.filter(q=>q.id!==d.id);await save('log');shut();drawLog()};
}
const KIT=[['lic','Hunting license'],['hip','HIP permit'],['ok','Oklahoma waterfowl license','Not needed if you\'re a resident landowner on your own land, hold a lifetime license, are 65 or older, or are under 18 with the youth license'],['fed','Federal duck stamp','Age 16 and up, signed in ink across the front. $25 at the post office, $29 at a license dealer'],['shot','Nontoxic shot only','No lead shells on you at all while hunting ducks'],['plug','Shotgun holds three shells or fewer','Magazine and chamber together'],['wing','Leave the head or one feathered wing on every bird','Until it\'s home']];
function duckRules(ll){
  const z=D.zoneAt(...ll),q=D.RULES[z],t=X.iso(new Date()),s=D.duckSeason(t,z),src=`<a href="${D.RULES.url}" target="_blank" rel="noopener noreferrer">Wildlife Department duck page</a>`;
  if(s.state==='over')return `<h1>Duck dates have run out</h1><p>The 2026-27 season I have is over, and I won't guess at the next one. Limits can change too. Check the ${src} for new dates.</p>`;
  const l=D.duckLight(new Date(),...ll),left=s.left===0?'Last day':`${s.left} ${s.left===1?'day':'days'} left`;
  return `<h1>${s.state==='open'?'Duck season is open':s.state==='special'?'Special duck day today':'Duck season is closed today'}</h1><p>${s.state==='open'?`${s.last?'It ends':'This part ends'} ${dstr(s.until)}. ${left}.`:s.state==='special'?'Only youth, veterans and active military can hunt ducks today.':s.next?`It opens again ${dstr(s.next)}.`:s.special?`The regular season is over. ${dstr(s.special)} is for youth, veterans and active military only.`:''}</p>
  ${q.runs.map(([a,b])=>`<div class="sea ${t<a?'next':t>b?'past':'open'}"><b>Ducks</b><span>${dstr(a)} to ${dstr(b)}</span></div>`).join('')}${q.special.map(a=>`<div class="sea ${t<a?'next':t>a?'past':'open'}"><b>Youth, veterans, active military</b><span>${dstr(a)}</span></div>`).join('')}
  <p class="dim sm">${q.n}. ${q.sub}. Public land can differ. 2026-27 dates, read ${D.RULES.checked}, on the ${src}.</p>
  <h2>Shooting hours today</h2><div class="sun"><div><b>${tm(l.first)}</b>Start, half an hour before sunrise</div><div><b>${tm(l.last)}</b>End, at sunset</div></div><p class="dim sm">That's 30 minutes earlier than deer in the evening.</p>
  <h2>Daily limit</h2><div class="sea"><b>Ducks and mergansers together</b><span>6</span></div>${[['Mallards','5, no more than 2 hens'],['Wood ducks','3'],['Pintails','3'],['Redheads','2'],['Canvasbacks','2'],['Scaup (bluebills)','1']].map(([a,b])=>`<div class="sea"><b class="in">${a}</b><span>${b}</span></div>`).join('')}<div class="sea"><b>Coots</b><span>15</span></div>
  <p>You can have one daily limit after one day of hunting, two after two days and never more than three. In the field, never more than one.</p>
  <h2>Have with you</h2>${KIT.map(([k,a,b])=>`<button class="opt ${S.set.kit?.[k]?'on':''}" data-kit="${k}" aria-pressed="${!!S.set.kit?.[k]}"><span>${a}${b?`<br><small class="dim">${b}</small>`:''}</span><i></i></button>`).join('')}
  <h2>Deer feeders and bait</h2><p>Ducks can't be hunted over bait. A spot still counts as baited for 10 days after all the grain is gone, and it's on you to know.</p>
  <p class="dim sm">Licenses, hours, shot and bait rules: <a href="${D.RULES.more}" target="_blank" rel="noopener noreferrer">Wildlife Department migratory bird rules</a>, read ${D.RULES.checked}. This page is a summary, not the law itself.</p>`;
}

/* ---------- season ---------- */
function drawMore(){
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
  <h2>App</h2><p>Version ${VER}. Updates keep your pins, land, log and saved maps.</p><div class="row"><button class="btn" id="ver-go">${newer?'Update now':'Check for update'}</button></div>
  <p class="dim sm">Maps: USGS and USDA. Property lines: Oklahoma's OKMaps, from county tax maps. Survey grid: Bureau of Land Management. Forecast: National Weather Service. Asking them for a map or forecast shows them the area you're looking at, never your pins.</p>`;
  $$('[data-kit]').forEach(b=>b.onclick=()=>{const k=b.dataset.kit;S.set.kit={...S.set.kit,[k]:!S.set.kit?.[k]};b.classList.toggle('on',S.set.kit[k]);b.setAttribute('aria-pressed',S.set.kit[k]);save('set')});
  $('#ver-go').onclick=()=>newer?saving?toast('Still saving a map. Try again when it finishes.'):location.reload():checkNow();$('#ld-open').onclick=landSheet;$('#bk-out').onclick=backup;$('#bk-in').onchange=e=>e.target.files[0]&&restore(e.target.files[0]);
  navigator.storage?.estimate?.().then(q=>{if($('#room'))$('#room').textContent=`Saved maps and data use ${Math.round((q.usage||0)/1e6)} MB on this phone.`}).catch(()=>{});
}
async function backup(){
  const t=JSON.stringify({app:'downwind',v:1,made:new Date().toISOString(),pins:S.pins,shapes:S.shapes,log:S.log}),f=new File([t],`downwind-${X.iso(new Date())}.json`,{type:'application/json'});
  try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);
}
/* a land file only adds lines. It never touches pins, sits or land already on the map */
function landSheet(){
  sheet('Add a land file',`<p>Adds land lines someone made for you. Your pins, log and other lines stay as they are.</p><div class="row"><label class="btn hot" for="ld-in" style="margin:0">Choose the file</label><input id="ld-in" type="file" accept=".json,.geojson,application/json,application/geo+json" hidden></div><label for="ld-txt">Or paste its text here</label><textarea id="ld-txt"></textarea><div class="row"><button class="btn" data-close>Cancel</button><button class="btn" id="ld-ok">Add pasted land</button></div>`);
  $('#ld-in').onchange=async e=>{if(e.target.files[0])addLand(await e.target.files[0].text())};$('#ld-ok').onclick=()=>addLand($('#ld-txt').value);
}
async function addLand(t){
  let got;try{got=X.cleanLand(JSON.parse(t.trim()))}catch(e){return toast(/^That/.test(e.message)?e.message:'That is not a land file. Choose the .json file you were sent.',6000)}
  const same=(a,b)=>a.pts.length===b.pts.length&&a.pts.every((p,i)=>X.dist(p,b.pts[i])<.5),fresh=got.filter(g=>!S.shapes.some(s=>same(s,g)));
  if(fresh.length){S.shapes=[...S.shapes,...fresh.map(g=>({id:uid(),...g}))];await save('shapes');drawShapes();keepHint()}
  shut();$('nav [data-v=map]').click();map.fitBounds(L.latLngBounds(got.flatMap(g=>g.pts)),{padding:[30,30],maxZoom:17});
  toast(fresh.length?`Added ${fresh.map(g=>g.name).join(' and ')}. Your pins and log are the same.`:'That land is already on your map.',6000);
}
async function restore(f){
  try{const t=await f.text();if(X.isLand(JSON.parse(t)))return addLand(t);
    const j=X.cleanBackup(JSON.parse(t)),mix=(a,b)=>[...a.filter(p=>!b.some(q=>q.id===p.id)),...b];
    for(const k of ['pins','shapes','log']){S[k]=mix(S[k],j[k]);await save(k)}
    drawPins();drawShapes();toast(`Restored ${j.pins.length} pins and ${j.log.length} log entries`);
  }catch(e){toast(/Downwind/.test(e.message)?e.message:'That file could not be read.')}
}

/* ---------- start ---------- */
const views={map:()=>map.invalidateSize(),sits:()=>{drawSits();loadWx()},log:drawLog,more:drawMore};
$$('nav button').forEach(b=>b.onclick=()=>{$$('nav button').forEach(q=>q.classList.toggle('on',q===b));$$('.view').forEach(q=>q.classList.toggle('on',q.id==='v-'+b.dataset.v));views[b.dataset.v]()});
const home=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
function keepHint(){navigator.storage?.persist?.().catch(()=>{})}
for(const k of ['pins','shapes','log','set','wx','view','draft','draftD']){const v=await get(k).catch(()=>null);if(v)S[k]=k==='set'?{...S.set,...v}:v}
if(S.view)map.setView([S.view[0],S.view[1]],S.view[2]);
function showMode(){$('#modebar').innerHTML=modeSw();document.documentElement.classList.toggle('ducks',duck())}
document.addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b||b.dataset.mode===S.set.mode)return;S.set.mode=b.dataset.mode;save('set');showMode();shut();drawPins();setWind();loadWx();views[$('nav .on').dataset.v]()});
showMode();drawLayers();drawPins();drawShapes();setWind();loadWx();
setInterval(()=>{setWind();if($('#v-sits').classList.contains('on'))drawSits()},6e4);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){setWind();loadWx()}});
if(!home&&/iPhone|iPad/.test(navigator.userAgent))sheet('Put Downwind on your Home Screen',`<p>Do this before you add pins. The Home Screen app keeps its own data, so pins you add here in Safari won't show there.</p><p>1. Tap <b>Share</b> in Safari.</p><p>2. Tap <b>Add to Home Screen</b>, then <b>Add</b>.</p><p>3. Open <b>Downwind</b> from your Home Screen.</p><div class="row"><button class="btn" data-close>Just look around</button></div>`);

/* updates: a new version downloads by itself; this only offers the reload, and never while they're in the middle of something */
let reg=null,newer=false,looked=0;
const busy=()=>saving||tracing||aiming||!$('#sheet').hidden||!!document.activeElement?.closest?.('input,textarea,select');
function updBar(){const b=$('#upd'),hide=!newer||busy();if(b.hidden!==hide){b.hidden=hide;map.invalidateSize()}}
const askVer=()=>navigator.serviceWorker?.controller?.postMessage('version');
async function look(){if(!reg||!navigator.onLine)return false;looked=Date.now();await reg.update();const w=reg.installing||reg.waiting;if(!w)return true;
  await new Promise(ok=>{const t=setTimeout(ok,30000),f=()=>{if(w.state==='activated'||w.state==='redundant'){clearTimeout(t);ok()}};w.addEventListener('statechange',f);f()});if(w.state!=='activated')throw Error('not in yet');newer=true;updBar();return true}
$('#upd').onclick=()=>{if(busy())return updBar();location.reload()};
async function checkNow(){
  const b=$('#ver-go');b.disabled=true;b.textContent='Checking';let t;
  try{const ok=await look();t=newer?null:ok?'You have the newest version.':navigator.onLine?'Updates are not available in this browser.':'You need signal to check.'}catch{t='Could not check. Try again with better signal.'}
  if(!$('#ver-go'))return;$('#ver-go').disabled=false;
  if(newer){$('#ver-go').textContent='Update now';$('#ver-go').onclick=()=>saving?toast('Still saving a map. Try again when it finishes.'):location.reload()}else{$('#ver-go').textContent='Check for update';toast(t)}
}
if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.version&&e.data.version!==VER){newer=true;updBar()}});
  navigator.serviceWorker.addEventListener('controllerchange',askVer);
  navigator.serviceWorker.register('sw.js').then(r=>{reg=r;askVer();look().catch(()=>{})}).catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){askVer();if(Date.now()-looked>6e4)look().catch(()=>{})}});
  setInterval(()=>{if(newer)updBar()},700);
}
