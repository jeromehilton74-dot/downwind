/* Section, quarter and 40-acre lines, and snapping a tap to their corners */
import * as X from './lib.js';
import {esc} from './ui.js';
import {S,get,live,put} from './store.js';
import {G,map} from './map.js';

/* section lines */
export const secs=new Map();
let lineT;
export async function sections(x,y,z=13){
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
export async function quarters(x,y,z=13){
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
export const near13=b=>{const q=[];for(let x=X.z2x(b.getWest(),13);x<=X.z2x(b.getEast(),13);x++)for(let y=X.z2y(b.getNorth(),13);y<=X.z2y(b.getSouth(),13);y++)q.push([x,y]);return q};
let quarT;
const quarOn=()=>(S.set.quarters||live.tracing)&&map.getZoom()>=15;
export function drawQuarters(){clearTimeout(quarT);quarT=setTimeout(async()=>{
  if(!quarOn()){G.quarters.clearLayers();return}
  await Promise.allSettled(near13(map.getBounds()).map(c=>quarters(...c)));
  if(!quarOn())return;G.quarters.clearLayers();const b=map.getBounds();
  for(const q of qqs.values()){const p=L.polygon(q.pts,{color:'#ffe27a',weight:1,opacity:.7,dashArray:'3 5',fill:false,interactive:false});if(p.getBounds().intersects(b))G.quarters.addLayer(p)}
},250)}
/* a tap close to a survey corner, or a corner of land already drawn, lands on it */
export function snap(ll){
  if(map.getZoom()<15)return [ll.lat,ll.lng];
  const at=map.latLngToContainerPoint(ll);let best=20,hit=null;
  const lists=[...S.shapes.map(s=>s.pts),...[...qqs.values()].map(q=>q.pts),...[...secs.values()].map(q=>q.pts)],b=map.getBounds().pad(.1);
  for(const l of lists)for(const p of l){if(!b.contains(p))continue;const d=at.distanceTo(map.latLngToContainerPoint(p));if(d<best){best=d;hit=p}}
  return hit?[hit[0],hit[1]]:[ll.lat,ll.lng];
}
export function drawLines(){drawQuarters();clearTimeout(lineT);lineT=setTimeout(async()=>{
  if(!S.set.lines||map.getZoom()<13){G.lines.clearLayers();return}
  const b=map.getBounds(),x0=X.z2x(b.getWest(),13),x1=X.z2x(b.getEast(),13),y0=X.z2y(b.getNorth(),13),y1=X.z2y(b.getSouth(),13),q=[];
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)q.push(sections(x,y));
  await Promise.allSettled(q);
  if(!S.set.lines||map.getZoom()<13)return;
  G.lines.clearLayers();
  for(const s of secs.values()){const p=L.polygon(s.pts,{color:'#ffe27a',weight:1.6,opacity:.85,fill:false,interactive:false});if(!p.getBounds().intersects(map.getBounds()))continue;G.lines.addLayer(p);
    G.lines.addLayer(L.marker(p.getBounds().getCenter(),{interactive:false,keyboard:false,icon:L.divIcon({className:'seclab',html:esc(s.n)})}))}
},250)}
export const inside=(ll,p)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((a>ll.lat)!==(c>ll.lat)&&ll.lng<(d-b)*(ll.lat-a)/(c-a)+b)r=!r}return r};
