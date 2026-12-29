/* Classeur TCG — prix CardNexus sur la fiche d'une carte (relevés chaque nuit dans Supabase, une carte à la fois).
   Une carte affiche CardNexus s'il y a une annonce en français, sinon Cardmarket : jamais les deux. */
const CNP={};let CNOFF=false;// CNP[id] : indéfini = pas encore demandé, null = pas d'annonce
const CNLOGO='img/cardnexus/logo.svg',CNMINI='<img class="cnm" alt="CardNexus" src="img/cardnexus/mini.svg">';
const cnOf=id=>CNOFF?null:CNP[id];
/* identifiant CardNexus de la carte : numéro Cardmarket pour Pokémon et One Piece, celui de l'appli pour les autres */
async function cnKey(id,t){const k=t?.tcg||tcgOf(id,S.cards[id]);
 if(k!=='pokemon'&&k!=='onepiece')return id;
 if(k==='pokemon'&&t&&t.cmid===undefined){const d=await api('/cards/'+encodeURIComponent(id));t.cmid=d.pricing?.cardmarket?.idProduct||null}
 return t?.cmid?'cm:'+t.cmid:null}
async function cnLoad(id,t){
 if(CNOFF||CNP[id]!==undefined)return cnOf(id)||null;
 const ab=new AbortController(),to=setTimeout(()=>ab.abort(),4000);
 try{const key=await cnKey(id,t);if(!key)return CNP[id]=null;
  const r=await fetch(SB_URL+'/rest/v1/rpc/cn_carte',{method:'POST',signal:ab.signal,headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({c:key})});
  if(r.status===404){CNOFF=true;return null}// script SQL pas encore installé
  if(!r.ok)throw new Error(r.status);const d=await r.json();
  return CNP[id]=d&&d.p&&Object.keys(d.p).length?d:null}
 catch(e){return null}finally{clearTimeout(to)}}
/* prix d'une finition (n, h, r) ; une carte à finition unique n'a qu'un prix, quel que soit son nom */
const cnV=(cn,v,has)=>{const K=Object.keys(cn.p);return cn.p[v]?v:K.length===1&&['n','h','r'].filter(x=>has[x]).length===1?K[0]:null};
/* finition mise en avant : celle que tu possèdes, sinon la première qui a un prix */
function cnMain(cn,e,has){const L=['n','h','r'].filter(v=>has[v]&&cnV(cn,v,has));return L.find(v=>e[v]>0)||L[0]||null}
function cnBox(cn,e,has,c){const m=cnMain(cn,e,has);if(!m)return '';const [p,n,et]=cn.p[cnV(cn,m,has)],many=['n','h','r'].filter(v=>has[v]).length>1;
 return `<div class="cnb"><div><div class="cnp"><b>${eur(p)}</b><img class="cnl" alt="CardNexus" src="${CNLOGO}"></div><small>${many?esc(vName(c.id,m,e))+' · ':''}${n} annonce${n>1?'s':''} en français${et==='NM'?'':' · carte jouée'}</small></div><a class="cnv" target="_blank" rel="noopener" href="https://cardnexus.com/${esc(cn.u)}" aria-label="Voir la carte sur CardNexus">Voir ${ICX.out}</a></div><div class="chart" id="cchart"><svg></svg></div>`}
/* courbe : un point par changement de prix, prolongée jusqu'au dernier relevé */
function cnHist(cn,e,has){const m=cnMain(cn,e,has),v=m&&cnV(cn,m,has);if(!v)return [];const H=(cn.h?.[v]||[]).map(x=>x.slice());if(H.length&&H[H.length-1][0]<cn.d)H.push([cn.d,cn.p[v][0]]);return H}
