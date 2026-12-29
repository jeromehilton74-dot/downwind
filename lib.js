// Pure logic: no page, no network. Tested in test/lib.test.mjs
import * as Sun from './vendor/suncalc.js';
export const DIRS=['N','NE','E','SE','S','SW','W','NW'];
export const dirName=d=>DIRS[Math.round((((d%360)+360)%360)/45)%8];
export const angle=(a,b)=>{const x=Math.abs(((a-b)%360+360)%360);return x>180?360-x:x};
export const HOUR=36e5;

export function sunFor(day,lat,lng){           // day: any Date on that local day
  const noon=new Date(day.getFullYear(),day.getMonth(),day.getDate(),12);
  const t=Sun.getTimes(noon,lat,lng);
  return {rise:t.sunrise,set:t.sunset,first:new Date(+t.sunrise-HOUR/2),last:new Date(+t.sunset+HOUR/2)};
}
export function moonFor(day,lat,lng){
  const noon=new Date(day.getFullYear(),day.getMonth(),day.getDate(),12);
  const i=Sun.getMoonIllumination(noon),t=Sun.getMoonTimes(noon,lat,lng);
  const p=i.phase,n=p<.03||p>.97?'New moon':p<.22?'Waxing crescent':p<.28?'First quarter':p<.47?'Waxing gibbous':p<.53?'Full moon':p<.72?'Waning gibbous':p<.78?'Last quarter':'Waning crescent';
  return {name:n,lit:Math.round(i.fraction*100),rise:t.rise,set:t.set};
}

// National Weather Service grid data -> {epochHour:{dir,mph,gust,f,pop,sky}}
export function parseGrid(p){
  const out={};
  const put=(key,src,conv)=>{for(const v of src?.values||[]){
    if(v.value==null)continue;
    const [s,d]=v.validTime.split('/');
    const m=/^P(?:(\d+)D)?(?:T(?:(\d+)H)?)?/.exec(d)||[];
    const n=(+m[1]||0)*24+(+m[2]||0)||1,t0=Math.floor(Date.parse(s)/HOUR);
    for(let i=0;i<n;i++)(out[t0+i]??={})[key]=conv(v.value);
  }};
  const kmh=u=>/m_s/.test(u||'')?v=>v*2.23694:v=>v*.621371;
  put('dir',p.windDirection,v=>v);
  put('mph',p.windSpeed,kmh(p.windSpeed?.uom));
  put('gust',p.windGust,kmh(p.windGust?.uom));
  put('f',p.temperature,v=>v*9/5+32);
  put('pop',p.probabilityOfPrecipitation,v=>v);
  put('sky',p.skyCover,v=>v);
  return out;
}

// Scent goes where the wind goes: straight away from where it blows from.
export function hourVerdict(h,deer){
  if(!h||h.dir==null)return 'na';
  if(!deer?.length)return 'na';
  const scent=(h.dir+180)%360;
  const near=Math.min(...deer.map(d=>angle(scent,DIRS.indexOf(d)*45)));
  if(near<50)return 'bad';
  if(near<75||(h.mph??0)<4)return 'mid';
  return 'good';
}
export const goodWinds=deer=>DIRS.filter((_,i)=>hourVerdict({dir:i*45,mph:8},deer)==='good');

