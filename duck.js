// Duck side of Downwind: pure logic, no page, no network. Tested in test/duck.test.mjs
import {HOUR,DIRS,angle,sunFor,iso,fromIso} from './lib.js';
import {words,when,place} from './hear.js';

/* ---------- rules: read on the Oklahoma Wildlife Department's own pages, 2026-27 ---------- */
export const RULES={checked:'December 28, 2026',
  url:'https://www.wildlifedepartment.com/hunting/regs/ducks-mergansers-coots',more:'https://www.wildlifedepartment.com/hunting/regs/migratory-game-bird-regulations',
  main:{n:'All of Oklahoma except the Panhandle',sub:'Zones 1 and 2 have the same dates',runs:[['2026-11-14','2026-12-06'],['2026-12-12','2027-01-31']],special:['2026-11-07','2027-02-06']},
  pan:{n:'Panhandle',sub:'Cimarron, Texas and Beaver counties',runs:[['2026-10-10','2027-01-13']],special:['2026-10-03','2027-01-30']}};
// The Panhandle is everything west of 100° W and north of 36° 30' N: exactly those three counties.
export const zoneAt=(lat,lng)=>lat>=36.5&&lng<=-100?'pan':'main';
const days=(a,b)=>Math.round((fromIso(b)-fromIso(a))/864e5);
export function duckSeason(date,zone){           // date: Date or 'YYYY-MM-DD'
  const t=typeof date==='string'?date:iso(date),z=RULES[zone],end=z.runs.at(-1)[1],lastAny=[end,...z.special].sort().at(-1),first=[z.runs[0][0],...z.special].sort()[0];
  const run=z.runs.find(([a,b])=>t>=a&&t<=b);
  if(run)return {state:'open',until:run[1],left:days(t,run[1]),last:run[1]===end};
  if(z.special.includes(t))return {state:'special'};
  if(t>lastAny)return {state:'over'};             // nothing here is good for a later season
  if(t<first&&days(t,first)>200)return {state:'over'};
  const next=z.runs.find(([a])=>a>t);
  return {state:'closed',next:next?.[0]||null,special:z.special.find(d=>d>t)||null};
}
export const duckLight=(day,lat,lng)=>{const s=sunFor(day,lat,lng);return {rise:s.rise,set:s.set,first:s.first,last:s.set}}; // half hour before sunrise to sunset

/* key, name, plural, daily limit where the page gives one */
export const KINDS=[
  ['malD','Mallard drake','Mallard drakes'],['malH','Mallard hen','Mallard hens'],['mal','Mallard (sex not said)','Mallards (sex not said)'],
  ['teal','Teal','Teal'],['gad','Gadwall','Gadwalls'],['wig','Wigeon','Wigeon'],['shov','Shoveler','Shovelers'],['wood','Wood duck','Wood ducks',3],['pin','Pintail','Pintails',3],
  ['red','Redhead','Redheads',2],['can','Canvasback','Canvasbacks',2],['scaup','Scaup (bluebill)','Scaup (bluebills)',1],['ring','Ring-necked duck','Ring-necked ducks'],
  ['buf','Bufflehead','Buffleheads'],['gold','Goldeneye','Goldeneyes'],['rud','Ruddy duck','Ruddy ducks'],['mer','Merganser','Mergansers'],['other','Duck (kind not said)','Ducks (kind not said)'],['coot','Coot','Coots',15]];
