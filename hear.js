// Turns "sat the creek stand this morning, saw two does" into a log entry. Plain rules, runs on the phone, sends nothing.
// Anything not said, or not clear, stays null and is listed in `ask`.
export const NUM={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30};
const DAYS=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const MON=['january','february','march','april','may','june','july','august','september','october','november','december'];
const set=s=>new Set(s.split(' '));
const NEG=set("not didnt dont never wasnt couldnt havent hadnt no without wouldnt aint");
const SEE=set('see saw seen spot spotted have had');
const VAGUE=set('few several some bunch lots lot many handful group multiple plenty tons ton more');
const REF=set('the that this same those these my his her our its which');
const BUCK=set('buck bucks spike spikes forkhorn forkhorns'),DOE=set('doe does nanny nannies'),ANY=set('deer deers fawn fawns yearling yearlings whitetail whitetails');
const THING=set('sign tracks track scrape scrapes rub rubs grunt grunts grunting call calls bleat estrus urine pee scent tag tags stand stands feeder season trail trails woods hunting hunt camp decoy corn bed beds bedding rifle blind poop crossing crossings');
const STOP=set('and then but with from to at on by near behind when while of or after before until till because so i we he she they was were came walked ran is had saw see seen shot killed got took in into for');
const TOOK='shot|killed|harvested|tagged|dropped|arrowed|bagged|downed|smoked|took|got';
const fold=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'');

export function words(text){
  let s=' '+fold(text).replace(/\ba\.m\.?/g,'am').replace(/\bp\.m\.?/g,'pm').replace(/[-–—/]/g,' ').replace(/([.,;!?\n]+)/g,' $1 ')+' ';
  s=s.replace(/\b(dough|doh)\b/g,'doe').replace(/\b(doughs|doze)\b/g,'does');
  s=s.replace(/\b[a-z]+\b/g,w=>w in NUM?NUM[w]:w);
  s=s.replace(/\bhalf (?:a )?dozen\b/g,'6').replace(/\b(\d+) dozen\b/g,(m,n)=>n*12).replace(/\b(?:a )?dozen\b/g,'12').replace(/\b(?:a )?(?:couple|pair)(?: of)?(?: the)?\b/g,'2');
  s=s.replace(/\b\d+(?: \. \d+)?(?: and a half)? years? olds?\b/g,' ');
  s=s.replace(/(\bat )?\b\d+ ?(?:pt|point|pointer|points|pointers)s?\b(?: (bucks?))?/g,(m,at,b)=>at?m:/point(er)?s\b/.test(m)&&!b?'bucks':b||'buck');
  return s.trim().split(/\s+/).filter(Boolean);
}
const punct=w=>/^[.,;!?]+$/.test(w);