export function hoursIn(wx,a,b){
  const r=[];for(let t=Math.floor(+a/HOUR);t*HOUR<+b;t++)if(wx[t]?.dir!=null)r.push({t:t*HOUR,...wx[t]});
  return r;
}
export function meanDir(hs){
  let x=0,y=0;for(const h of hs){const w=Math.max(h.mph||1,1),r=h.dir*Math.PI/180;x+=w*Math.sin(r);y+=w*Math.cos(r)}
  return (Math.atan2(x,y)*180/Math.PI+360)%360;
}
export function rankStands(hs,stands){
  const v={good:2,mid:1,bad:0};
  return stands.filter(s=>s.deer?.length).map(s=>{
    const hv=hs.map(h=>hourVerdict(h,s.deer)),k=hv.reduce((a,x)=>a+(v[x]??0),0)/(2*Math.max(hv.length,1));
    return {s,hv,k,level:hv.includes('bad')?(k>=.6?'mid':'bad'):k>=.75?'good':'mid'};
  }).sort((a,b)=>b.k-a.k);
}
export function rateSit(hs,ranked){
  if(!hs.length)return null;
  const mph=hs.reduce((a,h)=>a+(h.mph||0),0)/hs.length,gust=Math.max(...hs.map(h=>h.gust??h.mph??0)),pop=Math.max(...hs.map(h=>h.pop||0));
  const why=[];let lvl=0;const hit=(n,s)=>{lvl=Math.max(lvl,n);why.push(s)};
  if(gust>=35)hit(2,`gusts to ${Math.round(gust)}, stay out of tree stands`);else if(gust>=25)hit(1,`gusts to ${Math.round(gust)}`);
  if(pop>=70)hit(2,`${Math.round(pop)}% chance of rain`);else if(pop>=40)hit(1,`${Math.round(pop)}% chance of rain`);
  if(mph<4)hit(1,'light wind, scent can swirl');
  if(ranked.length&&ranked[0].level==='bad')hit(2,'wrong wind for every spot');
  return {level:['good','mid','bad'][lvl],why,mph,gust,pop,dir:meanDir(hs),f0:hs[0].f,f1:hs.at(-1).f};
}

/* Stir: an estimate of how many deer in 100 are up and moving in an hour of legal light.
   Base rates and temperature curves: Goethlich, Auburn University thesis (collared deer, South Carolina):
   active 65% around sunrise, 78% around sunset, 26% midday; breeding 57%, before it 47%, after it 52%.
   Midday activity climbs as it gets colder. Evening activity drops off in heat.
   Webb and others 2010 (32 collared deer in Oklahoma): dawn and dusk rule, bucks move about 20% more in the rut,
   moon does nothing, weather does little. Peak breeding near Nov 15: Oklahoma Wildlife Department.
   Left out on purpose because studies disagree or found nothing: moon, pressure, rain, wind, size of a cold front. */
const lg=p=>Math.log(p/(1-p)),un=x=>1/(1+Math.exp(-x)),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function rutAdj(d){
  const y=d.getMonth()<6?d.getFullYear()-1:d.getFullYear(),n=(d-new Date(y,10,15,12))/864e5; // days from Nov 15
  if(d.getMonth()>=1&&d.getMonth()<8)return 0;
  const pts=[[-21,-.2],[-7,.2],[7,.2],[20,0]];
  if(n<=-21)return -.2;if(n>=20)return 0;
  for(let i=1;i<pts.length;i++)if(n<=pts[i][0]){const [a,u]=pts[i-1],[b,v]=pts[i];return u+(v-u)*(n-a)/(b-a)}
}
const lap=(a,b,c,d)=>Math.max(0,Math.min(b,d)-Math.max(a,c));
export function stirAt(a,b,sun,f){             // a..b in ms, f in Fahrenheit or null
  const w=1.5*HOUR,len=b-a,m=lap(a,b,+sun.rise-w,+sun.rise+w)/len,e=lap(a,b,+sun.set-w,+sun.set+w)/len,day=Math.max(0,1-m-e);
  const c=f==null?null:clamp((f-32)*5/9,-5,32),hot=c==null?0:-.1*Math.max(0,c-21),cold=c==null?0:.05*(20-c),r=rutAdj(new Date(a));
  return 100*(m*un(lg(.65)+hot+r)+e*un(lg(.78)+hot+r)+day*un(lg(.26)+cold+r));
}
export const five=v=>Math.round(v/5)*5;
export function stirDay(day,lat,lng,wx){       // one entry per clock hour of legal light
  const sun=sunFor(day,lat,lng),r=[];
  for(let t=Math.floor(+sun.first/HOUR)*HOUR;t<+sun.last;t+=HOUR){
    const a=Math.max(t,+sun.first),b=Math.min(t+HOUR,+sun.last);if(b-a<10*6e4)continue;
    r.push({t,a,b,v:stirAt(a,b,sun,wx?.[t/HOUR]?.f),h:wx?.[t/HOUR]});
  }
  return r;
}
export function bestRuns(hs){                  // best stretch before noon and after
  const out=[];
  for(const half of [hs.filter(h=>new Date(h.t).getHours()<12),hs.filter(h=>new Date(h.t).getHours()>=12)]){
    if(!half.length)continue;const mx=Math.max(...half.map(h=>h.v)),i=half.findIndex(h=>h.v===mx);let a=i,b=i;
    while(a>0&&half[a-1].v>=mx-6)a--;while(b<half.length-1&&half[b+1].v>=mx-6)b++;
    out.push({a:half[a].a,b:half[b].b,v:mx});
  }
  return out.sort((x,y)=>y.v-x.v);
}
export function stirOver(a,b,lat,lng,wx){      // average over a sit
  const hs=stirDay(new Date(a),lat,lng,wx).filter(h=>lap(h.a,h.b,+a,+b)>0);let s=0,n=0;
  for(const h of hs){const w=lap(h.a,h.b,+a,+b);s+=h.v*w;n+=w}
  return n?s/n:null;
}
export function colder(day,lat,lng,wx){        // degrees colder than the day before, daylight average
  const avg=d=>{const v=stirDay(d,lat,lng,wx).map(h=>h.h?.f).filter(f=>f!=null);return v.length>=6?v.reduce((a,b)=>a+b)/v.length:null};
  const a=avg(new Date(day.getFullYear(),day.getMonth(),day.getDate()-1,12)),b=avg(day);return a==null||b==null?null:a-b;
}

