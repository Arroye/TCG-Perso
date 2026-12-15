/* Classeur TCG — decks : créer, coller une liste, voir ce qui manque dans sa collection
   S.decks : [{id,tcg,name,cards:[{k,id,lid,name,img,cat,q,p}],u,del}] */
const DKL=()=>S.decks||(S.decks=[]);
const deckList=()=>DKL().filter(d=>!d.del);
const deckOf=id=>DKL().find(d=>d.id===id&&!d.del);
const DSIZE={pokemon:60,onepiece:51,riftbound:40,naruto:30};
const norm2=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
/* clé d'une carte dans un deck : Pokémon = la carte ; One Piece = le numéro (toutes versions) ; Riftbound = le nom (règle « par nom ») ; Naruto = la version */
const dName=n=>String(n||'').replace(/\s*\((parall[eè]le|r[ée]impression|alt[^)]*|foil)[^)]*\)/i,'');
function dKey(k,c,lid){return k==='pokemon'?c.id:k==='onepiece'?'onepiece:'+String(lid||c.lid||'').toUpperCase():k==='riftbound'?'riftbound:'+norm(dName(c.name)):k+':'+c.id}
let DKT='',DKEDIT=false,DKQ='',DKSQ=0,DKS='manque';
const ICD={prep:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 2 2 3-3M4 13l2 2 3-3M12 7h8M12 14h8M12 20h8"/></svg>',ck:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',deck:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="7" width="11" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3.5"/></svg>',
 heart:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
 share:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v12M7 8l5-5 5 5M5 14v5h14v-5"/></svg>'};

/* combien j'en ai : Pokémon → toutes les cartes du même nom (rééditions comprises) ; autres jeux → même numéro, toutes versions */
function dOwned(d,c){let n=0;const nm=norm(c.name);
 for(const[id,e]of Object.entries(S.cards)){if(!qty(e)||tcgOf(id,e)!==d.tcg)continue;
  if(d.tcg==='pokemon'||d.tcg==='riftbound'?norm(dName(e.name))===norm(dName(c.name)):d.tcg==='naruto'?id===c.id:(e.lid||'').toUpperCase()===(c.lid||'').toUpperCase())n+=qty(e)}return n}
/* où sont rangés les exemplaires d'une carte du deck : [{rg,q}] (rg '' = sans rangement), limité au nombre demandé */
function dWhere(d,c){const by={};let tot=0;
 for(const[id,e]of Object.entries(S.cards)){const n=qty(e);if(!n||tcgOf(id,e)!==d.tcg)continue;
  if(!(d.tcg==='pokemon'||d.tcg==='riftbound'?norm(dName(e.name))===norm(dName(c.name)):d.tcg==='naruto'?id===c.id:(e.lid||'').toUpperCase()===(c.lid||'').toUpperCase()))continue;
  let left=n;for(const x of exOf(id)){const r=rgOf(x.rg)?x.rg:'',q=Math.min(x.q,left);if(q>0){by[r]=(by[r]||0)+q;left-=q}}if(left>0)by['']=(by['']||0)+left}
 const out=[];let need=c.q;for(const r of [...Object.keys(by).filter(k=>k),''])if(by[r]&&need>0){const q=Math.min(by[r],need);out.push({rg:r,q});need-=q}
 return {L:out,miss:need}}
function prepPage(id){const d=deckOf(id);if(!d){go('decks');return}title('Préparer');d.prep=d.prep||{};
 const G={},M=[];let tot=0,done=0;
 for(const c of d.cards){const w=dWhere(d,c);for(const o of w.L){(G[o.rg]=G[o.rg]||[]).push({c,q:o.q,key:c.k+'|'+o.rg});tot+=o.q;if(d.prep[c.k+'|'+o.rg])done+=o.q}if(w.miss)M.push({c,q:w.miss})}
 const row=(r,no)=>`<button class="prp${!no&&d.prep[r.key]?' on':''}${no?' no':''}"${no?' disabled':` data-act="prck" data-k="${esc(r.key)}"`}><img alt="" loading="lazy" src="${esc(cImg(r.c.id,r.c.img,'low'))}"><span><b>${esc(r.c.name)}</b><small>${esc(r.c.lid||'')}</small></span><span class="x">×${r.q}</span><span class="ck">${no?'':ICD.ck}</span></button>`;
 const n=L=>{const k=L.reduce((a,r)=>a+r.q,0);return k+' carte'+(k>1?'s':'')};
 const grp=(h,col,L,no)=>`<div class="ghd">${col?`<i class="dot" style="background:${col}"></i>`:''}${esc(h)}<span class="n">${n(L)}</span></div><div class="cl">${L.map(r=>row(r,no)).join('')}</div>`;
 const keys=Object.keys(G).filter(k=>k).sort((a,b)=>(rgOf(a)?.name||'').localeCompare(rgOf(b)?.name||'','fr'));
 app.innerHTML=`<div class="view scroll dkw">
 <div class="pbar"><div class="t"><span>Cartes sorties</span><b>${done} / ${tot}</b></div><div class="dbar"><i class="${tot&&done>=tot?'ok':''}" style="width:${tot?Math.round(done*100/tot):0}%"></i></div></div>
 ${keys.map(k=>grp(rgOf(k).name,rgOf(k).col,G[k])).join('')}${G['']?grp('Sans rangement','',G['']):''}${M.length?grp('Il te manque','',M,true):''}
 ${Object.values(d.prep).some(Boolean)?'<button class="reset" data-act="prreset">Tout décocher</button>':''}</div>`}
/* prix d'une carte du deck : la version la moins chère du même numéro (pas une parallèle hors de prix) */
let LPC=null,LPCn=0;
function dPrice(c){if(c.np)return null;
 if(c.k.startsWith('onepiece:')&&c.lid){const n=Object.keys(DET).length;if(!LPC||n!==LPCn){LPC={};LPCn=n;for(const t of Object.values(DET)){if(!t?.lid||t.tcg==='pokemon'||!t.tcg||/_p\d/.test(t.id)||/parall/i.test(t.name||''))continue;const v=t.pz?.pn??t.cm?.trend;if(v==null)continue;const key=t.tcg+':'+String(t.lid).toUpperCase();if(LPC[key]==null||v<LPC[key])LPC[key]=v}}
  const v=LPC[c.k.split(':')[0]+':'+c.lid.toUpperCase()];return v??(/_p\d/.test(c.id)?null:c.p??null)}
 const t=DET[c.id];const v=t?.pz?.pn??t?.cm?.trend;return v??c.p??null}
/* cartes qui comptent dans la taille du deck (Riftbound : sans Légende, runes ni champs de bataille) */
function dMain(d){return d.cards.filter(c=>d.tcg!=='riftbound'||!/legend|légende|rune|battlefield|champ de bataille/i.test(DET[c.id]?.cat||c.cat||'')).reduce((a,c)=>a+c.q,0)}
function dStats(d){let tot=0,have=0,miss=0,val=0,unk=0;
 for(const c of d.cards){const h=Math.min(c.q,dOwned(d,c)),p=dPrice(c);tot+=c.q;have+=h;if(p!=null){val+=p*c.q;miss+=p*(c.q-h)}else if(c.q>h)unk++}
 return {tot,have,miss,val,unk,pct:tot?Math.floor(have/tot*100):0}}
function dHero(d){const V=d.cover&&d.cards.find(c=>c.k===d.cover);if(V)return cImg(V.id,V.img,'low');const L=d.cards.find(c=>/leader|légende|legend/i.test(c.cat||''))||[...d.cards].sort((a,b)=>(dPrice(b)||0)-(dPrice(a)||0))[0];return L?cImg(L.id,L.img,'low'):''}

/* ---------- page « Mes decks » ---------- */
function vDecks(sub){if(sub){if(sub.startsWith('meta-'))metaPage(sub.slice(5));else if(sub.startsWith('prep-'))prepPage(sub.slice(5));else deckPage(sub);return}
 if(DKV==='meta'){metaList();return}
 title('Decks');const L=deckList(),T=[...new Set(L.map(d=>d.tcg))];if(DKT&&!T.includes(DKT))DKT='';
 const V=L.filter(d=>!DKT||d.tcg===DKT).sort((a,b)=>(b.u||0)-(a.u||0));
 app.innerHTML=`<div class="view scroll dkw">${dkViewTabs()}
 <div class="dkhd">${T.length>1?`<div class="dchips"><button data-act="dkt" data-k="" aria-pressed="${!DKT}">Tous</button>${T.map(k=>`<button data-act="dkt" data-k="${k}" aria-pressed="${DKT===k}">${esc(TCG[k]?.n||k)}</button>`).join('')}</div>`:''}<span class="sp"></span>${L.length?`<button class="dked" data-act="dked">${DKED?'Terminé':'Modifier'}</button>`:''}${DKED?'':`<button class="dkplus" data-act="dkplus" aria-label="Ajouter un deck">+</button>`}</div>
 ${V.length?V.map(d=>DKED?dRowEd(d):dRow(d)).join(''):`<div class="dempty">${I.deck}<p><b>Aucun deck pour l’instant.</b></p></div>`}
</div>`}
let DKED=false;
const ICE={pen:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',bin:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'};
function dRowEd(d){const img=dHero(d);return `<div class="dkre">${img?`<img alt="" loading="lazy" src="${esc(img)}">`:'<span class="ph"></span>'}<span><b>${esc(d.name)}</b><small>${esc(TCG[d.tcg]?.n||d.tcg)} · ${dMain(d)}${DSIZE[d.tcg]?'/'+DSIZE[d.tcg]:''}</small></span><button class="dib" data-act="dkren2" data-id="${esc(d.id)}" aria-label="Renommer ${esc(d.name)}">${ICE.pen}</button><button class="dib del" data-act="dkdel2" data-id="${esc(d.id)}" aria-label="Supprimer ${esc(d.name)}">${ICE.bin}</button></div>`}
function dRow(d){const s=dStats(d),ok=s.have>=s.tot&&s.tot,img=dHero(d);
 return `<button class="dcard" data-go="decks-${esc(d.id)}"><span class="dkr">${img?`<img alt="" loading="lazy" src="${esc(img)}">`:`<span class="ph"></span>`}<span><b>${esc(d.name)}</b><small>${esc(TCG[d.tcg]?.n||d.tcg)} · ${dMain(d)}${DSIZE[d.tcg]?'/'+DSIZE[d.tcg]:''}</small><span class="dbar"><i class="${ok?'ok':''}" style="width:${s.pct}%"></i></span></span><span class="r">${s.pct} %<small class="${ok?'up':'dn'}">${ok?'complet':s.miss?'manque '+eur(s.miss):'à compléter'}</small></span></span></button>`}

/* ---------- fiche d'un deck ---------- */
async function deckPage(id){const d=deckOf(id);if(!d){go('decks');return}
 if(d.tcg==='riftbound'||d.tcg==='naruto'){let ch=false;for(const c of d.cards){const nk=c.unk?c.k:dKey(d.tcg,c);if(nk!==c.k){c.k=nk;ch=true}}if(ch){const M={};for(const c of d.cards){if(M[c.k])M[c.k].q+=c.q;else M[c.k]=c}d.cards=Object.values(M);save(true)}}
 title(d.name);
 const draw=()=>{if(!deckOf(id)||route!=='decks-'+id)return;const s=dStats(d),img=dHero(d);
  const rows=d.cards.map(c=>({c,h:Math.min(c.q,dOwned(d,c))}));
  const miss=rows.filter(r=>r.h<r.c.q),ok=rows.filter(r=>r.h>=r.c.q);
  const groups={};for(const r of ok){const g=r.c.cat||'Cartes';(groups[g]=groups[g]||[]).push(r)}
  const row=r=>{const p=dPrice(r.c),m=r.h<r.c.q;return `<div class="cr2${m?' miss':''}"><button class="ci" data-act="dkcard" data-k="${esc(r.c.k)}"><img alt="" loading="lazy" src="${esc(cImg(r.c.id,r.c.img,'low'))}"></button><span><b>${esc(r.c.name)}</b><small>${esc(r.c.lid||'')}${r.c.chk?' · à vérifier':''}</small></span>${DKEDIT?`<span class="dstep"><button data-act="dkq" data-k="${esc(r.c.k)}" data-d="-1" aria-label="Retirer">−</button><b>${r.c.q}</b><button data-act="dkq" data-k="${esc(r.c.k)}" data-d="1" aria-label="Ajouter">+</button></span>`:`<span class="q${m?' no':''}">${r.h}/${r.c.q}</span><span class="p${m?'':' ok'}">${p!=null?eur(m?p*(r.c.q-r.h):p):'—'}</span>`}</div>`};
  app.innerHTML=`<div class="view scroll dkw">
  <div class="dhero"><button class="dcov" data-act="dkcov" aria-label="Choisir la carte vitrine du deck"${d.cards.length?'':' disabled'}>${img?`<img alt="" src="${esc(img)}">`:'<span class="ph"></span>'}${d.cards.length?'<i>Vitrine</i>':''}</button><div><h2>${esc(d.name)}</h2><div class="m">${esc(TCG[d.tcg]?.n||d.tcg)} · ${dMain(d)}${DSIZE[d.tcg]?'/'+DSIZE[d.tcg]:''} cartes ${dRulesPill(d)}</div>
   ${d.cards.length?`<div class="ring"><div><span>Possédé</span><b>${s.have} / ${s.tot}</b></div><div><span>Il manque</span><b class="${s.have>=s.tot?'up':'dn'}">${s.have>=s.tot?'rien':eur(s.miss)}</b></div><div><span>Valeur</span><b>${eur(s.val)}</b></div></div>`:''}</div></div>
  ${DKEDIT?`<button class="btn xbig" data-act="dkedit" style="width:100%">Terminé</button><div class="dbtns d3"><button class="btn alt" data-act="dkren">Renommer</button><button class="btn alt" data-act="dkshare">Partager</button><button class="btn alt" data-act="dkdel">Supprimer</button></div>`
   :!d.cards.length?'':`<button class="btn xbig dprep" data-go="decks-prep-${esc(d.id)}">${ICD.prep}Préparer le deck</button><div class="dbtns"><button class="btn alt" data-act="dkbrowse">Ajouter +</button><button class="btn alt" data-act="dkedit">Modifier</button></div>`}
  ${(!d.cards.length)?`<div class="dadd"><div class="ghd">${d.cards.length?'Ajouter des cartes':'Ton deck est vide : ajoute des cartes'}</div><div class="dbtns"><button class="btn" data-act="dkbrowse">${ICD.deck}Parcourir</button><button class="btn alt" data-act="dkpastein">Coller une liste</button></div></div>`:''}
  ${d.cards.length>1?`<div class="dsort"><span>Trier par</span>${[['manque','Manquantes'],['type','Type'],['prix','Prix'],['nom','Nom'],['qte','Nombre']].map(([k,l])=>`<button data-act="dksort" data-k="${k}" aria-pressed="${DKS===k}">${l}</button>`).join('')}</div>`:''}
  ${(()=>{const sec=(h,L)=>`<div class="ghd">${h}</div><div class="cl">${L.map(row).join('')}</div>`,cap=g=>esc(g.charAt(0)+g.slice(1).toLowerCase());
   if(DKS==='type'){const G={};for(const r of rows){const g=r.c.cat||'Cartes';(G[g]=G[g]||[]).push(r)}return Object.entries(G).map(([g,L])=>sec(cap(g)+` (${L.reduce((a,r)=>a+r.c.q,0)})`,L)).join('')}
   if(DKS==='prix')return sec('Du plus cher au moins cher',[...rows].sort((a,b)=>(dPrice(b.c)??-1)-(dPrice(a.c)??-1)));
   if(DKS==='nom')return sec('De A à Z',[...rows].sort((a,b)=>a.c.name.localeCompare(b.c.name,'fr')));
   if(DKS==='qte')return sec('Par nombre d’exemplaires',[...rows].sort((a,b)=>b.c.q-a.c.q||a.c.name.localeCompare(b.c.name,'fr')));
   return (miss.length?sec(`Il te manque (${miss.reduce((a,r)=>a+r.c.q-r.h,0)})`,miss):'')+Object.entries(groups).map(([g,L])=>sec(cap(g),L)).join('')})()}
  ${s.unk?`<p class="hint">${s.unk} carte${s.unk>1?'s':''} sans prix connu : le manque est peut-être un peu plus élevé.</p>`:''}</div>`};
 draw();
 // prix et images : on complète en arrière-plan
 const need=d.cards.filter(c=>!DET[c.id]||(d.tcg==='pokemon'&&!DET[c.id].g));if(need.length){await pool(need,6,async c=>{try{await deckDetail(d.tcg,c)}catch(e){}});let ch=false;for(const c of d.cards){const t=DET[c.id];if(t&&t.cat&&c.cat!==t.cat){c.cat=t.cat;ch=true}if(t&&!c.np){const p=dPrice(c);if(p!=null&&p!==c.p){c.p=p;ch=true}if(!c.img&&t.img){c.img=t.img;ch=true}}}if(ch)save(true);draw()}}
async function deckDetail(k,c){if(k==='pokemon'){if(DET[c.id]&&!DET[c.id].g)delete DET[c.id];return detail(c.id)}const set=await dSetFor(k,c.lid);if(set)await xSet(k,set.id);return DET[c.id]}

/* recherche dans la fiche du deck : seulement les cartes de ce jeu */
function dkSearchBind(d,focus){const i=$('#dkq');if(!i)return;const run=()=>dkSearch(d,i.value);i.addEventListener('input',()=>{DKQ=i.value;clearTimeout(i._t);i._t=setTimeout(run,250)});if(DKQ)run();if(focus||(!d.cards.length&&!DKQ))setTimeout(()=>i.focus(),50)}
async function dkSearch(d,q){const my=++DKSQ,box=$('#dkr');if(!box)return;const nq=norm(q.trim());if(nq.length<2){box.innerHTML='';return}
 box.innerHTML='<p class="hint">Recherche…</p>';let L=[];
 try{if(d.tcg==='pokemon'){if(nq.length>=3)L=((await api('/cards?name='+encodeURIComponent(q.trim())))||[]).slice(0,40).map(c=>({id:c.id,lid:c.localId,name:c.name,img:pkImg(c)}))}
  else{const all=await xIndex(d.tcg),seen=new Set;for(const c of all){if(/^DON/i.test(c.lid)||c.cat==='DON!!')continue;if(!(norm(c.name).includes(nq)||norm(c.lid).includes(nq)))continue;const key=String(c.lid).toUpperCase();if(seen.has(key))continue;
    const vs=all.filter(x=>String(x.lid).toUpperCase()===key),b=vs.find(x=>!/_p\d/.test(x.id)&&!/parall/i.test(x.name))||vs[0];seen.add(key);L.push(b);if(L.length>=40)break}}}catch(e){}
 if(my!==DKSQ||!$('#dkr'))return;
 if(!L.length){box.innerHTML=`<p class="hint">${d.tcg==='pokemon'&&nq.length<3?'Tape au moins 3 lettres.':'Aucune carte trouvée.'}</p>`;return}
 DKRES=L;box.innerHTML=L.map((c,i)=>{const k=dKey(d.tcg,c),x=d.cards.find(y=>y.k===k);
  return `<div class="cr2"><button class="ci" data-act="dkrcard" data-i="${i}"><img alt="" loading="lazy" src="${esc(cImg(c.id,c.img,'low'))}"></button><span><b>${esc(String(c.name).replace(/\s*\((parall[eè]le|r[ée]impression)[^)]*\)/i,''))}</b><small>${esc(c.lid||'')}${dOwned(d,{name:c.name,lid:d.tcg==='pokemon'?'':c.lid})?` · j’en ai ${dOwned(d,{name:c.name,lid:d.tcg==='pokemon'?'':c.lid})}`:''}</small></span><span class="dstep"><b>${x?.q||0}</b><button data-act="dkradd" data-i="${i}" aria-label="Ajouter au deck">+</button></span></div>`}).join('')}
let DKRES=[];
function dkrAdd(i){const d=deckOf(route.slice(6)),c=DKRES[i];if(!d||!c)return;const dc=dCardOf(c);{const no=dCanAdd(d,dc);if(no){toast(no);return}}let x=d.cards.find(y=>y.k===dc.k);
 if(!x){x=Object.assign(dc,{q:0});d.cards.push(x)}x.q++;d.u=Date.now();save();
 const st=$('#dkr')?.querySelector(`[data-act=dkradd][data-i="${i}"]`)?.previousElementSibling;if(st)st.textContent=x.q;toast(`${dc.name} ×${x.q} dans le deck.`)}

/* ---------- coller une liste ---------- */
let DKP=null;
function dkPaste(into){const d=into&&deckOf(into);DKP={tcg:d?.tcg||'',txt:'',res:null,busy:false,name:d?.name||'',into:d?.id||null};dkPasteDraw()}
function dkPasteDraw(){const P=DKP,r=P.res;
 sheet(`<h2>Coller une liste</h2>
 <form id="dkpf" class="exform">
 <textarea class="sel paste" name="txt" placeholder="4 Pikachu ex SSP 57&#10;3 Magnéton SSP 59&#10;…&#10;&#10;ou pour One Piece :&#10;1xOP05-060&#10;4xOP05-119">${esc(P.txt)}</textarea>
 ${P.into?'':`<div class="fl"><span>TCG</span><div class="seg">${Object.keys(TCG).map(k=>`<button type="button" data-act="dkptcg" data-k="${k}" aria-pressed="${P.tcg===k}">${esc(TCG[k].n.replace(' Mythos',''))}</button>`).join('')}</div></div>`}
 ${P.busy?`<div class="det"><b>Lecture de la liste…</b><span>${esc(P.busy)}</span></div>`:r?`<div class="det${r.bad.length?' warn':''}"><b>${r.found} carte${r.found>1?'s':''} reconnue${r.found>1?'s':''}${r.bad.length?` · ${r.bad.length} ligne${r.bad.length>1?'s':''} non reconnue${r.bad.length>1?'s':''}`:''}</b>${r.bad.length?`<span>${r.bad.slice(0,6).map(esc).join('<br>')}${r.bad.length>6?'<br>…':''}</span>`:''}${r.unk?.length?`<span>${r.unk.length} carte${r.unk.length>1?'s':''} pas encore dans la base française (${esc(r.unk.slice(0,4).map(c=>c.lid).join(', '))}${r.unk.length>4?'…':''}) : gardée${r.unk.length>1?'s':''} avec leur numéro, sans image ni prix.</span>`:''}</div>
  ${P.into?'':`<label class="fl"><span>Nom du deck</span><input class="sel" name="name" maxlength="40" value="${esc(P.name)}" required></label>`}
  <button class="btn xbig" type="submit"${r.cards.length?'':' disabled'}>${P.into?'Ajouter au deck':'Créer le deck'}</button>`:`<button class="btn xbig" type="button" data-act="dkpread">Lire la liste</button>`}
 </form>`);
 $('#dkpf [name=txt]')?.addEventListener('input',e=>{P.txt=e.target.value;if(P.res){P.res=null;dkPasteDraw();const t=$('#dkpf [name=txt]');t.focus();t.setSelectionRange(t.value.length,t.value.length)}})}
function dkGuess(txt){if(/^\s*\d+\s*x?\s*(OP|EB|ST|PRB)\d{2}-\d{3}/im.test(txt)||/\b(OP|EB|ST|PRB)\d{2}-\d{3}\b/.test(txt))return 'onepiece';
 if(txt.split('\n').some(l=>{const m=l.trim().match(/\s([A-Z0-9]{2,4})\s+[A-Z]{0,2}\d+[a-z]?$/);return m&&PCDX[m[1]]}))return 'pokemon';
 if(/\b(OGN|OGS|SFD|UNL|ARC|JDG|KDA|RAD|VEN|OPP|RWB|SGN)-\d{3}/i.test(txt))return 'riftbound';
 if(/\b(KSH|SHS)-\d{3}/i.test(txt))return 'naruto';return ''}
async function dSetFor(k,lid){const S2=(await xSets(k).catch(()=>null))?.sets||[];const p=norm2(String(lid).replace(/-\d+[a-z]?$/i,''));
 return S2.find(s=>norm2(s.id)===p)||null}
async function dkRead(){const P=DKP;const f=$('#dkpf');P.txt=f.txt.value;if(!P.txt.trim()){toast('Colle d’abord une liste.');return}
 P.tcg=P.tcg||dkGuess(P.txt);if(!P.tcg){toast('Choisis le jeu de cette liste.');return}
 P.busy='Recherche des cartes…';dkPasteDraw();
 let side=false;const lines=P.txt.split(/\r?\n/).map(l=>l.trim()).filter(l=>{if(/^(sideboard|side deck|réserve)\b/i.test(l))side=true;return !side}).filter(l=>!/^[A-Za-zÀ-ÿ !]+\s*(\(\d+\))?\s*:\s*\d*$/.test(l)&&!/^#/.test(l)).filter(l=>l&&!/^(pok[ée]mon|dresseur|trainer|[ée]nergie|energy|total|leader|character|event|stage|deck|sideboard)\b.*[:：]\s*\d*\s*$/i.test(l)&&!/^\/\//.test(l));
 const out=[],bad=[];
 const add=(c,q,chk)=>{const o=out.find(x=>x.k===c.k);if(o)o.q+=q;else out.push(Object.assign(c,{q,chk:chk||undefined}))};
 for(const l of lines){
  let q,rest;if(/^\d/.test(l)){const a=l.match(/^(\d+)\s*[x×]?\s*(.+)$/i);if(!a){bad.push(l);continue}q=+a[1];rest=a[2]}else{const a=l.match(/^(.+?)\s*[x×]\s*(\d+)$/i);if(!a){bad.push(l);continue}q=+a[2];rest=a[1]}
  try{const c=P.tcg==='pokemon'?await dResPk(rest):await dResX(P.tcg,rest);if(c)add(c,q);else bad.push(l)}catch(e){bad.push(l)}}
 const unk=out.filter(c=>c.unk);P.res={cards:out,found:out.reduce((a,c)=>a+c.q,0),bad,unk};P.busy=false;
 if(!P.name){const lead=out.find(c=>/leader|légende/i.test(c.cat||''))||out[0];P.name=lead?lead.name.replace(/\s*\(.*\)$/,''):'Mon deck'}
 dkPasteDraw()}
/* Pokémon : « Pikachu ex SSP 57 » → extension par son code (celui de Pokémon TCG Live), puis numéro */
async function dResPk(rest){const m=rest.match(/^(.*?)\s+([A-Z0-9]{2,4})\s+([A-Z]{0,2}\d+[a-z]?)$/);if(!m)return null;const P2=PCDX[m[2]];if(!P2)return null;
 const want=m[3].replace(/^0+/,'').toLowerCase();
 for(const sid of P2.ids){let c=SETC[sid]||LS.get('ctcg-c-'+sid,null);
  if(!c){const s=await api('/sets/'+encodeURIComponent(sid));c={t:0,set:{id:s.id,name:s.name},cards:(s.cards||[]).map(b=>({id:b.id,lid:b.localId,name:b.name,img:b.image||''})),det:{},v:1};SETC[sid]=c}
  const b=c.cards.find(x=>String(x.lid).replace(/^0+/,'').toLowerCase()===want);
  if(b)return {k:b.id,id:b.id,lid:b.lid,name:b.name,img:b.img,cat:''}}
 return null}
let DLA={};async function dLoadAll(k){if(DLA[k])return DLA[k];return DLA[k]=(async()=>{const L=(await xSets(k).catch(()=>null))?.sets||[];await pool(L,6,async s=>{try{await xSet(k,s.id)}catch(e){}})})()}
/* One Piece, Riftbound, Naruto : par numéro (OP05-119, OGN-001, KSH-001), sinon par nom dans les extensions déjà chargées */
async function dResX(k,rest){const m=rest.match(/\b([A-Za-z]{2,4}\d{0,2})-(\d{3}[a-z]?)\b/);
 if(m){const lid=(m[1]+'-'+m[2]).toUpperCase(),set=await dSetFor(k,lid);if(set){const v=await xSet(k,set.id);
   const num=m[2].toLowerCase(),L=v.cards.filter(c=>k==='onepiece'?c.lid.toUpperCase()===lid:String(c.lid).toLowerCase()===num);
   const c=L.find(c=>!/_p\d/.test(c.id)&&!/parall|alt/i.test(c.name))||L[0];
   if(c)return {k:dKey(k,c,k==='onepiece'?c.lid:lid),id:c.id,lid:k==='onepiece'?c.lid:lid,name:c.name,img:c.img,cat:c.cat||'',p:c.pn??null}}
  // carte d'une ancienne extension : on la cherche dans les rééditions des autres extensions
  if(k==='onepiece'){await dLoadAll(k);for(const[key,v]of Object.entries(XF))if(key.startsWith(k+'/')){const L=(v.cards||[]).filter(c=>c.lid.toUpperCase()===lid);const b=L.find(c=>!/_p\d/.test(c.id)&&!/parall/i.test(c.name)),c=b||L[0];if(c)return {k:k+':'+c.lid,id:c.id,lid:c.lid,name:c.name.replace(/\s*\((parall[eè]le|r[ée]impression)[^)]*\)/i,''),img:c.img,cat:c.cat||'',p:b?(b.pn??null):null,np:b?undefined:1}}}
  // inconnue de la base : gardée avec son numéro (on sait quand même si tu l'as)
  return {k:k+':'+lid,id:k+':'+lid,lid,name:lid,img:'',cat:'',p:null,unk:1}}
 const nm=norm(rest.replace(/\b[A-Za-z]{2,4}\d{0,2}-\d{3}[a-z]?\b/,'').trim());if(!nm)return null;if(k!=='onepiece')await dLoadAll(k);
 for(const[key,v]of Object.entries(XF))if(key.startsWith(k+'/'))for(const c of v.cards||[])if(norm(c.name)===nm)return {k:dKey(k,c),id:c.id,lid:c.lid,name:c.name,img:c.img,cat:c.cat||'',p:c.pn??null};
 return null}
function dkCreate(f){const P=DKP;if(!P?.res)return;if(P.into){const d=deckOf(P.into);if(d){for(const c of P.res.cards){const x=d.cards.find(y=>y.k===c.k);if(x)x.q+=c.q;else d.cards.push(c)}d.u=Date.now();save()}DKP=null;closeSheet();render();toast('Liste ajoutée au deck.');return}const name=(new FormData(f).get('name')||'').trim()||'Mon deck';
 const d={id:uid(),tcg:P.tcg,name:name.slice(0,40),cards:P.res.cards,u:Date.now()};DKL().push(d);DKP=null;save();closeSheet();go('decks-'+d.id);toast('Deck créé.')}

/* ---------- nouveau deck vide / depuis une carte ---------- */
function dkNew(card){const k=card?tcgOf(card.id,S.cards[card.id]):(DKT||myTcgs()[0]||'pokemon');
 sheet(`<h2>Nouveau deck</h2><form id="dknf" class="exform" data-card="${card?esc(card.id):''}">
 ${card?`<p class="hint">Avec ${esc(card.name)} comme première carte.</p><input type="hidden" name="tcg" value="${k}">`:`<div class="fl"><span>TCG</span><div class="seg">${Object.keys(TCG).map(t=>`<label class="segr"><input type="radio" name="tcg" value="${t}"${t===k?' checked':''}><span>${esc(TCG[t].n.replace(' Mythos',''))}</span></label>`).join('')}</div></div>`}
 <label class="fl"><span>Nom du deck</span><input class="sel" name="name" maxlength="40" required placeholder="ex. Pikachu ex"></label>
 <button class="btn xbig" type="submit">Créer</button>${card?'':'<p class="hint">Ensuite, ajoute des cartes depuis leur fiche avec « Ajouter à un deck ».</p>'}</form>`)}
function dCardOf(c){const t=DET[c.id],e=S.cards[c.id]||{},k=tcgOf(c.id,e),lid=t?.lid||e.lid||c.lid||'';
 return {k:dKey(k,{id:c.id,name:t?.name||e.name||c.name},lid),id:c.id,lid,name:String(t?.name||e.name||c.name).replace(k==='pokemon'?/$^/:/\s*\((parall[eè]le|r[ée]impression)[^)]*\)/i,''),img:t?.img||e.img||c.img||'',cat:t?.cat||e.cat||'',p:/_p\d/.test(c.id)?null:(t?.pz?.pn??null)}}
