/* Quêtes : réunir des cartes dont les illustrations se rejoignent. Une carte ne compte que si elle est scannée.
   Quête finie : la fresque complète (et son animation quand elle existe), à revoir dans l'onglet « Accomplies ».
   Essai : ouvrir #quetes-essai active ou désactive les quêtes sur ce compte (réglage S.ui.quetes). */
let QDATA=null;
async function qLoad(){if(QDATA)return QDATA;try{QDATA=(await fetch('data/quetes.json',{cache:'no-cache'}).then(r=>r.json())).list||[]}catch(e){QDATA=null;return []}return QDATA}
const qGot=q=>{const g=S.quetes?.[q.id]||{};return q.cartes.filter(c=>g[c.id]).map(c=>c.id)};
const qDone=q=>qGot(q).length>=q.cartes.length;
function qGrid(q,all,px){const g=new Set(qGot(q));
 return `<div class="qgrid" style="--n:${q.cols||3}">${q.cartes.map(c=>{const ok=all||g.has(c.id);return `<span class="${ok?'ok':''}"><img src="${esc(c.img)}" alt="${esc(c.nom)}" loading="lazy">${ok?'':'<i>?</i>'}${px?`<small data-qp="${esc(c.id)}" hidden></small>`:''}</span>`}).join('')}</div>`}
/* prix de chaque carte de la quête : même source que le reste de l'appli (Cardmarket, relevé chaque nuit) */
async function qPrices(q){for(const c of q.cartes){let t=null;
  try{if(q.tcg==='pokemon')t=await detail(c.id);else{await xSet(q.tcg,q.set);t=DET[c.id]}}catch(e){}
  const v=t?.pz?.pn??t?.cm?.th??t?.pz?.pr,el=document.querySelector(`[data-qp="${CSS.escape(c.id)}"]`);if(el&&v!=null){el.textContent=eur(v);el.hidden=false}}}
function vQuetes(sub){title('Quêtes');
 if(!QDATA){app.innerHTML='<div class="view"><p class="note">Chargement…</p></div>';qLoad().then(()=>{if(QDATA&&route.startsWith('quetes'))render()});return}
 if(sub.startsWith('fin-')){const q=QDATA.find(x=>x.id===sub.slice(4));if(!q||!qDone(q)){go('quetes');return}
  title('');app.innerHTML=`<div class="view scroll qfin"><div class="qk">Quête accomplie</div><h2>${esc(q.titre)}</h2><p>${q.cartes.length}/${q.cartes.length}</p>
   <div class="qart">${q.video?`<video id="qvid" src="${esc(q.video)}" playsinline preload="metadata" poster="${esc(q.cartes[0].img)}" hidden></video>`:''}${qGrid(q,true,1)}</div>
   ${q.video?'<button class="btn qbtn" data-act="qplay">Voir l’animation</button>':''}<button class="qlater" data-go="quetes-faites">${q.video?'Plus tard':'Mes quêtes'}</button></div>`;qPrices(q);return}
 const done=QDATA.filter(qDone),cur=QDATA.filter(q=>!qDone(q)),faites=sub==='faites';
 const seg=`<div class="qseg"><button data-go="quetes" aria-pressed="${!faites}">En cours</button><button data-go="quetes-faites" aria-pressed="${faites}">Accomplies${done.length?' · '+done.length:''}</button></div>`;
 if(faites){app.innerHTML=`<div class="view scroll qv">${seg}${done.length?`<div class="qdone">${done.map(q=>`<button class="panel" data-go="quetes-fin-${esc(q.id)}"><span class="qmini">${qGrid(q,true)}${q.video?'<b class="qplay"></b>':''}</span><b>${esc(q.titre)}</b><small>${esc(q.ext)}</small></button>`).join('')}</div>`:'<p class="empty">Aucune quête accomplie</p>'}</div>`;return}
 const sel=cur.find(q=>q.id===sub)||cur[0];
 const row=q=>{const n=qGot(q).length;return `<button class="panel qrow" data-go="quetes-${esc(q.id)}">${tcgIc(q.tcg)}<span><b>${esc(q.titre)}</b><small>${esc(q.ext)}</small></span><b class="${n?'qr':''}">${n}/${q.cartes.length}</b></button>`};
 app.innerHTML=`<div class="view scroll qv">${seg}${sel?`<div class="panel qcur"><div class="qh"><h3>${esc(sel.titre)}</h3><b>${qGot(sel).length}/${sel.cartes.length}</b></div><small>${esc(sel.ext)}</small>${qGrid(sel,0,1)}<label class="btn qbtn">Scanner une carte<input type="file" accept="image/*" capture="environment" id="qscan" data-tcg="${esc(sel.tcg)}" hidden></label></div>`:'<p class="empty">Toutes les quêtes sont accomplies</p>'}
  ${cur.filter(q=>q!==sel).map(row).join('')}</div>`;if(sel)qPrices(sel)}
/* carte reconnue au scan : elle avance la quête où elle figure */
async function qScan(card){if(!S.ui?.quetes||!card?.id)return;const L=await qLoad();
 for(const q of L){const c=q.cartes.find(x=>x.id===card.id);if(!c)continue;S.quetes=S.quetes||{};const g=S.quetes[q.id]=S.quetes[q.id]||{};if(g[c.id])continue;
  g[c.id]=Date.now();save();const n=qGot(q).length,t=q.cartes.length;
  if(n>=t){closeModal();go('quetes-fin-'+q.id)}else toast(`${c.nom} · ${q.titre} ${n}/${t}`,'Voir',()=>{closeModal();go('quetes-'+q.id)})}}
/* bouton « Scanner une carte » de la quête : même viseur que le scan habituel, jeu de la quête présélectionné */
SCANIN.qscan=f=>{const k=$('#qscan')?.dataset.tcg;if(TCG[k]){SCANG=k;LS.set('ctcg-scang',k)}SCANIN.dockscan(f)};
document.addEventListener('click',e=>{if(!e.target.closest('[data-act="qplay"]'))return;const v=$('#qvid');if(!v)return;v.hidden=false;$('.qfin .qgrid')?.setAttribute('hidden','');v.play().catch(()=>{})});
