import { readFileSync } from 'node:fs';
const VERSION=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
import { createHash,createHmac,randomBytes } from 'node:crypto';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG=/^[a-z][a-z0-9-]{0,49}$/;
const LANG=/^[a-z]{2,3}(-[A-Z]{2})?$/;
const FLAGS=['profanity','adult_themes','politics','religion','dark_humor','sensitive_topics'];
const ALIASES={jokes:'joke',puns:'pun',quotes:'quote',facts:'fact',riddles:'riddle',curiosities:'curiosity',proverbs:'proverb',reflections:'reflection',sayings:'saying',advice:'advice',motivations:'motivation','pickup-lines':'pickup-line'};
class HttpError extends Error{constructor(status,code,message){super(message);this.status=status;this.code=code;}}
const bad=(m)=>{throw new HttpError(400,'INVALID_REQUEST',m)};
const fail=(s,c,m)=>{throw new HttpError(s,c,m)};
const hash=v=>createHash('sha256').update(v).digest('hex');
const env=k=>process.env[k]||'';
const safeEqualOrigin=(req)=>{const o=req.headers.origin;if(!o)return false;try {const allowed=[env('PUBLIC_ORIGIN'), 'https://'+env('VERCEL_URL'), 'https://'+env('VERCEL_PROJECT_PRODUCTION_URL')].filter(x=>x&&x!=='https://');if(env('PUBLIC_ORIGIN')==='https://apiada.com')allowed.push('https://www.apiada.com');if(!env('VERCEL'))allowed.push('http://localhost:'+(env('PORT')||3000),'http://127.0.0.1:'+(env('PORT')||3000));return allowed.includes(new URL(o).origin);}catch{return false;}};
function dbKey(){const k=env('SUPABASE_SECRET_KEY').trim();if(!k)fail(503,'NOT_CONFIGURED','Banco ainda não configurado.');return k;}
async function upstream(path,{method='GET',body,key=dbKey(),token,headers={}}={}){
 const base=env('SUPABASE_URL').trim();if(!base)fail(503,'NOT_CONFIGURED','Banco ainda não configurado.');try{const url=new URL(base);if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error('URL');}catch{fail(503,'DATABASE_CONFIG_ERROR','Confira a URL do Supabase.');}
 const h={apikey:key,'Content-Type':'application/json',...headers};if(token)h.Authorization='Bearer '+token;else if(key.startsWith('ey'))h.Authorization='Bearer '+key;
 let res;try{res=await fetch(base.replace(/\/$/,'')+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)});}catch(error){const code=String(error?.cause?.code||error?.name||'UNKNOWN');console.error('[Supabase transport]',/^[A-Z_a-z0-9-]{1,64}$/.test(code)?code:'UNKNOWN',path.startsWith('/auth/v1')?'auth':'database');fail(503,'DATABASE_UNAVAILABLE','Serviço temporariamente indisponível.');}
 let data;try{data=await res.json();}catch{data=null;}if(!res.ok){const code=data?.code;if(code==='23505')fail(409,'DUPLICATE_CONTENT','Este conteúdo já foi cadastrado.');if(code==='P0002')fail(404,'NOT_FOUND','Conteúdo não encontrado.');if(['23514','23503','22023','22P02','23502'].includes(code))bad('Dados inválidos ou não permitidos.');if(path.startsWith('/auth/v1')&&[400,401,403,422].includes(res.status)){
 const authCode=data?.error_code||data?.code||'';
 const authPath=path.split('?')[0];
 // Never mistake an invalid project key for an expired browser session.
 if(authCode==='invalid_api_key'||/invalid api key|no api key found/i.test(String(data?.message||data?.msg||'')))fail(503,'AUTH_CONFIG_ERROR','Confira SUPABASE_PUBLISHABLE_KEY no .env.local.');
 if(authCode==='email_not_confirmed')fail(403,'EMAIL_UNCONFIRMED','Confirme seu e-mail antes de entrar.');
 // GoTrue can report invalid JWTs as 400, 401 or 403. Normalize session
 // failures before currentUser decides to refresh or show the login form.
 if(authPath==='/auth/v1/user'||(authPath==='/auth/v1/token'&&path.includes('grant_type=refresh_token'))){
   if(['user_banned','user_sso_managed'].includes(authCode))fail(403,'ACCOUNT_RESTRICTED','Esta conta não pode iniciar uma sessão.');
   fail(401,'SESSION_EXPIRED','Sua sessão foi encerrada. Entre novamente.');
 }
 if(authPath==='/auth/v1/token')fail(401,'UNAUTHORIZED','E-mail ou senha inválidos.');
 console.warn('Supabase Auth rejected',authPath,res.status,authCode);
 fail(400,'AUTH_ERROR','Não foi possível concluir a operação de autenticação. Confira os dados ou tente mais tarde.');
}if(code==='42501')fail(403,'FORBIDDEN','Você não tem permissão para esta operação.');if(res.status===401||res.status===403){if(path.startsWith('/rest/v1')){console.error('[Supabase database authorization]',res.status,String(code||'').replace(/[^A-Za-z0-9_-]/g,'').slice(0,64));fail(503,'DATABASE_CONFIG_ERROR','A conexão do banco precisa ser revisada.');}fail(401,'UNAUTHORIZED','Acesso não autorizado.');}if(res.status===429)fail(429,'RATE_LIMIT_EXCEEDED','Tente novamente mais tarde.');console.error('Supabase request failed',res.status,code||'');fail(503,'DATABASE_ERROR','Não foi possível concluir a operação.');}return {data,headers:res.headers};
}
const rpc=async(name,body={})=>(await upstream('/rest/v1/rpc/'+name,{method:'POST',body})).data;
const table=async(name,params={},headers={})=>upstream('/rest/v1/'+name+'?'+new URLSearchParams(params),{headers});
function str(v,max,required=false){if(v===undefined||v===null||v===''){if(required)bad('Campo obrigatório.');return null;}if(typeof v!=='string'||v.trim().length>max||(required&&!v.trim()))bad('Texto inválido ou muito longo.');return v.trim()||null;}
function profileInput(d){const full_name=str(d.full_name,100,true),username=str(d.username,24,true).toLowerCase(),age=Number(d.age),locality=str(d.locality,120);if(full_name.length<2||! /^[a-z0-9_]{3,24}$/.test(username)||!Number.isInteger(age)||age<13||age>120)bad('Informe nome, usuário de 3 a 24 letras/números/_ e idade entre 13 e 120.');return {full_name,username,age,locality};}
function slug(v){if(typeof v!=='string'||!SLUG.test(v))bad('Identificador inválido.');return v;}
function uuid(v){if(typeof v!=='string'||!UUID.test(v))bad('ID inválido.');return v;}
function int(v,d,max){if(v===null||v===undefined)return d;if(!/^\d+$/.test(String(v))||Number(v)<1||Number(v)>max)bad('Quantidade fora do limite.');return Number(v);}
function boolean(v,d){if(v===null||v===undefined)return d;if(v==='true')return true;if(v==='false')return false;bad('Parâmetro booleano inválido.');}
function flags(v){if(!Array.isArray(v)||v.length>6||v.some(x=>!FLAGS.includes(x)))bad('Sinalizadores inválidos.');return [...new Set(v)];}
function csv(v,max=100){if(!v)return [];const a=v.split(',');if(a.length>max)bad('Muitos filtros.');return a;}
function queryFilters(q,type){const t=type||q.get('type');const c=q.get('category');const intensity=q.get('intensity')||'light';if(!['light','moderate','dark','any'].includes(intensity))bad('Intensidade inválida.');const safe=boolean(q.get('safe'),intensity==='light');if(safe&&intensity!=='light')bad('safe=true exige intensity=light.');const language=q.get('lang')||'pt-BR';if(!LANG.test(language))bad('Idioma inválido.');return {type:t?slug(t):null,category:c?slug(c):null,intensity:intensity==='any'?null:intensity,language,safe,exclude:flags(csv(q.get('exclude_flags'),6))};}
function clientId(req){const ip=env('VERCEL')?String(req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||'unknown').split(',')[0].trim():req.socket?.remoteAddress||'local';const key=env('RATE_LIMIT_SECRET');if(key.length<32)fail(503,'NOT_CONFIGURED','Proteção de requisições ainda não configurada.');return createHmac('sha256',key).update(ip).digest('hex');}
async function limit(req,kind,max,seconds){const ok=await rpc('consume_rate_limit',{p_bucket:kind+':'+clientId(req),p_limit:max,p_window_seconds:seconds});if(!ok)fail(429,'RATE_LIMIT_EXCEEDED','Limite de requisições atingido. Tente novamente mais tarde.');}
async function body(req){let raw;if(req.body!==undefined){raw=typeof req.body==='string'?req.body:JSON.stringify(req.body);}else{const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>16000)fail(413,'PAYLOAD_TOO_LARGE','Requisição muito grande.');chunks.push(c);}raw=Buffer.concat(chunks).toString();}if(Buffer.byteLength(raw||'')>16000)fail(413,'PAYLOAD_TOO_LARGE','Requisição muito grande.');try{const d=JSON.parse(raw);if(!d||typeof d!=='object'||Array.isArray(d))throw Error();return d;}catch{bad('JSON inválido.');}}
async function captcha(req,d){if(!env('VERCEL')&&env('ALLOW_LOCAL_NO_CAPTCHA')==='true'&&!env('TURNSTILE_SECRET_KEY'))return;const secret=env('TURNSTILE_SECRET_KEY');if(!secret)fail(503,'CAPTCHA_NOT_CONFIGURED','Cadastro temporariamente indisponível.');const token=str(d.captcha_token,2048,true);let r;try{r=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret,response:token}),signal:AbortSignal.timeout(8000)}).then(x=>x.json());}catch{fail(503,'CAPTCHA_UNAVAILABLE','Não foi possível validar o CAPTCHA.');}const hosts=env('TURNSTILE_HOSTNAMES').split(',').map(x=>x.trim()).filter(Boolean);if(!r.success||!hosts.includes(r.hostname)||r.action!=='apiada_write')fail(400,'CAPTCHA_FAILED','Validação de segurança inválida. Tente novamente.');}
function readCookie(req,name){return String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)||'';}
const auth=async(path,opts={})=>{const key=env('SUPABASE_PUBLISHABLE_KEY').trim();if(!key)fail(503,'NOT_CONFIGURED','Login ainda não configurado.');return (await upstream('/auth/v1'+path,{key,...opts})).data;};
function setCookies(res,entries){const base='; Path=/; HttpOnly; SameSite=Strict'+(env('VERCEL')||env('NODE_ENV')==='production'?'; Secure':'');res.setHeader('Set-Cookie',entries.map(([name,value,age])=>name+'='+value+base+(age===undefined?'':'; Max-Age='+age)));}
// Session cookies disappear when the browser ends its session; no long-lived browser storage.
function setLogin(res,a){const entries=[['apiada_user',a.access_token],['apiada_refresh',a.refresh_token||'',a.refresh_token?undefined:0],['apiada_session','',0]];setCookies(res,entries);}
function clearLogin(res){setCookies(res,[['apiada_user','',0],['apiada_refresh','',0],['apiada_session','',0]]);}
function claims(token){try{return JSON.parse(Buffer.from(token.split('.')[1],'base64url'));}catch{return {};}}
function aal(token){return claims(token).aal;}
const refreshing=new Map();
async function refreshSession(req,res){const refresh=readCookie(req,'apiada_refresh');if(!refresh)fail(401,'UNAUTHORIZED','Faça login.');const id=hash(refresh);let task=refreshing.get(id);if(!task){task=auth('/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:refresh}});refreshing.set(id,task);task.finally(()=>{if(refreshing.get(id)===task)refreshing.delete(id)}).catch(()=>{});}try{const a=await task;if(!a?.access_token||!a?.refresh_token)fail(401,'UNAUTHORIZED','Sessão encerrada.');setLogin(res,a);return a.access_token;}catch(e){if(e.status===401||e.status===400)clearLogin(res);throw e;}}
async function currentUser(req,res){
 let token=readCookie(req,'apiada_user')||readCookie(req,'apiada_session');
 const refresh=readCookie(req,'apiada_refresh');
 try{
  if(!token||(claims(token).exp&&claims(token).exp<=Date.now()/1000+(refresh?45:0)))token=await refreshSession(req,res);
  let user;
  try{user=await auth('/user',{token});}
  catch(e){if(e.status!==401||!refresh)throw e;token=await refreshSession(req,res);user=await auth('/user',{token});}
  if(!user?.id)fail(401,'SESSION_EXPIRED','Sua sessão foi encerrada. Entre novamente.');
  if(!user.email_confirmed_at)fail(403,'EMAIL_UNCONFIRMED','Confirme seu e-mail antes de continuar.');
  return {token,user};
 }catch(e){
  if(e.status===401&&(token||refresh))clearLogin(res);
  throw e;
 }
}
async function logout(req,res){try{const {token}=await currentUser(req,res);await auth('/logout?scope=local',{method:'POST',token});}catch{}clearLogin(res);}
async function admin(req,res,requireMfa=true){const {token,user}=await currentUser(req,res);if(!await rpc('is_apiada_admin',{p_user_id:user.id}))fail(403,'FORBIDDEN','Usuário não autorizado.');if(requireMfa&&env('ADMIN_REQUIRE_MFA')!=='false'&&aal(token)!=='aal2')fail(403,'MFA_REQUIRED','Confirme o segundo fator.');return {token,user};}
const cleanDaily=x=>x&&(!x.intensity||x.intensity==='light')&&!(x.flags?.length)?x:null;
function dateBR(){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function publicParams(f){const p={language:'eq.'+f.language};if(f.type)p.type='eq.'+f.type;if(f.category)p.category='eq.'+f.category;if(f.intensity)p.intensity='eq.'+f.intensity;if(f.safe)p.flags='eq.{}';if(f.exclude.length)p.and='(flags.not.ov.{'+f.exclude.join(',')+'})';return p;}
// Login accepts an e-mail or a username. A username is resolved to its e-mail on the server
// (service role only); the browser never learns which e-mail belongs to a username. An unknown
// username takes the same path and the same error as a wrong password, and spends a dummy
// password grant so the response time does not tell the two apart.
async function loginEmail(raw){const id=str(raw,254,true).trim();if(id.includes('@')&&!id.startsWith('@')){if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id))bad('E-mail ou usuário inválido.');return id}const name=id.replace(/^@/,'').toLowerCase();if(!/^[a-z0-9_]{3,24}$/.test(name))bad('E-mail ou usuário inválido.');const email=await rpc('account_login_email',{p_identifier:name});if(typeof email==='string'&&email.includes('@'))return email;try{await auth('/token?grant_type=password',{method:'POST',body:{email:'nobody@invalid.invalid',password:'x'.repeat(12)}})}catch{}fail(401,'UNAUTHORIZED','Login inválido.')}
async function profileOf(uid,name,q){name=decodeURIComponent(String(name||'')).toLowerCase();if(!/^[a-z0-9_]{3,24}$/.test(name))fail(404,'NOT_FOUND','Perfil não encontrado.');const page=Math.min(500,Math.max(1,parseInt(q.get('page')||'1',10)||1));const r=await rpc('community_profile_public',{p_user_id:uid,p_username:name,p_page:page});if(!r)fail(404,'NOT_FOUND','Perfil não encontrado.');return r;}
export async function handle(req,res){
 const u=new URL(req.url,'http://localhost');let path=u.searchParams.get('route')||u.pathname.replace(/^\/(?:api\/)?v1\/?/,'').replace(/^\/admin-api\/?/,'admin/');path=path.replace(/^\/+|\/+$/g,'');const parts=path.split('/');const method=req.method||'GET';const isAdmin=parts[0]==='admin';const isAccount=parts[0]==='account';const q=u.searchParams;const requestId=randomBytes(8).toString('hex');
 res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Request-Id',requestId);res.setHeader('X-Content-Type-Options','nosniff');if(!isAdmin&&!isAccount){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization, X-API-Key');res.setHeader('Access-Control-Expose-Headers','X-Request-Id, X-RateLimit-Limit, Retry-After, ETag');}
 const send=(status,data,extra={})=>{
 const payload=JSON.stringify({success:true,data,...extra});
 const identity=!!(req.headers.authorization||req.headers['x-api-key']||req.headers.cookie);
 if(method==='GET'&&status===200&&!isAccount&&!isAdmin){
   res.setHeader('Vary','Authorization, X-API-Key, Cookie');
   const clean=(!q.has('intensity')||q.get('intensity')==='light')&&q.get('safe')!=='false';
   let ttl=0,swr=0;
   if(!identity&&clean){
     if(['categories','types','tags','intensities'].includes(path)){ttl=3600;swr=86400;}
     else if(path==='stats')ttl=300;
     else if(path==='bootstrap')ttl=60;
     else if(parts[0]==='daily'){const now=Date.now();const next=Date.parse(dateBR()+'T00:00:00-03:00')+86400000;ttl=Math.max(0,Math.floor((next-now)/1000));}
     else if(['contents','search','rankings'].includes(path)){ttl=30;swr=120;}
   }
   if(ttl>0){const tag='"'+hash(payload)+'"';res.setHeader('Cache-Control',`public, max-age=0, s-maxage=${ttl}${swr?', stale-while-revalidate='+swr:''}`);res.setHeader('ETag',tag);if(req.headers['if-none-match']===tag){res.statusCode=304;return res.end();}}
   else if(identity)res.setHeader('Cache-Control','private, no-store');
 }
 res.statusCode=status;res.end(payload);
 };
 try{
 if(method==='OPTIONS'&&!isAdmin&&!isAccount){res.statusCode=204;return res.end();}
 if(isAccount){
 if(method!=='GET'&&!safeEqualOrigin(req))fail(403,'ORIGIN_DENIED','Origem inválida.');
 const action=parts.slice(1).join('/');
 if(action==='signup'&&method==='POST'){await limit(req,'signup',5,3600);const d=await body(req);if(d.accept_terms!==true)bad('Aceite os termos.');const email=str(d.email,254,true),password=d.password;if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||typeof password!=='string'||password.length<12||password.length>128)bad('Informe um e-mail válido e senha de pelo menos 12 caracteres.');const profile=profileInput(d);await captcha(req,d);if(!await rpc('profile_username_available',{p_username:profile.username}))fail(409,'USERNAME_TAKEN','Nome de usuário indisponível. Escolha outro.');await auth('/signup',{method:'POST',body:{email,password,data:{apiada_profile:profile}}});return send(201,{message:'Confira seu e-mail para confirmar a conta. Depois, faça login.'});}
 if(action==='login'&&method==='POST'){await limit(req,'user-login',10,3600);const d=await body(req);const password=d.password;if(typeof password!=='string'||password.length>128||!password)bad('Senha inválida.');const a=await auth('/token?grant_type=password',{method:'POST',body:{email:await loginEmail(d.identifier??d.email),password}});if(!a?.access_token||!a?.user?.id)fail(401,'UNAUTHORIZED','Login inválido.');if(!a.user.email_confirmed_at)fail(403,'EMAIL_UNCONFIRMED','Confirme seu e-mail.');setLogin(res,a);return send(200,{email:a.user.email});}
 if(action==='logout'&&method==='POST'){await logout(req,res);return send(200,null);}
 const {user}=await currentUser(req,res);
 const uid=user.id;
 if(action==='session'&&method==='GET'){const [role,profile]=await Promise.all([rpc('apiada_role',{p_user_id:uid}),rpc('account_profile',{p_user_id:uid})]);return send(200,{email:user.email,id:uid,role:role||'member',display_name:profile?.full_name||profile?.username||user.email.split('@')[0]});}
 if(action==='profile'&&method==='GET')return send(200,await rpc('account_profile',{p_user_id:uid}));
 if(action==='profile'&&method==='POST'){await limit(req,'profile',20,3600);const p=profileInput(await body(req));try{return send(200,await rpc('save_account_profile',{p_user_id:uid,p_full_name:p.full_name,p_username:p.username,p_age:p.age,p_locality:p.locality}));}catch(e){if(e.code==='DUPLICATE_CONTENT')fail(409,'USERNAME_TAKEN','Nome de usuário indisponível. Escolha outro.');throw e;}}
 if(action==='social/summary'&&method==='GET')return send(200,await rpc('social_summary',{p_ids:csv(q.get('ids'),50).map(uuid),p_user_id:uid}));
 if(action==='social/library'&&method==='GET'){const d=await rpc('social_library',{p_user_id:uid,p_collection_id:q.get('collection')?uuid(q.get('collection')):null,p_page:int(q.get('page'),1,1000)});if(d?.items?.some(x=>x.intensity!=='light'||x.flags?.length)){const mode=await rpc('community_mode',{p_user_id:uid});if(!mode?.allowed)d.items=d.items.filter(x=>x.intensity==='light'&&!x.flags?.length);}return send(200,d);}
 if(action==='mode'&&method==='GET')return send(200,await rpc('community_mode',{p_user_id:uid}));
 if(action==='mode'&&method==='POST'){await limit(req,'mode',20,60);const d=await body(req);if(typeof d.enabled!=='boolean')bad('Escolha inválida.');return send(200,await rpc('community_mode',{p_user_id:uid,p_enable:d.enabled}));}
 if(action==='community/profile'&&method==='GET')return send(200,await rpc('community_profile_self',{p_user_id:uid}));
 if(action==='community/profile'&&method==='POST'){await limit(req,'community-profile',20,3600);const d=await body(req);return send(200,await rpc('community_profile_save',{p_user_id:uid,p_display:str(d.display_name,40,true),p_bio:str(d.bio,160)||'',p_public:d.is_public===true}));}
 if(action==='community/people'&&method==='GET')return send(200,await rpc('community_people',{p_user_id:uid,p_search:str(q.get('q'),80)}));
 if(action.startsWith('community/u/')&&method==='GET')return send(200,await profileOf(uid,action.slice(12),q));
 if(action==='community/follow'&&method==='POST'){await limit(req,'follow',30,60);const d=await body(req);const name=str(d.username,24,true);if(!/^[a-z0-9_]{3,24}$/.test(name))bad('Usuário inválido.');return send(200,await rpc('community_follow',{p_user_id:uid,p_username:name,p_enabled:d.enabled===true}));}
 if(action==='community/following'&&method==='GET')return send(200,await rpc('community_following',{p_user_id:uid,p_page:int(q.get('page'),1,1000)}));
 if(action==='community/reactions'&&method==='GET')return send(200,await rpc('community_reaction_summary',{p_content_id:uuid(q.get('content_id')),p_user_id:uid}));
 if(action==='community/reactions'&&method==='POST'){await limit(req,'comment-reaction',60,60);const d=await body(req);if(!['👍','❤️','😂','😮','😢','🔥'].includes(d.emoji)||typeof d.enabled!=='boolean')bad('Reação inválida.');return send(200,await rpc('community_reaction_set',{p_user_id:uid,p_comment_id:uuid(d.comment_id),p_emoji:d.emoji,p_enabled:d.enabled}));}
 if(action==='community/comment/report'&&method==='POST'){const d=await body(req);if(!await rpc('consume_rate_limit',{p_bucket:'comment-report:'+uid,p_limit:20,p_window_seconds:3600}))fail(429,'RATE_LIMIT_EXCEEDED','Muitas denúncias por hora.');return send(200,await rpc('community_comment_report',{p_user_id:uid,p_id:uuid(d.id)}));}
 if(action==='community/comment'&&method==='POST'){const d=await body(req);if(!await rpc('consume_rate_limit',{p_bucket:'comment:'+uid,p_limit:10,p_window_seconds:60}))fail(429,'RATE_LIMIT_EXCEEDED','Aguarde antes de comentar.');return send(201,await rpc('community_comment_add',{p_user_id:uid,p_content_id:uuid(d.content_id),p_body:str(d.body,280,true)}));}
 if(action==='social/action'&&method==='POST'){await limit(req,'social',120,60);const d=await body(req);if(!['like','rate','save','unsave','create_collection','delete_collection'].includes(d.action))bad('Ação inválida.');return send(200,await rpc('social_action',{p_user_id:uid,p_action:d.action,p_content_id:d.content_id?uuid(d.content_id):null,p_collection_id:d.collection_id?uuid(d.collection_id):null,p_name:str(d.name,60),p_stars:d.action==='rate'?int(d.stars,0,5):null,p_enabled:d.enabled!==false}));}

 if(action==='keys'&&method==='GET')return send(200,await rpc('user_keys',{p_user_id:uid}));
 if(action==='keys'&&method==='POST'){await limit(req,'create-key',10,3600);const d=await body(req);const secret='apd_'+randomBytes(32).toString('hex');const id=await rpc('create_user_key',{p_user_id:uid,p_name:str(d.name,60,true),p_prefix:secret.slice(0,12),p_hash:hash(secret)});return send(201,{id,token:secret});}
 if(parts[1]==='keys'&&parts[3]==='revoke'&&parts.length===4&&method==='POST'){const ok=await rpc('revoke_user_key',{p_user_id:uid,p_key_id:uuid(parts[2])});if(!ok)fail(404,'NOT_FOUND','Chave não encontrada ou já revogada.');return send(200,{revoked:true});}
 if(action==='submissions'&&method==='GET')return send(200,await rpc('user_submissions',{p_user_id:uid,p_page:int(q.get('page'),1,1000)}));
 if(action==='submissions'&&method==='POST'){const staff=await rpc('apiada_role',{p_user_id:uid});const trusted=['admin','moderator'].includes(staff);if(!trusted)await limit(req,'user-submit-ip',120,3600);const d=await body(req);if(d.accept_terms!==true)bad('Aceite as regras de contribuição.');const rows=Array.isArray(d.rows)?d.rows:[d];if(!rows.length||rows.length>20)bad('Envie de 1 a 20 registros por requisição.');const results=[];let darkPermission;for(let i=0;i<rows.length;i++){try{if(!trusted&&!await rpc('consume_rate_limit',{p_bucket:'user-submit:'+uid,p_limit:100,p_window_seconds:3600}))fail(429,'RATE_LIMIT_EXCEEDED','Limite de 100 textos por hora.');const a=rows[i];if(!a||typeof a!=='object')bad('Linha inválida.');if(!['light','moderate','dark'].includes(a.intensity||'light'))bad('Intensidade inválida.');if((a.intensity||'light')!=='light'){darkPermission??=await rpc('community_mode',{p_user_id:uid});if(!darkPermission?.allowed)fail(403,'DARK_NOT_ALLOWED','Ative o Modo Dark (18+) antes de enviar conteúdo moderado ou pesado.');}const id=await rpc('user_submit_content',{p_user_id:uid,p_type:slug(a.type),p_category:slug(a.category),p_content:str(a.content,1500),p_setup:str(a.setup,500),p_punchline:str(a.punchline,500),p_intensity:a.intensity||'light',p_author_name:str(a.author_name,60),p_source:str(a.source,1000)});let attributed=false;if(a.publish_as_profile===true){try{attributed=await rpc('community_attribute',{p_user_id:uid,p_content_id:id});}catch{/* text was saved; never claim attribution succeeded */}}results.push({row:i+1,id,status:'approved',...(a.publish_as_profile===true?{attributed}: {})});}catch(e){results.push({row:i+1,status:'error',code:e instanceof HttpError?e.code:'INTERNAL_ERROR',message:e instanceof HttpError?e.message:'Erro ao cadastrar.'});if(e.status===429){for(let j=i+1;j<rows.length;j++)results.push({row:j+1,status:'error',code:'RATE_LIMIT_EXCEEDED',message:'Limite atingido.'});break;}}}return send(200,results);}
 fail(404,'NOT_FOUND','Rota não encontrada.');
 }
 if(isAdmin){if(method!=='GET'&&!safeEqualOrigin(req))fail(403,'ORIGIN_DENIED','Origem inválida.');const action=parts[1];
 if(action==='login'&&method==='POST'){await limit(req,'login',10,3600);const d=await body(req);const a=await auth('/token?grant_type=password',{method:'POST',body:{email:str(d.email,254,true),password:(typeof d.password==='string'&&d.password.length>0&&d.password.length<=128?d.password:bad('Senha inválida.'))}});if(!a?.user?.id||!await rpc('is_apiada_admin',{p_user_id:a.user.id}))fail(403,'FORBIDDEN','Usuário não autorizado.');setLogin(res,a);return send(200,{mfa_required:env('ADMIN_REQUIRE_MFA')!=='false'&&aal(a.access_token)!=='aal2'});}
 if(action==='logout'&&method==='POST'){await logout(req,res);return send(200,null);}
 if(action==='session'&&method==='GET'){const {user,token}=await admin(req,res,false);return send(200,{email:user.email,role:await rpc('apiada_role',{p_user_id:user.id}),mfa_required:env('ADMIN_REQUIRE_MFA')!=='false'&&aal(token)!=='aal2',factors:(user.factors||[]).filter(x=>x.factor_type==='totp').map(x=>({id:x.id,status:x.status}))});}
 if(action==='mfa'&&method==='POST'){await limit(req,'mfa',15,3600);const {token,user}=await admin(req,res,false);const d=await body(req);if(d.action==='enroll'){if((user.factors||[]).some(x=>x.status==='verified'))bad('Já existe um fator verificado.');const result=await auth('/factors',{method:'POST',token,body:{factor_type:'totp',friendly_name:'Apiada'}});return send(200,{id:result.id,secret:result.totp?.secret,uri:result.totp?.uri});}if(d.action==='verify'){const id=uuid(d.factor_id);const code=str(d.code,6,true);if(!/^\d{6}$/.test(code))bad('Código inválido.');const challenge=await auth('/factors/'+id+'/challenge',{method:'POST',token,body:{}});const verified=await auth('/factors/'+id+'/verify',{method:'POST',token,body:{challenge_id:challenge.id,code}});if(!verified.access_token||aal(verified.access_token)!=='aal2')fail(401,'MFA_FAILED','Código não confirmado.');setLogin(res,verified);return send(200,{verified:true});}bad('Ação inválida.');}
 const {user}=await admin(req,res);const actor=user.id;
 if(action==='comments'&&method==='GET')return send(200,await rpc('community_comments_queue',{p_actor:actor}));
 if(action==='comments'&&method==='POST'){const d=await body(req);return send(200,await rpc('community_comment_review',{p_actor:actor,p_id:uuid(d.id),p_status:slug(d.status)}));}
 if(action==='accounts'&&method==='GET')return send(200,await rpc('staff_accounts',{p_actor:actor,p_page:int(q.get('page'),1,10000),p_search:str(q.get('q'),100)}));
 if(action==='edit'&&method==='POST'){const d=await body(req);return send(200,{id:await rpc('staff_edit',{p_actor:actor,p_id:uuid(d.id),p_type:slug(d.type),p_category:slug(d.category),p_intensity:slug(d.intensity),p_content:str(d.content,1500),p_setup:str(d.setup,500),p_punchline:str(d.punchline,500),p_author:str(d.author_name,60),p_source:str(d.source,1000),p_reason:str(d.reason,1000,true)})});}
 if(action==='overview'&&method==='GET')return send(200,await rpc('staff_overview',{p_actor:actor}));
 if(action==='members'&&method==='GET')return send(200,await rpc('staff_members',{p_actor:actor}));
 if(action==='members'&&method==='POST'){const d=await body(req);const email=str(d.email,254,true);if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))bad('E-mail inválido.');return send(200,await rpc('staff_set',{p_actor:actor,p_email:email,p_active:d.active!==false}));}
 if(action==='batch'&&method==='POST'){const d=await body(req);if(!Array.isArray(d.ids)||!d.ids.length||d.ids.length>50)bad('Selecione até 50 textos.');return send(200,await rpc('staff_review',{p_actor:actor,p_ids:[...new Set(d.ids.map(uuid))],p_status:slug(d.status),p_reason:str(d.reason,1000)}));}
 if(action==='delete'&&method==='POST'){const d=await body(req);if(!Array.isArray(d.ids)||!d.ids.length||d.ids.length>50||d.confirm!=='EXCLUIR')bad('Confirme EXCLUIR e selecione até 50 textos arquivados.');return send(200,await rpc('staff_delete',{p_actor:actor,p_ids:[...new Set(d.ids.map(uuid))],p_reason:str(d.reason,1000,true)}));}
 if(action==='hints'&&method==='GET')return send(200,await rpc('staff_review_hints',{p_actor:actor,p_ids:csv(q.get('ids'),50).map(uuid)}));
 if(action==='contents'&&method==='GET'){const status=q.get('status')||'pending';if(!['pending','approved','rejected','suspended','archived','all'].includes(status))bad('Status inválido.');const page=int(q.get('page'),1,1000);const p={select:'id,type,category,intensity,language,content,setup,punchline,flags,author_name,source,license,status,created_at',order:'created_at.desc',limit:'30',offset:String((page-1)*30)};if(status!=='all')p.status='eq.'+status;return send(200,(await table('contents',p)).data,{page});}
 if(action==='moderate'&&method==='POST'){const d=await body(req);return send(200,{id:await rpc('moderate_content',{p_content_id:uuid(d.id),p_moderator_id:user.id,p_status:slug(d.status),p_reason:str(d.reason,1000)})});}
 fail(404,'NOT_FOUND','Rota não encontrada.');}
 if(path==='health'&&method==='GET'){await rpc('apiada_stats');return send(200,{status:'ok',version:VERSION});}
 if(path==='config'&&method==='GET')return send(200,{turnstile_site_key:env('TURNSTILE_SITE_KEY'),local_no_captcha:!env('VERCEL')&&env('ALLOW_LOCAL_NO_CAPTCHA')==='true'});
 const supplied=req.headers['x-api-key']||(String(req.headers.authorization||'').startsWith('Bearer ')?String(req.headers.authorization).slice(7):'');
 res.setHeader('X-RateLimit-Limit',supplied?'120':'60');
 if(supplied){if(method!=='GET'||typeof supplied!=='string'||!/^apd_[a-f0-9]{64}$/.test(supplied))fail(401,'INVALID_API_KEY','Chave de API inválida ou método não permitido.');await limit(req,'key-validation',300,60);const keyId=await rpc('authenticate_api_key',{p_hash:hash(supplied)});if(!keyId)fail(401,'INVALID_API_KEY','Chave de API inválida ou revogada.');if(!await rpc('consume_rate_limit',{p_bucket:'api-key:'+keyId,p_limit:120,p_window_seconds:60}))fail(429,'RATE_LIMIT_EXCEEDED','Limite de 120 requisições por minuto.');}else await limit(req,'public',60,60);
 if(method==='GET'){
 const restricted=(q.has('intensity')&&q.get('intensity')!=='light')||q.get('safe')==='false';
 if(restricted){if(supplied)fail(403,'DARK_NOT_ALLOWED','Esta chave só permite conteúdo leve.');let viewer;try{viewer=await currentUser(req,res);}catch(e){if(e.status===401||e.status===403)fail(403,'DARK_NOT_ALLOWED','Entre e habilite o Modo Dark (18+).');throw e;}const mode=await rpc('community_mode',{p_user_id:viewer.user.id});if(!mode?.allowed)fail(403,'DARK_NOT_ALLOWED','Modo Dark exige perfil 18+ e confirmação.');res.setHeader('Cache-Control','private, no-store');}
 if(path==='community/reactions')return send(200,await rpc('community_reaction_summary',{p_content_id:uuid(q.get('content_id')),p_user_id:null}));
 if(path==='community/people')return send(200,await rpc('community_people',{p_user_id:null,p_search:str(q.get('q'),80)}));
 if(path.startsWith('community/u/'))return send(200,await profileOf(null,path.slice(12),q));
 if(parts[0]==='community'&&parts[1]==='comments'&&parts.length===3)return send(200,await rpc('community_comments_read',{p_content_id:uuid(parts[2])}));
 if(path==='social/summary')return send(200,await rpc('social_summary',{p_ids:csv(q.get('ids'),50).map(uuid),p_user_id:null}));
 if(path==='rankings'){const period=q.get('period')||'week',metric=q.get('metric')||'rating';if(!['week','month','year','all'].includes(period)||!['rating','likes'].includes(metric))bad('Ranking inválido.');return send(200,await rpc('social_rank',{p_period:period,p_type:q.get('type')?slug(q.get('type')):null,p_metric:metric,p_category:q.get('category')?slug(q.get('category')):null}));}
 if(path==='bootstrap'){
 const [types,categories,intensities,stats,...daily]=await Promise.all([
 table('content_types',{select:'*',is_active:'eq.true',order:'name.asc'}),
 table('categories',{select:'*',is_active:'eq.true',order:'name.asc'}),
 table('intensity_levels',{select:'*',order:'rank.asc'}),rpc('apiada_stats'),
 ...['joke','pun','quote'].map(type=>rpc('daily_content',{p_type:type}))]);
 return send(200,{types:types.data,categories:categories.data,intensities:intensities.data,stats,daily:Object.fromEntries(['joke','pun','quote'].map((type,i)=>[type,cleanDaily(daily[i][0])]))},{date:dateBR()});}
 if(path==='stats')return send(200,await rpc('apiada_stats'));
 if(['categories','types','tags','intensities'].includes(path)){const names={categories:'categories',types:'content_types',tags:'tags',intensities:'intensity_levels'};const p={select:'*',order:path==='intensities'?'rank.asc':'name.asc'};if(path!=='intensities')p.is_active='eq.true';return send(200,(await table(names[path],p)).data);}
 if(parts[0]==='daily'){const t=parts[1];if(parts.length>2)fail(404,'NOT_FOUND','Rota não encontrada.');if(t){const data=await rpc('daily_content',{p_type:slug(Object.hasOwn(ALIASES,t)?ALIASES[t]:t)});return send(200,cleanDaily(data[0]),{date:dateBR()});}const data=await Promise.all(['joke','pun','quote'].map(async type=>[type,cleanDaily((await rpc('daily_content',{p_type:type}))[0])]));return send(200,Object.fromEntries(data),{date:dateBR()});}
 const alias=Object.hasOwn(ALIASES,parts[0])?ALIASES[parts[0]]:null;
 if(path==='random'||(alias&&parts[1]==='random'&&parts.length===2)){const f=queryFilters(q,alias);const amount=int(q.get('amount'),1,50);const data=await rpc('random_contents',{p_type:f.type,p_category:f.category,p_intensity:f.intensity,p_language:f.language,p_safe:f.safe,p_amount:amount,p_exclude_ids:csv(q.get('exclude_ids')).map(uuid),p_exclude_flags:f.exclude});return send(200,amount===1?(data[0]||null):data,{count:data.length});}
 if(parts[0]==='contents'&&parts.length===2){const f=queryFilters(q);const data=(await table('published_contents',{...publicParams(f),id:'eq.'+uuid(parts[1]),limit:'1'})).data;if(!data.length)fail(404,'NOT_FOUND','Conteúdo não encontrado.');return send(200,data[0]);}
 if(path==='contents'||path==='search'||(alias&&parts.length===1)){const f=queryFilters(q,alias);const page=int(q.get('page'),1,1000),size=int(q.get('limit'),20,100);const p={...publicParams(f),limit:String(size),offset:String((page-1)*size),order:'published_at.desc,id.asc'};const search=str(q.get('q'),100);if(search){const term=search.replace(/[^\p{L}\p{N}\s-]/gu,' ').trim();if(!term)bad('Pesquisa inválida.');p.or=`(content.ilike.*${term}*,setup.ilike.*${term}*,punchline.ilike.*${term}*)`;}const result=await table('published_contents',p,q.get('count')==='1'||(q.has('page')&&q.get('count')!=='0')?{Prefer:'count=exact'}:{});const total=Number(result.headers.get('content-range')?.split('/').at(-1));return send(200,result.data,{page,limit:size,total:Number.isFinite(total)?total:null});}
 }
 if(method==='POST'){
 if(path==='submissions'){await limit(req,'submit',5,3600);const d=await body(req);if(d.accept_terms!==true)bad('Aceite as regras de contribuição.');await captcha(req,d);const token=randomBytes(32).toString('hex');const type=slug(d.type);const language=d.language||'pt-BR';if(!LANG.test(language))bad('Idioma inválido.');const intensity=d.intensity||'light';if(!['light','moderate','dark'].includes(intensity))bad('Intensidade inválida.');if(intensity!=='light'||flags(d.flags||[]).length)fail(403,'DARK_NOT_ALLOWED','Envios sensíveis exigem conta e Modo Dark.');const id=await rpc('submit_content',{p_type:type,p_category:slug(d.category),p_token_hash:hash(token),p_content:str(d.content,1500),p_setup:str(d.setup,500),p_punchline:str(d.punchline,500),p_intensity:intensity,p_language:language,p_flags:flags(d.flags||[]),p_author_name:str(d.author_name,60),p_source:str(d.source,1000),p_license:'community-authorized'});return send(201,{id,protocol:token,status:'pending'});}
 if(path==='submissions/status'){const d=await body(req);const token=str(d.protocol,64,true);if(!/^[a-f0-9]{64}$/.test(token))bad('Protocolo inválido.');const rows=await rpc('submission_status',{p_token_hash:hash(token)});if(!rows.length)fail(404,'NOT_FOUND','Protocolo não encontrado ou expirado.');return send(200,rows[0]);}
 if(parts[0]==='contents'&&parts.length===3&&['report','like'].includes(parts[2])){const d=await body(req),id=uuid(parts[1]);await limit(req,parts[2],parts[2]==='report'?5:30,3600);await captcha(req,d);if(parts[2]==='report'){const reason=str(d.reason,30,true);if(!['offensive','spam','duplicate','incorrect','copyright','privacy','other'].includes(reason))bad('Motivo inválido.');return send(201,{id:await rpc('report_content',{p_content_id:id,p_reason:reason,p_details:str(d.details,1000)})});}return send(200,{likes:await rpc('react_content',{p_content_id:id,p_visitor_hash:clientId(req),p_reaction:'like'})});}
 }
 fail(404,'NOT_FOUND','Rota não encontrada.');
 }catch(e){const status=e instanceof HttpError?e.status:500;if(status===429)res.setHeader('Retry-After','60');if(status===500)console.error('Unhandled API error',requestId,e?.name);res.statusCode=status;res.end(JSON.stringify({success:false,error:{code:e instanceof HttpError?e.code:'INTERNAL_ERROR',message:e instanceof HttpError?e.message:'Erro interno.',request_id:requestId}}));}
}
export {queryFilters,ALIASES};
