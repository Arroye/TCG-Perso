/* Classeur TCG — evenements */
/* ---------- événements ---------- */
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-bg],[data-wsel],[data-theme-set],[data-hs],[data-dbt],[data-dt],[data-st],[data-sft],[data-pki],[data-pkg],[data-bt],[data-go],[data-act],[data-open],[data-f],[data-q],[data-pq],[data-unpick],[data-pick],[data-wt],[data-wk]');if(!el)return;
 if(FRIEND){if(el.closest('#dock')){exitFriend(true);go(el.dataset.go);return}
  if(el.dataset.q||el.dataset.pq||el.dataset.pick||el.dataset.unpick||el.dataset.sft||el.dataset.pki||el.dataset.pkg||(el.dataset.act&&!RO_ACTS.has(el.dataset.act))||el.dataset.go==='boosters'||el.dataset.go==='tableau'||el.dataset.go==='reglages'||el.dataset.go==='journal'){ev.preventDefault();toast('Consultation seulement : c’est la collection de '+FRIEND.pseudo+'.');return}}
 if(el.dataset.bg!==undefined){const[k,id]=el.dataset.bg.split('|');setBg(k,id);return}
 if(el.dataset.wsel){const[z,k]=el.dataset.wsel.split(':');wToggle(z,k);return}
 if(el.dataset.unpick){const k=el.dataset.unpick,P=PICK[k];if(P){if(P.n)P.n--;else if(P.h)P.h--;else if(P.r)P.r--;if(!pq(P))delete PICK[k]}if(PAGER)PAGER.draw();pickCount();return}
 if(el.dataset.pick){if(LPdone){LPdone=false;return}const k=el.dataset.pick;if(!pickRoom())return;(PICK[k]||(PICK[k]={n:0,h:0,r:0})).n++;if(PAGER)PAGER.draw();pickCount();return}
 if(el.dataset.pq){const id=el.closest('[data-pid]').dataset.pid,P=PICK[id]||(PICK[id]={n:0,h:0,r:0}),q=el.dataset.pq;if(+el.dataset.d>0&&!pickRoom())return;P[q]=Math.max(0,(P[q]||0)+ +el.dataset.d);if(!pq(P))delete PICK[id];el.parentNode.querySelector('output').textContent=P[q];if(PAGER)PAGER.draw();pickCount();return}
 if(el.dataset.sft&&SF){const k=el.dataset.sft;if(k===SF.tcg)return;SF.tcg=k;SF.grp='';SF.q='';SF.code='';SF.pick=0;SF.vals.qty=SF.vals.qty||1;(k==='pokemon'?Promise.resolve():xSets(k).catch(()=>{})).then(drawPackNew);return}
 if(el.dataset.pki&&SF){SF.goTo?.(+el.dataset.pki,true);return}
 if(el.dataset.pkg&&SF){if(el.dataset.pkg!==SF.grp||SF.q){SF.grp=el.dataset.pkg;SF.q='';SF.code='';SF.pick=0;drawPackNew()}return}
 if(el.dataset.bt!=null&&route==='boosters'){BT=el.dataset.bt;render();return}
 if(el.dataset.dt!=null&&route==='tableau'){DT=el.dataset.dt;render();return}
 if(el.dataset.st){ST=el.dataset.st;searchQ=$('#q')?.value||searchQ;render();return}
 if(el.dataset.wt){WT=el.dataset.wt;render();return}
 if(el.dataset.dbt){DBT=el.dataset.dbt;render();return}
 if(el.dataset.themeSet){setTheme(el.dataset.themeSet);render();return}
 if(el.dataset.hs){const i=HS.findIndex(x=>x.id===el.dataset.hs);if(i>=0)openCard(HS,i);return}
 if(el.dataset.wk){WK=el.dataset.wk;render();return}
 if(el.dataset.go==='recherche'&&el.closest('#dock')){closeSheet();searchQ='';SRES=[];SCANRES=false;if(route==='recherche')render();else go('recherche');return}
 if(el.dataset.go){closeSheet();go(el.dataset.go);return}
 if(el.dataset.open!=null){const ctx=el.dataset.ctx;if(LPopen){LPopen=false;return}if(QUICK&&!BGPICK&&ctx==='v'&&VIEW[+el.dataset.open]){quickAdd(VIEW[+el.dataset.open]);return}openCard(ctx==='v'?VIEW:ctx==='s'?SRES:ctx==='w'?WL:TOP,+el.dataset.open);return}
 if(el.dataset.f){const f=el.dataset.f;// « Possédées et souhaits » se décoche d'un second appui (retour à « Toutes »)
  F[f]=f==='show'&&el.dataset.v==='ownw'&&F.show==='ownw'?'all':el.dataset.v;
  document.querySelectorAll(`[data-f="${f}"]`).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===F[f]));PAGE['set-'+CUR.id]=0;drawSet();return}
 if(el.dataset.q){bump(el.dataset.q,+el.dataset.d);return}
 const a=el.dataset.act,id=el.dataset.id;
 if(a==='back'){if(M)closeModal();else if(!$('#sheetw').hidden)closeSheet();else{const r=decodeURIComponent(route);
   if(r.startsWith('ext-')){const p=PCDX[r.slice(4)];go(p?'serie-'+p.g:'pokemon')}
   else if(/^x-[a-z]+-/.test(r))go('tcg-'+r.split('-')[1]);
   else if(r.startsWith('mine-')){const k=r.slice(5);go(k==='pokemon'?'pokemon':'tcg-'+k)}
   else if(r.startsWith('serie-'))go('pokemon');else if(r==='doubles'||r==='achats')go('tableau');else if(r.startsWith('reglages-')||r==='amis'||r.startsWith('ami-'))go('reglages');else if(r.startsWith('decks-prep-'))go('decks-'+r.slice(11));else if(r.startsWith('decks-')){DKEDIT=false;DKQ='';if(r.startsWith('decks-meta-'))DKV='meta';go('decks')}else if(r.startsWith('ouvrir-'))go('boosters');else go('accueil')}}
 else if(a==='oset')openSet(el.dataset.k,+el.dataset.d);
 else if(a==='tcgtog')tcgToggle(el.dataset.k);
 else if(a==='npref'){const k=el.dataset.k,v=el.getAttribute('aria-pressed')!=='true';el.setAttribute('aria-pressed',v);setNPref(k,v);if(v&&NPERM!=='granted')pushAsk().then(()=>{const p=$('#npan');if(p)p.outerHTML=notifPanel()})}
 else if(a==='pushask'){pushAsk().then(ok=>{const p=$('#npan');if(p)p.outerHTML=notifPanel();if(!ok&&NPERM==='denied')toast('Notifications refusées : tu peux les autoriser dans les Réglages de l’iPhone.')})}
 else if(a==='tilt'){const v=!tiltOn();try{localStorage.setItem('ctcg-tilt',v?'1':'0')}catch(e){}el.setAttribute('aria-pressed',v);if(v){GYRO=false;gyroInit()}toast(v?'Le reflet suivra l’inclinaison du téléphone.':'Le reflet suivra ton doigt.')}
 else if(a==='wcust')wSheet();
 else if(a==='bgpick')bgSheet(el.dataset.k);
 else if(a==='bgbrowse')bgBrowse(el.dataset.k);
 else if(a==='bgcancel')bgCancel();
 else if(a==='dtog')dToggle(el.dataset.k);
 else if(a==='wreset'){S.ui={home:WDEF.home.slice(),dash:WDEF.dash.slice(),dvals:true,dchart:true,u:Date.now()};save();wSheet();render()}
 else if(a==='close')closeModal();else if(a==='sclose')closeSheet();
 else if(a==='prev')moveModal(-1);else if(a==='next')moveModal(1);
 else if(a==='wish')toggleWish();
 else if(a==='sync')Drive.sync();
 else if(a==='retry')render();
 else if(a==='filters'){if(CUR)filterSheet()}
 else if(a==='eye'){EYE=!EYE;LS.set('ctcg-eye',EYE);document.body.classList.toggle('eye',EYE);const b=$('#ebtn');if(b){b.classList.toggle('on',EYE);b.setAttribute('aria-pressed',EYE);b.innerHTML=EYE?I.eye:I.eyeOff}toast(EYE?'Cartes manquantes affichées en couleur.':'Cartes manquantes grisées.')}
 else if(a==='quick'){QUICK=!QUICK;LS.set('ctcg-quick',QUICK);const b=$('#qbtn');if(b){b.classList.toggle('on',QUICK);b.setAttribute('aria-pressed',QUICK)}quickBar();toast(QUICK?'Saisie rapide activée : touche = +1':'Saisie rapide désactivée')}
 else if(a==='freset'){F=FDEF();if(CUR){PAGE['set-'+CUR.id]=0;drawSet();filterSheet()}}
 else if(a==='addseal')packNew('seal');
 else if(a==='editseal')sealForm(S.sealed.find(x=>x.id===id));
 else if(a==='seal'){const s=S.sealed.find(x=>x.id===id);if(s)sealSheet(s)}
 else if(a==='cphotodel'){if(S.photos[id]){S.photos[id]={d:'',u:Date.now(),del:true};save();if(M)drawModal()}}
 else if(a==='sphotodel'){const s=S.sealed.find(x=>x.id===id);if(s){delete s.img;s.u=Date.now();save();sealSheet(s);render()}}
 else if(a==='addrel')relForm();
 else if(a==='reledit')relForm(id);
 else if(a==='relrm'){if(el.dataset.ok!=='1'){el.dataset.ok='1';el.textContent='Confirmer la suppression';el.classList.remove('alt');return}const r=S.releases.find(x=>x.id===id);if(r){r.del=true;r.rm=1;r.u=Date.now()}save();closeSheet();render()}
 else if(a==='relcal')relCal(id);
 else if(a==='cshare')shareCard();
 else if(a==='reldel'){const r=S.releases.find(x=>x.id===id);if(r){r.del=true;r.u=Date.now()}else S.releases.push({id,del:true,u:Date.now(),tcg:'',name:'',date:''});save();render()}
 else if(a==='open'){const s=S.sealed.find(x=>x.id===id);if(!s)return;closeSheet();PICK={};OPEN=null;
  (s.tcg==='pokemon'?Promise.resolve():xSets(s.tcg).catch(()=>{})).then(()=>{const x=sealSet(s);
   packFx(s,x?'Choisis les cartes obtenues':'Bonne ouverture !',()=>{if(x)go('ouvrir-'+encodeURIComponent(s.id));else openDone(s,{})})})}
 else if(a==='sdel'){const s=S.sealed.find(x=>x.id===id);if(!s)return;s.del=true;s.u=Date.now();save();closeSheet();render()}
 else if(a==='addmore'){const s=S.sealed.find(x=>x.id===id);if(s)packNew('seal',{tcg:s.tcg,ext:s.ext,cur:s.cur})}
 else if(a==='openok'||a==='openskip'){const s=OPEN&&S.sealed.find(x=>x.id===OPEN.sid);if(s)openDone(s,a==='openok'?PICK:{})}
 else if(a==='addwp')packNew('wish');
 else if(a==='wp'){const p=S.wpacks.find(x=>x.id===id);if(p)wpForm(p)}
 else if(a==='wpdel'){const p=S.wpacks.find(x=>x.id===id);if(p){p.del=true;p.u=Date.now();save();closeSheet();render()}}
 else if(a==='wpbuy'){const p=S.wpacks.find(x=>x.id===id);if(p)packNew('seal',{tcg:p.tcg,ext:p.ext,cur:p.cur,wp:p.id})}
 else if(a==='refreshset'){closeSheet();if(CUR){try{localStorage.removeItem('ctcg-c-'+CUR.id)}catch(e){}CUR.cards.forEach(c=>delete DET[c.id]);const i=CUR.id;CUR=null;vSet(i)}}
 else if(a==='refreshall')refreshPrices(owned().map(([i])=>i));
 else if(a==='refreshwish')refreshPrices(Object.keys(S.cards).filter(i=>S.cards[i].w));
 else if(a==='xlsx')exportXlsx();
 else if(a==='pdf')exportPdf();
 else if(a==='export'){const u=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));const l=document.createElement('a');l.href=u;l.download='classeur-tcg-'+ymd()+'.json';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
 else if(a==='clearcache'){ARTS={};try{Object.keys(localStorage).filter(x=>x.startsWith('ctcg-c-')||x==='ctcg-series'||x==='ctcg-art').forEach(x=>localStorage.removeItem(x))}catch(e){}SERIES=null;for(const k in DET)delete DET[k];toast('Cache vidé.')}
 else if(a==='amode'){AUTHMODE=id;render()}
 else if(a==='bksel'){BKSEL=id||'';loadBackups()}
 else if(a==='bkok')restoreBackup(id);
 else if(a==='discord'){authBusy(el);discordAuth(false)}
 else if(a==='apple'){authBusy(el);Promise.resolve(appleAuth()).finally(()=>authBusy(el,false))}
 else if(a==='tutoreset'){ev.preventDefault();tutoReset()}
 else if(a==='scang'){SCANG=el.dataset.k;LS.set('ctcg-scang',SCANG);const h=document.querySelector('.shero');if(h)h.outerHTML=scanHero()}
 else if(a==='dlink'){authBusy(el);discordAuth(true)}
 else if(a==='logout'&&el.dataset.ok!=='1'){
  // première touche : on explique ce qui va se passer et on demande de confirmer (le bouton revient à la normale après 6 s)
  el.dataset.ok='1';el.textContent='Confirmer la déconnexion';el.classList.remove('alt');
  const n=document.createElement('p');n.className='note lgn';n.style.margin='6px 0 0';n.textContent='Ta collection reste sauvegardée sur ton compte et sera retirée de ce téléphone jusqu’à ta prochaine connexion.';el.after(n);
  setTimeout(()=>{if(!el.isConnected||el.disabled)return;el.dataset.ok='';el.textContent='Se déconnecter';el.classList.add('alt');n.remove()},6000)}
 else if(a==='logout'){el.disabled=true;el.textContent='Déconnexion…';Drive.logout().then(ok=>{el.disabled=false;el.dataset.ok='';el.textContent='Se déconnecter';el.classList.add('alt');el.nextElementSibling?.classList.contains('lgn')&&el.nextElementSibling.remove();if(ok){toast('Déconnecté. Ta collection reste sauvegardée sur ton compte.');render()}})}
 else if(a==='facc'||a==='fref'||a==='fdel')friendAct(a,id);
 else if(a==='fview')enterFriend(id);
 else if(a==='fquit')exitFriend();
 else if(a==='ftrade')sendTrade(id);
 else if(a==='disc'){LS.set('ctcg-tok','');LS.set('ctcg-gid',null);Drive.fid=null;Drive.show('off');render()}
});
document.addEventListener('submit',ev=>{
 ev.preventDefault();const f=ev.target,d=Object.fromEntries(new FormData(f));
 if(FRIEND){toast('Consultation seulement.');return}
 if(f.id==='authf'){authSubmit(d);return}
 if(f.id==='proff'){profSubmit(d);return}
 if(f.id==='delf'){deleteAccount(d);return}
 if(f.id==='addf'){addFriend(d.p||'');return}
 if(f.id==='pwf'){sbInit().then(c=>c.auth.updateUser({password:d.pw})).then(({error})=>{if(error)throw error;RECOVER=false;toast('Mot de passe changé.');render()}).catch(e=>toast(AERR(e)));return}
 if(f.id==='relf'){const r=f.dataset.id&&S.releases.find(x=>x.id===f.dataset.id);if(r)Object.assign(r,{tcg:d.tcg,name:d.name.trim(),date:d.date,u:Date.now()});else S.releases.push({id:uid(),tcg:d.tcg,name:d.name.trim(),date:d.date,u:Date.now()});save();closeSheet();render()}
 else if(f.id==='sealf'){const q=Math.max(1,parseInt(d.qty)||1),cur=d.cur===''||d.cur==null?null:parseFloat(d.cur);
  const ex=S.sealed.find(x=>x.id===f.dataset.id);
  const c2=cur==null||isNaN(cur)?null:cur;
  if(ex){Object.assign(ex,{tcg:d.tcg,ext:d.ext.trim(),qty:q,u:Date.now()});if(c2!==ex.cur)setCur(ex,c2)}
  else{const n={id:uid(),tcg:d.tcg,ext:d.ext.trim(),qty:q,cur:null,curAt:null,u:Date.now()};if(c2!=null)setCur(n,c2);S.sealed.push(n)}
  const wp=f.dataset.wp&&S.wpacks.find(x=>x.id===f.dataset.wp);if(wp){wp.del=true;wp.u=Date.now()}
  save();closeSheet();toast(ex?'Booster mis à jour.':'Booster ajouté.');render()}
 else if(f.id==='wpf'){const fl=v=>{const x=v===''||v==null?null:parseFloat(v);return x==null||isNaN(x)?null:x},c2=fl(d.cur),tg=fl(d.tg),ex=S.wpacks.find(x=>x.id===f.dataset.id);
  if(ex)Object.assign(ex,{tcg:d.tcg,ext:d.ext.trim(),cur:c2,tg,u:Date.now()});else S.wpacks.push({id:uid(),tcg:d.tcg,ext:d.ext.trim(),cur:c2,tg,u:Date.now()});if(tg!=null)pushAfterAlert();
  WT=d.tcg;WK='b';save();closeSheet();render()}
 else if(f.id==='tgf'){const e=S.cards[f.dataset.id],v=d.tg===''?null:parseFloat(d.tg);if(e){e.tg=v==null||isNaN(v)?null:v;e.u=Date.now();save();if(e.tg!=null)pushAfterAlert();drawModal();toast(e.tg==null?'Alerte retirée.':alertHit(e)?'Le prix est déjà sous ta cible !':`Alerte enregistrée : sous ${eur(e.tg)}.`)}}
 else if(f.id==='packf'&&SF){const k=SF.tcg,code=SF.code,name=code?extName(k,code):($('#sfname')?.value||'').trim();if(!name){toast('Choisis une extension.');return}
  const imgs=code?packImgs(k,code):[null],pimg=imgs[SF.pick]||'',fl=v=>{const x=v===''||v==null?null:parseFloat(v);return x==null||isNaN(x)?null:x};
  if(SF.mode==='wish'){S.wpacks.push({id:uid(),tcg:k,ext:name,sid:code,pimg,cur:fl(d.cur),tg:fl(d.tg),u:Date.now()});WT=k;WK='b';toast('Booster ajouté aux souhaits.')}
  else{const q=Math.max(1,parseInt(d.qty)||1),c2=fl(d.cur),same=S.sealed.find(x=>!x.del&&x.tcg===k&&norm(x.ext)===norm(name)&&packKey(x)===packKey({tcg:k,ext:name,sid:code,pimg})&&!x.img);
   let tgt=same;if(same){same.qty+=q;if(c2!=null)setCur(same,c2);same.u=Date.now()}
   else{const n={id:uid(),tcg:k,ext:name,sid:code,pimg,qty:q,cur:null,curAt:null,u:Date.now()};if(c2!=null)setCur(n,c2);S.sealed.push(n);tgt=n}
   packLedger(tgt,q,d,name);
   const wp=SF.wp&&S.wpacks.find(x=>x.id===SF.wp);if(wp){wp.del=true;wp.u=Date.now()}toast('Booster ajouté.')}
  SF=null;save();closeSheet();render()}
 else if(f.id==='curf'){const s=S.sealed.find(x=>x.id===f.dataset.id),c=parseFloat(d.cur);if(s&&!isNaN(c)){setCur(s,c);delete s.auto;s.u=Date.now();save();sealSheet(s);render();toast('Prix relevé.')}}
 else if(f.id==='cidf'){LS.set('ctcg-tok',d.cid.trim());Drive.fid=null;LS.set('ctcg-gid',null);if(d.cid.trim())Drive.sync();else Drive.show('off')}
});
/* connexion Discord / Apple : le bouton montre tout de suite qu'il a été touché (roue qui tourne, « Connexion… »)
   jusqu'à l'ouverture de la page de connexion ou la réponse d'Apple ; il revient à la normale au bout de 15 s au plus */
