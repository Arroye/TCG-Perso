/* « Toute ma collection » : classeur de toutes les cartes possédées d'un TCG (route mine-<tcg>), trié par prix par défaut */
function mineCards(k){return Object.entries(S.cards).filter(([id,e])=>qty(e)&&tcgOf(id,e)===k).map(([id,e])=>({id,lid:e.lid,name:e.name,img:e.img}))}
function mineDate(id){const e=S.cards[id];let t=null;for(const x of (S.ex||[]))if(!x.del&&x.cid===id&&x.d){const v=Date.parse(x.d);if(!isNaN(v)&&(t==null||v<t))t=v}return t??e?.sc??e?.u??0}
function mineRow(k){const L=mineCards(k);if(!L.length)return '';
 const v=L.reduce((s,c)=>s+val(S.cards[c.id]),0),top=L.map(c=>[c,S.cards[c.id]?.pn??0]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([c])=>c);
 return `<button class="mrow" data-go="mine-${k}"><span class="mst">${top.map(c=>{const u=cImg(c.id,c.img||DET[c.id]?.img,'low');return `<span>${u?`<img alt="" loading="lazy" src="${esc(u)}" onerror="this.remove()">`:''}</span>`}).join('')}</span><span class="mtx"><b>Toute ma collection</b><small>${L.length} carte${L.length>1?'s':''}${v?' · '+eur(v):''}</small></span><span class="mch">${I.chev}</span></button>`}
function vMine(k){if(!TCG[k]){go('accueil');return}
 const id='mine-'+k;if(!CUR||CUR.id!==id){F=Object.assign(FDEF(),{show:'all',sort:'price'})}
 tools((setTools().match(/<button class="ib" id="fbtn"[\s\S]*?<\/button>/)||[''])[0]);title('Toute ma collection');
 CUR={id,tcg:k,mine:true,cards:mineCards(k),loading:false,done:0,set:{name:'Toute ma collection'}};CUR.done=CUR.cards.length;
 const rars=[...new Set(CUR.cards.map(c=>DET[c.id]?.rar||S.cards[c.id]?.rar).filter(Boolean))].sort((a,b)=>rarIdx(b)-rarIdx(a));
 app.innerHTML=`<div class="view" style="gap:10px"><div class="bar1"><span class="sub" id="svals"></span><span class="pg" style="flex:1;min-width:60px;visibility:hidden"><i id="sbar"></i></span><span class="sub m" id="sflt"></span></div>
 <div class="mtri"><div class="seg">${[['price','Prix'],['date','Date d’obtention'],['rar','Rareté']].map(([v,l])=>`<button data-f="sort" data-v="${v}" aria-pressed="${F.sort===v}">${l}</button>`).join('')}</div>
 ${rars.length>1?`<label class="mrar"><select data-fs="rar" aria-label="Rareté"><option value="">Toutes les raretés</option>${rars.map(r=>`<option ${F.rar===r?'selected':''}>${esc(r)}</option>`).join('')}</select></label>`:''}</div>
 <div class="ld" id="ld" hidden><i></i></div><p class="qbar" id="qbar" ${QUICK?'':'hidden'}>${I.bolt}<span><b>Saisie rapide</b> : touche une carte pour l’ajouter (+1), appui long pour ouvrir sa fiche.</span></p><div class="grow" id="bd"></div></div>`;
 if(!CUR.cards.length){$('#bd').innerHTML='<p class="empty">Aucune carte possédée pour l’instant.</p>';setHead();return}
 drawSet();
}
