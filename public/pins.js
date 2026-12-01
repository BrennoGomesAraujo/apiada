import {tone} from './masonry.js';
/* A pin: the whole tile opens the text. Short texts read big, like a quote post; long ones show a preview. */
const NAMES={joke:'Piada',pun:'Trocadilho',quote:'Frase',fact:'Fato',curiosity:'Curiosidade',riddle:'Charada',proverb:'Provérbio',reflection:'Reflexão',advice:'Conselho',motivation:'Motivação',saying:'Ditado','pickup-line':'Cantada'};
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
export function pin(item,{label}={}){
 const a=make('a',null,'pin tone-'+tone(item.id));a.href='/p/'+encodeURIComponent(item.id);a.dataset.id=item.id;
 const text=(item.content||item.setup||'').trim();
 const size=text.length<70?'xl':text.length<150?'lg':text.length<320?'md':'sm';a.classList.add('pin-'+size);
 a.append(make('span',label||[NAMES[item.type]||item.type,item.category].filter(Boolean).join(' · '),'pin-kind'));
 a.append(make('p',text,'pin-text'));
 if(item.punchline)a.append(make('span','Toque para ver a resposta','pin-hint'));
 if(text.length>320)a.append(make('span','Ler tudo · '+Math.max(1,Math.round(text.split(/\s+/).length/200))+' min','pin-hint'));
 const who=item.author_name||'Comunidade Apiada';const foot=make('span',null,'pin-foot');foot.append(make('span',who.slice(0,1).toUpperCase(),'pin-avatar'),make('span',who,'pin-author'));a.append(foot);
 return a;
}
