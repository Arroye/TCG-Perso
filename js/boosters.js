/* Classeur TCG — boosters */
/* ---------- ajout d'un booster : TCG, puis extension, puis le booster ---------- */
/* images de boosters envoyées par Adrien : 'tcg:code' → fichiers (plusieurs illustrations possibles) */
const MYPACKS={"pokemon:SCR":["img/boosters/SCR.webp"],"pokemon:SWSH4":["img/boosters/SWSH4.webp"],"pokemon:MEW":["img/boosters/MEW.webp"],"pokemon:BLK":["img/boosters/BLK.webp"],"pokemon:SM11":["img/boosters/SM11.webp"],"pokemon:BCR":["img/boosters/BCR.webp"],"pokemon:SVI":["img/boosters/SVI.webp"],"pokemon:MD":["img/boosters/MD.webp"],"pokemon:PAF":["img/boosters/PAF.webp"],"pokemon:BS":["img/boosters/BS.webp"],"pokemon:PRE":["img/boosters/PRE.webp"],"pokemon:JU":["img/boosters/JU.webp"],"pokemon:ASR":["img/boosters/ASR.webp"],"pokemon:DRI":["img/boosters/DRI.webp"],"pokemon:TEF":["img/boosters/TEF.webp"],"pokemon:SWSH5":["img/boosters/SWSH5.webp"],"pokemon:30C":["img/boosters/30C.webp"],"pokemon:ASC":["img/boosters/ASC.webp"],"pokemon:PFL":["img/boosters/PFL.webp"],"pokemon:TWM":["img/boosters/TWM.webp"],"pokemon:PBL":["img/boosters/PBL.webp"],"pokemon:MEG":["img/boosters/MEG.webp"],"pokemon:PAL":["img/boosters/PAL.webp"],"pokemon:SWSH1":["img/boosters/SWSH1.webp"],"pokemon:JTG":["img/boosters/JTG.webp"],"pokemon:EVS":["img/boosters/EVS.webp"],"pokemon:SSP":["img/boosters/SSP.webp"],"pokemon:BRS":["img/boosters/BRS.webp"],"pokemon:DLR":["img/boosters/DLR.webp"],"pokemon:SWSH2":["img/boosters/SWSH2.webp"],"pokemon:CRI":["img/boosters/CRI.webp"],"pokemon:LOR":["img/boosters/LOR.webp"],"pokemon:SM09":["img/boosters/SM09.webp"],"pokemon:HGSS":["img/boosters/HGSS.webp"],"pokemon:SM12":["img/boosters/SM12.webp"],"pokemon:CRE":["img/boosters/CRE.webp"],"pokemon:POINGS-FLUIDES":["img/boosters/POINGS-FLUIDES.webp"],"naruto:KSH":["img/boosters/naruto-KSH.webp"],"naruto:SHS":["img/boosters/naruto-SHS.webp"],"onepiece:EB-02":["img/boosters/onepiece-EB-02.webp"],"onepiece:EB-05":["img/boosters/onepiece-EB-05.webp"],"onepiece:OP-09":["img/boosters/onepiece-OP-09.webp"],"onepiece:OP-10":["img/boosters/onepiece-OP-10.webp"],"onepiece:OP-11":["img/boosters/onepiece-OP-11.webp"],"onepiece:OP-12":["img/boosters/onepiece-OP-12.webp"],"onepiece:OP-13":["img/boosters/onepiece-OP-13.webp"],"onepiece:OP-16":["img/boosters/onepiece-OP-16.webp"],"onepiece:OP-17":["img/boosters/onepiece-OP-17.webp"],"onepiece:OP-18":["img/boosters/onepiece-OP-18.webp"],"onepiece:OP14-EB04":["img/boosters/onepiece-OP14-EB04.webp"],"onepiece:OP15-EB04":["img/boosters/onepiece-OP15-EB04.webp"],"onepiece:PRB-01":["img/boosters/onepiece-PRB-01.webp"],"onepiece:PRB-02":["img/boosters/onepiece-PRB-02.webp"],"pokemon:AOR":["img/boosters/AOR.webp"],"pokemon:AQ":["img/boosters/AQ.webp"],"pokemon:AR":["img/boosters/AR.webp"],"pokemon:BKP":["img/boosters/BKP.webp"],"pokemon:BKT":["img/boosters/BKT.webp"],"pokemon:BLW":["img/boosters/BLW.webp"],"pokemon:BS2":["img/boosters/BS2.webp"],"pokemon:CEL":["img/boosters/CEL.webp"],"pokemon:CG":["img/boosters/CG.webp"],"pokemon:CL":["img/boosters/CL.webp"],"pokemon:CRZ":["img/boosters/CRZ.webp"],"pokemon:DCR":["img/boosters/DCR.webp"],"pokemon:DF":["img/boosters/DF.webp"],"pokemon:DP":["img/boosters/DP.webp"],"pokemon:DR":["img/boosters/DR.webp"],"pokemon:DRV":["img/boosters/DRV.webp"],"pokemon:DRX":["img/boosters/DRX.webp"],"pokemon:DX":["img/boosters/DX.webp"],"pokemon:EM":["img/boosters/EM.webp"],"pokemon:EPO":["img/boosters/EPO.webp"],"pokemon:EX":["img/boosters/EX.webp"],"pokemon:FFI":["img/boosters/FFI.webp"],"pokemon:FLF":["img/boosters/FLF.webp"],"pokemon:FO":["img/boosters/FO.webp"],"pokemon:FST":["img/boosters/FST.webp"],"pokemon:GC":["img/boosters/GC.webp"],"pokemon:GE":["img/boosters/GE.webp"],"pokemon:GH":["img/boosters/GH.webp"],"pokemon:GNR":["img/boosters/GNR.webp"],"pokemon:HL":["img/boosters/HL.webp"],"pokemon:HP":["img/boosters/HP.webp"],"pokemon:LA":["img/boosters/LA.webp"],"pokemon:LC":["img/boosters/LC.webp"],"pokemon:LM":["img/boosters/LM.webp"],"pokemon:LTR":["img/boosters/LTR.webp"],"pokemon:MT":["img/boosters/MT.webp"],"pokemon:N4":["img/boosters/N4.webp"],"pokemon:ND":["img/boosters/ND.webp"],"pokemon:NG":["img/boosters/NG.webp"],"pokemon:NVI":["img/boosters/NVI.webp"],"pokemon:NXD":["img/boosters/NXD.webp"],"pokemon:OBF":["img/boosters/OBF.webp"],"pokemon:PAR":["img/boosters/PAR.webp"],"pokemon:PGO":["img/boosters/PGO.webp"],"pokemon:PHF":["img/boosters/PHF.webp"],"pokemon:PK":["img/boosters/PK.webp"],"pokemon:PLB":["img/boosters/PLB.webp"],"pokemon:PLF":["img/boosters/PLF.webp"],"pokemon:PLS":["img/boosters/PLS.webp"],"pokemon:POR":["img/boosters/POR.webp"],"pokemon:PRC":["img/boosters/PRC.webp"],"pokemon:PT":["img/boosters/PT.webp"],"pokemon:RFVF":["img/boosters/RFVF.webp"],"pokemon:ROS":["img/boosters/ROS.webp"],"pokemon:RR":["img/boosters/RR.webp"],"pokemon:RS":["img/boosters/RS.webp"],"pokemon:SF":["img/boosters/SF.webp"],"pokemon:SFA":["img/boosters/SFA.webp"],"pokemon:SIT":["img/boosters/SIT.webp"],"pokemon:SK":["img/boosters/SK.webp"],"pokemon:SLE":["img/boosters/SLE.webp"],"pokemon:SM01":["img/boosters/SM01.webp"],"pokemon:SM02":["img/boosters/SM02.webp"],"pokemon:SM03":["img/boosters/SM03.webp"],"pokemon:SM04":["img/boosters/SM04.webp"],"pokemon:SM05":["img/boosters/SM05.webp"],"pokemon:SM06":["img/boosters/SM06.webp"],"pokemon:SM07":["img/boosters/SM07.webp"],"pokemon:SM08":["img/boosters/SM08.webp"],"pokemon:SM10":["img/boosters/SM10.webp"],"pokemon:SM115":["img/boosters/SM115.webp"],"pokemon:STS":["img/boosters/STS.webp"],"pokemon:SV":["img/boosters/SV.webp"],"pokemon:SW":["img/boosters/SW.webp"],"pokemon:SWSH3":["img/boosters/SWSH3.webp"],"pokemon:SWSH35":["img/boosters/SWSH35.webp"],"pokemon:SWSH45":["img/boosters/SWSH45.webp"],"pokemon:TR":["img/boosters/TR.webp"],"pokemon:UD":["img/boosters/UD.webp"],"pokemon:UF":["img/boosters/UF.webp"],"pokemon:WHT":["img/boosters/WHT.webp"],"riftbound:ogn":["img/boosters/riftbound-ogn.webp"],"riftbound:rad":["img/boosters/riftbound-rad.webp"],"riftbound:sfd":["img/boosters/riftbound-sfd.webp"],"riftbound:unl":["img/boosters/riftbound-unl.webp"],"riftbound:ven":["img/boosters/riftbound-ven.webp"],"pokemon:DEX":["img/boosters/DEX.webp"],"pokemon:DS":["img/boosters/DS.webp"],"pokemon:FAC":["img/boosters/FAC.webp"],"pokemon:SM75":["img/boosters/SM75.webp"],"pokemon:TM":["img/boosters/TM.webp"],"pokemon:UL":["img/boosters/UL.webp"],"pokemon:XY":["img/boosters/XY.webp"],"pokemon:NR":["img/boosters/NR.webp"],"pokemon:SS":["img/boosters/SS.webp"],"pokemon:EVO":["img/boosters/EVO.webp"],"pokemon:TMTA":["img/boosters/TMTA.webp"],"pokemon:TRR":["img/boosters/TRR.webp"],"onepiece:EB-03":["img/boosters/onepiece-EB-03.webp"]};
let SF=null;
const packImgs=(k,code)=>{if(!code)return [];const o=k!=='pokemon'&&XS[k]?.sets?.find(x=>x.id===code)?.packs?.filter(u=>!/onepiece-cardgame\.com/.test(u));return MYPACKS[k+':'+code]||(o&&o.length?o:[null])};
const extName=(k,code)=>k==='pokemon'?(PCDX[code]?.name||''):(XS[k]?.sets?.find(x=>x.id===code)?.name||'');
function findCode(k,name){const n=norm(name);if(!n)return '';
 if(k==='pokemon'){const p=Object.values(PCDX).find(p=>norm(p.name)===n)||Object.values(PCDX).find(p=>p.ids.some(id=>norm(setInfo(id)?.name)===n));return p?.code||''}
 return (XS[k]?.sets||[]).find(x=>norm(x.name)===n||x.id===name)?.id||''}
