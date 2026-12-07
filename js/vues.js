/* Classeur TCG — vues */
/* ---------- pagination « une page = un écran » ---------- */
const PAGE={};
function pager(el,key,items,cell,o){
 // o: {mode:'card'|'tile'|'row', minW, ratio, extra, gap}
 el.innerHTML=`<div class="pager"><div class="pgv"></div><div class="pgn"><button data-pg="-1" aria-label="Page précédente">${I.prev}</button><span></span><button data-pg="1" aria-label="Page suivante">${I.next}</button></div></div>`;
 const box=el.firstChild,v=box.firstChild,nav=box.lastChild,g=o.gap??8,bp=o.mode==='card'?16:0;if(bp)v.classList.add('binder');
 let per=1,pages=1;
 const draw=()=>{
  const W=v.clientWidth-bp,H=v.clientHeight-bp;if(W<=0||H<=0)return;
  let cols,cw,ch,rows,spine=false;
  if(o.mode==='card'){ // classeur : 3 rangées, pages de 3x3 côte à côte
   ch=(H-2*g)/3;cw=(ch-o.extra)/o.ratio;cols=Math.floor((W+g)/(cw+g));
   if(cols<3){cols=3;cw=(W-2*g)/3;ch=cw*o.ratio+o.extra;rows=Math.max(1,Math.min(3,Math.floor((H+g)/(ch+g))));if(rows<3){ch=(H-(rows-1)*g)/rows;cw=Math.min(cw,(ch-o.extra)/o.ratio)}}else{rows=3;if(cols>=6){cols=cols>=9?9:6;spine=true;const nb=cols/3,tw=cols*cw+(nb-1)*30+(cols+nb-2)*g;if(tw>W){cw=(W-(nb-1)*30-(cols+nb-2)*g)/cols;ch=cw*o.ratio+o.extra}}else cols=3}
  }else if(o.mode==='row'){cols=Math.max(1,Math.floor((W+g)/(o.minW+g)));cw=(W-(cols-1)*g)/cols;ch=o.rowH;rows=Math.max(1,Math.floor((H+g)/(ch+g)))}
  else{cols=Math.max(2,Math.floor((W+g)/(o.minW+g)));cw=(W-(cols-1)*g)/cols;ch=Math.min(cw*o.ratio,o.maxH||1e9);rows=Math.max(1,Math.floor((H+g)/(ch+g)))}
  per=cols*rows;pages=Math.max(1,Math.ceil(items.length/per));
  let p=Math.min(PAGE[key]||0,pages-1);PAGE[key]=p;
  const slice=items.slice(p*per,p*per+per);
  const colsTpl=spine?Array.from({length:cols/3},()=>`repeat(3,${cw}px)`).join(' 30px '):`repeat(${cols},${cw}px)`;
  v.style.setProperty('--g',g+'px');v.style.gridTemplateColumns=colsTpl;v.style.gridAutoRows=ch+'px';
  v.innerHTML=slice.length?slice.map((it,i)=>{let h=cell(it,p*per+i);if(spine){const c=i%cols;const blk=Math.floor(c/3);const col=c+blk+1,row=Math.floor(i/cols)+1;h=h.replace(/^<(\w+)/,`<$1 style="grid-column:${col};grid-row:${row}"`)}return h}).join(''):`<p class="empty">${esc(o.empty||'Rien ici pour le moment.')}</p>`;
  if(!slice.length)v.style.gridTemplateColumns='1fr';
  nav.style.visibility=pages<2?'hidden':'';nav.querySelector('span').textContent=`Page ${p+1} / ${pages}`;
  nav.firstChild.disabled=p===0;nav.lastChild.disabled=p>=pages-1;
 };
 const go=d=>{const p=(PAGE[key]||0)+d;if(p<0||p>=pages)return;PAGE[key]=p;
  // page qui tourne : l'ancienne page pivote sur la reliure pendant que la nouvelle apparaît dessous
  let old=null;if(o.mode==='card'&&!RM()){box.querySelectorAll('.flip').forEach(x=>x.remove());old=v.cloneNode(true);old.classList.remove('under');old.classList.add('flip',d>0?'flipN':'flipP');Object.assign(old.style,{position:'absolute',top:v.offsetTop+'px',left:v.offsetLeft+'px',width:v.offsetWidth+'px',height:v.offsetHeight+'px'});old.insertAdjacentHTML('beforeend','<i class="fsh"></i>')}
  draw();if(old){box.appendChild(old);v.classList.remove('under');void v.offsetWidth;v.classList.add('under');old.addEventListener('animationend',()=>old.remove(),{once:true});setTimeout(()=>old.remove(),900)}};
 nav.addEventListener('click',e=>{const b=e.target.closest('[data-pg]');if(b)go(+b.dataset.pg)});
 let sx=0,sy=0;box.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 box.addEventListener('touchend',e=>{if(DRAGGED)return;const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)go(dx<0?1:-1)},{passive:true});
 const ro=new ResizeObserver(draw);ro.observe(v);
 PAGER={go,draw,ro};draw();
}
let PAGER=null;
document.addEventListener('keydown',e=>{if(!M&&SF&&$('#pkcar')&&!$('#sheetw').hidden&&!e.target.matches('input,select,textarea')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();SF.step?.(e.key==='ArrowRight'?1:-1);return}
 if(M||!$('#sheetw').hidden||!PAGER||e.target.matches('input,select'))return;if(e.key==='ArrowRight')PAGER.go(1);if(e.key==='ArrowLeft')PAGER.go(-1)});

/* ---------- routeur ---------- */
let route='';
function go(h){if(location.hash==='#'+h)render();else location.hash=h}
window.addEventListener('hashchange',()=>render());
function tools(html){$('#tools').innerHTML=html||''}
function title(t){$('#ttl').textContent=t;document.title=t==='Classeur TCG'?t:t+' · Classeur TCG'}
function render(){
 route=location.hash.slice(1)||'accueil';
 {const D=$('#dock');if(D&&!D.dataset.ok){D.dataset.ok=1;const L={accueil:['home','Accueil'],recherche:['search','Recherche'],souhaits:['heart','Souhaits'],amis:['users','Amis'],reglages:['gear','Réglages']};D.querySelectorAll('button').forEach(b=>{const[i,t]=L[b.dataset.tab];b.innerHTML=I[i]+'<span>'+t+'</span>'})}
  const top={ami:'amis',tableau:'accueil'}[decodeURIComponent(route).split('-')[0]]||decodeURIComponent(route).split('-')[0];D?.querySelectorAll('button').forEach(b=>{if(b.dataset.tab===top)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})}
 if(PAGER){PAGER.ro.disconnect();PAGER=null}
 friendBar();
 $('#back').hidden=route==='accueil'&&!FRIEND;$('#sync').hidden=false;tools('');
 const r=decodeURIComponent(route);
 if(r==='accueil')vHome();
 else if(r==='pokemon')vSeries();
 else if(r.startsWith('serie-'))vSerie(r.slice(6));
 else if(r.startsWith('ext-'))vExt(r.slice(4));
 else if(r.startsWith('set-'))vSet(r.slice(4));
 else if(r.startsWith('ouvrir-'))vOpen(r.slice(7));
 else if(r==='recherche')vSearch();
 else if(r==='boosters')vSealed();
 else if(r==='journal')vNews();
 else if(r==='souhaits')vWish();
 else if(r==='tableau')vDash();
 else if(r==='doubles')vDoubles();
 else if(r==='reglages')vSettings();
 else if(r==='amis')vFriends();
 else if(r.startsWith('ami-'))vFriend(r.slice(4));
 else if(r.startsWith('tcg-'))vXSets(r.slice(4));
 else if(/^x-[a-z]+-/.test(r)){const k=r.split('-')[1];vXSet(k,r.slice(3+k.length))}
 else vHome();
}
const TB={search:`<button class="ib" data-go="recherche" aria-label="Rechercher">${I.search}</button>`};

/* ---------- accueil ---------- */
/* sorties : celles saisies par Adrien + celles relevées chaque nuit (data/releases.json) */
let AUTOREL=LS.get('ctcg-rel',null);
async function loadRel(){if(AUTOREL&&Date.now()-AUTOREL.t<6*36e5)return;try{const d=await xget('releases.json');AUTOREL={t:Date.now(),list:d.list||[]};LS.set('ctcg-rel',AUTOREL);if(route==='accueil'||route==='journal')render()}catch(e){}}
function allRel(){const today=ymd(),gone=new Set(S.releases.filter(r=>r.del).map(r=>r.id)),mine=S.releases.filter(r=>!r.del),key=r=>{const c=/^((?:op|eb|prb|st|peb)-?\d+)/i.exec(r.name||'');return r.tcg+'|'+(c?c[1].toLowerCase().replace('-',''):norm(r.name).replace(/[^a-z0-9]/g,'').slice(0,18))};
 const seen=new Set(mine.map(key)),auto=(AUTOREL?.list||[]).filter(r=>!gone.has(r.id)&&!seen.has(key(r)));
 return mine.concat(auto).filter(r=>r.date>=today)}
