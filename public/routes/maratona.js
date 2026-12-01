import {calm} from '../motion-pref.js';
import {contentQuery} from '../community.js';
import {context} from '../route-context.js';
import {enhanceCards,skeleton} from '../social.js';

/* Maratona — a deck you drag sideways.
   Drag right (or press →) for the next text, drag left (or press ←) to go back.
   Every card is a spring: it follows the finger, carries the release velocity, and the cards under it
   rise as it leaves. The next cards are fetched and rendered ahead of time, so a swipe never waits. */

const STIFF=210,DAMP=23;           // resting spring
const FLING=95,FLING_DAMP=15;      // a card leaving the deck: loose, keeps its momentum
const AHEAD=7;                     // fetch the next page when this few cards are left
const WINDOW=[-1,0,1,2];           // cards kept rendered: previous, current, next, the one after

/* the first page is requested before the route opens (hover, touch or idle), so opening the deck is usually instant */
let head=null;
const firstQuery=()=>'random?'+contentQuery('amount=10&exclude_ids=');
export function prefetch(){const q=firstQuery();if(head&&head.q===q&&Date.now()-head.at<20000)return;head={q,at:Date.now(),p:fetch('/v1/'+q,{headers:{'Content-Type':'application/json'}}).then(r=>r.ok?r.json():Promise.reject(Error('x'))).then(j=>j.success?j:Promise.reject(Error('x')))};head.p.catch(()=>{head=null;});}

