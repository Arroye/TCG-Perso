const APPV=269;   // à augmenter avec sw.js à chaque mise en ligne : affiché en bas des Réglages
/* Classeur TCG — base */
// iOS ignore user-scalable=no : on bloque le pincement nous-mêmes
['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
/* ---------- utilitaires ---------- */
const API='https://api.tcgdex.net/v2/fr';
/* apparence : auto (suit le téléphone), clair ou sombre */
const setTheme=m=>{m='light';/* thème Zen : toujours clair */try{localStorage.setItem('ctcg-theme',m)}catch(e){}if(m==='light'||m==='dark')document.documentElement.dataset.theme=m;else delete document.documentElement.dataset.theme;const dk=m==='dark'||(m!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches);document.querySelector('meta[name=theme-color]')?.setAttribute('content',dk?'#111716':'#e9d3ae')};
setTheme((()=>{try{return localStorage.getItem('ctcg-theme')||'auto'}catch(e){return 'auto'}})());
matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change',()=>setTheme((()=>{try{return localStorage.getItem('ctcg-theme')||'auto'}catch(e){return 'auto'}})()));
const DAY=864e5;
const $=s=>document.querySelector(s);
const app=$('#app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=v=>v==null||isNaN(v)?'—':v.toLocaleString('fr-FR',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2});
const ymd=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parseYmd=s=>{const[a,b,c]=String(s).split('-').map(Number);return new Date(a,(b||1)-1,c||1)};
const fdate=s=>parseYmd(s).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
function cacheSet(k,v){if(LS.set(k,v))return;try{Object.keys(localStorage).filter(x=>x.startsWith('ctcg-c-')&&x!==k).forEach(x=>localStorage.removeItem(x))}catch(e){}LS.set(k,v)}
let toastT,toastFn=null;function toast(m,act,fn){const t=$('#toast');t.innerHTML=esc(m)+(act?` <button type="button" id="toastb">${esc(act)}</button>`:'');toastFn=fn||null;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true;toastFn=null},act?4000:2400)}
/* images manquantes en français : on prend celles de la version anglaise de la même extension */
/* secours pokemontcg.io (images publiques) quand TCGdex n'a ni logo ni image */
const PTS=new Set('base1 base2 basep base3 base4 base5 gym1 gym2 neo1 neo2 si1 neo3 neo4 base6 ecard1 bp ecard2 ecard3 ex1 ex2 ex3 np ex4 tk1a tk1b ex5 ex6 pop1 ex7 ex8 ex9 ex10 pop2 ex11 ex12 tk2a tk2b pop3 ex13 ex14 pop4 ex15 pop5 ex16 dp1 dpp dp2 pop6 dp3 dp4 pop7 dp5 dp6 pop8 dp7 pl1 pop9 pl2 pl3 pl4 ru1 hgss1 hsp hgss2 hgss3 hgss4 col1 bwp bw1 mcd11 bw2 bw3 bw4 bw5 mcd12 bw6 dv1 bw7 bw8 bw9 bw10 xyp bw11 xy0 xy1 xy2 mcd14 xy3 xy4 xy5 dc1 xy6 xy7 xy8 mcd15 xy9 g1 xy10 xy11 mcd16 xy12 sm1 smp sm2 sm3 sm35 sm4 mcd17 sm5 sm6 sm7 sm75 mcd18 sm8 sm9 det1 sm10 sm11 sm115 sma mcd19 sm12 swshp swsh1 swsh2 swsh3 fut20 swsh35 swsh4 swsh45 swsh45sv swsh5 swsh6 swsh7 mcd21 cel25 cel25c swsh8 swsh9 swsh9tg swsh10 swsh10tg pgo mcd22 swsh11 swsh11tg swsh12 swsh12tg swsh12pt5 swsh12pt5gg svp sve sv1 sv2 sv3 sv3pt5 sv4 sv4pt5 sv5 sv6 sv6pt5 sv7 sv8 sv8pt5 sv9 sv10 zsv10pt5 rsv10pt5 me1 me2 me2pt5 me3 me4 me5 me55 me55c me6'.split(' '));
const PTX={'30th':'me55','30th-c':'me55c','sv10.5b':'zsv10pt5','sv10.5w':'rsv10pt5','lc':'base6','hgssp':'hsp','fut2020':'fut20','swsh10.5':'pgo','bog':'bp','cel25cc':'cel25c','swsh12.5gg':'swsh12pt5gg','tk-ex-latia':'tk1a','tk-ex-latio':'tk1b','tk-ex-p':'tk2a','tk-ex-m':'tk2b','2011bw':'mcd11','2012bw':'mcd12','2014xy':'mcd14','2015xy':'mcd15','2016xy':'mcd16','2017sm':'mcd17','2018sm':'mcd18','2018sm-fr':'mcd18','2019sm':'mcd19','2019sm-fr':'mcd19','2021swsh':'mcd21','2022swsh':'mcd22'};
const ptId=id=>{const x=PTX[id]||(/^(sv|me|swsh12)/.test(id)?id.replace(/^(sv|me)0(\d)/,'$1$2').replace('.5','pt5'):id.replace('.',''));return PTS.has(x)?x:''};
const ptLogo=id=>{const x=ptId(id);return x?`https://images.pokemontcg.io/${x}/logo.png`:''};
function ptImgs(id,cards){const x=ptId(id);if(!x)return 0;let n=0;for(const c of cards)if(!c.img&&c.lid){c.img=`https://images.pokemontcg.io/${x}/${String(c.lid).replace(/^0+(?=\d)/,'')}.png`;n++}return n}
/* dernier recours : même carte (même nom) dans une autre extension, de préférence de la même série */
const NSER=id=>{const m=/^tk-(xy|bw|hs|dp|sm|ex)/.exec(id);if(m)return {hs:'hgss'}[m[1]]||m[1];if(/sv$|^mfb$/.test(id))return 'sv';if(/bw$/.test(id))return 'bw';const p=/^(me|sv|swsh|sm|xy|bw|hgss|pl|dp|ex)/.exec(id);return p?p[1]:''};
async function nameImgs(id,cards){const m=cards.filter(c=>!c.img&&c.name);if(!m.length)return 0;const ser=NSER(id),promo=PROMO(id);let n=0;
 const J=async u=>{try{const r=await fetch(u);return r.ok?await r.json():null}catch(e){return null}};
 const pick=(a,own)=>{a=(a||[]).filter(x=>x.image&&!/\/tcgp\//.test(x.image)&&!x.image.includes('/'+id+'/'));const p=ser?a.filter(x=>x.image.includes('/'+ser+'/')):[];const h=p.length?p:a;return h.length?h[h.length-1].image:''};
 await pool(m,4,async c=>{
  /* 1) même nom ET même illustrateur : en pratique la même illustration (réimpression) */
  const d=c.id?await J('https://api.tcgdex.net/v2/en/cards/'+encodeURIComponent(c.id)):null;
  if(d?.illustrator){const im=pick(await J(`https://api.tcgdex.net/v2/en/cards?name=eq:${encodeURIComponent(d.name)}&illustrator=eq:${encodeURIComponent(d.illustrator)}`));if(im){c.img=im;n++;return}}
  if(promo)return;// promo sans réimpression connue : on garde le nom plutôt qu'une autre carte
  /* 2) à défaut, même nom, de préférence dans la même série */
  for(const L of ['fr','en']){const im=pick(await J(`https://api.tcgdex.net/v2/${L}/cards?name=eq:${encodeURIComponent(c.name)}`));if(im){c.img=im;n++;return}}});return n}
/* images corrigées à la main : Mew R/G/B (absents des bases), Collection Classique 30ᵉ (visuels officiels), Collection Classique Célébrations (carte d'origine) */
const CARDIMG=Object.assign({'30th-R':'img/cards/30th-R.webp','30th-G':'img/cards/30th-G.webp','30th-B':'img/cards/30th-B.webp','mep-093':'img/cards/mep-093.webp','mep-Museum':'img/cards/mep-museum.webp'},
 /* Collection Classique 30ᵉ : visuels officiels (galerie tcg.pokemon.com), dans l'ordre de la liste */
 Object.fromEntries(Array.from({length:30},(_,i)=>['30th-c-'+String(i+1).padStart(3,'0'),'https://dz3we2x72f7ol.cloudfront.net/expansions/30th-celebration/fr-fr/2M6P_Classic_FR_'+(i+1)+'.png'])),Object.fromEntries(Object.entries({'cel25cc-CC001':'fr/base/base1/2','cel25cc-CC002':'fr/base/base1/4','cel25cc-CC003':'fr/base/base1/15','cel25cc-CC004':'fr/base/base1/73','cel25cc-CC005':'fr/base/base5/8','cel25cc-CC006':'fr/base/base5/15','cel25cc-CC007':'en/gym/gym2/15','cel25cc-CC008':'en/base/basep/24','cel25cc-CC009':'fr/neo/neo1/20','cel25cc-CC010':'fr/neo/neo3/66','cel25cc-CC011':'fr/ex/ex4/9','cel25cc-CC012':'en/ex/ex7/86','cel25cc-CC013':'fr/ex/ex12/88','cel25cc-CC014':'fr/ex/ex15/93','cel25cc-CC015':'en/pop/pop5/17','cel25cc-CC016':'en/dp/dp4/15','cel25cc-CC017':'fr/pl/pl2/109','cel25cc-CC018':'fr/pl/pl3/145','cel25cc-CC019':'fr/hgss/hgss1/107','cel25cc-CC020':'fr/bw/bw1/113','cel25cc-CC021':'fr/bw/bw1/114','cel25cc-CC022':'fr/bw/bw4/54','cel25cc-CC023':'fr/xy/xy1/146','cel25cc-CC024':'fr/xy/xy6/76','cel25cc-CC025':'fr/sm/sm2/60'}).map(([k,v])=>[k,'https://assets.tcgdex.net/'+v])));
const PROMO=id=>/^(mep|svp|swshp|smp|xyp|bwp|hgssp|dpp|np|basep|miscp|xya)$/.test(id);
/* pokemontcg.io renvoie un dos de carte (640×892) au lieu d'une erreur quand il n'a pas l'image */
const imgDim=u=>new Promise(r=>{const i=new Image(),t=setTimeout(()=>r(''),15000);i.onload=()=>{clearTimeout(t);r(i.naturalWidth+'x'+i.naturalHeight)};i.onerror=()=>{clearTimeout(t);r('err')};i.src=u});
let PTBAD=null;async function ptCheck(cards){const m=cards.filter(c=>/^https:\/\/images\.pokemontcg\.io\//.test(c.img||''));if(!m.length)return;if(PTBAD===null)PTBAD=await imgDim('https://images.pokemontcg.io/zz0/999.png');
 await pool(m,8,async c=>{const d=await imgDim(c.img);if(d==='err'||d==='640x892'||(d&&d===PTBAD&&!/^(err|245x342|734x1024)$/.test(PTBAD)))c.img=''})}
/* visuels officiels français de l'encyclopédie pokemon.com (de Diamant & Perle à aujourd'hui) */
const OFFX={'sv10.5b':'zsv10pt5','sv10.5w':'rsv10pt5','swsh10.5':'pgo','cel25cc':'','det1':'det','swsh4.5':'swsh45','swsh4.5sv':'swsh45sv','swsh3.5':'swsh35','sm7.5':'sm75','sm3.5':'sm35','hgssp':'','dp2':''};
const OFFD={cel25:'CEL',swsh45sv:'SWSH45',swsh11tg:'SWSH11',swsh10tg:'SWSH10',swsh9tg:'SWSH9'};
const offCode=id=>id in OFFX?OFFX[id]:/\.5/.test(id)?id.replace(/0?(\d+)\.5/,'$1pt5'):/^(me|sv|swsh|sm|xy|bw|hgss|pl|dp|g1|dc1|dv1|col1|cel25$|mep|svp|swshp|smp|xyp|xya|sma|bwp|30th)/.test(id)?id:'';
const offUrl=(id,lid)=>{const c=offCode(id);if(!c||!lid)return '';const d=OFFD[c]||c.toUpperCase(),n=/^\d+$/.test(lid)?String(+lid):lid;return `https://assets.pokemon.com/static-assets/content-assets/cms2-fr-fr/img/cards/web/${d}/${d}_FR_${n}.png`};
async function offImgs(id,cards){if(!offCode(id))return 0;const m=cards.filter(c=>!CARDIMG[c.id]&&(!c.img||/\/en\/|pokemontcg/.test(c.img)));if(!m.length)return 0;let n=0;
 await pool(m,8,async c=>{const u=offUrl(id,c.lid);if(!u)return;let d=await imgDim(u);if(d&&d!=='err'){c.img=u;n++;return}
  // pas encore sur le site officiel français : Limitless TCG en français, puis galerie officielle anglaise
  const k=setCode(id),num=/^\d+$/.test(c.lid)?String(+c.lid).padStart(3,'0'):'';
  if(k&&num){const l=`https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/${k}/${k}_${num}_R_FR_LG.png`;d=await imgDim(l);if(d&&d!=='err'){c.img=l;n++;return}}
  const e=u.replace('/cms2-fr-fr/','/cms2/').replace(/_FR_([^/]+)$/,'_EN_$1');d=await imgDim(e);if(d&&d!=='err'){c.img=e;n++}});return n}
let SETCODE=null;const setCode=id=>{if(!SETCODE){SETCODE={};for(const[,,L]of PCD)for(const[k,,ids]of L)for(const i of ids)SETCODE[i]??=k}return SETCODE[id]||''};
/* liste française incomplète : on ajoute les cartes que seule la liste anglaise connaît (promos, Radiant Collection…) */
async function enMissing(id,c){if(PROMO(id))return;/* promos : celles de la liste anglaise ne sont souvent pas sorties en France, on s'en tient à la liste française */try{const r=await fetch('https://api.tcgdex.net/v2/en/sets/'+encodeURIComponent(id));if(!r.ok)return;const d=await r.json(),have=new Set(c.cards.map(x=>String(x.lid).toLowerCase()));
 const add=(d.cards||[]).filter(x=>!have.has(String(x.localId).toLowerCase())).map(x=>({id:x.id,lid:x.localId,name:x.name,img:x.image||'',en:1}));
 if(add.length){c.cards=c.cards.concat(add).sort((a,b)=>{const na=parseInt(String(a.lid).replace(/^\D+/,'')),nb=parseInt(String(b.lid).replace(/^\D+/,''));const pa=String(a.lid).replace(/\d.*$/,''),pb=String(b.lid).replace(/\d.*$/,'');return pa.localeCompare(pb)||(na||0)-(nb||0)})}}catch(e){}}
async function enImgs(id,cards){
 for(const c of cards)if(CARDIMG[c.id])c.img=CARDIMG[c.id];
 for(const c of cards)if(!CARDIMG[c.id]&&c.img&&/assets\.tcgdex\.net/.test(c.img)&&!c.img.includes('/'+id+'/'))c.img='';
 await ptCheck(cards);
 let n=await offImgs(id,cards);
 if(!cards.some(c=>!c.img))return n;
 try{const r=await fetch('https://api.tcgdex.net/v2/en/sets/'+encodeURIComponent(id));if(r.ok){const d=await r.json(),m={};for(const c of d.cards||[])if(c.image)m[String(c.localId).toLowerCase()]=c.image;for(const c of cards)if(!c.img&&m[String(c.lid).toLowerCase()]){c.img=m[String(c.lid).toLowerCase()];n++}}}catch(e){}
 n+=ptImgs(id,cards);await ptCheck(cards);
 return PROMO(id)?n:n+await nameImgs(id,cards)}
/* une demande sans réponse est abandonnée au bout de 20 s : sans ça, un réseau très lent laisse l'écran de chargement indéfiniment */
const tmo=()=>AbortSignal.timeout?{signal:AbortSignal.timeout(20000)}:{};
/* pas de réseau : message et bouton « Réessayer » (l'écran se relance aussi tout seul au retour du réseau) */
const netErr=()=>`<div class="empty neterr"><p>${navigator.onLine===false?'Pas de connexion.':'Cartes injoignables pour le moment.'}</p><button class="btn" type="button" data-act="retry">Réessayer</button></div>`;
addEventListener('online',()=>{if(document.querySelector('#app .neterr'))render()});
async function api(path){let r=await fetch(API+path,tmo());if(r.status===404&&/^\/(sets|cards)\//.test(path))r=await fetch(API.replace('/fr','/en')+path,tmo());if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
/* extensions de la version anglaise : logos et nombres de cartes manquants en français */
let ENS=LS.get('ctcg-en',null);
async function loadEN(){if(ENS&&Date.now()-ENS.t<7*DAY)return ENS;try{const L=await fetch(API.replace('/fr','/en')+'/sets').then(r=>r.json());ENS={t:Date.now(),m:Object.fromEntries(L.map(x=>[x.id,{logo:x.logo||'',total:x.cardCount?.total||0,name:x.name}]))};cacheSet('ctcg-en',ENS)}catch(e){}return ENS}
const enOf=id=>ENS?.m?.[id];
async function pool(items,n,fn){let i=0;const w=async()=>{while(i<items.length){const k=i++;try{await fn(items[k],k)}catch(e){}}};await Promise.all(Array.from({length:Math.min(n,items.length)},w))}
const I={
 eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 eyeOff:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20 20 4"/></svg>',
 home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/></svg>',
 star:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6.2 6.6.7-5 4.5 1.4 6.6L12 17.2l-5.9 3.3 1.4-6.6-5-4.5 6.6-.7z"/></svg>',
 rev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/></svg>',
 prev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
 next:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
 close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
 heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
 chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V4M4 20h16"/><path d="M7 15l4-5 3 3 5-6"/></svg>',
 gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
 filter:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/></svg>',
 share:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/></svg>',
 calp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4M12 12.5v5M9.5 15h5"/></svg>',
 plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
 discord:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.3 5.3A16.6 16.6 0 0 0 15.2 4l-.5 1a15.4 15.4 0 0 0-5.4 0L8.8 4a16.6 16.6 0 0 0-4.1 1.3C2.1 9.2 1.4 13 1.7 16.7a16.7 16.7 0 0 0 5 2.6l1.1-1.7a10.8 10.8 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 11 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.7a16.7 16.7 0 0 0 5-2.6c.4-4.3-.7-8-3-11.4ZM8.7 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"/></svg>',
 tune:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg>',
 cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg>',
 users:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.6.1 4.4 1.7 5 4.4"/></svg>',
 dash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="9" rx="2"/><rect x="13.5" y="3.5" width="7" height="5" rx="2"/><rect x="13.5" y="11.5" width="7" height="9" rx="2"/><rect x="3.5" y="15.5" width="7" height="5" rx="2"/></svg>',
 chev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
 bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>',
 bolt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/></svg>',
 heartF:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>'
};
I.deck='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="3.5" y="6.5" width="8" height="12" rx="1.2" transform="rotate(-14 7.5 12.5)"/><rect x="12.5" y="6.5" width="8" height="12" rx="1.2" transform="rotate(14 16.5 12.5)"/><rect x="8" y="4" width="8" height="12.5" rx="1.2" fill="currentColor"/></svg>';I.menu='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const TCG={pokemon:{n:'Pokémon'},onepiece:{n:'One Piece'},naruto:{n:'Naruto Mythos'},riftbound:{n:'Riftbound'}};
// noms relevés sur l'API TCGdex FR (déc. 2026) ; une rareté absente est classée la plus haute
const RAR=['Commune','Peu Commune','Promo','Rare','Rare Holo','Holo Rare','Rare Holo LV.X','Rare Prime','LÉGENDE','Rare Holo EX','Rare Holo GX','Rare Holo V','Holo Rare V','Rare Holo VMAX','Holo Rare VMAX','Rare Holo VSTAR','Holo Rare VSTAR','Radieux Rare','Magnifique','Double rare','Rare Brillante','Brillant Rare','Rare Chromatique','Shiny rare','Chromatique rare','Ultra Rare','Chromatique ultra rare','Illustration rare','Illustration spéciale rare','Rare Secrète','Hyper rare','Rare Noir Blanc','Magnifique rare','Méga Hyper Rare','ACE SPEC Rare','HIGH-TECH rare','Sans Rareté'];
const rarIdx=r=>{const i=RAR.findIndex(x=>x.toLowerCase()===String(r||'').toLowerCase());return i<0?50:i};

/* dessins maison : booster et symboles des TCG (originaux, sans logo de marque) */
const ART={
 booster:`<svg viewBox="0 0 60 90" aria-hidden="true"><defs><linearGradient id="bg1" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#416B66"/><stop offset="1" stop-color="#2A4343"/></linearGradient></defs>
  <rect x="4" y="9" width="52" height="72" rx="2" fill="url(#bg1)"/>
  <path d="M3 3h54v7H3zM3 80h54v7H3z" fill="#d9dbd5"/><path d="M3 10l3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3M3 80l3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3" fill="none" stroke="#b9bcb5" stroke-width=".8"/>
  <rect x="18" y="26" width="24" height="34" rx="3" fill="#F1D49A" transform="rotate(-8 30 43)"/><circle cx="30" cy="43" r="5" fill="#D35E36"/>
  <path d="M4 9h12L8 81H4z" fill="#fff" opacity=".14"/></svg>`
};
const EMB={
 pokemon:`<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="52" cy="80" rx="40" ry="5" fill="#000" opacity=".07"/>
  <path d="M14 66C14 40 30 25 48 25s29 14 29 37v4z" fill="#c8372d"/>
  <path d="M48 25C41 36 38 50 39 66" fill="none" stroke="#9e2a22" stroke-width="2.5"/><path d="M48 25c8 10 12 24 12 41" fill="none" stroke="#9e2a22" stroke-width="2" opacity=".6"/>
  <path d="M20 46c3-10 10-16 18-18" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>
  <path d="M14 60h63v7H14z" fill="#a82e25"/>
  <path d="M70 60c14-2 24 0 28 6-6 5-18 6-30 4z" fill="#9e2a22"/>
  <circle cx="48" cy="25" r="3.6" fill="#9e2a22"/></svg>`,
 onepiece:`<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="66" rx="45" ry="15" fill="#e3c27a"/><ellipse cx="50" cy="64" rx="45" ry="14" fill="#F1D49A" stroke="#c9a458" stroke-width="2"/>
  <path d="M14 62c6 4 14 6 22 7M64 69c8-1 16-3 22-7M50 51v-1" fill="none" stroke="#d4b066" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M28 62C28 38 37 28 50 28s22 10 22 34c-7 4-37 4-44 0z" fill="#f4dca8" stroke="#c9a458" stroke-width="2"/>
  <path d="M28.5 54c8 3 35 3 43 0l.5 8c-7 4-37 4-44 0z" fill="#2A4343"/>
  <path d="M36 36c-2 6-3 12-3 17M50 30v21M64 36c2 6 3 12 3 17" fill="none" stroke="#d4b066" stroke-width="1.4" opacity=".8"/></svg>`,
 naruto:`<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(40 50 50)"><path d="M50 4l11 36-11 6-11-6z" fill="#dfe4e2" stroke="#646756" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 8v36" stroke="#a9b0ad" stroke-width="2"/>
  <rect x="42" y="44" width="16" height="6" rx="1.5" fill="#646756"/><rect x="45" y="50" width="10" height="28" rx="1.5" fill="#416B66"/>
  <path d="M45 55l10 3M45 61l10 3M45 67l10 3M45 73l10 3" stroke="#2A4343" stroke-width="1.8"/>
  <circle cx="50" cy="86" r="7.5" fill="none" stroke="#646756" stroke-width="4"/></g></svg>`,
 riftbound:`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 7l30 22-7 51-23 14-23-14-7-51z" fill="#416B66"/><path d="M50 7l30 22-30 8-30-8z" fill="#5d8a84"/><path d="M20 29l30 8v57L27 80z" fill="#2A4343" opacity=".55"/>
  <path d="M50 14l-5 24 9 16-7 34" fill="none" stroke="#F1D49A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 14l-5 24 9 16-7 34" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/></svg>`
};
// images de l'accueil : celles choisies par Adrien sont l'image de base pour tout le monde (img/logos/), chacun peut la remplacer dans Réglages
const DEFLOGO={pokemon:'img/logos/pokemon.webp?v=2',onepiece:'img/logos/onepiece.webp?v=2',naruto:'img/logos/naruto.webp?v=2',riftbound:'img/logos/riftbound.webp?v=2'};
// icônes des jeux : fixes, les mêmes pour tout le monde
const logoSrc=k=>DEFLOGO[k]||'';
const tcgIc=k=>logoSrc(k)?`<img class="tic" alt="" src="${esc(logoSrc(k))}">`:(EMB[k]||'');
const hasLogo=k=>!!logoSrc(k);
/* ---------- état (synchronisé) ---------- */
const DEFAULT_REL=[
 {id:'r1',tcg:'pokemon',name:'Méga-Évolution – Poings Fluides',date:'2027-02-06',u:1},
 {id:'r2',tcg:'riftbound',name:'Legacy',date:'2027-01-29',u:1},
 {id:'r3',tcg:'naruto',name:'Chapitre 3 – Akatsuki Tōrai',date:'2027-01-29',u:1},
 {id:'r4',tcg:'onepiece',name:'OP-19 « Come In, World »',date:'2027-03-05',u:1},
 {id:'r5',tcg:'riftbound',name:'The Reckoning',date:'2027-04-30',u:1}];
const blank=()=>({v:1,updated:0,cards:{},sealed:[],releases:DEFAULT_REL.slice(),hist:{total:[],c:{},cv:[],sv:[]},logos:{},wpacks:[],photos:{},ex:[],led:[],rgs:[],decks:[]});
let S=Object.assign(blank(),LS.get('ctcg-state',{}));
const WSH='<span class="wsh"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></span>';
let FRIEND=null,ME=null;// ami consulté (lecture seule) · compte connecté
S.hist=Object.assign({total:[],c:{},cv:[],sv:[]},S.hist||{});S.logos=S.logos||{};S.wpacks=S.wpacks||[];S.photos=S.photos||{};
/* photo prise par Adrien : prioritaire sur l'image de la base */
// image d'une carte : celle enregistrée avec la carte, sinon celle trouvée depuis (images fixes de l'appli, cache de l'extension)
const cacheImg=id=>{id=String(id);if(id.includes(':'))return '';const set=id.slice(0,id.lastIndexOf('-')),c=SETC[set]||LS.get('ctcg-c-'+set,null);const f=c?.cards?.find(x=>x.id===id)?.img;if(f)return f;
 // extension jamais ouverte sur ce téléphone : scan Limitless en français (cartes récentes)
 const k=setCode(set),n=id.slice(id.lastIndexOf('-')+1);return k&&/^\d+$/.test(n)?`https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/${k}/${k}_${n.padStart(3,'0')}_R_FR_LG.png`:''};
const cImg=(id,img,q)=>S.photos?.[id]?.d||imgU(img||CARDIMG[id]||cacheImg(id),q);
function save(silent){if(FRIEND)return;S.updated=Date.now();if(typeof GIDX!=='undefined')GIDX=null;if(!LS.set('ctcg-state',S))toast('Mémoire du navigateur pleine : vide le cache des cartes dans Réglages.');if(!silent)Drive.schedule()}
const qty=e=>e?(e.n||0)+(e.h||0)+(e.r||0):0;
const val=e=>e?(e.n||0)*(e.pn||0)+(e.h||0)*(e.ph||e.pn||0)+(e.r||0)*(e.pr||e.pn||0):0;
const alertHit=e=>!!(e&&e.w&&e.tg!=null&&e.pn!=null&&e.pn<=e.tg);
const wpHit=p=>!!(p&&!p.del&&p.tg!=null&&p.cur!=null&&p.cur<=p.tg);
const owned=()=>Object.entries(S.cards).filter(([,e])=>qty(e)>0);
function addHist(arr,v){if(v==null||isNaN(v))return arr;arr=arr||[];const t=ymd();const l=arr[arr.length-1];if(l&&l[0]===t)l[1]=v;else arr.push([t,v]);if(arr.length>400)arr.splice(0,arr.length-400);return arr}
function recordTotals(T){const r=x=>Math.round(x*100)/100;
 if(T.cv+T.sc>0)S.hist.total=addHist(S.hist.total,r(T.cv+T.sc));if(T.cv>0)S.hist.cv=addHist(S.hist.cv,r(T.cv));if(T.sc>0)S.hist.sv=addHist(S.hist.sv,r(T.sc));
 S.hist.t=S.hist.t||{};for(const k of Object.keys(TCG)){const x=totals(k),h=S.hist.t[k]||(S.hist.t[k]={cv:[],sv:[]});if(x.cv>0)h.cv=addHist(h.cv,r(x.cv));if(x.sc>0)h.sv=addHist(h.sv,r(x.sc))}save(true)}
const hue=x=>{let h=0;for(const c of String(x))h=(h*31+c.charCodeAt(0))>>>0;return h%360};
const TCGH={onepiece:3,naruto:2,riftbound:1};
const PCOL=['#2A4343','#416B66','#646756','#D35E36','#8a6a2e','#5b6f5e'];
// image TCGdex manquante : on affiche le nom à la place
const logoImg=(url,name)=>url?`<img loading="lazy" alt="${esc(name)}" src="${esc(url)}.webp" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:this.alt}))">`:`<span>${esc(name)}</span>`;
/* booster dessiné aux couleurs de l'extension, ou photo de l'utilisateur */
function sealSet(s){const n=norm(s.ext);
 if(s.tcg==='pokemon'&&PCDX[s.sid]?.ids?.length)return allSets().find(x=>x.id===PCDX[s.sid].ids[0])||null;
 if(s.tcg==='pokemon'){const p=Object.values(PCDX).find(p=>p.ids.length&&norm(p.name)===n);return allSets().find(x=>x.id===s.sid)||(p&&allSets().find(x=>x.id===p.ids[0]))||allSets().find(x=>norm(x.name)===n)||null}
 const L=XS[s.tcg]?.sets||[],x=L.find(x=>x.id===s.sid)||L.find(x=>norm(x.name)===n)||L.find(x=>n.includes(norm(x.id)))||L.find(x=>norm(x.name).length>3&&n.includes(norm(x.name)));
 return x?Object.assign({serie:s.tcg,serieName:'',logo:''},x):null}
/* autres TCG : listes de cartes préparées chaque nuit dans data/ (dépôt GitHub) */
const DATA=(()=>{const m=location.hostname.match(/^([^.]+)\.github\.io$/i),repo=location.pathname.split('/').filter(Boolean)[0];return m&&repo?`https://raw.githubusercontent.com/${m[1]}/${repo}/main/data/`:'data/'})();
const XS={},XF={},XIMG={};
const REPO=DATA.replace(/data\/$/,'');
/* images One Piece récupérées la nuit (version anglaise, PokéWallet) */
async function xImgs(k){if(k!=='onepiece'||XIMG[k])return XIMG[k]||{};try{XIMG[k]=await xget(k+'/images.json')}catch(e){XIMG[k]={}}for(const[id,e]of Object.entries(S.cards))if(XIMG[k][id]&&tcgOf(id,e)===k)e.img=REPO+XIMG[k][id];return XIMG[k]}
async function xget(p){for(const b of [...new Set([DATA,'data/'])]){try{const r=await fetch(b+p,{cache:'no-cache',...tmo()});if(r.ok)return await r.json()}catch(e){}}throw new Error('données')}
async function xSets(k){if(XS[k])return XS[k];const c=LS.get('ctcg-x-'+k,null);if(c&&Date.now()-c.t<6*36e5)return XS[k]=c.v;
 try{const v=await xget(k+'/sets.json');XS[k]=v;cacheSet('ctcg-x-'+k,{t:Date.now(),v});return v}catch(e){if(c)return XS[k]=c.v;throw e}}
function xDet(c,k,v){const has={n:c.nonfoil!==false,h:k==='riftbound'&&c.foil!==false,r:false};if(!has.n&&!has.h)has.n=true;
 return{id:c.id,cmid:c.cm||null,lid:c.lid,name:c.name,img:c.img,rar:c.rar,cat:c.cat,set:v.id,setName:v.name,tcg:k,has,cm:c.pn!=null||c.pf!=null?{trend:c.pn,th:c.pf}:null,pz:{pn:c.pn,ph:c.pf??c.pn,pr:c.pn},x:c.x||null}}
async function xSet(k,id){const key=k+'/'+id;const v=XF[key]||(XF[key]=await xget(`${k}/${encodeURIComponent(id)}.json`));
 if(k==='onepiece'){const m=await xImgs(k);for(const c of v.cards)c.img=m[c.id]?REPO+m[c.id]:c.img}
 for(const c of v.cards)if(!DET[c.id])DET[c.id]=xDet(c,k,v);return v}
const tcgOf=(id,e)=>e?.tcg||(String(id).includes(':')?String(id).split(':')[0]:'pokemon');
/* image : TCGdex donne une adresse sans extension, les autres une adresse complète */
/* One Piece : le site officiel interdit l'affichage de ses images ailleurs → visuels publics de Limitless TCG (anglais, puis japonais) */
const LTC='https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/one-piece/';
const opLtc=u=>{const m=/\/card\/(([A-Z0-9]+)-[A-Z0-9]+(?:_[a-z]\d+)?)\.(?:webp|png)/i.exec(u);return m?`${LTC}${m[2]}/${m[1]}_EN.webp`:''};
const LLT='https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/';
const altSrc=u=>{
 // Pokémon : site officiel français absent → Limitless en français → Limitless en anglais → site officiel anglais
 let m=/\/cms2-fr-fr\/img\/cards\/web\/([A-Z0-9]+)\/\1_FR_(\d+)\.png$/.exec(u);if(m)return `${LLT}${m[1]}/${m[1]}_${m[2].padStart(3,'0')}_R_FR_LG.png`;
 m=/\/tpci\/([A-Z0-9]+)\/\1_(\d+)_R_FR_LG\.png$/.exec(u);if(m)return u.replace('_R_FR_LG','_R_EN_LG');
 m=/\/tpci\/([A-Z0-9]+)\/\1_(\d+)_R_EN_LG\.png$/.exec(u);if(m)return `https://assets.pokemon.com/static-assets/content-assets/cms2/img/cards/web/${m[1]}/${m[1]}_EN_${+m[2]}.png`;
 if(!u.startsWith(LTC))return '';if(u.endsWith('_EN.webp'))return u.replace('_EN.webp','_JP.webp');const b=u.replace(/_[a-z]\d+_JP\.webp$/,'_EN.webp');return b!==u?b:''};
function altImg(el){const n=altSrc(el.src);if(n){el.src=n;return true}return false}
const imgU=(u,q)=>!u?'':/onepiece-cardgame\.com/.test(u)?opLtc(u):/^https:\/\/assets\.tcgdex\.net\//.test(u)?`${u}/${q}.webp`:u;
function packArt(s){const x=sealSet(s),h=x?hue(x.id):(TCGH[s.tcg]??hue(s.ext));
 const mine=!s.img&&!s.pimg&&typeof MYPACKS!=='undefined'?(MYPACKS[s.tcg+':'+(PCDX[s.sid]||s.tcg!=='pokemon'?s.sid:findCode(s.tcg,s.ext))]||[])[0]:'';
 if(s.img||s.pimg||mine)return `<span class="pack photo"><img alt="" src="${esc(s.img||s.pimg||mine)}"></span>`;
 return `<span class="pack" style="--pc:${PCOL[h%PCOL.length]}"><span class="crimp"></span><span class="pbody"><span class="plogo">${x?.logo?logoImg(x.logo,s.ext):`<span>${esc(s.ext)}</span>`}</span></span><span class="crimp"></span></span>`}
function totals(k){
 const o=owned().filter(([id,e])=>!k||tcgOf(id,e)===k);let cv=0,n=0;for(const[,e]of o){cv+=val(e);n+=qty(e)}
 let sc=0,sq=0,sn=0;for(const s of S.sealed.filter(x=>!x.del&&(!k||x.tcg===k))){sc+=s.qty*(s.cur??0);sq+=s.qty;if(s.cur==null)sn+=s.qty}
 return{cv,n,u:o.length,sc,sq,sn};
}

/* ---------- données TCGdex ---------- */
const DET={},SETC={};
function trim(d){
 const cm=d.pricing?.cardmarket||null,v=d.variants||null;
 const has={n:v?!!v.normal:true,h:v?!!v.holo:true,r:v?!!v.reverse:true};
 if(!has.n&&!has.h&&!has.r)has.n=true;
 const nz=x=>x>0?x:null;// l'API renvoie 0 quand il n'y a pas de prix
 const tr=cm?(nz(cm.trend)??nz(cm.avg)):null,th=cm?(nz(cm['trend-holo'])??nz(cm['avg-holo'])):null;
 return {id:d.id,cmid:d.pricing?.cardmarket?.idProduct||null,lid:d.localId,name:d.name,img:CARDIMG[d.id]||d.image||'',rar:d.rarity||'',cat:d.category||'',ill:d.illustrator||'',
  set:d.set?.id||'',setName:d.set?.name||'',has,
  cm:cm?{trend:tr,low:cm.low??null,avg30:cm.avg30??null,avg7:cm.avg7??null,avg1:cm.avg1??null,th,upd:cm.updated||''}:null,
  pz:{pn:tr,ph:has.n?(th??tr):tr,pr:th??tr},
  g:{hp:d.hp??null,types:d.types||[],stage:d.stage||'',evo:d.evolveFrom||'',atk:(d.attacks||[]).map(x=>({c:x.cost||[],n:x.name||'',d:x.damage??'',e:x.effect||''})),abi:(d.abilities||[]).map(x=>({t:x.type||'Talent',n:x.name||'',e:x.effect||''})),
   weak:(d.weaknesses||[]).map(x=>({t:x.type,v:x.value||''})),res:(d.resistances||[]).map(x=>({t:x.type,v:x.value||''})),ret:d.retreat??null,reg:d.regulationMark||'',std:d.legal?.standard??null,eff:d.effect||'',tt:d.trainerType||'',et:d.energyType||'',sfx:d.suffix||''}};
}
function snap(t){
 const e=S.cards[t.id];if(!e)return;if(t.tcg)e.tcg=t.tcg;
 Object.assign(e,{name:t.name,lid:t.lid,img:t.img,rar:t.rar,cat:t.cat,set:t.set||e.set,setName:t.setName||e.setName,has:t.has,pn:t.pz.pn,ph:t.pz.ph,pr:t.pz.pr,pt:ymd()});
 if(t.pz.pn!=null)S.hist.c[t.id]=addHist(S.hist.c[t.id],t.pz.pn);
}
async function detail(id){
 if(DET[id])return DET[id];
 if(String(id).includes(':')){const e=S.cards[id];if(!e?.set)return null;await xSet(tcgOf(id,e),e.set);if(S.cards[id]&&DET[id]){snap(DET[id]);save(true)}return DET[id]||null}
 const t=trim(await api('/cards/'+encodeURIComponent(id)));
 DET[id]=t;const c=SETC[t.set];if(c){c.det[id]=t;cacheSet('ctcg-c-'+t.set,c)}
 if(S.cards[id]){snap(t);save(true)}
 return t;
}
let SERIES=LS.get('ctcg-series',null);
async function loadSeries(force){
 if(SERIES&&!force&&Date.now()-SERIES.t<7*DAY)return SERIES;
 const list=(await api('/series')).filter(s=>s.id!=='tcgp');
 const out=[];
 await pool(list,6,async(s,i)=>{const d=await api('/series/'+encodeURIComponent(s.id));
   out[i]={id:s.id,name:s.name,logo:s.logo||'',sets:(d.sets||[]).map(x=>({id:x.id,name:x.name,logo:x.logo||'',total:x.cardCount?.total||0,off:x.cardCount?.official||0}))}});
 SERIES={t:Date.now(),list:out.filter(Boolean).reverse()};
 cacheSet('ctcg-series',SERIES);return SERIES;
}
const allSets=()=>(SERIES?.list||[]).flatMap(s=>s.sets.map(x=>Object.assign({serie:s.id,serieName:s.name},x)));
const setInfo=id=>allSets().find(x=>x.id===id);
/* liste des séries internationales (ordre et noms de PokéCardex, déc. 2026) ; cartes : identifiants TCGdex */
const PCD=[["Méga-Évolution","me",[["DLR","Règne Delta",["me06"]],["30C","30ᵉ Anniversaire",["30th","30th-c"]],["PBL","Nuit Noire",["me05"]],["CRI","Chaos Ascendant",["me04"]],["POR","Équilibre Parfait",["me03"]],["ASC","Héros Transcendants",["me02.5"]],["PFL","Flammes Fantasmagoriques",["me02"]],["MEG","Méga-Évolution",["me01"]],["MEE","Énergies Méga-Évolution",["mee"]],["MEP","Promos Méga-Évolution",["mep"]]]],["Écarlate et Violet","sv",[["BLK","Foudre Noire",["sv10.5b"]],["WHT","Flamme Blanche",["sv10.5w"]],["DRI","Rivalités Destinées",["sv10"]],["JTG","Aventures Ensemble",["sv09"]],["PRE","Évolutions Prismatiques",["sv08.5"]],["SSP","Étincelles Déferlantes",["sv08"]],["SCR","Couronne Stellaire",["sv07"]],["SFA","Fable Nébuleuse",["sv06.5"]],["TWM","Mascarade Crépusculaire",["sv06"]],["TEF","Forces Temporelles",["sv05"]],["PAF","Destinées de Paldea",["sv04.5"]],["PAR","Faille Paradoxe",["sv04"]],["MEW","151",["sv03.5"]],["OBF","Flammes Obsidiennes",["sv03"]],["PAL","Évolutions à Paldea",["sv02"]],["SVI","Écarlate et Violet",["sv01"]],["SVE","Énergies Écarlate et Violet",["sve"]],["SVP","Promos Écarlate et Violet",["svp"]]]],["Épée et Bouclier","swsh",[["CRZ","Zénith Suprême",["swsh12.5","swsh12.5gg"]],["SIT","Tempête Argentée",["swsh12","swsh12tg"]],["LOR","Origine Perdue",["swsh11","swsh11tg"]],["PGO","Pokémon GO",["swsh10.5"]],["ASR","Astres Radieux",["swsh10","swsh10tg"]],["BRS","Stars Étincelantes",["swsh9","swsh9tg"]],["FST","Poing de Fusion",["swsh8"]],["CEL","Célébrations",["cel25","cel25cc"]],["EVS","Évolution Céleste",["swsh7"]],["CRE","Règne de Glace",["swsh6"]],["SWSH5","Styles de Combat",["swsh5"]],["SWSH45","Destinées Radieuses",["swsh4.5","swsh4.5sv"]],["SWSH4","Voltage Éclatant",["swsh4"]],["SWSH35","La Voie du Maître",["swsh3.5"]],["SWSH3","Ténèbres Embrasées",["swsh3"]],["SWSH2","Clash des Rebelles",["swsh2"]],["SWSH1","Épée et Bouclier",["swsh1"]],["PRSWSH","Promos Épée et Bouclier",["swshp"]]]],["Soleil et Lune","sm",[["SM12","Éclipse Cosmique",["sm12"]],["SM115","Destinées Occultes",["sm115","sma"]],["SM11","Harmonie des Esprits",["sm11"]],["SM10","Alliance Infaillible",["sm10"]],["SM09","Duo de Choc",["sm9"]],["SM08","Tonnerre Perdu",["sm8"]],["SM75","Majesté des Dragons",["sm7.5"]],["SM07","Tempête Céleste",["sm7"]],["SM06","Lumière Interdite",["sm6"]],["SM05","Ultra-Prisme",["sm5"]],["SM04","Invasion Carmin",["sm4"]],["SLE","Légendes Brillantes",["sm3.5"]],["SM03","Ombres Ardentes",["sm3"]],["SM02","Gardiens Ascendants",["sm2"]],["SM01","Soleil et Lune",["sm1"]],["PRSM","Promos Soleil et Lune",["smp"]]]],["XY","xy",[["EVO","Évolutions",["xy12"]],["STS","Offensive Vapeur",["xy11"]],["FAC","Impact des Destins",["xy10"]],["GNR","Générations",["g1"]],["BKP","Rupture Turbo",["xy9"]],["BKT","Impulsion Turbo",["xy8"]],["AOR","Origines Antiques",["xy7"]],["ROS","Ciel Rugissant",["xy6"]],["DCR","Double Danger",["dc1"]],["PRC","Primo-Choc",["xy5"]],["PHF","Vigueur Spectrale",["xy4"]],["FFI","Poings Furieux",["xy3"]],["FLF","Étincelles",["xy2"]],["XY","XY",["xy1"]],["KSS","Bienvenue à Kalos",["xy0"]],["PRXY","Promos X&Y",["xyp"]]]],["Noir et Blanc","bw",[["LTR","Legendary Treasures",["bw11","rc"]],["PLB","Explosion Plasma",["bw10"]],["PLF","Glaciation Plasma",["bw9"]],["PLS","Tempête Plasma",["bw8"]],["BCR","Frontières Franchies",["bw7"]],["DRV","Coffre des Dragons",["dv1"]],["DRX","Dragons Exaltés",["bw6"]],["DEX","Explorateurs Obscurs",["bw5"]],["NXD","Destinées Futures",["bw4"]],["NVI","Nobles Victoires",["bw3"]],["EPO","Pouvoirs Émergents",["bw2"]],["BLW","Noir & Blanc",["bw1"]],["PRBW","Promos Black Star Noir & Blanc",["bwp"]]]],["Appel des légendes","col",[["CL","L'appel des légendes",["col1"]]]],["HeartGold SoulSilver","hgss",[["TM","HS : Triomphe",["hgss4"]],["UD","HS : Indomptable",["hgss3"]],["UL","HS : Déchaînement",["hgss2"]],["HGSS","HeartGold SoulSilver",["hgss1"]],["PRHS","Promos Black Star HeartGold SoulSilver",["hgssp"]]]],["Platine","pl",[["AR","Platine : Arceus",["pl4"]],["SV","Platine : Vainqueurs Suprêmes",["pl3"]],["RR","Platine : Rivaux Émergeants",["pl2"]],["PT","Platine",["pl1"]]]],["Diamant et Perle","dp",[["SF","Diamant & Perle : Tempête",["dp7"]],["LA","Diamant & Perle : Eveil des Légendes",["dp6"]],["MD","Diamant & Perle : Aube Majestueuse",["dp5"]],["GE","Diamant & Perle : Duels au Sommet",["dp4"]],["SW","Diamant & Perle : Merveilles Secrètes",["dp3"]],["MT","Diamant & Perle : Trésors Mystérieux",["dp2"]],["DP","Diamant & Perle",["dp1"]],["PRDP","Promos Black Star DP",["dpp"]]]],["EX","ex",[["PK","EX : Gardiens du Pouvoir",["ex16"]],["DF","EX : Île des Dragons",["ex15"]],["CG","EX : Gardiens de Cristal",["ex14"]],["HP","EX : Fantômes Holon",["ex13"]],["LM","EX : Créateurs de Légendes",["ex12"]],["DS","EX : Espèces Delta",["ex11"]],["UF","EX : Forces Cachées",["ex10","exu"]],["EM","EX : Émeraude",["ex9"]],["DX","EX : Deoxys",["ex8"]],["TRR","EX : Team Rocket Returns",["ex7"]],["RFVF","EX : Rouge Feu & Vert Feuille",["ex6"]],["HL","EX : Légendes Oubliées",["ex5"]],["TMTA","EX : Team Magma VS Team Aqua",["ex4"]],["DR","EX : Dragon",["ex3"]],["SS","EX : Tempête de Sable",["ex2"]],["RS","EX : Rubis & Saphir",["ex1"]],["PRNI","Black Star Nintendo",["np"]]]],["Wizards","base",[["SK","Skyridge",["ecard3"]],["AQ","Aquapolis",["ecard2"]],["EX","Expedition",["ecard1"]],["LC","Legendary Collection",["lc"]],["N4","Neo Destiny",["neo4"]],["NR","Neo Revelation",["neo3"]],["ND","Neo Discovery",["neo2"]],["NG","Neo Genesis",["neo1"]],["GC","Gym Challenge",["gym2"]],["GH","Gym Heroes",["gym1"]],["TR","Team Rocket",["base5"]],["BS2","Base Set 2",["base4"]],["FO","Fossile",["base3"]],["JU","Jungle",["base2"]],["BS","Set de base",["base1"]],["PRWC","Promo Black Star Wizards Of The Coast",["basep"]]]],["Promos","misc",[["TOT24","Trick or Trade 2024",[]],["CLB","TCG Classic Blastoise & Suicune",[]],["CLC","TCG Classic Charizard & Ho-Oh",[]],["CLV","TCG Classic Venusaur & Lugia",[]],["TOT23","Trick or Trade 2023",[]],["TOT22","Trick or Trade 2022",[]],["FUTSAL","Pokémon Futsal Collection",["fut2020"]],["DPK","Détective Pikachu",["det1"]],["TPCI","TPCi Black Star Promo",[]],["PRAL","Promos Alternative",["xya"]],["RUM","Rumble set",["ru1"]],["PCP","Poké Card Creator Pack",["ex5.5"]],["SI","Southern Islands",["si1"]],["UPC","Promos non numérotées",["miscp"]],["WBP","WOTC Best Promos",["bog"]],["BXT","Box Topper",[]]]],["Ligue Pokémon","pop",[["PRZP","Pack Récompense",[]],["POP9","POP 9",["pop9"]],["POP8","POP 8",["pop8"]],["POP7","POP 7",["pop7"]],["POP6","POP 6",["pop6"]],["POP5","POP 5",["pop5"]],["POP4","POP 4",["pop4"]],["POP3","POP 3",["pop3"]],["POP2","POP 2",["pop2"]],["POP1","POP 1",["pop1"]]]],["Jumbos","misc",[["JUMBO","Jumbo",["jumbo"]]]],["Kit du Dresseur","tk",[["ADC3-D","Académie de Combat 2024 (Deck Darkrai)",[]],["ADC3-P","Académie de Combat 2024 (Deck Pikachu)",[]],["ADC3-C","Académie de Combat 2024 (Deck Carmadura)",[]],["MFB23","Mon Premier Combat",["mfb"]],["ADC2-E","Académie de Combat 2022 (Deck Évoli)",[]],["ADC2-P","Académie de Combat 2022 (Deck Pikachu)",[]],["ADC2-C","Académie de Combat 2022 (Deck Pyrobut)",[]],["ADC-M","Académie de Combat (Deck Mewtwo)",[]],["ADC-P","Académie de Combat (Deck Pikachu)",[]],["ADC-D","Académie de Combat (Deck Dracaufeu)",[]],["TK11-S","SL Kit du Dresseur (Sablaireau d'Alola)",[]],["TK11-F","SL Kit du Dresseur (Feunard d'Alola)",[]],["TK10-R","SL Kit du Dresseur (Raichu d'Alola)",["tk-sm-r"]],["TK10-L","SL Kit du Dresseur (Lougaroc)",["tk-sm-l"]],["TK9-S","XY Trainer Kit (Suicune)",["tk-xy-su"]],["TK9-P","XY Trainer Kit (Pikachu Catcheur)",["tk-xy-p"]],["TK8-LO","XY Trainer Kit (Latios)",["tk-xy-latio"]],["TK8-LA","XY Trainer Kit (Latias)",["tk-xy-latia"]],["TK7-G","XY Trainer Kit (Grodoudou)",["tk-xy-w"]],["TK7-S","XY Trainer Kit (Scalproie)",["tk-xy-b"]],["TK6-B","XY Kit du Dresseur (Bruyverne)",["tk-xy-n"]],["TK6-N","XY Kit du Dresseur (Nymphali)",["tk-xy-sy"]],["TK5-M","N&B Kit du Dresseur (Minotaupe)",["tk-bw-e"]],["TK5-Z","N&B Kit du Dresseur (Zoroark)",["tk-bw-z"]],["TK4-R","HS Kit du Dresseur (Raichu)",["tk-hs-r"]],["TK4-L","HS Kit du Dresseur (Léviator)",["tk-hs-g"]],["TK3-M","D&P Kit Dresseur (Manaphy)",["tk-dp-m"]],["TK3-L","D&P Kit Dresseur (Lucario)",["tk-dp-l"]],["TK2-P","EX Kit Dresseur (Posipi)",["tk-ex-p"]],["TK2-N","EX Kit Dresseur (Negapi)",["tk-ex-m"]],["TK1-LO","EX Kit Dresseur (Latios)",["tk-ex-latio"]],["TK1-LA","EX Kit Dresseur (Latias)",["tk-ex-latia"]]]],["World Championships","",[["WC25","World Championships 2025",[]],["WC24","World Championships 2024",[]],["WC23","World Championships 2023",[]],["WC22","World Championships 2022",[]],["WC19","World Championships 2019",[]],["WC18","World Championships 2018",[]],["WC17","World Championships 2017",[]],["WC16","World Championships 2016",[]],["WC15","World Championships 2015",[]],["WC14","World Championships 2014",[]],["WC13","World Championships 2013",[]],["WC12","World Championships 2012",[]],["WC11","World Championships 2011",[]],["WC10","World Championships 2010",[]],["WC09","World Championships 2009",[]],["WC08","World Championships 2008",[]],["WC07","World Championships 2007",[]],["WC06","World Championships 2006",[]],["WC05","World Championships 2005",[]],["WC04","World Championships 2004",[]]]],["McDonald's","mc",[["M26","Promo McDonald's 2026",[]],["M24","Promo McDonald's 2024",["2024sv"]],["M23","Promo McDonald's 2023",["2023sv"]],["MC11US","Promo McDonald's 2022",["2022swsh"]],["MC10US","Promo McDonald's 2021",["2021swsh"]],["MC9","Promo McDonald's 2019",["2019sm-fr"]],["MC9US","Promo McDonald's 2019 - USA",["2019sm"]],["MC8US","Promo McDonald's 2018 - USA",["2018sm"]],["MC8","Promo McDonald's 2018",["2018sm-fr"]],["MC7","Promo McDonald's 2017",["2017sm"]],["MC6","Promo McDonald's 2016",["2016xy"]],["MC5","Promo McDonald's 2015",["2015xy"]],["MC4","Promo McDonald's 2014",["2014xy"]],["MC3","Promo McDonald's 2013",["2013bw"]],["MC2","Promo McDonald's 2012",["2012bw"]],["MC1","Promo McDonald's 2011",["2011bw"]]]],["Divers","",[["CP25","Calendrier des Fêtes 2025",[]],["CP24","Calendrier des Fêtes 2024",[]],["CP23","Calendrier des Fêtes 2023",[]],["CP22","Holiday Calendar 2022",[]],["NRGY","Énergies",[]],["ARTAC","Art Academy",[]],["CP10","Calendrier Pokémon 2010",[]],["CP09","Calendrier Pokémon 2009",[]],["JFC","Premier Défi",[]],["PWC98","Pikachu World Collection 2000",[]],["TOPPS","Topps",[]],["PWC10","Pikachu World Collection 2010",[]],["LMN6","Lamincards 2006",[]],["LMN5","Lamincards 2005",[]]]]];
const PCDX={};PCD.forEach(([g,sid,L],gi)=>L.forEach(([code,name,ids])=>PCDX[code]={code,name,ids,g:gi}));
const pcdOf=id=>Object.values(PCDX).find(p=>p.ids.includes(id));
/* images envoyées par Adrien (dossier img/ du dépôt) : code → fichier */
const MYIMG={};
/* illustrations des séries envoyées par Adrien : nom du groupe → fichier */
const MYSER={"Platine": "img/series/platine.webp?v=2", "Épée et Bouclier": "img/series/epee-et-bouclier.webp?v=2", "Soleil et Lune": "img/series/soleil-et-lune.webp", "XY": "img/series/x-et-y.webp?v=2", "Noir et Blanc": "img/series/noir-et-blanc.webp", "HeartGold SoulSilver": "img/series/heartgold.webp", "EX": "img/series/ex.webp", "Appel des légendes": "img/series/appel-des-legendes.webp?v=2", "Écarlate et Violet": "img/series/ecarlate-et-violet.webp?v=2", "Méga-Évolution": "img/series/mega-evolution.webp?v=2", "Diamant et Perle": "img/series/diamant-et-perle.webp", "McDonald's": "img/series/collection-mcdo.webp", "Wizards": "img/series/wizards.webp?v=2", "Promos": "img/series/promos.webp?v=2", "Ligue Pokémon": "img/series/ligue.webp?v=2", "Jumbos": "img/series/jumbos.webp", "Kit du Dresseur": "img/series/kit.webp", "World Championships": "img/series/wc.webp", "Divers": "img/series/divers.webp"};
/* autres TCG : personnage emblématique (fond blanc) et logo du titre de chaque extension */
const XART={"riftbound:lgc":"img/ext/riftbound-lgc.webp","riftbound:grft":"img/ext/riftbound-grft.webp","onepiece:ST-33":"img/ext/onepiece-ST-33.webp","onepiece:ST-19":"img/ext/onepiece-ST-19.webp","onepiece:ST-27":"img/ext/onepiece-ST-27.webp","riftbound:ven":"img/ext/riftbound-ven.webp","riftbound:unl":"img/ext/riftbound-unl.webp","riftbound:sgn":"img/ext/riftbound-sgn.webp","onepiece:ST-22":"img/ext/onepiece-ST-22.webp","onepiece:ST-30":"img/ext/onepiece-ST-30.webp","onepiece:OP-09":"img/ext/onepiece-OP-09.webp","onepiece:ST-25":"img/ext/onepiece-ST-25.webp","onepiece:OP-10":"img/ext/onepiece-OP-10.webp?2","onepiece:ST-28":"img/ext/onepiece-ST-28.webp","riftbound:sfd":"img/ext/riftbound-sfd.webp","naruto:SHS":"img/ext/naruto-SHS.webp","onepiece:ST-24":"img/ext/onepiece-ST-24.webp","onepiece:ST-31":"img/ext/onepiece-ST-31.webp","riftbound:pr":"img/ext/riftbound-pr.webp","onepiece:OP15-EB04":"img/ext/onepiece-OP15-EB04.webp","onepiece:OP-11":"img/ext/onepiece-OP-11.webp?2","onepiece:PRB-02":"img/ext/onepiece-PRB-02.webp","riftbound:jdg":"img/ext/riftbound-jdg.webp","riftbound:opp":"img/ext/riftbound-opp.webp","onepiece:ST-32":"img/ext/onepiece-ST-32.webp","onepiece:OP-16":"img/ext/onepiece-OP-16.webp?2","onepiece:ST-36":"img/ext/onepiece-ST-36.webp","onepiece:OP-13":"img/ext/onepiece-OP-13.webp?2","onepiece:ST-15":"img/ext/onepiece-ST-15.webp","onepiece:OP-12":"img/ext/onepiece-OP-12.webp","onepiece:EB-02":"img/ext/onepiece-EB-02.webp","onepiece:PROMO":"img/ext/onepiece-PROMO.webp","onepiece:OP-17":"img/ext/onepiece-OP-17.webp?2","riftbound:ogn":"img/ext/riftbound-ogn.webp","onepiece:ST-26":"img/ext/onepiece-ST-26.webp","onepiece:ST-29":"img/ext/onepiece-ST-29.webp","onepiece:ST-20":"img/ext/onepiece-ST-20.webp","onepiece:EB-03":"img/ext/onepiece-EB-03.webp","onepiece:ST-18":"img/ext/onepiece-ST-18.webp","onepiece:ST-17":"img/ext/onepiece-ST-17.webp","onepiece:ST-35":"img/ext/onepiece-ST-35.webp","onepiece:PRB-01":"img/ext/onepiece-PRB-01.webp","riftbound:rad":"img/ext/riftbound-rad.webp","riftbound:ogs":"img/ext/riftbound-ogs.webp","naruto:KSH":"img/ext/naruto-KSH.webp","onepiece:OP14-EB04":"img/ext/onepiece-OP14-EB04.webp","onepiece:OP-18":"img/ext/onepiece-OP-18.webp?2","riftbound:kda":"img/ext/riftbound-kda.webp","onepiece:ST-16":"img/ext/onepiece-ST-16.webp","onepiece:ST-21":"img/ext/onepiece-ST-21.webp","riftbound:rwb":"img/ext/riftbound-rwb.webp","onepiece:ST-23":"img/ext/onepiece-ST-23.webp","onepiece:ST-34":"img/ext/onepiece-ST-34.webp","onepiece:EB-05":"img/ext/onepiece-EB-05.webp"};
/* dates de sortie (France / Europe, au mois près) pour ranger les extensions One Piece de la plus récente à la plus ancienne */
/* extensions Pokémon annoncées : date de sortie (masquées avant, grisées les 15 derniers jours) */
const PKREL={};
const OPDATE={'OP-18':'2026-11','EB-05':'2026-10','OP-17':'2026-08','ST-31':'2026-07','ST-32':'2026-07','ST-33':'2026-07','ST-34':'2026-07','ST-35':'2026-07','ST-36':'2026-07','OP-16':'2026-06','ST-30':'2026-05','OP15-EB04':'2026-04','EB-03':'2026-02','OP14-EB04':'2026-01','OP-13':'2025-11','PRB-02':'2025-10','ST-29':'2025-10','OP-12':'2025-08','ST-23':'2025-07','ST-24':'2025-07','ST-25':'2025-07','ST-26':'2025-07','ST-27':'2025-07','ST-28':'2025-07','OP-11':'2025-06','EB-02':'2025-05','ST-22':'2025-04','OP-10':'2025-03','ST-21':'2025-02','ST-15':'2025-01','ST-16':'2025-01','ST-17':'2025-01','ST-18':'2025-01','ST-19':'2025-01','ST-20':'2025-01','OP-09':'2024-12','PRB-01':'2024-11'};
const setDate=(k,x)=>k==='onepiece'?(OPDATE[x.id]||(/^(PROMO|AUTRES)/.test(x.id)?'0000':'')):String(x.date||'9999');
const xSorted=k=>(XS[k]?.sets||[]).map((x,i)=>[x,i]).sort((a,b)=>setDate(k,b[0]).localeCompare(setDate(k,a[0]))||a[1]-b[1]).map(a=>a[0]);
const XLOGO={"riftbound:lgc":"img/ext/logo-riftbound-lgc","riftbound:sfd":"img/ext/logo-riftbound-sfd","naruto:SHS":"img/ext/logo-naruto-SHS","riftbound:ven":"img/ext/logo-riftbound-ven","riftbound:rad":"img/ext/logo-riftbound-rad","riftbound:ogn":"img/ext/logo-riftbound-ogn","riftbound:unl":"img/ext/logo-riftbound-unl","naruto:KSH":"img/ext/logo-naruto-KSH","onepiece:OP-18":"img/ext/logo-onepiece-OP-18w","onepiece:OP-16":"img/ext/logo-onepiece-OP-16","onepiece:EB-05":"img/ext/logo-onepiece-EB-05","onepiece:EB-03":"img/ext/logo-onepiece-EB-03","onepiece:ST-31":"img/ext/logo-onepiece-ST-31","onepiece:ST-24":"img/ext/logo-onepiece-ST-24","onepiece:ST-32":"img/ext/logo-onepiece-ST-32","onepiece:ST-35":"img/ext/logo-onepiece-ST-35","onepiece:ST-33":"img/ext/logo-onepiece-ST-33","onepiece:PROMO":"img/ext/logo-onepiece-PROMO","onepiece:PRB-01":"img/ext/logo-onepiece-PRB-01","onepiece:PRB-02":"img/ext/logo-onepiece-PRB-02","onepiece:OP-09":"img/ext/logo-onepiece-OP-09","onepiece:ST-36":"img/ext/logo-onepiece-ST-36","onepiece:OP-10":"img/ext/logo-onepiece-OP-10","onepiece:OP-17":"img/ext/logo-onepiece-OP-17","onepiece:EB-02":"img/ext/logo-onepiece-EB-02","onepiece:ST-15":"img/ext/logo-onepiece-ST-15","onepiece:ST-20":"img/ext/logo-onepiece-ST-20","onepiece:ST-22":"img/ext/logo-onepiece-ST-22","onepiece:ST-23":"img/ext/logo-onepiece-ST-23","onepiece:ST-29":"img/ext/logo-onepiece-ST-29","onepiece:ST-16":"img/ext/logo-onepiece-ST-16","onepiece:ST-27":"img/ext/logo-onepiece-ST-27","onepiece:OP15-EB04":"img/ext/logo-onepiece-OP15-EB04","onepiece:ST-28":"img/ext/logo-onepiece-ST-28","onepiece:ST-25":"img/ext/logo-onepiece-ST-25","onepiece:ST-19":"img/ext/logo-onepiece-ST-19","onepiece:ST-21":"img/ext/logo-onepiece-ST-21","onepiece:OP-11":"img/ext/logo-onepiece-OP-11-w","onepiece:OP-12":"img/ext/logo-onepiece-OP-12-w","onepiece:OP-13":"img/ext/logo-onepiece-OP-13-w","onepiece:OP14-EB04":"img/ext/logo-onepiece-OP14-EB04-w","onepiece:ST-17":"img/ext/logo-onepiece-ST-17","onepiece:ST-26":"img/ext/logo-onepiece-ST-26","onepiece:ST-18":"img/ext/logo-onepiece-ST-18","onepiece:ST-34":"img/ext/logo-onepiece-ST-34","onepiece:ST-30":"img/ext/logo-onepiece-ST-30","riftbound:kda":"img/ext/logo-riftbound-kda2","riftbound:ogs":"img/ext/logo-riftbound-ogs","riftbound:opp":"img/ext/logo-riftbound-opp","riftbound:pr":"img/ext/logo-riftbound-pr","riftbound:jdg":"img/ext/logo-riftbound-jdg","riftbound:rwb":"img/ext/logo-riftbound-rwb","riftbound:sgn":"img/ext/logo-riftbound-sgn"};
const extTot=ids=>ids.reduce((a,id)=>{const x=setInfo(id);return a+(x?.total||x?.off||enOf(id)?.total||0)},0);
/* logos fournis par Adrien pour les petites séries Pokémon (prioritaires) */
const PKLOGO={"DLR":"dlr","30C":"30c","PBL":"pbl","SVP":"svp","SVE":"energies","WBP":"wotcp","MC11US":"mcdo","MC10US":"mcdo","MC9":"mcdo","MC9US":"mcdo","MC8US":"mcdo","MC8":"mcdo","MC7":"mcdo","MC6":"mcdo","MC5":"mcdo","MC4":"mcdo","MC2":"mcdo","MC1":"mcdo","BS":"base1","PRWC":"wotcp","MEE":"mee","MEP":"mep","TOT24":"tot24","TOT23":"tot23","TOT22":"tot22","CLC":"clc","TPCI":"tpci","PCP":"pcp","UPC":"upc","BXT":"bxt","PRZP":"przp","JUMBO":"jumbo","MFB23":"mfb","TK11-S":"tk-sl","TK11-F":"tk-sl","TK10-R":"tk-sl","TK10-L":"tk-sl","TK9-S":"tk-xy","TK9-P":"tk-xy","TK8-LO":"tk8","TK8-LA":"tk8","TK7-G":"tk-xy","TK7-S":"tk-xy","TK6-B":"tk-xy","TK6-N":"tk-xy","TK5-M":"tk-bw","TK5-Z":"tk-bw","TK4-R":"tk-hs","TK4-L":"tk-hs","TK3-M":"tk-dp","TK3-L":"tk-dp","ADC3-D":"adc","ADC3-P":"adc","ADC3-C":"adc","ADC2-E":"adc","ADC2-P":"adc","ADC2-C":"adc","ADC-M":"adc","ADC-P":"adc","ADC-D":"adc","WC25":"wc25","WC24":"wc24","WC23":"wc23","WC22":"wc22","WC19":"wc19","WC18":"wc18","WC17":"wc17","WC16":"wc16","WC15":"wc15","WC14":"wc14","WC13":"wc13","WC12":"wc12","WC11":"wc11","WC10":"wc10","WC09":"wc09","WC08":"wc08","WC07":"wc07","WC06":"wc06","WC05":"wc05","WC04":"wc04","CLB":"clb","CLV":"clv","PRAL":"pral","M24":"m24","M26":"m26","M23":"m23","MC3":"m13","CP25":"cp25","TK2-P":"tk2","TK2-N":"tk2","CP22":"cal22","CP23":"cal23","CP24":"cal24","PWC10":"pwc10","PWC98":"pwc00","NRGY":"energies","ARTAC":"artacademy","CP09":"cal09","CP10":"cal10","JFC":"premierdefi","TOPPS":"topps","LMN6":"lam06","LMN5":"lam05","TK1-LO":"tk1","TK1-LA":"tk1"};
const extLogo=ids=>{for(const id of ids){const l=setInfo(id)?.logo||enOf(id)?.logo;if(l)return l}for(const id of ids){const l=ptLogo(id);if(l)return l}return ''};
function valBySet(){const m={};for(const[,e]of owned())m[e.set]=(m[e.set]||0)+val(e);return m}
const vtag=v=>v>0?` · <em class="sv">${eur(v)}</em>`:'';
// chez un ami : seulement les extensions où il a des cartes (possédées ou souhaitées)
function friendSets(){const m=new Set();for(const e of Object.values(S.cards))if(e&&(qty(e)||e.w)&&e.set)m.add(e.set);return m}
function ownedBySet(){const m={};for(const[,e]of owned())m[e.set]=(m[e.set]||0)+1;return m}