function authBusy(el,on=true){if(!el)return;if(on){if(el.classList.contains('busy'))return;el.classList.add('busy');el.setAttribute('aria-busy','true');el.dataset.lbl=el.lastChild?.textContent||'';if(el.lastChild?.nodeType===3)el.lastChild.textContent=' Connexion…';clearTimeout(el._bt);el._bt=setTimeout(()=>authBusy(el,false),15000)}
 else{clearTimeout(el._bt);el.classList.remove('busy');el.removeAttribute('aria-busy');if(el.dataset.lbl&&el.lastChild?.nodeType===3)el.lastChild.textContent=el.dataset.lbl}}
window.addEventListener('pageshow',e=>{if(e.persisted)document.querySelectorAll('.btn.busy').forEach(b=>authBusy(b,false))});
/* boutons de scan : le viseur caméra quand le téléphone le permet, sinon l'appareil photo classique */
const SCANIN={
 scanf:f=>scanCard(f),scanf0:f=>scanCard(f),
 scanf2:f=>{closeModal();if(route!=='recherche'){go('recherche');let k=0;const t=setInterval(()=>{if($('#sr')||++k>40){clearInterval(t);if($('#sr'))scanCard(f,true)}},50)}else scanCard(f,true)},
 dockscan:f=>{if(FRIEND)exitFriend(true);go('recherche');let k=0;const t=setInterval(()=>{if($('#sr')||++k>40){clearInterval(t);if($('#sr'))scanCard(f)}},50)}};
