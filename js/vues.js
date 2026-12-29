/* Classeur TCG — vues */
/* ---------- pagination « une page = un écran » ---------- */
const PAGE={};
function pager(el,key,items,cell,o){
 // o: {mode:'card'|'tile'|'row', minW, ratio, extra, gap}
 el.innerHTML=`<div class="pager"><div class="pgv"></div><div class="pgn"><button data-pg="-1" aria-label="Page précédente">${I.prev}</button><button type="button" class="pgk" aria-label="Choisir une page"><span></span></button><button data-pg="1" aria-label="Page suivante">${I.next}</button></div></div>`;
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
  v.innerHTML=slice.length?slice.map((it,i)=>{let h=cell(it,p*per+i).replace(/ loading="lazy"/g,' decoding="sync"');if(spine){const c=i%cols;const blk=Math.floor(c/3);const col=c+blk+1,row=Math.floor(i/cols)+1;h=h.replace(/^<(\w+)/,`<$1 style="grid-column:${col};grid-row:${row}"`)}return h}).join(''):`<p class="empty">${esc(o.empty||'Rien ici pour le moment.')}</p>`;
  if(!slice.length)v.style.gridTemplateColumns='1fr';
  nav.style.visibility=pages<2?'hidden':'';nav.querySelector('span').textContent=`Page ${p+1} / ${pages}`;
  nav.firstChild.disabled=p===0;nav.lastChild.disabled=p>=pages-1;
  // images des pages voisines chargées d'avance : la page suivante s'affiche d'un coup, sans clignoter
  clearTimeout(v._pf);v._pf=setTimeout(()=>{for(const q of [p+1,p-1,p+2])if(q>=0&&q<pages)items.slice(q*per,q*per+per).forEach((it,i)=>{const m=/ src="([^"]+)"/.exec(cell(it,q*per+i));if(m){const im=new Image();im.src=m[1].replace(/&amp;/g,'&');im.decode?.().catch(()=>{})}})},150);
 };
 const go=d=>{const p=(PAGE[key]||0)+d;if(p<0||p>=pages)return;PAGE[key]=p;
  // page qui tourne : l'ancienne page pivote sur la reliure pendant que la nouvelle apparaît dessous
  let old=null;if(o.mode==='card'&&!RM()){box.querySelectorAll('.flip').forEach(x=>x.remove());old=v.cloneNode(true);old.classList.remove('under');old.classList.add('flip',d>0?'flipN':'flipP');Object.assign(old.style,{position:'absolute',top:v.offsetTop+'px',left:v.offsetLeft+'px',width:v.offsetWidth+'px',height:v.offsetHeight+'px'});old.insertAdjacentHTML('beforeend','<i class="fsh"></i>')}
  draw();if(old){box.appendChild(old);v.classList.remove('under');void v.offsetWidth;v.classList.add('under');old.addEventListener('animationend',()=>old.remove(),{once:true});setTimeout(()=>old.remove(),900)}};
 nav.querySelector('.pgk').addEventListener('click',()=>{const c=PAGE[key]||0;sheet(`<h2>Page</h2><div class="pgg">${Array.from({length:pages},(_,i)=>`<button type="button" data-pgn="${i}"${i===c?' aria-current="true"':''}>${i+1}</button>`).join('')}</div>`);
  const g=$('#sheet .pgg');g.addEventListener('click',e=>{const b=e.target.closest('[data-pgn]');if(!b)return;closeSheet();const d=+b.dataset.pgn-(PAGE[key]||0);if(d)go(d)});g.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})});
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
// Noël : du 1er au 29 décembre 2026, bonnet sur le G du titre de l'accueil et guirlande sur le menu du bas (retiré tout seul le 30)
const XMAS=false;/* retiré avec le thème Zen */
if(XMAS){document.documentElement.classList.add('xmas');const g=()=>{const d=document.getElementById('dock');if(d&&!d.querySelector('.garl'))d.insertAdjacentHTML('afterbegin','<span class="garl" aria-hidden="true"><i></i><i></i><i></i></span>')};if(document.readyState==='loading')addEventListener('DOMContentLoaded',g);else g()}
function title(t){const h=$('#ttl');if(XMAS&&t==='Classeur TCG')h.innerHTML='Classeur TC<span class="xg">G</span>';else h.textContent=t;document.title=t==='Classeur TCG'?t:t+' · Classeur TCG'}
function render(){
 route=location.hash.slice(1)||'accueil';
 {const D=$('#dock');if(D&&!D.dataset.ok){D.dataset.ok=1;const L={accueil:['home','Accueil'],recherche:['cam','Scanner'],souhaits:['heart','Souhaits'],decks:['deck','Decks'],reglages:['menu','Plus']};D.querySelectorAll('[data-tab]').forEach(b=>{const[i,t]=L[b.dataset.tab];b.innerHTML=I[i]+'<span>'+t+'</span>'+(b.tagName==='LABEL'?'<input type="file" accept="image/*" capture="environment" id="dockscan" hidden>':'')})}
  const top={ami:'reglages',amis:'reglages',tableau:'accueil',achats:'accueil'}[decodeURIComponent(route).split('-')[0]]||decodeURIComponent(route).split('-')[0];D?.querySelectorAll('[data-tab]').forEach(b=>{if(b.dataset.tab===top)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})
  // pastille sur le cœur du bas : nombre de souhaits sous leur prix cible
  {const w=$('#dkw'),n=FRIEND?0:Object.values(S.cards||{}).filter(alertHit).length+(S.wpacks||[]).filter(wpHit).length;if(w){let b=w.querySelector('.dkb');if(n){if(!b){b=document.createElement('b');b.className='dkb';w.append(b)}b.textContent=n>9?'9+':n;w.setAttribute('aria-label',`Souhaits, ${n} sous ton prix cible`)}else{b?.remove();w.removeAttribute('aria-label')}}}}
 if(PAGER){PAGER.ro.disconnect();PAGER=null}
 friendBar();
 $('#back').hidden=route==='accueil'&&!FRIEND;$('#sync').hidden=false;tools('');
 const r=decodeURIComponent(route);
 if(r==='quetes-essai'){S.ui=S.ui||{};S.ui.quetes=!S.ui.quetes;save(true);toast(S.ui.quetes?'Quêtes activées':'Quêtes désactivées');location.replace(S.ui.quetes?'#quetes':'#reglages');return}
 if(r==='quetes'||r.startsWith('quetes-')){if(typeof vQuetes!=='function')return;/* quetes.js pas encore chargé : il relance l'affichage */vQuetes(r.slice(7));return}
 if(r==='nouvel-accueil'){S.ui=S.ui||{};S.ui.home2=!S.ui.home2;save(true);toast(S.ui.home2?'Nouvel accueil activé':'Accueil actuel rétabli');location.replace('#accueil');return}
 if(r==='accueil'){if(S.ui?.home2&&!FRIEND)vHome2();else vHome()}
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
 else if(r==='reglages'||r.startsWith('reglages-'))vSettings(r.slice(9));
 else if(r==='achats')vAchats();
 else if(r==='decks'||r.startsWith('decks-'))vDecks(r.slice(6));
 else if(r==='amis')vFriends();
 else if(r.startsWith('ami-'))vFriend(r.slice(4));
 else if(r.startsWith('tcg-'))vXSets(r.slice(4));
 else if(r.startsWith('mine-'))vMine(r.slice(5));
 else if(/^x-[a-z]+-/.test(r)){const k=r.split('-')[1];vXSet(k,r.slice(3+k.length))}
 else vHome();
}
const DISCORD_URL='https://discord.gg/vhRTmKnsK';
const TB={search:`<button class="ib" data-go="recherche" aria-label="Rechercher">${I.search}</button>`,dash:`<button class="ib" data-go="tableau" aria-label="Tableau de bord" title="Tableau de bord">${I.dash}</button>`,discord:`<a class="ib dsci" href="${DISCORD_URL}" target="_blank" rel="noopener" aria-label="Serveur Discord de l’appli" title="Serveur Discord">${I.discord}</a>`};

/* ---------- accueil ---------- */
/* sorties : celles saisies par Adrien + celles relevées chaque nuit (data/releases.json) */
let AUTOREL=LS.get('ctcg-rel',null);
async function loadRel(){if(AUTOREL&&Date.now()-AUTOREL.t<6*36e5)return;try{const d=await xget('releases.json');AUTOREL={t:Date.now(),list:d.list||[]};LS.set('ctcg-rel',AUTOREL);if(route==='accueil'||route==='journal')render()}catch(e){}}
function allRel(){/* plus de suppression : les sorties retirées auparavant (par erreur) réapparaissent */const today=ymd(),gone=new Set(),mine=S.releases.filter(r=>r.name&&r.date&&!r.rm),key=r=>{const c=/^((?:op|eb|prb|st|peb)-?\d+)/i.exec(r.name||'');return r.tcg+'|'+(c?c[1].toLowerCase().replace('-',''):norm(r.name).replace(/[^a-z0-9]/g,'').slice(0,18))};
 const seen=new Set(mine.map(key)),auto=(AUTOREL?.list||[]).filter(r=>!gone.has(r.id)&&!seen.has(key(r)));
 return mine.concat(auto).filter(r=>r.date>=today)}