async function packNew(mode,pre){pre=pre||{};const k=pre.tcg||(mode==='wish'?WT:'')||'pokemon';
 SF={mode,tcg:k,grp:'',code:'',pick:0,wp:pre.wp||'',free:pre.ext||'',vals:{qty:1,cur:pre.cur??'',tg:''},curEdit:pre.cur!=null&&pre.cur!==''};
 if(k!=='pokemon')await xSets(k).catch(()=>{});SF.code=findCode(k,pre.ext||'');drawPackNew()}
function extOptions(k,sel){
 if(k==='pokemon')return PCD.map(g=>`<optgroup label="${esc(g[0])}">${g[2].map(([c,n])=>`<option value="${esc(c)}" ${c===sel?'selected':''}>${esc(n)}</option>`).join('')}</optgroup>`).join('');
 return xSorted(k).map(x=>`<option value="${esc(x.id)}" ${x.id===sel?'selected':''}>${esc(x.name)}</option>`).join('')}
/* boosters proposés : une vignette par visuel ; pour Pokémon, seulement les séries vendues en boosters */
// promos et énergies : pas de booster (attention : PRE = Évolutions Prismatiques et PRC = Primo-Choc en ont bien)
const NOPACK=/^(PR(?!E$|C$)|MEE$|MEP$|SVE$|SVP$)/;
function packItems(k){
 if(k==='pokemon')return PCD.slice(0,12).flatMap(([g,,L])=>L.filter(([c,,ids])=>!NOPACK.test(c)).flatMap(([c,n])=>packImgs(k,c).map((u,i)=>({code:c,name:n,group:g,pick:i,img:u}))));
 const G=x=>{const t=String(x||'').toUpperCase();return t==='BOOSTER'?'Boosters':t==='EXTRA BOOSTER'?'Extra boosters':t==='PREMIUM BOOSTER'?'Premium boosters':/DECK/.test(t)?'Decks':t?'Autres':''},O=['Boosters','Extra boosters','Premium boosters','Decks','Autres'];
 return xSorted(k).flatMap(x=>packImgs(k,x.id).map((u,i)=>({code:x.id,name:x.name,group:G(x.kind),pick:i,img:u}))).sort((a,b)=>O.indexOf(a.group)-O.indexOf(b.group));
}
/* prix Cardmarket de chaque booster (table du relevé de nuit) : proposé automatiquement à l'ajout */
let PKPZ=null;
async function pkPrices(){if(PKPZ)return PKPZ;try{PKPZ=(await fetch('data/boosters-prix.json?d='+ymd()).then(r=>r.json())).p||{}}catch(e){PKPZ={}}return PKPZ}
function packAuto(){const i=$('#packf [name=cur]'),l=$('#pkpz');if(!i||!SF||SF.curEdit)return;const v=PKPZ?.[SF.tcg+':'+SF.code];
 i.value=v!=null?String(v):String(SF.vals.cur??'');if(l)l.textContent=v!=null?'prix Cardmarket du jour':''}
