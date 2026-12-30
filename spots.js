/* Kinds of pins, and which ones count as hunting spots for deer or ducks */
import {S,uid} from './store.js';

export const T={
 stand:['Tree stand','#ff9b52','<path d="M8 21V3M14 21V3M8 8h6M8 13h6M8 18h6M14 6h6"/>'],
 blind:['Blind','#ffb36b','<path d="M3 20 12 5l9 15zM10 20v-5h4v5"/>'],
 chair:['Chair spot','#ffc98f','<path d="M7 4v9h10M7 20v-7M17 20v-7M7 9h8"/>'],
 feeder:['Feeder','#f0d25a','<path d="M7 4h10v7l-3 3h-4l-3-3zM9 14l-3 7M15 14l3 7"/>'],
 scrape:['Scrape','#d99a6c','<path d="M4 17c5 4 11 4 16 0M8 5v7M12 4v8M16 5v7"/>'],
 rub:['Rub','#d8b98a','<path d="M9 3v18M15 3v18M9 9l6 2M9 13l6 2"/>'],
 bed:['Bedding','#a9cf86','<path d="M12 3 6 11h3l-4 6h14l-4-6h3zM12 17v4"/>'],
 cross:['Crossing','#e8e2cf','<path d="M3 8h18M3 14h18M6 5v14M18 5v14M12 21V11M9 14l3-3 3 3"/>'],
 food:['Food or field','#c6dc72','<path d="M12 21V8M12 12c-4 0-6-2-6-6 4 0 6 2 6 6zM12 16c4 0 6-2 6-6-4 0-6 2-6 6z"/>'],
 cam:['Trail cam','#8ecbe6','<path d="M4 7h4l2-2h4l2 2h4v12H4z"/><circle cx="12" cy="13" r="3.4"/>'],
 water:['Water','#7fbfe8','<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>'],
 other:['Gate, truck, other','#ffffff','<path d="M6 21V4h12l-3 4 3 4H6"/>']};
export const TD={
 blind:['Duck blind','#ffb36b','<path d="M3 19h18M5 19v-7h14v7M5 12l2-5M10 12V6M14 12l1-6M19 12l-2-4"/>'],
 pond:['Pond','#7fbfe8','<ellipse cx="12" cy="13" rx="9" ry="5.5"/><path d="M8 13c1-1 2-1 3 0s2 1 3 0"/>'],
 slough:['Slough or marsh','#9fd0b8','<path d="M3 18h18M6 18c0-5-1-8-2-10M9 18V6M9 6v4M14 18c0-5 1-8 2-10M18 18v-6"/>'],
 river:['River or creek','#6fb4dc','<path d="M8 3c5 4-5 6 0 10s-3 5 0 8M15 3c5 4-5 6 0 10s-3 5 0 8"/>'],
 field:['Field','#c6dc72','<path d="M12 21V8M12 12c-4 0-6-2-6-6 4 0 6 2 6 6zM12 16c4 0 6-2 6-6-4 0-6 2-6 6z"/>'],
 roost:['Roost','#c9b6ea','<path d="M19 14A8 8 0 1 1 10 5a6.5 6.5 0 0 0 9 9z"/>'],
 cam:['Trail cam','#8ecbe6','<path d="M4 7h4l2-2h4l2 2h4v12H4z"/><circle cx="12" cy="13" r="3.4"/>'],
 other:['Gate, truck, other','#ffffff','<path d="M6 21V4h12l-3 4 3 4H6"/>']};
export const duck=()=>S.set.mode==='duck',isD=p=>p.g==='duck',typ=p=>(isD(p)?TD:T)[p.type]||T.other;
export const ic=t=>`<svg viewBox="0 0 24 24">${t[2]}</svg>`;
export const modeSw=()=>`<div class="mode" role="group" aria-label="What you're hunting"><button data-mode="deer" aria-pressed="${!duck()}">Deer</button><button data-mode="duck" aria-pressed="${duck()}">Ducks</button></div>`;
export const SPOT=p=>(isD(p)?['blind','pond','slough','river','field']:['stand','blind','chair']).includes(p.type);
export const spots=()=>S.pins.filter(p=>isD(p)===duck()&&SPOT(p));
export const pname=p=>p.name||typ(p)[0];
export const newPin=ll=>({id:uid(),type:duck()?'blind':'stand',name:'',notes:'',lat:ll.lat,lng:ll.lng,deer:[],...(duck()?{g:'duck',face:[]}:{})});
