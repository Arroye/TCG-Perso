/* Classeur TCG — reglages */
/* ---------- réglages ---------- */
/* sauvegardes quotidiennes (faites la nuit) : revenir à une date */
let BKP=null,BKSEL='';
async function loadBackups(){const el=$('#bkl');if(!el||!ME)return;try{const {data,error}=await SBC.from('backups').select('day').eq('user_id',ME.id).order('day',{ascending:false});if(error)throw error;BKP=data||[];
 el.innerHTML=BKP.length?BKP.map(b=>`<div style="display:flex;align-items:center;gap:8px"><span style="flex:1">${esc(fdate(b.day))}</span>${BKSEL===b.day?`<button class="btn" style="min-height:34px;font-size:13px;background:var(--orange)" data-act="bkok" data-id="${esc(b.day)}">Confirmer</button><button class="btn alt" style="min-height:34px;font-size:13px" data-act="bksel" data-id="">Annuler</button>`:`<button class="btn alt" style="min-height:34px;font-size:13px" data-act="bksel" data-id="${esc(b.day)}">Restaurer</button>`}</div>`).join('')+'<span>Restaurer remplace ta collection actuelle par celle de cette date (cartes, souhaits, boosters).</span>':'Pas encore de sauvegarde : la première est faite la nuit prochaine.'}catch(e){el.textContent='Sauvegardes indisponibles pour le moment.'}}
async function restoreBackup(day){try{const {data,error}=await SBC.from('backups').select('data').eq('user_id',ME.id).eq('day',day).maybeSingle();if(error||!data)throw error||new Error('vide');
 S=Object.assign(blank(),data.data);S.hist=Object.assign({total:[],c:{},cv:[],sv:[]},S.hist||{});S.updated=Date.now();
 for(const e of Object.values(S.cards||{}))e.u=Date.now();for(const x of [...(S.sealed||[]),...(S.wpacks||[])])x.u=Date.now();
 LS.set('ctcg-state',S);await Drive.push();BKSEL='';toast('Collection restaurée au '+fdate(day)+'.');render()}catch(e){toast('Restauration impossible pour le moment.')}}
async function cloudState(){const el=$('#cst');if(!el||!ME)return;try{const {data,error}=await SBC.from('collections').select('updated_at').eq('user_id',ME.id).maybeSingle();if(error)throw error;
 el.textContent=(Drive.err?'Dernière erreur : '+Drive.err.slice(0,120)+' · ':'')+(data?'Sauvegarde du compte : '+new Date(data.updated_at).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'Sauvegarde du compte : pas encore faite (touche l’icône de synchro).')}catch(e){el.textContent='Sauvegarde du compte : erreur ('+String(e.message||e).slice(0,80)+')'}}