function nextRel(){const today=ymd(),m={};for(const r of allRel().sort((a,b)=>a.date.localeCompare(b.date)))if(!m[r.tcg])m[r.tcg]=r;return Object.keys(TCG).map(k=>m[k]).filter(Boolean)}
const sdate=s=>fdate(s).replace(/ \d{4}$/,'');
function vHome(){cutOldLogos();
 title('Classeur TCG');const T=totals();recordTotals(T);
 const pk=owned().length,nx=nextRel();
 const per={};for(const[id,e]of owned()){const t=tcgOf(id,e);per[t]=(per[t]||0)+1}
 const hits=Object.values(S.cards).filter(alertHit).length+S.wpacks.filter(wpHit).length;
 const tile=k=>{const c=per[k]||0,n=c?`${c} carte${c>1?'s':''}`:'Ouvrir';
  return `<button class="tcg neon" data-k="${k}" style="${neonVars(k)}" data-go="${k==='pokemon'?'pokemon':'tcg-'+k}" aria-label="${esc(TCG[k].n)}"><span class="ic${hasLogo(k)?' pic':''}">${tcgIc(k)}</span><b>${esc(TCG[k].n)}</b><small>${n}</small></button>`};
 app.innerHTML=`<div class="view home">
  <div class="hgreet"><h2>${FRIEND?'Collection de '+esc(FRIEND.pseudo):'Mes collections'}</h2><span class="note">${T.n} carte${T.n>1?'s':''} · <b class="htot" data-go="tableau" role="button" title="Tableau de bord">${FRIEND?.hide?'valeur masquée':eur(T.cv)}</b></span></div>
  ${FRIEND?'':homeStrip()}
  <div class="tcgs">${Object.keys(TCG).map(tile).join('')}</div>
  ${hits&&!FRIEND?`<button class="alrt" data-go="souhaits">${I.bell}<span><b>${hits} souhait${hits>1?'s':''}</b> sous ton prix cible</span><span class="chev">${I.chev}</span></button>`:''}
  <button class="rel" data-go="journal"><span class="l"><span class="lab">Prochaines sorties</span><span>Tout voir ›</span></span>
   <span class="rch">${nx.length?nx.map(r=>`<span class="rc" title="${esc(TCG[r.tcg].n+' · '+r.name)}">${tcgIc(r.tcg)}${esc(sdate(r.date))}</span>`).join(''):'<span class="note">Aucune sortie annoncée.</span>'}</span></button>
  ${FRIEND?'':`<button class="bcase big" data-go="boosters"><span class="bhead"><span class="t"><b>Mes boosters</b><small>${T.sq} en stock${T.sc?' · '+eur(T.sc):''}</small></span><span class="chev">${I.chev}</span></span><span class="bfan">${(()=>{const L=S.sealed.filter(x=>!x.del).sort((a,b)=>(!!packKey(b)||!!b.img)-(!!packKey(a)||!!a.img)||(b.cur??0)*b.qty-(a.cur??0)*a.qty||b.qty-a.qty).slice(0,7);return L.length?`<span class="bstk" style="--n:${L.length}">${L.map((x,i)=>`<span style="--i:${i}">${packArt(x)}</span>`).join('')}</span>`:`<span class="bempty">${ART.booster}<small>Ajoute tes boosters</small></span>`})()}</span></button>`}

 </div>`;
}
/* néon des tuiles : les deux couleurs vives dominantes de l'image du jeu */
const NEONDEF={pokemon:['#ffcb05','#3b6fd8'],onepiece:['#e0252b','#f2b632'],naruto:['#f7931e','#2b3a8c'],riftbound:['#19c2c9','#c9a45a']};
let NEON=null;try{NEON=JSON.parse(localStorage.getItem('ctcg-neon')||'{}')}catch(e){NEON={}}
function neonVars(k){const src=S.logos[k]?.d||'',sig=src.length+':'+src.slice(-24),c=NEON[k]?.s===sig?NEON[k].c:NEONDEF[k]||['#38b28c','#6ab0ff'];
 if(src&&NEON[k]?.s!==sig)neonRead(k,src,sig);return `--n1:${c[0]};--n2:${c[1]}`}
function neonRead(k,src,sig){const im=new Image();im.onload=()=>{try{
 const N=48,cv=document.createElement('canvas');cv.width=cv.height=N;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,N,N);const d=x.getImageData(0,0,N,N).data;
 const B=Array.from({length:12},()=>({w:0,r:0,g:0,b:0}));
 for(let i=0;i<d.length;i+=4){if(d[i+3]<200)continue;const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,dl=mx-mn;if(dl<.18||l<.18||l>.88)continue;
  const sat=dl/(1-Math.abs(2*l-1));if(sat<.4)continue;let h=mx===r?((g-b)/dl)%6:mx===g?(b-r)/dl+2:(r-g)/dl+4;h=(h*60+360)%360;const o=B[Math.floor(h/30)%12],w=sat*dl;o.w+=w;o.r+=d[i]*w;o.g+=d[i+1]*w;o.b+=d[i+2]*w}
 const ord=B.map((o,i)=>({...o,i})).filter(o=>o.w>0).sort((a,b)=>b.w-a.w);if(!ord.length)return;
 const hx=o=>'#'+[o.r,o.g,o.b].map(v=>Math.round(v/o.w).toString(16).padStart(2,'0')).join('');
 const a=ord[0],b=ord.find(o=>Math.min(Math.abs(o.i-a.i),12-Math.abs(o.i-a.i))>=2&&o.w>a.w*.08)||a;
 NEON[k]={s:sig,c:[hx(a),hx(b)]};try{localStorage.setItem('ctcg-neon',JSON.stringify(NEON))}catch(e){}
 document.querySelectorAll(`.tcg.neon[data-k="${k}"]`).forEach(t=>{t.style.setProperty('--n1',NEON[k].c[0]);t.style.setProperty('--n2',NEON[k].c[1])})}catch(e){}};im.src=src}
