// Add navigation and progression feedback without altering legacy game mechanics.
import {api,el,link,safeStore} from './arcade-api.js?v=3';
const bar=el('div',{class:'v-legacy-toolbar'},[link('← Arcade','/'),link('Rankings','/leaderboard/'),link('Passport','/passport/')]);document.body.prepend(bar);
const feedback=el('p',{class:'v-notice',role:'status',hidden:''});bar.append(feedback);document.addEventListener('arcade:score-saved',async()=>{try{const p=await api('me');feedback.hidden=false;feedback.textContent=`Verified round saved · Level ${p.level} · ${p.xp} XP. Your passport has been updated.`;}catch{}});
const recent=safeStore('arcade:visited')||[];safeStore('arcade:visited',[location.pathname,...recent.filter(v=>v!==location.pathname)].slice(0,20));