function nextRel(){const today=ymd(),m={};for(const r of allRel().sort((a,b)=>a.date.localeCompare(b.date)))if(!m[r.tcg])m[r.tcg]=r;return Object.keys(TCG).map(k=>m[k]).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date))}
const relJ=s=>{const n=Math.round((parseYmd(s)-parseYmd(ymd()))/DAY);return n<=0?'aujourd’hui':'J-'+n};
const sdate=s=>fdate(s).replace(/ \d{4}$/,'');
/* couleur de la valeur sur l'accueil : vert si elle a monté depuis une semaine, rouge si elle a baissé */
function hTrend(v){const H=(FRIEND?null:S.hist?.cv)||[];if(!H.length||!v)return '';const lim=ymd(new Date(Date.now()-7*864e5));let o=null;for(const[d,x]of H){if(d<=lim)o=x}if(o==null)o=H[0][1];if(H.length<2&&H[0][0]===ymd())return '';return v>o*1.001?'up':v<o*.999?'dn':''}
function hPct(v){const c=hTrend(v);if(!c)return '';const H=S.hist.cv,lim=ymd(new Date(Date.now()-7*864e5));let o=H[0][1];for(const[d,x]of H)if(d<=lim)o=x;const p=(v-o)/o*100,r=Math.abs(p)<10?Math.round(p*10)/10:Math.round(p);return `<small>${p>0?'+':'−'}${String(Math.abs(r)).replace('.',',')} %</small>`}
function vHome(){cutOldLogos();
 title('Classeur TCG');tools(FRIEND?TB.search:TB.search+TB.dash);const T=totals();recordTotals(T);
 const pk=owned().length,nx=nextRel();
 const per={},pv={};for(const[id,e]of owned()){const t=tcgOf(id,e);per[t]=(per[t]||0)+1;pv[t]=(pv[t]||0)+val(e)}
 const hits=Object.values(S.cards).filter(alertHit).length+S.wpacks.filter(wpHit).length;
 const tile=k=>{const c=per[k]||0,v=FRIEND?.hide?0:Math.round(pv[k]||0),n=c?`${c} carte${c>1?'s':''}${v?`<i> · ${v.toLocaleString('fr-FR')} €</i>`:''}`:'Ouvrir';
  const bg=tileBg(k);
  return `<button class="tcg neon" data-k="${k}" data-go="${k==='pokemon'?'pokemon':'tcg-'+k}" aria-label="${esc(TCG[k].n)}">${tileBgHTML(k)}<span class="ic${hasLogo(k)?' pic':''}">${tcgIc(k)}</span><b>${esc(TCG[k].n)}</b><small>${n}</small></button>`};
 app.innerHTML=`<div class="view scroll home">
  <div class="hgreet"><h2>${FRIEND?'Collection de '+esc(FRIEND.pseudo):'Mes collections'}</h2>${FRIEND?.hide?'<span class="note">valeur masquée</span>':`<button class="hpill ${hTrend(T.cv)}" data-go="tableau" aria-label="Valeur de la collection : ${eur(T.cv)}. Plus d’infos dans le tableau de bord">${eur(T.cv)}${hPct(T.cv)}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.01"/></svg></button>`}</div>
  ${FRIEND?'':homeStrip()}
  <div class="tcgs jl">${(FRIEND?Object.keys(TCG):myTcgs()).map(tile).join('')}</div>

  ${FRIEND?(()=>{const wc=Object.values(S.cards).filter(e=>e?.w).length,wb=(S.wpacks||[]).filter(p=>!p.del).length;return `<button class="rel fw" data-go="souhaits"><span class="l"><span class="lab">${I.heart}Souhaits de ${esc(FRIEND.pseudo)}</span><span>Voir ›</span></span><span class="rch"><span class="note">${wc||wb?`${wc} carte${wc>1?'s':''}${wb?` · ${wb} booster${wb>1?'s':''}`:''}`:'Aucun souhait pour le moment.'}</span></span></button>`})():`<button class="rel" data-go="journal"><span class="l"><span class="nx">${I.calp}${nx.length?'Prochaine sortie':'Prochaines sorties'}</span><span class="nx">${nx.length?`${tcgIc(nx[0].tcg)}${esc(sdate(nx[0].date))} · ${relJ(nx[0].date)}`:''}${I.chev}</span></span></button>`}
  ${FRIEND?'':`<button class="bcase big" data-go="boosters"><span class="bhead"><span class="t"><b>Mes boosters</b><small>${T.sq} en stock${T.sc?' · '+eur(T.sc):''}</small></span><span class="chev">${I.chev}</span></span><span class="bfan">${(()=>{const L=S.sealed.filter(x=>!x.del).sort((a,b)=>(!!packKey(b)||!!b.img)-(!!packKey(a)||!!a.img)||(b.cur??0)*b.qty-(a.cur??0)*a.qty||b.qty-a.qty).slice(0,7);return L.length?`<span class="bstk" style="--n:${L.length}">${L.map((x,i)=>`<span style="--i:${i}">${packArt(x)}</span>`).join('')}</span>`:`<span class="bempty">${ART.booster}<small>Ajoute tes boosters</small></span>`})()}</span></button>`}

 </div>`;
}
// images trouvées après coup : recopiées sur les cartes possédées ou souhaitées qui n'en avaient pas
function imgsToOwned(cards){if(FRIEND)return;let n=0;for(const c of cards||[]){const e=S.cards[c.id];if(e&&c.img&&!e.img){e.img=c.img;n++}}if(n)save(true)}
/* fond des tuiles de l'accueil : une carte choisie dans les classeurs, derrière le logo */
let BGPICK=null;
const bgOf=k=>{const v=S.ui?.bg?.[k];return !v?null:typeof v==='string'?{id:v}:v};
function tileBg(k){const v=bgOf(k);if(!v?.id)return '';const e=S.cards[v.id];return cImg(v.id,e?.img||String(v.img||'').replace(/\/(high|low)\.webp$/,''),'high')||''}
function tileBgHTML(k){const bg=tileBg(k);return bg?`<span class="tbgw${k!=='pokemon'?' ot':bgOf(k)?.fa?' fa':''}"><span class="tbg" style="background-image:url('${esc(bg)}')"></span></span>`:''}
function bgSheet(k){const v=bgOf(k);
 sheet(`<h2>Fond de la tuile ${esc(TCG[k].n)}</h2><p class="note" style="margin:0">Ouvre les classeurs et touche n’importe quelle carte, possédée ou non : elle s’affichera derrière le logo, en transparence, sans être ajoutée à ta collection.</p>
  ${v?`<p class="note" style="margin:0">Actuellement : <b>${esc(v.name||S.cards[v.id]?.name||'carte choisie')}</b></p>`:''}
  <button class="btn" data-act="bgbrowse" data-k="${k}">Choisir dans mes classeurs</button>
  ${v?`<button class="btn alt" data-bg="${k}|">Retirer le fond</button>`:''}
  <div class="row"><button class="btn alt" data-act="sclose">Fermer</button></div>`)}
let PAGE_KEEP=null;
function bgBrowse(k){BGPICK=k;PAGE_KEEP=Object.assign({},PAGE);document.body.classList.add('pickbg');closeSheet();go(k==='pokemon'?'pokemon':'tcg-'+k);friendBar()}
const pageBack=()=>{if(PAGE_KEEP){for(const k of Object.keys(PAGE))if(k.startsWith('set-'))delete PAGE[k];Object.assign(PAGE,PAGE_KEEP);PAGE_KEEP=null}};
function bgCancel(){BGPICK=null;pageBack();document.body.classList.remove('pickbg');friendBar();go('reglages-apparence')}
function pickBg(c){const k=BGPICK;BGPICK=null;pageBack();document.body.classList.remove('pickbg');if(!c)return;const e=S.cards[c.id],rar=DET[c.id]?.rar||c.rar||e?.rar||'';setBg(k,c.id,e?.img||c.img||'',e?.name||c.name,/illustration|spéciale|special|hyper|secr[eè]te|full|alt|parall|manga|gold|or\b/i.test(rar)?1:0);friendBar();go('accueil')}
function setBg(k,id,img,name,fa){S.ui=Object.assign({},S.ui,{bg:Object.assign({},S.ui?.bg,{[k]:id?{id,img:img||'',name:name||'',fa:fa||0}:null}),u:Date.now()});save();closeSheet();render();toast(id?'Fond de la tuile enregistré.':'Fond retiré.')}
/* bandeau de l'accueil : 3 widgets au choix (js/widgets.js) */
let HS=[];
const RM=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Pokémon : séries puis extensions, en bandeaux illustrés ---------- */
async function needSeries(){
 if(!ENS||Date.now()-ENS.t>=7*DAY)loadEN().then(()=>{if(route.startsWith('serie-')||route==='pokemon')PAGER?.draw()});
 if(SERIES)return true;
 app.innerHTML='<div class="view"><p class="empty">Chargement des extensions…</p></div>';
 try{await loadSeries();return true}catch(e){app.innerHTML=`<div class="view">${netErr()}</div>`;return false}
}
const CMPL=`<span class="cmpl">${'★'} Complète</span>`;
function band(o){const dn=o.pct>=100;if(o.ext)return `<button class="band ext${o.own?' own':''}${dn?' done':''}" data-go="${esc(o.go)}" aria-label="${esc(o.name)}"><span class="tx"><b>${esc(o.name)}</b><small>${dn?CMPL:''}${o.sub}</small><span class="pg"><i style="width:${o.pct}%"></i></span></span><span class="lg">${o.logo?`<img loading="lazy" alt="${esc(o.code||o.name)}" src="${esc(o.logo)}.webp" onload="if(/pokemontcg/.test(this.src)&&this.naturalHeight>this.naturalWidth*1.2)this.onerror()" onerror="this.onerror=null;${o.pack?`this.className='lgp';this.src='${esc(o.pack)}'`:`this.replaceWith(Object.assign(document.createElement('span'),{textContent:this.alt}))`}">`:o.pack?`<img class="lgp" alt="" src="${esc(o.pack)}">`:`<span>${esc(o.code||'')}</span>`}</span></button>`;
 return `<button class="band${o.own?' own':''}${dn?' done':''}" data-go="${esc(o.go)}" aria-label="${esc(o.name)}"><span class="art${o.fit?' fit':''}" data-art="${o.fit?'':esc(o.art||'')}"${o.img?` style="background-image:url('${esc(o.img)}')"`:''}></span>${o.cnt?`<span class="lgw"><span class="lg">${logoImg(o.logo,o.code||o.name)}</span><small class="lgc">${esc(o.cnt)}</small></span>`:`<span class="lg">${logoImg(o.logo,o.code||o.name)}</span>`}<span class="tx"><b>${esc(o.name)}</b><small>${dn?CMPL:''}${o.sub}</small><span class="pg"><i style="width:${o.pct}%"></i></span></span></button>`}
const bandOpt=()=>({mode:'row',minW:340,rowH:innerWidth>=720?78:68,gap:10});
const pct=(o,t)=>t?Math.min(100,Math.round(o/t*100)):0;
/* logos des séries sans logo officiel TCGdex (réutilise ceux fournis par Adrien) */
const SERLOGO={'Wizards':'img/ext/pk-base1',"McDonald's":'img/ext/pk-mcdo','Ligue Pokémon':'img/ext/pk-ligue','Promos':'img/ext/pk-promo','Divers':'img/ext/pk-pokemon','Jumbos':'img/ext/pk-jumbo','World Championships':'img/ext/pk-wc00','Kit du Dresseur':'img/ext/pk-kit'};
async function vSeries(){
 title('Pokémon');tools(TB.search);
 if(!await needSeries()||route!=='pokemon')return;
 const own=ownedBySet(),vals=valBySet();
 app.innerHTML=`<div class="view">${mineRow('pokemon')}<div class="grow" id="pv"></div></div>`;
 const arts=[];
 const FS=FRIEND?friendSets():null;
 pager($('#pv'),'series',PCD.map((g,gi)=>[g,gi]).filter(([g])=>!FS||g[2].some(e=>e[2].some(id=>FS.has(id)))),([g,gi])=>{const ex=g[2],ids=ex.flatMap(e=>e[2]),o=ids.reduce((a,id)=>a+(own[id]||0),0),tot=extTot(ids);
  const first=ex.find(e=>e[2].length&&setInfo(e[2][0])),x=first?setInfo(first[2][0]):null;if(x)arts.push(x);
  const sl=SERIES.list.find(r=>r.id===g[1]);
  return band({go:'serie-'+gi,name:g[0],code:g[0],logo:SERLOGO[g[0]]||sl?.logo,own:o,pct:pct(o,tot),art:x?.id,img:MYSER[g[0]]||(x?extArt(x):''),fit:!!MYSER[g[0]],cnt:`${ex.length} extension${ex.length>1?'s':''}`,sub:`${tot?`${o} / ${tot}`:''}${vtag(ids.reduce((a,id)=>a+(vals[id]||0),0))}`.replace(/^ · /,'')})},Object.assign(bandOpt(),FS?{empty:FRIEND.pseudo+' n’a pas encore de carte Pokémon.'}:{}));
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
 const FS=FRIEND?friendSets():null;
 pager($('#pv'),'serie-'+gi,g[2].filter(e=>!FS||e[2].some(id=>FS.has(id))).filter(e=>relOf(PKREL[e[0]])!=='hide'),([code,name,ids])=>{const x=ids.length?setInfo(ids[0]):null,o=ids.reduce((a,id)=>a+(own[id]||0),0),tot=extTot(ids),soon=relOf(PKREL[code])==='soon';
  if(soon)return `<button disabled class="band ext soon"><span class="tx"><b>${esc(name)}</b><span class="soonp">Sortie le ${esc(fdate(PKREL[code]))}</span></span><span class="lg">${PKLOGO[code]?logoImg('img/ext/pk-'+PKLOGO[code],code):`<span>${esc(name)}</span>`}</span></button>`;
  return band({ext:true,go:'ext-'+encodeURIComponent(code),name,code,logo:PKLOGO[code]?'img/ext/pk-'+PKLOGO[code]:extLogo(ids),pack:(MYPACKS['pokemon:'+code]||[])[0],own:o,pct:pct(o,tot),sub:ids.length?`${o} / ${tot||'?'} · ${pct(o,tot)} %${vtag(ids.reduce((a,id)=>a+(vals[id]||0),0))}`:'Pas encore de liste de cartes'})},bandOpt());
}

/* ---------- recherche ---------- */
let searchQ='',searchT,searchSeq=0,SRES=[],ST='all';
const XIDX={};
/* index d'un TCG à listes locales : toutes ses extensions chargées une fois */
async function xIndex(k){if(XIDX[k])return XIDX[k];const d=await xSets(k);const all=[];
 await pool(d.sets,6,async x=>{const v=await xSet(k,x.id);for(const c of v.cards)all.push({id:c.id,lid:c.lid,name:c.name,img:c.img,set:x.name,sid:x.id,cat:c.cat,col:c.x?.col})});
 return XIDX[k]=all}
function vSearch(){
 title(FRIEND?'Chez '+FRIEND.pseudo:'Recherche');tools(FRIEND?'':`<label class="ib" aria-label="Scanner une carte" title="Scanner une carte">${I.cam}<input type="file" accept="image/*" capture="environment" id="scanf0" hidden></label>`);
 app.innerHTML=`<div class="view" style="gap:10px"><div class="seg tc"><button data-st="all" aria-pressed="${ST==='all'}" style="font-weight:800">Tout</button>${Object.keys(TCG).map(k=>`<button data-st="${k}" aria-pressed="${k===ST}" aria-label="${esc(TCG[k].n)}">${tcgIc(k)}<span>${esc(TCG[k].n.replace(' Mythos',''))}</span></button>`).join('')}</div>
  <input class="sel" id="q" type="search" placeholder="${FRIEND?'Une carte de '+esc(FRIEND.pseudo)+' (nom ou numéro)':ST==='all'?'Une carte, tous jeux confondus (ex. Luffy)':ST==='pokemon'?'Extension ou carte (ex. Pikachu)':'Nom ou numéro de carte'}" value="${esc(searchQ)}" autocomplete="off" style="flex:none">
  <div id="sx" class="bar1" style="overflow-x:auto;flex-wrap:nowrap"></div><div id="sr" style="flex:1;min-height:0;display:flex;flex-direction:column"></div></div>`;
 const q=$('#q');if(!searchQ)q.focus();runSearch();
}
/* scan : photo d'une carte → lecture du numéro (OCR) → cartes correspondantes */
let OCRW=null;
async function ocr(){if(OCRW)return OCRW;await new Promise((ok,ko)=>{if(window.Tesseract)return ok();const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=ok;s.onerror=()=>ko(new Error('ocr'));document.head.appendChild(s)});OCRW=await Tesseract.createWorker(['fra','eng']);return OCRW}
// photo dans le bon sens (les téléphones enregistrent souvent la photo couchée avec une consigne de rotation)
async function loadPhoto(file){try{const u=URL.createObjectURL(file),im=new Image();im.src=u;await im.decode();const c=document.createElement('canvas'),k=Math.min(1,3000/Math.max(im.naturalWidth,im.naturalHeight));c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);return await createImageBitmap(c)}catch(e){return createImageBitmap(file,{imageOrientation:'from-image'})}}
// carte seule : on repère la zone qui se détache du fond (seuil d'Otsu) et on recadre dessus, la lecture est bien plus sûre
function cardCrop(bm){try{const W=240,H=Math.round(240*bm.height/bm.width),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bm,0,0,W,H);
 const d=x.getImageData(0,0,W,H).data,L=new Float32Array(W*H),hist=new Array(256).fill(0);for(let i=0;i<W*H;i++){const v=(d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114)|0;L[i]=v;hist[v]++}
 let sum=0;for(let t=0;t<256;t++)sum+=t*hist[t];let wB=0,sB=0,best=0,th=128;for(let t=0;t<256;t++){wB+=hist[t];if(!wB)continue;const wF=W*H-wB;if(!wF)break;sB+=t*hist[t];const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)**2;if(v>best){best=v;th=t}}
 const box=bright=>{const R=[],C=[];for(let y=0;y<H;y++){let n=0;for(let i=0;i<W;i++)if((L[y*W+i]>th)===bright)n++;R.push(n/W)}for(let i=0;i<W;i++){let n=0;for(let y=0;y<H;y++)if((L[y*W+i]>th)===bright)n++;C.push(n/H)}
  const r=R.map((v,i)=>v>.25?i:-1).filter(i=>i>=0),k=C.map((v,i)=>v>.25?i:-1).filter(i=>i>=0);if(!r.length||!k.length)return null;return{x0:k[0]/W,x1:(k[k.length-1]+1)/W,y0:r[0]/H,y1:(r[r.length-1]+1)/H}};
 const ok=b=>b&&(b.x1-b.x0)>.2&&(b.y1-b.y0)>.2&&(b.x1-b.x0)*(b.y1-b.y0)<.85&&(()=>{const a=((b.x1-b.x0)*bm.width)/((b.y1-b.y0)*bm.height);return a>.5&&a<2}).call();
 let b=box(true);if(!ok(b))b=box(false);if(!ok(b))return bm;
 {const bw=(b.x1-b.x0)*bm.width,bh=(b.y1-b.y0)*bm.height,a=bw/bh,want=a<1?.716:1.397;
  if(a>want*1.06){const nh=bw/want/bm.height,g=(nh-(b.y1-b.y0))/2;b.y0=Math.max(0,b.y0-g);b.y1=Math.min(1,b.y1+g)}
  else if(a<want/1.06){const nw=bh*want/bm.width,g=(nw-(b.x1-b.x0))/2;b.x0=Math.max(0,b.x0-g);b.x1=Math.min(1,b.x1+g)}}
 const m=.015,X0=Math.max(0,b.x0-m)*bm.width,Y0=Math.max(0,b.y0-m)*bm.height,X1=Math.min(1,b.x1+m)*bm.width,Y1=Math.min(1,b.y1+m)*bm.height,o=document.createElement('canvas');o.width=Math.round(X1-X0);o.height=Math.round(Y1-Y0);o.getContext('2d').drawImage(bm,X0,Y0,X1-X0,Y1-Y0,0,0,o.width,o.height);return o}catch(e){return bm}}
/* reconnaissance visuelle One Piece : empreinte 8×11 en couleur de la carte, comparée à celles calculées chaque nuit */
let VIS=null;
function visNorm(v){for(let c=0;c<3;c++){const o=c*88;let m=0,q=0;for(let k=0;k<88;k++)m+=v[o+k];m/=88;for(let k=0;k<88;k++){v[o+k]-=m;q+=v[o+k]*v[o+k]}q=Math.sqrt(q/88)||1;for(let k=0;k<88;k++)v[o+k]/=q}return v}
function visBox(px,ch){const v=new Float32Array(264);for(let gy=0;gy<11;gy++)for(let gx=0;gx<8;gx++){const s=[0,0,0];for(let y=0;y<8;y++)for(let i=0;i<8;i++){const p=((gy*8+y)*64+gx*8+i)*ch;s[0]+=px[p];s[1]+=px[p+1];s[2]+=px[p+2]}for(let c=0;c<3;c++)v[c*88+gy*8+gx]=s[c]/64}return v}
const VISG={};
async function visLoad(g='onepiece'){if(VISG[g])return VISG[g];const j=await fetch('data/'+g+'/vis.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}),ids=Object.keys(j.d||{}),M=new Float32Array(ids.length*264);
 ids.forEach((id,i)=>{const b=atob(j.d[id]),v=new Float32Array(264);if(j.q===4)for(let k=0;k<132;k++){const o=b.charCodeAt(k);v[2*k]=(o>>4)*16+8;v[2*k+1]=(o&15)*16+8}else for(let k=0;k<264;k++)v[k]=b.charCodeAt(k);M.set(visNorm(v),i*264)});const ix=new Map(ids.map((id,i)=>[id,i]));return VISG[g]={ids,M,ix}}
/* descripteurs de la photo (deux recadrages), calculés une fois par scan */
const photoDescs=bm=>[.03,.06].map(ins=>visDesc(bm,ins));
const corr=(d,M,o)=>{let s=0;for(let k=0;k<264;k++)s+=d[k]*M[o+k];return s/264};
/* empreinte d'une image de carte en ligne (Pokémon : pas d'empreintes préparées), via un relais qui autorise la lecture des pixels */
const IMGD=new Map();
async function imgDescOf(url){if(!url)return null;if(IMGD.has(url))return IMGD.get(url);const p=(async()=>{try{const u='https://images.weserv.nl/?url='+encodeURIComponent(url.replace(/^https?:\/\//,''))+'&w=160&output=png';const b=await fetch(u).then(r=>{if(!r.ok)throw 0;return r.blob()});const bm=await createImageBitmap(b);return visDesc(bm,0)}catch(e){return null}})();IMGD.set(url,p);return p}
function visDesc(src,inset){const c=document.createElement('canvas');c.width=64;c.height=88;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';
 const ix=src.width*inset,iy=src.height*inset;x.drawImage(src,ix,iy,src.width-2*ix,src.height-2*iy,0,0,64,88);return visNorm(visBox(x.getImageData(0,0,64,88).data,4))}
// meilleures ressemblances (corrélation de 0 à 1), en essayant les 4 sens et deux recadrages
async function visMatch(bm,top=6,g='onepiece',framed=false){const V=await visLoad(g),n=V.ids.length,best=new Float32Array(n).fill(-1);
 for(const deg of framed?[0]:[0,180,90,270]){const r=deg?rot(bm,deg):bm;if(r.width>r.height*1.1)continue;
  for(const ins of [.03,.06]){const d=visDesc(r,ins);for(let i=0;i<n;i++){let s=0;const o=i*264;for(let k=0;k<264;k++)s+=d[k]*V.M[o+k];s/=264;if(s>best[i])best[i]=s}}}
 return [...best].map((s,i)=>[V.ids[i],s]).sort((a,b)=>b[1]-a[1]).slice(0,top)}
function rot(bm,deg){const c=document.createElement('canvas'),q=deg%180!==0;c.width=q?bm.height:bm.width;c.height=q?bm.width:bm.height;const x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(deg*Math.PI/180);x.drawImage(bm,-bm.width/2,-bm.height/2);return c}
function cropZ(bm,x0,x1,y0,y1,W){const sw=bm.width*(x1-x0),sh=bm.height*(y1-y0),c=document.createElement('canvas');c.width=W;c.height=Math.round(W*sh/sw);const x=c.getContext('2d');x.filter='grayscale(1) contrast(1.5)';x.imageSmoothingQuality='high';x.drawImage(bm,bm.width*x0,bm.height*y0,sw,sh,0,0,c.width,c.height);return c}
function crop2(bm,W){const k=Math.min(2,W/bm.width),c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);const x=c.getContext('2d');x.filter='grayscale(1) contrast(1.3)';x.imageSmoothingQuality='high';x.drawImage(bm,0,0,c.width,c.height);return c}
function crop(bm,y0,y1){const W=Math.min(1200,bm.width),k=W/bm.width,c=document.createElement('canvas');c.width=W;c.height=Math.round(bm.height*(y1-y0)*k);const x=c.getContext('2d');x.filter='grayscale(1) contrast(1.4)';x.drawImage(bm,0,bm.height*y0,bm.width,bm.height*(y1-y0),0,0,c.width,c.height);return c}
/* scan : la carte est reconnue en croisant ce qu'on arrive à lire —
   numéro « 025/165 », code One Piece « OP09-118 », code d'extension Pokémon (MEP, PFL…) et nom de la carte */
const SCANSTOP=new Set('pokemon nintendo creatures game freak illus basic base niveau faiblesse resistance retraite weakness retreat resistance stage evolution evolue trainer dresseur objet supporter stade energie energy regle rule'.split(' '));
function scanMsg(t){const sr=$('#sr');if(sr)sr.innerHTML=`<div class="scanld"><i class="spin"></i><p>${t}</p></div>`}
let SCANRES=false,SCANN=new Set();
/* jeu choisi avant le scan : la recherche ne porte que sur lui (plus rapide, beaucoup moins de confusions) */
let SCANG=LS.get('ctcg-scang',null);
/* les 4 jeux sont proposés au scan, même ceux masqués de l'accueil (« Mes TCG ») */
const scanGame=()=>SCANG&&TCG[SCANG]?SCANG:(myTcgs()[0]||'pokemon');
async function scanCard(file,next){if(!next)SCANN=new Set();
 const g=scanGame(),sr=$('#sr'),sx=$('#sx');if(!sr)return;sx.hidden=true;scanMsg(OCRW?'Lecture de la carte…':'Préparation de la lecture… (la première fois, l’outil se télécharge)');
 try{const framed=!!file.framed;let bm=framed?await createImageBitmap(file):cardCrop(await loadPhoto(file));const w=await ocr();scanMsg('Lecture de la carte…');
  // sens de la photo : on garde celui où la lecture est la plus sûre (mots lus avec une bonne confiance)
  const readFull=async r=>{await w.setParameters({tessedit_pageseg_mode:'11'});try{const d=(await w.recognize(crop2(r,2400))).data;return{t:d.text,good:(d.words||[]).filter(x=>x.confidence>75&&/[A-Za-zÀ-ÿ]{3,}/.test(x.text)).length}}finally{await w.setParameters({tessedit_pageseg_mode:'3'})}};
  const order=framed?[0,180]:bm.width>bm.height*1.05?[90,270,0,180]:[0,90,270,180];let ori=null;
  for(const deg of order){if(ori&&ori.good>=8)break;if(deg!==order[0])scanMsg('Lecture de la carte… (photo tournée)');const r=deg?rot(bm,deg):bm,f=await readFull(r);if(!ori||f.good>ori.good)ori={...f,r}}
  bm=ori.r;
  await w.setParameters({tessedit_pageseg_mode:'11'});let zone='';try{zone=(await w.recognize(cropZ(bm,0,.5,.86,1,1600))).data.text+'\n'+(await w.recognize(cropZ(bm,.5,1,.86,1,1600))).data.text+'\n'+(await w.recognize(cropZ(bm,0,1,.7,1,2000))).data.text}finally{await w.setParameters({tessedit_pageseg_mode:'3'})}
  const bot2=(await w.recognize(crop(bm,.82,1))).data.text,top2=(await w.recognize(crop(bm,0,.16))).data.text,full2=ori.t+'\n'+zone;
  scanMsg('Recherche de la carte…');
  const txt=bot2+'\n'+full2,all=txt+'\n'+top2,nall=' '+norm(all)+' ';
  const n=/(\d{1,3})\s*\/\s*(\d{2,3})/.exec(txt);
  const nums=new Set((all.match(/\b\d{1,3}\b/g)||[]).map(Number));
  const words=[...new Set((all.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’.-]{2,}/g)||[]).map(x=>x.replace(/[.’'-]+$/,'')).filter(x=>x.length>=4&&!SCANSTOP.has(norm(x))))].slice(0,40);
  const codes=g==='pokemon'?[...new Set((all.toUpperCase().match(/\b[A-Z0-9]{3,5}\b/g)||[]).filter(k=>PCDX[k]&&/[A-Z]/.test(k)))]:[];
  const codeSet=new Set(codes.map(norm)),RW=[...new Set(norm(all).split(/[^a-z0-9]+/).filter(x=>x.length>=3&&!codeSet.has(x)))];
  const partHit=p=>RW.some(w=>w===p||w.length>=5&&p.startsWith(w)||p.length>=6&&w.includes(p));
  // part du nom de la carte retrouvée dans la photo (0 à 1)
  const nameFrac=c=>{const p=norm(c.name||'').split(/[^a-z0-9]+/).filter(x=>x.length>=3&&x!=='mega'&&x!=='ex');return p.length?p.filter(partHit).length/p.length:0};
  const nameHit=c=>nameFrac(c)===1?1:0;
  const TW=[...new Set(norm(top2).split(/[^a-z0-9]+/).filter(x=>x.length>=3))];
  const topHit=c=>{const p=norm(c.name||'').split(/[^a-z0-9]+/).filter(x=>x.length>=3&&x!=='mega'&&x!=='ex'&&x!=='de');return p.length&&p.every(q=>TW.some(w=>w===q||w.length>=5&&q.startsWith(w)||q.length>=6&&w.includes(q)))?1:0};
  // une carte Énergie n'est retenue que si « Énergie » est lu en haut de la carte (le mot apparaît dans le texte de nombreuses attaques)
  const energyOk=c=>!/^(energie|energy)\b/.test(norm(c.name||''))||/\b(energie|energy)\b/.test(norm(top2));
  const found=new Map(),add=(c,sc)=>{const o=found.get(c.id);if(o)o.sc=Math.max(o.sc,sc);else found.set(c.id,{...c,sc})};
  const lidNum=c=>+String(c.lid||'').replace(/^[A-Z]*\d*-/i,'').replace(/\D.*$/,'');
  let m=null;
  if(g==='pokemon'){
   // « numéro / total » → extensions françaises de ce total
   if(n){const N=+n[1],T=+n[2];if(!SERIES)try{await loadSeries()}catch(e){}
    const sets=allSets().filter(x=>x.off===T||x.total===T).slice(0,8);
    await Promise.all(sets.map(async x=>{for(const lid of [String(N).padStart(3,'0'),String(N)]){try{const d=await api('/cards/'+encodeURIComponent(x.id+'-'+lid));const c={id:d.id,lid:d.localId,name:d.name,img:d.image||offUrl(x.id,d.localId),hp:d.hp};add(c,6+3*nameFrac(c)+(d.hp&&nums.has(+d.hp)?1:0));return}catch(e){}}}))}
   // code d'extension imprimé (ex. MEG) + nom et/ou numéro
   for(const k of codes.slice(0,3))for(const id of PCDX[k].ids){try{const d=await api('/sets/'+encodeURIComponent(id));
    for(const x of d.cards||[]){const c={id:x.id,lid:x.localId,name:x.name,img:x.image||offUrl(id,x.localId)},nf=nameFrac(c),nm=nums.has(+String(x.localId).replace(/\D/g,''));if(nf===1||nm&&n)add(c,4*nf+(nm?3:0)+2)}}catch(e){}}
   // Galerie Galar (Zénith Suprême) : numéro « GG26/GG70 » imprimé en bas
   {const gg=/\bG[G6]\s?(\d{2})\s*\/\s*G[G6]\s?70\b/i.exec(all)||/\bGG\s?(\d{2})\b/.exec(all);if(gg){const id='swsh12.5gg-GG'+gg[1];try{const d=await api('/cards/'+encodeURIComponent(id));const c={id:d.id,lid:d.localId,name:d.name,img:d.image||`https://images.pokemontcg.io/swsh12pt5gg/GG${gg[1]}_hires.png`};add(c,10+3*nameFrac(c))}catch(e){}}}
   // rien par le numéro : le nom, dans les cartes françaises
   const tw=[...new Set((top2.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’.-]{2,}/g)||[]).map(x=>x.replace(/[.’'-]+$/,'')).filter(x=>x.length>=4&&!SCANSTOP.has(norm(x))))],qw=[...tw,...words.filter(x=>!tw.includes(x))];
   if(!found.size&&qw.length){const hits=await Promise.all(qw.slice(0,6).map(w=>api('/cards?name='+encodeURIComponent(w)).catch(()=>[])));
    for(const L of hits)for(const x of (L||[]).slice(0,80)){const c={id:x.id,lid:x.localId,name:x.name,img:x.image||pkImg(x)};if(nameHit(c))add(c,2+(nums.has(+String(x.localId).replace(/\D/g,''))?3:0))}}
   // même nom dans plusieurs extensions : attaques, talents et PV lus départagent
   const top=[...found.values()].sort((a,b)=>b.sc-a.sc).slice(0,16);
   await Promise.all(top.map(async c=>{try{const d=await api('/cards/'+encodeURIComponent(c.id));let b=0;
    for(const a of d.attacks||[]){const an=norm(a.name||'').split(' ').filter(x=>x.length>=4);if(an.length&&an.filter(x=>nall.includes(x)).length>=Math.ceil(an.length/2))b+=2;if(a.damage&&nums.has(parseInt(a.damage)))b+=.5}
    for(const a of d.abilities||[])if(a.name&&nall.includes(norm(a.name)))b+=2;
    if(d.hp&&nums.has(+d.hp))b+=1;found.get(c.id).sc+=b}catch(e){}}))
  }else{
   const L=await xIndex(g).catch(()=>[]);
   if(g==='onepiece'){
    const m0=/(?:^|[^A-Za-z0-9])([O0o][PpRr]|[S5s][T7t]|[Ee][B8]|[Pp][Rr][B8])\s?-?(\d{2})\s?[-–—_.]\s?([0-9OoIl]{3})/.exec(all),opk=x=>{x=x.toUpperCase().replace(/^0/,'O');return /^O[PR]$/.test(x)?'OP':/^[S5][T7]$/.test(x)?'ST':/^E[B8]$/.test(x)?'EB':'PRB'};m=m0&&[m0[0],opk(m0[1]),m0[2],m0[3].replace(/[Oo]/g,'0').replace(/[Il]/g,'1')];
    if(m){const code=`${m[1]}${m[2]}-${m[3]}`;L.filter(c=>c.lid&&String(c.lid).toUpperCase().startsWith(code)).forEach(c=>add(c,10+2*nameFrac(c)))}
    else for(const c of L){const nf=nameFrac(c);if(nf===1)add(c,4+(nums.has(lidNum(c))?3:0))}
   }else{
    // Naruto, Riftbound : numéro imprimé (« 012/130 ») et nom
    for(const c of L){const nf=nameFrac(c),nm=n&&lidNum(c)===+n[1];if(nm||nf===1)add(c,(nm?6:0)+4*nf+(nm&&nf>0?1:0))}
   }
  }
  for(const [id,c] of found){if(!energyOk(c)){found.delete(id);continue}if(topHit(c))c.sc+=4}
  // ressemblance visuelle : départage les cartes au même numéro ou au même nom (versions parallèles, illustrations alternatives),
  // et sert de recherche à elle seule quand rien n'est lisible (cartes sans texte, DON!!)
  scanMsg('Comparaison avec les images des cartes…');
  const D=photoDescs(bm),V=await visLoad(g).catch(()=>null);
  const vscore=async c=>{if(V){const i=V.ix.get(c.id);if(i!=null)return Math.max(...D.map(d=>corr(d,V.M,i*264)))}if(g==='pokemon'){const r=await imgDescOf(c.img);if(r)return Math.max(...D.map(d=>{let s=0;for(let k=0;k<264;k++)s+=d[k]*r[k];return s/264}))}return null};
  // recherche par l'image dans toutes les cartes du jeu : les plus ressemblantes rejoignent les candidates (toujours pour Pokémon, dont la lecture est la moins sûre)
  if(V&&(!found.size||g==='pokemon')){const R=(await visMatch(bm,g==='pokemon'?6:6,g,framed)).filter(([,r])=>r>.45);
   if(g==='pokemon')await Promise.all(R.map(async([id,r])=>{if(found.has(id))return;try{const d=await api('/cards/'+encodeURIComponent(id));const x=id.slice(0,id.lastIndexOf('-'));const c={id:d.id,lid:d.localId,name:d.name,img:d.image||offUrl(x,d.localId)||pkImg({id:d.id,localId:d.localId})};if(energyOk(c))add(c,(topHit(c)?4:0)+3*nameFrac(c))}catch(e){}}));
   else{const byId=new Map((await xIndex(g).catch(()=>[])).map(c=>[c.id,c]));R.forEach(([id])=>{const c=byId.get(id);if(c&&!found.has(id))add(c,2)})}}
  let res=[...found.values()].sort((a,b)=>b.sc-a.sc).slice(0,g==='pokemon'?8:16);
  await Promise.all(res.map(async c=>{const r=await vscore(c);if(r!=null){c.vis=r;c.sc+=Math.max(0,r-.3)*8}}));
  res.sort((a,b)=>b.sc-a.sc||rankC(a)-rankC(b));
  const nameW=words.filter(x=>/^[A-ZÀ-Ý]/.test(x)).slice(0,3),seen=[...codes.slice(0,2),n?.[0],m?.[0],...nameW].filter(Boolean),seenTxt=seen.length?seen.join(' · '):'rien de lisible';
  const GN=TCG[g].n;
  if(!res.length){sr.innerHTML=`<p class="empty">Carte ${esc(GN)} non reconnue. Vérifie le jeu choisi, puis reprends la photo bien à plat, nette et sans reflet, la carte remplissant le cadre.<br><small>Lu : ${esc(seenTxt)}</small></p>`;return}
  // une carte se détache : on l'ouvre directement ; sinon, seulement les quelques cartes vraiment possibles
  const best=res[0],gap=best.sc-(res[1]?.sc??-99),sure=res.length===1||gap>=2||best.sc>=9&&gap>=1;
  SRES=sure?[best]:res.filter(c=>c.sc>=best.sc-1.5).slice(0,4);PAGE.search=0;searchQ='';const q=$('#q');if(q)q.value='';
  sx.hidden=false;sx.innerHTML=sure?`<span class="note">Carte reconnue · lu : <b>${esc(seenTxt)}</b></span>`:`<span class="note">${SRES.length} cartes très proches : touche la tienne · lu : <b>${esc(seenTxt)}</b></span>`;
  SCANRES=true;pager(sr,'search',SRES,(c,i)=>pocket(c,i,'s'),{mode:'card',ratio:88/63,extra:18,gap:6});
  if(sure)openCard(SRES,0);
 }catch(e){sr.innerHTML='<p class="empty">Lecture impossible pour le moment (connexion ?).</p>'}}
/* recherche globale : les 4 jeux d'un coup, tes cartes d'abord, puis tes souhaits */
/* recherche vide : grand bouton pour scanner une carte */
const scanHero=()=>`<div class="shero"><div class="seg scang" role="group" aria-label="Jeu de la carte à scanner">${Object.keys(TCG).map(k=>`<button data-act="scang" data-k="${k}" aria-pressed="${scanGame()===k}" title="${esc(TCG[k].n)}">${tcgIc(k)}</button>`).join('')}</div><label class="scanbig">${I.cam}<b>Scanner une carte ${esc(TCG[scanGame()].n)}</b><small>Bien à plat, nette et sans reflet</small><input type="file" accept="image/*" capture="environment" id="scanf" hidden></label><p class="note">ou tape le nom d’une carte, d’un personnage ou un numéro</p></div>`;
/* viseur de scan (comme les applis de scan du commerce) : la caméra en direct avec un cadre à la forme d'une carte.
   La photo est recadrée exactement sur le cadre : plus besoin de deviner où est la carte ni dans quel sens elle est. */
async function scanLive(done){
 const ov=document.createElement('div');ov.id='scv';
 const chips=()=>Object.keys(TCG).map(k=>`<button data-k="${k}" aria-pressed="${scanGame()===k}" title="${esc(TCG[k].n)}">${tcgIc(k)}</button>`).join('');
 ov.innerHTML=`<video playsinline autoplay muted></video><div class="scvm"><div class="scvf"><i></i><i></i><i></i><i></i></div></div>
  <div class="scvt"><div class="seg scang scvg" role="group" aria-label="Jeu de la carte">${chips()}</div><p class="scvh"></p></div>
  <div class="scvb"><button class="scvx" type="button">Fermer</button><button class="scvc" type="button" aria-label="Prendre la photo"></button><label class="scvi">Importer<input type="file" accept="image/*" hidden></label></div>`;
 document.body.appendChild(ov);
 const hint=t=>{ov.querySelector('.scvh').textContent=t||`Place la carte ${TCG[scanGame()].n} dans le cadre, bien à plat`};hint();
 let st=null;const stop=()=>{if(st)st.getTracks().forEach(t=>t.stop());ov.remove()};
 ov.querySelector('.scvx').onclick=stop;
 ov.querySelector('.scvg').onclick=e=>{const b=e.target.closest('button[data-k]');if(!b)return;SCANG=b.dataset.k;LS.set('ctcg-scang',SCANG);ov.querySelector('.scvg').innerHTML=chips();hint();const h=document.querySelector('.shero');if(h)h.outerHTML=scanHero()};
 ov.querySelector('.scvi input').onchange=e=>{const f=e.target.files[0];if(!f)return;stop();done(f)};
 const v=ov.querySelector('video');
 try{st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1920}}});v.srcObject=st;await v.play().catch(()=>{})}
 catch(e){ov.classList.add('nocam');hint('Caméra indisponible : autorise-la dans les réglages du téléphone, ou importe une photo.');return}
 ov.querySelector('.scvc').onclick=async()=>{const W=v.videoWidth,H=v.videoHeight;if(!W)return;
  const fr=ov.querySelector('.scvf').getBoundingClientRect(),vr=v.getBoundingClientRect(),k=Math.max(vr.width/W,vr.height/H),ox=vr.left+(vr.width-W*k)/2,oy=vr.top+(vr.height-H*k)/2;
  // un peu de marge autour du cadre : la carte n'y est jamais placée au pixel près
  const m=.02*fr.width,sx=Math.max(0,(fr.left-m-ox)/k),sy=Math.max(0,(fr.top-m-oy)/k),sw=Math.min(W-sx,(fr.width+2*m)/k),sh=Math.min(H-sy,(fr.height+2*m)/k);
  const c=document.createElement('canvas');c.width=Math.round(sw);c.height=Math.round(sh);c.getContext('2d').drawImage(v,sx,sy,sw,sh,0,0,c.width,c.height);
  ov.classList.add('flash');const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.93));stop();if(!b)return;const f=new File([b],'scan.jpg',{type:'image/jpeg'});f.framed=true;done(f)};
}
const rankC=c=>{const e=S.cards[c.id];return qty(e)?0:e?.w?1:2};
const pkImg=c=>c.image||offUrl(String(c.id).slice(0,String(c.id).lastIndexOf('-')),c.localId)||'';
/* résultats rangés par extension : celles où tu as des cartes d'abord, puis les plus récentes ; images et prix complétés quand l'extension arrive à l'écran */
let SGIO=null;
const sgSet=c=>c.id.includes(':')?(c.sid||S.cards[c.id]?.set||''):c.id.slice(0,c.id.lastIndexOf('-'));
function sgInfo(k,id){
 if(k==='pokemon'){const p=pcdOf(id);return {name:p?.name||setInfo(id)?.name||enOf(id)?.name||id,go:'ext-'+encodeURIComponent(p?.code||id),logo:p&&PKLOGO[p.code]?'img/ext/pk-'+PKLOGO[p.code]:extLogo(p?.ids||[id]),n:p?Object.keys(PCDX).indexOf(p.code):999}}
 const i=xSorted(k).findIndex(x=>x.id===id),x=XS[k]?.sets.find(x=>x.id===id);return {name:x?.name||'',go:id?`x-${k}-${encodeURIComponent(id)}`:'',logo:XLOGO[k+':'+id]||'',n:i<0?999:i}}
