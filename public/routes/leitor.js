import {isDark,mountComments} from '../community.js';
import {context} from '../route-context.js';
import {copyText} from '../interactions.js';
import {ruleTitle} from '../story.js';
import {enhanceCards} from '../social.js';
import {notify} from '../notifications.js';
export default async function render(main,route){
 const {el,api,button,card,names}=context(main,route);
 const id=route.split('/').at(-1);
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw Error('Conteúdo não encontrado.');
 main.replaceChildren();   // a route can be rendered twice in a row (mode change, retry): the last one wins, never a stack
 const failBox=(title,text,retry)=>{const box=el('article',undefined,'reader card');const back=el('a','← Explorar','secondary');back.href='/explorar';box.append(back,el('h1',title),el('p',text,'muted'));if(retry)box.append(button('Tentar novamente',()=>render(main,route)));main.replaceChildren(box);};
 let item;
 try{
  // Dark texts are only served to a session in Dark mode (the server decides); everyone else asks for the plain, safe version
  const wide=isDark()?'?intensity=any&safe=false':'';
  try{({data:item}=await api('contents/'+id+wide));}
  catch(e){if(wide&&['NOT_FOUND','DARK_NOT_ALLOWED'].includes(e.code))({data:item}=await api('contents/'+id));else throw e;}
 }catch(e){if(!main.isConnected)return;
  if(e.code==='DARK_NOT_ALLOWED')return failBox('Conteúdo do modo Dark','Este texto é para maiores de 18 anos. Entre na sua conta e ative o modo Dark (a chama no topo) para ler.');
  if(e.code==='NOT_FOUND')return failBox('Esse texto não está mais aqui.','Ele pode ter sido removido ou estar em revisão após uma denúncia.');
  return failBox('Não deu para abrir agora.',e.message||'Confira a conexão e tente de novo.',true);}
 if(!main.isConnected)return;
 main.replaceChildren();
 const thread=el('div',undefined,'thread');
 const text=item.content||item.setup||'';
 const long=(item.content?.length>280);
 const bar=el('header',undefined,'thread-bar');
 const back=el('a',undefined,'thread-back');back.href='/explorar';back.setAttribute('aria-label','Voltar');back.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
 bar.append(back,el('h1',names[item.type]||'Conteúdo','thread-title'));
 const article=el('article',undefined,'reader card tweet');
 const authorName=item.author_name||'Comunidade Apiada';
 const head=el('div',undefined,'tw-head');
 const avatar=el('div',authorName.slice(0,1).toUpperCase(),'avatar big');
 const who=el('div',undefined,'tw-who');who.append(el('strong',authorName),el('span',[names[item.type],{light:'Leve',moderate:'Moderado',dark:'Dark'}[item.intensity],item.category].filter(Boolean).join(' · '),'muted'));
 head.append(avatar,who);article.append(head);
 if(long){const t=item.title||ruleTitle(text);if(t)article.append(el('h2',t,'tw-story-title'));}
 const body=el('div',undefined,'reader-body'+(text.length<140?' short':''));for(const line of text.split(/\n\s*\n/))body.append(el('p',line,line.startsWith('—')?'speech':undefined));
 article.append(body);
 if(item.punchline){const response=el('p',item.punchline,'answer');response.hidden=true;const reveal=button('Revelar resposta',()=>{response.hidden=!response.hidden;reveal.textContent=response.hidden?'Revelar resposta':'Ocultar resposta';},'primary');article.append(reveal,response);}
 if(item.created_at){const d=new Date(item.created_at);if(!isNaN(d))article.append(el('p',d.toLocaleString('pt-BR',{hour:'2-digit',minute:'2-digit'})+' · '+d.toLocaleDateString('pt-BR',{day:'numeric',month:'short',year:'numeric'}),'tw-time muted'));}
 const controls=el('div',undefined,'tw-tools');let size=19;const font=d=>{size=Math.min(30,Math.max(15,size+d));body.style.setProperty('--reader-size',size+'px');body.classList.remove('short');};
 controls.append(button('A−',()=>font(-1),'ghost'),button('A+',()=>font(1),'ghost'));
 if('speechSynthesis' in window){let utterance;const listen=button('Ouvir',()=>{if(speechSynthesis.speaking){speechSynthesis.cancel();listen.textContent='Ouvir';return;}utterance=new SpeechSynthesisUtterance(text+(item.punchline?'\n'+item.punchline:''));utterance.lang='pt-BR';utterance.onend=()=>listen.textContent='Ouvir';speechSynthesis.speak(utterance);listen.textContent='Parar';},'ghost');controls.append(listen);window.addEventListener('pagehide',()=>speechSynthesis.cancel(),{once:true});}
 const share=el('a','Zap ↗','ghost');share.href='https://wa.me/?text='+encodeURIComponent(text+'\n'+(item.punchline||'')+'\n'+location.href);share.target='_blank';share.rel='noopener noreferrer';
 const copyLink=button('Copiar link',async()=>{try{await copyText(location.href);copyLink.textContent='Link copiado ✓';setTimeout(()=>{copyLink.textContent='Copiar link'},1800);}catch{notify('Copie o endereço na barra do navegador.','info');}},'ghost');
 controls.append(share,copyLink);article.append(controls);
 thread.append(bar,article);main.append(thread);await enhanceCards(thread,[item]);
 if(item.intensity==='light'&&!item.flags?.length){const sec=el('section',undefined,'reader-comments');sec.append(el('h2','Respostas','replies-title'));thread.append(sec);mountComments(item,sec).catch(()=>{});}
}
