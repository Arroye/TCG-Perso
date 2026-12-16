/* Nouvel accueil (essai) : activé seulement sur le compte qui ouvre #nouvel-accueil (réglage S.ui.home2, synchronisé avec le compte).
   Ouvrir à nouveau #nouvel-accueil le désactive. Les autres utilisateurs gardent l'accueil actuel. */
const H2COL={pokemon:'#c8372d',onepiece:'#4a4440',naruto:'#e0892b',riftbound:'#7a5aa6'};
let H2PACKS=null;/* boosters tirés au hasard une fois par ouverture de l'appli */
function h2Packs(){const seen=new Set(),U=S.sealed.filter(x=>!x.del&&x.qty>0).filter(x=>{const k=packKey(x)||x.tcg+':'+(x.sid||x.ext||x.name);if(seen.has(k))return false;seen.add(k);return true});
 const ids=U.map(x=>x.id??x);if(!H2PACKS||H2PACKS.some(i=>!ids.includes(i))||H2PACKS.length<Math.min(3,U.length)){
  for(let i=U.length-1;i>0;i--){const r=Math.floor(Math.random()*(i+1));[U[i],U[r]]=[U[r],U[i]]}H2PACKS=U.slice(0,3).map(x=>x.id??x)}
 return H2PACKS.map(i=>U.find(x=>(x.id??x)===i)).filter(Boolean)}
function h2Spark(H){if(H.length<2)return '';const V=H.map(x=>x[1]),mn=Math.min(...V),mx=Math.max(...V),pts=V.map((v,i)=>[i*200/(V.length-1),56-(v-mn)/((mx-mn)||1)*48]);
 const p=pts.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' '),e=pts.at(-1);
 return `<svg class="sk" viewBox="0 0 206 62" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="h2g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8322a" stop-opacity=".22"/><stop offset="1" stop-color="#b8322a" stop-opacity="0"/></linearGradient></defs><path d="${p} L200 62 L0 62Z" fill="url(#h2g)"/><path d="${p}" fill="none" stroke="#b8322a" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round"/><circle cx="${e[0]}" cy="${e[1]}" r="4" fill="#b8322a"/></svg>`}
function vHome2(){cutOldLogos();
 title('Classeur TCG');tools(TB.discord+TB.dash);const T=totals();recordTotals(T);
 const per={};for(const[id,e]of owned()){const t=tcgOf(id,e);per[t]=(per[t]||0)+1}
 const H=(S.hist?.cv||[]).slice(-30),lim=ymd(new Date(Date.now()-7*864e5));let o=null;for(const[d,x]of S.hist?.cv||[]){if(d<=lim)o=x}
 const pc=o&&T.cv?(T.cv/o-1)*100:null,hid=!!S.ui?.h2hide;
 const eu=v=>eur(v).replace(/,\d\d\s?€/,' €');
 const eye=`<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>${hid?'<path d="M4 4l16 16"/>':''}</svg>`;
 const ic={search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  swap:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15l-4-4M20 16H5l4 4"/></svg>',
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  euro:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M17.5 6.5A7 7 0 1 0 17.5 17.5M4 10.5h9M4 13.5h9"/></svg>'};
 const gift='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="8" width="17" height="12" rx="1.5"/><path d="M3.5 12h17M12 8v12M12 8S10 3.5 7.5 5 9 8 12 8zM12 8s2-4.5 4.5-3S15 8 12 8z"/></svg>';
 const tile=k=>{const c=per[k]||0,v=totals(k).cv;
  return `<button class="panel h2t" data-go="${k==='pokemon'?'pokemon':'tcg-'+k}" style="--c:${H2COL[k]}" data-k="${k}" aria-label="${esc(TCG[k].n)}"><span class="br"></span><span class="co"></span><span class="lg">${tcgIc(k)}</span><span class="tx"><b>${esc(TCG[k].n.replace(' Mythos',''))}</b><small>${c?`${c} carte${c>1?'s':''}`:'Ouvrir'}</small>${v&&!hid?`<small class="v">${eu(v)}</small>`:''}</span><span class="ch">${I.chev}</span></button>`};
 const P=h2Packs();
 app.innerHTML=`<div class="view home h2">
  <div class="h2sp"></div>
  <div class="panel h2val" data-go="tableau"><div><div class="k">Valeur totale <button class="h2eye" data-act="h2eye" aria-label="${hid?'Afficher':'Masquer'} la valeur">${eye}</button></div><div class="v">${hid?'•••••• €':eur(T.cv)}</div>${pc!=null&&!hid?`<div class="p ${pc<0?'dn':''}">${pc<0?'▼':'▲'} ${pc>=0?'+':''}${pc.toFixed(1).replace('.',',')} % <small>(7j)</small></div>`:''}</div>${h2Spark(H)}</div>
  <div class="h2h"><h3>Mes collections</h3><i></i></div>
  <div class="h2g n${myTcgs().length}">${myTcgs().map(tile).join('')}</div>
  <div class="h2q">${[['search','Rechercher','recherche'],['swap','Échanger','amis'],['cal','Sorties','journal'],['euro','Achats','achats']].map(([i,t,g])=>`<button data-go="${g}"><span class="panel o">${ic[i]}</span>${t}</button>`).join('')}</div>
  <div class="h2h"><h3>Mes boosters</h3><i></i><button data-go="boosters">Tout voir ›</button></div>
  <button class="h2b" data-go="boosters" aria-label="Mes boosters">${P.length?`<span class="fan n${P.length}">${P.map(x=>`<span>${packArt(x)}</span>`).join('')}</span>`:`<span class="vide">${ART.booster}<small>Ajoute tes boosters</small></span>`}<span class="panel chip">${gift}${T.sq} en stock${T.sc&&!hid?`<small>${eur(T.sc)}</small>`:''}</span></button>
 </div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="h2eye"]');if(!b)return;e.stopPropagation();e.preventDefault();S.ui=S.ui||{};S.ui.h2hide=!S.ui.h2hide;save(true);vHome2()},true);
/* 5 touchers rapides sur « Version » (page Plus) : active ou désactive le nouvel accueil sur ce compte */
let H2TAP=[];document.addEventListener('click',e=>{if(!e.target.closest('[data-vtap]'))return;const t=Date.now();H2TAP=H2TAP.filter(x=>t-x<2500);H2TAP.push(t);if(H2TAP.length>=5){H2TAP=[];go('nouvel-accueil')}});