function count(w,ask){
  const n={bucks:null,does:null,other:null};let total=null,after=0;const add=(k,v)=>{n[k]=(n[k]||0)+v};const vague=new Set();
  for(let i=0;i<w.length;i++){
    const x=w[i],k=BUCK.has(x)?'bucks':DOE.has(x)?'does':ANY.has(x)?'other':null;if(!k)continue;
    if(THING.has(w[i+1])||w[i+1]==='on'&&/^(cam|camera|video)$/.test(w[i+2]||''))continue;
    if(x==='doe'&&w[i+1]==='in'&&w[i+2]==='heat'&&!/^(\d+|a)$/.test(w[i-1]||''))continue;
    if(k==='other'&&x==='whitetail'&&(BUCK.has(w[i+1])||DOE.has(w[i+1])))continue;
    // look back for how many
    let q=null,j=i-1,ref=false,unclear=false;
    for(let s=0;j>=0&&s<4;j--,s++){const p=w[j];
      if(punct(p))break;
      if(/^\d+$/.test(p)){q=+p;if(w[j-1]==='or'&&/^\d+$/.test(w[j-2]||'')||w[j-1]==='to'&&/^\d+$/.test(w[j-2]||''))unclear=true;break}
      if(p==='a'||p==='an'||p==='another'||p==='single'||p==='lone'){if(VAGUE.has(w[j+1]))unclear=true;q=1;break}
      if(p==='no'||p==='any'){q=p==='no'?0:'any';break}
      if(VAGUE.has(p)&&p!=='more'){unclear=true;break}
      if(REF.has(p)){ref=true;break}
      if(p==='of'&&VAGUE.has(w[j-1])){unclear=true;break}
      if(STOP.has(p))break;
    }
    // same clause, before the noun
    let c=i-1;const cl=[];while(c>=0&&!punct(w[c])&&w[c]!=='but'&&w[c]!=='then'&&w[c]!=='until')cl.unshift(w[c--]);
    const at=cl.findLastIndex(p=>NEG.has(p)&&p!=='no'),neg=at>=0?cl.slice(at+1,at+4):null;
    if(neg&&neg.some(p=>SEE.has(p))){if(q==='any'||q===1||q===null&&!ref){if(k==='other')total??=0;else n[k]??=0}continue}
    if(neg&&(q===1||q==='any'||q===null)&&neg.some(p=>/^(shoot|kill|shot|want|hear)/.test(p))&&!/ shot at /.test(' '+cl.join(' ')+' '))continue;
    if(ref)continue;
    if(/\b(hoping|hoped|wanted|waiting|looking|heard|hear)\b/.test(cl.slice(-6).join(' ')))continue;
    if(x==='does'&&q===null&&!unclear)if(!w[i-1]||!/^(saw|seen|see|had|and|two|to|too|more|big|small|good|mature|young)$/.test(w[i-1])||/^(not|it|he|she|that|the|this|anyone)$/.test(w[i+1]||''))continue;
    if(unclear||q==='any'){vague.add(k);continue}
    if(q===null){
      if(/s$/.test(x)||x==='deer'){if(w[i-1]&&/^(saw|seen|had|see|to|too|and|more)$/.test(w[i-1]))vague.add(k);continue}
      if(!/^(saw|seen|had)$/.test(w[i-1]||'')&&!(w[i-1]==='and'&&n.bucks!==null|n.does!==null))continue;q=1;
    }
    // "saw two does and shot a doe": that doe is one of the two
    const took=new RegExp(`^(${TOOK})$`).test(w[j-1]||'');
    if(took&&q===1&&w[j]!=='another'&&(n[k]||0)>0)continue;
    if(k==='other'&&/^deers?$/.test(x)&&q>1){
      if(n.bucks===null&&n.does===null&&total===null){total=q;after=1;continue}
      if(/^(total|altogether|overall)$/.test(w[i+1]||'')||w[i+1]==='in'&&w[i+2]==='all'){total=q;after=1;continue}
    }
    if(k==='other'&&x==='deer'&&q===0){total??=0;continue}
    add(k,q);
  }
  const s=w.join(' ');
  if(n.bucks===null&&n.does===null&&n.other===null&&total===null&&!vague.size){
    const m=/\b(?:saw|seen|had) (\d+)(?= (?:this|last|yesterday|today|total|all|on|at|in|and|of them|come|coming|before|by|from|walk|cross)\b| [.,;!?]|$)/.exec(s);
    if(m)n.other=+m[1];
    else if(/\b(?:didnt|did not|never|dont|havent|hadnt) (?:even )?(?:see|saw|seen) (?:a )?(?:single )?(?:anything|thing|nothing|squat|jack|much of anything|0|1)\b|\b(?:saw|seen|had) (?:absolutely )?(?:nothing|squat|0)\b|\bskunked\b|\bnothing (?:moved|moving|came|showed|out there)\b|\b(?:nothing|goose egg)$|\bno deer\b/.test(s))total=0;
  }
  if(total!==null){
    const known=(n.bucks||0)+(n.does||0)+(n.other||0);
    if(total===0){if(!known&&!vague.size){n.bucks=0;n.does=0;n.other=0}}
    else if(known<=total){if(total-known||n.bucks===null&&n.does===null)n.other=(n.other||0)+total-known}
    else ask.push(`You said ${total} deer, but the rest adds up to ${known}`);
  }
  const nm={bucks:'bucks',does:'does',other:'deer'};
  for(const k of vague){n[k]=null;ask.push(`How many ${nm[k]}?`)}
  return n;
}

