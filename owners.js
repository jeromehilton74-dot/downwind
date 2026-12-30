/* Property lines and owner names, viewed live and never saved */
import {S} from './store.js';
import {G,map} from './map.js';

/* property lines and owner names: a picture from the state's public map service, viewed live and never saved */
let ownT,ownPic=null,ownN=0;
export function drawOwners(){clearTimeout(ownT);ownT=setTimeout(()=>{
  const z=map.getZoom(),me=++ownN,clear=()=>{G.owners.clearLayers();ownPic=null};
  if(!S.set.owners||z<14||!navigator.onLine)return clear();
  const m=map.getSize(),k=Math.min(2,devicePixelRatio||1),b=map.getBounds(),c=map.options.crs,sw=c.project(b.getSouthWest()),ne=c.project(b.getNorthEast());
  const u='https://okmaps.org/geoserver/wms?'+new URLSearchParams({SERVICE:'WMS',VERSION:'1.1.1',REQUEST:'GetMap',LAYERS:'ogi_wms:Statewide_Parcels',STYLES:'',SRS:'EPSG:900913',BBOX:[sw.x,sw.y,ne.x,ne.y].map(v=>v.toFixed(2)).join(),WIDTH:Math.round(m.x*k),HEIGHT:Math.round(m.y*k),FORMAT:'image/png',TRANSPARENT:'TRUE',FORMAT_OPTIONS:`dpi:${Math.round(90*k)}`});
  const pic=L.imageOverlay(u,b,{zIndex:5,opacity:0,interactive:false,attribution:'OKMaps'});
  pic.on('load',()=>{if(me!==ownN){G.owners.removeLayer(pic);return}if(ownPic)G.owners.removeLayer(ownPic);ownPic=pic;pic.setOpacity(1)}).on('error',()=>G.owners.removeLayer(pic));
  G.owners.addLayer(pic);
},500)}
addEventListener('online',()=>drawOwners());