function dkAddSheet(){const c=curCard();if(!c)return;const k=tcgOf(c.id,S.cards[c.id]),dc=dCardOf(c),L=deckList().filter(d=>d.tcg===k);
 sheet(`<h2>Ajouter à un deck</h2><p class="hint" style="margin:-4px 0 4px">${esc(dc.name)}${dc.lid?' · '+esc(dc.lid):''}</p>
 ${L.length?`<div class="exs">${L.map(d=>{const x=d.cards.find(y=>y.k===dc.k),s=dStats(d);return `<div class="exi"><span class="q">${x?.q||0}</span><span><b>${esc(d.name)}</b><small>${s.tot} cartes</small></span><span class="dstep"><button data-act="dkaq" data-id="${esc(d.id)}" data-d="-1" aria-label="Retirer"${x?'':' disabled'}>−</button><button data-act="dkaq" data-id="${esc(d.id)}" data-d="1" aria-label="Ajouter">+</button></span></div>`}).join('')}</div>`:`<p class="hint">Tu n’as pas encore de deck ${esc(TCG[k]?.n||'')}.</p>`}
 <button class="btn alt" data-act="dknewc">+ Nouveau deck avec cette carte</button>`)}
function dkAq(id,dd){const d=deckOf(id),c=curCard();if(!d||!c)return;const dc=dCardOf(c);let x=d.cards.find(y=>y.k===dc.k);
 if(dd>0){const no=dCanAdd(d,dc);if(no){toast(no);return}if(!x){x=Object.assign(dc,{q:0});d.cards.push(x)}x.q++}else if(x){x.q--;if(x.q<=0)d.cards=d.cards.filter(y=>y!==x)}
 d.u=Date.now();save();dkAddSheet()}