export const LIMIT={ducks:6,mallards:5,hens:2,coot:15};
export const kindName=(k,n)=>{const r=KINDS.find(q=>q[0]===k);return n===1?r[1]:r[2]};
export const ducksIn=b=>Object.entries(b||{}).reduce((s,[k,n])=>s+(k==='coot'?0:n||0),0);
export const addUp=list=>{const t={};for(const b of list)for(const [k,n] of Object.entries(b||{}))if(n)t[k]=(t[k]||0)+n;return t};
/* What a day's birds look like beside the listed daily limit for one hunter. Never says legal or illegal. */
export function against(b){
  const out=[],n=k=>b[k]||0,see=(label,have,max)=>{if(have>max)out.push({level:'over',text:`${have} ${label}. The listed daily limit is ${max}.`,label,have,max});else if(have===max)out.push({level:'at',text:`${have} ${label}. That's the listed daily limit.`,label,have,max});else if(max>=3&&have===max-1)out.push({level:'near',text:`${have} ${label}. One more is the listed daily limit.`,label,have,max})};
  see('ducks in all',ducksIn(b),LIMIT.ducks);see('mallards',n('malD')+n('malH')+n('mal'),LIMIT.mallards);
  const h=n('malH'),u=n('mal');see(h===1?'mallard hen':'mallard hens',h,LIMIT.hens);
  if(h<=LIMIT.hens&&u&&h+u>LIMIT.hens)out.push({level:'near',text:`${u} ${u===1?'mallard has':'mallards have'} no sex marked. Only ${LIMIT.hens} mallards a day can be hens.`});
  for(const [k,,p,max] of KINDS)if(max&&k!=='coot')see(n(k)===1?kindName(k,1).toLowerCase():p.toLowerCase(),n(k),max);
  see('coots',n('coot'),LIMIT.coot);
  const r={over:0,at:1,near:2};return out.sort((a,b)=>r[a.level]-r[b.level]);
}

/* ---------- wind ----------
   Ducks come in against the wind, so they arrive from the downwind side. A spot stores which way its water or decoys lie. */
export const fromSide=dir=>(dir+180)%360;
export function duckVerdict(h,face){
  if(!h||h.dir==null||!face?.length)return 'na';
  const a=Math.min(...face.map(d=>angle(fromSide(h.dir),DIRS.indexOf(d)*45)));
  if(a>100)return 'bad';
  return a>55||(h.mph??0)<4?'mid':'good';
}
export const faceWinds=face=>DIRS.filter((_,i)=>duckVerdict({dir:i*45,mph:8},face)==='good');

/* ---------- Flight: how busy the sky may be, 0 to 100 ----------
   What the studies support, and nothing else:
   - Mallards with GPS tags wintering in western Tennessee (Highway and others 2024) fly most at dawn and dusk, dusk above all, and least
     during open hunting hours. Rising wind, rain and falling pressure brought more flights in hunting hours.
   - Cold pushes ducks south: Pearse and others 2023 (97 GPS mallards, midcontinent), Weller and others 2022, Schummer and others 2010.
     Illinois hunters did better in seasons with colder lows (Stafford and others 2010).
   The order of things comes from those studies. The size of each step below is our own estimate.
   Left out: clouds (no clear effect in two of those studies), moon, air pressure (the free forecast rarely has it) and hunting pressure (we can't see it). */
const cl=(v,a,b)=>Math.min(b,Math.max(a,v));
export function flightAt(t,sun,h,push){
  const am=cl(1-Math.max(0,t-sun.rise)/(3*HOUR),0,1),pm=cl(1-Math.max(0,sun.set-t)/(2.5*HOUR),0,1);
  let v=22+34*am+30*pm;
  if(h?.mph!=null)v+=14*cl((h.mph-5)/15,0,1);
  if(h?.pop!=null)v+=8*cl(h.pop/60,0,1);
  if(push>=10)v+=8;
  return cl(v,5,98);
}
export const ten=v=>Math.round(v/10);
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
export function dayTemp(day,wx){                 // all 24 hours of a local day
  const v=[];for(let h=0;h<24;h++){const f=wx?.[Math.floor(+new Date(day.getFullYear(),day.getMonth(),day.getDate(),h)/HOUR)]?.f;if(f!=null)v.push(f)}
  return v.length>=18?{mean:mean(v),low:Math.min(...v)}:null;
}
export function coldPush(day,wx){const b=dayTemp(day,wx),a=dayTemp(new Date(day.getFullYear(),day.getMonth(),day.getDate()-1,12),wx);return a&&b?a.mean-b.mean:null}
export function flightDay(day,lat,lng,wx){
  const s=duckLight(day,lat,lng),push=coldPush(day,wx),r=[];
  for(let t=Math.floor(+s.first/HOUR)*HOUR;t<+s.last;t+=HOUR){const a=Math.max(t,+s.first),b=Math.min(t+HOUR,+s.last);if(b-a<10*6e4)continue;const h=wx?.[t/HOUR];r.push({t,a,b,h,v:flightAt((a+b)/2,s,h,push)})}
  return r;
}
export function flightOver(a,b,lat,lng,wx){let s=0,n=0;for(const h of flightDay(new Date(a),lat,lng,wx)){const w=Math.max(0,Math.min(h.b,+b)-Math.max(h.a,+a));s+=h.v*w;n+=w}return n?s/n:null}
/* Ice: Army Corps cold regions formula, inches = C x square root of freezing degree days (F), C about 0.3 to 0.6.
   Freezing degrees add up from the first hour of the forecast, so ice already on the pond is not known. */