/* bandeau de l'accueil : carte la plus chère, dernière ajoutée, valeur sur 30 jours */
function homeStrip(){
 const o=owned();if(!o.length)return '';
 const top=o.reduce((a,b)=>(b[1].pn||0)>(a[1].pn||0)?b:a),last=o.reduce((a,b)=>(b[1].u||0)>(a[1].u||0)?b:a);
 const d0=ymd(new Date(Date.now()-30*864e5)),H=(S.hist.cv||[]).filter(p=>p[0]>=d0);
 let spark='',delta='';
 if(H.length>=2){const ys=H.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys),W=64,Hh=22,X=i=>i/(H.length-1)*W,Y=v=>Hh-2-(v-lo)/((hi-lo)||1)*(Hh-4);
  const up=ys[ys.length-1]>=ys[0],c=up?'#0f8a6a':'var(--red)',pc=ys[0]?Math.round((ys[ys.length-1]-ys[0])/ys[0]*100):0;
  spark=`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" aria-hidden="true"><path d="${ys.map((v,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  delta=`<small style="color:${c}">${pc>0?'+':''}${pc} %</small>`}
 const cell=(lab,[id,e],extra)=>{const im=cImg(id,e.img,'low');return `<button class="hs" data-hs="${esc(id)}">${im?`<img alt="" loading="lazy" src="${esc(im)}" onerror="this.remove()">`:''}<span><small>${lab}</small><b>${esc(e.name||'')}</b>${extra}</span></button>`};
 HS=[top,last].map(([id,e])=>({id,lid:e.lid,name:e.name,img:e.img}));
 return `<div class="hstrip">${cell('La plus chère',top,top[1].pn?`<small class="hv">${eur(top[1].pn)}</small>`:'')}${cell('Dernière ajoutée',last,'')}<button class="hs hsc" data-go="tableau"><span><small>30 jours</small>${spark||'<small>—</small>'}${delta}</span></button></div>`}
let HS=[];
const RM=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Pokémon : séries puis extensions, en bandeaux illustrés ---------- */
async function needSeries(){
 if(!ENS||Date.now()-ENS.t>=7*DAY)loadEN().then(()=>{if(route.startsWith('serie-')||route==='pokemon')PAGER?.draw()});
 if(SERIES)return true;
 app.innerHTML='<div class="view"><p class="empty">Chargement des extensions…</p></div>';
 try{await loadSeries();return true}catch(e){app.innerHTML=`<div class="view"><p class="empty">Base de cartes injoignable. Vérifie ta connexion.<br><br><button class="btn" data-act="retry">Réessayer</button></p></div>`;return false}
}
function band(o){if(o.ext)return `<button class="band ext${o.own?' own':''}" data-go="${esc(o.go)}" aria-label="${esc(o.name)}"><span class="tx"><b>${esc(o.name)}</b><small>${o.sub}</small><span class="pg"><i style="width:${o.pct}%"></i></span></span><span class="lg">${o.logo?`<img loading="lazy" alt="${esc(o.code||o.name)}" src="${esc(o.logo)}.webp" onload="if(/pokemontcg/.test(this.src)&&this.naturalHeight>this.naturalWidth*1.2)this.onerror()" onerror="this.onerror=null;${o.pack?`this.className='lgp';this.src='${esc(o.pack)}'`:`this.replaceWith(Object.assign(document.createElement('span'),{textContent:this.alt}))`}">`:o.pack?`<img class="lgp" alt="" src="${esc(o.pack)}">`:`<span>${esc(o.code||'')}</span>`}</span></button>`;
 return `<button class="band${o.own?' own':''}" data-go="${esc(o.go)}" aria-label="${esc(o.name)}"><span class="art${o.fit?' fit':''}" data-art="${o.fit?'':esc(o.art||'')}"${o.img?` style="background-image:url('${esc(o.img)}')"`:''}></span><span class="lg">${logoImg(o.logo,o.code||o.name)}</span><span class="tx"><b>${esc(o.name)}</b><small>${o.sub}</small><span class="pg"><i style="width:${o.pct}%"></i></span></span></button>`}
const bandOpt=()=>({mode:'row',minW:340,rowH:innerWidth>=720?78:68,gap:10});
const pct=(o,t)=>t?Math.min(100,Math.round(o/t*100)):0;
/* logos des séries sans logo officiel TCGdex (réutilise ceux fournis par Adrien) */
const SERLOGO={'Wizards':'img/ext/pk-base1',"McDonald's":'img/ext/pk-mcdo','Ligue Pokémon':'img/ext/pk-ligue','Promos':'img/ext/pk-promo','Divers':'img/ext/pk-pokemon','Jumbos':'img/ext/pk-jumbo','World Championships':'img/ext/pk-wc00','Kit du Dresseur':'img/ext/pk-kit'};
async function vSeries(){
 title('Pokémon');tools(TB.search);
 if(!await needSeries()||route!=='pokemon')return;
 const own=ownedBySet(),vals=valBySet();
 app.innerHTML='<div class="view"><div class="grow" id="pv"></div></div>';
 const arts=[];
 pager($('#pv'),'series',PCD.map((g,gi)=>[g,gi]),([g,gi])=>{const ex=g[2],ids=ex.flatMap(e=>e[2]),o=ids.reduce((a,id)=>a+(own[id]||0),0),tot=extTot(ids);
  const first=ex.find(e=>e[2].length&&setInfo(e[2][0])),x=first?setInfo(first[2][0]):null;if(x)arts.push(x);
  const sl=SERIES.list.find(r=>r.id===g[1]);
  return band({go:'serie-'+gi,name:g[0],code:g[0],logo:SERLOGO[g[0]]||sl?.logo,own:o,pct:pct(o,tot),art:x?.id,img:MYSER[g[0]]||(x?extArt(x):''),fit:!!MYSER[g[0]],sub:`${ex.length} extension${ex.length>1?'s':''}${tot?` · ${o} / ${tot}`:''}${vtag(ids.reduce((a,id)=>a+(vals[id]||0),0))}`})},bandOpt());
 loadArts(arts);
}
/* illustration d'un bandeau : 1re carte secrète de l'extension (ou photo du booster) */
let ARTS=LS.get('ctcg-art',{});
const artQ=()=>innerWidth>=900?'high':'low';
function extArt(x){const ph=S.sealed.find(s=>!s.del&&s.img&&sealSet(s)?.id===x.id);return ph?ph.img:ARTS[x.id]?`${ARTS[x.id]}/${artQ()}.webp`:''}
async function loadArts(sets){
 const miss=sets.filter(x=>!(x.id in ARTS));
 await pool(miss,4,async x=>{
  const d=await api('/sets/'+encodeURIComponent(x.id)),off=d.cardCount?.official||0,cs=(d.cards||[]).filter(c=>c.image);
  const pick=cs.find(c=>parseInt(c.localId,10)>off)||cs[cs.length-1];
  ARTS[x.id]=pick?pick.image:'';LS.set('ctcg-art',ARTS);
  document.querySelectorAll(`[data-art="${CSS.escape(x.id)}"]`).forEach(el=>{if(!el.style.backgroundImage&&extArt(x))el.style.backgroundImage=`url('${extArt(x)}')`});
 });
}
async function vSerie(id){
 tools(TB.search);
 if(!await needSeries())return;
 let gi=+id;if(isNaN(gi)){gi=PCD.findIndex(g=>g[1]===id);if(gi<0){go('pokemon');return}}
 const g=PCD[gi];if(!g){go('pokemon');return}
 title(g[0]);const own=ownedBySet(),vals=valBySet(),arts=[];
 app.innerHTML='<div class="view"><div class="grow" id="pv"></div></div>';
 pager($('#pv'),'serie-'+gi,g[2],([code,name,ids])=>{const x=ids.length?setInfo(ids[0]):null,o=ids.reduce((a,id)=>a+(own[id]||0),0),tot=extTot(ids);
  return band({ext:true,go:'ext-'+encodeURIComponent(code),name,code,logo:PKLOGO[code]?'img/ext/pk-'+PKLOGO[code]:extLogo(ids),pack:(MYPACKS['pokemon:'+code]||[])[0],own:o,pct:pct(o,tot),sub:ids.length?`${o} / ${tot||'?'} · ${pct(o,tot)} %${vtag(ids.reduce((a,id)=>a+(vals[id]||0),0))}`:'Pas encore de liste de cartes'})},bandOpt());
}

/* ---------- recherche ---------- */
let searchQ='',searchT,searchSeq=0,SRES=[],ST='all';
const XIDX={};
/* index d'un TCG à listes locales : toutes ses extensions chargées une fois */
async function xIndex(k){if(XIDX[k])return XIDX[k];const d=await xSets(k);const all=[];
 await pool(d.sets,6,async x=>{const v=await xSet(k,x.id);for(const c of v.cards)all.push({id:c.id,lid:c.lid,name:c.name,img:c.img,set:x.name})});
 return XIDX[k]=all}
function vSearch(){
 title('Recherche');tools(`<label class="ib" aria-label="Scanner une carte" title="Scanner une carte">${I.cam}<input type="file" accept="image/*" capture="environment" id="scanf" hidden></label>`);
 app.innerHTML=`<div class="view" style="gap:10px"><div class="seg tc"><button data-st="all" aria-pressed="${ST==='all'}" style="font-weight:800">Tout</button>${Object.keys(TCG).map(k=>`<button data-st="${k}" aria-pressed="${k===ST}" aria-label="${esc(TCG[k].n)}">${tcgIc(k)}<span>${esc(TCG[k].n.replace(' Mythos',''))}</span></button>`).join('')}</div>
  <input class="sel" id="q" type="search" placeholder="${ST==='all'?'Une carte, tous jeux confondus (ex. Luffy)':ST==='pokemon'?'Extension ou carte (ex. Pikachu)':'Nom ou numéro de carte'}" value="${esc(searchQ)}" autocomplete="off" style="flex:none">
  <div id="sx" class="bar1" style="overflow-x:auto;flex-wrap:nowrap"></div><div id="sr" style="flex:1;min-height:0;display:flex;flex-direction:column"></div></div>`;
 const q=$('#q');if(!searchQ)q.focus();runSearch();
}
/* scan : photo d'une carte → lecture du numéro (OCR) → cartes correspondantes */
let OCRW=null;
async function ocr(){if(OCRW)return OCRW;await new Promise((ok,ko)=>{if(window.Tesseract)return ok();const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=ok;s.onerror=()=>ko(new Error('ocr'));document.head.appendChild(s)});OCRW=await Tesseract.createWorker('eng');return OCRW}
function crop(bm,y0,y1){const W=Math.min(1200,bm.width),k=W/bm.width,c=document.createElement('canvas');c.width=W;c.height=Math.round(bm.height*(y1-y0)*k);const x=c.getContext('2d');x.filter='grayscale(1) contrast(1.4)';x.drawImage(bm,0,bm.height*y0,bm.width,bm.height*(y1-y0),0,0,c.width,c.height);return c}
async function scanCard(file){
 const sr=$('#sr'),sx=$('#sx');if(!sr)return;sx.hidden=true;sr.innerHTML='<p class="empty">Lecture de la carte… (la première fois, l’outil de lecture se télécharge)</p>';
 try{const bm=await createImageBitmap(file),w=await ocr();
  const bot=(await w.recognize(crop(bm,.82,1))).data.text,top=(await w.recognize(crop(bm,0,.16))).data.text;
  let txt=bot;let m=/\b(OP|ST|EB|PRB)\s?-?(\d{2})\s?-\s?(\d{3})\b/i.exec(txt)||(/\d{1,3}\s*\/\s*\d{2,3}/.test(txt)?null:(txt=(await w.recognize(crop(bm,0,1))).data.text,/\b(OP|ST|EB|PRB)\s?-?(\d{2})\s?-\s?(\d{3})\b/i.exec(txt)));
  const found=[],nt=norm(top);
  if(m){const code=`${m[1].toUpperCase()}${m[2]}-${m[3]}`;const all=await xIndex('onepiece').catch(()=>[]);found.push(...all.filter(c=>c.lid&&String(c.lid).toUpperCase().startsWith(code)))}
  const n=/(\d{1,3})\s*\/\s*(\d{2,3})/.exec(txt);
  if(!found.length&&n){const N=+n[1],T=+n[2];
   if(!SERIES)try{await loadSeries()}catch(e){}
   const sets=allSets().filter(x=>x.off===T||x.total===T).slice(0,8);
   await Promise.all(sets.map(async x=>{for(const lid of [String(N).padStart(3,'0'),String(N)]){try{const d=await api('/cards/'+encodeURIComponent(x.id+'-'+lid));found.push({id:d.id,lid:d.localId,name:d.name,img:d.image||offUrl(x.id,d.localId)});return}catch(e){}}}));
   const rb=await xIndex('riftbound').catch(()=>[]);found.push(...rb.filter(c=>+String(c.lid).replace(/\D.*$/,'')===N&&(XS.riftbound?.sets||[]).some(s=>s.id===c.id.split(':')[1]?.split('-')[0]&&s.total===T)))}
  /* le nom lu en haut de la carte départage les extensions qui ont le même nombre de cartes */
  const sc=c=>{const nn=norm(c.name);return nn&&nt.includes(nn.split(' ')[0])?0:1};found.sort((a,b)=>sc(a)-sc(b)||rankC(a)-rankC(b));
  if(!found.length){sr.innerHTML=`<p class="empty">Numéro illisible. Reprends la photo bien à plat, en gros plan sur le bas de la carte.${n?`<br><small>Lu : ${esc(n[0])}</small>`:''}</p>`;return}
  SRES=found;PAGE.search=0;searchQ='';const q=$('#q');if(q)q.value='';
  sx.hidden=false;sx.innerHTML=`<span class="note" style="white-space:nowrap">Scan : <b>${esc(m?m[0]:n[0])}</b> · ${found.length} carte${found.length>1?'s':''} possible${found.length>1?'s':''}</span>`;
  pager(sr,'search',SRES,(c,i)=>pocket(c,i,'s'),{mode:'card',ratio:88/63,extra:18,gap:6});
  if(found.length===1)openCard(SRES,0);
 }catch(e){sr.innerHTML='<p class="empty">Lecture impossible pour le moment (connexion ?).</p>'}}
/* recherche globale : les 4 jeux d'un coup, tes cartes d'abord, puis tes souhaits */
const rankC=c=>{const e=S.cards[c.id];return qty(e)?0:e?.w?1:2};
const pkImg=c=>c.image||offUrl(String(c.id).slice(0,String(c.id).lastIndexOf('-')),c.localId)||'';
async function globalSearch(q,my,sx,sr,opt){
 const nq=norm(q);sx.hidden=true;sx.innerHTML='';
 if(q.length<2){SRES=[];sr.innerHTML='<p class="empty">Tape au moins 2 lettres : le nom d’une carte, d’un personnage ou un numéro.</p>';return}
 /* tout de suite : ce que tu possèdes ou souhaites */
 const mine=Object.entries(S.cards).filter(([id,e])=>norm(e.name||'').includes(nq)||norm(e.lid||'').includes(nq)).map(([id,e])=>({id,lid:e.lid,name:e.name,img:e.img}));
 const show=L=>{SRES=L.sort((a,b)=>rankC(a)-rankC(b)).slice(0,400);PAGE.search=0;pager(sr,'search',SRES,(c,i)=>pocket(c,i,'s'),opt)};
 if(mine.length)show(mine.slice());else sr.innerHTML='<p class="empty">Recherche dans les 4 jeux…</p>';
 const seen=new Set(mine.map(c=>c.id)),out=mine.slice();
 const add=L=>{for(const c of L)if(!seen.has(c.id)){seen.add(c.id);out.push(c)}};
 await Promise.all([
  q.length>=3?api('/cards?name='+encodeURIComponent(q)).then(r=>add((r||[]).map(c=>({id:c.id,lid:c.localId,name:c.name,img:pkImg(c)})))).catch(()=>{}):null,
  ...['onepiece','naruto','riftbound'].map(k=>xIndex(k).then(all=>add(all.filter(c=>norm(c.name).includes(nq)||norm(c.lid).includes(nq)).slice(0,150))).catch(()=>{}))]);
 if(my!==searchSeq||!$('#sr'))return;
 if(!out.length){SRES=[];sr.innerHTML='<p class="empty">Aucune carte trouvée.</p>';return}
 show(out)}
async function runSearch(){
 const q=searchQ.trim(),sx=$('#sx'),sr=$('#sr');if(!sx)return;
 const my=++searchSeq,opt={mode:'card',ratio:88/63,extra:18,gap:6,empty:'Aucune carte trouvée.'};
 if(ST==='all'){await globalSearch(q,my,sx,sr,opt);return}
 if(ST!=='pokemon'){
  const sets=q.length>=2?(XS[ST]?.sets||[]).filter(x=>norm(x.name).includes(norm(q))||norm(x.id).includes(norm(q))).slice(0,12):[];
  sx.innerHTML=sets.map(x=>`<button class="chip" data-go="x-${ST}-${esc(encodeURIComponent(x.id))}">${esc(x.name)}</button>`).join('');sx.hidden=!sets.length;
  if(q.length<2){SRES=[];sr.innerHTML='<p class="empty">Tape au moins 2 lettres ou un numéro.</p>';return}
  sr.innerHTML='<p class="empty">Recherche…</p>';
  try{const all=await xIndex(ST);if(my!==searchSeq||!$('#sr'))return;const nq=norm(q);
   SRES=all.filter(c=>norm(c.name).includes(nq)||norm(c.lid).includes(nq)).slice(0,300);PAGE.search=0;
   pager(sr,'search',SRES,(c,i)=>pocket(c,i,'s'),opt)}
  catch(e){if($('#sr'))sr.innerHTML='<p class="empty">Listes de cartes injoignables pour le moment.</p>'}
  return}
 if(!SERIES)try{await loadSeries()}catch(e){}
 const sets=q.length>=2?Object.values(PCDX).filter(p=>norm(p.name).includes(norm(q))).slice(0,12):[];
 sx.innerHTML=sets.map(p=>`<button class="chip" data-go="ext-${esc(encodeURIComponent(p.code))}">${esc(p.name)}</button>`).join('');
 sx.hidden=!sets.length;
 if(q.length<3){SRES=[];sr.innerHTML='<p class="empty">Tape au moins 3 lettres.</p>';return}
 sr.innerHTML='<p class="empty">Recherche…</p>';
 try{const r=await api('/cards?name='+encodeURIComponent(q));if(my!==searchSeq||!$('#sr'))return;
  SRES=r.map(c=>({id:c.id,lid:c.localId,name:c.name,img:c.image||''}));PAGE.search=0;
  pager(sr,'search',SRES,(c,i)=>pocket(c,i,'s'),opt);
 }catch(e){if($('#sr'))sr.innerHTML='<p class="empty">Recherche impossible pour le moment.</p>'}
}

/* ---------- classeur d'une extension ---------- */
let F={show:'all',rar:'',cat:'',sort:'num'},CUR=null,VIEW=[];
/* saisie rapide : un toucher sur une carte = +1, un appui long = sa fiche */
let QUICK=LS.get('ctcg-quick',false);
let EYE=!!LS.get('ctcg-eye',false);document.body.classList.toggle('eye',EYE);
const setTools=()=>`<button class="ib${EYE?' on':''}" id="ebtn" data-act="eye" aria-pressed="${EYE}" aria-label="Voir les cartes manquantes en couleur">${EYE?I.eye:I.eyeOff}</button><button class="ib${QUICK?' on':''}" id="qbtn" data-act="quick" aria-pressed="${QUICK}" aria-label="Saisie rapide">${I.bolt}</button><button class="ib" id="fbtn" data-act="filters" aria-label="Filtres">${I.filter}</button>`;
function quickBar(){const b=$('#qbar');if(b)b.hidden=!QUICK}
function quickAdd(c){
 const t=DET[c.id],e=entry(c),was=full(),k=t?.has&&!t.has.n?(t.has.h?'h':'r'):'n';
 e[k]=(e[k]||0)+1;e.u=Date.now();if(t)snap(t);save();if(PAGER)PAGER.draw();setHead();
 toast(`${c.name} : ${qty(e)}`,'Annuler',()=>{const x=S.cards[c.id];if(!x)return;x[k]=Math.max(0,(x[k]||0)-1);x.u=Date.now();if(!qty(x)&&!x.w)delete S.cards[c.id];save();if(PAGER)PAGER.draw();setHead()});
 if(!was&&full())setTimeout(completeFx,350);
}
function pocket(c,i,ctx){
 const e=S.cards[c.id],q=qty(e),img=c.img||DET[c.id]?.img;
 return `<button class="pk ${q?'own':'miss'}" data-open="${i}" data-ctx="${ctx}" aria-label="${esc(c.name)}"><span class="slot">${cImg(c.id,img,'low')?`<img loading="lazy" alt="" src="${esc(cImg(c.id,img,'low'))}" onload="if(this.naturalWidth==640&&this.naturalHeight==892&&/pokemontcg/.test(this.src))this.onerror()" onerror="altImg(this)||this.replaceWith(Object.assign(document.createElement('span'),{className:'nm',textContent:this.closest('[aria-label]').getAttribute('aria-label')}))">`:`<span class="nm">${esc(c.name)}</span>`}${e?.w?WSH:''}<span class="bdg">${e?.h?`<i class="b-h">${I.star}</i>`:''}${e?.r?`<i class="b-r">${I.rev}</i>`:''}</span></span><span class="ln"><span>${esc(c.lid||'')}</span>${q?`<b>${q}</b>`:''}</span></button>`;
}
function vSet(id){const p=pcdOf(id);if(p){location.replace('#ext-'+encodeURIComponent(p.code));return}vExt(id)}
async function vExt(code){
 const P=PCDX[code],ids=P?P.ids:[code],key=code;
 if(!CUR||CUR.id!==key){F={show:'all',rar:'',cat:'',sort:'num'};PAGE['set-'+key]=PAGE['set-'+key]||0}
 if(!SERIES)loadSeries().catch(()=>{});
 tools(setTools());
 CUR={id:key,ids,cards:[],loading:true,done:0,set:{name:P?.name||setInfo(code)?.name||'Classeur'}};
 title(CUR.set.name);
 app.innerHTML=`<div class="view" style="gap:10px"><div class="bar1"><span class="sub" id="svals"></span><span class="pg" style="flex:1;min-width:60px"><i id="sbar"></i></span><span class="sub m" id="sflt"></span></div><div class="ld" id="ld"><i></i></div><p class="qbar" id="qbar" ${QUICK?'':'hidden'}>${I.bolt}<span><b>Saisie rapide</b> : touche une carte pour l’ajouter (+1), appui long pour ouvrir sa fiche.</span></p><div class="grow" id="bd"></div></div>`;
 if(!ids.length){CUR.loading=false;$('#bd').innerHTML='<p class="empty">La base de cartes TCGdex n’a pas encore la liste de cette extension.<br>Elle apparaîtra ici dès qu’elle sera ajoutée.</p>';setHead();return}
 const join=()=>{CUR.cards=ids.flatMap(id=>SETC[id]?.cards||[])};
 for(const id of ids){const c=LS.get('ctcg-c-'+id,null);if(c){SETC[id]=c;Object.assign(DET,c.det)}}
 join();drawSet();
 for(const id of ids){const cc=SETC[id];if(cc&&cc.en!==9)enImgs(id,cc.cards).then(n=>{cc.en=9;cacheSet('ctcg-c-'+id,cc);if(CUR?.id===key)drawSet()})}
 if(ids.every(id=>SETC[id]&&SETC[id].v===2&&Date.now()-SETC[id].t<DAY)){CUR.loading=false;setHead();return}
 try{
  for(const id of ids){
   let c=SETC[id];if(c&&c.v===2&&Date.now()-c.t<DAY){CUR.done+=c.cards.length;continue}
   const s=await api('/sets/'+encodeURIComponent(id));
   if(!CUR||CUR.id!==key)return;
   c={t:0,set:{id:s.id,name:s.name,logo:s.logo||'',date:s.releaseDate||'',total:s.cardCount?.total||0},
      cards:(s.cards||[]).map(b=>({id:b.id,lid:b.localId,name:b.name,img:b.image||''})),det:c?.det||{},v:2};
   await enMissing(id,c);
   await enImgs(id,c.cards);c.en=9;
   SETC[id]=c;join();drawSet();
   let last=0;
   await pool(c.cards,6,async b=>{
    const t=trim(await api('/cards/'+encodeURIComponent(b.id)));
    t.set=t.set||id;t.setName=t.setName||s.name;if(!t.img)t.img=b.img;c.det[b.id]=t;DET[b.id]=t;if(S.cards[b.id])snap(t);
    CUR.done++;if(Date.now()-last>600&&CUR.id===key){last=Date.now();setHead();if(F.rar||F.cat||F.sort!=='num')drawSet()}
   });
   c.t=Date.now();cacheSet('ctcg-c-'+id,c);
  }
  save(true);
 }catch(e){toast('Base de cartes injoignable : cache affiché.')}
 if(CUR&&CUR.id===key){CUR.loading=false;setHead();drawSet()}
}
function filtered(){
 let L=CUR.cards.map(c=>{const d=DET[c.id];return d?Object.assign({},c,{rar:d.rar,cat:d.cat,p:d.pz.pn}):c});
 if(F.show==='own')L=L.filter(c=>qty(S.cards[c.id]));
 if(F.show==='miss')L=L.filter(c=>!qty(S.cards[c.id]));
 if(F.rar)L=L.filter(c=>c.rar===F.rar);
 if(F.cat)L=L.filter(c=>c.cat===F.cat);
 if(F.sort==='price')L.sort((a,b)=>(b.p??-1)-(a.p??-1));else if(F.sort==='rar')L.sort((a,b)=>rarIdx(b.rar)-rarIdx(a.rar));
 return L;
}
function setHead(){
 if(!CUR||!$('#svals'))return;
 const own=CUR.cards.filter(c=>qty(S.cards[c.id])).length,tot=CUR.cards.length||CUR.set?.total||0,pct=tot?Math.round(own/tot*100):0;
 const value=CUR.cards.reduce((s,c)=>s+val(S.cards[c.id]),0);
 $('#svals').textContent=`${own} / ${tot}`;$('#sbar').style.width=pct+'%';
 const nf=(F.show!=='all')+!!F.rar+!!F.cat+(F.sort!=='num');
 $('#sflt').textContent=eur(value)+(nf?` · ${VIEW.length} affichée${VIEW.length>1?'s':''}`:'');
 $('#fbtn')?.classList.toggle('on',nf>0);
 const ld=$('#ld');ld.hidden=!CUR.loading;ld.firstChild.style.width=(CUR.cards.length?Math.round(CUR.done/CUR.cards.length*100):8)+'%';
}
function drawSet(){
 if(!CUR||!$('#bd'))return;
 VIEW=filtered();setHead();
 if(!CUR.cards.length){$('#bd').innerHTML='<p class="empty">Chargement du classeur…</p>';return}
 pager($('#bd'),'set-'+CUR.id,VIEW,(c,i)=>pocket(c,i,'v'),{mode:'card',ratio:88/63,extra:18,gap:8,empty:'Aucune carte avec ces filtres.'});
}
function filterSheet(){
 const rars=[...new Set(CUR.cards.map(c=>DET[c.id]?.rar).filter(Boolean))].sort((a,b)=>rarIdx(a)-rarIdx(b));
 const cats=[...new Set(CUR.cards.map(c=>DET[c.id]?.cat).filter(Boolean))];
 const seg=(f,opts)=>`<div class="seg">${opts.map(([k,l])=>`<button data-f="${f}" data-v="${k}" aria-pressed="${F[f]===k}">${l}</button>`).join('')}</div>`;
 sheet(`<h2>Filtres</h2>
  <div style="display:grid;gap:8px"><span class="lab">Afficher</span>${seg('show',[['all','Toutes'],['own','Possédées'],['miss','Manquantes']])}
</div>
  <div style="display:grid;gap:8px"><span class="lab">Trier par</span>${seg('sort',[['num','Numéro'],['price','Prix'],['rar','Rareté']])}</div>
  <div class="form"><label>Rareté<select data-fs="rar"><option value="">Toutes</option>${rars.map(r=>`<option ${F.rar===r?'selected':''}>${esc(r)}</option>`).join('')}</select></label>
  <label>Catégorie<select data-fs="cat"><option value="">Toutes</option>${cats.map(r=>`<option ${F.cat===r?'selected':''}>${esc(r)}</option>`).join('')}</select></label></div>
  <div class="row"><button class="btn alt" data-act="freset">Réinitialiser</button><button class="btn" data-act="sclose">Voir les cartes</button></div>
  <button class="btn alt" data-act="refreshset" style="min-height:38px;font-size:13px">Actualiser les prix de l’extension</button>`);
}

/* ---------- fenêtres ---------- */
function sheet(html){$('#sheet').innerHTML=html;$('#sheetw').hidden=false}
function closeSheet(){$('#sheetw').hidden=true}
$('#sheetw').addEventListener('click',e=>{if(e.target.id==='sheetw')closeSheet()});
let M=null;
/* reflet holo : suit l'inclinaison du téléphone (ou le doigt / la souris) */
const RARE=/rare|holo|illustration|secr|ultra|hyper|chromatique|brillant|\bex\b|gx|vmax|vstar|^(SR|SEC|L|SP|SL|RA|SV|M|TR)$/i;
let TILT=null;
function tiltSet(x,y){const c=document.querySelector('#mbox .cw.shine');if(!c)return;x=Math.max(-1,Math.min(1,x));y=Math.max(-1,Math.min(1,y));c.style.setProperty('--ry',(x*12).toFixed(1)+'deg');c.style.setProperty('--rx',(-y*12).toFixed(1)+'deg');c.style.setProperty('--p',(50+x*35+y*15).toFixed(0)+'%')}
function tiltInit(){if(TILT!==null)return;TILT=false;
 const on=()=>{TILT=true;addEventListener('deviceorientation',e=>{if(e.gamma==null)return;tiltSet(e.gamma/30,(e.beta-45)/30)})};
 try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission)DeviceOrientationEvent.requestPermission().then(s=>{if(s==='granted')on()}).catch(()=>{});else on()}catch(e){}
 document.addEventListener('pointermove',e=>{const m=e.target.closest?.('#mbox .mimg');if(!m)return;const r=m.getBoundingClientRect();tiltSet((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1)})}
function openCard(list,i){tiltInit();M={list,i};$('#modal').hidden=false;drawModal()}
function closeModal(){$('#modal').hidden=true;M=null;if(PAGER)PAGER.draw();if(route.startsWith('ext-')||route.startsWith('x-'))setHead();if(route==='souhaits'||route==='tableau')render()}
function moveModal(d){if(!M)return;const n=M.i+d;if(n<0||n>=M.list.length)return;M.i=n;drawModal(d)}
function fxIn(sel,cls,html,ms){if(RM())return;const m=$('#mbox '+sel);if(!m)return;const e=document.createElement('span');e.className=cls;e.setAttribute('aria-hidden','true');e.innerHTML=html;m.appendChild(e);setTimeout(()=>e.remove(),ms)}
async function drawModal(dir){
 const c=M.list[M.i],box=$('#mbox'),t=DET[c.id];
 box.innerHTML=modalHTML(c,t);
 const im=box.querySelector('.mimg img');if(im&&dir){im.style.transform=`translateX(${dir*24}px)`;requestAnimationFrame(()=>requestAnimationFrame(()=>im.style.transform=''))}
 drawCardChart(c.id,t);
 if(!t){try{await detail(c.id);if(M&&M.list[M.i].id===c.id){box.innerHTML=modalHTML(c,DET[c.id]);drawCardChart(c.id,DET[c.id])}}catch(e){}}
}
function modalHTML(c,t){
 const e=S.cards[c.id]||{},has=t?.has||{n:true,h:true,r:true},cm=t?.cm,pz=t?.pz||{},img=t?.img||c.img,k=t?.tcg||tcgOf(c.id,e),pk=k==='pokemon';
 const cmG={pokemon:'Pokemon',onepiece:'OnePiece',riftbound:'Riftbound'}[k];
 const rowC=(k,lbl,p,ic)=>`<div class="cr"><span class="lbl">${ic||''}${lbl}${p!=null&&!FRIEND?.hide?` <small>${eur(p)}</small>`:''}</span>${FRIEND?`<span class="step"><output>×${e[k]||0}</output></span>`:`<span class="step"><button data-q="${k}" data-d="-1" aria-label="Retirer ${lbl}">−</button><output>${e[k]||0}</output><button data-q="${k}" data-d="1" aria-label="Ajouter ${lbl}">+</button></span>`}</div>`;
 return `<button class="ib mclose" data-act="close" aria-label="Fermer">${I.close}</button>
 <div class="mimg">${cImg(c.id,img,'high')?`<span class="cw${e.h?' holo':''}${qty(e)&&(e.h||e.r||RARE.test(t?.rar||e.rar||''))?' shine':''}"><img alt="${esc(c.name)}" src="${esc(cImg(c.id,img,'high'))}" onload="if(this.naturalWidth==640&&this.naturalHeight==892&&/pokemontcg/.test(this.src))this.onerror()" onerror="altImg(this)||(this.parentNode.outerHTML='<div class=nm>Pas d’image</div>')"></span>`:`<div class="nm">${esc(c.name)}<br>Pas d’image</div>`}
  ${M.list.length>1?`<button class="nav p" data-act="prev" aria-label="Carte précédente" ${M.i?'':'hidden'}>${I.prev}</button><button class="nav n" data-act="next" aria-label="Carte suivante" ${M.i<M.list.length-1?'':'hidden'}>${I.next}</button>`:''}</div>
 <div class="mbody">
  <div><h2>${esc(t?.name||c.name)}</h2><div class="meta">${esc(t?.setName||'')} · n° ${esc(t?.lid||c.lid||'')}${t?.rar?' · '+esc(t.rar):''}${t?.cat?' · '+esc(t.cat):''}</div></div>
  ${has.n?rowC('n','Normale',pz.pn):''}
  ${has.h?rowC('h',pk?'Holo':'Foil',pz.ph,`<i class="b-h">${I.star}</i>`):''}
  ${has.r?rowC('r','Reverse',pz.pr,`<i class="b-r">${I.rev}</i>`):''}
  ${FRIEND?.hide?'':cm&&!pk?`<div class="prices"><div><span>Normale</span><b>${eur(cm.trend)}</b></div>${has.h?`<div><span>Foil</span><b>${eur(cm.th)}</b></div>`:''}<div><span>Source</span><b style="font-size:13px">Cardmarket</b></div></div><div class="chart" id="cchart"><svg></svg></div>`:cm?`<div class="prices"><div><span>Tendance</span><b>${eur(cm.trend)}</b></div><div><span>Moy. 7 j</span><b>${eur(cm.avg7)}</b></div><div><span>Moy. 30 j</span><b>${eur(cm.avg30)}</b></div></div><div class="chart" id="cchart"><svg></svg></div>`:`<p class="note" style="margin:0">${k==='naruto'?'Pas de base de prix en ligne pour Naruto Mythos.':t?'Pas de prix Cardmarket pour cette carte.':'Chargement des prix…'}</p>`}
  ${FRIEND?`<p class="note" style="margin:0">${e.w?'♥ Dans les souhaits de '+esc(FRIEND.pseudo):''}</p>`:''}<div class="row"${FRIEND?' hidden':''}><button class="btn alt whb" data-act="wish" aria-pressed="${!!e.w}">${e.w?I.heartF:I.heart}${e.w?'Souhaitée':'Souhait'}</button>${k==='onepiece'?`<a class="btn alt" target="_blank" rel="noopener" href="https://fr.onepiece-cardgame.com/cardlist/?search=true&freewords=${encodeURIComponent(t?.lid||c.lid||'')}">Fiche officielle</a>`:''}${cmG?`<a class="btn alt" target="_blank" rel="noopener" href="https://www.cardmarket.com/fr/${cmG}/Products/Search?searchString=${encodeURIComponent((t?.name||c.name)+(pk?' '+(t?.lid||''):''))}">Cardmarket</a>`:''}</div>
  ${e.w&&!FRIEND?`<form class="curf" id="tgf" data-id="${esc(c.id)}"><input class="sel" name="tg" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Me prévenir sous … €" value="${e.tg??''}" aria-label="Prix cible"><button class="btn alt" type="submit">${I.bell}Alerte</button></form>${alertHit(e)?`<p class="alrt-t">Prix atteint : ${eur(e.pn)} pour une cible de ${eur(e.tg)}</p>`:''}`:''}
  <p class="pos">${M.list.length>1?`${M.i+1} / ${M.list.length} · glisse pour changer de carte`:''}</p>
 </div>`;
}
function drawCardChart(id,t){
 const box=$('#cchart');if(!box||!t?.cm)return;
 const cm=t.cm,dAgo=n=>{const d=new Date();d.setDate(d.getDate()-n);return ymd(d)};
 const pts=[[dAgo(30),cm.avg30],[dAgo(7),cm.avg7],[dAgo(1),cm.avg1],...(S.hist.c[id]||[]),[ymd(),cm.trend]].filter(p=>p[1]!=null).sort((a,b)=>a[0].localeCompare(b[0]));
 const dd=[];for(const p of pts){const l=dd[dd.length-1];if(l&&l[0]===p[0])l[1]=p[1];else dd.push(p.slice())}
 lineChart(box.querySelector('svg'),dd,'Moyennes Cardmarket 30 j, 7 j, 1 j puis relevés de l’appli');
}
function lineChart(svg,pts,label,col){lineChartM(svg,[{pts:pts||[],c:col||'#416B66'}],label)}
/* courbes : une ou plusieurs séries de relevés [date, valeur] */
function lineChartM(svg,series,label){
 const draw=()=>{const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;
  const SR=series.filter(s=>s.pts.length);
  if(!SR.some(s=>s.pts.length>=2)){svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" fill="currentColor" opacity=".5" font-size="13">Pas encore assez de relevés</text>`;return}
  const all=SR.flatMap(s=>s.pts),xs=all.map(p=>parseYmd(p[0]).getTime()),ys=all.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),lo=Math.min(...ys),hi=Math.max(...ys),pad=(hi-lo)*.15||hi*.1||1;
  const L=6,R=W-74,T=10,B=H-20;
  const X=x=>L+(x-x0)/((x1-x0)||1)*(R-L),Y=y=>B-(y-(lo-pad))/((hi+pad)-(lo-pad))*(B-T);
  let out=`<title>${esc(label)}</title><line x1="${L}" x2="${R}" y1="${B}" y2="${B}" stroke="currentColor" opacity=".12"/>`;
  const ends=[];
  for(const s of SR){const P=s.pts.map(p=>[X(parseYmd(p[0]).getTime()),Y(p[1])]);
   const d=P.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
   if(SR.length===1)out+=`<path d="${d} L${P[P.length-1][0].toFixed(1)} ${B} L${P[0][0].toFixed(1)} ${B} Z" fill="${s.c}" opacity=".1"/>`;
   out+=`<path d="${d}" fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
   if(P.length<25)out+=P.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="${s.c}"/>`).join('');
   const l=P[P.length-1];ends.push({x:l[0],y:l[1],v:s.pts[s.pts.length-1][1],c:s.c})}
  ends.sort((a,b)=>a.y-b.y);for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<15)ends[i].y=ends[i-1].y+15;
  out+=ends.map(e=>`<text x="${R+8}" y="${(e.y+4).toFixed(1)}" font-size="12" font-weight="700" fill="${e.c}">${esc(eur(e.v))}</text>`).join('');
  const d0=all.reduce((a,p)=>p[0]<a?p[0]:a,all[0][0]),d1=all.reduce((a,p)=>p[0]>a?p[0]:a,all[0][0]);
  out+=`<text x="${L}" y="${H-3}" font-size="11" fill="currentColor" opacity=".55">${esc(fdate(d0))}</text><text x="${R}" y="${H-3}" font-size="11" fill="currentColor" opacity=".55" text-anchor="end">${esc(fdate(d1))}</text>`;
  svg.innerHTML=out};
 draw();new ResizeObserver(draw).observe(svg);
}
function entry(c){const t=DET[c.id];return S.cards[c.id]||(S.cards[c.id]={n:0,h:0,r:0,w:false,tcg:t?.tcg||tcgOf(c.id),name:c.name,lid:c.lid,img:c.img||t?.img||'',set:t?.set||(tcgOf(c.id)==='pokemon'?String(c.id).slice(0,String(c.id).lastIndexOf('-')):CUR?.id)||'',setName:t?.setName||SETC[String(c.id).slice(0,String(c.id).lastIndexOf('-'))]?.set?.name||CUR?.set?.name||''})}
const full=()=>!!(CUR&&!CUR.loading&&CUR.cards.length&&(route.startsWith('ext-')||route.startsWith('x-'))&&CUR.cards.every(c=>qty(S.cards[c.id])));
function bump(k,d){
 const c=M.list[M.i],t=DET[c.id],e=entry(c),was=full(),before=e[k]||0;
 e[k]=Math.max(0,before+d);e.u=Date.now();if(t)snap(t);
 if(!qty(e)&&!e.w)delete S.cards[c.id];
 save();drawModal();
 if(d>0&&!was&&full())setTimeout(completeFx,350);
 if(e[k]!==before&&!RM()){const o=$(`#mbox [data-q="${k}"][data-d="1"]`)?.previousElementSibling;if(o)o.classList.add('bnc')}
}
/* extension complète : un court message */
function completeFx(){
 if(RM()){toast('Extension complète !');return}
 const fx=document.createElement('div');fx.className='cfx';fx.setAttribute('role','status');
 fx.innerHTML=`<div class="ring">100 %</div><h2>Extension complète !</h2><p class="note">${esc(CUR?.set?.name||'')}</p>`;
 document.body.appendChild(fx);let done=false;const end=()=>{if(done)return;done=true;fx.classList.add('out');setTimeout(()=>fx.remove(),250)};
 fx.addEventListener('click',end);setTimeout(end,1800);
}
function toggleWish(){const c=M.list[M.i],t=DET[c.id],e=entry(c);e.w=!e.w;e.u=Date.now();if(t)snap(t);if(!qty(e)&&!e.w)delete S.cards[c.id];save();drawModal()}
{let sx=0,sy=0;const box=$('#modal');
 box.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 box.addEventListener('touchend',e=>{const p=e.changedTouches[0],dx=p.clientX-sx,dy=p.clientY-sy;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)moveModal(dx<0?1:-1)},{passive:true});
 box.addEventListener('click',e=>{if(e.target===box)closeModal()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(M)closeModal();else closeSheet()}if(!M)return;if(e.key==='ArrowRight')moveModal(1);else if(e.key==='ArrowLeft')moveModal(-1)});
}