function deckBtnHTML(c,e){if(FRIEND)return '';const n=deckList().filter(d=>d.tcg===tcgOf(c.id,e)&&d.cards.some(x=>x.id===c.id||(x.lid&&x.lid===(DET[c.id]?.lid||e.lid)&&d.tcg!=='pokemon'))).length;
 return `<button class="btn alt dkb" data-act="dkadd">${ICD.deck}Ajouter à un deck${n?` <small>· dans ${n} deck${n>1?'s':''}</small>`:''}</button>`}

/* ---------- carte vitrine du deck ---------- */
function dkCover(){const d=deckOf(route.slice(6));if(!d||!d.cards.length)return;
 sheet(`<h2>Carte vitrine</h2>
 <div class="covg">${d.cards.map((c,i)=>`<button data-act="dkcovset" data-i="${i}" aria-pressed="${d.cover===c.k}" aria-label="${esc(c.name)}"><img alt="" loading="lazy" src="${esc(cImg(c.id,c.img,'low'))}"><small>${esc(c.name)}</small></button>`).join('')}</div>
 ${d.cover?'<button class="btn alt" data-act="dkcovset" data-i="-1">Choix automatique</button>':''}`)}

/* ---------- actions ---------- */
function dkWish(){const d=deckOf(route.slice(6));if(!d)return;let n=0;
 for(const c of d.cards)if(dOwned(d,c)<c.q){const e=entry({id:c.id,name:c.name,lid:c.lid,img:c.img});if(!e.w){e.w=true;e.u=Date.now();n++}}
 save();toast(n?`${n} carte${n>1?'s':''} ajoutée${n>1?'s':''} à tes souhaits.`:'Elles sont déjà dans tes souhaits.')}
