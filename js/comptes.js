/* Classeur TCG — comptes */
/* ---------- comptes (Supabase) ---------- */
const SB_URL='https://vuavolwsmiknzyooatnv.supabase.co',SB_KEY='sb_publishable_eE-Ta06XVXGlYD4xeY-Pbg_iV7FWR_9';
const SBLIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
let SBC=null,PROF=null,RECOVER=false,AUTHMODE='login',FRIENDS=null;
function sbLib(){return window.supabase?.createClient?Promise.resolve(window.supabase):new Promise((ok,ko)=>{const s=document.createElement('script');s.src=SBLIB;s.onload=()=>ok(window.supabase);s.onerror=()=>ko(new Error('lib'));document.head.appendChild(s)})}
async function sbInit(){
 if(SBC)return SBC;if(!SB_URL)throw new Error('config');
 const L=await sbLib();
 SBC=L.createClient(SB_URL,SB_KEY,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true,storageKey:'ctcg-sb'}});
 SBC.auth.onAuthStateChange((ev,ses)=>{if(ev==='PASSWORD_RECOVERY'){RECOVER=true;setTimeout(()=>go('reglages-compte'),0)}if(ev!=='INITIAL_SESSION')setUser(ses?.user||null)});
 const {data}=await SBC.auth.getSession();setUser(data?.session?.user||null);
 if(ME&&/[?&]code=/.test(location.search)){const u=await SBC.auth.getUser();if(u.data?.user){ME=u.data.user;await loadProf();if(route==='reglages')render()}}
 if(/[?&](code|error_description)=/.test(location.search)){if(!ME)toast(/error_description/.test(location.search)?'Lien expiré ou déjà utilisé : connecte-toi.':'Adresse confirmée : connecte-toi.');history.replaceState(null,'',location.pathname+location.hash)}
 return SBC}
const dIdent=()=>(ME?.identities||[]).find(i=>i.provider==='discord');
/* compte connecté ou déconnecté : profil, amis, synchro (une seule fois par changement) */
function setUser(u){const was=ME?.id;ME=u;if(ME?.id===was)return;PROF=null;FRIENDS=null;NPREF=null;if(ME){pushInit();setTimeout(admPing,1500)}
 if(ME){loadProf().then(()=>{if(route==='reglages'||route==='amis')render()});setTimeout(()=>Drive.sync(),0);loadFriends()}
 else{if(FRIEND)exitFriend();Drive.show(Drive.cid()?'need':'off');friendPill()}
 if(route==='reglages'||route==='amis'||route.startsWith('ami-'))render()}
async function loadProf(){if(!ME||!SBC)return null;const {data}=await SBC.from('profiles').select('*').eq('id',ME.id).maybeSingle();PROF=data||null;
 /* Discord lié : identifiant et nom repris automatiquement */
 const di=dIdent(),d=di?.identity_data||{},id=String(d.provider_id||d.sub||di?.id||''),nm=String(d.custom_claims?.global_name||d.full_name||d.name||'').slice(0,40);
 if(PROF&&/^\d{15,21}$/.test(id)&&(PROF.discord_id!==id||(!PROF.discord_name&&nm))){
  /* l'identifiant Discord est relu côté serveur dans le compte Discord vérifié (link_discord) : impossible d'en mettre un autre à la main */
  const {data:did,error}=await SBC.rpc('link_discord');
  if(!error){PROF.discord_id=did||null;if(!PROF.discord_name&&nm)PROF.discord_name=nm}
  else if(/link_discord|PGRST202|not find/i.test(error.message||error.code||'')){const up={discord_id:id,discord_name:PROF.discord_name||nm||null};const r=await SBC.from('profiles').update(up).eq('id',ME.id);if(!r.error)Object.assign(PROF,up)}}
 return PROF}
