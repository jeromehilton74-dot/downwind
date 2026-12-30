/* The map itself, the groups drawn on it and the aiming ring */
import {$} from './ui.js';
import {live} from './store.js';
import {LY} from './tiles.js';

export const HOME=[35.5,-97.5]; // middle of Oklahoma until they find themselves
export const map=L.map('map',{zoomControl:false,maxZoom:20,minZoom:5,tap:false}).setView(HOME,7);
map.attributionControl.setPrefix('');
LY.close.on('loading',()=>{$('#busy').hidden=live.saving}).on('load',()=>{$('#busy').hidden=true});
export const G={lines:L.layerGroup(),quarters:L.layerGroup().addTo(map),owners:L.layerGroup(),shapes:L.layerGroup().addTo(map),scent:L.layerGroup().addTo(map),pins:L.layerGroup().addTo(map),me:L.layerGroup().addTo(map),trace:L.layerGroup().addTo(map)};
map.on('zoomend',()=>{if(map.getZoom()<17)$('#busy').hidden=true});
export const flip=(l,on)=>{if(on&&!map.hasLayer(l))map.addLayer(l);if(!on&&map.hasLayer(l))map.removeLayer(l)};
export const setAim=v=>{live.aiming=v;$('#aim').hidden=$('#b-cancel').hidden=!v;$('#b-add').lastChild.textContent=v?'Drop it here':'Add pin'};