export function iceBy(day,wx){
  const until=+new Date(day.getFullYear(),day.getMonth(),day.getDate(),8)/HOUR,ks=Object.keys(wx||{}).map(Number).filter(k=>k<until&&wx[k].f!=null).sort((a,b)=>a-b);
  if(ks.length<6)return null;let dd=0;for(const k of ks)dd=Math.max(0,dd+(32-wx[k].f)/24);
  const inches=.45*Math.sqrt(dd);return inches>=.75?'lock':inches>=.35?'skim':null;
}

/* ---------- spoken log ---------- */
const S1={mallard:'mal',greenhead:'malD',susie:'malH',suzie:'malH',suzy:'malH',teal:'teal',greenwing:'teal',bluewing:'teal',woodduck:'wood',woodie:'wood',woody:'wood',pintail:'pin',sprig:'pin',redhead:'red',canvasback:'can',scaup:'scaup',bluebill:'scaup',gadwall:'gad',gadwell:'gad',gadwalls:'gad',wigeon:'wig',widgeon:'wig',baldpate:'wig',shoveler:'shov',shoveller:'shov',spoonbill:'shov',spoonie:'shov',spoony:'shov',ringneck:'ring',bufflehead:'buf',butterball:'buf',goldeneye:'gold',ruddy:'rud',merganser:'mer',coot:'coot',mudhen:'coot',duck:'other',bird:'other',mottled:'other'};
const kindOf=w=>w==null?null:S1[w]||S1[w.replace(/ies$/,'ie')]||S1[w.replace(/s$/,'')]||null;
const isWord=w=>w!=null&&!/^[.,;!?]+$/.test(w),HEN=/^hens?$/,DRK=/^drakes?$/;
const VAG=/^(few|several|some|bunch|lots|lot|many|handful|group|multiple|plenty|ton|tons|more|bunches|flock|flocks)$/;
const SAW=/^(saw|seen|see|watched|counted|had)$/,SHOT=/^(shot|killed|got|bagged|dropped|took|harvested|downed|knocked|limited|kill|smoked|folded|finished|ended)$/;
const THEM=/^(dad|daddy|brother|bro|buddy|buddys|friend|friends|uncle|cousin|grandpa|papa|he|she|they|fiance|fiancee|wife|neighbor|son)$/;
const FILLER=/^(big|nice|pretty|fat|young|banded|green|blue|winged|wing|lone|single|good|of|the|more|cinnamon|hooded|american|common|lesser|greater|full|plumed)$/;
export function countDucks(text){
  let s=words(text).join(' ')+' ';
  s=s.replace(/\bgreen ?heads?\b/g,m=>m.endsWith('s')?'greenheads':'greenhead').replace(/\bred heads?\b/g,'redhead').replace(/\bwood ?ducks?\b/g,'woodduck').replace(/\b(green|blue) ?wing(?:ed|s)?(?: teals?)?\b/g,'teal').replace(/\bcanvas backs?\b/g,'canvasback').replace(/\bpin ?tails?\b/g,'pintail').replace(/\bblue bills?\b/g,'bluebill').replace(/\bspoon ?bills?\b/g,'spoonbill').replace(/\bring ?neck(?:ed|s)?(?: ducks?)?\b/g,'ringneck').replace(/\bmud hens?\b/g,'mudhen').replace(/\bgolden ?eyes?\b/g,'goldeneye').replace(/\bruddy ducks?\b/g,'ruddy').replace(/\bmottled ducks?\b/g,'mottled').replace(/\bwidgeons?\b/g,'wigeon').replace(/\b(\d+) of (?:them|em|those|which) (?:were |was )?/g,'$1 ').replace(/\b(\d+) (?:were|was) (?:an? |1 )?/g,'$1 ');
  const w=s.trim().split(/\s+/),b={},ask=[],vague=new Set();let mode='shot',seen=null,total=null,last=null,missed=false,mine=true,we=false,sexAsk=false,any=false,seenVague=false;const pend={};
  const put=(k,n)=>{b[k]=(b[k]||0)+n;last=k;any=true};
  for(let i=0;i<w.length;i++){
    const x=w[i];
    if(/^[.;!?]+$/.test(x)){mode='shot';mine=true;missed=false;continue}
    if(x===','){missed=false;continue}
    if(/^(we|us|our)$/.test(x))we=true;
    if(/^(i|we|me)$/.test(x)){mine=true;continue}
    if(THEM.test(x)&&w[i+1]!=='and'){mine=false;continue}
    if(x==='missed'){missed=true;continue}
    if(SAW.test(x)&&!(x==='had'&&/^(a|to|my|the)$/.test(w[i+1]||''))){mode='seen';missed=false;continue}
    if(SHOT.test(x)){mode='shot';missed=false;if(mine&&/^\d+$/.test(w[i+1]||'')&&(!isWord(w[i+2])||/^(and|this|at|on|in|before|after|then|today|yesterday|from|off|by|last|near)$/.test(w[i+2]))){total=(total||0)+ +w[i+1];last='other';any=any||+w[i+1]>0}continue}
    let k=kindOf(x),sex=null,at=i;
    if(HEN.test(x)||DRK.test(x)){
      // "hen mallard" is read with the mallard; a lone "hen" is sorted out here
      let j=i+1;while(w[j]==='of')j++;if(kindOf(w[j])&&kindOf(w[j])!=='other')continue;
      if(kindOf(w[i-1])&&kindOf(w[i-1])!=='other')continue;
      sex=HEN.test(x)?'malH':'malD';k=null;
    }else if(!k)continue;
    if(k==='other'&&/^(blind|blinds|boat|call|calls|hunt|hunting|hole|season|stamp|pond|spot|dog|band)$/.test(w[i+1]||''))continue;
    // look back for how many
    let n=null,vg=false,neg=false,j=at-1,sx=null,all=false;
    for(let c=0;j>=0&&c<5;j--,c++){const p=w[j];
      if(/^\d+$/.test(p)){n=+p;if(/^(or|to)$/.test(w[j-1]||'')&&/^\d+$/.test(w[j-2]||''))vg=true;break}
      if(p==='a'||p==='an'||p==='another'){n=1;if(VAG.test(w[j+1]||''))vg=true;break}
      if(p==='no'||p==='any'||p==='zero'){n=0;neg=true;break}
      if(p==='all'||p==='both'){all=true;break}
      if(VAG.test(p)&&p!=='more'){vg=true;break}
      if(HEN.test(p)){sx='malH';continue}if(DRK.test(p)){sx='malD';continue}
      if(FILLER.test(p))continue;break}
    if(HEN.test(w[i+1]||''))sx='malH';if(DRK.test(w[i+1]||''))sx='malD';
    if(sex){                                                     // "one hen", "both drakes"
      if(mode==='seen'||!mine)continue;
      const free=b.mal||0;if(all&&free){b[sex]=(b[sex]||0)+free;delete b.mal;continue}
      const q=n??(/s$/.test(x)?null:1);if(q==null||vg)continue;
      if(free>=q&&q){b.mal=free-q;if(!b.mal)delete b.mal;b[sex]=(b[sex]||0)+q;if(last!=='mal')sexAsk=sex==='malH'?'hen':'drake'}
      else if(q)pend[sex]=(pend[sex]||0)+q;
      continue;
    }
    if(!mine||missed)continue;
    if(k==='mal'&&sx)k=sx;
    if(neg&&mode==='shot'){if(k==='other')total??=0;continue}
    if(mode==='seen'){if(vg||n==null)seenVague=true;else seen=(seen||0)+n;continue}
    if(vg){vague.add(k);continue}
    if(all&&k!=='other'){if(k==='mal'&&(pend.malH||pend.malD)){for(const q of ['malH','malD'])if(pend[q]){put(q,pend[q]);delete pend[q]}continue}const more=(total||0)-ducksIn(b);if(more>0)put(k,more);continue}
    if(n==null){if(k==='other'||/s$/.test(x)||/^(all|both)$/.test(w[i-1]||''))continue;if(SHOT.test(w[i-1]||'')||w[i-1]==='and')n=1;else continue}
    if(k==='other'){total=(total||0)+n;last='other';any=true;continue}
    put(k,n);
  }
  for(const q of ['malH','malD'])if(pend[q])ask.push(pend[q]>1?`What kind of ducks were the ${q==='malH'?'hens':'drakes'}?`:`What kind of duck was the ${q==='malH'?'hen':'drake'}?`);
  const t=' '+w.join(' ')+' ',sum=ducksIn(b);
  if(total!=null&&total>0){if(sum<=total){if(total-sum)b.other=(b.other||0)+total-sum}else ask.push(`You said ${total} ducks, but the kinds add up to ${sum}`)}
  const zero=!any&&!vague.size&&(total===0||/ skunked | (?:didnt|did not|never|dont) (?:even )?(?:shoot|kill|get|fire|pull|bag) (?:a )?(?:thing|anything|shot|single|0|1|the trigger) | shot nothing | (?:got|killed|bagged) (?:nothing|0) | nothing (?:flew|flying|moved|came|worked) | 0 ducks /.test(t));
  if(sexAsk)ask.push(`I counted the ${sexAsk} as a mallard. Fix it if it wasn't`);
  for(const k of vague)ask.push(`How many ${k==='other'?'ducks':kindName(k,2).replace(/ \(.*/,'').toLowerCase()}?`);
  if(/ limit(?:ed out)? | a limit /.test(t)&&/ (?:shot|got|killed|had|limited|my|a|our) (?:(?:my|a|our|out|full|whole) )*limit | limited out /.test(t)&&!any)ask.push('What ducks were in the limit?');
  else if(!any&&!vague.size&&!zero&&!pend.malH&&!pend.malD)ask.push('How many ducks did you shoot, and what kind?');
  if(we&&(any||vague.size))ask.push('You said "we". Count only the ducks you shot, since the limit is per hunter');
  if(/ (?:couldnt|didnt|cant|never) (?:find|found|recover)| lost (?:1|2|3|a|the|him|her|it) | sailed /.test(t))ask.push('Did you find every duck you hit? One you knocked down counts');
  return {birds:b,none:zero,seen:seenVague?null:seen,ask};
}
export function hearDucks(text,spots,now=new Date()){
  const w=words(text),c=countDucks(text),t=when(w,now),p=place(w,spots,true),ask=[...c.ask];
  if(!p)ask.unshift('Which spot?');if(!t.when)ask.unshift('Morning or evening?');if(!t.date)ask.unshift('What day?');
  return {pin:p?p.id:null,date:t.date,when:t.when,birds:c.birds,none:c.none,seen:c.seen,ask,notes:String(text).trim()};
}