const sgImg=u=>u+(/\.(png|webp|jpe?g|svg)(\?|$)/i.test(u)?'':'.webp');
const sgPrice=c=>{const e=S.cards[c.id],z=DET[c.id]?.pz;const v=FRIEND?.hide?null:e?.pn??z?.pn??z?.ph??z?.pr;return v!=null&&v>0?eur(v):''};
function sgShow(sr,L){
 if(PAGER){PAGER.ro.disconnect();PAGER=null}
 const G=new Map();for(const c of L){const k=tcgOf(c.id,S.cards[c.id]),id=sgSet(c),p=k==='pokemon'?pcdOf(id):null,key=k+':'+(p?.code||id);let g=G.get(key);if(!g)G.set(key,g={k,id,L:[],r:9});g.L.push(c);g.r=Math.min(g.r,rankC(c))}
 for(const g of G.values())g.sn=g.L.map(c=>S.cards[c.id]?.setName).find(Boolean)||g.id||TCG[g.k].n;
 const TK=Object.keys(TCG),A=[...G.values()].map(g=>Object.assign(g,sgInfo(g.k,g.id))).sort((a,b)=>a.r-b.r||TK.indexOf(a.k)-TK.indexOf(b.k)||a.n-b.n);
 for(const g of A)g.L.sort((a,b)=>rankC(a)-rankC(b)||String(a.lid).localeCompare(String(b.lid),'fr',{numeric:true}));
 SRES=A.flatMap(g=>g.L);let i=0;for(const g of A){g.i=i;i+=g.L.length}
 const cards=g=>g.L.map((c,j)=>pocket(c,g.i+j,'s').replace(/(<span class="ln"><span>)[^<]*/,(m,a)=>{const l=String(c.lid||''),v=sgPrice(c);return a+(l.length>4?esc(l)+(v?'<br>'+esc(v):''):esc([l&&'n° '+l,v].filter(Boolean).join(' · ')))})).join('');
 const old=sr.querySelector('.sgw')?.scrollTop||0;
 sr.innerHTML=`<div class="sgw">${A.map((g,n)=>`<section data-sg="${n}"><${g.go?`button data-go="${esc(g.go)}"`:'div'} class="sgh">${g.logo?`<img alt="" loading="lazy" src="${esc(sgImg(g.logo))}" onerror="this.remove()">`:''}<b>${esc(g.name||g.sn)}</b>${g.go?I.chev:''}</${g.go?'button':'div'}><div class="sgc">${cards(g)}</div></section>`).join('')}</div>`;
 const w=sr.firstChild,box=n=>w.querySelector(`[data-sg="${n}"] .sgc`),draw=n=>{const b=box(n);if(b)b.innerHTML=cards(A[n])};
 SGIO?.disconnect();SGIO=new IntersectionObserver(E=>{for(const e of E)if(e.isIntersecting){SGIO.unobserve(e.target);const n=+e.target.dataset.sg,g=A[n];if(g.k!=='pokemon')continue;
  const miss=g.L.filter(c=>!cImg(c.id,c.img,'low')),by={};for(const c of miss)(by[sgSet(c)]??=[]).push(c);
  Promise.all(Object.entries(by).map(([id,l])=>enImgs(id,l).catch(()=>{}))).then(()=>{if(miss.some(c=>c.img)&&w.isConnected)draw(n)});
  const np=g.L.filter(c=>!DET[c.id]&&S.cards[c.id]?.pn==null).slice(0,30);if(np.length)pool(np,4,async c=>{if(!w.isConnected)return;const t=trim(await api('/cards/'+encodeURIComponent(c.id)));DET[c.id]??=t}).then(()=>{if(w.isConnected)draw(n)})}},{root:w,rootMargin:'300px'});
 w.querySelectorAll('section').forEach(x=>SGIO.observe(x));w.scrollTop=old;
 PAGER={go(){},draw(){A.forEach((g,n)=>draw(n))},ro:{disconnect(){SGIO?.disconnect()}}}}