async function dkShare(){const d=deckOf(route.slice(6));if(!d)return;
 const miss=d.cards.filter(c=>dOwned(d,c)<c.q).map(c=>`${c.q-Math.min(c.q,dOwned(d,c))} ${c.name}${c.lid?' '+c.lid:''}`);
 const txt=`${d.name} (${TCG[d.tcg]?.n||d.tcg})\n\n${d.cards.map(c=>`${c.q} ${c.name}${c.lid?' '+c.lid:''}`).join('\n')}${miss.length?`\n\nIl me manque :\n${miss.join('\n')}`:''}\n\nClasseur TCG`;
 try{if(navigator.share){await navigator.share({title:d.name,text:txt});return}}catch(e){if(e?.name==='AbortError')return}
 try{await navigator.clipboard.writeText(txt);toast('Liste copiée.')}catch(e){toast('Impossible de copier la liste.')}}
function dkDel(el){if(el.dataset.sure!=='1'){el.dataset.sure='1';el.textContent='Touche encore pour supprimer';setTimeout(()=>{if(el.isConnected){el.dataset.sure='';el.textContent='Supprimer le deck'}},3500);return}
 const d=deckOf(route.slice(6));if(d){d.del=true;d.u=Date.now();save()}DKEDIT=false;go('decks');toast('Deck supprimé.')}

document.addEventListener('click',ev=>{const el=ev.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
 const H={dkt:()=>{DKT=el.dataset.k;render()},dknew:()=>dkNew(),dkpaste:()=>dkPaste(),dkpastein:()=>dkPaste(route.slice(6)),dkpread:()=>dkRead(),
  dkptcg:()=>{DKP.txt=$('#dkpf [name=txt]').value;DKP.tcg=el.dataset.k;DKP.res=null;dkPasteDraw()},
  dkedit:()=>{DKEDIT=!DKEDIT;DKQ='';render()},dkren:()=>{const d=deckOf(route.slice(6));const n=d&&prompt('Nouveau nom du deck',d.name);if(n&&n.trim()){d.name=n.trim().slice(0,40);d.u=Date.now();save();render()}},
  dkdel:()=>dkDel(el),dkwish:()=>dkWish(),dkshare:()=>dkShare(),
  dkq:()=>{const d=deckOf(route.slice(6)),x=d?.cards.find(c=>c.k===el.dataset.k);if(!x)return;if(+el.dataset.d>0){const no=dCanAdd(d,x);if(no){toast(no);return}}x.q+=+el.dataset.d;if(x.q<=0)d.cards=d.cards.filter(c=>c!==x);d.u=Date.now();save();render()},
  dkcard:()=>{const d=deckOf(route.slice(6)),L=d?.cards||[],i=L.findIndex(c=>c.k===el.dataset.k);if(i>=0)gameCard(L.map(c=>({id:c.id,name:c.name,lid:c.lid,img:c.img})),i,d.id)},
  dkadd:()=>dkAddSheet(),dksort:()=>{DKS=el.dataset.k;render()},dkrules:()=>{const d=deckOf(route.slice(6));if(d)sheet(`<h2>Règles du deck</h2>${dRulesHTML(d)}`)},dkcov:()=>dkCover(),dkcovset:()=>{const d=deckOf(route.slice(6));if(!d)return;const i=+el.dataset.i;d.cover=i>=0?d.cards[i]?.k:undefined;d.u=Date.now();save();closeSheet();render();toast(i>=0?'Carte vitrine choisie.':'Vitrine automatique.')},dkradd:()=>dkrAdd(+el.dataset.i),dkrcard:()=>{const L=DKRES;gameCard(L.map(c=>({id:c.id,name:c.name,lid:c.lid,img:c.img})),+el.dataset.i,route.slice(6))},dkaq:()=>dkAq(el.dataset.id,+el.dataset.d),dked:()=>{DKED=!DKED;render()},
  dkplus:()=>sheet(`<h2>Ajouter un deck</h2><div class="exs"><button class="exi" data-act="dknew"><span class="q">+</span><span><b>Nouveau deck</b></span><span></span></button><button class="exi" data-act="dkpaste"><span class="q">≡</span><span><b>Coller une liste</b></span><span></span></button></div>`),
  dkren2:()=>{const d=deckOf(el.dataset.id);const n=d&&prompt('Nouveau nom du deck',d.name);if(n&&n.trim()){d.name=n.trim().slice(0,40);d.u=Date.now();save();render()}},
  dkdel2:()=>{const d=deckOf(el.dataset.id);if(d)sheet(`<h2>Supprimer « ${esc(d.name)} » ?</h2><div class="dbtns"><button class="btn alt" data-act="dkdelno">Annuler</button><button class="btn ddel" data-act="dkdelok" data-id="${esc(d.id)}">Supprimer</button></div>`)},
  dkdelno:()=>closeSheet(),
  dkdelok:()=>{const d=deckOf(el.dataset.id);if(d){d.del=true;d.u=Date.now();save()}closeSheet();if(!deckList().length)DKED=false;render();toast('Deck supprimé.')},prck:()=>{const d=deckOf(route.slice(11));if(!d)return;d.prep=d.prep||{};const k=el.dataset.k;if(d.prep[k])delete d.prep[k];else d.prep[k]=1;d.u=Date.now();const y=scrollY,v=$('.view')?.scrollTop;save();prepPage(d.id);const w=$('.view');if(w&&v!=null)w.scrollTop=v},prreset:()=>{const d=deckOf(route.slice(11));if(!d)return;d.prep={};d.u=Date.now();save();prepPage(d.id)},dknewc:()=>dkNew(curCard())};
 if(H[a]){ev.stopImmediatePropagation();ev.preventDefault();H[a]()}},true);
document.addEventListener('submit',ev=>{const f=ev.target;
 if(f.id==='dkpf'){ev.preventDefault();ev.stopImmediatePropagation();if(DKP?.res)dkCreate(f);else dkRead()}
 else if(f.id==='dknf'){ev.preventDefault();ev.stopImmediatePropagation();const fd=new FormData(f),k=fd.get('tcg')||'pokemon',name=(fd.get('name')||'').trim()||'Mon deck',cid=f.dataset.card;
  const d={id:uid(),tcg:k,name:name.slice(0,40),cards:[],u:Date.now()};
  if(cid){const c=curCard();if(c)d.cards.push(Object.assign(dCardOf(c),{q:1}))}
  DKL().push(d);save();closeSheet();if(cid){toast(`Deck « ${d.name} » créé avec cette carte.`)}else go('decks-'+d.id)}},true);