/* ---------- boosters ---------- */
const serIdx=x=>x&&SERIES?SERIES.list.findIndex(r=>r.id===x.serie):999;
let BT='';
function vSealed(){
 title('Mes boosters');tools(`<button class="ib" data-act="addseal" aria-label="Ajouter un booster">${I.plus}</button>`);
 const T=totals(),ord=Object.keys(TCG);
 if(!SERIES)loadSeries().then(()=>{if(route==='boosters')render()}).catch(()=>{});
 const need=[...new Set(S.sealed.filter(s=>!s.del&&s.tcg!=='pokemon'&&!XS[s.tcg]).map(s=>s.tcg))];
 if(need.length)Promise.all(need.map(k=>xSets(k).catch(()=>{}))).then(()=>{if(route==='boosters'&&need.some(k=>XS[k]))render()});
 /* rangés par TCG, puis par série (la plus récente d'abord), puis par extension */
 const all=S.sealed.filter(s=>!s.del),has=k=>all.some(s=>s.tcg===k);
 if(BT&&!has(BT))BT='';
 const L=all.filter(s=>!BT||s.tcg===BT).map(s=>({s,x:sealSet(s)}));
 L.sort((a,b)=>ord.indexOf(a.s.tcg)-ord.indexOf(b.s.tcg)||serIdx(a.x)-serIdx(b.x)||a.s.ext.localeCompare(b.s.ext));
 const tcgs=ord.filter(has);
 app.innerHTML=`<div class="view" style="gap:10px"><div class="kp kp4" style="grid-template-columns:1fr 2fr"><div><span>En stock</span><b>${T.sq}</b></div><div><span>Valeur actuelle${T.sn?` · ${T.sn} sans prix`:''}</span><b>${eur(T.sc)}</b></div></div>
  ${tcgs.length>1?`<div class="seg tc"><button data-bt="" aria-pressed="${!BT}">Tous</button>${tcgs.map(k=>`<button data-bt="${k}" aria-pressed="${BT===k}" aria-label="${esc(TCG[k].n)}">${tcgIc(k)}<span>${esc(TCG[k].n.replace(' Mythos',''))}</span></button>`).join('')}</div>`:''}
  <div class="grow" id="pv"></div></div>`;
 const narrow=innerWidth<700;
 pager($('#pv'),'boosters-'+BT,L,({s,x})=>{
  if(narrow)return `<button class="bt brow" data-act="seal" data-id="${esc(s.id)}" aria-label="${esc(s.ext)}"><span class="btp">${packArt(s)}</span>
   <span class="btn2"><b>${esc(s.ext)}</b><small>${esc(x?.serieName||TCG[s.tcg]?.n||'')}</small><span class="btu">${s.cur!=null?`${eur(s.cur)} / booster${s.auto?' · auto':''}`:'Prix à relever'}</span></span>
   <span class="btr"><span class="btq">×${s.qty}</span><span class="btv"><b>${s.cur!=null?eur(s.cur*s.qty):'—'}</b></span></span></button>`;
  return `<button class="bt" data-act="seal" data-id="${esc(s.id)}" aria-label="${esc(s.ext)}"><span class="btq">×${s.qty}</span><span class="btp">${packArt(s)}</span>
   <span class="btn2"><b>${esc(s.ext)}</b><small>${esc(x?.serieName||TCG[s.tcg]?.n||'')}</small></span>
   <span class="btv"><b>${s.cur!=null?eur(s.cur*s.qty):'—'}</b></span>
   <span class="btu">${s.cur!=null?`${eur(s.cur)} / booster${s.auto?' · auto':''}`:'Prix à relever'}</span></button>`},
  narrow?{mode:'row',minW:9999,rowH:96,gap:8,empty:'Aucun booster. Touche + pour en ajouter.'}:{mode:'tile',minW:innerWidth>=900?190:150,ratio:1.75,maxH:innerWidth>=900?380:Math.max(220,Math.min(300,(innerHeight-300)/2)),gap:10,empty:'Aucun booster. Touche + pour en ajouter.'});
}
const sealDate=s=>{const t=parseInt(String(s.id).slice(0,-5),36);return t>1.5e12&&t<4e12?ymd(new Date(t)):null};
function sealSheet(s){
 const x=sealSet(s);
 sheet(`<div class="sx">${packArt(s)}<div class="sxt"><span class="tag">${esc(TCG[s.tcg]?.n||s.tcg)}</span><h2>${esc(s.ext)}</h2><p class="note" style="margin:0">${x?esc(x.serieName)+' · ':''}${s.qty} en stock</p>
  <div class="sbig"><b>${s.cur!=null?eur(s.cur*s.qty):'Prix à relever'}</b></div></div></div>
  <div class="row"><button class="btn warm" data-act="open" data-id="${esc(s.id)}">J’en ouvre un</button><button class="btn alt" data-act="addmore" data-id="${esc(s.id)}">${I.plus.replace('<svg','<svg width="18" height="18"')}J’en ajoute</button></div>
  <div class="prices" style="grid-template-columns:1fr 1fr"><div><span>Prix actuel / booster${s.curAt?' · '+esc(sdate(s.curAt)):''}${s.auto?' · auto':''}</span><b>${s.cur!=null?eur(s.cur):'—'}</b></div><div><span>Valeur du lot</span><b>${s.cur!=null?eur(s.cur*s.qty):'—'}</b></div></div>
  <div class="chart" id="schart" style="height:110px"><svg></svg></div>
  <form class="curf" id="curf" data-id="${esc(s.id)}"><input class="sel" name="cur" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Nouveau prix actuel (€/u)" required><button class="btn alt" type="submit">Relever</button></form>
  <div class="row"><button class="btn alt" data-act="editseal" data-id="${esc(s.id)}">Modifier</button><label class="btn alt">${s.img?'Changer la photo':'Ma photo'}<input type="file" accept="image/*" data-sphoto="${esc(s.id)}" hidden></label>${s.img?`<button class="btn alt" data-act="sphotodel" data-id="${esc(s.id)}">Dessin</button>`:''}<a class="btn alt" target="_blank" rel="noopener" href="https://www.cardmarket.com/fr/${s.tcg==='onepiece'?'OnePiece':s.tcg==='riftbound'?'Riftbound':'Pokemon'}/Products/Search?searchString=${encodeURIComponent(s.ext)}">Cardmarket</a></div>`);
 const pts=[];for(const p of s.ph||[])pts.push(p);if(!s.ph?.length&&s.cur!=null&&s.curAt)pts.push([s.curAt,s.cur]);
 const dd=[];for(const p of pts.sort((a,b)=>a[0].localeCompare(b[0]))){const l=dd[dd.length-1];if(l&&l[0]===p[0])l[1]=p[1];else dd.push(p.slice())}
 lineChart($('#schart svg'),dd,'Prix actuel d’un booster, relevé après relevé','#D35E36');
 if(s.auto&&$('#curf'))$('#curf').insertAdjacentHTML('beforebegin','<p class="note" style="margin:0">Prix actuel relevé chaque nuit sur Cardmarket. Tu peux toujours le corriger à la main.</p>');
}
/* animation d'ouverture : le booster tremble, se déchire et les cartes s'éventaillent */
function packFx(s,msg,done){
 if(RM()){done();return}
 const fx=document.createElement('div');fx.className='packfx';
 const cols=['#F1D49A','#C0C29D','#fff','#C0C29D','#F1D49A'];
 fx.innerHTML=`<div class="pfx">${[[-2,-14,10],[-1,-7,-6],[0,0,-10],[1,7,-6],[2,14,10]].map(([k,r,y],i)=>`<i class="fc" style="--k:${k};--r:${r}deg;--y:${y}px;--d:${(k+2)*60}ms;--c:${cols[i]}"></i>`).join('')}${packArt(s)}</div><p class="hint">${esc(msg)}</p>`;
 document.body.appendChild(fx);requestAnimationFrame(()=>fx.classList.add('shake'));
 setTimeout(()=>fx.classList.add('tear'),460);setTimeout(()=>fx.classList.add('fan'),720);
 let end=false;const close=()=>{if(end)return;end=true;fx.classList.add('out');setTimeout(()=>fx.remove(),250);done()};
 fx.addEventListener('click',close);setTimeout(close,1900);
}
/* lots identiques (même TCG, même extension, même visuel) : un seul lot, quantités additionnées */
const packKey=s=>s.pimg||(MYPACKS[s.tcg+':'+(PCDX[s.sid]||s.tcg!=='pokemon'?s.sid:findCode(s.tcg,s.ext))]||[])[0]||'';
function dedupSealed(){let ch=false;const seen={};
 for(const s of S.sealed.filter(x=>!x.del).sort((a,b)=>(b.curAt||'').localeCompare(a.curAt||'')||(a.u||0)-(b.u||0))){
  const k=s.tcg+'|'+norm(s.ext)+'|'+packKey(s)+'|'+(s.img||'');const t=seen[k];
  if(!t){seen[k]=s;continue}
  t.qty+=s.qty;if(t.cur==null&&s.cur!=null){t.cur=s.cur;t.curAt=s.curAt}if(!t.sid&&s.sid)t.sid=s.sid;
  t.ph=(t.ph||[]).concat(s.ph||[]).sort((a,b)=>a[0].localeCompare(b[0])).filter((p,i,a)=>!i||a[i-1][0]!==p[0]);
  t.u=Date.now();s.del=true;s.u=Date.now();ch=true}
 return ch}