async function globalSearch(q,my,sx,sr,opt){
 const nq=norm(q);sx.hidden=true;sx.innerHTML='';SCANRES=false;
 if(q.length<2){SRES=[];sr.innerHTML=scanHero();return}
 /* tout de suite : ce que tu possèdes ou souhaites */
 const mine=Object.entries(S.cards).filter(([id,e])=>(qty(e)||e.w)&&(norm(e.name||'').includes(nq)||norm(e.lid||'').includes(nq))).map(([id,e])=>({id,lid:e.lid,name:e.name,img:e.img}));
 const show=L=>sgShow(sr,L.sort((a,b)=>rankC(a)-rankC(b)).slice(0,400));
 if(mine.length)show(mine.slice());else sr.innerHTML='<p class="empty">Recherche dans les 4 jeux…</p>';
 let bad=0;const seen=new Set(mine.map(c=>c.id)),out=mine.slice();
 const add=L=>{for(const c of L)if(!seen.has(c.id)){seen.add(c.id);out.push(c)}};
 await Promise.all([
  q.length>=3?api('/cards?name='+encodeURIComponent(q)).then(r=>add((r||[]).map(c=>({id:c.id,lid:c.localId,name:c.name,img:c.image||''})))).catch(()=>{bad=1}):null,
  SERIES?null:loadSeries().catch(()=>{}),loadEN(),
  ...['onepiece','naruto','riftbound'].map(k=>xIndex(k).then(all=>add(all.filter(c=>norm(c.name).includes(nq)||norm(c.lid).includes(nq)).slice(0,150))).catch(()=>{bad=1}))]);
 if(my!==searchSeq||!$('#sr'))return;
 if(!out.length&&bad){SRES=[];sr.innerHTML=netErr();return}
 if(!out.length){SRES=[];sr.innerHTML='<p class="empty">Aucune carte trouvée.</p>';return}
 show(out)}
