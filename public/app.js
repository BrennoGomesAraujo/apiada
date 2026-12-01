import {calm,mountMotionSwitch} from './motion-pref.js';
import {transitionTheme} from './theme-motion.js';
import {startMotion} from './motion.js';
import {mountMode} from './community.js';
import {updateAccount} from './session.js';
import {EyeTracker} from './interactions.js';
import {setIcon,enableMorphicons} from './icons.js';
const rootSelect=s=>document.querySelector(s);
const loaders={
 '/':()=>import('./routes/home.js'),
 '/explorar':()=>import('./routes/explorar.js'),
 '/maratona':()=>import('./routes/maratona.js'),
 '/p':()=>import('./routes/leitor.js'),
 '/u':()=>import('./routes/perfil.js'),
 '/contribuir':()=>import('./routes/contribuir.js'),
 '/docs':()=>import('./routes/docs.js'),
 '/termos':()=>import('./routes/legal.js'),
 '/privacidade':()=>import('./routes/legal.js'),
 '/conta':()=>import('./workspace.js').then(m=>({default:m.workspace})),
 '/erros':()=>import('./errors.js').then(m=>({default:m.friendlyErrors})),
};
async function renderRoute(main,route){
 main.setAttribute('aria-busy','true');
 const placeholder=document.createElement('div');placeholder.className='route-loading';placeholder.setAttribute('role','status');placeholder.textContent='Carregando…';main.replaceChildren(placeholder);
 try{const module=await (loaders[route]||(route.startsWith('/p/')?loaders['/p']:route.startsWith('/u/')?loaders['/u']:loaders['/']))();if(!main.isConnected)return;main.replaceChildren();await module.default(main,route);}
 catch(e){if(!main.isConnected)return;main.replaceChildren();const h=document.createElement('h2');h.textContent='Deu ruim aqui.';const p=document.createElement('p');p.textContent=e.message||'Tente novamente.';const b=document.createElement('button');b.className='primary';b.textContent='Tentar novamente';b.onclick=()=>renderRoute(main,route);main.append(h,p,b);}
 finally{main.removeAttribute('aria-busy');}
}
// The app already has a route map; animate its real DOM commit rather than fetch
// identical HTML shells or install a second navigation implementation.
const publicRoutes=new Set(['/','/explorar','/docs','/termos','/privacidade','/erros','/maratona']);
const routeOf=url=>url.pathname.replace(/\/$/,'')||'/';
const isPublic=route=>publicRoutes.has(route)||/^\/p\/[0-9a-f-]{36}$/i.test(route)||/^\/u\/[a-z0-9_]{3,24}$/i.test(route);
// Smart loading: route modules are fetched before they are needed (hover, touch, focus and idle time), so a click only renders.
const warmed=new Set();
function warm(route,data=false){const key=route.startsWith('/p/')?'/p':route.startsWith('/u/')?'/u':route;if(!loaders[key])return;if(!warmed.has(key)){warmed.add(key);loaders[key]().catch(()=>warmed.delete(key));}if(data)loaders[key]().then(m=>m.prefetch?.()).catch(()=>{});}
const warmFrom=e=>{const a=e.target.closest?.('a[href]');if(!a)return;try{const u=new URL(a.href);if(u.origin===location.origin)warm(routeOf(u),true)}catch{}};
for(const ev of ['pointerover','touchstart','focusin'])document.addEventListener(ev,warmFrom,{passive:true,capture:true});
if(!navigator.connection?.saveData)(window.requestIdleCallback||(f=>setTimeout(f,1200)))(()=>{for(const r of ['/explorar','/maratona','/p','/contribuir'])warm(r)},{timeout:3000});
const labels={'/':'Início','/explorar':'Explorar','/maratona':'Rolê','/docs':'Documentação da API','/contribuir':'Contribuir','/conta':'Minha conta','/termos':'Termos','/privacidade':'Privacidade','/erros':'Central de erros'};
let current=routeOf(location),activeTransition=null,queued=null;
const scroller=rootSelect('#page');
function updateNav(){document.querySelectorAll('[data-nav]').forEach(a=>{if(routeOf(new URL(a.getAttribute('href'),'http://apiada.local'))===current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});document.title='Apiada — '+(labels[current]||'Conteúdo aberto');document.dispatchEvent(new CustomEvent('apiada:react',{detail:{kind:'nav'}}))}
function position(url){scroller.scrollTo({top:0,left:0,behavior:'instant'});if(url.hash)try{document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView({block:'start',behavior:'instant'})}catch{}}
function navigate(url,push=true){const nextRoute=routeOf(url);if(activeTransition){queued={url,push};return}if(!isPublic(current)||!isPublic(nextRoute)){if(push)location.assign(url.href);else location.reload();return}if(nextRoute===current&&url.search===location.search){if(push&&url.href!==location.href)history.pushState(null,'',url.href);position(url);return}
const next=document.createElement('main');next.id='main';next.className='wrap';const commit=()=>{if(push)history.pushState(null,'',url.href);rootSelect('#main').replaceWith(next);current=nextRoute;renderRoute(next,current);updateNav();position(url);scroller.focus({preventScroll:true})};
if(!document.startViewTransition||(calm()||navigator.connection?.saveData)){commit();return}const transition=document.startViewTransition(commit);activeTransition=transition;transition.ready.catch(()=>{});Promise.all([transition.updateCallbackDone,transition.finished]).catch(()=>{if(location.href!==url.href)location.assign(url.href);else location.reload()}).finally(()=>{activeTransition=null;const q=queued;queued=null;if(q)navigate(q.url,q.push)})}
if(isPublic(current)){history.scrollRestoration='manual';document.addEventListener('click',event=>{if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;const a=event.target.closest?.('a[href]');if(!a||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;const url=new URL(a.href);if(url.origin!==location.origin||!isPublic(routeOf(url)))return;if(routeOf(url)===current&&url.hash){if(current==='/explorar'&&url.hash==='#biblioteca'){event.preventDefault();history.pushState(null,'',url.href);document.querySelector('[data-feed=library]')?.click();}return;}event.preventDefault();navigate(url)});window.addEventListener('popstate',()=>navigate(new URL(location.href),false))}
let theme='light';try{theme=localStorage.getItem('apiada-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch{}document.documentElement.dataset.theme=theme;const themeButton=rootSelect('#theme');function syncTheme(){setIcon(themeButton,document.documentElement.dataset.theme==='dark'?'sun':'moon');themeButton.setAttribute('aria-label',document.documentElement.dataset.theme==='dark'?'Ativar tema claro':'Ativar tema escuro')};syncTheme();themeButton.onclick=async()=>{if(themeButton.disabled)return;themeButton.disabled=true;try{await transitionTheme(()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('apiada-theme',t)}catch{}syncTheme()},themeButton)}finally{themeButton.disabled=false}};enableMorphicons().then(syncTheme);EyeTracker(document.querySelector('.brand'));updateAccount();window.addEventListener('pageshow',()=>updateAccount());document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateAccount()});const first=rootSelect('#main');first.innerHTML='<div class="route-loading" role="status">Carregando…</div>';mountMode().finally(()=>{renderRoute(first,current);updateNav();startMotion();mountMotionSwitch()});window.addEventListener('apiada:mode',()=>{const metric=rootSelect('#metric-mode');if(metric){const dark=document.documentElement.dataset.mode==='dark';metric.textContent=dark?'Dark · 18+':'Leve';const level=rootSelect('select[name=intensity]');if(level){if(dark){for(const [value,label] of [['moderate','Moderada'],['dark','Dark']])if(![...level.options].some(o=>o.value===value))level.add(new Option(label,value));}else{level.value='light';for(const o of [...level.options])if(o.value!=='light')o.remove();}}return;}if(!['/','/explorar','/maratona'].includes(current)&&!current.startsWith('/p/'))return;const old=rootSelect('#main'),next=document.createElement('main');next.id='main';next.className='wrap';old.replaceWith(next);renderRoute(next,current);});
