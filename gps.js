/* Where you are */
import {$,toast} from './ui.js';
import {live} from './store.js';
import {G,map} from './map.js';
import {loadWx} from './weather.js';

/* gps */
let watch=null;
$('#b-gps').onclick=()=>{
  if(!navigator.geolocation)return toast('This browser has no location.');
  if(watch!=null){if(live.here)map.setView(live.here,Math.max(map.getZoom(),16));return}
  toast('Finding you');let first=true;$('#b-gps').classList.add('on');
  watch=navigator.geolocation.watchPosition(p=>{live.here=[p.coords.latitude,p.coords.longitude];G.me.clearLayers();
    L.circle(live.here,{radius:p.coords.accuracy,color:'#2f8fff',weight:1,fillOpacity:.08,interactive:false}).addTo(G.me);L.marker(live.here,{interactive:false,keyboard:false,icon:L.divIcon({className:'me',iconSize:[18,18]})}).addTo(G.me);
    if(first){first=false;$('#toast').hidden=true;map.setView(live.here,Math.max(map.getZoom(),16));loadWx()}},
  e=>{navigator.geolocation.clearWatch(watch);watch=null;$('#b-gps').classList.remove('on');toast(e.code===1?'Location is off for this app. Turn it on in iPhone Settings, Privacy, Location Services, Safari Websites.':'No GPS fix yet. Try again in the open.',6000)},{enableHighAccuracy:true,maximumAge:5000,timeout:30000});
};