/* ---------- mode « construction » : on parcourt les classeurs, un toucher ajoute la carte au deck ---------- */
let DKPICK=null,DKUNDO=[];
function dkBrowse(){const d=deckOf(route.slice(6));if(!d)return;DKPICK=d.id;DKUNDO=[];DKEDIT=false;go(d.tcg==='pokemon'?'pokemon':'tcg-'+d.tcg);setTimeout(dkBar,60);toast('Touche une carte pour l’ajouter au deck. Appui long : voir la fiche.')}
let BACKHTML=null;
function dkBack(){const bk=$('#back');if(!bk)return;if(BACKHTML==null)BACKHTML=bk.innerHTML;const d=DKPICK&&deckOf(DKPICK),r=decodeURIComponent(route||'');
 const root=d&&(r==='pokemon'||r==='tcg-'+d.tcg);bk.classList.toggle('dkx',!!root);
 if(root){bk.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';bk.setAttribute('aria-label','Quitter l’ajout au deck');bk.hidden=false}
 else if(bk.innerHTML!==BACKHTML){bk.innerHTML=BACKHTML;bk.setAttribute('aria-label','Retour')}}
function dkBar(){let b=$('#dkbar');const d=DKPICK&&deckOf(DKPICK);
 if(!d||/^decks/.test(decodeURIComponent(route))){b?.remove();if(!d)DKPICK=null;document.body.classList.remove('dkpick');dkBack();return}
 document.body.classList.add('dkpick');dkBack();
 if(!b){b=document.createElement('div');b.id='dkbar';document.body.append(b)}
 const n=dMain(d);
 b.innerHTML=`<span class="ic">${ICD.deck}</span><span class="t"><b>${esc(d.name)}</b><small>${n}${DSIZE[d.tcg]?' / '+DSIZE[d.tcg]:''}</small></span><button class="ok" data-act="dkdone">Terminé</button>`;dkPlace();dkMarks()}
/* la barre du deck prend la place exacte du menu du bas (masqué pendant la construction) */
function dkPlace(){const b=$('#dkbar'),k=$('#dock');if(!b||!k)return;const r=k.getBoundingClientRect();if(!r.height)return;Object.assign(b.style,{left:r.left+'px',width:r.width+'px',top:r.top+'px',height:r.height+'px',bottom:'auto',right:'auto'})}
addEventListener('resize',()=>DKPICK&&dkPlace());
function dkKey(d,c){return dKey(d.tcg,{id:c.id,name:DET[c.id]?.name||c.name},DET[c.id]?.lid||c.lid)}
function dkMarks(){const d=DKPICK&&deckOf(DKPICK);document.querySelectorAll('#app [data-open]').forEach(el=>{const o=el.querySelector('.dkc'),om=el.querySelector('.dkm');const L=el.dataset.ctx==='s'?SRES:el.dataset.ctx==='v'?VIEW:null,c=d&&L?.[+el.dataset.open];
 const k=c&&dkKey(d,c),x=k&&d.cards.find(y=>y.k===k),sig=x?k+'|'+x.q:'';
 if((o?.dataset.sig||'')===sig)return;/* rien ne change : on ne touche pas au DOM (sinon l'observateur relance sans fin) */
 o?.remove();om?.remove();if(x)el.querySelector('.slot')?.insertAdjacentHTML('beforeend',`<span class="dkc" data-sig="${esc(sig)}"><i>×${x.q}</i></span><button class="dkm" data-sig="${esc(sig)}" data-dkm="${esc(k)}" aria-label="Retirer une carte du deck"><b></b></button>`)})}
function dkMinus(k){const d=deckOf(DKPICK),x=d?.cards.find(y=>y.k===k);if(!x)return;x.q--;if(x.q<=0)d.cards=d.cards.filter(y=>y!==x);d.u=Date.now();save(true);Drive?.schedule?.();dkBar()}
function dkPickAdd(c){const d=deckOf(DKPICK);if(!d)return;const t=tcgOf(c.id,S.cards[c.id]);if(t!==d.tcg){toast(`Ce deck est un deck ${TCG[d.tcg]?.n||d.tcg}.`);return}
 const dc=dCardOf(c),no=dCanAdd(d,dc);if(no){toast(no);if(navigator.vibrate)try{navigator.vibrate(40)}catch(e){}return}let x=d.cards.find(y=>y.k===dc.k);if(!x){x=Object.assign(dc,{q:0});d.cards.push(x)}x.q++;d.u=Date.now();DKUNDO.push(dc.k);save(true);Drive?.schedule?.();
 dkBar()}
let DKLP=null,DKLPd=false;
document.addEventListener('pointerdown',e=>{if(!DKPICK||e.target.closest('.dkm'))return;const b=e.target.closest('#app [data-open]');if(!b)return;DKLPd=false;clearTimeout(DKLP);DKLP=setTimeout(()=>{DKLPd=true;const L=b.dataset.ctx==='s'?SRES:VIEW;gameCard(L,+b.dataset.open,DKPICK)},480)},true);
['pointerup','pointercancel','pointermove'].forEach(t=>document.addEventListener(t,e=>{if(t==='pointermove'&&Math.abs(e.movementX)+Math.abs(e.movementY)<3)return;clearTimeout(DKLP)},true));
document.addEventListener('click',ev=>{
 const a=ev.target.closest('[data-act]')?.dataset.act;
 if(a==='dkbrowse'){ev.stopImmediatePropagation();ev.preventDefault();dkBrowse();return}
 if(DKPICK&&(ev.target.closest('#dock')||ev.target.closest('[data-go="accueil"],[data-go="tableau"],[data-go="reglages"],[data-go="souhaits"],[data-go="recherche"],[data-go="decks"]'))&&!ev.target.closest('#dkbar')){ev.stopImmediatePropagation();ev.preventDefault();toast('Touche « Terminé » pour quitter l’ajout au deck.');return}
 if(a==='back'&&DKPICK&&$('#back')?.classList.contains('dkx')){ev.stopImmediatePropagation();ev.preventDefault();const id=DKPICK;DKPICK=null;document.body.classList.remove('dkpick');go('decks-'+id);setTimeout(dkBar,60);return}
 if(a==='dkdone'){ev.stopImmediatePropagation();const id=DKPICK;DKPICK=null;document.body.classList.remove('dkpick');go('decks-'+id);setTimeout(dkBar,60);return}
 if(a==='dkundo'){ev.stopImmediatePropagation();const d=deckOf(DKPICK),k=DKUNDO.pop(),x=d?.cards.find(y=>y.k===k);if(x){x.q--;if(x.q<=0)d.cards=d.cards.filter(y=>y!==x);d.u=Date.now();save()}dkBar();return}
 if(!DKPICK)return;const m=ev.target.closest('#app .dkm');if(m){ev.stopImmediatePropagation();ev.preventDefault();dkMinus(m.dataset.dkm);return}
 const el=ev.target.closest('#app [data-open]');if(!el||!['v','s'].includes(el.dataset.ctx))return;
 ev.stopImmediatePropagation();ev.preventDefault();if(DKLPd){DKLPd=false;return}
 const L=el.dataset.ctx==='s'?SRES:VIEW,c=L[+el.dataset.open];if(c)dkPickAdd(c)},true);
const DKOK=r=>/^(pokemon|serie-|ext-|set-|tcg-|x-)/.test(r);
addEventListener('hashchange',()=>{if(DKPICK){const r=decodeURIComponent(location.hash.slice(1)),d=deckOf(DKPICK);
  if(d&&!DKOK(r)&&r!=='decks-'+d.id){location.replace('#'+(d.tcg==='pokemon'?'pokemon':'tcg-'+d.tcg));toast('Touche « Terminé » pour quitter l’ajout au deck.');return}}
 setTimeout(dkBar,50)});
new MutationObserver(()=>{if(DKPICK){cancelAnimationFrame(dkMarks._r);dkMarks._r=requestAnimationFrame(dkMarks)}}).observe(document.getElementById('app')||document.body,{childList:true,subtree:true});

/* ---------- fiche « jeu » (côté decks) : ce que fait la carte, sa place dans le deck ; le marché reste dans la fiche collection ---------- */
const ENC={'Plante':'#3f9a4a','Feu':'#e0522c','Eau':'#3b8fd9','Électrique':'#e9b416','Psy':'#9457b3','Combat':'#c0652f','Obscurité':'#3b3b4f','Métal':'#8d979f','Dragon':'#b8931f','Fée':'#e07fae','Incolore':'#bdb6a8',
 'Grass':'#3f9a4a','Fire':'#e0522c','Water':'#3b8fd9','Lightning':'#e9b416','Psychic':'#9457b3','Fighting':'#c0652f','Darkness':'#3b3b4f','Metal':'#8d979f','Fairy':'#e07fae','Colorless':'#bdb6a8'};
/* icônes d'énergie dessinées pour l'appli (style encre), pas les symboles officiels */
const ENG={Plante:'<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Zm0 0 8-8"/>',Feu:'<path d="M12 3c1 4 6 5 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-5 1-8Z"/>',Eau:'<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z"/>',
 'Électrique':'<path d="M13 2 5 13h6l-1 9 8-11h-6l1-9Z"/>',Psy:'<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z"/><circle cx="12" cy="12" r="2.6"/>',Combat:'<path d="M7 11V7a1.5 1.5 0 0 1 3 0v3m0-1V6a1.5 1.5 0 0 1 3 0v4m0-2.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V14c0 4-3 7-7 7s-6-2-7-5l-1-3a1.5 1.5 0 0 1 2.8-1L7 13"/>',
 'Obscurité':'<path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3Z"/>','Métal':'<path d="M12 3 20 8v8l-8 5-8-5V8l8-5Z"/><path d="m12 8 4 2.5v5L12 18l-4-2.5v-5L12 8Z"/>',Dragon:'<path d="M4 20c3-2 4-6 4-10 3 2 4 5 4 8 1-4 4-7 8-8-3 3-4 7-4 10"/>','Fée':'<path d="M12 3l2 6 6 .5-4.6 4 1.5 6.5L12 16.5 7.1 20l1.5-6.5L4 9.5 10 9l2-6Z"/>',Incolore:'<path d="M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3 6.3 17.7"/>'};
const ENA={Grass:'Plante',Fire:'Feu',Water:'Eau',Lightning:'Électrique',Psychic:'Psy',Fighting:'Combat',Darkness:'Obscurité',Metal:'Métal',Fairy:'Fée',Colorless:'Incolore'};
const enDot=t0=>{const t=ENA[t0]||t0,c=ENC[t]||'#8a8077';return `<i class="eni" style="--c:${c}" title="${esc(t)}" aria-label="${esc(t)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ENG[t]||ENG.Incolore}</svg></i>`};
const enChip=(t,v)=>`<span class="enc" style="--c:${ENC[t]||'#8a8077'}">${esc(t)}${v?` ${esc(v)}`:''}</span>`;
let GF=null;
async function gameCard(list,i,deckId){const c=list[i];if(!c)return;GF={list,i,deckId};gfDraw();{const k0=tcgOf(c.id,S.cards[c.id]);if((k0==='pokemon'||k0==='onepiece')&&!(k0 in META))metaGet(k0).then(()=>{if(GF?.list===list)gfDraw()})}
 const k=tcgOf(c.id,S.cards[c.id]);
 try{if(k==='pokemon'){if(!DET[c.id]?.g){delete DET[c.id];await detail(c.id)}}else await deckDetail(k,{id:c.id,lid:DET[c.id]?.lid||c.lid})}catch(e){}
 if(GF&&GF.list===list&&GF.i===i)gfDraw()}
function gfLimit(k,t,c){return k==='pokemon'?(/énergie|energy/i.test(t?.cat||'')&&/base|basic/i.test(t?.et||'Normal')&&!/spécial|special/i.test(t?.et||'')?'sans limite (Énergie de base)':'4 maximum par nom'):k==='onepiece'?(/leader/i.test(t?.cat||c.cat||'')?'1 Leader par deck':'4 maximum par numéro'):k==='riftbound'?'3 maximum par nom':'2 maximum par version'}
function gfDraw(){const F=GF;if(!F)return;const c=F.list[F.i],t=DET[c.id]||{},e=S.cards[c.id]||{},k=tcgOf(c.id,e),g=t.g,d=F.deckId&&deckOf(F.deckId);
 const dc=dCardOf(c),x=d?.cards.find(y=>y.k===dc.k),own=d?dOwned(d,dc):qty(e),name=String(t.name||c.name||'').replace(k==='pokemon'?/$^/:/\s*\((parall[eè]le|r[ée]impression)[^)]*\)/i,'');
 const X=t.x,OPC={'Rouge':'#c8102e','Vert':'#2e8b57','Bleu':'#1d6fb8','Violet':'#7b3fa0','Noir':'#2d2926','Jaune':'#d4a900','Red':'#c8102e','Green':'#2e8b57','Blue':'#1d6fb8','Purple':'#7b3fa0','Black':'#2d2926','Yellow':'#d4a900'};
 const RBD={fury:['Fureur','#c8102e'],calm:['Calme','#2e8b57'],mind:['Esprit','#1d6fb8'],body:['Corps','#d9822b'],chaos:['Chaos','#7b3fa0'],order:['Ordre','#c9a227']};
 const kw=e=>esc(e).replace(/\[([^\]]{1,40})\]/g,'<b class="kwd">$1</b>').replace(/:rb_energy_(\d+):/g,'<b class="rbe">$1</b>').replace(/:rb_rune_(\w+):/g,(m,d)=>`<i class="en" title="${RBD[d]?.[0]||d}" style="background:${RBD[d]?.[1]||'#8a8077'}"></i>`).replace(/:rb_(might|exhaust|tap)\w*:/g,(m,w)=>w==='might'?'💪':'↷').replace(/:rb_[a-z_0-9]+:/g,'');
 const tags=[];if(k!=='pokemon'&&X){for(const co0 of String(X.col||X.dom||'').split(/[\/,]\s*/).filter(Boolean)){const co=co0.trim(),rb=RBD[co.toLowerCase()];tags.push(`<span class="enc" style="--c:${rb?.[1]||OPC[co]||'#8a8077'}">${esc(rb?.[0]||co)}</span>`)}if(X.cost)tags.push(`<span>Coût ${esc(X.cost)}</span>`);if(X.pow)tags.push(`<span>${k==='riftbound'?'Puissance':'Puissance'} ${esc(X.pow)}</span>`);if(X.attr)tags.push(`<span>${esc(X.attr)}</span>`)}
 if(k==='pokemon'&&g){for(const ty of g.types||[])tags.push(`<span class="enc" style="--c:${ENC[ty]||'#8a8077'}">${esc(ty)}</span>`);if(g.reg)tags.push(`<span>Marque ${esc(g.reg)}</span>`);if(g.std!=null)tags.push(`<span>${g.std?'Standard ✓':'Hors Standard'}</span>`)}
 if(k!=='pokemon'&&X)for(const ty of [X.type,X.kw,X.tags].flatMap(v=>Array.isArray(v)?v:String(v||'').split(/\s*\/\s*|,\s*/)).filter(Boolean))tags.push(`<span>${esc(ty)}</span>`);
 {const pt=popTag(c);if(pt)tags.push(pt)}
 const sub=k==='pokemon'?[t.cat==='Pokémon'?[g?.stage==='Basic'||g?.stage==='De base'?'Pokémon de base':g?.stage?esc(g.stage):'Pokémon',g?.hp?g.hp+' PV':''].filter(Boolean).join(' · '):[t.cat,g?.tt].filter(Boolean).map(esc).join(' · '),g?.evo?'Évolue de '+esc(g.evo):''].filter(Boolean).join('<br>'):[t.cat,t.lid||c.lid,t.rar].filter(Boolean).map(esc).join(' · ');
 const pz=dPrice(dc);
 sheet(`<div class="gf"><div class="gft"><button class="gimg" data-act="gfmarket" aria-label="Voir la fiche prix et marché"><img alt="" src="${esc(cImg(c.id,t.img||c.img,'high'))}"></button><div><h2>${esc(name)}</h2><div class="m">${sub}${t.setName?`<br>${esc(t.setName)} · n° ${esc(t.lid||c.lid||'')}`:''}</div>${tags.length?`<div class="tags">${tags.join('')}</div>`:''}</div></div>
 ${d?`<div class="indk"><span><b>Dans « ${esc(d.name)} » : ${x?.q||0}</b><small>Possédé : ${own}</small></span><span class="st"><button data-act="gfq" data-d="-1" aria-label="Retirer du deck"${x?'':' disabled'}>−</button><button data-act="gfq" data-d="1" aria-label="Ajouter au deck"${dCanAdd(d,dc)?' disabled':''}>+</button></span></div>`:`<p class="hint">Possédé : ${own}</p>`}
 ${g&&(g.abi?.length||g.atk?.length)?`${g.abi?.length?`<div class="ghd">Talent${g.abi.length>1?'s':''}</div>${g.abi.map(a=>`<div class="atk"><span class="lab">${esc(a.t)}</span><div class="h"><b>${esc(a.n)}</b></div><p>${esc(a.e)}</p></div>`).join('')}`:''}
  ${g.atk?.length?`<div class="ghd">Attaque${g.atk.length>1?'s':''}</div>${g.atk.map(a=>`<div class="atk"><div class="h"><span class="cost">${(a.c||[]).map(enDot).join('')}</span><b>${esc(a.n)}</b>${a.d!==''?`<span class="d">${esc(a.d)}</span>`:''}</div>${a.e?`<p>${esc(a.e)}</p>`:''}</div>`).join('')}`:''}
  <div class="wr">${(g.weak||[]).length?`<div>Faiblesse<b>${g.weak.map(w=>enChip(w.t,w.v)).join(' ')}</b></div>`:'<div>Faiblesse<b>—</b></div>'}${(g.res||[]).length?`<div>Résistance<b>${g.res.map(w=>enChip(w.t,w.v)).join(' ')}</b></div>`:''}<div>Retraite<b>${g.ret?Array.from({length:g.ret},()=>enDot('Incolore')).join(''):'0'}</b></div></div>`
 :X&&(X.eff||X.trig||X.ctr||X.type||X.kw||X.tags)?`${X.eff?`<div class="ghd">Effet</div><div class="atk"><p>${kw(X.eff)}</p></div>`:''}${X.trig?`<div class="atk"><span class="lab">Déclenchement</span><p>${kw(X.trig)}</p></div>`:''}${X.ctr?`<div class="wr"><div>Contre<b>${esc(X.ctr)}</b></div></div>`:''}`
 :g?.eff?`<div class="ghd">Effet</div><div class="atk"><p>${esc(g.eff)}</p></div>`
 :t.eff?`<div class="ghd">Effet</div><div class="atk"><p>${esc(t.eff)}</p></div>`
 :k==='pokemon'?'<p class="hint">Chargement…</p>':''}

 <div class="ghd" id="gfvh"${VERS[gfVKey(k,c,t)]?.length>1?'':' hidden'}>Autres versions</div><div class="gfvw"><button class="gfa l" data-act="gfvs" data-d="-1" aria-label="Versions précédentes"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg></button><div class="gfv" id="gfv">${gfVersHTML(k,c,t)}</div><button class="gfa r" data-act="gfvs" data-d="1" aria-label="Versions suivantes"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></button></div>
 <button class="mk" data-act="gfmarket">Prix et marché<span>${pz!=null?eur(pz)+' ':''}›</span></button></div>`);gfVersLoad(k,c,t);requestAnimationFrame(gfvCenter)}
