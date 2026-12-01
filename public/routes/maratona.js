import {contentQuery} from '../community.js';
import {context} from '../route-context.js';
import {enhanceCards,skeleton} from '../social.js';
export default async function render(main,route){
 const {el,api,button,card,heading}=context(main,route);main.classList.add('marathon-shell');
 heading('Maratona.','Uma piada de cada vez.');
 const host=el('div',undefined,'marathon-host');const status=el('p','Carregando…','marathon-progress');status.setAttribute('aria-live','polite');
 const tools=el('div',undefined,'marathon-actions');let items=[],index=0,page=1,exhausted=false,pending=null,rendering=0;
 const prev=button('← Anterior',()=>move(-1)),next=button('Próxima →',()=>move(1),'primary');tools.append(prev,next);main.append(host,tools,status);skeleton(host,1);
 async function fetchMore(){if(exhausted)return;if(pending)return pending;pending=(async()=>{const r=await api('contents?'+contentQuery('page='+page+'&limit=12&count=0'));const known=new Set(items.map(x=>x.id));items.push(...r.data.filter(x=>!known.has(x.id)));page++;exhausted=r.data.length<12;})().finally(()=>pending=null);return pending;}
 async function draw(){const seq=++rendering;prev.disabled=index===0;next.disabled=false;status.textContent='Conteúdo '+(index+1);if(!items[index]){host.replaceChildren(el('p','Você viu tudo por hoje. Volte mais tarde!','notice'));next.disabled=true;return;}const current=items[index],c=card(current);c.classList.add('marathon-card');host.replaceChildren(c);await enhanceCards(host,[current]);if(seq!==rendering||!main.isConnected)return;if(items.length-index<=4&&!navigator.connection?.saveData)fetchMore().catch(()=>{});}
 let moving=false;async function move(delta){if(moving||index+delta<0)return;moving=true;try{if(index+delta>=items.length)await fetchMore();if(index+delta>=items.length){status.textContent='Você viu tudo por hoje.';next.disabled=true;return;}index+=delta;await draw();}catch(e){status.textContent=e.message;}finally{moving=false;}}
 // Scoped keyboard handling: remove the listener when leaving the route.
 const onKey=e=>{if(!main.isConnected){document.removeEventListener('keydown',onKey);return;}if(/INPUT|TEXTAREA|SELECT|BUTTON|A/.test(e.target?.tagName||'')||e.target?.isContentEditable||document.querySelector('dialog[open]'))return;if(['ArrowDown','ArrowRight','j','ArrowUp','ArrowLeft','k'].includes(e.key)){e.preventDefault();move(['ArrowDown','ArrowRight','j'].includes(e.key)?1:-1);}};document.addEventListener('keydown',onKey);
 let start=0;host.addEventListener('touchstart',e=>{start=e.changedTouches[0].clientY;},{passive:true});host.addEventListener('touchend',e=>{const d=start-e.changedTouches[0].clientY;if(Math.abs(d)>65)move(d>0?1:-1);},{passive:true});
 await fetchMore();await draw();
}
