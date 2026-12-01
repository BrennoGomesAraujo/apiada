import {communityCall,make} from '../community.js';
import {session} from '../session.js';
import {notify} from '../notifications.js';
import {Masonry} from '../masonry.js';
import {pin} from '../pins.js';

/* Public profile (/u/:username), Pinterest-style: big avatar, name, @handle, counts, follow + share,
   then the person's texts as a masonry wall that keeps loading as you scroll. */
export default async function render(main,route){
 main.classList.add('profile-page');
 const name=decodeURIComponent(route.split('/')[2]||'').toLowerCase();
 const head=make('header',null,'profile-head');const wall=make('div',null,'section');const status=make('p','','profile-status muted');status.setAttribute('role','status');
 head.append(make('div','','profile-avatar ghost'));main.append(head,wall,status);
 let user=null;try{user=await session();}catch{}
 const path=(user?'account/':'')+'community/u/'+encodeURIComponent(name);
 let page=1,done=false,busy=false,data;
 try{data=await communityCall(path+'?page=1');}
 catch(e){head.replaceChildren(make('h1','Perfil não encontrado.'),make('p',e.code==='NOT_FOUND'?'Esse perfil não existe ou não é público.':e.message,'muted'));const back=make('a','Ver humoristas','primary');back.href='/explorar';head.append(back);return;}
 if(!main.isConnected)return;
 document.title=data.display_name+' (@'+data.username+') · Apiada';
 const avatar=make('div',data.display_name.slice(0,1).toUpperCase(),'profile-avatar');
 const title=make('h1',data.display_name,'profile-name');const handle=make('p','@'+data.username,'profile-handle muted');
 const counts=make('p',null,'profile-counts');
 const paint=()=>{counts.replaceChildren();for(const [n,label] of [[data.posts,'piadas'],[data.followers,data.followers==1?'seguidor':'seguidores'],[data.following_count,'seguindo']]){const s=make('span');s.append(make('strong',String(n)),document.createTextNode(' '+label));counts.append(s);}};paint();
 const bio=data.bio?make('p',data.bio,'profile-bio'):null;
 const actions=make('div',null,'profile-actions');
 if(data.is_self){const edit=make('a','Editar perfil','secondary');edit.href='/conta#comunidade';actions.append(edit);}
 else{const follow=make('button','','follow-btn');follow.type='button';const set=()=>{follow.textContent=data.following?'Seguindo':'Seguir';follow.className=(data.following?'secondary':'primary')+' follow-btn';follow.setAttribute('aria-pressed',String(!!data.following));};set();
  follow.onclick=async()=>{if(!user){location.assign('/conta');return;}follow.disabled=true;try{const r=await communityCall('account/community/follow',{username:data.username,enabled:!data.following});data.following=r.following;data.followers+=data.following?1:-1;set();paint();}catch(e){notify(e.message,'error');}finally{follow.disabled=false;}};actions.append(follow);}
 const share=make('button','Compartilhar','secondary');share.type='button';share.onclick=async()=>{const url=location.origin+'/u/'+data.username;try{if(navigator.share)await navigator.share({title:data.display_name+' na Apiada',url});else{await navigator.clipboard.writeText(url);share.textContent='Link copiado ✓';setTimeout(()=>share.textContent='Compartilhar',1600);}}catch{/* closed the sheet */}};actions.append(share);
 head.replaceChildren(avatar,title,handle,counts,...(bio?[bio]:[]),actions);
 const tabs=make('div',null,'profile-tabs');const t=make('span','Criadas','profile-tab selected');tabs.append(t);head.after(tabs);
 const grid=Masonry(wall);
 const show=items=>{grid.add(items.map(x=>pin(x,{label:undefined})));};
 show(data.items);done=data.items.length<24;
 if(!data.items.length)grid.message(make('p',data.is_self?'Você ainda não publicou nada. Que tal começar?':'Ainda não há piadas por aqui.','notice'));
 async function more(){if(busy||done||!main.isConnected)return;busy=true;status.textContent='Carregando…';try{const r=await communityCall(path+'?page='+(page+1));page++;show(r.items);done=r.items.length<24;status.textContent=done?'':'';}catch(e){status.textContent=e.message;}finally{busy=false;}}
 if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(!main.isConnected){io.disconnect();return;}if(es.some(e=>e.isIntersecting))more();},{rootMargin:'400px'});io.observe(status);}
}
