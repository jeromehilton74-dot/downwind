/* The wind bar, and the scent or duck shapes on the map */
import * as X from './lib.js';
import * as D from './duck.js';
import {$} from './ui.js';
import {S} from './store.js';
import {duck,spots} from './spots.js';
import {G,map} from './map.js';
import {wxAt} from './weather.js';

const pickT=()=>Math.floor(Date.now()/X.HOUR)*X.HOUR+(+$('#wb-hour').value)*X.HOUR;
export function setWind(){
  const n=+$('#wb-hour').value,t=pickT(),h=wxAt(t),d=new Date(t);
  $('#wb-time').textContent=(n?d.toLocaleDateString([],{weekday:'short'})+' '+d.toLocaleTimeString([],{hour:'numeric'}):'Now')+(h?`, ${Math.round(h.f)}°`:'');
  $('#wb-wind').textContent=h?`${X.dirName(h.dir)} ${Math.round(h.mph)}${h.gust>h.mph+3?` gust ${Math.round(h.gust)}`:' mph'}`:S.wxErr?'No forecast':'Loading wind';
  $('#wb-arrow').style.transform=`rotate(${h?h.dir:0}deg)`;$('#wb-arrow').style.opacity=h?1:.25;drawScent();
}
$('#wb-hour').oninput=setWind;
const VC={good:'#9fd06a',mid:'#f0c14b',bad:'#ff7b63',na:'#8ecbe6'};
export function drawScent(){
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
