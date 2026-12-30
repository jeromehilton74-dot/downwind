/* Deer: the Sits tab */
import * as X from './lib.js';
import {$,arrow,esc,hr,sheet,tm,wd} from './ui.js';
import {S} from './store.js';
import {modeSw,pname,spots} from './spots.js';
import {loadWx,windows,wxPoint} from './weather.js';

const LV={good:'Good',mid:'Fair',bad:'Poor'};
const span=(a,b)=>{const f=t=>{const d=new Date(Math.round(t/18e5)*18e5);return d.toLocaleTimeString([],d.getMinutes()?{hour:'numeric',minute:'2-digit'}:{hour:'numeric'})},p=f(a),q=f(b);return p.slice(-2)===q.slice(-2)?p.replace(/\s?[AP]M$/i,'')+' to '+q:p+' to '+q};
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
export function drawDeer(){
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
