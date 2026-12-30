/* The forecast from the National Weather Service, and the hours of each hunt */
import * as X from './lib.js';
import * as D from './duck.js';
import {S,put} from './store.js';
import {SPOT,duck,spots} from './spots.js';
import {HOME} from './map.js';

export const wxPoint=()=>{const m=spots(),s=m.length?m:S.pins.filter(SPOT),c=s.length?[s.reduce((a,p)=>a+p.lat,0)/s.length,s.reduce((a,p)=>a+p.lng,0)/s.length]:S.view||HOME,had=S.wx?.k?.split(',');
  if(s.length&&had?.length===2&&X.dist(c,had.map(Number))<8000)return had; // deer and duck spots on the same land share one forecast
  return c.slice(0,2).map(v=>String(+v.toFixed(2)))};
let wxBusy=null,after=()=>{};
export const onForecast=f=>{after=f}; // app.js says what to redraw
export function loadWx(force){return wxBusy??=(async()=>{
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
})().finally(()=>{wxBusy=null;after()})}
const HOUR45=45*6e4;
export const wxAt=t=>S.wx?.h?.[Math.floor(t/X.HOUR)];
export function windows(day,ll){const s=duck()?D.duckLight(day,...ll):X.sunFor(day,...ll);return {s,am:[s.first,new Date(+s.rise+3*X.HOUR)],pm:[new Date(+s.set-3*X.HOUR),s.last]}}