async function runSearch(){
 const q=searchQ.trim(),sx=$('#sx'),sr=$('#sr');if(!sx)return;
 const my=++searchSeq,opt={mode:'card',ratio:88/63,extra:18,gap:6,empty:'Aucune carte trouvée.'};
 // chez un ami : seulement ses cartes (possédées et souhaitées), toutes affichées tant que rien n'est tapé
 if(FRIEND){const nq=norm(q);sx.hidden=true;SCANRES=false;
  SRES=Object.entries(S.cards).filter(([id,e])=>e&&(qty(e)||e.w)&&(ST==='all'||tcgOf(id,e)===ST)&&(!nq||norm(e.name).includes(nq)||norm(e.lid).includes(nq)||norm(e.setName).includes(nq)))
   .map(([id,e])=>({id,lid:e.lid,name:e.name,img:e.img})).sort((a,b)=>rankC(a)-rankC(b)||(S.cards[b.id].pn||0)-(S.cards[a.id].pn||0));PAGE.search=0;
  if(nq&&SRES.length){sgShow(sr,SRES);return}
  pager(sr,'search',SRES,(c,i)=>pocket(c,i,'s'),Object.assign(opt,{empty:nq?'Aucune carte de '+FRIEND.pseudo+' ne correspond.':FRIEND.pseudo+' n’a pas de carte dans ce jeu.'}));return}
 if(ST==='all'){await globalSearch(q,my,sx,sr,opt);return}
 if(ST!=='pokemon'){
  const sets=q.length>=2?(XS[ST]?.sets||[]).filter(x=>norm(x.name).includes(norm(q))||norm(x.id).includes(norm(q))).slice(0,12):[];
  sx.innerHTML=sets.map(x=>`<button class="chip" data-go="x-${ST}-${esc(encodeURIComponent(x.id))}">${esc(x.name)}</button>`).join('');sx.hidden=!sets.length;
  if(q.length<2){SRES=[];sr.innerHTML=scanHero();return}
  sr.innerHTML='<p class="empty">Recherche…</p>';
  try{const all=await xIndex(ST);if(my!==searchSeq||!$('#sr'))return;const nq=norm(q);
   SRES=all.filter(c=>norm(c.name).includes(nq)||norm(c.lid).includes(nq)).slice(0,300);
   if(SRES.length)sgShow(sr,SRES);else sr.innerHTML='<p class="empty">Aucune carte trouvée.</p>'}
  catch(e){if($('#sr'))sr.innerHTML=netErr()}
  return}
 if(!SERIES)try{await loadSeries()}catch(e){}
 const sets=q.length>=2?Object.values(PCDX).filter(p=>norm(p.name).includes(norm(q))).slice(0,12):[];
 sx.innerHTML=sets.map(p=>`<button class="chip" data-go="ext-${esc(encodeURIComponent(p.code))}">${esc(p.name)}</button>`).join('');
 sx.hidden=!sets.length;
 if(q.length<3){SRES=[];sr.innerHTML=q.length?'<p class="empty">Tape au moins 3 lettres.</p>':scanHero();return}
 sr.innerHTML='<p class="empty">Recherche…</p>';
 try{const r=await api('/cards?name='+encodeURIComponent(q));if(my!==searchSeq||!$('#sr'))return;
  SRES=r.map(c=>({id:c.id,lid:c.localId,name:c.name,img:c.image||''}));
  if(SRES.length)sgShow(sr,SRES);else sr.innerHTML='<p class="empty">Aucune carte trouvée.</p>';
 }catch(e){if($('#sr'))sr.innerHTML=netErr()}
}

/* ---------- classeur d'une extension ---------- */
// filtres par défaut : chez un ami, ses cartes possédées et ses souhaits
const FDEF=()=>({show:FRIEND?'ownw':'all',rar:'',cat:'',sort:'num'});
let F=FDEF(),CUR=null,VIEW=[];
/* saisie rapide : un toucher sur une carte = +1, un appui long = sa fiche */
let QUICK=LS.get('ctcg-quick',false);
let EYE=!!LS.get('ctcg-eye',false);document.body.classList.toggle('eye',EYE);
const setTools=()=>`<button class="ib${EYE?' on':''}" id="ebtn" data-act="eye" aria-pressed="${EYE}" aria-label="Voir les cartes manquantes en couleur">${EYE?I.eye:I.eyeOff}</button><button class="ib${QUICK?' on':''}" id="qbtn" data-act="quick" aria-pressed="${QUICK}" aria-label="Saisie rapide">${I.bolt}</button><button class="ib" id="fbtn" data-act="filters" aria-label="Filtres">${I.filter}</button>`;
function quickBar(){const b=$('#qbar');if(b)b.hidden=!QUICK}
function quickAdd(c){
 const t=DET[c.id],e=entry(c),was=full(),k=t?.has&&!t.has.n?(t.has.h?'h':'r'):'n';
 e[k]=(e[k]||0)+1;e.u=Date.now();if(t)snap(t);save();if(PAGER)PAGER.draw();setHead();
 toast(`${c.name} : ${qty(e)}`,'Annuler',()=>{const x=S.cards[c.id];if(!x)return;x[k]=Math.max(0,(x[k]||0)-1);x.u=Date.now();save();if(PAGER)PAGER.draw();setHead()});
 if(!was&&full())setTimeout(completeFx,350);
}
function pocket(c,i,ctx){
 const e=S.cards[c.id],q=qty(e),img=c.img||DET[c.id]?.img;const gq=q?gradeOf(c.id):null;
 return `<button class="pk ${q?'own':'miss'}${gq?' gd':''}" data-open="${i}" data-ctx="${ctx}" aria-label="${esc(c.name)}"><span class="slot">${gq?slabHTML(gq):''}${cImg(c.id,img,'low')?`<img loading="lazy" alt="" src="${esc(cImg(c.id,img,'low'))}" onload="if(this.naturalWidth==640&&this.naturalHeight==892&&/pokemontcg/.test(this.src))this.onerror()" onerror="altImg(this)||this.replaceWith(Object.assign(document.createElement('span'),{className:'nm',textContent:this.closest('[aria-label]').getAttribute('aria-label')}))">`:`<span class="nm">${esc(c.name)}</span>`}${e?.w?WSH:''}<span class="bdg">${e?.h?`<i class="b-h">${I.star}</i>`:''}${e?.r?`<i class="b-r">${I.rev}</i>`:''}</span></span><span class="ln"><span>${CUR?.mine&&ctx==='v'&&e?.pn!=null?eur(e.pn):esc(c.lid||'')}</span>${q?`<b>${q}</b>`:''}</span></button>`;
}
function vSet(id){const p=pcdOf(id);if(p){location.replace('#ext-'+encodeURIComponent(p.code));return}vExt(id)}
async function vExt(code){
 const P=PCDX[code],ids=P?P.ids:[code],key=code;
 if(!CUR||CUR.id!==key){F=FDEF();PAGE['set-'+key]=PAGE['set-'+key]||0}
 if(BGPICK)PAGE['set-'+key]=1e9; // choix du fond : on commence par la dernière page (cartes rares)
 if(!SERIES)loadSeries().catch(()=>{});
 tools(setTools());
 CUR={id:key,ids,cards:[],loading:true,done:0,set:{name:P?.name||setInfo(code)?.name||'Classeur'}};
 title(CUR.set.name);
 app.innerHTML=`<div class="view" style="gap:10px"><div class="bar1"><span class="sub" id="svals"></span><span class="pg" style="flex:1;min-width:60px"><i id="sbar"></i></span><span class="sub m" id="sflt"></span></div><div class="ld" id="ld"><i></i></div><p class="qbar" id="qbar" ${QUICK?'':'hidden'}>${I.bolt}<span><b>Saisie rapide</b> : touche une carte pour l’ajouter (+1), appui long pour ouvrir sa fiche.</span></p><div class="grow" id="bd"></div></div>`;
 if(!ids.length){CUR.loading=false;$('#bd').innerHTML='<p class="empty">La base de cartes TCGdex n’a pas encore la liste de cette extension.<br>Elle apparaîtra ici dès qu’elle sera ajoutée.</p>';setHead();return}
 const join=()=>{CUR.cards=ids.flatMap(id=>SETC[id]?.cards||[])};
 for(const id of ids){const c=LS.get('ctcg-c-'+id,null);if(c){SETC[id]=c;Object.assign(DET,c.det);imgsToOwned(c.cards)}}
 join();drawSet();
 for(const id of ids){const cc=SETC[id];if(cc&&cc.en!==10)enImgs(id,cc.cards).then(n=>{cc.en=10;cacheSet('ctcg-c-'+id,cc);imgsToOwned(cc.cards);if(CUR?.id===key)drawSet()})}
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
 let L=CUR.cards.map(c=>{const d=DET[c.id],e=S.cards[c.id];return d?Object.assign({},c,{rar:d.rar,cat:d.cat,p:d.pz.pn??e?.pn}):e?Object.assign({},c,{rar:e.rar,cat:e.cat,p:e.pn}):c});
 if(F.show==='own')L=L.filter(c=>qty(S.cards[c.id]));
 if(F.show==='miss')L=L.filter(c=>!qty(S.cards[c.id]));
 if(F.show==='ownw')L=L.filter(c=>qty(S.cards[c.id])||S.cards[c.id]?.w);
 if(F.rar)L=L.filter(c=>c.rar===F.rar);
 if(F.cat)L=L.filter(c=>c.cat===F.cat);
 if(F.sort==='price')L.sort((a,b)=>(b.p??-1)-(a.p??-1));else if(F.sort==='rar')L.sort((a,b)=>rarIdx(b.rar)-rarIdx(a.rar)||(b.p??-1)-(a.p??-1));else if(F.sort==='date')L.sort((a,b)=>mineDate(b.id)-mineDate(a.id));
 return L;
}
function setHead(){
 if(!CUR||!$('#svals'))return;
 const own=CUR.cards.filter(c=>qty(S.cards[c.id])).length,tot=CUR.cards.length||CUR.set?.total||0,pct=tot?Math.round(own/tot*100):0;
 const value=CUR.cards.reduce((s,c)=>s+val(S.cards[c.id]),0);
 $('#svals').textContent=CUR.mine?`${own} carte${own>1?'s':''}`:`${own} / ${tot}`;$('#sbar').style.width=pct+'%';
 const nf=(F.show!==FDEF().show)+!!F.rar+!!F.cat+(F.sort!==(CUR.mine?'price':'num'));
 // filtre « Manquantes » : ce que coûterait de compléter l'extension (prix connus des cartes manquantes)
 if(F.show==='miss'){const miss=CUR.cards.filter(c=>!qty(S.cards[c.id])),pr=miss.map(c=>DET[c.id]?.pz?.pn??c.pn??DET[c.id]?.cm?.trend).filter(v=>v!=null),sum=pr.reduce((a,b)=>a+b,0),np=miss.length-pr.length;
  $('#sflt').textContent=`Compléter : ${eur(sum)}${np?` (+${np} sans prix)`:''}`}
 else if(CUR.mine){$('#sflt').textContent=eur(value);if(nf)$('#svals').textContent+=` · ${VIEW.length} affichée${VIEW.length>1?'s':''}`}/* « Toute ma collection » : valeur en grand, compte en petit */
 else $('#sflt').textContent=eur(value)+(nf?` · ${VIEW.length} affichée${VIEW.length>1?'s':''}`:'');
 $('#fbtn')?.classList.toggle('on',nf>0);
 const ld=$('#ld');ld.hidden=!CUR.loading;ld.firstChild.style.width=(CUR.cards.length?Math.round(CUR.done/CUR.cards.length*100):8)+'%';
}
function drawSet(){
 if(!CUR||!$('#bd'))return;
 VIEW=filtered();setHead();
 if(!CUR.cards.length){$('#bd').innerHTML=CUR.loading?'<p class="empty">Chargement du classeur…</p>':netErr();return}
 pager($('#bd'),'set-'+CUR.id,VIEW,(c,i)=>pocket(c,i,'v'),{mode:'card',ratio:88/63,extra:18,gap:8,empty:'Aucune carte avec ces filtres.'});
}
function filterSheet(){
 const rars=[...new Set(CUR.cards.map(c=>DET[c.id]?.rar||S.cards[c.id]?.rar).filter(Boolean))].sort((a,b)=>rarIdx(a)-rarIdx(b));
 const cats=[...new Set(CUR.cards.map(c=>DET[c.id]?.cat||S.cards[c.id]?.cat).filter(Boolean))];
 const seg=(f,opts)=>`<div class="seg">${opts.map(([k,l])=>`<button data-f="${f}" data-v="${k}" aria-pressed="${F[f]===k}">${l}</button>`).join('')}</div>`;
 sheet(`<h2>Filtres</h2>
  <div style="display:grid;gap:8px"><span class="lab">Afficher</span>${seg('show',[['all','Toutes'],['own','Possédées'],['miss','Manquantes']])}${seg('show',[['ownw','Possédées et souhaits']])}
</div>
  <div style="display:grid;gap:8px"><span class="lab">Trier par</span>${seg('sort',CUR.mine?[['price','Prix'],['date','Date'],['rar','Rareté']]:[['num','Numéro'],['price','Prix'],['rar','Rareté']])}</div>
  <div class="form"><label>Rareté<select data-fs="rar"><option value="">Toutes</option>${rars.map(r=>`<option ${F.rar===r?'selected':''}>${esc(r)}</option>`).join('')}</select></label>
  <label>Catégorie<select data-fs="cat"><option value="">Toutes</option>${cats.map(r=>`<option ${F.cat===r?'selected':''}>${esc(r)}</option>`).join('')}</select></label></div>
  <div class="row"><button class="btn alt" data-act="freset">Réinitialiser</button><button class="btn" data-act="sclose">Voir les cartes</button></div>
  <button class="btn alt" data-act="refreshset" style="min-height:38px;font-size:13px">Actualiser les prix de l’extension</button>`);
}

