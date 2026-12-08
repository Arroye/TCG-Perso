/* Classeur TCG — widgets de l'accueil (3 au choix) et du tableau de bord (jusqu'à 4 au choix) */
const WID={
 top:{s:'Plus chère',n:'La plus chère',d:'Ta carte la plus chère'},
 last:{s:'Dernière ajoutée',n:'Dernière ajoutée',d:'La dernière carte rangée'},
 trend:{s:'30 jours',n:'Évolution 30 jours',d:'La courbe de la valeur de tes cartes'},
 up:{s:'Hausse',n:'Plus forte hausse',d:'La carte qui a pris le plus de valeur sur 30 jours'},
 down:{s:'Baisse',n:'Plus forte baisse',d:'La carte qui a perdu le plus de valeur sur 30 jours'},
 dbl:{s:'Doubles',n:'Mes doubles',d:'Nombre et valeur de tes doubles'},
 wish:{s:'Souhaits',n:'Souhaits',d:'Nombre de cartes souhaitées et leur prix'},
 packs:{s:'Boosters',n:'Mes boosters',d:'Boosters en stock et leur valeur'}};
// blocs du tableau de bord : valeurs (cartes / boosters) et courbe, affichables ou non ; sans la courbe, 8 widgets au lieu de 4
const dOn=k=>S.ui?.[k]!==false,wMax=z=>z==='home'?3:dOn('dchart')?4:8;
// « Mes TCG » : jeux affichés en tuiles sur l'accueil (tous par défaut)
const myTcgs=()=>{const v=S.ui?.tcgs;const L=Array.isArray(v)?v.filter(k=>TCG[k]):[];return L.length?L:Object.keys(TCG)};
function tcgToggle(k){const L=myTcgs(),i=L.indexOf(k);if(i>=0){if(L.length===1){toast('Garde au moins un jeu sur l’accueil.');return}L.splice(i,1)}else L.push(k);
 S.ui=Object.assign({},S.ui,{tcgs:Object.keys(TCG).filter(x=>L.includes(x)),u:Date.now()});save();render()}
const WMAX={home:3,dash:4},WDEF={home:['top','last','trend'],dash:['up','down','top','dbl']};
const wPref=k=>{const v=S.ui?.[k];return Array.isArray(v)?v.filter(x=>WID[x]).slice(0,wMax(k)):WDEF[k].slice()};

/* variation du prix de chaque carte possédée sur les 30 derniers jours (historique relevé chaque nuit) */
function wMoves(k){const today=ymd(),d0=ymd(new Date(Date.now()-30*864e5)),out=[];
 for(const[id,e]of owned()){if(k&&tcgOf(id,e)!==k)continue;
  const H=(S.hist.c?.[id]||[]).filter(p=>p[0]>=d0&&p[1]!=null),ref=H[0],now=e.pn??H[H.length-1]?.[1];
  if(!ref||ref[0]>=today||now==null)continue;const dv=now-ref[1];if(Math.abs(dv)<.01)continue;
  out.push({id,e,dv,pc:ref[1]?dv/ref[1]*100:0,days:Math.round((Date.now()-Date.parse(ref[0]))/864e5)})}
 return out}
