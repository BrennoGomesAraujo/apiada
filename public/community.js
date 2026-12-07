import {transitionTheme} from './theme-motion.js';
import {icon,setIcon} from './icons.js';
import {notify} from './notifications.js';
import {session} from './session.js';
export const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
export async function communityCall(path,body){const r=await fetch('/v1/'+path,{method:body===undefined?'GET':'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});const j=await r.json();if(!r.ok||!j.success)throw Object.assign(Error(j.error?.message||'Não foi possível concluir.'),{code:j.error?.code,status:r.status});return j.data;}
export function isDark(){return document.documentElement.dataset.mode==='dark';}
export function contentQuery(q=''){const p=new URLSearchParams(q);if(isDark()){if(!p.has('intensity')||p.get('intensity')==='light')p.set('intensity','any');p.set('safe','false');}else{p.set('intensity','light');p.set('safe','true');}return p.toString();}
function setMode(active){document.documentElement.dataset.mode=active?'dark':'clean';const b=document.querySelector('#dark-mode');if(b){b.setAttribute('aria-pressed',String(active));b.title=active?'Sair do Modo Dark':'Modo Dark · 18+';b.setAttribute('aria-label',b.title);}}
export async function mountMode(){const button=document.querySelector('#dark-mode');if(!button)return;
 const KEY='apiada-mode';const store=on=>{try{on?localStorage.setItem(KEY,'dark'):localStorage.removeItem(KEY);}catch{/* private mode */}};
 // Dark is remembered on this device so every page opens already dark; the server still decides what content is served and the check below corrects the cache.
 let cached=false;try{cached=localStorage.getItem(KEY)==='dark';}catch{}
 setMode(cached);
 // The server stays the authority, but the click never waits for it: the session and the mode status are
 // kept warm (idle, hover, touch), the effect starts on the same frame, and the write is reconciled behind it.
 let known,knownUntil=0,inflight;const warm=()=>{if(known&&Date.now()<knownUntil)return Promise.resolve(known);if(inflight)return inflight;inflight=(async()=>{try{const u=await session();if(!u)return known={user:null};const status=await communityCall('account/mode');knownUntil=Date.now()+45000;return known={user:u,status};}catch{return undefined;}finally{inflight=null;}})();return inflight;};
 const idle=window.requestIdleCallback||(f=>setTimeout(f,600));idle(()=>warm());for(const ev of ['pointerenter','touchstart','focus'])button.addEventListener(ev,()=>warm(),{passive:true});
 async function flip(on){const before=document.documentElement.dataset.mode==='dark';const write=communityCall('account/mode',{enabled:on}).then(r=>{if(!!r.allowed!==on)throw Error(on?'Modo Dark não autorizado.':'Não foi possível sair do Modo Dark.');known=known&&{...known,status:{...known.status,allowed:on}};return r;});store(on);await transitionTheme(()=>{setMode(on);window.dispatchEvent(new Event('apiada:mode'));},button,{effect:on?'fire':'sun'});try{await write;}catch(e){store(before);setMode(before);window.dispatchEvent(new Event('apiada:mode'));knownUntil=0;notify(e.message,'error');}}
 button.onclick=async()=>{if(button.dataset.busy)return;button.dataset.busy='1';try{const info=await warm();if(!info){notify('Sem conexão agora. Tente de novo.','error');return;}if(!info.user){notify('Entre na sua conta para acessar o Modo Dark.','info');location.assign('/conta');return;}const status=info.status;if(status.allowed){await flip(false);return;}if(!status.eligible){notify('Complete seu perfil com idade declarada de 18 anos ou mais.','warning');return;}
  await new Promise(resolve=>{const d=make('dialog',null,'mode-dialog card');d.append(make('span','18+','mode-label'),make('h2','O lado ácido da Apiada.'),make('p','Aqui o humor pode ser pesado. Confirme que tem 18 anos ou mais e deseja ativar este modo. Sua idade é autodeclarada.','muted'));const row=make('div',null,'actions');const cancel=make('button','Voltar','secondary'),yes=make('button','Tenho 18+ · Entrar','primary');cancel.onclick=()=>d.close();yes.onclick=()=>{d.close();flip(true).finally(resolve);};row.append(cancel,yes);d.append(row);document.body.append(d);d.addEventListener('close',()=>{d.remove();setTimeout(resolve,0);},{once:true});d.showModal();});
 }catch(e){notify(e.message,'error');}finally{delete button.dataset.busy;}};
 // reconcile with the server in the background: the page never waits for it
 (async()=>{try{const u=await session();const on=u?!!(await communityCall('account/mode')).allowed:false;store(on);if(on!==(document.documentElement.dataset.mode==='dark')){setMode(on);window.dispatchEvent(new Event('apiada:mode'));}}catch{/* offline: keep what this device remembers */}})();}
export function commentButton(item){const b=make('button','Comentar','social-action comment-action');b.type='button';b.innerHTML=icon('comment')+'<span>Comentar</span>';b.onclick=()=>openComments(item);return b;}
const ago=d=>{const s=Math.max(0,(Date.now()-new Date(d))/1000);if(s<60)return 'agora';if(s<3600)return Math.floor(s/60)+' min';if(s<86400)return Math.floor(s/3600)+' h';if(s<604800)return Math.floor(s/86400)+' d';if(s<2629800)return Math.floor(s/604800)+' sem';return new Date(d).toLocaleDateString('pt-BR',{day:'numeric',month:'short'});};
const QUICK=['😂','🤣','😅','🔥','👏','😍','😮','💀'];
/* Comments in the Instagram pattern: small avatars, name + time on one line, text, then quiet actions;
   the composer is one pill (avatar · field · "Publicar") with a row of quick emojis above it. */
export async function mountComments(item,root,{sheet=false}={}){
 if(item.intensity!=='light'||item.flags?.length){root.append(make('p','Comentários disponíveis apenas nos conteúdos leves.','muted ig-empty'));return;}
 const box=make('div',null,'ig-comments'+(sheet?' in-sheet':''));const list=make('div',null,'ig-list');list.setAttribute('aria-live','polite');
 const composer=make('form',null,'ig-composer');
 for(let i=0;i<3;i++){const g=make('div',null,'ig-row ig-ghost');g.append(make('span',null,'ig-avatar'),make('span',null,'ig-line'));list.append(g);}
 if(sheet)box.append(list,composer);else box.append(composer,list);root.append(box);
 let user=null;try{user=await session();}catch{}
 const {EmojiReactions}=await import('./emoji-reactions.js');
 async function load(){
  const rows=await communityCall('community/comments/'+item.id);
  let reactions={};try{reactions=await communityCall((user?'account/':'')+'community/reactions?content_id='+encodeURIComponent(item.id));}catch{/* reactions are optional */}
  if(!root.isConnected)return;list.replaceChildren();
  for(const r of rows){const e=make('article',null,'ig-row');const name=r.author||'Alguém';e.append(make('div',name.slice(0,1).toUpperCase(),'ig-avatar'));
   const main=make('div',null,'ig-main');const head=make('p',null,'ig-head');head.append(make('strong',name),make('span',ago(r.created_at),'ig-time'));
   const message=make('p',r.body,'ig-text');const acts=make('div',null,'ig-actions');
   if(user){const flag=make('button','Denunciar','ig-link');flag.type='button';flag.onclick=async()=>{flag.disabled=true;try{await communityCall('account/community/comment/report',{id:r.id});e.remove();notify('Denúncia enviada. O comentário vai para revisão.','info');}catch(x){flag.disabled=false;notify(x.code==='NOT_FOUND'?'Você não pode denunciar o próprio comentário.':x.message,'warning');}};acts.append(flag);}
   main.append(head,message,acts);e.append(main);EmojiReactions(acts,message,reactions[r.id]||[],{user,update:(emoji,enabled)=>communityCall('account/community/reactions',{comment_id:r.id,emoji,enabled})});list.append(e);}
  if(!rows.length){const empty=make('div',null,'ig-empty');empty.append(make('strong','Ainda sem comentários'),make('span','Comece a conversa.','muted'));list.append(empty);}
 }
 try{await load();}catch(e){list.replaceChildren(make('p',e.message,'notice error'));}
 if(!user){const a=make('a','Entre para comentar','ig-login');a.href='/conta';composer.append(a);return;}
 const quick=make('div',null,'ig-emoji');const t=make('textarea');t.rows=1;t.placeholder='Adicione um comentário…';t.maxLength=280;t.setAttribute('aria-label','Comentário');
 for(const em of QUICK){const q=make('button',em,'ig-emoji-btn');q.type='button';q.setAttribute('aria-label','Inserir '+em);q.onclick=()=>{const at=t.selectionStart??t.value.length;t.value=(t.value.slice(0,at)+em+t.value.slice(t.selectionEnd??at)).slice(0,280);t.focus();t.selectionStart=t.selectionEnd=at+em.length;t.dispatchEvent(new Event('input'));};quick.append(q);}
 const send=make('button','Publicar','ig-send');send.type='submit';send.disabled=true;
 const row=make('div',null,'ig-input');row.append(make('div',(user.display_name||user.email||'?').slice(0,1).toUpperCase(),'ig-avatar'),t,send);
 composer.append(quick,row);
 const grow=()=>{t.classList.toggle('has-text',!!t.value);t.style.height='auto';t.style.height=Math.min(120,t.scrollHeight)+'px';send.disabled=!t.value.trim();};t.oninput=grow;
 t.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&matchMedia('(hover:hover)').matches){e.preventDefault();composer.requestSubmit();}};
 composer.onsubmit=async e=>{e.preventDefault();if(!t.value.trim())return;send.disabled=true;send.textContent='…';try{await communityCall('account/community/comment',{content_id:item.id,body:t.value.trim()});t.value='';grow();await load();list.scrollTop=list.scrollHeight;}catch(x){notify(x.message,'error');}finally{send.textContent='Publicar';send.disabled=!t.value.trim();}};
}
/* a bottom sheet on phones (drag the handle down to close), a centred panel on desktop */
async function openComments(item){if(item.intensity!=='light'||item.flags?.length){notify('Comentários disponíveis apenas nos conteúdos leves.','info');return;}
 const d=make('dialog',null,'ig-sheet');d.setAttribute('aria-label','Comentários');
 const top=make('div',null,'ig-sheet-head');const grip=make('span',null,'ig-grip');const close=make('button','','ig-close');close.type='button';close.setAttribute('aria-label','Fechar');close.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';close.onclick=()=>d.close();
 top.append(grip,make('h2','Comentários'),close);d.append(top);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});
 d.addEventListener('click',e=>{if(e.target===d)d.close();});
 let y0=null;top.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;y0=e.clientY;top.setPointerCapture(e.pointerId);});
 top.addEventListener('pointermove',e=>{if(y0==null)return;const dy=Math.max(0,e.clientY-y0);d.style.transform=`translateY(${dy}px)`;});
 const end=e=>{if(y0==null)return;const dy=e.clientY-y0;y0=null;d.style.transform='';if(dy>90)d.close();};top.addEventListener('pointerup',end);top.addEventListener('pointercancel',end);
 d.showModal();await mountComments(item,d,{sheet:true});}
