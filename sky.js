/* The sky at the top of the Sits tab: the real light right now, and where the sun is between first and last legal light */
import {tm} from './ui.js';

const TONES={ // top, middle, horizon
  night:['#101c2b','#1b3044','#2f4a5a'],
  dawn:['#23304a','#a44f3a','#ffb765'],
  day:['#1f5068','#3f7c88','#b9cfae'],
  dusk:['#2b2745','#a8452f','#ff9a4a']};
const MIN=6e4;
export function phase(now,s){
  if(now<s.first||now>s.last)return 'night';
  if(now<+s.rise+60*MIN)return 'dawn';
  return now>+s.set-75*MIN?'dusk':'day';
}
/* bare oaks and cedars, laid out the same way every time */
function timber(n,seed,low,high){
  let r=seed,d='',x=-10;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  while(x<400){const h=low+rnd()*(high-low),w=n==='near'?17+rnd()*13:12+rnd()*9,y=80-h;
    d+=rnd()<.42?`M${x} 82L${x+w*.5} ${y-7}L${x+w} 82Z`:`M${x} 82V${y+w*.45}a${w*.5} ${w*.45} 0 0 1 ${w} 0V82Z`;x+=w*(.55+rnd()*.35)}
  return `<path d="${d}"/>`;
}
const FAR=timber('far',77,20,34),NEAR=timber('near',4242,10,22);
const STAND='<path d="M331 82V20h7v62zM318 82l5-44h3l-5 44zM314 38h20v3h-20zM316 24h2v14h-2z"/><path d="M319 74h12M320 64h11M321 54h10M322 46h9" fill="none" stroke="currentColor" stroke-width="2"/>'; // a ladder stand on a trunk
const reed=(x,h,b)=>`<path d="M${x} 82q${b*.3} ${-h*.6} ${b} ${-h}" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="${x+b-2.2}" y="${82-h-9}" width="4.4" height="12" rx="2.2" transform="rotate(${b} ${x+b} ${82-h})"/>`;
const REEDS=[[262,34,3],[272,46,-2],[281,38,5],[291,52,2],[300,40,-4],[309,48,6],[319,33,3],[330,43,-3],[341,30,5],[14,20,3],[24,28,-3],[33,18,4]].map(q=>reed(...q)).join('');
const BIRDS=[[214,14],[200,20],[228,19],[187,27],[242,25]].map(([x,y])=>`<path d="M${x-6} ${y-2}q4 -2 6 2q2 -4 6 -2" fill="none" stroke="currentColor" stroke-width="1.7"/>`).join('');
/* words sit on the dark top of the sky; the picture is only decoration, so screen readers skip it */
export function skyTop({now,s,ducks,sw,word,time,sub}){
  const p=s?phase(now,s):'night',lit=s&&p!=='night',f=lit?(now-s.first)/(s.last-s.first):0,[a,b,c]=TONES[p];
  return `<div class="now" data-sky="${p}" style="--a:${a};--b:${b};--c:${c}">${lit?`<i class="orb" style="left:${(10+80*f).toFixed(1)}%;bottom:${(22+34*Math.sin(Math.PI*f)).toFixed(0)}px"></i>`:''}<svg class="land" viewBox="0 0 390 80" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${ducks?`<g class="far">${FAR}</g><path class="water" d="M0 62h390v20H0z"/><g class="near">${BIRDS}${REEDS}<path d="M0 78h390v4H0z"/></g>`:`<g class="far">${FAR}</g><g class="near">${NEAR}${STAND}</g>`}</svg>${sw}<h1>${word}${time?` <b>${tm(time)}</b>`:''}</h1><p>${sub}</p></div>`;
}