/* connexion avec Apple (obligatoire sur l'App Store dès qu'une autre connexion externe, ici Discord, est proposée) */
async function appleAuth(){try{await sbInit();
 /* appli iPhone : fenêtre native d'Apple (Face ID), puis jeton transmis à Supabase ; ailleurs : connexion web classique */
 const NA=window.Capacitor?.getPlatform?.()==='ios'&&window.Capacitor?.Plugins?.SignInWithApple;
 if(NA){const raw=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))].map(b=>b.toString(16).padStart(2,'0')).join('');
  let r;try{r=await NA.authorize({clientId:'fr.arroye.classeurtcg',redirectURI:APPURL(),scopes:'email name',nonce:hash})}catch(e){if(/cancel|1001/i.test(String(e?.message||e)))return;throw e}
  const {error}=await SBC.auth.signInWithIdToken({provider:'apple',token:r.response.identityToken,nonce:raw});if(error)throw error;return}
 const {error}=await SBC.auth.signInWithOAuth({provider:'apple',options:{redirectTo:APPURL()}});if(error)throw error}
 catch(e){toast(/provider is not enabled|Unsupported provider|not enabled/i.test(String(e?.message))?'La connexion avec Apple n’est pas encore activée.':'Connexion Apple impossible : '+(e?.message||e))}}
async function discordAuth(link){try{await sbInit();const o={provider:'discord',options:{redirectTo:APPURL(),scopes:'identify email'}};
 const {error}=link?await SBC.auth.linkIdentity(o):await SBC.auth.signInWithOAuth(o);if(error)throw error}catch(e){toast(/manual linking|linking is disabled/i.test(String(e?.message))?'La liaison Discord n’est pas encore activée dans Supabase.':/provider is not enabled|Unsupported provider/i.test(String(e?.message))?'La connexion Discord n’est pas encore activée dans Supabase.':AERR(e))}}