function drawPackNew(){
 const f=$('#packf');if(f&&SF)Object.assign(SF.vals,Object.fromEntries(new FormData(f)));const fn=$('#sfname');if(fn)SF.free=fn.value;
 const k=SF.tcg,w=SF.mode==='wish',v=SF.vals,all=packItems(k);
 // d'abord la série, puis seulement les boosters de cette série
 const groups=[...new Set(all.map(it=>it.group).filter(Boolean))];
 if(!groups.includes(SF.grp))SF.grp=all.find(it=>it.code===SF.code)?.group||groups[0]||'';
 const num=(n,l,val,ph,req)=>`<label>${l}<input name="${n}" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(val??'')}" placeholder="${ph||''}" ${req?'required':''}></label>`;
 const q=SF.q||'';
 sheet(`<h2>${w?'Booster souhaité':'Ajouter un booster'}</h2>
 <div class="seg tc">${Object.keys(TCG).map(t=>`<button type="button" data-sft="${t}" aria-pressed="${t===k}" aria-label="${esc(TCG[t].n)}">${tcgIc(t)}<span>${esc(TCG[t].n.replace(' Mythos',''))}</span></button>`).join('')}</div>
 ${all.length?`<label class="pks"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="pkq" type="search" placeholder="Rechercher un booster" value="${esc(q)}" autocomplete="off"></label>
  ${groups.length>1?`<div class="pkgr" id="pkgr">${groups.map(g=>`<button type="button" class="chip${g===SF.grp&&!q?' on':''}" data-pkg="${esc(g)}">${esc(g)}</button>`).join('')}</div>`:''}
  <div id="pkbox"></div>`
 :`<label class="fl"><span class="lab">Extension</span><input class="sel" id="sfname" value="${esc(SF.free)}" placeholder="Nom de l’extension"></label><p class="note" style="margin:-6px 0 0">La liste des extensions ${esc(TCG[k].n)} arrive avec le relevé de nuit.</p>`}
 <form class="form" id="packf">
  ${w?num('cur','Prix actuel (€)<small id="pkpz" class="pkpz"></small>',v.cur,'facultatif')+num('tg','Alerte sous (€)',v.tg,'facultatif')
     :`<label>Quantité<input name="qty" type="number" min="1" inputmode="numeric" value="${esc(v.qty)}" required></label>`+num('cur','Prix actuel (€/u)<small id="pkpz" class="pkpz"></small>',v.cur,'facultatif')+packBuyHTML(v)}
  <div class="row full"><button class="btn" type="submit">${w?'Ajouter aux souhaits':'Ajouter ce booster'}</button></div></form>`);
 const gb=$('#pkgr'),gc=gb?.querySelector('.chip.on');if(gb&&gc)gb.scrollLeft=gc.offsetLeft-gb.offsetLeft-(gb.clientWidth-gc.offsetWidth)/2;
 {const ci=$('#packf [name=cur]');if(ci){ci.readOnly=true;ci.tabIndex=-1;ci.placeholder='relevé cette nuit';ci.classList.add('ro');SF.curEdit=false}}/* prix du booster : rempli automatiquement (Cardmarket), non modifiable */
 pkPrices().then(packAuto);
 const qi=$('#pkq');if(qi)qi.addEventListener('input',()=>{SF.q=qi.value;gb?.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',!SF.q.trim()&&c.dataset.pkg===SF.grp));fillCar(true)});
 // seul le carrousel est redessiné quand on tape, pour garder le clavier ouvert
 function fillCar(fromSearch){
  const box=$('#pkbox');if(!box)return;const t=norm(SF.q||'');
  const items=t?all.filter(it=>norm(it.name+' '+it.code+' '+it.group).includes(t)):groups.length>1?all.filter(it=>it.group===SF.grp):all;SF.items=items;
  if(!items.length){box.innerHTML=`<p class="note" style="text-align:center;margin:18px 0">Aucun booster ne correspond à « ${esc(SF.q)} ».</p>`;SF.code='';return}
  let cur=fromSearch?0:items.findIndex(it=>it.code===SF.code&&it.pick===SF.pick);if(cur<0)cur=Math.max(0,items.findIndex(it=>it.code===SF.code));
  SF.code=items[cur].code;SF.pick=items[cur].pick;
  box.innerHTML=`<div class="pkname"><b id="pkn"></b><small id="pkg"></small></div>
  <div class="pkcar" id="pkcar">${items.map((it,i)=>`<button type="button" class="pkc2" data-pki="${i}" aria-label="${esc(it.name)}">${it.img?`<img alt="" loading="lazy" src="${esc(it.img)}">`:packArt({tcg:k,ext:it.name,sid:it.code})}</button>`).join('')}</div>
  <p class="note" style="margin:0;text-align:center">${items.length<2?'Booster sélectionné.':matchMedia('(min-width:700px) and (pointer:fine)').matches?'Clique sur un booster pour le choisir (ou flèches ← →).':'Fais défiler ou touche un booster pour le choisir.'}</p>`;
  const car=$('#pkcar'),grid=matchMedia('(min-width:700px) and (pointer:fine)').matches;
  const label=i=>{const it=items[i];if(!it)return;SF.code=it.code;SF.pick=it.pick;
   $('#pkn').textContent=it.name+(packImgs(k,it.code).length>1?` · visuel ${it.pick+1}`:'');$('#pkg').textContent=[t?it.group:'',items.length>1?`${i+1} / ${items.length}`:''].filter(Boolean).join(' · ');
   car.querySelectorAll('.pkc2.on').forEach(b=>b.classList.remove('on'));car.children[i]?.classList.add('on');packAuto()};
  const center=()=>{const r=car.getBoundingClientRect(),mid=r.left+r.width/2;let best=0,bd=1e9;[...car.children].forEach((b,i)=>{const q=b.getBoundingClientRect(),d=Math.abs(q.left+q.width/2-mid);if(d<bd){bd=d;best=i}});return best};
  // à l'ouverture, on reste sur le booster le plus récent (le 1er) tant que l'utilisateur n'a pas touché au carrousel
  let raf=0,hold=true;const free=()=>{hold=false};['pointerdown','touchstart','wheel','keydown'].forEach(e=>car.addEventListener(e,free,{passive:true}));
  car.addEventListener('scroll',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(hold)SF.goTo(cur,false);else label(center())})},{passive:true});
  car.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();car.scrollBy({left:e.deltaY>0?126:-126,behavior:'smooth'})}},{passive:false});
  SF.goTo=(i,smooth)=>{const b=car.children[i];if(!b)return;if(grid){label(i);return}if(smooth)hold=false;car.scrollTo({left:b.offsetLeft-(car.clientWidth-b.offsetWidth)/2,behavior:smooth?'smooth':'auto'});label(i)};
  SF.step=d=>{const i=SF.items.findIndex(it=>it.code===SF.code&&it.pick===SF.pick);SF.goTo(Math.min(SF.items.length-1,Math.max(0,i+d)),true)};
  requestAnimationFrame(()=>SF.goTo(cur,false));setTimeout(()=>{if(hold)SF.goTo(cur,false)},400);setTimeout(()=>{hold=false},1500);
 }
 fillCar();
}
function wpForm(p){
 sheet(`<h2>${p?'Booster souhaité':'Ajouter un booster souhaité'}</h2>
 <form class="form" id="wpf" data-id="${p?esc(p.id):''}">
  <label>TCG<select name="tcg">${Object.entries(TCG).map(([k,v])=>`<option value="${k}" ${(p?.tcg||WT)===k?'selected':''}>${v.n}</option>`).join('')}</select></label>
  <label>Prix actuel (€)<input name="cur" class="ro" type="number" value="${p?.cur??''}" placeholder="relevé cette nuit" readonly tabindex="-1"></label>
  <label class="full">Extension<input name="ext" required value="${esc(p?.ext||'')}" readonly></label>
  <label class="full">Me prévenir quand le prix passe sous (€)<input name="tg" type="number" min="0" step="0.01" inputmode="decimal" value="${p?.tg??''}" placeholder="facultatif"></label>
  <div class="row full">${p?`<button class="btn alt" type="button" data-act="wpdel" data-id="${esc(p.id)}">Retirer</button><button class="btn alt" type="button" data-act="wpbuy" data-id="${esc(p.id)}">Je l’ai acheté</button>`:''}<button class="btn" type="submit">${p?'Enregistrer':'Ajouter'}</button></div>
 </form>`);
}

