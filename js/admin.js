/* Inscriptions : visible seulement pour les comptes listés dans app_admins (voir supabase/admin.sql) */
let ADMST=null,ADMTRI=localStorage.getItem('ctcg-admtri')||'vu';
const admT=d=>d?new Date(d).getTime():0;
/* liste triée : par dernière connexion (défaut) ou par date d'inscription */
function admList(a){const l=[...(a.derniers||[])];if(ADMTRI==='vu')l.sort((x,y)=>admT(y.vu)-admT(x.vu)||admT(y.created_at)-admT(x.created_at));return l.slice(0,30)}
async function loadAdmin(){if(!ME||!SBC)return null;try{const {data,error}=await SBC.rpc('admin_stats');if(error||!data)return ADMST=null;(data.derniers||[]).forEach(u=>{if(!('vu' in u))u.vu=u.last_sign_in_at||null});return ADMST=data}catch(e){return ADMST=null}}
function admWhen(d){if(!d)return '';const t=new Date(d),j=Math.floor((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5),h=t.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
 return j<=0?`aujourd’hui ${h}`:j===1?`hier ${h}`:t.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}
function adminHTML(){const a=ADMST;if(!a)return '<div class="panel"><p class="note" style="margin:0">Chargement…</p></div>';
 return `<div class="adm"><div class="admk">${[['Comptes',a.total],['24 h','+'+a.jour],['7 jours','+'+a.semaine],['Actifs 7 j',a.actifs]].map(([l,v])=>`<div class="panel"><b>${esc(String(v))}</b><small>${l}</small></div>`).join('')}</div>
 <div class="seg admt">${[['vu','Dernière connexion'],['ins','Inscription']].map(([k,l])=>`<button data-admtri="${k}" aria-pressed="${ADMTRI===k}">${l}</button>`).join('')}</div>
 <div class="grp">${admList(a).map(u=>`<div class="gr admu"><span>${esc(u.pseudo||'(sans pseudo)')}<em>${admWhen(u.created_at)}</em></span><small>${u.vu?`vu ${admWhen(u.vu)}`:'jamais vu'}</small></div>`).join('')||'<div class="gr">Aucun compte</div>'}</div>
 <button class="btn alt" data-act="admref">Actualiser</button></div>`}
async function adminSlot(){const el=$('#admg');if(!el)return;const a=await loadAdmin();const e2=$('#admg');if(!e2)return;
 e2.innerHTML=a?`<div class="ghd">Administration</div><div class="grp"><button class="gr" data-go="reglages-inscrits"><span class="gi" style="background:#2f6f6a">${ICX.users}</span>Inscriptions<small>${a.total}${a.semaine?` · +${a.semaine}`:''}</small><span class="chev">${ICX.chev}</span></button>${S.ui?.quetes?'':`<button class="gr" data-act="qadm"><span class="gi" style="background:#b8322a"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22V4m0 0c4-3 8 3 16 0v10c-8 3-12-3-16 0"/></svg></span>Quêtes<span class="chev">${ICX.chev}</span></button>`}</div>`:''}
/* Quêtes (essai) : activables depuis l'appli par un admin, sans passer par #quetes-essai */
document.addEventListener('click',e=>{if(!e.target.closest('[data-act="qadm"]'))return;S.ui=S.ui||{};S.ui.quetes=true;save(true);go('quetes')});
document.addEventListener('click',async e=>{const t=e.target.closest('[data-admtri]');if(t){ADMTRI=t.dataset.admtri;localStorage.setItem('ctcg-admtri',ADMTRI);if(route==='reglages-inscrits')render();return}
 if(!e.target.closest('[data-act="admref"]'))return;await loadAdmin();if(route==='reglages-inscrits')render()});
/* dernière connexion : note l'ouverture de l'appli (au plus toutes les 30 min) */
function admPing(){if(!ME||!SBC||document.hidden)return;const k='ctcg-ping-'+ME.id,t=+localStorage.getItem(k)||0;if(Date.now()-t<18e5)return;localStorage.setItem(k,Date.now());SBC.rpc('ping').then(()=>{},()=>{})}
document.addEventListener('visibilitychange',admPing);
