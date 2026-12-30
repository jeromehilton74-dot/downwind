/* Screen helpers: finding things, words for times, the pop-up sheet and the short message */
export const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
export const tm=d=>d?d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'none';
export const wd=d=>d.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'});
let toastT;
export function toast(t,ms=3500){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);if(ms)toastT=setTimeout(()=>e.hidden=true,ms)}
export const bars=r=>{const mx=Math.max(...r.map(q=>q.a),1);return r.map(q=>`<div class="stat"><span>${esc(q.k)}</span><div class="t"><b style="width:${q.a/mx*100}%"></b></div><span>${q.a.toFixed(1)} <small class="dim">in ${q.n}</small></span></div>`).join('')}; // name, bar, average
const XB='<button class="x" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
export function sheet(title,html){$('#sheet-in').innerHTML=`<div class="top"><h2>${title}</h2>${XB}</div>${html}`;$('#sheet').hidden=false;$('#sheet-in').scrollTop=0}
export const shut=()=>{$('#sheet').hidden=true};
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet'||e.target.closest('[data-close]'))shut()});
export const arrow=d=>`<svg viewBox="0 0 24 24" style="transform:rotate(${Math.round(d)}deg)" aria-hidden="true"><path d="M12 2v19M6 15l6 6 6-6"/></svg>`;
export const hr=t=>new Date(t).toLocaleTimeString([],{hour:'numeric'});
export const day0=i=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate()+i,12)};
export const spanX=(a,b)=>{const f=t=>{const d=new Date(t);return d.toLocaleTimeString([],d.getMinutes()?{hour:'numeric',minute:'2-digit'}:{hour:'numeric'})},p=f(a),q=f(b);return p.slice(-2)===q.slice(-2)?p.replace(/\s?[AP]M$/i,'')+' to '+q:p+' to '+q}; // exact, so it never runs past sunset
