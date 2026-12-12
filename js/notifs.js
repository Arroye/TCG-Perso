/* notifications sur le téléphone (appli iPhone ; Android dès que Firebase sera branché)
   - l'autorisation n'est demandée qu'au bon moment : première alerte de prix, ou bouton « Activer » des Réglages
   - chaque type se coupe ou s'active dans Réglages › Notifications (enregistré sur le compte, respecté par le serveur) */
const NP=()=>{const C=window.Capacitor;return C?.isNativePlatform?.()&&C.getPlatform()==='ios'?C.Plugins?.PushNotifications:null};
const NTYPES=[
 ['Prix',[['prix','Souhaits et boosters sous ton prix cible',true],['hausse','Forte hausse d’une de tes cartes (le lundi)',false],['bilan','Bilan de ta collection (le 1er du mois)',false]]],
 ['Sorties',[['sortie','Sortie qui approche (3 jours avant et le jour J)',false],['annonce','Nouvelle sortie annoncée',false]]],
 ['Amis',[['echange','Proposition d’échange',true],['ami','Demande d’ami',true],['ami_souhait','Un ami possède une carte de tes souhaits (le lundi)',false]]]];
let NPREF=null,NPERM='',NTOK=LS.get('ctcg-ptok','');
async function pushPerm(){const P=NP();if(!P)return '';try{NPERM=(await P.checkPermissions()).receive}catch(e){NPERM=''}return NPERM}
let NLIS=false;
function pushListen(){const P=NP();if(!P||NLIS)return;NLIS=true;
 P.addListener('registration',t=>{NTOK=t.value;LS.set('ctcg-ptok',NTOK);if(ME&&SBC)SBC.rpc('register_push',{p_token:t.value,p_platform:'ios'}).then(()=>{},()=>{})});
 P.addListener('registrationError',()=>{});
 // toucher une notification ouvre la bonne page
 P.addListener('pushNotificationActionPerformed',a=>{const u=a?.notification?.data?.url;if(typeof u==='string'&&/^#[\w%-]+$/.test(u))location.hash=u})}
/* à chaque lancement (connecté et autorisé) : on renouvelle l'appareil auprès du serveur */
async function pushInit(){const P=NP();if(!P||!ME)return;pushListen();if(await pushPerm()==='granted')P.register().catch(()=>{})}
/* demande d'autorisation (une seule fois par iOS ; ensuite il faut passer par les réglages du téléphone) */
async function pushAsk(){const P=NP();if(!P||!ME)return false;pushListen();let p=await pushPerm();
 if(p==='prompt'||p==='prompt-with-rationale'){try{p=(await P.requestPermissions()).receive}catch(e){}}
 NPERM=p;if(p==='granted'){await P.register().catch(()=>{});return true}return false}
/* première alerte de prix : c'est le moment de proposer les notifications */
async function pushAfterAlert(){if(!NP()||!ME||LS.get('ctcg-pasked',0))return;LS.set('ctcg-pasked',1);if(await pushPerm()==='granted')return;
 if(await pushAsk())toast('Tu seras prévenu sur ton téléphone quand ce prix sera atteint.')}
/* déconnexion : ce téléphone ne reçoit plus les notifications du compte */
async function pushOff(){if(!NP()||!ME||!NTOK||!SBC)return;await SBC.rpc('unregister_push',{p_token:NTOK}).then(()=>{},()=>{})}
async function loadNPrefs(){if(!ME||!SBC)return;const {data}=await SBC.from('notif_prefs').select('prefs').eq('user_id',ME.id).maybeSingle();NPREF=data?.prefs||{}}
const nOn=(k,d)=>NPREF&&typeof NPREF[k]==='boolean'?NPREF[k]:d;
async function setNPref(k,v){NPREF=Object.assign({},NPREF,{[k]:v});const {error}=await SBC.from('notif_prefs').upsert({user_id:ME.id,prefs:NPREF,updated_at:new Date().toISOString()});if(error)toast(AERR(error))}
function notifPanel(){
 const h=t=>`<div class="panel" id="npan" style="display:grid;gap:8px"><h2 style="font-size:18px">Notifications</h2>${t}</div>`;
 if(!NP())return h(`<p class="note" style="margin:0">${window.Capacitor?.getPlatform?.()==='android'?'Les notifications arrivent bientôt sur Android.':'Les notifications sur le téléphone sont disponibles dans l’appli iPhone (App Store / TestFlight).'}</p>`);
 if(!ME)return h('<p class="note" style="margin:0">Connecte-toi à ton compte pour recevoir des notifications.</p>');
 if(NPREF===null||!NPERM){Promise.all([loadNPrefs(),pushPerm()]).then(()=>{const p=$('#npan');if(p)p.outerHTML=notifPanel()}).catch(()=>{});return h('<p class="note" style="margin:0">Chargement…</p>')}
 const top=NPERM==='granted'?'':NPERM==='denied'
  ?`<p class="note" style="margin:0">Les notifications sont bloquées pour Classeur TCG. Pour les recevoir : Réglages de l’iPhone › Notifications › Classeur TCG › Autoriser.</p>`
  :`<p class="note" style="margin:0">Reçois tes alertes de prix et les propositions de tes amis directement sur ton téléphone.</p><button class="btn full" data-act="pushask">Activer les notifications</button>`;
 return h(top+NTYPES.map(([g,L])=>`<div class="ngrp"><h3>${g}</h3>${L.map(([k,l,d])=>`<button class="tog nrow" data-act="npref" data-k="${k}" aria-pressed="${nOn(k,d)}">${l}<i></i></button>`).join('')}</div>`).join('')
  +'<p class="note" style="margin:0">Les notifications du relevé de nuit arrivent vers 9 h. Jamais de rappels pour te faire revenir.</p>')}
