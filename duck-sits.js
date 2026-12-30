/* Ducks: the Sits tab */
import * as X from './lib.js';
import * as D from './duck.js';
import {$,arrow,day0,esc,hr,sheet,spanX,tm,wd} from './ui.js';
import {S} from './store.js';
import {modeSw,pname,spots} from './spots.js';
import {loadWx,windows,wxPoint} from './weather.js';

const near10=v=>v>=6.5?'good':v>=4.5?'mid':'dim';
const setup=(dir,mph)=>mph<4?'Light wind, so ducks can come from any side.':`Set up on the ${X.dirName(dir)} side with the wind at your back. Ducks should come from the ${X.dirName(D.fromSide(dir))}.`;
const ICE={skim:'Small ponds could skim over with ice by morning.',lock:'Small ponds could freeze up. Look for moving or deeper water.'};
const best=hs=>spots().filter(p=>p.face?.length).map(p=>{const v=hs.map(h=>D.duckVerdict(h,p.face)),k=v.reduce((a,x)=>a+({good:2,mid:1}[x]||0),0)/(2*Math.max(1,v.length));return {p,k,v}}).sort((a,b)=>b.k-a.k);
export function drawDucks(){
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