document.addEventListener('click',ev=>{const lb=ev.target.closest('label');if(!lb||!navigator.mediaDevices?.getUserMedia)return;const inp=lb.querySelector('input[type=file]');if(!inp||!SCANIN[inp.id])return;
 ev.preventDefault();ev.stopPropagation();scanLive(SCANIN[inp.id])},true);
document.addEventListener('change',ev=>{
 const el=ev.target;
 if(el.id==='hides'&&ME){const v=el.checked;SBC.from('profiles').update({hide_seen:v}).eq('id',ME.id).then(({error})=>{if(error){el.checked=!v;toast(AERR(error))}else{if(PROF)PROF.hide_seen=v;toast(v?'Dernière connexion masquée à tes amis.':'Tes amis voient ta dernière connexion.')}});return}
 if(el.id==='hidev'&&ME){const v=el.checked;SBC.from('profiles').update({hide_value:v}).eq('id',ME.id).then(({error})=>{if(error){el.checked=!v;toast(AERR(error))}else{if(PROF)PROF.hide_value=v;toast(v?'Valeur masquée à tes amis.':'Tes amis voient la valeur de ta collection.')}});return}
 if(SCANIN[el.id]&&el.files[0]){const f=el.files[0];el.value='';SCANIN[el.id](f);return}
 if(el.dataset.trade){const s=TRADE[el.dataset.trade];if(el.checked)s[el.value]=1;else delete s[el.value];if(FRIEND==null&&route.startsWith('ami-'))tradeBal(decodeURIComponent(route).slice(4));return}
 if(FRIEND){toast('Consultation seulement.');return}
 if(el.id==='sfext'&&SF){SF.code=el.value;SF.pick=0;drawPackNew();return}
 if(el.dataset.fs){F[el.dataset.fs]=el.value;PAGE['set-'+CUR.id]=0;drawSet()}
 else if(el.dataset.logo&&el.files[0])readLogo(el.files[0],el.dataset.logo);
 else if(el.dataset.cphoto&&el.files[0]){const id=el.dataset.cphoto;readImg(el.files[0],520,d=>{S.photos[id]={d,u:Date.now()};save();if(M)drawModal();toast('Photo enregistrée : elle s’affiche dans ton classeur.')})}
 else if(el.dataset.sphoto&&el.files[0]){const s=S.sealed.find(x=>x.id===el.dataset.sphoto);if(s)readImg(el.files[0],360,d=>{s.img=d;s.u=Date.now();save();sealSheet(s);render();toast('Photo enregistrée.')})}
 else if(el.id==='imp'&&el.files[0]){el.files[0].text().then(t=>{try{const o=JSON.parse(t);if(!o.cards)throw 0;S=merge(S,o);save();toast('Import fusionné avec ta collection.');render()}catch(e){toast('Fichier invalide.')}})}
});
document.addEventListener('input',ev=>{if(ev.target.id==='oq'&&OPEN){OPEN.q=ev.target.value;PAGE.open=0;drawOpen();return}if(ev.target.id==='q'){searchQ=ev.target.value;clearTimeout(searchT);searchT=setTimeout(runSearch,350)}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(Drive.cid())Drive.sync();if(ME)loadFriends()}});