export function when(w,now){
  const s=' '+w.filter(x=>!punct(x)).join(' ')+' ';let d=null;const day=k=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+k,12),has=r=>r.test(s);
  const found=[];const put=x=>{if(x&&+x<=+day(0)+6e4)found.push(+x);else if(x)found.push(null)};
  if(has(/ day before yesterday /))put(day(-2));else if(has(/ yesterday | last night | last evening /))put(day(-1));
  if(has(/ (?:today|tonight|this morning|this evening|this afternoon|just got (?:back|in|down|out)) /))put(day(0));
  let m=/ (\d+|a) days? ago /.exec(s);if(m)put(day(-(m[1]==='a'?1:+m[1])));
  m=new RegExp(` (last |this past |this |on )?(${DAYS.join('|')})(?:s)? `).exec(s);
  if(m){let k=(now.getDay()-DAYS.indexOf(m[2])+7)%7;if(!k&&/last|past/.test(m[1]||''))k=7;put(day(-k))}
  const md=(mo,da)=>{let x=new Date(now.getFullYear(),mo,da,12);if(x.getDate()!==da)return null;if(+x>+day(0)+6e4)x=new Date(now.getFullYear()-1,mo,da,12);return x};
  m=new RegExp(` (${MON.join('|')}|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec) (\\d{1,2})(?:st|nd|rd|th)? `).exec(s);
  if(m)put(md(MON.findIndex(x=>x.startsWith(m[1].slice(0,3))),+m[2]));
  else if((m=/ the (\d{1,2})(?:st|nd|rd|th) /.exec(s))){let x=new Date(now.getFullYear(),now.getMonth(),+m[1],12);if(+x>+day(0)+6e4)x=new Date(now.getFullYear(),now.getMonth()-1,+m[1],12);if(x.getDate()===+m[1])put(x)}
  if(has(/ christmas eve /))put(md(11,24));else if(has(/ christmas(?: day| morning| evening)? /)&&!has(/ (?:after|before|since) christmas /))put(md(11,25));
  if(has(/ thanksgiving(?: day| morning| evening)? /)&&!has(/ (?:after|before|since) thanksgiving /)){const y=now.getMonth()<10?now.getFullYear()-1:now.getFullYear(),f=new Date(y,10,1,12);put(new Date(y,10,1+(11-f.getDay())%7+21,12))}
  const u=[...new Set(found)];if(u.length===1&&u[0])d=new Date(u[0]);
  const am=has(/ (?:morning|am|sunrise|daybreak|daylight|dawn|sunup|first light|breakfast) /),pm=has(/ (?:evening|afternoon|tonight|last night|pm|sunset|dusk|sundown|(?:til|till|until|to|before|at) dark|last light) /);
  return {date:d,when:am===pm?null:am?'am':'pm',two:am&&pm};
}

const KIND={stand:'stand',stands:'stand',blind:'blind',blinds:'blind',chair:'chair',ladder:'stand'},FILL=set('the a an my our tree spot at by on of old set setup place box ladder popup pop up '+Object.keys(KIND).join(' '));
const like=(a,b)=>{a=a.replace(/s$/,'');b=b.replace(/s$/,'');if(a===b)return true;if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>1)return false;
  let i=0,j=0,e=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++}else{if(++e>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}}return e+(a.length-i)+(b.length-j)<=1};
