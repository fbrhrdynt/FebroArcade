export const $=s=>document.querySelector(s);
async function raw(path,body,headers={}){const r=await fetch('/api/leaderboard/v2/'+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...headers},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)});let v;try{v=await r.json();}catch{throw Error('The arcade service is unavailable. Please try again.');}if(!r.ok)throw Error(v.error||'Request failed');return v;}
let identityReady=null,initialized=false;
// Serialize first identity creation so concurrent dashboard requests share one cookie.
function boot(){if(!identityReady)identityReady=raw('me').then(v=>{initialized=true;return v;}).catch(e=>{identityReady=null;throw e;});return identityReady;}
export async function api(path,body,headers={}){if(!initialized){const me=await boot();if(path==='me'&&body===undefined)return me;}return raw(path,body,headers);}
export function el(tag,props={},children=[]){const n=document.createElement(tag);for(const [k,v]of Object.entries(props)){if(k==='class')n.className=v;else if(k==='text')n.textContent=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,v);}for(const c of children)n.append(c);return n;}
export function notice(message,error=false){const n=$('#feedback');if(n){n.textContent=message;n.hidden=false;n.className='v-notice'+(error?' error':'');}}
export function button(text,handler,cls=''){return el('button',{class:'v-btn '+cls,type:'button',text,onclick:async()=>{try{await handler();}catch(e){notice(e.message,true);}}});}
export function link(text,href,cls=''){return el('a',{text,href,class:cls});}
export function nav(){const n=$('#nav');if(n)n.append(link('FEBRO ARCADE','/','v-logo'),el('nav',{class:'v-links','aria-label':'Main navigation'},[link('Games','/#games'),link('Rankings','/leaderboard/'),link('Challenges','/challenges/'),link('Multiplayer','/multiplayer/'),link('Passport','/passport/')]));}
nav();
if(document.querySelector('.v-nav')){const p=link('Your player ↗','/profile/','v-player-link');document.querySelector('.v-nav').append(p);api('me').then(me=>{const index=Math.max(0,['★','⚡','🌈','🚀','🐙','🐸','🎮','🍒'].indexOf(me.avatar));p.replaceChildren(el('img',{src:'/assets/avatars/avatar-'+index+'.svg',alt:'',width:'26',height:'26'}),el('span',{text:me.nickname+' / Lv. '+me.level}));}).catch(()=>{});document.querySelectorAll('.v-links a').forEach(a=>{if(a.pathname===location.pathname)a.setAttribute('aria-current','page');});}
if(document.body.classList.contains('arcade-v2')&&document.querySelector('.v-game[data-game]')){document.body.classList.add('v-game-mode');const main=document.querySelector('main');main?.prepend(link('← Back to Arcade','/','v-back'));}

export function safeStore(key,value){try{if(value===undefined)return JSON.parse(localStorage.getItem(key)||'null');localStorage.setItem(key,JSON.stringify(value));}catch{return null;}}
export function countdown(ms){const d=Math.max(0,ms-Date.now()),h=Math.floor(d/3600000),m=Math.floor(d%3600000/60000);return h+'h '+m+'m';}
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/arcade-sw.js',{scope:'/'}).catch(()=>{});