function setCur(s,cur){s.cur=cur;s.curAt=ymd();if(cur!=null)s.ph=addHist(s.ph,cur)}
function sealForm(s,pre){
 pre=pre||{};const tcg=s?.tcg||pre.tcg||'pokemon',ext=s?.ext||pre.ext||'';
 sheet(`<h2>${s?'Modifier le booster':'Ajouter un booster'}</h2>
 <form class="form" id="sealf" data-id="${s?esc(s.id):''}" data-wp="${esc(pre.wp||'')}">
  <label>TCG<select name="tcg">${Object.entries(TCG).map(([k,v])=>`<option value="${k}" ${tcg===k?'selected':''}>${v.n}</option>`).join('')}</select></label>
  <label>Quantité<input name="qty" type="number" min="1" inputmode="numeric" value="${s?s.qty:1}" required></label>
  <label class="full">Extension<input name="ext" required value="${esc(ext)}" readonly></label>
  <label>Prix actuel (€/u)<input name="cur" type="number" min="0" step="0.01" inputmode="decimal" value="${s?.cur??pre.cur??''}" placeholder="optionnel"></label>
  <p class="note full" style="margin:0">Prix actuel : relevé chaque nuit quand c’est possible, sinon à relever sur <a href="https://www.cardmarket.com/fr/Pokemon" target="_blank" rel="noopener">Cardmarket</a>.</p>
  <div class="row full">${s?`<button class="btn alt" type="button" data-act="sdel" data-id="${esc(s.id)}">Supprimer</button>`:''}<button class="btn" type="submit">${s?'Enregistrer':'Ajouter'}</button></div>
 </form>`);
}