// "OK170090N0060E0" -> {t:'9N',r:'6E'}
export function township(id){
  const m=/^[A-Z]{2}\d{2}(\d{3})\d([NS])(\d{3})\d([EW])/.exec(id||'');
  return m&&{t:+m[1]+m[2],r:+m[3]+m[4]};
}
const R=6371008.8,rad=Math.PI/180;
export function dist(a,b){
  const dy=(b[0]-a[0])*rad,dx=(b[1]-a[1])*rad,h=Math.sin(dy/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin(dx/2)**2;
  return 2*R*Math.asin(Math.sqrt(h));
}
export function acres(p){
  if(p.length<3)return 0;
  const k=Math.cos(p.reduce((s,q)=>s+q[0],0)/p.length*rad);let s=0;
  p.forEach((a,i)=>{const b=p[(i+1)%p.length];s+=(a[1]*b[0]-b[1]*a[0])*k});
  return Math.abs(s)/2*(rad*R)**2/4046.856;
}
export const feetText=m=>{const y=m*1.09361;return y<880?`${Math.round(y)} yd`:`${(m/1609.344).toFixed(2)} mi`};
export function move(ll,brg,m){return [ll[0]+m*Math.cos(brg*rad)/R/rad,ll[1]+m*Math.sin(brg*rad)/R/rad/Math.cos(ll[0]*rad)]}

export const z2x=(lng,z)=>Math.floor((lng+180)/360*2**z);
export const z2y=(lat,z)=>Math.floor((1-Math.asinh(Math.tan(lat*rad))/Math.PI)/2*2**z);
export function tileBox(z,x,y){const w=20037508.342789244,s=2*w/2**z;return [x*s-w,w-(y+1)*s,(x+1)*s-w,w-y*s]}
export function tileLL(z,x,y){const n=2**z;return [Math.atan(Math.sinh(Math.PI*(1-2*y/n)))/rad,x/n*360-180]}

// Wildlife Department, 2026-27 deer page, read Dec 28, 2026.
export const SEASONS={checked:'December 28, 2026',url:'https://www.wildlifedepartment.com/hunting/regs/deer-big-game-season',list:[
  {n:'Archery',a:'2026-10-01',b:'2027-01-15',d:'Six deer combined, no more than two antlered'},
  {n:'Youth gun',a:'2026-10-16',b:'2026-10-18',d:'Two deer, no more than one antlered',gun:1},
  {n:'Muzzleloader',a:'2026-10-24',b:'2026-11-01',d:'Four deer, no more than one antlered',gun:1},
  {n:'Gun',a:'2026-11-21',b:'2026-12-06',d:'Four deer, no more than one antlered',gun:1},
  {n:'Holiday antlerless gun',a:'2026-12-18',b:'2026-12-31',d:'Two antlerless, on top of the six',gun:1}]};
export const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const fromIso=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
export function seasonState(today){const t=iso(today);return SEASONS.list.map(s=>({...s,state:t<s.a?'next':t>s.b?'past':'open',left:Math.round((fromIso(s.b)-fromIso(t))/864e5)}))}

export function cleanBackup(j){
  if(!j||j.app!=='downwind')throw Error('That file is not a Downwind backup.');
  const str=(v,n)=>String(v??'').slice(0,n),num=v=>Number.isFinite(+v)?+v:0,some=v=>v==null?null:num(v),ok=(a,b)=>Math.abs(a)<=90&&Math.abs(b)<=180;
  const arr=v=>Array.isArray(v)?v:[],day=v=>/^\d{4}-\d\d-\d\d$/.test(v)?v:null;
  return {
    pins:arr(j.pins).filter(p=>ok(+p.lat,+p.lng)).map(p=>({id:str(p.id,40),type:str(p.type,20),name:str(p.name,60),notes:str(p.notes,2000),lat:+p.lat,lng:+p.lng,deer:arr(p.deer).filter(d=>DIRS.includes(d)),...(p.g==='duck'?{g:'duck',face:arr(p.face).filter(d=>DIRS.includes(d))}:{})})),
    shapes:arr(j.shapes).map(s=>({id:str(s.id,40),name:str(s.name,60),kind:s.kind==='line'?'line':'land',pts:arr(s.pts).filter(q=>Array.isArray(q)&&ok(+q[0],+q[1])).map(q=>[+q[0],+q[1]])})).filter(s=>s.pts.length>1),
    log:arr(j.log).filter(e=>day(e.date)).map(e=>e.g==='duck'?{id:str(e.id,40),g:'duck',pin:str(e.pin,40),spot:str(e.spot,60),date:e.date,when:e.when==='pm'?'pm':'am',birds:e.birds&&typeof e.birds==='object'?Object.fromEntries(Object.entries(e.birds).filter(([k,n])=>/^[a-zA-Z]{2,6}$/.test(k)&&Number.isInteger(n)&&n>0&&n<1000)):null,seen:some(e.seen),notes:str(e.notes,2000),wx:e.wx?{dir:num(e.wx.dir),mph:num(e.wx.mph),f:num(e.wx.f)}:null,fly:some(e.fly)}:({id:str(e.id,40),pin:str(e.pin,40),spot:str(e.spot,60),date:e.date,when:e.when==='pm'?'pm':'am',does:some(e.does),bucks:some(e.bucks),other:some(e.other),took:!!e.took,notes:str(e.notes,2000),wx:e.wx?{dir:num(e.wx.dir),mph:num(e.wx.mph),f:num(e.wx.f)}:null,stir:e.stir==null?null:num(e.stir)}))
  };
}

/* a land file: {app:'downwind',type:'land',land:[{name,kind,pts:[[lat,lng]]}]}, or plain GeoJSON shapes */
export const isLand=j=>!!j&&((j.app==='downwind'&&j.type==='land')||j.type==='FeatureCollection'||j.type==='Feature');
export function cleanLand(j){
  if(j?.app==='downwind'&&j.type!=='land')throw Error('That is a backup, not a land file. Use Restore a backup.');
  if(!isLand(j))throw Error('That is not a land file.');
  const ok=q=>Array.isArray(q)&&Number.isFinite(q[0])&&Number.isFinite(q[1])&&Math.abs(q[0])<=90&&Math.abs(q[1])<=180,flip=r=>r.map(c=>[c[1],c[0]]);let l;
  if(j.app)l=Array.isArray(j.land)?j.land:[];
  else l=(j.features||[j]).flatMap(f=>{const g=f.geometry||{},n=f.properties?.name;return g.type==='Polygon'?[{name:n,pts:flip(g.coordinates[0])}]:g.type==='MultiPolygon'?g.coordinates.map(c=>({name:n,pts:flip(c[0])})):g.type==='LineString'?[{name:n,kind:'line',pts:flip(g.coordinates)}]:[]});
  l=l.slice(0,50).map(s=>{let pts=(Array.isArray(s.pts)?s.pts:[]).filter(ok).slice(0,5000).map(q=>[q[0],q[1]]);const kind=s.kind==='line'?'line':'land',a=pts[0],z=pts.at(-1);if(kind==='land'&&pts.length>3&&a[0]===z[0]&&a[1]===z[1])pts=pts.slice(0,-1);return {name:String(s.name||'Our land').slice(0,60),kind,pts}}).filter(s=>s.pts.length>(s.kind==='line'?1:2));
  if(!l.length)throw Error('That file has no land lines in it.');return l;
}
