/* Ducks: the hunt log, counted against the day's limit */
import * as X from './lib.js';
import * as D from './duck.js';
import {$,$$,bars,esc,sheet,shut,toast,wd} from './ui.js';
import {S,put,save,uid} from './store.js';
import {isD,modeSw,pname,spots,typ} from './spots.js';
import {windows,wxPoint} from './weather.js';

function limitBox(birds,date,ll){
  const st=D.duckSeason(date,D.zoneAt(...ll)).state;
  if(st==='over')return '<p class="dim sm">I don\'t have limits for that date. Check the Wildlife Department.</p>';
  if(st==='closed')return '<p class="mid sm">The dates I have show duck season closed that day. Check the date.</p>';
  return D.against(birds).map(x=>`<p class="${x.level==='over'?'bad':x.level==='at'?'mid':'dim'}">${x.text}${x.level==='over'?' Check your count.':''}</p>`).join('')+(st==='special'?'<p class="dim sm">That day is for youth, veterans and active military only.</p>':'');
}
const dayBirds=(date,not)=>S.log.filter(e=>isD(e)&&e.date===date&&e.id!==not).map(e=>e.birds);
const sayBirds=b=>{const o=D.KINDS.filter(([k])=>b?.[k]).map(([k])=>`${b[k]} ${D.kindName(k,b[k]).toLowerCase()}`);return o.join(', ')};
export function duckLog(){
  const l=S.log.filter(isD).sort((a,b)=>b.date.localeCompare(a.date)||(b.when>a.when?1:-1)),nm=e=>{const p=S.pins.find(p=>p.id===e.pin);return p?pname(p):e.spot||'Spot not set'},cl=l.filter(e=>e.birds),shot=cl.reduce((a,e)=>a+D.ducksIn(e.birds),0),ll=wxPoint().map(Number),t=X.iso(new Date()),td=D.addUp(dayBirds(t));
  const avg=(ls,val,key)=>{const m={};for(const e of ls){const k=key(e);if(k==null)continue;(m[k]??=[0,0]);m[k][0]++;m[k][1]+=val(e)}return Object.entries(m).map(([k,[n,d]])=>({k,n,a:d/n}))};
  const top=r=>r.sort((a,b)=>b.a-a.a),n=e=>D.ducksIn(e.birds),fl=cl.filter(e=>e.fly!=null&&e.seen!=null);
  $('#v-log').innerHTML=`${modeSw()}<h1>${l.length?`${shot} ${shot===1?'duck':'ducks'} in ${l.length} ${l.length===1?'hunt':'hunts'}`:'Duck log'}</h1><p class="dim">${l.length?sayBirds(D.addUp(cl.map(e=>e.birds)))||'None shot yet':'Log each hunt, even the empty ones. It counts your birds against the daily limit.'}</p>
  ${Object.keys(td).length?`<div class="tip"><b>Today: ${sayBirds(td)}</b>${limitBox(td,t,ll)}</div>`:''}
  <label for="lg-say">What happened?</label><textarea id="lg-say" maxlength="2000" placeholder="North pond this morning, two mallards and a teal, one hen">${esc(S.draftD||'')}</textarea>
  <p class="dim sm">Tap the box, then the mic on your keyboard, and just say it. You check it before it saves.</p>
  <div class="row" style="margin-top:10px"><button class="btn hot" id="lg-hear">Fill in my log</button><button class="btn" id="lg-new">By hand</button></div>
  ${cl.length>1?`<h2>Ducks per hunt, by spot</h2>${bars(top(avg(cl,n,e=>nm(e)==='Spot not set'?null:nm(e))))}${cl.some(e=>e.wx)?`<h2>Ducks per hunt, by wind</h2>${bars(top(avg(cl,n,e=>e.wx?X.dirName(e.wx.dir)+' wind':null)))}`:''}`:''}
  ${fl.length>1?`<h2>Is Flight right on your water?</h2>${bars(['Flight under 4','4 to 6','7 and up'].flatMap((k,i)=>avg(fl.filter(e=>(D.ten(e.fly)<4?0:D.ten(e.fly)<7?1:2)===i),e=>e.seen,()=>k)))}<p class="dim sm">Ducks seen per hunt at each score. If it works here, the bars grow as you go down.</p>`:''}
  ${l.length?'<h2>Hunts</h2>':''}${l.map(e=>`<button class="ent" data-e="${esc(e.id)}"><b>${esc(nm(e))}</b><br><span class="dim">${wd(X.fromIso(e.date))}, ${e.when==='am'?'morning':'evening'}${e.wx?`, ${X.dirName(e.wx.dir)} ${Math.round(e.wx.mph)} mph, ${Math.round(e.wx.f)}°`:''}${e.fly!=null?`, Flight ${D.ten(e.fly)}`:''}</span><br>${e.birds?sayBirds(e.birds)||'No ducks':'Duck count not set'}${e.seen!=null?`, saw ${e.seen}`:''}${e.notes?`<br><span class="dim">${esc(e.notes)}</span>`:''}</button>`).join('')}`;
  $('#lg-say').oninput=e=>{S.draftD=e.target.value;put('draftD',S.draftD).catch(()=>{})};
  $('#lg-hear').onclick=()=>{const t=$('#lg-say').value.trim();if(!t)return toast('Say or type what happened first.');$('#lg-say').blur();const h=D.hearDucks(t,spots().map(p=>({...p,name:p.name||(p.type==='blind'?'':typ(p)[0].split(' ')[0])})));duckSheet({...h,pin:h.pin||'',date:h.date?X.iso(h.date):'',when:h.when||'',said:true})};
  $('#lg-new').onclick=()=>duckSheet({});$$('.ent').forEach(b=>b.onclick=()=>duckSheet(S.log.find(e=>e.id===b.dataset.e)));
}
export function duckSheet(e){
  const fresh=!e.id,n=new Date(),said=e.said,ask=e.ask||[],d={id:e.id||uid(),g:'duck',pin:e.pin??(spots()[0]?.id||''),spot:e.spot||'',date:e.date??X.iso(n),when:e.when??(n.getHours()<12?'am':'pm'),birds:{...(e.birds||{})},seen:e.seen??null,notes:e.notes||'',wx:e.wx||null,fly:e.fly??null};
  let known=fresh?!said||e.none||Object.keys(d.birds).length>0:!!e.birds;const ll=wxPoint().map(Number),o=spots().map(p=>`<option value="${esc(p.id)}" ${p.id===d.pin?'selected':''}>${esc(pname(p))}</option>`).join('');
  const show=new Set(Object.keys(d.birds).length?Object.keys(d.birds):['malD','malH','teal','gad','wood']);
  sheet(said?'Check this':fresh?'Log a duck hunt':'Edit hunt',`${said?ask.length?`<div class="tip" style="background:var(--bg)"><b class="mid">Check these</b><br>${ask.map(esc).join('<br>')}</div>`:'<p class="dim">Fix anything I got wrong, then save.</p>':''}<label for="l-pin">Spot</label><select id="l-pin">${o}<option value="" ${S.pins.some(p=>p.id===d.pin)?'':'selected'}>${esc(d.spot||(said?'Pick a spot':'Somewhere else'))}</option></select>
  <div class="two"><div><label for="l-date">Date</label><input id="l-date" type="date" value="${d.date}" max="${X.iso(n)}"></div><div><label for="l-when">Hunt</label><select id="l-when">${d.when?'':'<option value="" selected>Pick one</option>'}<option value="am" ${d.when==='am'?'selected':''}>Morning</option><option value="pm" ${d.when==='pm'?'selected':''}>Evening</option></select></div></div>
  <label>Ducks you shot</label><div id="l-birds"></div><select id="l-add" aria-label="Add another kind"></select><div id="l-lim" role="status"></div>
  <label for="l-seen">Ducks you saw, if you know</label><input id="l-seen" type="number" inputmode="numeric" min="0" max="99999" value="${d.seen??''}">
  <label for="l-notes">Notes</label><textarea id="l-notes" maxlength="2000">${esc(d.notes)}</textarea>
  <div class="row">${fresh?'':'<button class="btn del" id="l-del">Delete</button>'}<button class="btn hot" id="l-ok">Save</button></div>`);
  const lim=()=>{const dt=$('#l-date').value,had=dayBirds(dt,d.id).filter(Boolean),t=D.addUp([...had,d.birds]);$('#l-lim').innerHTML=dt&&Object.keys(t).length?(had.some(b=>D.ducksIn(b)||b.coot)?`<p class="dim sm">With your other hunt that day: ${sayBirds(t)}</p>`:'')+limitBox(t,dt,ll):''};
  const draw=()=>{
    $('#l-birds').innerHTML=D.KINDS.filter(([k])=>show.has(k)).map(([k,a])=>`<div class="bird"><span>${a}</span><div class="step"><button data-b="${k}" data-n="-1" aria-label="One less ${a}">−</button><output>${known?d.birds[k]||0:'?'}</output><button data-b="${k}" data-n="1" aria-label="One more ${a}">+</button></div></div>`).join('');
    $('#l-add').innerHTML='<option value="">Add another kind</option>'+D.KINDS.filter(([k])=>!show.has(k)).map(([k,a])=>`<option value="${k}">${a}</option>`).join('');
    $$('[data-b]').forEach(b=>b.onclick=()=>{const k=b.dataset.b,v=Math.max(0,(d.birds[k]||0)+ +b.dataset.n);known=true;if(v)d.birds[k]=v;else delete d.birds[k];draw()});lim()};
  $('#l-add').onchange=x=>{const k=x.target.value;if(!k)return;show.add(k);known=true;d.birds[k]=1;draw()};$('#l-date').onchange=lim;draw();
  $('#l-ok').onclick=async()=>{
    if(!$('#l-date').value||!$('#l-when').value)return toast(!$('#l-date').value?'Pick the day first.':'Pick morning or evening first.');
    const was=(e.date||'')+(e.when||'');d.pin=$('#l-pin').value;const p=S.pins.find(p=>p.id===d.pin);if(p)d.spot=pname(p);d.date=$('#l-date').value;d.when=$('#l-when').value;d.notes=$('#l-notes').value.trim();const sv=$('#l-seen').value;d.seen=sv===''?null:Math.max(0,Math.round(+sv)||0);
    if(!d.wx||d.fly==null||was!==d.date+d.when){const w=windows(X.fromIso(d.date),ll)[d.when],hs=S.wx?X.hoursIn(S.wx.h,...w):[];d.wx=hs.length?{dir:X.meanDir(hs),mph:hs.reduce((a,h)=>a+h.mph,0)/hs.length,f:hs.reduce((a,h)=>a+h.f,0)/hs.length}:null;d.fly=hs.length?D.flightOver(...w,...ll,S.wx.h):null}
    S.log=[...S.log.filter(q=>q.id!==d.id),{...d,birds:known?d.birds:null}];await save('log');if(said){S.draftD='';put('draftD','').catch(()=>{})}shut();duckLog();toast('Logged');
  };
  if($('#l-del'))$('#l-del').onclick=async()=>{S.log=S.log.filter(q=>q.id!==d.id);await save('log');shut();duckLog()};
}
