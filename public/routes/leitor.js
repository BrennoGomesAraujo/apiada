import {isDark} from '../community.js';
import {context} from '../route-context.js';
import {copyText} from '../interactions.js';
import {ruleTitle} from '../story.js';
import {enhanceCards} from '../social.js';
import {notify} from '../notifications.js';
export default async function render(main,route){
 const {el,api,button,card,names}=context(main,route);
 const id=route.split('/').at(-1);
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw Error('Conteúdo não encontrado.');
 let item;
 try{({data:item}=await api('contents/'+id+'?intensity=any&safe=false'));}
 catch(e){if(!main.isConnected)return;const box=el('article',undefined,'reader card');const back=el('a','← Explorar','secondary');back.href='/explorar';box.append(back,el('h1',e.code==='NOT_FOUND'?'Esse texto não está mais aqui.':'Não deu para abrir agora.'),el('p',e.code==='NOT_FOUND'?'Ele pode ter sido removido ou ainda estar em análise.':'Confira a conexão e tente de novo.','muted'));if(e.code!=='NOT_FOUND')box.append(button('Tentar novamente',()=>render(main,route)));main.append(box);return;}
 if(!main.isConnected)return;
 if(item.intensity&&item.intensity!=='light'&&!isDark()){const box=el('article',undefined,'reader card');const back=el('a','← Explorar','secondary');back.href='/explorar';box.append(back,el('h1','Conteúdo do modo Dark'),el('p','Este texto é para maiores de 18 anos. Entre no modo Dark (a chama no topo) para ler.','muted'));main.append(box);return;}
 const article=el('article',undefined,'reader card');
 const back=el('a','← Explorar','secondary');back.href='/explorar';
 const text=item.content||item.setup||'';
 const title=item.title||((item.content?.length>280)?ruleTitle(text):names[item.type]||'Uma dose de humor');
 article.append(back,el('div',names[item.type]||'Conteúdo','eyebrow'),el('h1',title));
 const by=el('p',item.author_name||'Comunidade Apiada','muted');article.append(by);
 const body=el('div',undefined,'reader-body');for(const line of text.split(/\n\s*\n/))body.append(el('p',line,line.startsWith('—')?'speech':undefined));
 const controls=el('div',undefined,'actions');let size=19;const font=d=>{size=Math.min(28,Math.max(16,size+d));body.style.setProperty('--reader-size',size+'px');};
 controls.append(button('A−',()=>font(-1)),button('A+',()=>font(1)));
 if('speechSynthesis' in window){let utterance;const listen=button('Ouvir',()=>{if(speechSynthesis.speaking){speechSynthesis.cancel();listen.textContent='Ouvir';return;}utterance=new SpeechSynthesisUtterance(text+(item.punchline?'\n'+item.punchline:''));utterance.lang='pt-BR';utterance.onend=()=>listen.textContent='Ouvir';speechSynthesis.speak(utterance);listen.textContent='Parar';});controls.append(listen);window.addEventListener('pagehide',()=>speechSynthesis.cancel(),{once:true});}
 article.append(controls,body);
 if(item.punchline){const response=el('p',item.punchline,'answer');response.hidden=true;article.append(button('Revelar resposta',()=>{response.hidden=!response.hidden;}),response);}
 const share=el('a','Mandar no zap ↗','secondary');share.href='https://wa.me/?text='+encodeURIComponent(text+'\n'+(item.punchline||'')+'\n'+location.href);share.target='_blank';share.rel='noopener noreferrer';
 const actions=el('div',undefined,'direct-actions');actions.append(share,button('Copiar link',async()=>{try{await copyText(location.href);notify('Link copiado!','success');}catch{notify('Copie o endereço na barra do navegador.','info');}}));article.append(actions);
 main.append(article);await enhanceCards(main,[item]);
}
