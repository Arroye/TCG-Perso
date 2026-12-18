/* Inscriptions : visible seulement pour les comptes listés dans app_admins (voir supabase/admin.sql) */
let ADMST=null;
async function loadAdmin(){if(!ME||!SBC)return null;try{const {data,error}=await SBC.rpc('admin_stats');if(error||!data)return ADMST=null;return ADMST=data}catch(e){return ADMST=null}}
function admWhen(d){if(!d)return '';const t=new Date(d),j=Math.floor((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5),h=t.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
 return j<=0?`aujourd’hui ${h}`:j===1?`hier ${h}`:t.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}
function adminHTML(){const a=ADMST;if(!a)return '<div class="panel"><p class="note" style="margin:0">Chargement…</p></div>';
 return `<div class="adm"><div class="admk">${[['Comptes',a.total],['24 h','+'+a.jour],['7 jours','+'+a.semaine],['Actifs 7 j',a.actifs]].map(([l,v])=>`<div class="panel"><b>${esc(String(v))}</b><small>${l}</small></div>`).join('')}</div>
 <div class="ghd">Derniers inscrits</div><div class="grp">${(a.derniers||[]).map(u=>`<div class="gr admu"><span>${esc(u.pseudo||'(sans pseudo)')}</span><small>${admWhen(u.created_at)}${u.last_sign_in_at?` · vu ${admWhen(u.last_sign_in_at)}`:''}</small></div>`).join('')||'<div class="gr">Aucun compte</div>'}</div>
 <button class="btn alt" data-act="admref">Actualiser</button></div>`}
async function adminSlot(){const el=$('#admg');if(!el)return;const a=await loadAdmin();const e2=$('#admg');if(!e2)return;
 e2.innerHTML=a?`<div class="ghd">Administration</div><div class="grp"><button class="gr" data-go="reglages-inscrits"><span class="gi" style="background:#2f6f6a">${ICX.users}</span>Inscriptions<small>${a.total}${a.semaine?` · +${a.semaine}`:''}</small><span class="chev">${ICX.chev}</span></button></div>`:''}
document.addEventListener('click',async e=>{if(!e.target.closest('[data-act="admref"]'))return;await loadAdmin();if(route==='reglages-inscrits')render()});