export default async function render(main,route){
 const {el,api,button,card,heading}=context(main,route);main.classList.add('marathon-shell');
 heading('Maratona.','Arraste: direita avança, esquerda volta.');
 const still=calm();
 const stage=el('div',undefined,'deck');stage.setAttribute('role','group');stage.setAttribute('aria-roledescription','carrossel');stage.setAttribute('aria-label','Maratona de textos');
 const status=el('p','Carregando…','marathon-progress');status.setAttribute('aria-live','polite');
 const tools=el('div',undefined,'marathon-actions');
 const prev=button('← Voltar',()=>go(-1)),next=button('Próxima →',()=>go(1),'primary');tools.append(prev,next);
 main.append(stage,tools,status);skeleton(stage,1);

 let items=[],index=0,page=1,exhausted=false,pending=null;
 const slots=new Map();            // index → {el,x,y,r,s,o,vx,vy,vr,vs,vo,dragging,drop}
 let raf=0,last=0;

 /* ── data: always one page ahead ─────────────────────────────────────────────── */
 async function fetchMore(){
  if(exhausted)return;if(pending)return pending;
  pending=(async()=>{
   let r;const q='random?'+contentQuery('amount=10&exclude_ids='+items.slice(-100).map(x=>x.id).join(','));
   if(page===1&&head&&head.q===q&&Date.now()-head.at<20000){try{r=await head.p;}catch{r=null;}head=null;}
   if(!r)r=await api(q);
   const known=new Set(items.map(x=>x.id));items.push(...r.data.filter(x=>!known.has(x.id)));
   page++;exhausted=r.data.length<10;
  })().finally(()=>{pending=null;});
  return pending;
 }
 const total=()=>items.length+(exhausted?1:0);   // the last slot is the "you saw everything" card
 const ensure=()=>{const left=items.length-index;if(left<2||(left<=AHEAD&&!navigator.connection?.saveData))fetchMore().then(fill).catch(()=>{});};

 /* ── cards ───────────────────────────────────────────────────────────────────── */
 function build(i){
  if(slots.has(i)||i<0||i>=total())return;
  const wrap=el('div',undefined,'deck-slot');
  if(i>=items.length){wrap.append(el('p','Você viu tudo por hoje. Volte mais tarde!','notice'));wrap.firstChild.classList.add('card','marathon-card','deck-end');}
  else{const c=card(items[i]);c.classList.add('marathon-card');c.querySelector('.story-excerpt')?.classList.remove('story-excerpt');c.querySelector('.read-story')?.remove();wrap.append(c);requestAnimationFrame(()=>fit(wrap));enhanceCards(wrap,[items[i]]).then(()=>fit(wrap)).catch(()=>{});}
  const W=stage.clientWidth||360;
  const s={el:wrap,x:i<index?-W*1.4:0,y:0,r:0,s:.9,o:0,vx:0,vy:0,vr:0,vs:0,vo:0,dragging:false,i};
  slots.set(i,s);stage.append(wrap);paint(s);
 }
 function fill(){
  for(const k of WINDOW)build(index+k);
  for(const [i,s] of slots)if(i<index-1||i>index+3){s.el.remove();slots.delete(i);}
  ensure();wake();
 }
 const W=()=>stage.clientWidth||360;
 /* the whole text must fit inside the card: the biggest size (up to 34 px) at which nothing overflows, never below 12 px (beyond that the text scrolls inside the card) */
 function fit(wrap){
  const c=wrap.firstElementChild,body=c?.querySelector('.content');if(!body||!c.clientHeight)return;body.style.flex='1 1 auto';
  let lo=12,hi=Math.min(34,Math.max(19,W()/15)),best=lo;
  while(lo<=hi){const mid=(lo+hi)>>1;body.style.fontSize=mid+'px';if(body.scrollHeight<=body.clientHeight+1){best=mid;lo=mid+1;}else hi=mid-1;}
  body.style.fontSize=best+'px';
 }
 const refit=()=>{for(const s of slots.values())fit(s.el);};
 let rt=0;new ResizeObserver(()=>{cancelAnimationFrame(rt);rt=requestAnimationFrame(refit);}).observe(stage);
 document.fonts?.ready.then(refit);
 // where a card at offset k from the current one wants to be
 function target(s){
  const k=s.i-index,w=W();
  if(k===0)return {x:0,y:0,r:0,s:1,o:1};
  if(k===1)return {x:0,y:14,r:0,s:.95,o:1};
  if(k===2)return {x:0,y:28,r:0,s:.9,o:.55};
  if(k<0)return {x:(s.x>0?1:-1)*w*1.4,y:0,r:(s.x>0?1:-1)*16,s:1,o:0};
  return {x:0,y:34,r:0,s:.86,o:0};
 }
 function paint(s){
  s.el.style.transform=`translate3d(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px,0) rotate(${s.r.toFixed(2)}deg) scale(${s.s.toFixed(4)})`;
  s.el.style.opacity=Math.max(0,Math.min(1,s.o)).toFixed(3);
  s.el.style.zIndex=String(10-Math.abs(s.i-index)*2+(s.i<index?-5:0)+(s.dragging?5:0));
  const live=s.i===index;s.el.inert=!live;s.el.style.pointerEvents=live?'auto':'none';s.el.setAttribute('aria-hidden',live?'false':'true');
 }

 /* ── the spring loop: one rAF for the whole deck, parked when everything rests ─ */
 function wake(){if(!raf){last=performance.now();raf=requestAnimationFrame(tick);}}
 function step(s,t,key,vkey,stiff,damp,dt,scale=1){
  const f=-stiff*(s[key]-t)-damp*s[vkey];s[vkey]+=f*dt;s[key]+=s[vkey]*dt;
  return Math.abs(s[vkey])*scale>.02||Math.abs(s[key]-t)*scale>.02;
 }
 function tick(now){
  raf=0;if(!main.isConnected)return;
  const dt=Math.min(.032,(now-last)/1000);last=now;let busy=false;
  for(const s of slots.values()){
   if(s.dragging){paint(s);busy=true;continue;}
   const t=target(s),leaving=s.drop;
   const k=leaving?FLING:STIFF,d=leaving?FLING_DAMP:DAMP;
   if(still){Object.assign(s,t,{vx:0,vy:0,vr:0,vs:0,vo:0});}
   else{
    const a=step(s,t.x,'x','vx',k,d,dt,1),b=step(s,t.y,'y','vy',k,d,dt,1),c=step(s,t.r,'r','vr',k,d,dt,4),e=step(s,t.s,'s','vs',STIFF,DAMP,dt,400),o=step(s,t.o,'o','vo',STIFF*1.4,DAMP*1.2,dt,400);
    busy=busy||a||b||c||e||o;
   }
   // a card that left to the right waits invisibly on the left, ready to come back
   if(s.i<index&&s.o<.02&&Math.abs(s.x)>W()){s.x=-W()*1.4;s.r=-16;s.vx=s.vr=0;s.drop=false;}
   if(Math.abs(s.x-t.x)<2)s.drop=false;
   paint(s);
  }
  if(busy)raf=requestAnimationFrame(tick);
 }

 /* ── moving through the deck ────────────────────────────────────────────────── */
 let moving=false;
 async function go(delta,kick=0){
  if(moving)return;
  const to=index+delta;
  if(to<0||to>=total()){bounce(delta);return;}
  if(to>=items.length&&!exhausted){moving=true;try{await fetchMore();}catch(e){status.textContent=e.message;}finally{moving=false;}if(to>=total()){bounce(delta);return;}}
  const cur=slots.get(index);
  if(cur){cur.drop=delta>0;if(delta>0){cur.vx+=kick||2400;cur.vr+=kick?kick/60:60;}}
  index=to;fill();
  const now=slots.get(index);if(now&&delta<0){now.x=-W()*1.1;now.r=-10;now.o=.4;}   // coming back from the left
  label();
 }
 function bounce(delta){const c=slots.get(index);if(!c)return;c.vx+=delta*900;c.vr+=delta*24;wake();}
 function label(){
  prev.disabled=index===0;next.disabled=index>=total()-1&&exhausted;
  status.textContent=index>=items.length?'Fim da maratona':'Texto '+(index+1);
 }

 /* ── dragging ───────────────────────────────────────────────────────────────── */
 let drag=null,suppress=false;
 stage.addEventListener('pointerdown',e=>{
  if(e.button!==0&&e.pointerType==='mouse')return;
  const s=slots.get(index);if(!s||!s.el.contains(e.target))return;
  drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,s,live:false,trail:[[performance.now(),e.clientX]]};
 });
 stage.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x0,dy=e.clientY-drag.y0;
  if(!drag.live){
   if(Math.abs(dx)<7&&Math.abs(dy)<7)return;
   if(Math.abs(dy)>Math.abs(dx)*1.2){drag=null;return;}             // that is a scroll, leave it alone
   drag.live=true;drag.s.dragging=true;drag.s.vx=drag.s.vy=drag.s.vr=0;try{stage.setPointerCapture(e.pointerId);}catch{}stage.classList.add('dragging');
  }
  const s=drag.s,w=W();
  s.x=dx;s.y=Math.max(-40,Math.min(40,dy*.3));s.r=Math.max(-22,Math.min(22,dx/w*26));
  const p=Math.min(1,Math.abs(dx)/(w*.45));
  const n=slots.get(index+1);if(n&&!n.dragging){n.s=.95+.05*p;n.y=14-14*p;}
  const t=drag.trail;t.push([performance.now(),e.clientX]);while(t.length>2&&t[0][0]<t[t.length-1][0]-90)t.shift();
  s.el.style.cursor='grabbing';wake();
 });
 const release=e=>{
  if(!drag||(e&&e.pointerId!==drag.id))return;
  const d=drag;drag=null;
  if(!d.live)return;
  suppress=true;setTimeout(()=>{suppress=false;},0);stage.classList.remove('dragging');
  const s=d.s,w=W(),t=d.trail;s.dragging=false;s.el.style.cursor='';
  const span=Math.max(16,t[t.length-1][0]-t[0][0]);const vx=(t[t.length-1][1]-t[0][1])/span*1000;   // px/s
  s.vx=vx;s.vr=vx/40;
  const far=Math.abs(s.x)>w*.28,fast=Math.abs(vx)>620;
  if((s.x>0&&(far||fast))||(vx>620&&s.x>-20)){go(1,Math.max(1200,vx));}
  else if((s.x<0&&(far||fast))||(vx<-620&&s.x<20)){if(index>0)go(-1);else{wake();}}
  wake();
 };
 stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);
 stage.addEventListener('click',e=>{if(suppress){e.stopPropagation();e.preventDefault();}},true);

 // Scoped keyboard handling: remove the listener when leaving the route.
 const onKey=e=>{
  if(!main.isConnected){document.removeEventListener('keydown',onKey);return;}
  if(/INPUT|TEXTAREA|SELECT|BUTTON|A/.test(e.target?.tagName||'')||e.target?.isContentEditable||document.querySelector('dialog[open]'))return;
  if(['ArrowRight','ArrowDown','j'].includes(e.key)){e.preventDefault();go(1);}
  else if(['ArrowLeft','ArrowUp','k'].includes(e.key)){e.preventDefault();go(-1);}
 };
 document.addEventListener('keydown',onKey);

 try{await fetchMore();}catch(e){stage.replaceChildren(el('p',e.message||'Não foi possível carregar.','notice error'),button('Tentar de novo',()=>{main.replaceChildren();render(main,route);}));status.textContent='';return;}
 stage.replaceChildren();
 if(!items.length){stage.append(el('p','Nada por aqui ainda.','notice'));status.textContent='';return;}
 fill();label();
 // keep the cards under the first one ready before the person's thumb gets there
 (window.requestIdleCallback||(f=>setTimeout(f,200)))(()=>{ensure();});
}