/* ---------- tableau de bord ---------- */
let DT='';
function vDash(){
 title('Tableau de bord');tools(`<button class="ib" data-act="wcust" aria-label="Personnaliser les widgets" title="Personnaliser">${I.tune}</button><button class="ib" data-act="refreshall" aria-label="Mettre à jour les prix">${I.rev}</button>`);
 recordTotals(totals());
 const has=k=>owned().some(([id,e])=>tcgOf(id,e)===k)||S.sealed.some(x=>!x.del&&x.tcg===k),tcgs=Object.keys(TCG).filter(has);if(DT&&!has(DT))DT='';
 const T=totals(DT),H=DT?(S.hist.t?.[DT]||{cv:[],sv:[]}):S.hist;
 const o=owned().filter(([id,e])=>!DT||tcgOf(id,e)===DT).map(([id,e])=>({id,e,v:val(e)})).sort((a,b)=>b.v-a.v);
 TOP=o.slice(0,1).map(x=>({id:x.id,lid:x.e.lid,name:x.e.name,img:x.e.img}));
 const top=o[0],timg=top&&cImg(top.id,top.e.img,'low'),short=v=>v>=1e4?Math.round(v/1e3)+' k€':v>=1e3?(v/1e3).toFixed(1).replace('.',',')+' k€':Math.round(v)+' €';
 const d=dblList(DT),dx=d.reduce((s,c)=>s+c.x,0),dv=d.reduce((s,c)=>s+c.v,0);
 app.innerHTML=`<div class="view dash">
  ${tcgs.length>1?`<div class="seg tc dsg"><button data-dt="" aria-pressed="${!DT}"><span class="dn">Tous</span><small>${short(totals().cv+totals().sc)}</small></button>${tcgs.map(k=>{const x=totals(k);return `<button data-dt="${k}" aria-pressed="${DT===k}" aria-label="${esc(TCG[k].n)}">${tcgIc(k)}<small>${short(x.cv+x.sc)}</small></button>`}).join('')}</div>`:''}
  ${dOn('dvals')?`<div class="big2"><div class="dv dvc"><span>Cartes</span><b>${eur(T.cv)}</b><small>${T.n} ex. · ${T.u} diff.</small></div>
   <button class="dv dvb" data-go="boosters"><span>Boosters</span><b>${eur(T.sc)}</b><small>${T.sq} booster${T.sq>1?'s':''}${T.sn?` · ${T.sn} sans prix`:''}</small></button></div>`:''}
  ${dOn('dchart')?`<div class="panel dchart"><div class="lgd"><span class="lab" style="flex:1">Évolution${DT?' · '+esc(TCG[DT].n):''}</span><span><i style="background:#2d2926"></i>Cartes</span><span><i style="background:var(--orange)"></i>Boosters</span></div><div class="chart"><svg></svg></div></div>`:''}
  ${dashAvHTML()}
  ${dashWidgets(DT)}
 </div>`;
 if($('.dchart svg'))lineChartM($('.dchart svg'),[{pts:H.cv||[],c:'#2d2926'},{pts:H.sv||[],c:'#b8322a'}],'Valeur des cartes et des boosters, un relevé par jour');
}
async function refreshPrices(ids){
 if(!ids.length)return toast('Rien à mettre à jour.');
 let done=0;toast(`Mise à jour de ${ids.length} prix…`);
 await pool(ids,6,async id=>{delete DET[id];await detail(id);done++});
 save();toast(`${done} prix mis à jour.`);render();
}