/* ---------- fenêtres ---------- */
const SHGRAB='<button class="shgrab" data-act="sclose" aria-label="Fermer (ou glisse vers le bas)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>';
function sheet(html){const sh=$('#sheet');sh.style.transform='';sh.innerHTML=SHGRAB+html;$('#sheetw').hidden=false}
function closeSheet(){$('#sheetw').hidden=true;$('#sheet').style.transform=''}
/* fermer une fenêtre du bas en la faisant glisser vers le bas (depuis la flèche, ou depuis le haut quand elle n'est pas défilée) */
(()=>{let y0=null,dy=0,grab=false;const sh=()=>$('#sheet');
 document.addEventListener('touchstart',e=>{const s=sh();if(!s||$('#sheetw').hidden||!e.target.closest('#sheet'))return;grab=!!e.target.closest('.shgrab');if(!grab&&s.scrollTop>0){y0=null;return}if(e.target.closest('input,textarea,select,.xchs,.dtabs,.dsort,.pkcar'))if(!grab){y0=null;return}y0=e.touches[0].clientY;dy=0},{passive:true});
 document.addEventListener('touchmove',e=>{if(y0==null)return;const s=sh();dy=e.touches[0].clientY-y0;if(dy<=0){s.style.transform='';return}if(!grab&&s.scrollTop>0){y0=null;s.style.transform='';return}if(e.cancelable)e.preventDefault();s.style.transition='none';s.style.transform=`translateY(${dy}px)`},{passive:false});
 document.addEventListener('touchend',()=>{if(y0==null)return;const s=sh();y0=null;s.style.transition='transform .2s ease';if(dy>90){s.style.transform='translateY(100%)';setTimeout(()=>{closeSheet();s.style.transition=''},180)}else{s.style.transform='';setTimeout(()=>s.style.transition='',220)}dy=0},{passive:true})})();
$('#sheetw').addEventListener('click',e=>{if(e.target.id==='sheetw')closeSheet()});
let M=null;
/* reflet holo : suit l'inclinaison du téléphone (ou le doigt / la souris) */
const RARE=/rare|holo|illustration|secr|ultra|hyper|chromatique|brillant|\bex\b|gx|vmax|vstar|^(SR|SEC|L|SP|SL|RA|SV|M|TR)$/i;
let TILT=null;
let HOLOT=0;
function tiltSet(x,y){const c=document.querySelector('#mbox .cw.shine');if(!c)return;c.classList.remove('idle');clearTimeout(HOLOT);HOLOT=setTimeout(()=>{c.classList.add('idle');c.style.removeProperty('--rx');c.style.removeProperty('--ry');c.style.removeProperty('--p')},2500);x=Math.max(-1,Math.min(1,x));y=Math.max(-1,Math.min(1,y));c.style.setProperty('--ry',(x*12).toFixed(1)+'deg');c.style.setProperty('--rx',(-y*12).toFixed(1)+'deg');c.style.setProperty('--hx',(50+x*40).toFixed(0)+'%');c.style.setProperty('--hy',(50+y*40).toFixed(0)+'%');c.style.setProperty('--p',(50+x*35+y*15).toFixed(0)+'%')}
// inclinaison du téléphone : seulement si activée dans Réglages (sur iPhone, l'autorisation est redemandée à chaque lancement)
const tiltOn=()=>{try{return localStorage.getItem('ctcg-tilt')==='1'}catch(e){return false}};
let GYRO=false;
function gyroInit(){if(GYRO||!tiltOn())return;GYRO=true;
 const on=()=>addEventListener('deviceorientation',e=>{if(e.gamma==null)return;tiltSet(e.gamma/30,(e.beta-45)/30)});
 try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission)DeviceOrientationEvent.requestPermission().then(s=>{if(s==='granted')on()}).catch(()=>{});else on()}catch(e){}}