// pourcentage : une décimale sous 10 %, rien sous 0,1 %
const wPc=pc=>{const a=Math.abs(pc);return a<.05?'':(a<10?a.toFixed(1).replace('.',','):String(Math.round(a)))};
const wSigned=(v,pc)=>{const p=pc?wPc(pc):'';return `${v>0?'+':'−'}${eur(Math.abs(v))}${p?` (${v>0?'+':'−'}${p}\u00a0%)`:''}`};
function wSpark(H,W=64,Hh=22){if(H.length<2)return null;const ys=H.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys),X=i=>i/(H.length-1)*W,Y=v=>Hh-2-(v-lo)/((hi-lo)||1)*(Hh-4);
 const up=ys[ys.length-1]>=ys[0],c=up?'#0f8a6a':'var(--red)',pc=ys[0]?Math.round((ys[ys.length-1]-ys[0])/ys[0]*100):0;
 return{svg:`<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" aria-hidden="true"><path d="${ys.map((v,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,c,pc}}

/* contenu d'un widget : {id (carte à ouvrir) | go (écran), img, title, sub, col, spark} */
function wData(key,k){
 const o=owned().filter(([id,e])=>!k||tcgOf(id,e)===k),card=([id,e],sub,col)=>({id,e,img:cImg(id,e.img,'low'),title:e.name||'',sub,col});
 const none=(sub,go='tableau')=>({go,title:'—',sub});
 switch(key){
  case 'top':{if(!o.length)return none('Aucune carte');const t=o.reduce((a,b)=>(b[1].pn||0)>(a[1].pn||0)?b:a);return card(t,t[1].pn?eur(t[1].pn):'',t[1].pn?'#0f8a6a':'')}
  case 'last':{if(!o.length)return none('Aucune carte');const t=o.reduce((a,b)=>(b[1].u||0)>(a[1].u||0)?b:a);return card(t,t[1].setName||'')}
  case 'trend':{const d0=ymd(new Date(Date.now()-30*864e5)),H=((k?S.hist.t?.[k]?.cv:S.hist.cv)||[]).filter(p=>p[0]>=d0),sp=wSpark(H);
   return{go:'tableau',spark:sp?.svg,title:sp?'':'—',sub:sp?`${sp.pc>0?'+':''}${sp.pc} %`:'Pas encore assez de relevés',col:sp?.c}}
  case 'up':case 'down':{const M=wMoves(k).filter(x=>key==='up'?x.dv>0:x.dv<0).sort((a,b)=>key==='up'?b.dv-a.dv:a.dv-b.dv)[0];
   if(!M)return none(key==='up'?'Aucune hausse relevée':'Aucune baisse relevée');{const c=card([M.id,M.e],wSigned(M.dv,M.pc),M.dv>0?'#0f8a6a':'var(--red)');c.subS=wSigned(M.dv,0);return c}}
  case 'dbl':{const d=dblList(k),x=d.reduce((s,c)=>s+c.x,0),v=d.reduce((s,c)=>s+c.v,0);return{go:'doubles',title:d.length?`${d.length} carte${d.length>1?'s':''} · ${x} en trop`:'Aucun double',sub:v?eur(v):''}}
  case 'wish':{const L=Object.entries(S.cards).filter(([id,e])=>e.w&&(!k||tcgOf(id,e)===k)),v=L.reduce((s,[,e])=>s+(e.pn||0),0);return{go:'souhaits',title:L.length?`${L.length} carte${L.length>1?'s':''}`:'Aucun souhait',sub:v?eur(v):''}}
  case 'packs':{const T=totals(k);return{go:'boosters',title:`${T.sq} en stock`,sub:T.sc?eur(T.sc):''}}}
 return none('')}

/* rendu : « hs » (accueil, compact) ou « wg » (tableau de bord) */
function wCell(key,cls,k){const d=wData(key,k);if(d.id&&!HS.some(x=>x.id===d.id))HS.push({id:d.id,lid:d.e.lid,name:d.e.name,img:d.e.img});
 const act=d.id?`data-hs="${esc(d.id)}"`:`data-go="${esc(d.go)}"`,thumb=cls==='wg'?`<span class="wth">${d.img?`<img alt="" loading="lazy" src="${esc(d.img)}" onerror="this.remove()">`:''}</span>`:(d.img?`<img alt="" loading="lazy" src="${esc(d.img)}" onerror="this.remove()">`:'');
 const val=`${d.spark||''}${d.title?`<b>${esc(d.title)}</b>`:''}${d.sub?`<small class="wv"${d.col?` style="color:${d.col}"`:''}>${esc(cls==='hs'&&d.subS||d.sub)}</small>`:''}`;
 // tableau de bord : titre en en-tête, contenu en dessous
 if(cls==='wg')return `<button class="wg${d.spark?' wsp':''}${d.id?' wcard':''}" ${act}><span class="wt">${esc(WID[key].n)}</span><span class="wb">${d.id?thumb:''}<span>${val}</span></span></button>`;
 return `<button class="${cls}${d.spark?' wsp':''}" ${act}>${d.id?thumb:''}<span><small>${esc(cls==='hs'?WID[key].s:WID[key].n)}</small>${d.spark||''}${d.title?`<b>${esc(d.title)}</b>`:''}${d.sub?`<small class="wv"${d.col?` style="color:${d.col}"`:''}>${esc(cls==='hs'&&d.subS||d.sub)}</small>`:''}</span></button>`}
function homeStrip(){if(!owned().length)return '';HS=[];return `<div class="hstrip">${wPref('home').map(x=>wCell(x,'hs')).join('')}</div>`}
// sans la courbe, les widgets remplissent l'écran (cases et contenu à l'échelle, 190 px de haut au plus par rangée)
// sans la courbe, les widgets remplissent l'écran : ceux qui montrent une carte prennent deux rangées (carte entière),
// les autres une seule ; les petits viennent combler les trous
function dashWidgets(k){const L=wPref('dash');if(!L.length)return '';HS=[];const fill=!dOn('dchart');
 const units=L.reduce((n,x)=>n+(wData(x,k).id?2:1),0),rows=Math.ceil(units/2);
 return `<div class="wgrid${fill?' fill':''}"${fill?` style="max-height:${rows*118}px;grid-template-rows:repeat(${rows},minmax(0,1fr))"`:''}>${L.map(x=>wCell(x,'wg',k)).join('')}</div>`}

/* choix des widgets */
function wSheet(){const H=wPref('home'),D=wPref('dash');
 const list=(zone,sel)=>`<div class="wpick">${Object.entries(WID).map(([k,w])=>{const i=sel.indexOf(k);return `<button data-wsel="${zone}:${k}" aria-pressed="${i>=0}"><i>${i>=0?i+1:''}</i><span><b>${esc(w.n)}</b><small>${esc(w.d)}</small></span></button>`}).join('')}</div>`;
 sheet(`<h2>Personnaliser</h2>
  <div style="display:grid;gap:8px"><span class="lab">Accueil · 3 widgets (${H.length}/3)</span><p class="note" style="margin:0">Touche pour ajouter ou retirer ; le numéro donne l’ordre.</p>${list('home',H)}</div>
  <div style="display:grid;gap:8px"><span class="lab">Tableau de bord</span>
   <button class="tog" data-act="dtog" data-k="dvals" aria-pressed="${dOn('dvals')}">Valeur des cartes et des boosters<i></i></button>
   <button class="tog" data-act="dtog" data-k="dchart" aria-pressed="${dOn('dchart')}">Courbe d’évolution<i></i></button>
   <span class="lab">Widgets · jusqu’à ${wMax('dash')} (${D.length}/${wMax('dash')})</span>${list('dash',D)}</div>
  <div class="row"><button class="btn alt" data-act="wreset">Par défaut</button><button class="btn" data-act="sclose">Terminé</button></div>`)}
function wToggle(zone,key){const L=wPref(zone),i=L.indexOf(key);
 if(i>=0)L.splice(i,1);else{if(L.length>=wMax(zone)){toast(zone==='home'?'L’accueil affiche 3 widgets : retires-en un d’abord.':`${wMax('dash')} widgets au maximum${dOn('dchart')?' avec la courbe (8 sans)':''} : retires-en un d’abord.`);return}L.push(key)}
 S.ui=Object.assign({},S.ui,{[zone]:L,u:Date.now()});save();wSheet();render()}
function dToggle(k){const v=!dOn(k),u=Object.assign({},S.ui,{[k]:v,u:Date.now()});
 // courbe réaffichée : on revient à 4 widgets au plus
 if(k==='dchart'&&v&&Array.isArray(u.dash)&&u.dash.length>4){u.dash=u.dash.slice(0,4);toast('Avec la courbe, 4 widgets au maximum : les derniers ont été retirés.')}
 if(!Array.isArray(u.dash))u.dash=wPref('dash');S.ui=u;save();wSheet();render()}
