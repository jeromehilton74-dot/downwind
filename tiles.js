/* Map pictures: where each one comes from, and the kept copies for no signal */
import * as X from './lib.js';
import {get} from './store.js';

const N='https://basemap.nationalmap.gov/arcgis/rest/services/';
const SRC={
 air:(z,x,y)=>`${N}USGSImageryOnly/MapServer/tile/${z}/${y}/${x}`,
 topo:(z,x,y)=>`${N}USGSTopo/MapServer/tile/${z}/${y}/${x}`,
 creeks:(z,x,y)=>`${N}USGSHydroCached/MapServer/tile/${z}/${y}/${x}`,
 close:(z,x,y)=>`https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?bbox=${X.tileBox(z,x,y)}&bboxSR=3857&imageSR=3857&size=1024,1024&format=jpg&f=image`,
 contours:(z,x,y)=>`https://carto.nationalmap.gov/arcgis/rest/services/contours/MapServer/export?bbox=${X.tileBox(z,x,y)}&bboxSR=3857&imageSR=3857&size=512,512&dpi=192&format=png32&transparent=true&f=image`};
export async function getTile(k,z,x,y,sig){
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
export const LY={air:lay('air',{zIndex:1}),topo:lay('topo',{zIndex:1}),close:lay('close',{zIndex:2,minZoom:17,minNativeZoom:16}),contours:lay('contours',{zIndex:3,minZoom:14}),creeks:lay('creeks',{zIndex:4,minZoom:12})};