export async function people(root){root.replaceChildren();const search=make('input','','people-search');search.type='search';search.placeholder='Buscar humoristas…';search.setAttribute('aria-label','Buscar humoristas');const list=make('div',null,'people-grid');root.append(search,list);let seq=0;let user=null;try{user=await session();}catch{}
 async function load(){const n=++seq;list.replaceChildren(make('p','Carregando…','muted'));try{const rows=await communityCall((user?'account/':'')+'community/people?q='+encodeURIComponent(search.value.trim()));if(n!==seq)return;list.replaceChildren();
  for(const p of rows){const card=make('a',null,'person-tile');card.href='/u/'+encodeURIComponent(p.username);const avatar=make('div',p.display_name.slice(0,1).toUpperCase(),'person-avatar');const name=make('strong',p.display_name);const handle=make('span','@'+p.username,'muted');const stats=make('span',(p.posts||0)+' piadas · '+p.followers+(p.followers==1?' seguidor':' seguidores'),'person-stats');card.append(avatar,name,handle,stats);
   if(p.is_self){card.append(make('span','Você','person-you'));}
   else{const b=make('button',p.following?'Seguindo':'Seguir',p.following?'secondary follow-btn':'primary follow-btn');b.type='button';b.onclick=async e=>{e.preventDefault();e.stopPropagation();if(!user){location.assign('/conta');return;}b.disabled=true;try{const r=await communityCall('account/community/follow',{username:p.username,enabled:!p.following});p.following=r.following;p.followers+=p.following?1:-1;b.textContent=p.following?'Seguindo':'Seguir';b.className=(p.following?'secondary':'primary')+' follow-btn';stats.textContent=(p.posts||0)+' piadas · '+p.followers+(p.followers==1?' seguidor':' seguidores');}catch(x){notify(x.message,'error');}finally{b.disabled=false;}};card.append(b);}
   list.append(card);}
  if(!rows.length)list.append(make('p','Ainda não há perfis públicos nesta busca. Ative o seu na conta!','muted'));}catch(e){if(n===seq)list.replaceChildren(make('p',e.message,'notice error'));}}
 let timer;search.oninput=()=>{clearTimeout(timer);timer=setTimeout(load,300);};await load();}
export function publicProfilePanel(root){const f=make('form',null,'public-profile-form');f.innerHTML='<div class="section-head"><div><h2>Perfil da comunidade</h2><p class="muted">Escolha como aparecer para outras pessoas. Seu nome completo, idade, e-mail e localização permanecem privados.</p></div></div><label class="field">Nome público<input name="display_name" required minlength="2" maxlength="40" placeholder="Como podemos te chamar?"></label><label class="field">Bio<textarea name="bio" maxlength="160" rows="3" placeholder="Uma pequena apresentação"></textarea></label><label class="check"><input type="checkbox" name="is_public"> Permitir que outras pessoas encontrem e sigam meu perfil</label><button class="primary send-button">Salvar perfil público</button>';root.append(f);f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;try{const d=Object.fromEntries(new FormData(f));await communityCall('account/community/profile',{...d,is_public:f.elements.is_public.checked});}catch(e){notify(e.message,'error');}finally{b.disabled=false;}};communityCall('account/community/profile').then(p=>{f.elements.display_name.value=p.display_name||'';f.elements.bio.value=p.bio||'';f.elements.is_public.checked=!!p.is_public;}).catch(e=>notify(e.message,'error'));}