/* les autres versions de la même carte, pour choisir celle qu'on met dans le deck */
const VERS={};
function gfvCenter(){const g=$('#gfv'),b=g?.querySelector('[aria-pressed=true]');if(g&&b)g.scrollLeft=b.offsetLeft-(g.clientWidth-b.offsetWidth)/2;gfvArrows()}
function gfvArrows(){const g=$('#gfv');if(g)g.parentElement.classList.toggle('fit',g.scrollWidth<=g.clientWidth+2)}
const gfVKey=(k,c,t)=>k+':'+(k==='onepiece'?String(t.lid||c.lid||'').toUpperCase():norm(dName(t.name||c.name)));
function gfVersHTML(k,c,t){const L=VERS[gfVKey(k,c,t)];if(!L||L.length<2)return '';const d=GF.deckId&&deckOf(GF.deckId);
 return L.map((v,i)=>{const x=d?.cards.find(y=>y.k===dKey(k,v,v.lid)),on=v.id===c.id,own=qty(S.cards[v.id])>0;return `<button data-act="gfver" data-i="${i}" aria-pressed="${on}"${own?'':' class="no"'} aria-label="${esc(v.name)} ${esc(v.lid||'')}"><img alt="" loading="lazy" src="${esc(cImg(v.id,v.img,'low'))}">${x?`<i>×${x.q}</i>`:''}<small>${esc(v.set||v.lid||'')}</small></button>`}).join('')}
async function gfVersLoad(k,c,t){const key=gfVKey(k,c,t);if(VERS[key])return;VERS[key]=[];let L=[];
 try{if(k==='pokemon'){const nm=dName(t.name||c.name);const r=await api('/cards?name='+encodeURIComponent(nm));L=(r||[]).filter(x=>norm(x.name)===norm(nm)).map(x=>({id:x.id,lid:x.localId,name:x.name,img:pkImg(x),set:x.id.replace(/-[^-]+$/,'').toUpperCase()})).reverse()}
  else{const all=await xIndex(k),lid=String(t.lid||c.lid||'').toUpperCase(),nm=norm(dName(t.name||c.name));L=all.filter(x=>k==='onepiece'?String(x.lid).toUpperCase()===lid:norm(dName(x.name))===nm).map(x=>({id:x.id,lid:x.lid,name:x.name,img:x.img,set:/parall/i.test(x.name)?'Parallèle':(x.set||x.lid)}))}}catch(e){}
 if(!L.some(x=>x.id===c.id))L.unshift({id:c.id,lid:t.lid||c.lid,name:t.name||c.name,img:t.img||c.img});
 VERS[key]=L.slice(0,60);if(GF&&$('#gfv')){$('#gfv').innerHTML=gfVersHTML(k,GF.list[GF.i],DET[GF.list[GF.i].id]||{});$('#gfvh').hidden=VERS[key].length<2;gfvCenter()}}