Drive.show(Drive.cid()?'need':'off');
if(SB_URL&&(LS.get('ctcg-sb',null)||/[?&](code|error_description)=/.test(location.search)))sbInit().catch(()=>{});
else if(Drive.cid())Drive.sync();
if(dedupSealed())save();
loadRel();
if(!SERIES)loadSeries().catch(()=>{});
if(Object.keys(S.cards).some(id=>id.startsWith('onepiece:')))xImgs('onepiece').then(()=>{if(route==='souhaits'||route==='tableau')render()});
render();
/* mises à jour : vérifiées au lancement, au retour dans l'appli et toutes les 30 min ;
   une version prête affiche le bandeau « Mettre à jour » en haut, un toucher l'installe et recharge */
if('serviceWorker' in navigator&&location.protocol==='https:'){
 const SW=navigator.serviceWorker,hadCtl=!!SW.controller;let REG=null,rl=false;
 const showUpd=()=>{if(REG?.waiting&&SW.controller)$('#upd').hidden=false};
 const watch=r=>{REG=r;showUpd();r.addEventListener('updatefound',()=>{const w=r.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed')showUpd()})})};
 SW.register('sw.js',{updateViaCache:'none'}).then(r=>{watch(r);return r.update()}).catch(()=>{});
 const check=()=>REG?.update().catch(()=>{});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});setInterval(check,30*60*1000);
 $('#updb').addEventListener('click',()=>{const w=REG?.waiting;$('#updb').disabled=true;$('#updb').textContent='Mise à jour…';if(w)w.postMessage('maj');else location.reload();setTimeout(()=>location.reload(),4000)});
 SW.addEventListener('controllerchange',()=>{if(rl||!hadCtl)return;rl=true;location.reload()})}
addEventListener('offline',()=>toast('Hors ligne : tu consultes les données enregistrées.'));
/* retour visuel d'appui sur tout ce qui se touche : le bouton s'enfonce légèrement.
   Géré en JS (classe .prs) parce que :active d'iOS est capricieux, et gardé au moins 140 ms pour qu'un toucher rapide se voie. */
{document.addEventListener('touchstart',()=>{},{passive:true});   // sans ça, iOS n'applique pas :active
 const SELP='button,[data-act],a.btn,label.scanbig,label.btn,.tcg,.hs,.rel,.brow,.rw,.bcase,summary,.gdock a,.gdock label';
 let cur=null,t0=0,tm=null;
 const off=()=>{if(!cur)return;const el=cur;cur=null;clearTimeout(tm);tm=setTimeout(()=>el.classList.remove('prs'),Math.max(0,140-(Date.now()-t0)))};
 document.addEventListener('pointerdown',e=>{const el=e.target.closest(SELP);if(!el||el.disabled||el.closest('#scv,input,select,textarea'))return;
  if(cur)cur.classList.remove('prs');clearTimeout(tm);cur=el;t0=Date.now();el.classList.add('prs')},{passive:true});
 ['pointerup','pointercancel','pointerleave'].forEach(n=>document.addEventListener(n,off,{passive:true}));
 // un défilement n'est pas un appui
 document.addEventListener('scroll',()=>{if(cur){cur.classList.remove('prs');cur=null}},{passive:true,capture:true})}
/* champs de recherche : croix ⊗ pour tout effacer d'un coup (comme dans les champs de recherche d'iOS) */
{const add=inp=>{if(inp.parentElement?.classList.contains('sclw'))return;
  const w=document.createElement('span');w.className='sclw';if(inp.style.flex){w.style.flex=inp.style.flex;inp.style.flex=''}
  inp.before(w);w.append(inp);
  const b=document.createElement('button');b.type='button';b.className='sclr';b.setAttribute('aria-label','Effacer');b.tabIndex=-1;
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m8.5 8.5 7 7m0-7-7 7"/></svg>';w.append(b);
  const sync=()=>w.classList.toggle('on',!!inp.value);sync();inp.addEventListener('input',sync);
  // pointerdown + preventDefault : le clavier reste ouvert
  b.addEventListener('pointerdown',e=>e.preventDefault());
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();inp.value='';inp.dispatchEvent(new Event('input',{bubbles:true}));sync();inp.focus()})};
 const scan=()=>document.querySelectorAll('input[type=search]').forEach(add);
 new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});scan()}