/* ---------- ouverture : choisir les cartes obtenues, en images ---------- */
let PICK={},OPEN=null;
async function vOpen(sid){
 const s=S.sealed.find(x=>x.id===sid&&!x.del);if(!s){go('boosters');return}
 if(s.tcg==='pokemon'){if(!SERIES)try{await loadSeries()}catch(e){}}else try{await xSets(s.tcg)}catch(e){}
 const x=sealSet(s);if(!x){go('boosters');return}
 if(OPEN?.sid!==sid){PICK={};OPEN={sid,tcg:s.tcg,set:x.id,setName:x.name,cards:[],q:''}}
 title('Ouverture · '+s.ext);
 app.innerHTML=`<div class="view" style="gap:10px"><input class="sel" id="oq" type="search" placeholder="Nom ou numéro de la carte" autocomplete="off" value="${esc(OPEN.q)}" style="flex:none"><div class="grow" id="ov"><p class="empty">Chargement des cartes…</p></div>
  <div class="pickbar"><span class="note" id="pcount"></span><button class="btn alt" data-act="openskip">Sans saisie</button><button class="btn warm" data-act="openok">Valider</button></div></div>`;
 if(!OPEN.cards.length){const c=s.tcg==='pokemon'?SETC[x.id]||LS.get('ctcg-c-'+x.id,null):null;
  if(c?.cards?.length)OPEN.cards=c.cards;
  else if(s.tcg!=='pokemon')try{const v=await xSet(s.tcg,x.id);OPEN.cards=v.cards.map(c=>({id:c.id,lid:c.lid,name:c.name,img:c.img}))}catch(e){if($('#ov'))$('#ov').innerHTML='<p class="empty">Cartes injoignables. Vérifie ta connexion, ou valide sans saisie.</p>';return}
  else try{const d=await api('/sets/'+encodeURIComponent(x.id));OPEN.cards=(d.cards||[]).map(b=>({id:b.id,lid:b.localId,name:b.name,img:b.image||''}));await enImgs(x.id,OPEN.cards)}
  catch(e){if($('#ov'))$('#ov').innerHTML='<p class="empty">Cartes injoignables. Vérifie ta connexion, ou valide sans saisie.</p>';return}}
 if(decodeURIComponent(route)!=='ouvrir-'+sid)return;
 drawOpen();
}
function drawOpen(){
 if(!$('#ov')||!OPEN)return;
 const q=OPEN.q.trim(),nq=norm(q);OPEN.view=q?OPEN.cards.filter(c=>norm(c.name).includes(nq)||String(c.lid)===q):OPEN.cards;
 pager($('#ov'),'open',OPEN.view,c=>{const P=PICK[c.id],k=pq(P);
  return `<button class="pk${k?' pick':''}" data-pick="${esc(c.id)}" aria-label="${esc(c.name)}"><span class="slot">${cImg(c.id,c.img,'low')?`<img loading="lazy" alt="" src="${esc(cImg(c.id,c.img,'low'))}">`:`<span class="nm">${esc(c.name)}</span>`}${k?`<span class="bdg">${P.h?`<i class="b-h">${I.star}</i>`:''}${P.r?`<i class="b-r">${I.rev}</i>`:''}</span><span class="pkc">${k}</span><span class="pkm" data-unpick="${esc(c.id)}" role="button" aria-label="Retirer une">−</span>`:''}</span><span class="ln"><span>${esc(c.lid||'')}</span></span></button>`},
  {mode:'card',ratio:88/63,extra:18,gap:8,empty:'Aucune carte trouvée.'});
 pickCount();
}
const pq=P=>P?(P.n||0)+(P.h||0)+(P.r||0):0;
function pickCount(){const n=Object.values(PICK).reduce((a,b)=>a+pq(b),0),el=$('#pcount');if(el)el.textContent=n?`${n} carte${n>1?'s':''} · appui long : ${OPEN?.tcg==='pokemon'?'holo / reverse':OPEN?.tcg==='riftbound'?'foil':'quantité'}`:`Touche les cartes obtenues${OPEN?.tcg==='pokemon'?' · appui long : holo / reverse':''}`}
/* appui long sur une carte : choisir normale, holo ou reverse */
function pickSheet(id){
 const c=OPEN?.cards.find(x=>x.id===id);if(!c)return;const P=PICK[id]||(PICK[id]={n:0,h:0,r:0});
 const t=DET[id],k=OPEN.tcg,has=t?.has||(k==='pokemon'?{n:true,h:true,r:true}:{n:true,h:k==='riftbound',r:false});
 const row=(q,l,ic)=>`<div class="cr"><span class="lbl">${ic||''}${l}</span><span class="step"><button data-pq="${q}" data-d="-1" aria-label="Retirer ${l}">−</button><output>${P[q]||0}</output><button data-pq="${q}" data-d="1" aria-label="Ajouter ${l}">+</button></span></div>`;
 sheet(`<div class="sx">${cImg(c.id,c.img,'low')?`<img alt="" src="${esc(cImg(c.id,c.img,'low'))}" style="width:78px;border-radius:6px">`:''}<div class="sxt"><h2>${esc(c.name)}</h2><p class="note" style="margin:0">n° ${esc(c.lid||'')} · obtenue dans ce booster</p></div></div>
  <div data-pid="${esc(id)}">${has.n?row('n','Normale'):''}${has.h?row('h',k==='pokemon'?'Holo':'Foil',`<i class="b-h">${I.star}</i>`):''}${has.r?row('r','Reverse',`<i class="b-r">${I.rev}</i>`):''}</div>
  <button class="btn" data-act="sclose">OK</button>`);
}
let LP=null,LPdone=false,LPopen=false,LPo=null;
/* glisser une carte sur « Souhaits » (barre du bas) : appui long, puis on déplace la carte et on la lâche sur le cœur */
let DG=null,DGt=null,DGs=null,DRAGGED=false;
const dgList=ctx=>ctx==='v'?VIEW:ctx==='s'?SRES:ctx==='w'?WL:TOP;
function dgEnd(drop){clearTimeout(DGt);DGt=null;DGs=null;if(!DG)return;const{c,el}=DG;DG=null;el.remove();const w=$('#dkw');w?.classList.remove('drop','hot');
 if(drop&&c&&FRIEND){toast('Consultation seulement.')}else if(drop&&c){const e=entry(c);if(e.w)toast('Déjà dans tes souhaits.');else{e.w=true;e.u=Date.now();save();PAGER?.draw();
  toast(`${c.name} ajoutée aux souhaits.`,'Annuler',()=>{const x=S.cards[c.id];if(!x)return;x.w=false;x.u=Date.now();if(!qty(x))delete S.cards[c.id];save();PAGER?.draw()});
  w?.animate?.([{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:350})}}
 setTimeout(()=>{DRAGGED=false},80)}
document.addEventListener('pointerdown',e=>{if(QUICK||e.button>0||M)return;const b=e.target.closest('.pk[data-open]');if(!b||b.dataset.ctx==='w')return;
 DGs={x:e.clientX,y:e.clientY,b};clearTimeout(DGt);
 DGt=setTimeout(()=>{if(!DGs)return;const c=dgList(b.dataset.ctx)?.[+b.dataset.open];if(!c)return;DRAGGED=true;
  const el=document.createElement('div');el.className='dragc';const im=b.querySelector('img');el.innerHTML=im?`<img alt="" src="${esc(im.src)}">`:`<span class="nm">${esc(c.name)}</span>`;
  el.style.left=DGs.x+'px';el.style.top=DGs.y+'px';document.body.appendChild(el);DG={c,el};$('#dkw')?.classList.add('drop');navigator.vibrate?.(15)},380)});
document.addEventListener('pointermove',e=>{if(DGs&&!DG&&Math.hypot(e.clientX-DGs.x,e.clientY-DGs.y)>10){clearTimeout(DGt);DGs=null}
 if(!DG)return;e.preventDefault();DG.el.style.left=e.clientX+'px';DG.el.style.top=e.clientY+'px';
 const w=$('#dkw');if(w){const r=w.getBoundingClientRect(),m=18;w.classList.toggle('hot',e.clientX>r.left-m&&e.clientX<r.right+m&&e.clientY>r.top-m-30&&e.clientY<r.bottom+m)}},{passive:false});
document.addEventListener('pointerup',()=>dgEnd(!!$('#dkw')?.classList.contains('hot')));
document.addEventListener('pointercancel',()=>dgEnd(false));
document.addEventListener('touchmove',e=>{if(DG)e.preventDefault()},{passive:false});
document.addEventListener('click',e=>{if(DRAGGED&&e.target.closest('.pk')){e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('contextmenu',e=>{if(e.target.closest('.pk'))e.preventDefault()});
document.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-open][data-ctx="v"]');if(!b||!QUICK)return;LPopen=false;clearTimeout(LPo);LPo=setTimeout(()=>{LPopen=true;openCard(VIEW,+b.dataset.open)},480)});
['pointerup','pointercancel','pointerleave'].forEach(t=>document.addEventListener(t,()=>clearTimeout(LPo)));
document.addEventListener('contextmenu',e=>{if(QUICK&&e.target.closest('[data-open]'))e.preventDefault()});
document.addEventListener('click',e=>{if(e.target.id==='toastb'&&toastFn){const f=toastFn;toastFn=null;$('#toast').hidden=true;f()}},true);
document.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-pick]');if(!b||e.target.closest('[data-unpick]'))return;LPdone=false;clearTimeout(LP);LP=setTimeout(()=>{LPdone=true;pickSheet(b.dataset.pick)},480)});
['pointerup','pointercancel','pointerleave'].forEach(t=>document.addEventListener(t,()=>clearTimeout(LP)));
document.addEventListener('contextmenu',e=>{if(e.target.closest('[data-pick]'))e.preventDefault()});
function openDone(s,picks){
 const ids=Object.keys(picks).filter(k=>pq(picks[k])>0);let n=0;
 for(const id of ids){const c=OPEN?.cards.find(x=>x.id===id)||{id},P=picks[id];
  const e=S.cards[id]||(S.cards[id]={n:0,h:0,r:0,w:false,tcg:OPEN?.tcg||tcgOf(id),name:c.name,lid:c.lid,img:c.img||'',set:OPEN?.set||'',setName:OPEN?.setName||''});
  for(const q of['n','h','r'])e[q]=(e[q]||0)+(P[q]||0);e.u=Date.now();n+=pq(P);if(DET[id])snap(DET[id])}
 s.qty--;if(s.qty<=0)s.del=true;s.u=Date.now();save();
 PICK={};OPEN=null;
 toast(n?`${n} carte${n>1?'s':''} ajoutée${n>1?'s':''} au classeur.`:'Booster retiré du stock.');
 go('boosters');
 if(ids.length)pool(ids,4,async id=>{await detail(id)}).then(()=>save(true));
}

/* ---------- prochaines sorties ---------- */
function vNews(){
 title('Prochaines sorties');tools(`<button class="ib" data-act="addrel" aria-label="Ajouter une sortie">${I.plus}</button>`);
 const today=ymd(),ord=Object.keys(TCG);
 const L=allRel().sort((a,b)=>ord.indexOf(a.tcg)-ord.indexOf(b.tcg)||a.date.localeCompare(b.date));
 const items=[];let g='';for(const r of L){if(r.tcg!==g){items.push({hdr:TCG[r.tcg]?.n||r.tcg});g=r.tcg}items.push(r)}
 app.innerHTML=`<div class="view narrow"><div class="grow" id="pv"></div><p class="note" style="margin:0;flex:none">Dates relevées chaque nuit chez TCGdex, RiftHunt et sur le site officiel One Piece. Ajoute les autres avec +.</p></div>`;
 pager($('#pv'),'journal',items,r=>{if(r.hdr)return `<div class="hdr">${esc(r.hdr)}</div>`;const d=Math.round((parseYmd(r.date)-parseYmd(today))/DAY);
  return `<div class="rw"><span class="ti">${tcgIc(r.tcg)}</span><span class="tx"><b>${esc(r.name)}</b><small>${esc(fdate(r.date))}</small></span><span class="d"><small>${d===0?'aujourd’hui':'J-'+d}</small></span><button class="mini" data-act="reldel" data-id="${esc(r.id)}" aria-label="Supprimer">×</button></div>`},
  {mode:'row',minW:9999,rowH:58,gap:8,empty:'Aucune sortie à venir. Touche + pour en ajouter.'});
}
function relForm(){
 sheet(`<h2>Nouvelle sortie</h2><form class="form" id="relf">
  <label>TCG<select name="tcg">${Object.entries(TCG).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('')}</select></label>
  <label>Date<input name="date" type="date" required></label>
  <label class="full">Nom<input name="name" required></label>
  <div class="row full"><button class="btn" type="submit">Ajouter</button></div></form>`);
}

/* ---------- souhaits : cartes et boosters, par TCG ---------- */
let WL=[],TOP=[],WT='',WK='c';
function vWish(){
 title('Souhaits');
 const cards=Object.entries(S.cards).filter(([,e])=>e.w).map(([id,e])=>({id,lid:e.lid,name:e.name,img:e.img,e,tcg:tcgOf(id,e)}));
 const packs=S.wpacks.filter(p=>!p.del),has=k=>cards.some(c=>c.tcg===k)||packs.some(p=>p.tcg===k);
 if(!WT)WT=Object.keys(TCG).find(has)||'pokemon';
 const C=cards.filter(c=>c.tcg===WT).sort((a,b)=>(b.e.pn||0)-(a.e.pn||0)),P=packs.filter(p=>p.tcg===WT);
 const tc=C.reduce((s,c)=>s+(c.e.pn||0),0),tp=P.reduce((s,p)=>s+(p.cur||0),0);
 tools(WK==='c'?`<button class="ib" data-act="refreshwish" aria-label="Actualiser les prix">${I.rev}</button>`:`<button class="ib" data-act="addwp" aria-label="Ajouter un booster souhaité">${I.plus}</button>`);
 WL=C;
 app.innerHTML=`<div class="view" style="gap:10px">
  <div class="seg tc">${Object.keys(TCG).map(k=>`<button data-wt="${k}" aria-pressed="${k===WT}" aria-label="${esc(TCG[k].n)}">${tcgIc(k)}<span>${esc(TCG[k].n.replace(' Mythos',''))}</span></button>`).join('')}</div>
  <div class="seg"><button data-wk="c" aria-pressed="${WK==='c'}">Cartes · ${C.length}${C.length?' · '+eur(tc):''}</button><button data-wk="b" aria-pressed="${WK==='b'}">Boosters · ${P.length}${P.length?' · '+eur(tp):''}</button></div>
  <div class="grow" id="pv"></div></div>`;
 if(WK==='c')pager($('#pv'),'souhaits-'+WT,C,(c,i)=>pocket(c,i,'w').replace('pk miss','pk').replace(/<span class="ln">.*?<\/span><\/button>$/,`<span class="ln"><span>${esc(c.lid||'')}</span><span style="color:var(--hd)">${eur(c.e.pn)}</span></span></button>`).replace('<span class="slot">',`<span class="slot">${alertHit(c.e)?`<span class="alr">${I.bell}Prix atteint</span>`:c.e.tg!=null?`<span class="alr off">${I.bell}${eur(c.e.tg)}</span>`:''}`),
  {mode:'card',ratio:88/63,extra:18,gap:8,empty:WT==='naruto'?'Ouvre une carte de ton classeur Naruto et touche le cœur.':'Ouvre une carte et touche le cœur pour l’ajouter ici.'});
 else pager($('#pv'),'wpacks-'+WT,P,p=>`<button class="rw" data-act="wp" data-id="${esc(p.id)}"><span class="pk2">${packArt(p)}</span><span class="tx"><b>${esc(p.ext)}</b><small>${esc(TCG[p.tcg]?.n||'')}</small></span><span class="pr"><span>${p.tg!=null?(wpHit(p)?'<span style="color:var(--orange)">Prix atteint</span>':'Cible '+eur(p.tg)):'Prix actuel'}</span><b>${p.cur!=null?eur(p.cur):'—'}</b></span></button>`.replace('class="rw"',wpHit(p)?'class="rw hit"':'class="rw"'),
  {mode:'row',minW:340,rowH:62,gap:8,empty:'Touche + pour ajouter un booster que tu veux.'});
}
/* ---------- mes doubles : exemplaires en trop, pour échanger ou revendre ---------- */
let DBT='';const extraVal=e=>{const q=qty(e);return q>1?val(e)*(q-1)/q:0};
function dblList(k){return owned().filter(([id,e])=>qty(e)>=2&&(!k||tcgOf(id,e)===k)).map(([id,e])=>({id,lid:e.lid,name:e.name,img:e.img,e,tcg:tcgOf(id,e),x:qty(e)-1,v:extraVal(e)})).sort((a,b)=>b.v-a.v||b.x-a.x)}
function vDoubles(){
 title('Mes doubles');tools('');
 const all=dblList(''),has=k=>all.some(c=>c.tcg===k);if(!DBT||!has(DBT))DBT=Object.keys(TCG).find(has)||'pokemon';
 const C=all.filter(c=>c.tcg===DBT),nx=C.reduce((s,c)=>s+c.x,0),tv=C.reduce((s,c)=>s+c.v,0);WL=C;
 app.innerHTML=`<div class="view" style="gap:10px">
  <div class="seg tc">${Object.keys(TCG).map(k=>`<button data-dbt="${k}" aria-pressed="${k===DBT}" aria-label="${esc(TCG[k].n)}">${tcgIc(k)}<span>${esc(TCG[k].n.replace(' Mythos',''))}</span></button>`).join('')}</div>
  <p class="note" style="margin:0">${C.length?`${C.length} carte${C.length>1?'s':''} en double · ${nx} exemplaire${nx>1?'s':''} en trop${tv?` · <b style="color:#0f8a6a">${eur(tv)}</b>`:''}`:'Aucun double pour ce jeu.'}</p>
  <div class="grow" id="pv"></div></div>`;
 pager($('#pv'),'doubles-'+DBT,C,(c,i)=>pocket(c,i,'w').replace('pk miss','pk').replace(/<span class="ln">.*?<\/span><\/button>$/,`<span class="ln"><span>×${c.x+1}</span><span style="color:var(--hd)">${c.v?eur(c.v):''}</span></span></button>`),
  {mode:'card',ratio:88/63,extra:18,gap:8,empty:'Quand tu as une carte en plusieurs exemplaires, elle apparaît ici.'});
}