/* ---------- autres TCG : extensions puis classeur ---------- */
const xNote=(k,d)=>k==='onepiece'?'Liste française du site officiel One Piece Card Game · visuels Limitless TCG (version anglaise ou japonaise) · prix Cardmarket':k==='naruto'?`Cartes et visuels de la galerie officielle Naruto Mythos · mis à jour le ${fdate(d.updated)}`:`Cartes et prix ${d.source||''} · mis à jour le ${fdate(d.updated)}`;
/* rangement des extensions : vraies extensions, decks, hors-séries, promos */
const XCATS=[['ext','Extensions'],['deck','Decks'],['hs','Hors-séries'],['pr','Promos']],XTAB={};
const RBEXT=new Set(['ogn','sfd','unl','ven','rad','lgc']);
function xCat(k,x){const id=String(x.id).toLowerCase(),n=String(x.name||'');
 if(k==='onepiece'){const t=String(x.kind||'').toUpperCase();return /PROMO/.test(t)||/^promo/.test(id)?'pr':/DECK/.test(t)?'deck':t==='BOOSTER'?'ext':t?'hs':/^st/.test(id)?'deck':/^(eb|prb)/.test(id)?'hs':'ext'}
 if(k==='riftbound')return /promo/i.test(n)||['pr','opp','jdg'].includes(id)?'pr':RBEXT.has(id)||(x.total||0)>=150?'ext':'hs';
 return 'ext'}