function gfVer(i){const F=GF;if(!F)return;const c=F.list[F.i],t=DET[c.id]||{},k=tcgOf(c.id,S.cards[c.id]),L=VERS[gfVKey(k,c,t)];const v=L?.[i];if(!v)return;
 const nl=F.list.slice();nl[F.i]={id:v.id,name:v.name,lid:v.lid,img:v.img};GF.list=nl;gfDraw();
 (async()=>{try{if(k==='pokemon'){if(!DET[v.id]?.g){delete DET[v.id];await detail(v.id)}}else await deckDetail(k,{id:v.id,lid:v.lid})}catch(e){}if(GF&&GF.list[GF.i].id===v.id)gfDraw()})()}
function gfQ(dd){const F=GF,d=F&&deckOf(F.deckId);if(!d)return;const c=F.list[F.i],dc=dCardOf(c);let x=d.cards.find(y=>y.k===dc.k);
 if(dd>0){const no=dCanAdd(d,dc);if(no){toast(no);return}if(!x){x=Object.assign(dc,{q:0});d.cards.push(x)}x.q++;if(DKPICK)DKUNDO.push(dc.k)}else if(x){x.q--;if(x.q<=0)d.cards=d.cards.filter(y=>y!==x)}
 d.u=Date.now();save(true);Drive?.schedule?.();gfDraw();if(DKPICK)dkBar()}

/* ---------- limites bloquantes à l'ajout ---------- */
const isBasicEn=c=>{const t=DET[c.id],g=t?.g;return /énergie|energy/i.test(t?.cat||c.cat||'')?(!g||!/spécial|special/i.test(g.et||'')):/^(énergie|energy)\b.*\b(de base|basic)\b|^basic .* energy$|^énergie (plante|feu|eau|électrique|psy|combat|obscurité|métal|fée)( de base)?$/i.test(c.name||'')};
function dCanAdd(d,dc){const k=d.tcg,tot=d.cards.reduce((a,c)=>a+c.q,0),cat=c=>(DET[c.id]?.cat||c.cat||''),same=(f)=>d.cards.filter(f).reduce((a,c)=>a+c.q,0);
 if(k==='pokemon'){if(tot>=60)return 'Deck complet : 60/60.';if(isBasicEn(dc))return '';const n=norm(dc.name),q=same(c=>norm(c.name)===n);if(q>=4)return `4 maximum pour « ${dc.name} ».`;
  if(/ace spec/i.test(DET[dc.id]?.rar||'')&&same(c=>/ace spec/i.test(DET[c.id]?.rar||''))>=1)return '1 seule carte ACE SPEC par deck.';
  if(/^radieux|^radiant/i.test(dc.name)&&same(c=>/^radieux|^radiant/i.test(c.name))>=1)return '1 seul Pokémon Radieux par deck.';return ''}
 if(k==='onepiece'){const lead=/leader/i.test(cat(dc)),L=same(c=>/leader/i.test(cat(c)));if(lead)return L>=1?'1 seul Leader par deck.':'';
  if(tot-L>=50)return 'Deck complet : 50 cartes + le Leader.';if(same(c=>c.lid===dc.lid)>=4)return `4 maximum pour « ${dc.name} ».`;return ''}
 if(k==='riftbound'){const t=cat(dc);if(/legend|légende/i.test(t))return same(c=>/legend|légende/i.test(cat(c)))>=1?'1 seule Légende par deck.':'';
  if(/rune/i.test(t))return same(c=>/rune/i.test(cat(c)))>=12?'12 runes maximum.':'';if(/battlefield|champ de bataille/i.test(t))return same(c=>/battlefield|champ de bataille/i.test(cat(c)))>=3?'3 champs de bataille maximum.':'';
  const n=norm(dc.name);if(same(c=>norm(c.name)===n&&!/rune|battlefield|legend|légende/i.test(cat(c)))>=3)return `3 maximum pour « ${dc.name} ».`;return ''}
 if(k==='naruto'){if(same(c=>c.lid===dc.lid)>=2)return `2 maximum pour cette version de « ${dc.name} ».`;return ''}
 return ''}

/* ---------- règles de construction ---------- */
function dRules(d){const W=[],tot=d.cards.reduce((a,c)=>a+c.q,0),k=d.tcg,cat=c=>(DET[c.id]?.cat||c.cat||'');
 if(k==='pokemon'){if(tot!==60)W.push(tot<60?`Il manque ${60-tot} carte${60-tot>1?'s':''} (60 exactement).`:`${tot-60} carte${tot-60>1?'s':''} en trop (60 exactement).`);
  const by={};for(const c of d.cards){const g=DET[c.id]?.g;if(/énergie|energy/i.test(cat(c))&&(!g||/normal|base|basic/i.test(g.et||'Normal')))continue;const n=norm(c.name);by[n]=(by[n]||{n:c.name,q:0});by[n].q+=c.q}
  for(const v of Object.values(by))if(v.q>4)W.push(`${v.q} « ${v.n} » : 4 maximum par nom.`);
  const ace=d.cards.filter(c=>/ace spec/i.test(DET[c.id]?.rar||'')).reduce((a,c)=>a+c.q,0);if(ace>1)W.push(`${ace} cartes ACE SPEC : 1 seule par deck.`);
  const rad=d.cards.filter(c=>/^radieux|^radiant/i.test(c.name)).reduce((a,c)=>a+c.q,0);if(rad>1)W.push(`${rad} Pokémon Radieux : 1 seul par deck.`);
  const off=d.cards.filter(c=>DET[c.id]?.g&&DET[c.id].g.std===false);if(off.length)W.push(`${off.length} carte${off.length>1?'s':''} hors format Standard.`)}
 else if(k==='onepiece'){const L=d.cards.filter(c=>/leader/i.test(cat(c))).reduce((a,c)=>a+c.q,0),main=tot-L;
  if(L!==1)W.push(L?`${L} Leaders : 1 seul.`:'Pas de Leader : il en faut 1.');if(main!==50)W.push(main<50?`Il manque ${50-main} carte${50-main>1?'s':''} (50 + le Leader).`:`${main-50} carte${main-50>1?'s':''} en trop (50 + le Leader).`);
  for(const c of d.cards)if(!/leader/i.test(cat(c))&&c.q>4)W.push(`${c.q} « ${c.name} » (${c.lid}) : 4 maximum par numéro.`)}
 else if(k==='riftbound'){const by={};let main=0,rune=0,bf=0,leg=0;for(const c of d.cards){const t=cat(c);if(/rune/i.test(t))rune+=c.q;else if(/battlefield|champ de bataille/i.test(t))bf+=c.q;else if(/legend|légende/i.test(t))leg+=c.q;else{main+=c.q;const n=norm(c.name);by[n]=(by[n]||{n:c.name,q:0});by[n].q+=c.q}}
  if(leg!==1)W.push(leg?`${leg} Légendes : 1 seule.`:'Pas de Légende : il en faut 1.');if(main<40)W.push(`Deck principal : ${main}/40 cartes.`);if(rune!==12)W.push(`Runes : ${rune}/12.`);if(bf!==3)W.push(`Champs de bataille : ${bf}/3.`);
  for(const v of Object.values(by))if(v.q>3)W.push(`${v.q} « ${v.n} » : 3 maximum par nom.`)}
 else if(k==='naruto'){for(const c of d.cards)if(c.q>2)W.push(`${c.q} « ${c.name} » (${c.lid}) : 2 maximum par version.`);if(tot<30)W.push(`${tot}/30 cartes minimum.`)}
 return W}
function dRulesPill(d){if(!d.cards.length)return '';const W=dRules(d);if(!W.length)return '<span class="dpill ok">Valide ✓</span>';
 const other=W.filter(w=>!/^Il manque|en trop|^Deck principal|^Runes|^Champs|cartes minimum/.test(w));
 return `<button class="dpill ${other.length?'bad':'inc'}" data-act="dkrules">${other.length?'À corriger':'Incomplet'}</button>`}
function dRulesHTML(d){if(!d.cards.length)return '';const W=dRules(d);
 return W.length?`<div class="drul warn"><b>⚠ ${W.length===1?'1 point à corriger':W.length+' points à corriger'}</b>${W.slice(0,6).map(w=>`<span>${esc(w)}</span>`).join('')}</div>`:`<div class="drul ok"><b>✓ Deck valide</b><span>Il respecte les règles de construction ${d.tcg==='pokemon'?'du format Standard':'du jeu'}.</span></div>`}

document.addEventListener('click',ev=>{const el=ev.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
 if(a==='gfq'){ev.stopImmediatePropagation();gfQ(+el.dataset.d)}
 else if(a==='gfver'){ev.stopImmediatePropagation();gfVer(+el.dataset.i)}
 else if(a==='gfvs'){ev.stopImmediatePropagation();const g=$('#gfv');if(g)g.scrollBy({left:+el.dataset.d*g.clientWidth*.8,behavior:'smooth'})}
 else if(a==='gfmarket'){ev.stopImmediatePropagation();const F=GF;closeSheet();if(F)openCard(F.list,F.i)}},true);

/* ---------- decks méta (Limitless TCG) ---------- */
let DKV='mine',MTCG='pokemon';const META={},METAD={};
const dkViewTabs=()=>`<div class="dseg"><button data-act="dkv" data-k="mine" aria-pressed="${DKV!=='meta'}">Mes decks</button><button data-act="dkv" data-k="meta" aria-pressed="${DKV==='meta'}">Suggestions</button></div>`;
async function metaGet(k){if(META[k])return META[k];try{META[k]=await xget('meta/'+k+'.json')}catch(e){META[k]=null}return META[k]}
/* liste type → cartes de l'appli (Pokémon : déjà en français ; One Piece : par numéro, version normale) */
async function metaDeck(k,i){const key=k+':'+i;if(METAD[key])return METAD[key];const M=await metaGet(k),a=M?.arch?.[i];if(!a)return null;let cards=[];
 if(k==='pokemon')cards=a.list.map(c=>({k:dKey(k,c),id:c.id,lid:c.lid,name:c.name,img:c.img||'',cat:c.cat,q:c.q,...(c.unk?{np:1}:{})}));
 else{const all=await xIndex(k).catch(()=>[]);for(const c of a.list){const L=all.filter(x=>String(x.lid).toUpperCase()===c.lid.toUpperCase()),b=L.find(x=>!/_p\d/.test(x.id)&&!/parall/i.test(x.name))||L[0];
   cards.push(b?{k:dKey(k,b,b.lid),id:b.id,lid:b.lid,name:dName(b.name),img:b.img,cat:b.cat||c.cat,q:c.q,p:b.pn??null,...(/leader/i.test(b.cat||c.cat||'')&&b.col?{col:String(b.col).replace(/\s*\/\s*/g,'/')}:{})}:{k:k+':'+c.lid,id:k+':'+c.lid,lid:c.lid,name:c.name,img:'',cat:c.cat,q:c.q,unk:1})}}
 const cv=metaCover(k,a,cards),ld=k==='onepiece'&&cards.find(c=>c.k===cv&&!c.unk);
 return METAD[key]={id:'meta-'+k+'-'+i,tcg:k,name:ld?ld.name.replace(/\s*\(.*\)$/,'').replace(/\.(?=\w\.)/g,' ').replace(/\.(?=\S)/g,'. ').replace(/\s+\./g,'.')+(ld.col?' '+ld.col:''):String(a.name).replace(/\.(?=\w\.)/g,' ').replace(/\.(?=\S)/g,'. ').replace(/\s+\./g,'.'),cards,meta:a,cover:cv}}