function vSettings(sub){
 const th=(()=>{try{return localStorage.getItem('ctcg-theme')||'auto'}catch(e){return 'auto'}})();
 const P={
  compte:['Mon compte',()=>`${accountPanel()}`],
  inscrits:['Inscriptions',()=>adminHTML()],
  jeux:['Mes TCG',()=>` <div class="panel" style="display:grid;gap:8px"><h2 style="font-size:18px">Mes TCG</h2><p class="note" style="margin:0">Les jeux que tu collectionnes, affichés en tuiles sur l’accueil.</p><div class="mytcg">${Object.entries(TCG).map(([k,v])=>`<button data-act="tcgtog" data-k="${k}" aria-pressed="${myTcgs().includes(k)}"><span class="ic">${tcgIc(k)}</span><b>${esc(v.n)}</b><i></i></button>`).join('')}</div></div>
`],
  rangements:['Rangements',null],
  prix:['Prix',()=>` <div class="panel" style="display:grid;gap:6px"><h2 style="font-size:18px">Prix</h2>
  <p style="margin:0">${S.night?`Mis à jour chaque nuit. Dernier relevé : <b>${esc(new Date(S.night.at).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}))}</b>`:'Les prix de tes cartes et boosters sont mis à jour chaque nuit.'}</p>
  <p class="note" style="margin:0">Prix de référence du marché européen, relevés même quand tu n’ouvres pas l’appli, pour tracer tes courbes.</p></div>
`],
  apparence:['Apparence',()=>` <div class="panel" style="display:grid;gap:8px"><h2 style="font-size:18px">Apparence</h2><div class="seg">${[['auto','Auto'],['light','Clair'],['dark','Sombre']].map(([k,l])=>`<button data-theme-set="${k}" aria-pressed="${th===k}">${l}</button>`).join('')}</div><p class="note" style="margin:0">« Auto » suit le réglage clair / sombre de ton téléphone.</p><button class="btn alt" data-act="wcust" style="width:100%">Widgets de l’accueil et du tableau de bord</button><button class="tog" data-act="tilt" aria-pressed="${tiltOn()}">Reflet holo qui suit l’inclinaison<i></i></button><p class="note" style="margin:0">Sinon, le reflet suit ton doigt sur la carte. Activé, le téléphone demande l’autorisation « mouvement et orientation » à chaque lancement de l’appli.</p></div>
 <div class="panel"><h2 style="font-size:18px;margin-bottom:8px">Fond des tuiles de l’accueil</h2><p class="note" style="margin:0 0 8px">La carte de ton choix s’affiche en transparence derrière le logo de chaque jeu.</p><div class="form">${Object.entries(TCG).map(([k,v])=>{const b=bgOf(k);return `<button class="btn alt bgt" data-act="bgpick" data-k="${k}">${tileBgHTML(k)}<span>${esc(v.n)}${b?'':' · aucun fond'}</span></button>`}).join('')}</div></div>
`],
  notifications:['Notifications',()=>`${notifPanel()}`],
  donnees:['Mes données',()=>` <div class="panel" style="display:grid;gap:8px"><h2 style="font-size:18px">Ma collection en tableau</h2><p class="note" style="margin:0">Toutes tes cartes avec leurs prix, triées par jeu et par extension : pratique pour une assurance, une revente ou pour la garder sous les yeux.</p><div class="row"><button class="btn" data-act="xlsx">Excel</button><button class="btn" data-act="pdf">PDF</button></div></div>
 <div class="panel row"><button class="btn alt" data-act="export">Sauvegarde (.json)</button><label class="btn alt">Importer<input type="file" accept=".json,application/json" id="imp" hidden></label><button class="btn alt" data-act="clearcache">Vider le cache</button></div>
`],
  aide:['Aide et à propos',()=>`<div class="panel" style="display:grid;gap:10px"> <p class="note">Pokémon : TCGdex · Riftbound : RiftHunt · One Piece : PokéWallet · Naruto Mythos : guide de collection officiel. Prix : CardNexus quand la carte y a une annonce en français, sinon Cardmarket.</p>
 <p class="note">Classeur TCG est une application de fan, non officielle, sans lien avec The Pokémon Company, Nintendo, Bandai, Shūeisha, Riot Games, CardNexus ni Cardmarket. Les noms, logos et visuels des cartes appartiennent à leurs propriétaires respectifs.</p>
 <p class="note"><a href="confidentialite.html">Confidentialité</a> · <a href="aide.html">Aide et contact</a> · <a href="#" data-act="tutoreset">Revoir le mini tuto</a></p><p data-vtap class="note" style="margin:4px 0 0;opacity:.6">Version ${APPV}</p></div>`]};
 if(sub==='rangements'){rgPage();return}
 if(P[sub]){title(P[sub][0]);app.innerHTML=`<div class="view scroll reg" style="gap:12px">${P[sub][1]()}</div>`;if(sub==='inscrits'&&!ADMST)loadAdmin().then(()=>{if(route==='reglages-inscrits')render()});cloudState();$('#bkd')?.addEventListener('toggle',e=>{if(e.target.open)loadBackups()},{once:true});return}
 title('Plus');
 const nr=rgList().length,np=typeof NPERM!=='undefined'&&NPERM==='granted',nf=(typeof FRIENDS!=='undefined'?FRIENDS||[]:[]),fp=nf.filter(f=>f.status==='pending'&&f.incoming).length,fa=nf.filter(f=>f.status==='accepted').length;
 const row=(k,ic,col,lab,sm)=>`<button class="gr" data-go="reglages-${k}"><span class="gi" style="background:${col}">${ICX[ic]}</span>${esc(lab)}${sm?`<small>${esc(sm)}</small>`:''}<span class="chev">${ICX.chev}</span></button>`;
 app.innerHTML=`<div class="view scroll reg regm">
 <div class="grp">${ME?row('compte','user','#2d2926','Mon compte','@').replace('<small>@</small>',Drive.state()):row('compte','user','#2d2926','Mon compte','non connecté')}</div>
 <div class="ghd">Communauté</div>
 <div class="grp"><button class="gr" data-go="amis"><span class="gi" style="background:#b8322a">${ICX.users}</span>Amis${fp?`<b class="gbdg">${fp}</b>`:''}${fa?`<small>${fa} ami${fa>1?'s':''}</small>`:''}<span class="chev">${ICX.chev}</span></button><a class="gr" href="https://discord.gg/vhRTmKnsK" target="_blank" rel="noopener"><span class="gi" style="background:#5865f2">${I.discord||ICX.users}</span>Serveur Discord<span class="chev">${ICX.chev}</span></a><button class="gr" data-act="shinv"><span class="gi" style="background:#3a9b5c">${ICX.invite}</span>Inviter un ami<span class="chev">${ICX.chev}</span></button></div>
 <div class="ghd">Collection</div>
 <div class="grp"><button class="gr" data-act="shcol0"><span class="gi" style="background:#b8322a">${ICX.share}</span>Partager ma collection<span class="chev">${ICX.chev}</span></button>${row('jeux','grid','#8a6a3c','Mes TCG',String(myTcgs().length))}${row('rangements','box','#a0683a','Rangements',nr?String(nr):'')}<button class="gr" data-go="achats"><span class="gi" style="background:#4f6b5a">${ICX.swap}</span>Achats et ventes<span class="chev">${ICX.chev}</span></button></div>
 ${S.ui?.quetes?`<div class="grp"><button class="gr" data-go="quetes"><span class="gi" style="background:#b8322a"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22V4m0 0c4-3 8 3 16 0v10c-8 3-12-3-16 0"/></svg></span>Quêtes<span class="chev">${ICX.chev}</span></button></div>`:''}
 <div id="admg"></div>
 <div class="ghd">Appli</div>
 <div class="grp">${row('apparence','brush','#6d5a8a','Apparence','')}${row('notifications','bell','#c08a2a','Notifications',np?'activées':'')}${row('donnees','dl','#3f6b8a','Mes données','')}</div>
 <div class="grp">${row('aide','help','#7a7068','Aide et à propos','')}</div>
 <p class="note" style="text-align:center;margin:0">Prix mis à jour chaque nuit${S.night?` · dernier relevé le ${esc(new Date(S.night.at).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}))}`:''}.</p>
 <p data-vtap class="note" style="text-align:center;opacity:.6;margin:-8px 0 0">Version ${APPV}</p></div>`;adminSlot();
}
function readImg(file,max,cb){
 const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{
  const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);let d=c.toDataURL('image/webp',max>=500?.74:.82);if(!d.startsWith('data:image/webp'))d=c.toDataURL('image/jpeg',.78);cb(d)};img.src=r.result};r.readAsDataURL(file);
}
/* retire le fond blanc (ou uni clair) d'une image : remplissage depuis les bords, puis recadrage sur ce qui reste */
function cutWhite(src,cb){const img=new Image();img.onload=()=>{
 const w=img.naturalWidth,h=img.naturalHeight,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(img,0,0);
 let D;try{D=x.getImageData(0,0,w,h)}catch(e){cb(src);return}const p=D.data,N=w*h,bg=new Uint8Array(N),st=[];
 const light=i=>{const r=p[i*4],g=p[i*4+1],b=p[i*4+2],a=p[i*4+3];return a<20||(Math.min(r,g,b)>222&&Math.max(r,g,b)-Math.min(r,g,b)<26)};
 for(let i=0;i<w;i++){st.push(i,(h-1)*w+i)}for(let j=0;j<h;j++){st.push(j*w,j*w+w-1)}
 while(st.length){const i=st.pop();if(bg[i]||!light(i))continue;bg[i]=1;const X=i%w,Y=(i/w)|0;if(X>0)st.push(i-1);if(X<w-1)st.push(i+1);if(Y>0)st.push(i-w);if(Y<h-1)st.push(i+w)}
 let n=0;for(let i=0;i<N;i++)if(bg[i])n++;if(n<N*.02){cb(src);return}// pas de fond clair : on ne touche à rien
 let x0=w,y0=h,x1=-1,y1=-1;
 for(let i=0;i<N;i++){const X=i%w,Y=(i/w)|0;if(bg[i]){p[i*4+3]=0;continue}
  // bord adouci : pixel clair voisin du fond → semi-transparent
  const nb=(X>0&&bg[i-1])||(X<w-1&&bg[i+1])||(Y>0&&bg[i-w])||(Y<h-1&&bg[i+w]);if(nb){const m=Math.min(p[i*4],p[i*4+1],p[i*4+2]);if(m>200)p[i*4+3]=Math.round(p[i*4+3]*Math.max(.25,(255-m)/55))}
  if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y}
 if(x1<0){cb(src);return}x.putImageData(D,0,0);
 const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(c,x0,y0,o.width,o.height,0,0,o.width,o.height);
 let d=o.toDataURL('image/webp',.86);if(!d.startsWith('data:image/webp'))d=o.toDataURL('image/png');cb(d)};img.onerror=()=>cb(src);img.src=src}
function readLogo(file,k){readImg(file,400,d=>cutWhite(d,d2=>{S.logos[k]={d:d2,u:Date.now(),cut:1};save();toast('Image enregistrée, fond retiré.');render()}))}
/* images déjà enregistrées : on retire leur fond une seule fois */
function cutOldLogos(){let todo=Object.entries(S.logos||{}).filter(([,v])=>v?.d&&!v.cut);if(!todo.length)return;let left=todo.length;
 for(const[k,v]of todo)cutWhite(v.d,d2=>{S.logos[k]={d:d2,u:Date.now(),cut:1};if(!--left){save();if(route==='accueil')render()}})}

/* ---------- synchronisation GitHub (gist secret) ---------- */
const GH='https://api.github.com',FN='classeur-tcg.json';
/* ancienne synchro par gist GitHub retirée : on efface le jeton GitHub qui restait dans l'appareil (la collection passe par le compte) */
try{localStorage.removeItem('ctcg-tok');localStorage.removeItem('ctcg-gid')}catch(e){}
const Drive={fid:LS.get('ctcg-gid',null),st:'off',t:null,busy:false,again:false,
 label(){return{off:'non configurée',busy:'synchronisation…',ok:'à jour',err:'erreur, touche pour réessayer',need:'à synchroniser'}[this.st]||this.st},
 /* carpe koï : visible seulement quand la synchro a échoué, jusqu'à ce qu'elle réussisse */
 show(s){if(s)this.st=s;const b=$('#sync');b.dataset.s=this.st;if(this.st==='err')b.hidden=false;else if(this.st==='ok'||this.st==='off')b.hidden=true;const c=$('#cst');if(c&&ME)c.outerHTML=this.state();const s2=$('#sync2');if(s2)s2.dataset.s=this.st;const d=$('#dst');if(d)d.textContent=this.label()},
 state(){const e=this.st==='err'||this.st==='need'&&!$('#sync').hidden;return `<small id="cst"${e?' class="ko"':''}>${e?'Non synchronisé':this.st==='ok'?'Synchronisé':'Synchronisation…'}</small>`},
 cid(){return ME?'compte':LS.get('ctcg-tok','')},
 async req(path,opt={}){const r=await fetch(GH+path,Object.assign({},opt,{headers:Object.assign({Authorization:'Bearer '+this.cid(),Accept:'application/vnd.github+json'},opt.body?{'Content-Type':'application/json'}:{})}));
  if(r.status===401)throw new Error('jeton');if(!r.ok)throw new Error('HTTP '+r.status);return r.json()},
 async findGist(){
  if(this.fid)return this.fid;
  for(let p=1;p<=5;p++){const l=await this.req(`/gists?per_page=100&page=${p}`);const g=l.find(x=>x.files&&x.files[FN]);if(g){this.fid=g.id;LS.set('ctcg-gid',g.id);return g.id}if(l.length<100)break}
  return null;
 },
 async pull(){let r=null;
  if(ME){const {data,error}=await SBC.from('collections').select('data').eq('user_id',ME.id).maybeSingle();if(error){Drive.err=error.message;throw new Error('cloud')}if(data?.data?.cards)r=data.data}
  if(LS.get('ctcg-tok','')){const g=await this.gpull().catch(e=>{if(ME)return null;throw e});if(g)r=r?merge(r,g):g}
  return r},
 async gpull(){const id=await this.findGist();if(!id)return null;
  try{const g=await this.req('/gists/'+id);const f=g.files[FN];if(!f)return null;
   const txt=f.truncated?await(await fetch(f.raw_url)).text():f.content;return JSON.parse(txt)}
  catch(e){if(String(e.message).includes('404')){this.fid=null;LS.set('ctcg-gid',null);return null}throw e}},
 async push(){
  if(ME){const {error}=await SBC.from('collections').upsert({user_id:ME.id,data:JSON.parse(JSON.stringify(Object.assign({},S,{lastSync:undefined}))),updated_at:new Date().toISOString()});if(error){Drive.err=error.message;throw new Error('cloud')}}
  if(LS.get('ctcg-tok',''))await this.gpush().catch(e=>{if(!ME)throw e});
 },
 async gpush(){
  const content=JSON.stringify(Object.assign({},S,{lastSync:undefined}));
  if(this.fid){await this.req('/gists/'+this.fid,{method:'PATCH',body:JSON.stringify({files:{[FN]:{content}}})});return}
  const g=await this.req('/gists',{method:'POST',body:JSON.stringify({description:'Classeur TCG – sauvegarde',public:false,files:{[FN]:{content}}})});
  this.fid=g.id;LS.set('ctcg-gid',g.id);
 },
 async sync(){
  if(FRIEND)return;
  if(!this.cid()){go('reglages-compte');toast(SB_URL?'Connecte-toi à ton compte (menu Plus) pour synchroniser.':'Ajoute ton jeton GitHub pour synchroniser.');return}
  if(this.busy){this.again=true;return}this.busy=true;this.show('busy');
  try{const remote=await this.pull();let changed=false;if(remote){changed=JSON.stringify(remote.cards)!==JSON.stringify(S.cards)||JSON.stringify(remote.sealed)!==JSON.stringify(S.sealed)||JSON.stringify(remote.releases)!==JSON.stringify(S.releases)||JSON.stringify(remote.logos)!==JSON.stringify(S.logos)||JSON.stringify(remote.wpacks||[])!==JSON.stringify(S.wpacks)||JSON.stringify(remote.photos||{})!==JSON.stringify(S.photos)||['ex','led','rgs','decks'].some(k=>JSON.stringify(remote[k]||[])!==JSON.stringify(S[k]||[]));/* collection d'un autre compte restée sur le téléphone : on ne la mélange jamais, on prend celle du compte connecté */
   const own=LS.get('ctcg-owner',null);if(ME&&own&&own!==ME.id){S=Object.assign(blank(),remote);changed=true}else S=merge(S,remote);if(dedupSealed())changed=true;LS.set('ctcg-state',S)}
   else if(ME&&LS.get('ctcg-owner',null)&&LS.get('ctcg-owner',null)!==ME.id){S=blank();changed=true;LS.set('ctcg-state',S)}
   await this.push();if(ME)LS.set('ctcg-owner',ME.id);this.err='';S.lastSync=Date.now();LS.set('ctcg-state',S);this.show('ok');if(changed&&!M&&$('#sheetw').hidden&&route!=='recherche'&&route!=='reglages'&&!route.startsWith('ouvrir-'))render();
  }catch(e){this.show('err');toast(e.message==='jeton'?'Jeton GitHub refusé : vérifie-le dans le menu Plus.':e.message==='cloud'?'Synchro du compte impossible pour le moment.':'Synchro impossible pour le moment.')}
  this.busy=false;if(this.again){this.again=false;this.schedule()}
 },
 /* déconnexion : on envoie d'abord les derniers changements, puis la collection quitte le téléphone (elle reste sur le compte) */
 async logout(){if(ME){this.again=false;for(let k=0;this.busy&&k<60;k++)await new Promise(r=>setTimeout(r,250));await this.sync();
   if(this.st!=='ok'){toast('Synchro impossible : reconnecte-toi à internet avant de te déconnecter, sinon tes derniers ajouts seraient perdus.');return false}}
  clearTimeout(this.t);await pushOff();await sbInit().then(c=>c.auth.signOut()).catch(()=>{});this.clearLocal();return true},
 clearLocal(){S=blank();LS.set('ctcg-state',S);LS.set('ctcg-owner',null);this.show('off')},
 schedule(){if(!this.cid())return;clearTimeout(this.t);this.show('need');this.t=setTimeout(()=>this.sync(),2000)}
};
function mergeList(a=[],b=[]){const m={};for(const x of[...a,...b]){const o=m[x.id];if(!o||(x.u||0)>(o.u||0))m[x.id]=x}return Object.values(m)}
function merge(a,b){
 const o=blank();o.updated=Math.max(a.updated||0,b.updated||0);
 for(const id of new Set([...Object.keys(a.cards||{}),...Object.keys(b.cards||{})])){const x=a.cards?.[id],y=b.cards?.[id];
  if(!x||!y){o.cards[id]=Object.assign({},x||y);continue}
  const w=Object.assign({},(y.u||0)>(x.u||0)?y:x),p=(y.pt||'')>(x.pt||'')?y:x;
  for(const k of['pn','ph','pr','pt','rar','cat','has'])if(p[k]!==undefined)w[k]=p[k];
  o.cards[id]=w}
 // carte vidée (retirée des souhaits, quantité à 0) : gardée 90 jours avec sa date, pour que la suppression l'emporte sur les copies plus anciennes des autres appareils
 for(const id of Object.keys(o.cards)){const e=o.cards[id];if(!qty(e)&&!e.w&&(e.u||0)<Date.now()-90*864e5)delete o.cards[id]}
 o.sealed=mergeList(a.sealed,b.sealed);o.photos={};for(const k of new Set([...Object.keys(a.photos||{}),...Object.keys(b.photos||{})])){const x=a.photos?.[k],y=b.photos?.[k];o.photos[k]=!x?y:!y?x:((y.u||0)>(x.u||0)?y:x)}o.wpacks=mergeList(a.wpacks,b.wpacks);o.ui=(b.ui?.u||0)>(a.ui?.u||0)?b.ui:a.ui;if(!o.ui)delete o.ui;o.releases=mergeList(a.releases,b.releases);o.ex=mergeList(a.ex,b.ex);o.led=mergeList(a.led,b.led);o.rgs=mergeList(a.rgs,b.rgs);o.decks=mergeList(a.decks,b.decks);
 for(const k of new Set([...Object.keys(a.logos||{}),...Object.keys(b.logos||{})])){const x=a.logos?.[k],y=b.logos?.[k];o.logos[k]=!x?y:!y?x:((y.u||0)>(x.u||0)?y:x)}
 const mh=(p,q)=>{const m={};for(const[d,v]of[...(p||[]),...(q||[])])m[d]=v;return Object.entries(m).sort((x,y)=>x[0].localeCompare(y[0]))};
 o.hist.total=mh(a.hist?.total,b.hist?.total);o.hist.t={};for(const k of new Set([...Object.keys(a.hist?.t||{}),...Object.keys(b.hist?.t||{})]))o.hist.t[k]={cv:mh(a.hist?.t?.[k]?.cv,b.hist?.t?.[k]?.cv),sv:mh(a.hist?.t?.[k]?.sv,b.hist?.t?.[k]?.sv)};o.hist.cv=mh(a.hist?.cv,b.hist?.cv);o.hist.sv=mh(a.hist?.sv,b.hist?.sv);
 for(const id of new Set([...Object.keys(a.hist?.c||{}),...Object.keys(b.hist?.c||{})]))o.hist.c[id]=mh(a.hist?.c?.[id],b.hist?.c?.[id]);
 o.lastSync=a.lastSync;return o;
}


/* ---------- ma collection en tableau : Excel ou PDF (les bibliothèques ne se chargent qu'à la demande) ---------- */
const LIBS={};
function libLoad(u){return LIBS[u]||(LIBS[u]=new Promise((ok,ko)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{delete LIBS[u];ko(new Error('lib'))};document.head.appendChild(s)}))}
function colRows(){
 const R=Object.entries(S.cards).filter(([,e])=>e&&(qty(e)||e.w)).map(([id,e])=>{const k=tcgOf(id,e),q=qty(e),pu=e.pn??null;
  return{jeu:TCG[k]?.n||k,k,ext:e.setName||e.set||'',lid:String(e.lid||''),nom:e.name||id,rar:e.rar||'',n:e.n||0,r:e.r||0,h:e.h||0,q,pu,v:q?Math.round(val(e)*100)/100:0,w:e.w?'oui':''}});
 const ord=Object.keys(TCG),num=s=>{const m=/(\d+)/.exec(s);return m?+m[1]:0};
 return R.sort((a,b)=>ord.indexOf(a.k)-ord.indexOf(b.k)||a.ext.localeCompare(b.ext,'fr')||num(a.lid)-num(b.lid)||a.lid.localeCompare(b.lid)||a.nom.localeCompare(b.nom,'fr'))}
function fileOut(blob,name){const f=new File([blob],name,{type:blob.type});
 if(navigator.canShare?.({files:[f]})){navigator.share({files:[f],title:name}).catch(()=>{});return}
 const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
const colName=()=>`Collection ${PROF?.pseudo||''} ${ymd()}`.replace(/\s+/g,' ').trim();
async function exportXlsx(){toast('Préparation du tableau…');
 try{await libLoad('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js')}catch(e){toast('Export impossible (connexion ?).');return}
 const R=colRows(),wb=XLSX.utils.book_new();
 const sh=XLSX.utils.aoa_to_sheet([['Jeu','Extension','N°','Nom','Rareté','Normale','Reverse','Holo','Quantité','Prix unitaire (€)','Valeur (€)','Souhait'],...R.map(r=>[r.jeu,r.ext,r.lid,r.nom,r.rar,r.n,r.r,r.h,r.q,r.pu,r.v,r.w])]);
 sh['!cols']=[12,26,10,28,14,8,8,8,9,14,11,8].map(w=>({wch:w}));sh['!autofilter']={ref:`A1:L${R.length+1}`};
 XLSX.utils.book_append_sheet(wb,sh,'Cartes');
 const P=S.sealed.filter(s=>!s.del).map(s=>[TCG[s.tcg]?.n||s.tcg,s.ext,s.qty,s.cur??null,s.cur!=null?Math.round(s.cur*s.qty*100)/100:null]),W=S.wpacks.filter(p=>!p.del).map(p=>[TCG[p.tcg]?.n||p.tcg,p.ext,p.cur??null,p.tg??null]);
 const sb=XLSX.utils.aoa_to_sheet([['Jeu','Extension','Quantité','Prix / booster (€)','Valeur (€)'],...P,[],['Boosters souhaités'],['Jeu','Extension','Prix actuel (€)','Alerte sous (€)'],...W]);sb['!cols']=[12,30,10,16,12].map(w=>({wch:w}));
 XLSX.utils.book_append_sheet(wb,sb,'Boosters');
 const out=XLSX.write(wb,{bookType:'xlsx',type:'array'});fileOut(new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),colName()+'.xlsx')}
async function exportPdf(){toast('Préparation du PDF…');
 try{await libLoad('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js');await libLoad('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js')}catch(e){toast('Export impossible (connexion ?).');return}
 const R=colRows().filter(r=>r.q),T=totals(),doc=new jspdf.jsPDF({unit:'pt',format:'a4'}),e2=v=>v==null?'':eur(v).replace(/ | /g,' ');
 doc.setFont('helvetica','bold');doc.setFontSize(18);doc.setTextColor(15,107,84);doc.text(`Collection${PROF?.pseudo?' de '+PROF.pseudo:''}`,40,50);
 doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(90);doc.text(`${new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})} · ${T.n} cartes · valeur des cartes ${e2(T.cv)}${T.sq?` · ${T.sq} boosters ${e2(T.sc)}`:''} · prix de référence Cardmarket`,40,68);
 const body=[];let cur='';for(const r of R){const g=r.jeu+' · '+r.ext;if(g!==cur){cur=g;body.push([{content:g,colSpan:5,styles:{fillColor:[232,246,240],textColor:[15,107,84],fontStyle:'bold'}}])}body.push([r.lid,r.nom+(r.rar?'  ('+r.rar+')':''),String(r.q),e2(r.pu),e2(r.v)])}
 doc.autoTable({startY:82,head:[['N°','Carte','Qté','Prix','Valeur']],body,styles:{fontSize:9,cellPadding:4},headStyles:{fillColor:[11,15,15],textColor:[34,224,168]},columnStyles:{0:{cellWidth:62},2:{halign:'center',cellWidth:34},3:{halign:'right',cellWidth:70},4:{halign:'right',cellWidth:74}},
  didDrawPage:d=>{doc.setFontSize(8);doc.setTextColor(150);doc.text('Classeur TCG · page '+doc.internal.getNumberOfPages(),40,doc.internal.pageSize.getHeight()-20)}});
 const P=S.sealed.filter(s=>!s.del);
 if(P.length)doc.autoTable({head:[['Boosters','Qté','Prix / booster','Valeur']],body:P.map(s=>[(TCG[s.tcg]?.n||'')+' · '+s.ext,String(s.qty),e2(s.cur),s.cur!=null?e2(s.cur*s.qty):'']),styles:{fontSize:9,cellPadding:4},headStyles:{fillColor:[11,15,15],textColor:[34,224,168]},columnStyles:{1:{halign:'center',cellWidth:34},2:{halign:'right',cellWidth:84},3:{halign:'right',cellWidth:74}}});
 fileOut(doc.output('blob'),colName()+'.pdf')}
/* synchro ratée faute de réseau : nouvel essai dès qu'il revient */
addEventListener('online',()=>{if(Drive.st==='err')Drive.sync()});
