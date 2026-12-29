/* Classeur TCG — exemplaires, achats et ventes, gradation, rangements */
/* S.ex  : exemplaires détaillés d'une carte {id,cid,v,q,p,d,rg,g:{co,n,cert,how,gc},note,u,del}
   S.led : transactions {id,t:'a'|'v',k:'c'|'b',cid|sid,name,img,tcg,v,q,p,bp,d,rg,g,mode,lot,note,xid,u,del}
   S.rgs : rangements {id,name,col,u,del} */
const GCO=[['PSA','#c8102e'],['PCA','#2d2926'],['CGC','#1d4f91'],['Collect Aura','#6d3fa0'],['Beckett','#9a7b2f'],['CCC','#2f6b4f'],['SFG','#1f5f8b'],['Autre','#6b625a']];
const GCOL=Object.fromEntries(GCO);
const GSHORT={'Collect Aura':'AURA','Beckett':'BGS'};
const GN1=['10','9,5','9','8,5','8'],GN2=['7,5','7','6,5','6','5,5','5','4,5','4','3,5','3','2,5','2','1,5','1'];
const GSPEC={PCA:['10+'],CGC:['Pristine 10'],Beckett:['Black Label']};
const RGCOL=['#b8322a','#2d2926','#c08a2a','#4f6b5a','#3f6b8a','#6d5a8a','#8a6a3c','#7a7068'];
const XL=k=>S[k]||(S[k]=[]);
const exOf=cid=>XL('ex').filter(x=>!x.del&&x.cid===cid&&x.q>0);
const rgOf=id=>XL('rgs').find(r=>r.id===id&&!r.del);
const rgList=()=>XL('rgs').filter(r=>!r.del);
const vName=(cid,v,e)=>v==='n'?'Normale':v==='h'?(tcgOf(cid,e)==='pokemon'?'Holo':'Foil'):'Reverse';
const vPrice=(e,v)=>!e?null:v==='n'?e.pn:v==='h'?(e.ph??e.pn):(e.pr??e.pn);
const gTxt=g=>g?`${GSHORT[g.co]||g.co} ${g.n}`:'';
const gCost=x=>x.p==null?null:x.p+(x.g?.how==='f'&&x.g.gc?x.g.gc:0);// prix de revient d'un exemplaire (carte + gradation)
const numIn=v=>{const x=parseFloat(String(v??'').replace(',','.'));return isNaN(x)?null:Math.round(x*100)/100};
const ICX={invite:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6"/></svg>',share:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v13M7 8l5-5 5 5"/></svg>',bag:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>',
 out:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>',
 stack:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="3" width="12" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h9"/></svg>',
 chev:'<svg width="18" height="18" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m9 6 6 6-6 6"/></svg>',
 users:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/></svg>',
 user:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
 brush:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 4l6 6-9 9H5v-6z"/></svg>',
 grid:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
 box:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/></svg>',
 bell:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
 eur:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 6a7 7 0 1 0 0 12M4 10h9M4 14h9"/></svg>',
 dl:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>',
 help:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h0"/></svg>',
 swap:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4 3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8"/></svg>'};

/* meilleure gradation d'une carte (pour la vignette du classeur) */
let GIDX=null;
function gradeOf(cid){if(!GIDX){GIDX={};for(const x of XL('ex'))if(!x.del&&x.q>0&&x.g){const o=GIDX[x.cid],s=gScore(x.g);if(!o||s>gScore(o))GIDX[x.cid]=x.g}}return GIDX[cid]||null}
const gScore=g=>{const n=String(g.n||'');return /black|pristine|\+/i.test(n)?11:parseFloat(n.replace(',','.'))||0};
const slabHTML=g=>g?`<span class="gx" style="--c:${GCOL[g.co]||'#6b625a'}"><i>${esc(GSHORT[g.co]||g.co)}</i><b>${esc(g.n)}</b></span>`:'';

/* quantité retirée avec « − » : les exemplaires détaillés suivent (les plus récents d'abord, les gradés en dernier) */
function exTrim(cid){const e=S.cards[cid];if(!e)return;let ch=false;
 for(const v of['n','h','r']){let over=exOf(cid).filter(x=>x.v===v).reduce((a,x)=>a+x.q,0)-(e[v]||0);if(over<=0)continue;
  const L=exOf(cid).filter(x=>x.v===v).sort((a,b)=>(!!a.g-!!b.g)||(b.u||0)-(a.u||0));
  for(const x of L){if(over<=0)break;const k=Math.min(x.q,over);x.q-=k;over-=k;if(!x.q)x.del=true;x.u=Date.now();ch=true}}
 if(ch)GIDX=null;return ch}

/* « − » sur la fiche : si plusieurs exemplaires différents, on demande lequel retirer */
function rmOpts(cid,v){const e=S.cards[cid]||{},L=exOf(cid).filter(x=>x.v===v),free=(e[v]||0)-L.reduce((a,x)=>a+x.q,0);
 return [...(free>0?[{key:'free',q:free}]:[]),...L.map(x=>({key:x.id,x,q:x.q}))]}
function rmAsk(v){const c=curCard();if(!c)return false;exTrim(c.id);const O=rmOpts(c.id,v);if(O.length<2)return false;const e=S.cards[c.id]||{};
 sheet(`<h2>Quelle carte retires-tu ?</h2><p class="hint" style="margin:-4px 0 4px">${esc(e.name||c.name)} · ${esc(vName(c.id,v,e))}</p>
 <div class="exs">${O.map(o=>`<button class="exi" data-act="rmone" data-v="${v}" data-k="${esc(o.key)}"><span class="q">×${o.q}</span><span><b>${esc(vName(c.id,v,e))}${o.x?.g?` · <span class="gb" style="--c:${GCOL[o.x.g.co]}">${esc(gTxt(o.x.g))}</span>`:''}</b><small>${esc(o.x?[o.x.p!=null?'Acheté '+eur(gCost(o.x)):'',rgOf(o.x.rg)?.name,o.x.note].filter(Boolean).join(' · ')||'Avec détails':'Sans détail')}</small></span><span class="chev">${ICX.chev}</span></button>`).join('')}</div>
 <p class="hint">Tu l’as vendue, échangée ou donnée ? Passe plutôt par « J’ai vendu » pour la garder dans ton historique.</p>
 <button class="btn alt" data-act="exsell">${ICX.out}J’ai vendu, échangé ou donné</button>`);return true}
function rmOne(v,key){const c=curCard(),e=c&&S.cards[c.id];if(!e)return;e[v]=Math.max(0,(e[v]||0)-1);e.u=Date.now();
 if(key!=='free'){const x=XL('ex').find(y=>y.id===key);if(x){x.q--;if(x.q<=0)x.del=true;x.u=Date.now()}}
 GIDX=null;save();closeSheet();drawModal();toast('Carte retirée.')}

/* ---------- fiche de la carte : petites icônes d'actions sur une ligne ---------- */
function actsHTML(c,e,t,k){
 if(FRIEND)return '';const q=qty(e),nd=deckCount(c,e);
 const b=(act,ic,l,n,lab)=>`<button class="act" data-act="${act}" aria-label="${lab}"><i>${ic}${n?`<em>${n}</em>`:''}</i>${l}</button>`;
 return `<div class="acts">${b('exbuy',ICX.bag,'Acheté',0,'J’ai acheté cette carte')}${q?b('exsell',ICX.out,'Vendu',0,'J’ai vendu, échangé ou donné cette carte'):''}${b('dkadd',ICD.deck,'Deck',nd,'Ajouter à un deck'+(nd?`, déjà dans ${nd} deck${nd>1?'s':''}`:''))}${q?b('exlist',ICX.stack,'Exemplaires',q,`Mes exemplaires : ${q}`):''}${k==='onepiece'?`<a class="act" target="_blank" rel="noopener" href="https://fr.onepiece-cardgame.com/cardlist/?search=true&freewords=${encodeURIComponent(t?.lid||c.lid||'')}" aria-label="Fiche officielle"><i>${ICX.help}</i>Fiche</a>`:''}</div>`}
const curCard=()=>M?.list?.[M.i];

/* ---------- liste des exemplaires ---------- */
function exList(){const c=curCard();if(!c)return;exTrim(c.id);const e=S.cards[c.id]||{},L=exOf(c.id),t=DET[c.id];
 const row=(x)=>`<button class="exi" data-act="exedit" data-x="${esc(x.id)}"><span class="q">×${x.q}</span><span><b>${esc(vName(c.id,x.v,e))}${x.g?` · <span class="gb" style="--c:${GCOL[x.g.co]}">${esc(gTxt(x.g))}</span>`:''}</b><small>${esc([x.p!=null?(x.g?.how==='f'?`Revient à ${eur(gCost(x))}`:`Acheté ${eur(x.p)}`)+(x.d?` le ${fdate(x.d)}`:''):x.src==='b'?'Ouverte dans un booster':x.d?`Depuis le ${fdate(x.d)}`:''].filter(Boolean).join(''))}${rgOf(x.rg)?`<br>${esc(rgOf(x.rg).name)}`:''}${x.note?` · « ${esc(x.note.slice(0,40))} »`:''}</small></span><span class="chev">${ICX.chev}</span></button>`;
 const free=['n','h','r'].map(v=>({v,q:(e[v]||0)-L.filter(x=>x.v===v).reduce((a,x)=>a+x.q,0)})).filter(o=>o.q>0);
 sheet(`<h2>Mes exemplaires</h2><p class="hint" style="margin:-4px 0 4px">${esc(t?.name||c.name)}${t?.setName?' · '+esc(t.setName):''} · n° ${esc(t?.lid||c.lid||'')}</p>
 <div class="exs">${L.map(row).join('')}${free.map(o=>`<button class="exi" data-act="exedit" data-v="${o.v}"><span class="q">×${o.q}</span><span><b>${esc(vName(c.id,o.v,e))}</b><small>Sans détail · touche pour ajouter prix, rangement, gradation…</small></span><span class="chev">${ICX.chev}</span></button>`).join('')}</div>
 <div class="ex2"><button class="btn" data-act="exbuy">${ICX.bag}J’ai acheté</button><button class="btn alt" data-act="exsell">${ICX.out}J’ai vendu</button></div>
 <p class="hint">Touche un exemplaire pour modifier son prix, son rangement, sa gradation ou sa note.</p>`)}

/* ---------- formulaire achat / modification d'un exemplaire ---------- */
let EXF=null;
function exForm(mode,o){const c=curCard();if(!c)return;const e=S.cards[c.id]||{},t=DET[c.id],has=t?.has||{n:true,h:true,r:true};
 const x=o?.x?XL('ex').find(y=>y.id===o.x):null;
 EXF={mode,cid:c.id,x:x?.id||null,more:false,vals:x?{q:x.q,v:x.v,p:x.p??'',d:x.d||'',rg:x.rg||'',gon:!!x.g,co:x.g?.co||'PSA',n:x.g?.n||'10',cert:x.g?.cert||'',how:x.g?.how||'a',gc:x.g?.gc??'',note:x.note||''}
  :{q:o?.v?((e[o.v]||0)-exOf(c.id).filter(y=>y.v===o.v).reduce((a,y)=>a+y.q,0)):1,v:o?.v||(has.n?'n':has.h?'h':'r'),p:'',d:mode==='buy'?ymd():'',rg:'',gon:false,co:'PSA',n:'10',cert:'',how:'a',gc:'',note:''},
  free:!!o?.v,has};EXF.maxq=+EXF.vals.q||1;
 exDraw()}
function exRead(){const f=$('#exf');if(!f||!EXF)return;const d=Object.fromEntries(new FormData(f));for(const k of['q','p','d','cert','gc','note'])if(k in d)EXF.vals[k]=d[k]}
function exDraw(){const F=EXF,v=F.vals,c=curCard(),e=S.cards[F.cid]||{},t=DET[F.cid],buy=F.mode==='buy',edit=!buy;
 const chips=(name,list,cur,extra)=>`<div class="xchs">${list.map(([val,lab])=>`<button type="button" class="xch" data-act="exset" data-k="${name}" data-val="${esc(val)}" aria-pressed="${String(cur)===String(val)}">${esc(lab)}</button>`).join('')}${extra||''}</div>`;
 const notes=[...GN1,...(F.more?[...(GSPEC[v.co]||[]),...GN2]:[])];if(!notes.includes(v.n))notes.unshift(v.n);
 const vers=['n','h','r'].filter(k=>F.has[k]);
 const priceRow=!v.gon?`<div class="row2">${buy?`<label class="fl"><span>Quantité</span><input class="sel" name="q" type="number" min="1" inputmode="numeric" value="${esc(v.q)}"></label>`:''}<label class="fl"><span>Prix d’achat${buy?' (par carte)':''}</span><input class="sel" name="p" type="number" min="0" step="0.01" inputmode="decimal" placeholder="facultatif" value="${esc(v.p)}"></label>${edit?`<label class="fl"><span>Date</span><input class="sel" name="d" type="date" value="${esc(v.d)}"></label>`:''}</div>${buy?`<label class="fl"><span>Date</span><input class="sel" name="d" type="date" value="${esc(v.d)}"></label>`:''}`
  :`${buy?`<input type="hidden" name="q" value="1">`:''}<div class="fl"><span>Comment l’as-tu obtenue ?</span><div class="seg">${[['a','Achetée déjà gradée'],['f','Je l’ai fait grader']].map(([k,l])=>`<button type="button" data-act="exset" data-k="how" data-val="${k}" aria-pressed="${v.how===k}">${l}</button>`).join('')}</div></div>
  ${v.how==='a'?`<div class="row2"><label class="fl"><span>Prix d’achat</span><input class="sel" name="p" type="number" min="0" step="0.01" inputmode="decimal" placeholder="facultatif" value="${esc(v.p)}"></label><label class="fl"><span>Date d’achat</span><input class="sel" name="d" type="date" value="${esc(v.d)}"></label></div>`
  :`<div class="row2"><label class="fl"><span>Prix d’achat de la carte</span><input class="sel" name="p" type="number" min="0" step="0.01" inputmode="decimal" placeholder="facultatif" value="${esc(v.p)}"></label><label class="fl"><span>Coût de la gradation</span><input class="sel" name="gc" type="number" min="0" step="0.01" inputmode="decimal" placeholder="envoi compris" value="${esc(v.gc)}"></label></div><p class="hint" id="extot"></p><label class="fl"><span>Date</span><input class="sel" name="d" type="date" value="${esc(v.d)}"></label>`}`;
 sheet(`<h2>${buy?'J’ai acheté cette carte':'Exemplaire'}</h2><p class="hint" style="margin:-4px 0 4px">${esc(t?.name||c?.name||e.name||'')} · n° ${esc(t?.lid||c?.lid||e.lid||'')}${edit?` · ${esc(vName(F.cid,v.v,e))} · ×${v.q}`:''}</p>
 <form id="exf" class="exform">
 ${buy&&vers.length>1?`<div class="fl"><span>Version</span><div class="seg">${vers.map(k=>`<button type="button" data-act="exset" data-k="v" data-val="${k}" aria-pressed="${v.v===k}">${esc(vName(F.cid,k,e))}</button>`).join('')}</div></div>`:''}
 ${edit&&F.free?`<label class="fl"><span>Combien de ces cartes ?</span><input class="sel" name="q" type="number" min="1" max="${esc(v.q)}" inputmode="numeric" value="${esc(v.q)}"></label>`:''}
 <button type="button" class="tog xtog" data-act="exset" data-k="gon" data-val="${v.gon?'':'1'}" aria-pressed="${v.gon}">Carte gradée<i></i></button>
 ${v.gon?`<div class="grd"><div class="fl"><span>Société</span>${chips('co',GCO.map(([k])=>[k,k]),v.co)}</div>
  <div class="fl"><span>Note</span>${chips('n',notes.map(n=>[n,n]),v.n,F.more?'':`<button type="button" class="xch" data-act="exmore" aria-label="Autres notes">…</button>`)}</div>
  <label class="fl"><span>N° de certificat (facultatif)</span><input class="sel" name="cert" inputmode="numeric" placeholder="ex. 84512367" value="${esc(v.cert)}"></label>
  <p class="hint">La valeur reste celle de la carte non gradée.</p></div>`:''}
 ${priceRow}
 <div class="fl"><span>Rangement</span><div class="xchs">${rgList().map(r=>`<button type="button" class="xch" data-act="exset" data-k="rg" data-val="${esc(r.id)}" aria-pressed="${v.rg===r.id}"><i class="dot" style="background:${r.col}"></i>${esc(r.name)}</button>`).join('')}<button type="button" class="xch add" data-act="exrgnew">+ Nouveau</button></div></div>
 <label class="fl"><span>Note</span><textarea class="sel" name="note" placeholder="Où tu l’as trouvée, son état…">${esc(v.note)}</textarea></label>
 <button class="btn xbig" type="submit">${buy?'Ajouter à ma collection':'Enregistrer'}</button>
 ${edit&&F.x?`<button type="button" class="btn alt" data-act="exforget" data-x="${esc(F.x)}">Effacer les détails de cet exemplaire</button>`:''}
 </form>`);
 const tot=()=>{const el=$('#extot');if(!el)return;const f=$('#exf'),p=numIn(f.p?.value),g=numIn(f.gc?.value);el.innerHTML=p!=null||g!=null?`Coût total : <b>${eur((p||0)+(g||0))}</b> (carte + envoi et gradation)`:''};
 $('#exf')?.addEventListener('input',tot);tot()}
function exSet(k,val){if(!EXF)return;exRead();if(k==='gon')EXF.vals.gon=!!val;else EXF.vals[k]=k==='rg'&&EXF.vals.rg===val?'':val;if(k==='co')EXF.more=EXF.more||!GN1.includes(EXF.vals.n);exDraw()}
function exRgNew(){exRead();const n=prompt('Nom du rangement (ex. Classeur rouge, Boîte à doubles)');if(!n||!n.trim())return;const r=rgAdd(n.trim());EXF.vals.rg=r.id;exDraw()}
function rgAdd(name){const L=XL('rgs'),r={id:uid(),name:name.slice(0,40),col:RGCOL[L.filter(x=>!x.del).length%RGCOL.length],u:Date.now()};L.push(r);save();return r}
function exSubmit(f){const F=EXF;if(!F)return;exRead();const v=F.vals,c=curCard(),now=Date.now();
 const g=v.gon?{co:v.co,n:v.n,cert:String(v.cert||'').trim()||undefined,how:v.how,gc:v.how==='f'?numIn(v.gc):undefined}:null;
 const p=numIn(v.p),d=v.d||'',note=String(v.note||'').trim();
 if(F.mode==='buy'){const q=Math.max(1,parseInt(v.q)||1),e=entry(c),t=DET[c.id];e[v.v]=(e[v.v]||0)+q;e.u=now;if(t)snap(t);
  const x={id:uid(),cid:c.id,v:v.v,q,p,d,rg:v.rg||undefined,g:g||undefined,note:note||undefined,u:now};XL('ex').push(x);
  XL('led').push({id:uid(),t:'a',k:'c',cid:c.id,name:e.name||c.name,img:e.img||c.img||'',lid:e.lid||c.lid||'',tcg:tcgOf(c.id,e),v:v.v,q,p:gCost(x),d:d||ymd(),rg:x.rg,g:x.g,note:x.note,xid:x.id,u:now});
  toast(q>1?`${q} cartes ajoutées.`:'Carte ajoutée.')}
 else{const e=S.cards[F.cid];let x=F.x&&XL('ex').find(y=>y.id===F.x);
  if(!x){x={id:uid(),cid:F.cid,v:v.v,q:Math.max(1,Math.min(parseInt(v.q)||1,F.maxq||1))};XL('ex').push(x)}
  Object.assign(x,{p,d,rg:v.rg||undefined,g:g||undefined,note:note||undefined,u:now});
  const L=XL('led').find(l=>!l.del&&l.t==='a'&&l.xid===x.id);
  if(L)Object.assign(L,{p:gCost(x),d:d||L.d,rg:x.rg,g:x.g,note:x.note,q:L.q,u:now});
  else if(p!=null)XL('led').push({id:uid(),t:'a',k:'c',cid:F.cid,name:e?.name||'',img:e?.img||'',lid:e?.lid||'',tcg:tcgOf(F.cid,e),v:x.v,q:x.q,p:gCost(x),d:d||ymd(),rg:x.rg,g:x.g,note:x.note,xid:x.id,u:now});
  toast('Exemplaire enregistré.')}
 GIDX=null;EXF=null;save();closeSheet();if(M)drawModal()}
function exForget(xid){const x=XL('ex').find(y=>y.id===xid);if(!x)return;x.del=true;x.u=Date.now();GIDX=null;save();exList()}

/* ---------- vente / échange / don ---------- */
let SLF=null;
function sellForm(){const c=curCard();if(!c)return;exTrim(c.id);const e=S.cards[c.id]||{},L=exOf(c.id);
 const opts=[...L.map(x=>({key:x.id,x,v:x.v,q:x.q})),...['n','h','r'].map(v=>({key:'v:'+v,v,q:(e[v]||0)-L.filter(x=>x.v===v).reduce((a,x)=>a+x.q,0)})).filter(o=>o.q>0)];
 if(!opts.length){toast('Tu n’as pas cette carte.');return}
 SLF={cid:c.id,opts,sel:opts[0].key,mode:'v',vals:{q:1,p:'',d:ymd(),note:''}};slDraw()}
function slRead(){const f=$('#slf');if(!f||!SLF)return;Object.assign(SLF.vals,Object.fromEntries(new FormData(f)))}
function slDraw(){const F=SLF,e=S.cards[F.cid]||{},o=F.opts.find(x=>x.key===F.sel)||F.opts[0],c=curCard();
 const base=o.x?gCost(o.x):null;
 sheet(`<h2>Vendue, échangée ou donnée</h2><p class="hint" style="margin:-4px 0 4px">${esc(e.name||c?.name||'')} · n° ${esc(e.lid||c?.lid||'')}</p>
 <form id="slf" class="exform">
 <div class="fl"><span>Quel exemplaire ?</span><div class="exs">${F.opts.map(p=>`<button type="button" class="exi${p.key===F.sel?' on':''}" data-act="slpick" data-k="${esc(p.key)}"><span class="q">×${p.q}</span><span><b>${esc(vName(F.cid,p.v,e))}${p.x?.g?` · <span class="gb" style="--c:${GCOL[p.x.g.co]}">${esc(gTxt(p.x.g))}</span>`:''}</b><small>${esc([p.x?.p!=null?'Acheté '+eur(gCost(p.x)):'Sans prix d’achat',rgOf(p.x?.rg)?.name].filter(Boolean).join(' · '))}</small></span><span></span></button>`).join('')}</div></div>
 <div class="seg">${[['v','Vendue'],['e','Échangée'],['d','Donnée']].map(([k,l])=>`<button type="button" data-act="slmode" data-k="${k}" aria-pressed="${F.mode===k}">${l}</button>`).join('')}</div>
 <div class="row2">${o.q>1?`<label class="fl"><span>Combien ?</span><input class="sel" name="q" type="number" min="1" max="${o.q}" inputmode="numeric" value="${esc(Math.min(+F.vals.q||1,o.q))}"></label>`:''}${F.mode==='v'?`<label class="fl"><span>Prix de vente${o.q>1?' (par carte)':''}</span><input class="sel" name="p" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(F.vals.p)}"></label>`:''}<label class="fl"><span>Date</span><input class="sel" name="d" type="date" value="${esc(F.vals.d)}"></label></div>
 ${F.mode==='v'?`<p class="hint" id="slpv" style="font-size:14px"></p>`:''}
 <label class="fl"><span>Note</span><textarea class="sel" name="note" placeholder="${F.mode==='v'?'À qui, où…':F.mode==='e'?'Contre quoi, avec qui…':'À qui…'}">${esc(F.vals.note)}</textarea></label>
 <button class="btn xbig" type="submit">Retirer de ma collection</button></form>`);
 const pv=()=>{const el=$('#slpv');if(!el)return;const p=numIn($('#slf [name=p]')?.value);el.innerHTML=p!=null&&base!=null?`Plus-value : <b class="${p-base>=0?'up':'dn'}">${p-base>=0?'+':''}${eur(p-base)}</b> par rapport à ton prix d’achat.`:base==null&&p!=null?'Pas de prix d’achat pour cet exemplaire : pas de plus-value calculée.':''};
 $('#slf')?.addEventListener('input',pv);pv()}
function slSubmit(){const F=SLF;if(!F)return;slRead();const o=F.opts.find(x=>x.key===F.sel)||F.opts[0],e=S.cards[F.cid],now=Date.now();if(!e)return;
 const q=Math.max(1,Math.min(o.q,parseInt(F.vals.q)||1)),p=F.mode==='v'?numIn(F.vals.p):null;
 e[o.v]=Math.max(0,(e[o.v]||0)-q);e.u=now;
 if(o.x){o.x.q-=q;if(o.x.q<=0)o.x.del=true;o.x.u=now}
 XL('led').push({id:uid(),t:'v',k:'c',cid:F.cid,name:e.name||'',img:e.img||'',lid:e.lid||'',tcg:tcgOf(F.cid,e),v:o.v,q,p,bp:o.x?gCost(o.x):null,mode:F.mode,d:F.vals.d||ymd(),g:o.x?.g,rg:o.x?.rg,note:String(F.vals.note||'').trim()||undefined,u:now});
 GIDX=null;SLF=null;save();closeSheet();if(M)drawModal();toast({v:'Vente enregistrée.',e:'Échange enregistré.',d:'Don enregistré.'}[F.mode])}

/* ---------- boosters : achat (avec lot) et vente ---------- */
function packBuyHTML(v){const lot=v.lot==='1';
 return `<div class="full lotbox"><button type="button" class="tog xtog" data-act="lottog" aria-pressed="${lot}">Acheté dans un lot (bundle, ETB, display…)<i></i></button><input type="hidden" name="lot" value="${lot?'1':''}">
 ${lot?`<div class="row2"><label>Prix du lot (€)<input name="lp" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(v.lp??'')}"></label><label>Boosters dans le lot<input name="ln" type="number" min="1" inputmode="numeric" value="${esc(v.ln??'')}"></label></div><p class="hint" id="lotpu"></p>`
 :`<label>Prix payé (€ par booster)<input name="pp" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(v.pp??'')}" placeholder="facultatif"></label>`}
 <label>Date d’achat<input name="pd" type="date" value="${esc(v.pd||ymd())}"></label></div>`}
function lotHint(){const el=$('#lotpu');if(!el)return;const f=$('#packf'),p=numIn(f.lp?.value),n=parseInt(f.ln?.value);el.textContent=p!=null&&n>0?`Soit ${eur(p/n)} par booster.`:''}
function packLedger(s,q,d,name){const lot=d.lot==='1',lp=numIn(d.lp),ln=parseInt(d.ln)||0,pu=lot?(lp!=null&&ln>0?Math.round(lp/ln*100)/100:null):numIn(d.pp);
 if(pu==null&&!lot)return;
 XL('led').push({id:uid(),t:'a',k:'b',sid:s.id,name:'Booster · '+name,img:s.pimg||'',tcg:s.tcg,q,p:pu,d:d.pd||ymd(),lot:lot?{p:lp,n:ln}:undefined,u:Date.now()})}
function packSell(s){SLF={sid:s.id,mode:'v',vals:{q:1,p:'',d:ymd(),note:''}};psDraw()}
function psDraw(){const F=SLF,s=S.sealed.find(x=>x.id===F.sid);if(!s)return;
 sheet(`<h2>Booster vendu, échangé ou donné</h2><p class="hint" style="margin:-4px 0 4px">${esc(s.ext)} · ${s.qty} en stock</p>
 <form id="psf" class="exform"><div class="seg">${[['v','Vendu'],['e','Échangé'],['d','Donné']].map(([k,l])=>`<button type="button" data-act="psmode" data-k="${k}" aria-pressed="${F.mode===k}">${l}</button>`).join('')}</div>
 <div class="row2"><label class="fl"><span>Combien ?</span><input class="sel" name="q" type="number" min="1" max="${s.qty}" inputmode="numeric" value="${esc(F.vals.q)}"></label>${F.mode==='v'?`<label class="fl"><span>Prix (€ par booster)</span><input class="sel" name="p" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(F.vals.p)}"></label>`:''}</div>
 <label class="fl"><span>Date</span><input class="sel" name="d" type="date" value="${esc(F.vals.d)}"></label>
 <label class="fl"><span>Note</span><textarea class="sel" name="note" placeholder="À qui, où…">${esc(F.vals.note)}</textarea></label>
 <button class="btn xbig" type="submit">Retirer de mes boosters</button></form>`)}
function psSubmit(){const F=SLF,s=S.sealed.find(x=>x.id===F?.sid);if(!s)return;Object.assign(F.vals,Object.fromEntries(new FormData($('#psf'))));
 const q=Math.max(1,Math.min(s.qty,parseInt(F.vals.q)||1)),now=Date.now(),A=XL('led').filter(l=>!l.del&&l.t==='a'&&l.k==='b'&&l.sid===s.id&&l.p!=null),aq=A.reduce((a,l)=>a+l.q,0);
 XL('led').push({id:uid(),t:'v',k:'b',sid:s.id,name:'Booster · '+s.ext,img:s.pimg||'',tcg:s.tcg,q,p:F.mode==='v'?numIn(F.vals.p):null,bp:aq?Math.round(A.reduce((a,l)=>a+l.p*l.q,0)/aq*100)/100:null,mode:F.mode,d:F.vals.d||ymd(),note:String(F.vals.note||'').trim()||undefined,u:now});
 s.qty-=q;if(s.qty<=0){s.qty=0;s.del=true}s.u=now;SLF=null;save();closeSheet();render();toast('Enregistré.')}

/* ---------- page « Achats et ventes » ---------- */
let AVT='a',AVQ='';
function ledStats(){const L=XL('led').filter(l=>!l.del),A=L.filter(l=>l.t==='a'),V=L.filter(l=>l.t==='v');
 const spent=A.reduce((a,l)=>a+(l.p!=null?l.p*l.q:0),0);
 // valeur actuelle de ce qui a été acheté et qu'on a encore (cartes gradées exclues : leur cote n'est pas suivie)
 let cur=0,cost=0;
 for(const x of XL('ex'))if(!x.del&&x.q>0&&x.p!=null&&!x.g){const pz=vPrice(S.cards[x.cid],x.v);if(pz!=null){cur+=pz*x.q;cost+=x.p*x.q}}
 const bs={};for(const l of A)if(l.k==='b'&&l.p!=null){const b=bs[l.sid]||(bs[l.sid]={q:0,c:0});b.q+=l.q;b.c+=l.p*l.q}
 for(const[sid,b]of Object.entries(bs)){const s=S.sealed.find(x=>x.id===sid&&!x.del);if(!s||s.cur==null)continue;const h=Math.min(s.qty,b.q);cur+=s.cur*h;cost+=b.c/b.q*h}
 const sold=V.filter(l=>l.mode==='v'&&l.p!=null),gain=sold.filter(l=>l.bp!=null).reduce((a,l)=>a+(l.p-l.bp)*l.q,0);
 return {spent,cur,lat:cur-cost,gain,sold:sold.reduce((a,l)=>a+l.p*l.q,0),nv:V.length,ne:V.filter(l=>l.mode==='e').length,nd:V.filter(l=>l.mode==='d').length}}
function vAchats(){title('Achats et ventes');const st=ledStats(),sg=v=>`${v>=0?'+':''}${eur(v)}`;
 app.innerHTML=`<div class="view scroll avw">
 <div class="seg">${[['a','Achats'],['v','Ventes']].map(([k,l])=>`<button data-act="avt" data-k="${k}" aria-pressed="${AVT===k}">${l}</button>`).join('')}</div>
 <input type="search" class="sel" id="avq" placeholder="Rechercher une transaction…" value="${esc(AVQ)}" autocomplete="off">
 <div class="av-t">${AVT==='a'?`<div class="k"><span>Dépensé</span><b>${eur(st.spent)}</b></div><div class="k"><span>Valeur actuelle</span><b>${eur(st.cur)}</b></div><div class="k"><span>Plus-value latente</span><b class="${st.lat>=0?'up':'dn'}">${sg(st.lat)}</b></div><div class="k"><span>Plus-value réalisée</span><b class="${st.gain>=0?'up':'dn'}">${sg(st.gain)}</b></div>`
  :`<div class="k"><span>Vendu</span><b>${eur(st.sold)}</b></div><div class="k"><span>Plus-value réalisée</span><b class="${st.gain>=0?'up':'dn'}">${sg(st.gain)}</b></div><div class="k"><span>Échanges</span><b>${st.ne}</b></div><div class="k"><span>Dons</span><b>${st.nd}</b></div>`}</div>
 <div id="avl" class="avl"></div>
 <p class="hint">${AVT==='a'?'La valeur actuelle et la plus-value latente ne comptent pas les cartes gradées : leur plus-value se calcule quand tu les vends.':'La plus-value compte les ventes dont tu as noté le prix d’achat.'}</p></div>`;
 avList();$('#avq').addEventListener('input',e=>{AVQ=e.target.value;avList()})}
function avRow(l){const e=l.k==='c'?S.cards[l.cid]:null,s=l.k==='b'?S.sealed.find(x=>x.id===l.sid):null;
 const img=l.k==='c'?cImg(l.cid,l.img,'low'):(s?.img||l.img||'');
 const sub=[sdate(l.d),l.t==='v'?{v:'vendue',e:'échangée',d:'donnée'}[l.mode]:'',l.lot?`lot de ${l.lot.n} à ${eur(l.lot.p)}`:'',rgOf(l.rg)?.name].filter(Boolean).join(' · ');
 let right=l.p!=null?eur(l.p*l.q):'—',small='';
 if(l.t==='a'&&l.k==='c'){const x=XL('ex').find(y=>y.id===l.xid&&!y.del&&y.q>0),pz=vPrice(e,l.v);if(x&&!x.g&&pz!=null&&l.p!=null)small=`<small class="${pz>=l.p?'up':'dn'}">vaut ${eur(pz*l.q)}</small>`;else if(x?.g)small='<small>gradée</small>'}
 if(l.t==='v'&&l.mode==='v'&&l.p!=null&&l.bp!=null){const g=(l.p-l.bp)*l.q;small=`<small class="${g>=0?'up':'dn'}">${g>=0?'+':''}${eur(g)}</small>`}
 if(l.t==='v'&&l.mode!=='v')right=l.mode==='e'?'Échange':'Don';
 return `<button class="hl" data-act="avopen" data-id="${esc(l.id)}">${img?`<img alt="" loading="lazy" src="${esc(img)}"${l.k==='b'?' class="pkimg"':''}>`:`<span class="noimg"></span>`}<span><b>${esc(l.name||'')}${l.q>1?` ×${l.q}`:''}${l.k==='c'&&l.v?` · ${esc(vName(l.cid,l.v,e))}`:''}${l.g?` <span class="gb" style="--c:${GCOL[l.g.co]}">${esc(gTxt(l.g))}</span>`:''}</b><small>${esc(sub)}</small></span><span class="r">${right}${small}</span></button>`}
function avList(){const box=$('#avl');if(!box)return;const q=norm(AVQ.trim());
 const L=XL('led').filter(l=>!l.del&&l.t===AVT).filter(l=>!q||norm([l.name,l.lid,l.note,rgOf(l.rg)?.name,gTxt(l.g),l.k==='c'?vName(l.cid,l.v,S.cards[l.cid]):'booster',{v:'vendue',e:'échangée',d:'donnée'}[l.mode]||'',fdate(l.d)].join(' ')).includes(q)).sort((a,b)=>(b.d||'').localeCompare(a.d||'')||(b.u||0)-(a.u||0));
 if(!L.length){box.innerHTML=`<p class="note" style="text-align:center;margin:20px 0">${q?'Aucune transaction ne correspond.':AVT==='a'?'Aucun achat pour l’instant. Sur la fiche d’une carte, touche « J’ai acheté ».':'Aucune vente pour l’instant. Sur la fiche d’une carte, touche « J’ai vendu ».'}</p>`;return}
 let out='',m='';for(const l of L){const mm=(l.d||'').slice(0,7);if(mm!==m){m=mm;out+=`<div class="ghd">${esc(parseYmd(mm+'-01').toLocaleDateString('fr-FR',{month:'long',year:'numeric'}))}</div>`}out+=avRow(l)}box.innerHTML=out}
function avOpen(id){const l=XL('led').find(x=>x.id===id);if(!l)return;
 sheet(`<h2>${l.t==='a'?'Achat':{v:'Vente',e:'Échange',d:'Don'}[l.mode]}</h2><div class="exs">${avRow(l).replace('<button class="hl" data-act="avopen"','<div class="hl"').replace(/<\/button>$/,'</div>')}</div>
 ${l.note?`<p style="margin:0">« ${esc(l.note)} »</p>`:''}${l.g?.cert?`<p class="hint">Certificat ${esc(l.g.co)} n° ${esc(l.g.cert)}</p>`:''}
 ${l.k==='c'?`<button class="btn alt" data-act="avcard" data-id="${esc(l.cid)}">Voir la carte</button>`:''}
 <button class="btn alt" data-act="avdel" data-id="${esc(l.id)}">Supprimer de l’historique</button><p class="hint">Supprimer la transaction ne change pas ta collection.</p>`)}
function avDel(el){const id=el.dataset.id;if(el.dataset.sure!=='1'){el.dataset.sure='1';el.textContent='Touche encore pour confirmer';setTimeout(()=>{if(el.isConnected){el.dataset.sure='';el.textContent='Supprimer de l’historique'}},3500);return}
 const l=XL('led').find(x=>x.id===id);if(l){l.del=true;l.u=Date.now();save()}closeSheet();render();toast('Transaction supprimée.')}
function dashAvHTML(){if(FRIEND)return '';const L=XL('led').filter(l=>!l.del),st=ledStats();
 return `<button class="exl avd" data-go="achats"><span class="ic">${ICX.swap}</span><span><b>Achats et ventes</b><small>${L.length?`${eur(st.spent)} dépensés · plus-value réalisée ${st.gain>=0?'+':''}${eur(st.gain)}`:'Note tes achats et tes ventes pour suivre ce que ta collection te coûte et te rapporte.'}</small></span><span class="chev">${ICX.chev}</span></button>`}

/* ---------- rangements ---------- */
function rgCount(id){return XL('ex').filter(x=>!x.del&&x.q>0&&x.rg===id).reduce((a,x)=>a+x.q,0)}
function rgPage(){title('Rangements');
 app.innerHTML=`<div class="view scroll reg rgw">
 <p class="hint" style="font-size:14.5px">Pour retrouver tes cartes physiques : indique où chacune est rangée (classeur, boîte…). Crée tes rangements une fois, puis choisis-les d’un toucher quand tu ajoutes une carte.</p>
 ${rgList().length?`<div class="grp">${rgList().map(r=>{const n=rgCount(r.id);return `<button class="rgl" data-act="rgopen" data-id="${esc(r.id)}"><span class="dot" style="background:${r.col}"></span><b>${esc(r.name)}</b><small>${n} carte${n>1?'s':''}</small></button>`}).join('')}</div>`:''}
 <form id="rgf" class="rgadd"><input class="sel" name="name" placeholder="Nouveau rangement" maxlength="40" required><button class="btn" type="submit">Ajouter</button></form>
 <p class="hint">Touche un rangement pour le renommer ou voir ses cartes.</p></div>`}
function rgOpen(id){const r=rgOf(id);if(!r)return;const L=XL('ex').filter(x=>!x.del&&x.q>0&&x.rg===id);
 sheet(`<h2>${esc(r.name)}</h2><form id="rgef" class="exform" data-id="${esc(id)}"><label class="fl"><span>Nom</span><input class="sel" name="name" maxlength="40" value="${esc(r.name)}" required></label>
 <div class="fl"><span>Couleur</span><div class="xchs">${RGCOL.map(c=>`<button type="button" class="xch dotc" data-act="rgcol" data-id="${esc(id)}" data-val="${c}" aria-pressed="${r.col===c}" aria-label="Couleur"><i class="dot" style="background:${c}"></i></button>`).join('')}</div></div>
 <button class="btn" type="submit">Enregistrer</button></form>
 <div class="fl"><span>${L.length?'Cartes rangées ici':'Aucune carte rangée ici pour l’instant.'}</span><div class="exs">${L.map(x=>{const e=S.cards[x.cid]||{};return `<button class="hl" data-act="avcard" data-id="${esc(x.cid)}"><img alt="" loading="lazy" src="${esc(cImg(x.cid,e.img,'low'))}"><span><b>${esc(e.name||x.cid)}</b><small>${esc([e.setName,vName(x.cid,x.v,e),gTxt(x.g)].filter(Boolean).join(' · '))}</small></span><span class="r">×${x.q}</span></button>`}).join('')}</div></div>
 <button class="btn alt" data-act="rgdel" data-id="${esc(id)}">Supprimer ce rangement</button>`)}
function rgDel(el){if(el.dataset.sure!=='1'){el.dataset.sure='1';el.textContent='Touche encore pour confirmer (les cartes restent dans ta collection)';return}
 const r=rgOf(el.dataset.id);if(r){r.del=true;r.u=Date.now();for(const x of XL('ex'))if(x.rg===r.id){x.rg=undefined;x.u=Date.now()}save()}closeSheet();render()}

/* ---------- clics et formulaires ---------- */
document.addEventListener('click',ev=>{const el=ev.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
 const H={rmone:()=>rmOne(el.dataset.v,el.dataset.k),exlist:()=>exList(),exbuy:()=>exForm('buy'),exsell:()=>sellForm(),exedit:()=>exForm('edit',{x:el.dataset.x,v:el.dataset.v}),exset:()=>exSet(el.dataset.k,el.dataset.val),exmore:()=>{exRead();EXF.more=true;exDraw()},exrgnew:()=>exRgNew(),exforget:()=>exForget(el.dataset.x),
  slpick:()=>{slRead();SLF.sel=el.dataset.k;SLF.vals.q=1;slDraw()},slmode:()=>{slRead();SLF.mode=el.dataset.k;slDraw()},psmode:()=>{Object.assign(SLF.vals,Object.fromEntries(new FormData($('#psf'))));SLF.mode=el.dataset.k;psDraw()},
  lottog:()=>{const f=$('#packf');if(f&&SF){const h=f.querySelector('[name=lot]');h.value=h.value==='1'?'':'1';drawPackNew()}},
  sealsell:()=>{const s=S.sealed.find(x=>x.id===el.dataset.id);if(s)packSell(s)},
  avt:()=>{AVT=el.dataset.k;render()},avopen:()=>avOpen(el.dataset.id),avdel:()=>avDel(el),
  avcard:()=>{const id=el.dataset.id,e=S.cards[id]||{};closeSheet();openCard([{id,name:e.name||id,lid:e.lid,img:e.img}],0)},
  rgopen:()=>rgOpen(el.dataset.id),rgdel:()=>rgDel(el),rgcol:()=>{const r=rgOf(el.dataset.id);if(r){r.col=el.dataset.val;r.u=Date.now();save();rgOpen(r.id);render()}}};
 if(H[a]){ev.stopImmediatePropagation();ev.preventDefault();H[a]()}},true);
document.addEventListener('submit',ev=>{const f=ev.target,H={exf:()=>exSubmit(f),slf:()=>slSubmit(),psf:()=>psSubmit(),
  rgf:()=>{const n=new FormData(f).get('name')?.trim();if(n){rgAdd(n);render()}},
  rgef:()=>{const r=rgOf(f.dataset.id),n=new FormData(f).get('name')?.trim();if(r&&n){r.name=n.slice(0,40);r.u=Date.now();save();closeSheet();render()}}};
 if(H[f.id]){ev.preventDefault();ev.stopImmediatePropagation();H[f.id]()}},true);
document.addEventListener('input',ev=>{if(ev.target.closest('#packf'))lotHint()});
