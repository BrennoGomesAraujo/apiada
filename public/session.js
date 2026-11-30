// Share one short-lived identity lookup across the header, feed and account UI.
let cached,until=0,pending;let generation=0;
export function resetSession(){generation++;cached=undefined;until=0;pending=undefined;}
export async function session(force=false){if(!force&&Date.now()<until)return cached;if(pending)return pending;const g=generation;const task=(async()=>{try{const r=await fetch('/v1/account/session',{cache:'no-store'});const j=await r.json();if(r.status===401||r.status===403){if(g===generation){cached=null;until=Date.now()+15000;}return null;}if(!r.ok||!j.success)throw Error(j.error?.message||'Sessão indisponível.');if(g===generation){cached=j.data;until=Date.now()+60000;}return j.data;}finally{if(pending===task)pending=undefined;}})();pending=task;return task;}
export async function updateAccount(){const label=document.querySelector('.nav-account .inner');if(!label)return;try{const u=await session();label.textContent=u?(u.display_name||u.email?.split('@')[0]||'Conta').trim().split(/\s+/)[0]:'Minha conta';label.title=u?.display_name||'Minha conta';}catch{/* temporary network errors are not a logout */}}
export function sessionChanged(){resetSession();updateAccount();}