/* vitrine d'un deck méta : le Pokémon qui donne son nom au deck (sa version ex de préférence), sinon le Leader ;
   fixe, pour ne pas changer quand les prix arrivent */
function metaCover(k,a,cards){if(k!=='pokemon')return (cards.find(c=>/leader/i.test(c.cat||''))||cards[0])?.k;
 const P=cards.filter(c=>/pok/i.test(c.cat||'')),ws=String(a.name).split(/\s+/).filter(w=>w.length>2&&!/^(de|du|des|la|le)$/i.test(w));
 for(const w of ws){const n=norm(w),L=P.filter(c=>norm(c.name).includes(n));if(L.length)return (L.find(c=>/\bex\b|-ex/i.test(c.name))||L[L.length-1]).k}
 return (P.find(c=>/\bex\b|-ex/i.test(c.name))||P[0]||cards[0])?.k}
async function metaList(){title('Decks');const ks=['pokemon','onepiece'].filter(k=>myTcgs().includes(k)||k===MTCG);if(!ks.includes(MTCG))MTCG=ks[0]||'pokemon';
 app.innerHTML=`<div class="view scroll dkw">${dkViewTabs()}<div class="dsort"><span>TCG</span>${['pokemon','onepiece'].map(k=>`<button data-act="mtcg" data-k="${k}" aria-pressed="${MTCG===k}">${esc(TCG[k].n)}</button>`).join('')}</div><div id="mtl" class="cl"><p class="hint">Chargement…</p></div></div>`;
 const k=MTCG,M=await metaGet(k);if(route!=='decks'||DKV!=='meta'||MTCG!==k)return;const box=$('#mtl');if(!box)return;
 if(!M?.arch?.length){box.innerHTML='<p class="hint">Pas encore de données pour ce TCG.</p>';return}
 const draw=async()=>{const rows=[];for(let i=0;i<M.arch.length;i++){const a=M.arch[i],d=await metaDeck(k,i);rows.push({a,d,i})}
  if(route!=='decks'||DKV!=='meta'||MTCG!==k||!$('#mtl'))return;
  $('#mtl').innerHTML=rows.map(({a,d,i})=>{const s=d?dStats(d):null,ok=s&&s.have>=s.tot,img=d?dHero(d):'';return `<button class="dcard" data-go="decks-meta-${k}-${i}"><span class="dkr mrow"><b class="rk">${i+1}</b>${img?`<img alt="" loading="lazy" src="${esc(img)}">`:'<span class="ph"></span>'}<span><b>${esc(d?.name||a.name)}</b><small>${String(a.share).replace('.',',')} % · ${a.wins} victoire${a.wins>1?'s':''}</small>${s?`<span class="dbar"><i class="${ok?'ok':''}" style="width:${s.pct}%"></i></span>`:''}</span>${s?`<span class="r">${s.pct} %<small class="${ok?'up':'dn'}">${ok?'complet':s.miss?eur(s.miss):''}</small></span>`:'<span></span>'}</span></button>`}).join('')+`<p class="hint" style="text-align:center">Limitless TCG · ${M.days} jours · ${M.decks} listes</p>`};
 await draw()}
async function metaPage(sub){const m=/^(\w+)-(\d+)$/.exec(sub);if(!m){go('decks');return}const d=await metaDeck(m[1],+m[2]);if(!d){go('decks');return}if(route!=='decks-meta-'+sub)return;
 title(d.name);const a=d.meta;
 const draw=()=>{if(route!=='decks-meta-'+sub)return;const s=dStats(d),img=dHero(d),rows=d.cards.map(c=>({c,h:Math.min(c.q,dOwned(d,c))})),miss=rows.filter(r=>r.h<r.c.q),okr=rows.filter(r=>r.h>=r.c.q);
  const row=r=>{const p=dPrice(r.c),mi=r.h<r.c.q;return `<div class="cr2${mi?' miss':''}"><button class="ci" data-act="mtcard" data-k="${esc(r.c.k)}"><img alt="" loading="lazy" src="${esc(cImg(r.c.id,r.c.img,'low'))}"></button><span><b>${esc(r.c.name)}</b><small>${esc(r.c.lid||'')}</small></span><span class="q${mi?' no':''}">${r.h}/${r.c.q}</span><span class="p${mi?'':' ok'}">${p!=null?eur(mi?p*(r.c.q-r.h):p):'—'}</span></div>`};
  const sec=(h,L)=>L.length?`<div class="ghd">${h}</div><div class="cl">${L.map(row).join('')}</div>`:'';
  const G={};for(const r of (DKS==='manque'?okr:rows)){const g=r.c.cat||'Cartes';(G[g]=G[g]||[]).push(r)}
  const body=DKS==='prix'?sec('Du plus cher au moins cher',[...rows].sort((x,y)=>(dPrice(y.c)??-1)-(dPrice(x.c)??-1))):DKS==='nom'?sec('De A à Z',[...rows].sort((x,y)=>x.c.name.localeCompare(y.c.name,'fr'))):DKS==='qte'?sec('Par nombre d’exemplaires',[...rows].sort((x,y)=>y.c.q-x.c.q)):(DKS==='manque'?sec(`Il te manque (${miss.reduce((t,r)=>t+r.c.q-r.h,0)})`,miss):'')+Object.entries(G).map(([g,L])=>sec(esc(g.charAt(0)+g.slice(1).toLowerCase()),L)).join('');
  app.innerHTML=`<div class="view scroll dkw"><div class="dhero">${img?`<img alt="" src="${esc(img)}">`:'<span class="ph"></span>'}<div><h2>${esc(d.name)}</h2><div class="m">${esc(TCG[d.tcg].n)} · ${String(a.share).replace('.',',')} % · ${a.wins} victoire${a.wins>1?'s':''}</div>
  <div class="ring"><div><span>Possédé</span><b>${s.have} / ${s.tot}</b></div><div><span>Il manque</span><b class="${s.have>=s.tot?'up':'dn'}">${s.have>=s.tot?'rien':eur(s.miss)}</b></div><div><span>Valeur</span><b>${eur(s.val)}</b></div></div></div></div>
  <button class="btn xbig" data-act="mtcopy" style="width:100%">Copier dans mes decks</button>
  <div class="dsort"><span>Trier par</span>${[['manque','Manquantes'],['type','Type'],['prix','Prix'],['nom','Nom'],['qte','Nombre']].map(([k,l])=>`<button data-act="dksort" data-k="${k}" aria-pressed="${DKS===k}">${l}</button>`).join('')}</div>
  ${body}<p class="hint" style="text-align:center">${esc(a.from.place===1?'1er':a.from.place+'e')} sur ${a.from.players} · ${esc(a.from.t)} · ${fdate(a.from.date)}</p></div>`};
 draw();const need=d.cards.filter(c=>!c.unk&&!c.np&&(!DET[c.id]||(d.tcg==='pokemon'&&!DET[c.id].g)));if(need.length){await pool(need,6,async c=>{try{await deckDetail(d.tcg,c)}catch(e){}});for(const c of d.cards){const t=DET[c.id];if(t?.cat)c.cat=t.cat;if(t&&!c.img)c.img=t.img}draw()}}
document.addEventListener('click',ev=>{const el=ev.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
 const H={dkv:()=>{DKV=el.dataset.k;render()},mtcg:()=>{MTCG=el.dataset.k;render()},
  mtcard:()=>{const d=METAD[route.slice(11).replace(/-(\d+)$/,':$1')],L=d?.cards||[],i=L.findIndex(c=>c.k===el.dataset.k);if(i>=0)gameCard(L.map(c=>({id:c.id,name:c.name,lid:c.lid,img:c.img})),i,null)},
  mtcopy:()=>{const d=METAD[route.slice(11).replace(/-(\d+)$/,':$1')];if(!d)return;const n={id:uid(),tcg:d.tcg,name:d.name,cards:d.cards.map(c=>({...c})),cover:d.cover,u:Date.now()};DKL().push(n);save();DKV='mine';go('decks-'+n.id);toast('Deck copié dans tes decks.')}};
 if(H[a]){ev.stopImmediatePropagation();ev.preventDefault();H[a]()}},true);
/* popularité en tournoi dans la fiche jeu */
function popKey(c){const t=DET[c.id]||{},k=tcgOf(c.id,S.cards[c.id]);if(k==='onepiece')return String(t.lid||c.lid||'').toUpperCase();if(k==='pokemon'){const sc=setCode(t.set||String(c.id).replace(/-[^-]+$/,''));return sc?sc+'-'+String(t.lid||c.lid||'').replace(/^0+/,''):''}return ''}
function popTag(c){const k=tcgOf(c.id,S.cards[c.id]),v=META[k]?.cards?.[popKey(c)];if(!v)return '';return `<span class="tpop" title="Limitless TCG · ${META[k].days} jours · ${String(v[1]).replace('.',',')} en moyenne"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/></svg>${String(v[0]).replace('.',',')} % des decks</span>`}
function popHTML(c){const k=tcgOf(c.id,S.cards[c.id]),M=META[k];if(!M)return '';const v=M.cards?.[popKey(c)];
 return `<div class="ghd">En tournoi</div><div class="atk pop">${v?`<div class="pr"><span>Jouée dans <b>${String(v[0]).replace('.',',')} %</b> des decks</span><span>${String(v[1]).replace('.',',')} en moyenne</span></div><span class="dbar"><i style="width:${Math.min(100,v[0])}%;background:#b8322a"></i></span>`:'<span class="hint">Peu jouée en tournoi</span>'}<small>Limitless TCG · ${M.days} jours</small></div>`}