/* date de sortie : extension pas encore sortie → visible (non accessible) 15 jours avant, sinon masquée */
const xDate=(k,x)=>String((k==='onepiece'?OPDATE[x.id]:x.date)||'').slice(0,10);
function relOf(d){d=String(d||'').slice(0,10);if(!/^\d{4}(-\d\d){0,2}$/.test(d))return 'ok';const t=Date.parse((d+'-01-01').slice(0,10)+'T00:00:00'),n=Date.now();return t<=n?'ok':t-n<=15*864e5?'soon':'hide'}
function xRel(k,x){return relOf(xDate(k,x))}
async function vXSets(k){
 if(!TCG[k]){go('accueil');return}
 title(TCG[k].n);tools(TB.search);app.innerHTML='<div class="view"><p class="empty">Chargement des extensions…</p></div>';
 let d=null;try{d=await xSets(k)}catch(e){}
 if(decodeURIComponent(route)!=='tcg-'+k)return;
 if(!d){app.innerHTML=`<div class="view">${netErr()}</div>`;return}
 if(!d.sets?.length){vSoon(k);return}
 const own=ownedBySet(),vals=valBySet();
 app.innerHTML=`<div class="view">${mineRow(k)}<div class="grow" id="pv"></div><p class="note" style="margin:0;flex:none">${esc(xNote(k,d))}</p></div>`;
 const FS=FRIEND?friendSets():null,ALL=xSorted(k).filter(x=>!FS||FS.has(x.id)).filter(x=>xRel(k,x)!=='hide');
 const cats=XCATS.filter(c=>ALL.some(x=>xCat(k,x)===c[0]));if(!cats.some(c=>c[0]===XTAB[k]))XTAB[k]=cats[0]?.[0]||'ext';
 if(cats.length>1)$('#pv').insertAdjacentHTML('beforebegin',`<div class="xseg">${cats.map(([c,l])=>`<button data-act="xtab" data-k="${k}" data-c="${c}" aria-pressed="${XTAB[k]===c}">${l}</button>`).join('')}</div>`);
 const XL=cats.length>1?ALL.filter(x=>xCat(k,x)===XTAB[k]):ALL;
 pager($('#pv'),'xs-'+k+'-'+XTAB[k],XL,x=>{const o=own[x.id]||0,t=x.total||0;
  const ar=XART[k+':'+x.id],lg=XLOGO[k+':'+x.id],soon=xRel(k,x)==='soon';
  let h=band({go:'x-'+k+'-'+encodeURIComponent(x.id),name:x.name,code:lg?String(x.id).toUpperCase():x.name.replace(/\s+Bundle$/i,''),logo:lg,own:o,pct:pct(o,t),img:ar||imgU(x.art,'low'),fit:!!ar,sub:`${o} / ${t||'?'} · ${pct(o,t)} %${vtag(vals[x.id]||0)}`});
  if(soon)h=h.replace('<button class="band','<button disabled class="band soon').replace(/ data-go="[^"]*"/,'').replace('</b><small>',`</b><span class="soonp">Sortie le ${esc(fdate(xDate(k,x)))}</span><small>`);
  return h},Object.assign(bandOpt(),FS?{empty:FRIEND.pseudo+' n’a pas encore de carte dans ce jeu.'}:{}));
}
async function vXSet(k,id){
 if(!CUR||CUR.id!==id){F=FDEF()}if(BGPICK)PAGE['set-'+id]=1e9;
 tools(setTools());
 CUR={id,tcg:k,cards:[],loading:true,done:0};
 title(XS[k]?.sets?.find(x=>x.id===id)?.name||TCG[k]?.n||'Classeur');
 app.innerHTML=`<div class="view" style="gap:10px"><div class="bar1"><span class="sub" id="svals"></span><span class="pg" style="flex:1;min-width:60px"><i id="sbar"></i></span><span class="sub m" id="sflt"></span></div><div class="ld" id="ld"><i></i></div><p class="qbar" id="qbar" ${QUICK?'':'hidden'}>${I.bolt}<span><b>Saisie rapide</b> : touche une carte pour l’ajouter (+1), appui long pour ouvrir sa fiche.</span></p><div class="grow" id="bd"></div></div>`;
 drawSet();
 try{const v=await xSet(k,id);if(!CUR||CUR.id!==id)return;
  CUR.set={id,name:v.name,total:v.cards.length};CUR.cards=v.cards.map(c=>({id:c.id,lid:c.lid,name:c.name,img:c.img}));CUR.done=CUR.cards.length;title(v.name);
  let ch=false;for(const c of v.cards)if(S.cards[c.id]){snap(DET[c.id]);ch=true}if(ch)save(true);
 }catch(e){toast('Liste de cartes injoignable.')}
 if(CUR&&CUR.id===id){CUR.loading=false;setHead();drawSet()}
}
function vSoon(k){
 title(TCG[k]?.n||'TCG');
 const n=S.sealed.filter(s=>!s.del&&s.tcg===k).reduce((a,x)=>a+x.qty,0);
 app.innerHTML=`<div class="view"><div class="empty" style="display:grid;justify-items:center;gap:12px"><span class="tcg" style="border:0;padding:0"><span class="ic" style="width:110px;height:110px">${tcgIc(k)}</span></span><h2>Classeurs ${esc(TCG[k]?.n||'')} : en préparation</h2>
 <p style="margin:0">${k==='onepiece'?'Les cartes One Piece arrivent avec le relevé de nuit, une fois la clé PokéWallet ajoutée (voir le menu Plus).':'Les cartes arrivent avec le prochain relevé de nuit.'} ${n} booster${n>1?'s':''} ${esc(TCG[k]?.n||'')} dans ton stock.</p><button class="btn" data-go="boosters">Voir mes boosters</button></div></div>`;
}

document.addEventListener('click',ev=>{const el=ev.target.closest('[data-act=xtab]');if(!el)return;ev.stopImmediatePropagation();XTAB[el.dataset.k]=el.dataset.c;render()},true);