export function place(w,spots,loose){
  const hits=[];
  spots.forEach(p=>{
    const nw=words(p.name||''),key=nw.filter(x=>!FILL.has(x)&&!punct(x));
    for(let i=0;i<w.length;i++){
      let got=0,end=i;
      if(key.length){
        if(!key.some(k=>like(k,w[i])))continue;
        const left=[...key];for(let j=i;j<Math.min(w.length,i+key.length+3)&&!punct(w[j]);j++){const f=left.findIndex(k=>like(k,w[j]));if(f>=0){left.splice(f,1);got++;end=j}}
      }else if(KIND[w[i]]!==p.type)continue;
      const kind=KIND[w[end]]||KIND[w[end+1]]||(w[end+1]==='tree'?KIND[w[end+2]]:null);
      let b=i-1;while(b>=0&&(FILL.has(w[b])&&!/^(at|on|by)$/.test(w[b])||/^(big|same|usual|\d+)$/.test(w[b])))b--;
      if(!key.length&&w[i-1]&&!/^(the|my|our|a|tree|ladder|box|up|same|in|at)$/.test(w[i-1]))continue; // "creek stand" is not the unnamed stand
      const lead=w.slice(Math.max(0,b-2),b+1).join(' ');
      const alone=(b<0||punct(w[b]))&&(!w[end+1]||punct(w[end+1]));
      const strong=!!kind||alone||loose&&(b<0||punct(w[b]))&&got===key.length||/\b(sat|sit|sitting|hunted|hunting|hunt|hit|went)\b/.test(lead)&&!/\b(saw|came|coming|from|toward|towards)$/.test(lead)||/\b(at|in|to|on|by)$/.test(lead)&&!/\b(saw|came|coming|ran|crossed|walked|went|go|down|shot|deer|does?|bucks?|over|headed|back|cross|crossing)\b/.test(lead);
      if(!strong)continue;
      if(kind&&p.type&&kind!==p.type&&!nw.some(x=>KIND[x]===kind)){hits.push({p,bad:1});continue}
      hits.push({p,full:key.length?got===key.length:true,n:got,exact:key.length?1:0});
    }});
  const ok=hits.filter(h=>!h.bad),full=ok.filter(h=>h.full),pool=full.length?full:ok;if(!pool.length)return null;
  const mx=Math.max(...pool.map(h=>h.n)),top=[...new Set(pool.filter(h=>h.n===mx).map(h=>h.p))];
  if(top.length!==1)return null;
  // a second, different spot named just as clearly means we can't tell
  const others=full.filter(h=>h.p!==top[0]&&!words(h.p.name||'').filter(x=>!FILL.has(x)).every(k=>words(top[0].name||'').some(t=>like(t,k))));
  return others.length?null:top[0];
}
function took(w){
  const s=' '+w.join(' ')+' ',r=new RegExp(` (${TOOK}) (?:myself |me )?(?:(?:a|an|1|2|3|the|that|my|another|this) )?(?:(?!and |but |of )[a-z]+ ){0,2}?(?:bucks?|does?|deer|spike|1|2|him|her|it) `,'g');let m;
  const lost=/ (?:couldnt|didnt|cant|never) (?:find|found|recover)| lost (?:the )?(?:blood|him|her|it|trail)| still looking| no blood /.test(s);
  while((m=r.exec(s))){
    const pre=s.slice(0,m.index+1).split(/[.,;!?]/).pop().trim().split(' ').slice(-4).join(' '),post=s.slice(m.index+m[0].length-1);
    if(/\b(didnt|not|never|almost|nearly|could|couldve|should|shouldve|would|wouldve|couldnt|dont|havent|if|dad|brother|buddy|friend|uncle|cousin|grandpa|neighbor)\b/.test(pre))continue;
    if(/^ (?:on (?:camera|video|film|my phone)|with my (?:phone|camera))/.test(post)||/^ [.,]? ?(?:but |and )?(?:i )?missed/.test(post))continue;
    if((m[1]==='got'||m[1]==='took')&&/ (?:it|1) $/.test(m[0])&&/^ (?:of|in|on|out|all|down|slow|easy)/.test(post))continue;
    if(m[1]==='got'&&/ got (?:it|her|him) $/.test(m[0]))continue;
    return lost?null:true;
  }
  return false;
}
export function hear(text,spots,now=new Date()){
  const w=words(text),ask=[],n=count(w,ask),t=when(w,now),p=place(w,spots),k=took(w);
  if(!p)ask.unshift('Which spot?');
  if(!t.when)ask.unshift('Morning or evening?');
  if(!t.date)ask.unshift('What day?');
  if(n.bucks===null&&n.does===null&&n.other===null&&!ask.some(a=>/^How many/.test(a)))ask.push('How many deer?');
  if(k===null)ask.push('Did you recover the deer?');
  return {pin:p?p.id:null,date:t.date,when:t.when,...n,took:k===true,ask,notes:String(text).trim()};
}