const AERR=e=>{const m=String(e?.message||e||'');return /Invalid login/i.test(m)?'E-mail ou mot de passe incorrect.':/not confirmed/i.test(m)?'Confirme d’abord ton adresse : ouvre le lien reçu par e-mail.':/already registered|already exists/i.test(m)?'Un compte existe déjà avec cette adresse.':/rate limit|too many/i.test(m)?'Trop d’essais : réessaie dans quelques minutes.':/Password should|weak/i.test(m)?'Mot de passe trop court (8 caractères minimum).':/network|fetch|lib/i.test(m)?'Connexion impossible : vérifie ton réseau.':'Erreur : '+m.slice(0,120)};
const APPURL=()=>location.origin+location.pathname;
function accountPanel(){
 if(!SB_URL)return '';
 const h2='<h2 style="font-size:18px">Mon compte</h2>';
 if(RECOVER)return `<div class="panel" style="display:grid;gap:10px">${h2}<form id="pwf" class="form"><label class="full">Nouveau mot de passe<input name="pw" type="password" minlength="8" required autocomplete="new-password"></label><button class="btn full" type="submit">Enregistrer le mot de passe</button></form></div>`;
 if(!ME){const su=AUTHMODE==='signup',fg=AUTHMODE==='forgot';
  return `<div class="panel" style="display:grid;gap:10px">${h2}
  <p class="note" style="margin:0">${su?'Crée ton compte : ta collection te suit sur tous tes appareils et tu peux ajouter des amis.':fg?'Indique ton adresse : tu recevras un lien pour choisir un nouveau mot de passe.':'Connecte-toi pour retrouver ta collection sur tous tes appareils et voir celles de tes amis.'}</p>
  ${fg?'':`<button class="btn full apl" data-act="apple"><svg viewBox="0 0 24 24" aria-hidden="true" style="width:18px;height:18px;fill:currentColor;margin-right:6px;vertical-align:-3px"><path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.4-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.8-1.1-2.8-4.1zM13.9 4.9c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z"/></svg>${su?'Créer mon compte avec Apple':'Se connecter avec Apple'}</button><button class="btn full dsc" data-act="discord">${I.discord}${su?'Créer mon compte avec Discord':'Se connecter avec Discord'}</button><p class="note" style="margin:0;text-align:center">ou avec ton e-mail</p>`}
  <form id="authf" class="form">${su?`<label class="full">Pseudo (visible par tes amis)<input name="pseudo" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_.\\-]{3,20}" autocomplete="nickname" placeholder="lettres, chiffres, . _ -"></label>`:''}
   <label class="full">E-mail<input name="email" type="email" required autocomplete="email"></label>
   ${fg?'':`<label class="full">Mot de passe<input name="pw" type="password" required minlength="${su?8:1}" autocomplete="${su?'new-password':'current-password'}"></label>`}
   <button class="btn full" type="submit">${su?'Créer mon compte':fg?'Recevoir le lien':'Se connecter'}</button></form>
  <div class="row">${su||fg?`<button class="btn alt" data-act="amode" data-id="login">J’ai déjà un compte</button>`:`<button class="btn alt" data-act="amode" data-id="signup">Créer un compte</button><button class="btn alt" data-act="amode" data-id="forgot">Mot de passe oublié</button>`}</div></div>`}
 const p=PROF||{},dl=dIdent(),sm='cursor:pointer;font-weight:600;min-height:40px;display:flex;align-items:center';
 return `<div class="panel" style="display:grid;gap:12px">${h2}
  <div class="fr" style="border:0;padding:0">${avatar(p.pseudo)}<span class="tx"><b>${esc(p.pseudo||'…')}</b><small>${dl?`${I.discord.replace('<svg','<svg style="display:inline-block;width:15px;height:15px;vertical-align:-3px;color:#5865F2"')} Discord lié${p.discord_name?' : '+esc(p.discord_name):''}`:esc(ME.email||'')}</small></span></div>
  ${dl?'':`<button class="btn full dsc" data-act="dlink">${I.discord}Lier mon Discord</button>`}
  <label style="display:flex;gap:10px;align-items:center;font-weight:600;cursor:pointer"><input type="checkbox" id="hidev" ${p.hide_value?'checked':''} style="width:22px;height:22px;flex:none;accent-color:var(--hd)">Masquer la valeur de ma collection à mes amis</label>
  <label style="display:flex;gap:10px;align-items:center;font-weight:600;cursor:pointer"><input type="checkbox" id="hides" ${p.hide_seen?'checked':''} style="width:22px;height:22px;flex:none;accent-color:var(--hd)">Masquer ma dernière connexion à mes amis</label>
  <details><summary style="${sm}">Modifier mon pseudo</summary>
  <form id="proff" class="form" style="margin-top:6px">
   <label class="full">Pseudo (visible par tes amis)<input name="pseudo" value="${esc(p.pseudo||'')}" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_.\\-]{3,20}"></label>
   ${dl?'':`<p class="note full" style="margin:0">Pour être mentionné sur Discord lors des échanges, touche « Lier mon Discord ».</p>`}
   <button class="btn full" type="submit">Enregistrer</button></form></details>
  <p class="note" style="margin:0" id="cst">Sauvegarde du compte : vérification…</p>
  <p class="note" style="margin:0">Tes amis voient tes cartes et tes souhaits, jamais tes boosters, tes photos ni tes alertes.</p>
  <details id="bkd"><summary style="${sm}">Sauvegardes (30 derniers jours)</summary><div id="bkl" class="note" style="display:grid;gap:6px;margin-top:6px">Chargement…</div></details>
  <button class="btn alt full" data-act="logout">Se déconnecter</button>
  <details><summary style="${sm};color:var(--down)">Supprimer mon compte</summary>
   <form id="delf" class="form" style="margin-top:6px"><p class="note full" style="margin:0">Ton compte, ta collection en ligne, tes amis et tes sauvegardes seront effacés définitivement. Pense à faire une sauvegarde (.json) avant si tu veux garder ta collection. Pour confirmer, tape ton pseudo <b>${esc(p.pseudo||'')}</b>.</p>
    <label class="full">Pseudo<input name="conf" autocomplete="off" autocapitalize="off" required></label>
    <button class="btn full" type="submit" style="background:var(--down)!important">Supprimer définitivement mon compte</button></form></details></div>`}
/* suppression du compte : effacé côté serveur (delete_my_account), puis déconnexion ; la collection reste sur cet appareil */
async function deleteAccount(d){
 if(String(d.conf||'').trim().toLowerCase()!==String(PROF?.pseudo||'').toLowerCase()){toast('Le pseudo ne correspond pas.');return}
 try{await sbInit();const {error}=await SBC.rpc('delete_my_account');if(error)throw error;
  await SBC.auth.signOut().catch(()=>{});Drive.clearLocal();toast('Ton compte a été supprimé.');setUser(null);go('reglages')}
 catch(e){toast(/delete_my_account|PGRST202|not find/i.test(String(e?.message||e?.code))?'La suppression de compte n’est pas encore activée sur le serveur.':'Suppression impossible : '+(e?.message||e))}}
async function authSubmit(d){
 try{await sbInit();
  if(AUTHMODE==='signup'){const ps=d.pseudo.trim();const {data:free}=await SBC.rpc('pseudo_free',{p:ps});if(free===false){toast('Ce pseudo est déjà pris.');return}
   const {data,error}=await SBC.auth.signUp({email:d.email.trim(),password:d.pw,options:{data:{pseudo:ps},emailRedirectTo:APPURL()}});if(error)throw error;
   if(data.session)toast('Compte créé, bienvenue !');else{AUTHMODE='login';toast('Compte créé : ouvre le lien reçu par e-mail pour le confirmer.');render()}}
  else if(AUTHMODE==='forgot'){const {error}=await SBC.auth.resetPasswordForEmail(d.email.trim(),{redirectTo:APPURL()});if(error)throw error;AUTHMODE='login';toast('E-mail envoyé : ouvre le lien sur cet appareil.');render()}
  else{const {error}=await SBC.auth.signInWithPassword({email:d.email.trim(),password:d.pw});if(error)throw error;toast('Connecté.')}
 }catch(e){toast(AERR(e))}}
async function profSubmit(d){
 try{const up={pseudo:d.pseudo.trim()};if(d.dname!=null)up.discord_name=d.dname.trim()||null;
  if(up.pseudo.toLowerCase()!==(PROF?.pseudo||'').toLowerCase()){const {data:free}=await SBC.rpc('pseudo_free',{p:up.pseudo});if(free===false){toast('Ce pseudo est déjà pris.');return}}
  const {error}=await SBC.from('profiles').update(up).eq('id',ME.id);if(error)throw error;await loadProf();toast('Profil enregistré.');render()}catch(e){toast(AERR(e))}}

/* ---------- amis ---------- */
async function loadFriends(){if(!ME)return FRIENDS=null;try{await sbInit();const {data,error}=await SBC.rpc('my_friends');if(error)throw error;FRIENDS=data||[]}catch(e){FRIENDS=FRIENDS||null}friendPill();return FRIENDS}
function friendPill(){const b=$('#dka');if(!b)return;b.querySelector('.pill')?.remove();const n=(FRIENDS||[]).filter(f=>f.status==='pending'&&f.incoming).length;if(n)b.insertAdjacentHTML('beforeend',`<i class="pill">${n}</i>`)}
const avatar=(p,vu)=>`<span class="av" style="background:${PCOL[hue(p)%PCOL.length]}">${esc(String(p||'?').slice(0,1).toUpperCase())}${vu?`<i class="vu${vuAge(vu)<60?' on':vuAge(vu)<10080?' sem':''}"></i>`:''}</span>`;
/* dernière connexion d'un ami (ouverture de l'appli, notée au plus toutes les 30 min) */
const vuAge=d=>(Date.now()-new Date(d))/6e4;
function vuAmi(d){const m=vuAge(d);return m<60?'En ligne récemment':m<1440?`Vu il y a ${Math.round(m/60)} h`:m<2880?'Vu hier':m<43200?`Vu il y a ${Math.round(m/1440)} j`:'Vu il y a + d’un mois'}
async function vFriends(){
 title('Amis');tools(TB.discord);
 if(!SB_URL){app.innerHTML='<div class="view"><p class="empty">Les amis arrivent bientôt.</p></div>';return}
 if(!ME){app.innerHTML=`<div class="view scroll" style="gap:12px"><div class="panel" style="display:grid;gap:10px"><h2 style="font-size:18px">Tes amis</h2><p style="margin:0">Connecte-toi à ton compte pour ajouter des amis, consulter leur collection et voir les échanges possibles.</p><button class="btn full" data-go="reglages">Me connecter</button></div></div>`;return}
 app.innerHTML='<div class="view"><p class="empty">Chargement…</p></div>';
 await loadFriends();if(route!=='amis')return;
 const L=FRIENDS||[],inc=L.filter(f=>f.status==='pending'&&f.incoming),out=L.filter(f=>f.status==='pending'&&!f.incoming),ok=L.filter(f=>f.status==='accepted');
 app.innerHTML=`<div class="view scroll" style="gap:12px">
  <form id="addf" class="panel form" style="display:grid;gap:8px"><label class="full">Ajouter un ami<input name="p" required placeholder="Son pseudo dans l’appli" autocomplete="off"></label><button class="btn full" type="submit">Envoyer la demande</button></form>
  ${inc.length?`<h2 style="font-size:16px">Demandes reçues</h2>${inc.map(f=>`<div class="fr">${avatar(f.pseudo)}<span class="tx"><b>${esc(f.pseudo)}</b><small>veut t’ajouter en ami</small></span><span class="acts"><button class="btn" data-act="facc" data-id="${f.fid}">Accepter</button><button class="btn alt" data-act="fref" data-id="${f.fid}">Refuser</button></span></div>`).join('')}`:''}
  <h2 style="font-size:16px">Mes amis</h2>
  ${ok.length?ok.map(f=>`<button class="fr" data-go="ami-${esc(f.user_id)}">${avatar(f.pseudo,f.vu)}<span class="tx"><b>${esc(f.pseudo)}</b><small data-tx="${esc(f.user_id)}">${[f.vu?vuAmi(f.vu):'',f.discord_name?(f.vu?'':'Discord : ')+esc(f.discord_name):''].filter(Boolean).join(' · ')||'Voir sa collection et les échanges possibles'}</small></span>${I.next}</button>`).join(''):'<p class="note" style="margin:0">Pas encore d’ami : envoie une demande avec son pseudo.</p>'}
  ${out.length?`<h2 style="font-size:16px">En attente</h2>${out.map(f=>`<div class="fr">${avatar(f.pseudo)}<span class="tx"><b>${esc(f.pseudo)}</b><small>demande envoyée</small></span><span class="acts"><button class="btn alt" data-act="fdel" data-id="${f.fid}">Annuler</button></span></div>`).join('')}`:''}
  <p class="note" style="margin:0">Ton pseudo : <b>${esc(PROF?.pseudo||'…')}</b> · donne-le à tes amis pour qu’ils t’ajoutent.</p>
 </div>`;
 for(const f of ok)friendCol(f.user_id).then(v=>{const el=document.querySelector(`[data-tx="${CSS.escape(f.user_id)}"]`);if(!el||route!=='amis')return;const{give,get}=tradeOf(v?.cards||{});
  if(give.length||get.length)el.outerHTML=`<small class="txc">🔁 Tu peux donner <b>${give.length}</b> · recevoir <b>${get.length}</b>${v?.hide?'':` <span>(${eur(tVal(give))} / ${eur(tVal(get))})</span>`}</small>`}).catch(()=>{})}
async function addFriend(p){try{const {data,error}=await SBC.rpc('request_friend',{p_pseudo:p.trim()});if(error)throw error;
 toast({introuvable:'Aucun joueur avec ce pseudo.',soi:'C’est ton propre pseudo !',deja:'Vous êtes déjà amis.',accepte:'Demande acceptée : vous êtes amis !',envoyee:'Demande envoyée.',trop:'Trop de demandes aujourd’hui.'}[data]||'Demande envoyée.');render()}catch(e){toast(AERR(e))}}
async function friendAct(a,id){try{if(a==='facc'||a==='fref'){const {error}=await SBC.rpc('respond_friend',{p_id:+id,p_accept:a==='facc'});if(error)throw error;toast(a==='facc'?'Vous êtes amis !':'Demande refusée.')}else{const {error}=await SBC.rpc('remove_friend',{p_id:+id});if(error)throw error;toast('C’est fait.')}
 if(route.startsWith('ami-'))go('amis');else render()}catch(e){toast(AERR(e))}}
/* collection d'un ami : lue à la demande, jamais enregistrée */
const FCOL={};
async function friendCol(uid,force){if(FCOL[uid]&&!force&&Date.now()-FCOL[uid].t<5*6e4)return FCOL[uid].v;const {data,error}=await SBC.rpc('friend_collection',{p_user:uid});if(error)throw error;FCOL[uid]={t:Date.now(),v:data};return data}
const dbl=e=>qty(e)>=2;
const cardLbl=(id,e)=>`${e.name||id} (${e.setName||e.set||''}${e.lid?' n° '+e.lid:''})${e.pn?' · '+eur(e.pn):''}`;
/* échanges possibles avec un ami : mes doubles dans ses souhaits, ses doubles dans les miens */
function tradeOf(fc){const mine=S.cards,give=Object.entries(mine).filter(([id,e])=>dbl(e)&&fc[id]?.w&&!qty(fc[id])),get=Object.entries(fc).filter(([id,e])=>dbl(e)&&mine[id]?.w&&!qty(mine[id]));return{give,get}}
const tVal=L=>L.reduce((a,[,e])=>a+(e.pn||0),0);
function tradeBal(uid){const b=$('#tbal');if(!b)return;const fc=FCOL[uid]?.v?.cards||{},sum=(side,src)=>Object.keys(TRADE[side]).filter(id=>TRADE[side][id]&&src[id]).reduce((a,id)=>a+(src[id].pn||0),0);
 const g=sum('give',S.cards),r=sum('get',fc),d=r-g,m=Math.max(g,r);
 b.innerHTML=!g&&!r?'Coche des cartes pour comparer les valeurs.':`Tu donnes <b>${eur(g)}</b> · tu reçois <b>${eur(r)}</b><br>${m&&Math.abs(d)<=Math.max(1,m*.1)?'<span class="ok">✓ Échange équilibré</span>':`<span class="gap">Écart de ${eur(Math.abs(d))} en ${d>0?'ta':'sa'} faveur</span>`}`}
let TRADE={give:{},get:{}};
async function vFriend(uid){
 title('Ami');if(!ME){go('amis');return}
 app.innerHTML='<div class="view"><p class="empty">Chargement…</p></div>';
 let f,col;try{await sbInit();if(!FRIENDS)await loadFriends();f=(FRIENDS||[]).find(x=>x.user_id===uid&&x.status==='accepted');if(!f){go('amis');return}col=await friendCol(uid)}catch(e){app.innerHTML=`<div class="view"><p class="empty">Collection indisponible pour le moment.</p><button class="btn" data-act="retry">Réessayer</button></div>`;return}
 if(route!=='ami-'+uid)return;
 title(f.pseudo);
 const fc=col.cards||{},mine=S.cards;
 const {give,get}=tradeOf(fc);
 const nOwn=Object.values(fc).filter(e=>qty(e)>0).length,nW=Object.values(fc).filter(e=>e.w).length;
 const cell=(side,[id,e])=>{const im=imgU(e.img,'low');return `<label><input type="checkbox" data-trade="${side}" value="${esc(id)}" ${TRADE[side][id]?'checked':''}>${im?`<img loading="lazy" alt="" src="${esc(im)}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'nm',textContent:${esc(JSON.stringify(e.name||''))}}))">`:`<span class="nm">${esc(e.name||id)}</span>`}<span>${esc(e.name||id)}</span><small>${esc(e.setName||e.set||'')}${e.lid?' · n° '+esc(e.lid):''}</small>${e.pn&&!FCOL[uid]?.v?.hide?`<em>${eur(e.pn)}</em>`:''}</label>`};
 app.innerHTML=`<div class="view scroll" style="gap:14px">
  <div class="fr">${avatar(f.pseudo)}<span class="tx"><b>${esc(f.pseudo)}</b><small>${nOwn} carte${nOwn>1?'s':''} différente${nOwn>1?'s':''} · ${nW} souhait${nW>1?'s':''}${f.discord_name?' · Discord : '+esc(f.discord_name):''}</small></span></div>
  <button class="btn full fvb" data-act="fview" data-id="${esc(uid)}">${I.eye}Voir sa collection</button>
  <div class="panel" style="display:grid;gap:10px"><h2 style="font-size:17px">Tu peux lui donner <span class="note">(tes doubles dans ses souhaits)</span></h2>${give.length?`<div class="trd">${give.map(x=>cell('give',x)).join('')}</div>`:'<p class="note" style="margin:0">Aucun de tes doubles n’est dans ses souhaits.</p>'}</div>
  <div class="panel" style="display:grid;gap:10px"><h2 style="font-size:17px">Il peut te donner <span class="note">(ses doubles dans tes souhaits)</span></h2>${get.length?`<div class="trd">${get.map(x=>cell('get',x)).join('')}</div>`:'<p class="note" style="margin:0">Aucun de ses doubles n’est dans tes souhaits.</p>'}</div>
  ${give.length||get.length?`<div class="panel form" style="display:grid;gap:8px"><label class="full">Message (facultatif)<input id="tnote" maxlength="300" placeholder="Ex. : on se voit samedi ?"></label><p class="tbal" id="tbal"></p><button class="btn full" data-act="ftrade" data-id="${esc(uid)}">Proposer sur Discord</button><p class="note" style="margin:0">Coche les cartes, puis envoie : la proposition est publiée dans le salon #échanges du serveur Discord de l’appli. L’échange se fait ensuite entre vous ; chacun met sa collection à jour à la main.</p></div>`:''}
  <button class="btn alt full" data-act="fdel" data-id="${f.fid}">Retirer ${esc(f.pseudo)} de mes amis</button>
 </div>`;tradeBal(uid)}
async function sendTrade(uid){
 const col=FCOL[uid]?.v,fc=col?.cards||{},pick=(side,src)=>Object.keys(TRADE[side]).filter(id=>TRADE[side][id]&&src[id]).map(id=>({t:cardLbl(id,src[id]),i:imgU(src[id].img,'low')}));
 const give=pick('give',S.cards),get=pick('get',fc);if(!give.length&&!get.length){toast('Coche au moins une carte.');return}
 try{const {data,error}=await SBC.rpc('propose_trade',{p_friend:uid,p_give:give,p_get:get,p_note:$('#tnote')?.value||''});if(error)throw error;
  if(data==='ok'){SBC.rpc('notify_trade',{p_friend:uid}).then(()=>{},()=>{});TRADE={give:{},get:{}};toast('Proposition publiée sur Discord !');render()}else toast({webhook:'Le salon Discord n’est pas encore relié à l’appli.',trop:'Trop de propositions cette heure-ci.',vide:'Coche au moins une carte.'}[data]||'Envoi impossible.')}catch(e){toast(AERR(e))}}
/* consultation de la collection d'un ami : on remplace l'affichage, jamais les données enregistrées */
function enterFriend(uid){const v=FCOL[uid]?.v,f=(FRIENDS||[]).find(x=>x.user_id===uid);if(!v||!f)return;
 const mine=S;FRIEND={uid,pseudo:f.pseudo,hide:!!v.hide,mine};F=FDEF();CUR=null;
 S=Object.assign(blank(),{cards:JSON.parse(JSON.stringify(v.cards||{})),releases:mine.releases,logos:mine.logos});S.hist=Object.assign({total:[],c:{},cv:[],sv:[]},{});
 QUICK_SAVED=QUICK;QUICK=false;document.body.classList.add('ro');if(v.hide)document.body.classList.add('noval');go('accueil')}
let QUICK_SAVED=false;
function exitFriend(silent){if(!FRIEND)return;const uid=FRIEND.uid;S=FRIEND.mine;FRIEND=null;F=FDEF();CUR=null;QUICK=QUICK_SAVED;document.body.classList.remove('ro','noval');if(!silent)go('ami-'+uid)}
function friendBar(){const b=$('#fbar');if(!b)return;if(typeof BGPICK!=='undefined'&&BGPICK){b.hidden=false;b.innerHTML=`<span>🖼️ Touche la carte à mettre en fond de la tuile ${esc(TCG[BGPICK].n)}</span><button data-act="bgcancel">Annuler</button>`;return}b.hidden=!FRIEND;if(FRIEND)b.innerHTML=`<span>👀 Collection de ${esc(FRIEND.pseudo)} · consultation</span><button data-act="fquit">Revenir à la mienne</button>`}
const RO_ACTS=new Set(['back','close','sclose','prev','next','eye','filters','freset','retry','refreshset','fquit']);
