/* Deer: the hunt log */
import * as X from './lib.js';
import {hear} from './hear.js';
import {$,$$,bars,esc,sheet,shut,toast,wd} from './ui.js';
import {S,put,save,uid} from './store.js';
import {isD,modeSw,pname,spots} from './spots.js';
import {windows,wxPoint} from './weather.js';

export function deerLog(){
  const l=S.log.filter(e=>!isD(e)).sort((a,b)=>b.date.localeCompare(a.date)||(b.when>a.when?1:-1)),nm=e=>{const p=S.pins.find(p=>p.id===e.pin);return p?pname(p):e.spot||'Spot not set'},seen=e=>(e.does||0)+(e.bucks||0)+(e.other||0),told=e=>e.does!=null||e.bucks!=null||e.other!=null,cl=l.filter(told);
  const by=f=>{const m={};for(const e of cl){const k=f(e);if(k==null)continue;(m[k]??=[0,0]);m[k][0]++;m[k][1]+=seen(e)}return Object.entries(m).map(([k,[n,d]])=>({k,n,a:d/n})).sort((a,b)=>b.a-a.a)};
  const d=cl.reduce((a,e)=>a+seen(e),0),say=e=>{const o=[];if(e.bucks!=null)o.push(`${e.bucks} ${e.bucks===1?'buck':'bucks'}`);if(e.does!=null)o.push(`${e.does} ${e.does===1?'doe':'does'}`);if(e.other)o.push(`${e.other} more deer`);return o.join(', ')||'Deer count not set'};
  $('#v-log').innerHTML=`${modeSw()}<h1>${l.length?`${d} deer in ${l.length} ${l.length===1?'sit':'sits'}`:'Hunt log'}</h1><p class="dim">${l.length?`${l.filter(e=>e.took).length} taken`:'Log each sit, even the empty ones. After a few, this shows which spots and winds pay off on your land.'}</p>
  <label for="lg-say">What happened?</label><textarea id="lg-say" maxlength="2000" placeholder="Sat the creek stand this morning, saw two does and a small buck">${esc(S.draft||'')}</textarea>
  <p class="dim sm">Tap the box, then the mic on your keyboard, and just say it. You check it before it saves.</p>
  <div class="row" style="margin-top:10px"><button class="btn hot" id="lg-hear">Fill in my log</button><button class="btn" id="lg-new">By hand</button></div>
  ${l.length>1?`<h2>Deer per sit, by spot</h2>${bars(by(e=>nm(e)==='Spot not set'?null:nm(e)))}${l.some(e=>e.wx)?`<h2>Deer per sit, by wind</h2>${bars(by(e=>e.wx?X.dirName(e.wx.dir)+' wind':null))}`:''}`:''}
  ${cl.filter(e=>e.stir!=null).length>1?`<h2>Is Stir right on your land?</h2>${bars([['Stir under 55',0,55],['55 to 64',55,65],['65 and up',65,101]].map(([k,a,b])=>{const g=cl.filter(e=>e.stir!=null&&e.stir>=a&&e.stir<b);return g.length&&{k,n:g.length,a:g.reduce((s,e)=>s+seen(e),0)/g.length}}).filter(Boolean))}<p class="dim sm">Deer seen per sit at each score. If it works here, the bars grow as you go down. Give it 20 sits or so.</p>`:''}
  ${l.length?'<h2>Sits</h2>':''}${l.map(e=>`<button class="ent" data-e="${esc(e.id)}"><b>${esc(nm(e))}</b>${e.took?' <span class="good">took one</span>':''}<br><span class="dim">${wd(X.fromIso(e.date))}, ${e.when==='am'?'morning':'evening'}${e.wx?`, ${X.dirName(e.wx.dir)} ${Math.round(e.wx.mph)} mph, ${Math.round(e.wx.f)}°`:''}${e.stir!=null?`, Stir ${X.five(e.stir)}`:''}</span><br>${say(e)}${e.notes?`<br><span class="dim">${esc(e.notes)}</span>`:''}</button>`).join('')}`;
  $('#lg-say').oninput=e=>{S.draft=e.target.value;put('draft',S.draft).catch(()=>{})};
  $('#lg-hear').onclick=()=>{const t=$('#lg-say').value.trim();if(!t)return toast('Say or type what happened first.');$('#lg-say').blur();const h=hear(t,spots());logSheet({...h,pin:h.pin||'',date:h.date?X.iso(h.date):'',when:h.when||'',said:true})};
  $('#lg-new').onclick=()=>logSheet({});$$('.ent').forEach(b=>b.onclick=()=>logSheet(S.log.find(e=>e.id===b.dataset.e)));
}
export function logSheet(e){
  const fresh=!e.id,n=new Date(),d={id:uid(),pin:spots()[0]?.id||'',spot:'',date:X.iso(n),when:n.getHours()<12?'am':'pm',does:0,bucks:0,other:0,took:false,notes:'',wx:null,...e},said=d.said,ask=d.ask||[];delete d.said;delete d.ask;if(e.id)d.id=e.id;d.other??=e.id?0:null;const n0=v=>v==null?'?':v;
  const o=spots().map(p=>`<option value="${esc(p.id)}" ${p.id===d.pin?'selected':''}>${esc(pname(p))}</option>`).join('');
  sheet(said?'Check this':fresh?'Log a sit':'Edit sit',`${said?ask.length?`<div class="tip" style="background:var(--bg)"><b class="mid">I left these blank</b><br>${ask.map(esc).join('<br>')}</div>`:'<p class="dim">Fix anything I got wrong, then save.</p>':''}<label for="l-pin">Spot</label><select id="l-pin">${o}<option value="" ${S.pins.some(p=>p.id===d.pin)?'':'selected'}>${esc(d.spot||(said?'Pick a spot':'Somewhere else'))}</option></select>
  <div class="two"><div><label for="l-date">Date</label><input id="l-date" type="date" value="${d.date}" max="${X.iso(n)}"></div><div><label for="l-when">Sit</label><select id="l-when">${d.when?'':'<option value="" selected>Pick one</option>'}<option value="am" ${d.when==='am'?'selected':''}>Morning</option><option value="pm" ${d.when==='pm'?'selected':''}>Evening</option></select></div>
  ${['bucks','does','other'].map(k=>`<div><label>${{bucks:'Bucks seen',does:'Does seen',other:'Other deer'}[k]}</label><div class="step"><button data-s="${k}" data-n="-1" aria-label="One less">−</button><output id="o-${k}">${n0(d[k])}</output><button data-s="${k}" data-n="1" aria-label="One more">+</button></div></div>`).join('')}</div>
  <button class="opt ${d.took?'on':''}" id="l-took" aria-pressed="${d.took}"><span>Took a deer</span><i></i></button><p class="dim sm" id="l-chk" ${d.took?'':'hidden'}>Report it to the Wildlife Department within 24 hours of leaving the hunt area.</p>
  <label for="l-notes">Notes</label><textarea id="l-notes" maxlength="2000">${esc(d.notes)}</textarea>
  <div class="row">${fresh?'':'<button class="btn del" id="l-del">Delete</button>'}<button class="btn hot" id="l-ok">Save</button></div>`);
  $$('[data-s]').forEach(b=>b.onclick=()=>{const k=b.dataset.s;d[k]=Math.max(0,(d[k]||0)+ +b.dataset.n);$('#o-'+k).textContent=d[k]});
  $('#l-took').onclick=x=>{d.took=!d.took;x.currentTarget.classList.toggle('on',d.took);x.currentTarget.setAttribute('aria-pressed',d.took);$('#l-chk').hidden=!d.took};
  $('#l-ok').onclick=async()=>{
    if(!$('#l-date').value||!$('#l-when').value)return toast(!$('#l-date').value?'Pick the day first.':'Pick morning or evening first.');
    const was=d.date+d.when;d.pin=$('#l-pin').value;const p=S.pins.find(p=>p.id===d.pin);if(p)d.spot=pname(p);d.date=$('#l-date').value||d.date;d.when=$('#l-when').value;d.notes=$('#l-notes').value.trim();
    if(!d.wx||d.stir==null||was!==d.date+d.when){const ll=wxPoint().map(Number),w=windows(X.fromIso(d.date),ll)[d.when],hs=S.wx?X.hoursIn(S.wx.h,...w):[];d.wx=hs.length?{dir:X.meanDir(hs),mph:hs.reduce((a,h)=>a+h.mph,0)/hs.length,f:hs.reduce((a,h)=>a+h.f,0)/hs.length}:null;d.stir=X.stirOver(...w,...ll,S.wx?.h)}
    S.log=[...S.log.filter(q=>q.id!==d.id),d];await save('log');if(said){S.draft='';put('draft','').catch(()=>{})}shut();deerLog();toast('Logged');
  };
  if($('#l-del'))$('#l-del').onclick=async()=>{S.log=S.log.filter(q=>q.id!==d.id);await save('log');shut();deerLog()};
}