function tiltInit(){gyroInit();if(TILT!==null)return;TILT=false;
 document.addEventListener('pointermove',e=>{const m=e.target.closest?.('#mbox .mimg');if(!m)return;const r=m.getBoundingClientRect();tiltSet((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1)})
 document.addEventListener('touchmove',e=>{const m=e.target.closest?.('#mbox .mimg'),t=e.touches[0];if(!m||!t)return;const r=m.getBoundingClientRect();tiltSet((t.clientX-r.left)/r.width*2-1,(t.clientY-r.top)/r.height*2-1)},{passive:true})}
function openCard(list,i){if(BGPICK){pickBg(list[i]);return}tiltInit();M={list,i,scan:SCANRES&&list===SRES};$('#modal').hidden=false;drawModal();if(M.scan&&typeof qScan==='function')qScan(list[i])}
function closeModal(){$('#modal').hidden=true;M=null;if(PAGER)PAGER.draw();if(route.startsWith('ext-')||route.startsWith('x-')||route.startsWith('mine-'))setHead();if(route==='souhaits'||route==='tableau')render()}
function moveModal(d){if(!M)return;const n=M.i+d;if(n<0||n>=M.list.length)return;M.i=n;drawModal(d)}
function fxIn(sel,cls,html,ms){if(RM())return;const m=$('#mbox '+sel);if(!m)return;const e=document.createElement('span');e.className=cls;e.setAttribute('aria-hidden','true');e.innerHTML=html;m.appendChild(e);setTimeout(()=>e.remove(),ms)}
async function drawModal(dir){
 const c=M.list[M.i],box=$('#mbox'),t=DET[c.id];
 box.innerHTML=modalHTML(c,t);
 const im=box.querySelector('.mimg img');if(im&&dir){im.style.transform=`translateX(${dir*24}px)`;requestAnimationFrame(()=>requestAnimationFrame(()=>im.style.transform=''))}
 drawCardChart(c.id,t);
 const redo=()=>{if(M&&M.list[M.i].id===c.id){box.innerHTML=modalHTML(c,DET[c.id]);drawCardChart(c.id,DET[c.id])}};
 if(!t){try{await detail(c.id);redo()}catch(e){}}
 // prix CardNexus : demandé une seule fois par carte, la fiche s'affiche ensuite avec lui ou avec Cardmarket
 if(cnOf(c.id)===undefined&&DET[c.id]){const id=c.id,cn=await cnLoad(id,DET[id]);if(!cn&&CNP[id]===undefined)CNP[id]=null;redo()}
}
function modalHTML(c,t){
 const e=S.cards[c.id]||{},has=t?.has||{n:true,h:true,r:true},cm=t?.cm,pz=t?.pz||{},img=t?.img||c.img,k=t?.tcg||tcgOf(c.id,e),pk=k==='pokemon';
 const cs=t?cnOf(c.id):null,wait=t&&cs===undefined,cn=cs&&cnMain(cs,e,has)?cs:null,pv=(v,p)=>wait?null:cn?cn.p[cnV(cn,v,has)]?.[0]??null:p;

 const rowC=(k,lbl,p,ic)=>`<div class="cr"><span class="lbl">${ic||''}${lbl}${p!=null&&!FRIEND?.hide?` <small>${eur(p)}${cn?CNMINI:''}</small>`:''}</span>${FRIEND?`<span class="step"><output>×${e[k]||0}</output></span>`:`<span class="step"><button data-q="${k}" data-d="-1" aria-label="Retirer ${lbl}">−</button><output>${e[k]||0}</output><button data-q="${k}" data-d="1" aria-label="Ajouter ${lbl}">+</button></span>`}</div>`;
 return `<button class="ib mclose" data-act="close" aria-label="Fermer">${I.close}</button>
 <div class="mimg">${cImg(c.id,img,'high')?`<span class="cw${gradeOf(c.id)&&qty(e)?' gslab':''}${e.h?' holo':''}${qty(e)&&(e.h||e.r||RARE.test(t?.rar||e.rar||''))?' shine idle':''}"><img alt="${esc(c.name)}" src="${esc(cImg(c.id,img,'high'))}" onload="if(this.naturalWidth==640&&this.naturalHeight==892&&/pokemontcg/.test(this.src))this.onerror()" onerror="altImg(this)||(this.parentNode.outerHTML='<div class=nm>Pas d’image</div>')">${qty(e)?slabHTML(gradeOf(c.id)):''}</span>`:`<div class="nm">${esc(c.name)}<br>Pas d’image</div>`}
  ${M.list.length>1?`<button class="nav p" data-act="prev" aria-label="Carte précédente" ${M.i?'':'hidden'}>${I.prev}</button><button class="nav n" data-act="next" aria-label="Carte suivante" ${M.i<M.list.length-1?'':'hidden'}>${I.next}</button>`:''}</div>
 <div class="mbody">
  <div class="mhd"><div><h2>${esc(t?.name||c.name)}</h2><div class="meta">${esc(t?.setName||'')} · n° ${esc(t?.lid||c.lid||'')}${t?.rar?' · '+esc(t.rar):''}${t?.cat?' · '+esc(t.cat):''}</div></div>${FRIEND?'':`<button class="mrb whb" data-act="wish" aria-pressed="${!!e.w}" aria-label="${e.w?'Retirer des souhaits':'Ajouter aux souhaits'}">${e.w?I.heartF:I.heart}</button><button class="mrb" data-act="cshare" aria-label="Partager la carte">${I.share}</button>`}</div>
  ${has.n?rowC('n','Normale',pv('n',pz.pn)):''}
  ${has.h?rowC('h',pk?'Holo':'Foil',pv('h',pz.ph),`<i class="b-h">${I.star}</i>`):''}
  ${has.r?rowC('r','Reverse',pv('r',pz.pr),`<i class="b-r">${I.rev}</i>`):''}
  ${FRIEND?.hide?'':wait?'<p class="note" style="margin:0">Chargement des prix…</p>':cn?cnBox(cn,e,has,c):cm&&!pk?`<div class="prices"><div><span>Normale</span><b>${eur(cm.trend)}</b></div>${has.h?`<div><span>Foil</span><b>${eur(cm.th)}</b></div>`:''}<div><span>Source</span><b style="font-size:13px">Cardmarket</b></div></div><div class="chart" id="cchart"><svg></svg></div>`:cm?`<div class="prices"><div><span>Tendance</span><b>${eur(cm.trend)}</b></div><div><span>Moy. 7 j</span><b>${eur(cm.avg7)}</b></div><div><span>Moy. 30 j</span><b>${eur(cm.avg30)}</b></div></div><div class="chart" id="cchart"><svg></svg></div>`:(S.hist.c?.[c.id]||[]).length>=2?`<div class="chart" id="cchart"><svg></svg></div><p class="note" style="margin:0">Prix relevés chaque nuit${k==='naruto'?' (ValoTCG)':k==='pokemon'?'':' (Cardmarket)'}.</p>`:`${t?(k==='naruto'?'<p class="note" style="margin:0">Pas encore de prix relevé pour cette carte (ValoTCG).</p>':''):'<p class="note" style="margin:0">Chargement des prix…</p>'}`}
  ${actsHTML(c,e,t,k)}
  ${FRIEND?`<p class="note" style="margin:0">${e.w?'♥ Dans les souhaits de '+esc(FRIEND.pseudo):''}</p>`:''}
  ${M.scan&&!FRIEND?`<label class="btn scnx">${I.cam}Scanner la suivante${SCANN.size?` · ${SCANN.size} ajoutée${SCANN.size>1?'s':''}`:''}<input type="file" accept="image/*" capture="environment" id="scanf2" hidden></label>`:''}
  ${e.w&&!FRIEND?`<form class="curf" id="tgf" data-id="${esc(c.id)}"><input class="sel" name="tg" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Me prévenir sous … €" value="${e.tg??''}" aria-label="Prix cible"><button class="btn alt" type="submit">${I.bell}Alerte</button></form>${alertHit(e)?`<p class="alrt-t">Prix atteint : ${eur(e.pn)} pour une cible de ${eur(e.tg)}</p>`:''}`:''}
  <p class="pos">${M.list.length>1?`${M.i+1} / ${M.list.length} · glisse pour changer de carte`:''}</p>
 </div>`;
}
function drawCardChart(id,t){
 const box=$('#cchart');if(!box)return;
 const cn=cnOf(id),e=S.cards[id]||{};if(cn&&cnMain(cn,e,t?.has||{n:true,h:true,r:true})){const H=cnHist(cn,e,t?.has||{n:true,h:true,r:true});if(H.length>=2)lineChart(box.querySelector('svg'),H,'Prix CardNexus');else box.remove();return}
 if(!t?.cm){const H=(S.hist.c?.[id]||[]).slice(-60);if(H.length>=2)lineChart(box.querySelector('svg'),H,'Prix relevés chaque nuit');else box.remove();return}
 const cm=t.cm,dAgo=n=>{const d=new Date();d.setDate(d.getDate()-n);return ymd(d)};
 const pts=[[dAgo(30),cm.avg30],[dAgo(7),cm.avg7],[dAgo(1),cm.avg1],...(S.hist.c[id]||[]),[ymd(),cm.trend]].filter(p=>p[1]!=null).sort((a,b)=>a[0].localeCompare(b[0]));
 const dd=[];for(const p of pts){const l=dd[dd.length-1];if(l&&l[0]===p[0])l[1]=p[1];else dd.push(p.slice())}
 // courbe seulement quand il y a de quoi la tracer
 if(dd.length<2){box.remove();return}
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
   if(SR.length===1){
    /* une seule courbe : trait d'encre au pinceau, lavis dessous, pointillé au niveau du premier prix pour voir d'un coup d'œil si ça monte ou descend */
    const v0=s.pts[0][1],v1=s.pts[s.pts.length-1][1],ink='#1f1c1a',tc=v1>v0*1.001?'#3d6b4f':v1<v0*.999?'#b8322a':ink;
    out+=`<defs><linearGradient id="zwash" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${ink}" stop-opacity=".16"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></linearGradient><filter id="zbrush" x="-2%" y="-10%" width="104%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="1" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter></defs>`;
    out+=`<path d="${d} L${P[P.length-1][0].toFixed(1)} ${B} L${P[0][0].toFixed(1)} ${B} Z" fill="url(#zwash)"/>`;
    out+=`<line x1="${L}" x2="${R}" y1="${P[0][1].toFixed(1)}" y2="${P[0][1].toFixed(1)}" stroke="${ink}" stroke-opacity=".25" stroke-dasharray="3 4"/>`;
    out+=`<path d="${d}" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" filter="url(#zbrush)"/>`;
    if(P.length<25)out+=P.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.4" fill="#fbf8f1" stroke="${ink}" stroke-width="1.6"/>`).join('');
    const l=P[P.length-1];out+=`<circle cx="${l[0].toFixed(1)}" cy="${l[1].toFixed(1)}" r="4.2" fill="#b8322a"/>`;
    const pc=v0?Math.round((v1-v0)/v0*100):0;
    ends.push({x:l[0],y:l[1],v:v1,c:ink,sub:Math.abs(pc)>=1000?'×'+Math.round(v1/v0):pc?(pc>0?'+':'')+pc+' %':'stable',sc:tc});continue}
   out+=`<path d="${d}" fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
   if(P.length<25)out+=P.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="${s.c}"/>`).join('');
   const l=P[P.length-1];ends.push({x:l[0],y:l[1],v:s.pts[s.pts.length-1][1],c:s.c})}
  ends.sort((a,b)=>a.y-b.y);for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<15)ends[i].y=ends[i-1].y+15;
  out+=ends.map(e=>{const y=Math.min(e.y+4,e.sub?B-12:B);return `<text x="${R+8}" y="${y.toFixed(1)}" font-size="12.5" font-weight="800" fill="${e.c}">${esc(eur(e.v))}</text>`+(e.sub?`<text x="${R+8}" y="${(y+14).toFixed(1)}" font-size="11" font-weight="700" fill="${e.sc}">${esc(e.sub)}</text>`:'')}).join('');
  const d0=all.reduce((a,p)=>p[0]<a?p[0]:a,all[0][0]),d1=all.reduce((a,p)=>p[0]>a?p[0]:a,all[0][0]);
  out+=`<text x="${L}" y="${H-3}" font-size="11" fill="currentColor" opacity=".55">${esc(fdate(d0))}</text><text x="${R}" y="${H-3}" font-size="11" fill="currentColor" opacity=".55" text-anchor="end">${esc(fdate(d1))}</text>`;
  svg.innerHTML=out};
 draw();new ResizeObserver(draw).observe(svg);
}
function entry(c){const t=DET[c.id];return S.cards[c.id]||(S.cards[c.id]={n:0,h:0,r:0,w:false,tcg:t?.tcg||tcgOf(c.id),name:c.name,lid:c.lid,img:c.img||t?.img||'',set:t?.set||(tcgOf(c.id)==='pokemon'?String(c.id).slice(0,String(c.id).lastIndexOf('-')):CUR?.id)||'',setName:t?.setName||SETC[String(c.id).slice(0,String(c.id).lastIndexOf('-'))]?.set?.name||CUR?.set?.name||''})}
const full=()=>!!(CUR&&!CUR.loading&&CUR.cards.length&&(route.startsWith('ext-')||route.startsWith('x-'))&&CUR.cards.every(c=>c.cat==='DON!!'||qty(S.cards[c.id])));
function bump(k,d){
 if(d<0&&!FRIEND&&rmAsk(k))return;
 const c=M.list[M.i],t=DET[c.id],e=entry(c),was=full(),before=e[k]||0;
 e[k]=Math.max(0,before+d);e.u=Date.now();if(t)snap(t);if(d<0)exTrim(c.id);
 if(d>0&&M.scan&&!FRIEND){e.sc=e.sc||Date.now();SCANN.add(c.id)}

 save();drawModal();
 if(d>0&&!was&&full())setTimeout(completeFx,350);
 if(e[k]!==before&&!RM()){const o=$(`#mbox [data-q="${k}"][data-d="1"]`)?.previousElementSibling;if(o)o.classList.add('bnc')}
}
/* extension complète : un court message */
function completeFx(){
 if(RM()){toast('Extension complète !');return}
 const fx=document.createElement('div');fx.className='cfx';fx.setAttribute('role','status');
 const cols=['#22e0a8','#0f6b54','#f5b700','#ff5c8a','#4cc9f0','#b388ff'];
 fx.innerHTML=`<div class="cnf" aria-hidden="true">${Array.from({length:70},(_,i)=>`<i style="--x:${(Math.random()*100).toFixed(1)}vw;--d:${(Math.random()*.6).toFixed(2)}s;--t:${(1.6+Math.random()*1.4).toFixed(2)}s;--r:${Math.round(Math.random()*720-360)}deg;--s:${(Math.random()*40-20).toFixed(0)}vw;background:${cols[i%cols.length]};${i%3?'':'border-radius:50%;'}"></i>`).join('')}</div><div class="ring">100 %</div><h2>Extension complète !</h2><p class="note">${esc(CUR?.set?.name||'')}</p>`;
 document.body.appendChild(fx);let done=false;const end=()=>{if(done)return;done=true;fx.classList.add('out');setTimeout(()=>fx.remove(),250)};
 fx.addEventListener('click',end);setTimeout(end,3200);if(navigator.vibrate)try{navigator.vibrate([30,60,30])}catch(e){}
}
function toggleWish(){const c=M.list[M.i],t=DET[c.id],e=entry(c);e.w=!e.w;e.u=Date.now();if(t)snap(t);save();drawModal()}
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
  ${FRIEND?'':`<button class="btn alt" data-act="sealsell" data-id="${esc(s.id)}">${ICX.out}J’en ai vendu, échangé ou donné</button>`}
  <div class="prices" style="grid-template-columns:1fr 1fr"><div><span>Prix actuel / booster${s.curAt?' · '+esc(sdate(s.curAt)):''}${s.auto?' · auto':''}</span><b>${s.cur!=null?eur(s.cur):'—'}</b></div><div><span>Valeur du lot</span><b>${s.cur!=null?eur(s.cur*s.qty):'—'}</b></div></div>
  <div class="chart" id="schart" style="height:110px"><svg></svg></div>
  <form class="curf" id="curf" data-id="${esc(s.id)}"><input class="sel" name="cur" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Nouveau prix actuel (€/u)" required><button class="btn alt" type="submit">Relever</button></form>
  <div class="row"><button class="btn alt" data-act="editseal" data-id="${esc(s.id)}">Modifier</button><label class="btn alt">${s.img?'Changer la photo':'Ma photo'}<input type="file" accept="image/*" data-sphoto="${esc(s.id)}" hidden></label>${s.img?`<button class="btn alt" data-act="sphotodel" data-id="${esc(s.id)}">Dessin</button>`:''}</div>`);
 const pts=[];for(const p of s.ph||[])pts.push(p);if(!s.ph?.length&&s.cur!=null&&s.curAt)pts.push([s.curAt,s.cur]);
 const dd=[];for(const p of pts.sort((a,b)=>a[0].localeCompare(b[0]))){const l=dd[dd.length-1];if(l&&l[0]===p[0])l[1]=p[1];else dd.push(p.slice())}
 lineChart($('#schart svg'),dd,'Prix actuel d’un booster, relevé après relevé');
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
  <p class="note full" style="margin:0">Prix actuel : relevé chaque nuit quand c’est possible, sinon à saisir à la main.</p>
  <div class="row full">${s?`<button class="btn alt" type="button" data-act="sdel" data-id="${esc(s.id)}">Supprimer</button>`:''}<button class="btn" type="submit">${s?'Enregistrer':'Ajouter'}</button></div>
 </form>`);
}

/* ---------- ouverture : choisir les cartes obtenues, en images ---------- */
let PICK={},OPEN=null;
/* cartes par booster (par défaut ; modifiable à l'ouverture et retenu par extension) : Pokémon 10, One Piece 12, Riftbound 14, Naruto 10 */
const PPK0={pokemon:10,onepiece:12,riftbound:14,naruto:10};
const ppkOf=(k,set)=>S.ui?.ppk?.[k+':'+set]||PPK0[k]||10;
const pickN=()=>Object.values(PICK).reduce((a,b)=>a+pq(b),0),pickMax=()=>OPEN?OPEN.packs*OPEN.per:1e9;
function pickRoom(){if(pickN()<pickMax())return true;toast(`${pickMax()} cartes au maximum pour ${OPEN.packs} booster${OPEN.packs>1?'s':''} : ajoute un booster ou retire une carte.`);navigator.vibrate?.(30);return false}
function openSet(k,d){const s=S.sealed.find(x=>x.id===OPEN?.sid);if(!s)return;
 if(k==='packs')OPEN.packs=Math.max(1,Math.min(s.qty,OPEN.packs+d));
 else{OPEN.per=Math.max(1,Math.min(30,OPEN.per+d));const p=Object.assign({},S.ui?.ppk,{[OPEN.tcg+':'+OPEN.set]:OPEN.per});S.ui=Object.assign({},S.ui,{ppk:p,u:Date.now()});save()}
 if(pickN()>pickMax())toast('Tu as déjà choisi plus de cartes : retires-en quelques-unes.');openBar()}
function openBar(){const b=$('#obar');if(!b||!OPEN)return;const s=S.sealed.find(x=>x.id===OPEN.sid),st=(k,v,lbl,min,max)=>`<span class="ost"><small>${lbl}</small><span class="step"><button data-act="oset" data-k="${k}" data-d="-1" ${v<=min?'disabled':''} aria-label="Moins">−</button><output>${v}</output><button data-act="oset" data-k="${k}" data-d="1" ${v>=max?'disabled':''} aria-label="Plus">+</button></span></span>`;
 b.innerHTML=st('packs',OPEN.packs,'Boosters ouverts',1,s?.qty||1)+st('per',OPEN.per,'Cartes par booster',1,30);pickCount()}
