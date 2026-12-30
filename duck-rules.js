/* Ducks: season, limits, shooting hours and the checklist */
import * as X from './lib.js';
import * as D from './duck.js';
import {tm} from './ui.js';
import {S} from './store.js';

const dstr=x=>X.fromIso(x).toLocaleDateString([],{month:'short',day:'numeric'});
const KIT=[['lic','Hunting license'],['hip','HIP permit'],['ok','Oklahoma waterfowl license','Not needed if you\'re a resident landowner on your own land, hold a lifetime license, are 65 or older, or are under 18 with the youth license'],['fed','Federal duck stamp','Age 16 and up, signed in ink across the front. $25 at the post office, $29 at a license dealer'],['shot','Nontoxic shot only','No lead shells on you at all while hunting ducks'],['plug','Shotgun holds three shells or fewer','Magazine and chamber together'],['wing','Leave the head or one feathered wing on every bird','Until it\'s home']];
export function duckRules(ll){
  const z=D.zoneAt(...ll),q=D.RULES[z],t=X.iso(new Date()),s=D.duckSeason(t,z),src=`<a href="${D.RULES.url}" target="_blank" rel="noopener noreferrer">Wildlife Department duck page</a>`;
  if(s.state==='over')return `<h1>Duck dates have run out</h1><p>The 2026-27 season I have is over, and I won't guess at the next one. Limits can change too. Check the ${src} for new dates.</p>`;
  const l=D.duckLight(new Date(),...ll),left=s.left===0?'Last day':`${s.left} ${s.left===1?'day':'days'} left`;
  return `<h1>${s.state==='open'?'Duck season is open':s.state==='special'?'Special duck day today':'Duck season is closed today'}</h1><p>${s.state==='open'?`${s.last?'It ends':'This part ends'} ${dstr(s.until)}. ${left}.`:s.state==='special'?'Only youth, veterans and active military can hunt ducks today.':s.next?`It opens again ${dstr(s.next)}.`:s.special?`The regular season is over. ${dstr(s.special)} is for youth, veterans and active military only.`:''}</p>
  ${q.runs.map(([a,b])=>`<div class="sea ${t<a?'next':t>b?'past':'open'}"><b>Ducks</b><span>${dstr(a)} to ${dstr(b)}</span></div>`).join('')}${q.special.map(a=>`<div class="sea ${t<a?'next':t>a?'past':'open'}"><b>Youth, veterans, active military</b><span>${dstr(a)}</span></div>`).join('')}
  <p class="dim sm">${q.n}. ${q.sub}. Public land can differ. 2026-27 dates, read ${D.RULES.checked}, on the ${src}.</p>
  <h2>Shooting hours today</h2><div class="sun"><div><b>${tm(l.first)}</b>Start, half an hour before sunrise</div><div><b>${tm(l.last)}</b>End, at sunset</div></div><p class="dim sm">That's 30 minutes earlier than deer in the evening.</p>
  <h2>Daily limit</h2><div class="sea"><b>Ducks and mergansers together</b><span>6</span></div>${[['Mallards','5, no more than 2 hens'],['Wood ducks','3'],['Pintails','3'],['Redheads','2'],['Canvasbacks','2'],['Scaup (bluebills)','1']].map(([a,b])=>`<div class="sea"><b class="in">${a}</b><span>${b}</span></div>`).join('')}<div class="sea"><b>Coots</b><span>15</span></div>
  <p>You can have one daily limit after one day of hunting, two after two days and never more than three. In the field, never more than one.</p>
  <h2>Have with you</h2>${KIT.map(([k,a,b])=>`<button class="opt ${S.set.kit?.[k]?'on':''}" data-kit="${k}" aria-pressed="${!!S.set.kit?.[k]}"><span>${a}${b?`<br><small class="dim">${b}</small>`:''}</span><i></i></button>`).join('')}
  <h2>Deer feeders and bait</h2><p>Ducks can't be hunted over bait. A spot still counts as baited for 10 days after all the grain is gone, and it's on you to know.</p>
  <p class="dim sm">Licenses, hours, shot and bait rules: <a href="${D.RULES.more}" target="_blank" rel="noopener noreferrer">Wildlife Department migratory bird rules</a>, read ${D.RULES.checked}. This page is a summary, not the law itself.</p>`;
}