async function vOpen(sid){
 const s=S.sealed.find(x=>x.id===sid&&!x.del);if(!s){go('boosters');return}
 if(s.tcg==='pokemon'){if(!SERIES)try{await loadSeries()}catch(e){}}else try{await xSets(s.tcg)}catch(e){}
 const x=sealSet(s);if(!x){go('boosters');return}
 if(OPEN?.sid!==sid){PICK={};OPEN={sid,tcg:s.tcg,set:x.id,setName:x.name,cards:[],q:'',packs:1,per:ppkOf(s.tcg,x.id)}}
 title('Ouverture · '+s.ext);
 app.innerHTML=`<div class="view" style="gap:10px"><div class="obar" id="obar"></div><input class="sel" id="oq" type="search" placeholder="Nom ou numéro de la carte" autocomplete="off" value="${esc(OPEN.q)}" style="flex:none"><div class="grow" id="ov"><p class="empty">Chargement des cartes…</p></div>
  <div class="pickbar"><span class="note" id="pcount"></span><button class="btn alt" data-act="openskip">Sans saisie</button><button class="btn warm" data-act="openok">Valider</button></div></div>`;
 if(!OPEN.cards.length){const c=s.tcg==='pokemon'?SETC[x.id]||LS.get('ctcg-c-'+x.id,null):null;
  if(c?.cards?.length)OPEN.cards=c.cards;
  else if(s.tcg!=='pokemon')try{const v=await xSet(s.tcg,x.id);OPEN.cards=v.cards.map(c=>({id:c.id,lid:c.lid,name:c.name,img:c.img}))}catch(e){if($('#ov'))$('#ov').innerHTML='<p class="empty">Cartes injoignables. Vérifie ta connexion, ou valide sans saisie.</p>';return}
  else try{const d=await api('/sets/'+encodeURIComponent(x.id));OPEN.cards=(d.cards||[]).map(b=>({id:b.id,lid:b.localId,name:b.name,img:b.image||''}));await enImgs(x.id,OPEN.cards)}
  catch(e){if($('#ov'))$('#ov').innerHTML='<p class="empty">Cartes injoignables. Vérifie ta connexion, ou valide sans saisie.</p>';return}}
 if(decodeURIComponent(route)!=='ouvrir-'+sid)return;
 openBar();drawOpen();
}
function drawOpen(){
 if(!$('#ov')||!OPEN)return;
 const q=OPEN.q.trim(),nq=norm(q);OPEN.view=q?OPEN.cards.filter(c=>norm(c.name).includes(nq)||String(c.lid)===q):OPEN.cards;
 pager($('#ov'),'open',OPEN.view,c=>{const P=PICK[c.id],k=pq(P);
  const own=qty(S.cards[c.id])>0;
  return `<button class="pk${k?' pick':own?' own':' miss'}" data-pick="${esc(c.id)}" aria-label="${esc(c.name)}"><span class="slot">${k&&!own?'<span class="nw">Nouvelle !</span>':''}${cImg(c.id,c.img,'low')?`<img loading="lazy" alt="" src="${esc(cImg(c.id,c.img,'low'))}">`:`<span class="nm">${esc(c.name)}</span>`}${k?`<span class="bdg">${P.h?`<i class="b-h">${I.star}</i>`:''}${P.r?`<i class="b-r">${I.rev}</i>`:''}</span><span class="pkc">${k}</span><span class="pkm" data-unpick="${esc(c.id)}" role="button" aria-label="Retirer une">−</span>`:''}</span><span class="ln"><span>${esc(c.lid||'')}</span></span></button>`},
  {mode:'card',ratio:88/63,extra:18,gap:8,empty:'Aucune carte trouvée.'});
 pickCount();
}
const pq=P=>P?(P.n||0)+(P.h||0)+(P.r||0):0;
function pickCount(){const n=pickN(),el=$('#pcount');if(el)el.textContent=n?`${n} / ${pickMax()} carte${n>1?'s':''} · appui long : ${OPEN?.tcg==='pokemon'?'holo / reverse':OPEN?.tcg==='riftbound'?'foil':'quantité'}`:`Touche les cartes obtenues${OPEN?.tcg==='pokemon'?' · appui long : holo / reverse':''}`}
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
  toast(`${c.name} ajoutée aux souhaits.`,'Annuler',()=>{const x=S.cards[c.id];if(!x)return;x.w=false;x.u=Date.now();save();PAGER?.draw()});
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
 s.qty-=Math.max(1,Math.min(s.qty,OPEN?.packs||1));if(s.qty<=0)s.del=true;s.u=Date.now();save();
 // cartes ajoutées : on ouvre le classeur de l'extension pour les voir à leur place
 const back=n&&OPEN?(OPEN.tcg==='pokemon'?(setCode(OPEN.set)?'ext-'+encodeURIComponent(setCode(OPEN.set)):''):'x-'+OPEN.tcg+'-'+OPEN.set):'';
 const np=OPEN?.packs||1;toast(n?`${n} carte${n>1?'s':''} ajoutée${n>1?'s':''} au classeur.`:np>1?`${np} boosters retirés du stock.`:'Booster retiré du stock.');
 PICK={};OPEN=null;
 go(back||'boosters');
 if(ids.length)pool(ids,4,async id=>{await detail(id)}).then(()=>save(true));
}

/* ---------- prochaines sorties ---------- */
function vNews(){
 title('Prochaines sorties');tools(`<button class="ib" data-act="addrel" aria-label="Ajouter une sortie">${I.plus}</button>`);
 const today=ymd();
 // une seule liste, par date de sortie
 const L=allRel().sort((a,b)=>a.date.localeCompare(b.date)||a.tcg.localeCompare(b.tcg));
 const items=L;
 RELV=L;
 app.innerHTML=`<div class="view narrow relv"><div class="grow" id="pv"></div><p class="note" style="margin:0;flex:none">Dates relevées chaque nuit chez TCGdex, RiftHunt et sur le site officiel One Piece. Ajoute les autres avec +. Le bouton calendrier ajoute la sortie à ton agenda.</p></div>`;
 pager($('#pv'),'journal',items,r=>{if(r.hdr)return `<div class="hdr">${esc(r.hdr)}</div>`;const d=Math.round((parseYmd(r.date)-parseYmd(today))/DAY);
  return `<div class="rw rlr"><span class="ti">${tcgIc(r.tcg)}</span><span class="tx"><b>${esc(r.name)}</b><small>${esc(fdate(r.date))} · ${esc(TCG[r.tcg]?.n||'')}</small></span><span class="d"><small>${d===0?'aujourd’hui':'J-'+d}</small></span>${S.releases.some(x=>x.id===r.id&&x.name)&&!DEFAULT_REL.some(x=>x.id===r.id)?`<button class="mini" data-act="reledit" data-id="${esc(r.id)}" aria-label="Modifier cette sortie" title="Modifier"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button>`:''}<button class="mini cal" data-act="relcal" data-id="${esc(r.id)}" aria-label="Ajouter à mon calendrier" title="Ajouter à mon calendrier">${I.calp}</button></div>`},
  {mode:'row',minW:9999,rowH:48,gap:6,empty:'Aucune sortie à venir. Touche + pour en ajouter.'});
}
let RELV=[];
/* partager une carte : image propre (visuel, nom, extension, rareté, prix) via le menu de partage du téléphone */
async function shareCard(){if(!M)return;const c=M.list[M.i],t=DET[c.id],e=S.cards[c.id]||{},k=tcgOf(c.id,e);
 toast('Préparation de l’image…');
 const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
 const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#0b0f0f');g.addColorStop(1,'#0f6b54');x.fillStyle=g;x.fillRect(0,0,W,H);
 let ok=false;const src=cImg(c.id,e.img||c.img,'high');
 // image directe, sinon via un relais d'images public quand le site d'origine refuse (One Piece, pokemon.com…)
 const getIm=async u=>{const r=await fetch(u,{mode:'cors'});if(!r.ok)throw 0;return createImageBitmap(await r.blob())};
 if(src)try{const im=await getIm(src).catch(()=>getIm('https://images.weserv.nl/?url='+encodeURIComponent(src.replace(/^https?:\/\//,''))+'&output=png'));const ch=900,cw=ch*im.width/im.height,X=(W-cw)/2,Y=110;
  x.save();x.shadowColor='rgba(40,220,170,.45)';x.shadowBlur=60;x.beginPath();x.roundRect(X,Y,cw,ch,28);x.fillStyle='#000';x.fill();x.restore();
  x.save();x.beginPath();x.roundRect(X,Y,cw,ch,28);x.clip();x.drawImage(im,X,Y,cw,ch);x.restore();ok=true}catch(err){}
 if(!ok){x.fillStyle='rgba(255,255,255,.08)';x.beginPath();x.roundRect(250,110,580,900,28);x.fill();x.fillStyle='#cde3dc';x.font='600 40px Manrope,system-ui';x.textAlign='center';x.fillText('Image indisponible',W/2,560)}
 x.textAlign='center';x.fillStyle='#fff';x.font='800 64px Manrope,system-ui';const nm=t?.name||c.name||'';x.fillText(nm.length>28?nm.slice(0,27)+'…':nm,W/2,1100);
 x.fillStyle='#cde3dc';x.font='600 36px Manrope,system-ui';x.fillText([t?.setName||e.setName,(t?.lid||c.lid)?'n° '+(t?.lid||c.lid):'',t?.rar||e.rar].filter(Boolean).join(' · ').slice(0,60),W/2,1160);
 const p=e.pn??t?.pz?.pn??t?.cm?.trend;if(p!=null&&!FRIEND?.hide){x.fillStyle='#22e0a8';x.font='800 54px Manrope,system-ui';x.fillText(eur(p),W/2,1240)}
 x.fillStyle='rgba(255,255,255,.55)';x.font='700 30px Manrope,system-ui';x.fillText('Classeur TCG · '+(TCG[k]?.n||''),W/2,1310);
 const blob=await new Promise(r=>cv.toBlob(r,'image/png')),f=new File([blob],`${(nm||'carte').replace(/[^a-z0-9]+/gi,'-').toLowerCase().slice(0,40)}.png`,{type:'image/png'});
 const text=`${nm}${t?.setName?' · '+t.setName:''}${p!=null?' · '+eur(p):''}`;
 if(navigator.canShare?.({files:[f]})){navigator.share({files:[f],text}).catch(()=>{});return}
 const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);toast('Image enregistrée : tu peux l’envoyer sur Discord.')}
/* ajout au calendrier : fichier .ics (journée entière, rappel la veille à 9 h) que le téléphone propose d'ajouter */
function relCal(id){const r=RELV.find(x=>x.id===id)||allRel().find(x=>x.id===id);if(!r)return;
 const d=r.date.replace(/-/g,''),n=new Date(parseYmd(r.date).getTime()+DAY),e=ymd(n).replace(/-/g,''),st=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
 const x=t=>String(t).replace(/[\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n');
 const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Classeur TCG//FR','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',
  `UID:${x(r.id)}@classeur-tcg`,`DTSTAMP:${st}`,`DTSTART;VALUE=DATE:${d}`,`DTEND;VALUE=DATE:${e}`,
  `SUMMARY:${x('Sortie '+(TCG[r.tcg]?.n||'TCG')+' : '+r.name)}`,`DESCRIPTION:${x('Ajouté depuis Classeur TCG')}`,'TRANSP:TRANSPARENT',
  'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${x('Demain : '+r.name)}`,'TRIGGER:-PT15H','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
 const f=new File([ics],`sortie-${(r.name||'tcg').replace(/[^a-z0-9]+/gi,'-').toLowerCase().slice(0,40)}.ics`,{type:'text/calendar'});
 if(navigator.canShare?.({files:[f]})){navigator.share({files:[f],title:r.name}).catch(()=>{});return}
 const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);toast('Ouvre le fichier pour l’ajouter à ton calendrier.')}
/* ajouter une sortie, ou modifier / supprimer une sortie ajoutée soi-même (les sorties relevées automatiquement ne se modifient pas) */
function relForm(id){const r=id&&!DEFAULT_REL.some(x=>x.id===id)?S.releases.find(x=>x.id===id&&x.name):null;
 sheet(`<h2>${r?'Modifier la sortie':'Nouvelle sortie'}</h2><form class="form" id="relf" data-id="${r?esc(r.id):''}">
  <label>TCG<select name="tcg">${Object.entries(TCG).map(([k,v])=>`<option value="${k}" ${r?.tcg===k?'selected':''}>${v.n}</option>`).join('')}</select></label>
  <label>Date<input name="date" type="date" required value="${r?esc(r.date):''}"></label>
  <label class="full">Nom<input name="name" required value="${r?esc(r.name):''}"></label>
  <div class="row full">${r?`<button class="btn alt" type="button" data-act="relrm" data-id="${esc(r.id)}">Supprimer</button>`:''}<button class="btn" type="submit">${r?'Enregistrer':'Ajouter'}</button></div></form>`);
}

/* ---------- souhaits : cartes et boosters, par TCG ---------- */
let WL=[],TOP=[],WT='',WK='c';
function vWish(){
 title(FRIEND?'Souhaits de '+FRIEND.pseudo:'Souhaits');
 const cards=Object.entries(S.cards).filter(([,e])=>e.w).map(([id,e])=>({id,lid:e.lid,name:e.name,img:e.img,e,tcg:tcgOf(id,e)}));
 const packs=S.wpacks.filter(p=>!p.del),has=k=>cards.some(c=>c.tcg===k)||packs.some(p=>p.tcg===k);
 if(!WT)WT=Object.keys(TCG).find(has)||'pokemon';
 const C=cards.filter(c=>c.tcg===WT).sort((a,b)=>(b.e.pn||0)-(a.e.pn||0)),P=packs.filter(p=>p.tcg===WT);
 const tc=C.reduce((s,c)=>s+(c.e.pn||0),0),tp=P.reduce((s,p)=>s+(p.cur||0),0);
 tools(FRIEND?'':WK==='c'?`<button class="ib" data-act="refreshwish" aria-label="Actualiser les prix">${I.rev}</button>`:`<button class="ib" data-act="addwp" aria-label="Ajouter un booster souhaité">${I.plus}</button>`);
 WL=C;
 app.innerHTML=`<div class="view" style="gap:10px">
  <div class="seg tc">${Object.keys(TCG).map(k=>`<button data-wt="${k}" aria-pressed="${k===WT}" aria-label="${esc(TCG[k].n)}">${tcgIc(k)}<span>${esc(TCG[k].n.replace(' Mythos',''))}</span></button>`).join('')}</div>
  <div class="seg"><button data-wk="c" aria-pressed="${WK==='c'}">Cartes${C.length?' · '+eur(tc):''}</button><button data-wk="b" aria-pressed="${WK==='b'}">Boosters${P.length?' · '+eur(tp):''}</button></div>
  <div class="grow" id="pv"></div></div>`;
 if(WK==='c')pager($('#pv'),'souhaits-'+WT,C,(c,i)=>pocket(c,i,'w').replace('pk miss','pk').replace(/<span class="ln">.*?<\/span><\/button>$/,`<span class="ln"><span>${esc(c.lid||'')}</span><span style="color:var(--hd)">${eur(c.e.pn)}</span></span></button>`).replace('<span class="slot">',`<span class="slot">${alertHit(c.e)?`<span class="alr">${I.bell}Prix atteint</span>`:c.e.tg!=null?`<span class="alr off">${I.bell}${eur(c.e.tg)}</span>`:''}`),
  {mode:'card',ratio:88/63,extra:18,gap:8,empty:FRIEND?'Aucune carte souhaitée dans ce jeu.':WT==='naruto'?'Ouvre une carte de ton classeur Naruto et touche le cœur.':'Ouvre une carte et touche le cœur pour l’ajouter ici.'});
 else pager($('#pv'),'wpacks-'+WT,P,p=>`<button class="rw" data-act="wp" data-id="${esc(p.id)}"><span class="pk2">${packArt(p)}</span><span class="tx"><b>${esc(p.ext)}</b><small>${esc(TCG[p.tcg]?.n||'')}</small></span><span class="pr"><span>${p.tg!=null?(wpHit(p)?'<span style="color:var(--orange)">Prix atteint</span>':'Cible '+eur(p.tg)):'Prix actuel'}</span><b>${p.cur!=null?eur(p.cur):'—'}</b></span></button>`.replace('class="rw"',wpHit(p)?'class="rw hit"':'class="rw"'),
  {mode:'row',minW:340,rowH:62,gap:8,empty:FRIEND?'Aucun booster souhaité dans ce jeu.':'Touche + pour ajouter un booster que tu veux.'});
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
