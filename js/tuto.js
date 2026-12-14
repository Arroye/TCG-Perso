/* mini tuto : à la première visite de chaque page, une carte flottante avec une petite animation qui montre la fonction.
   Chaque page n'est expliquée qu'une fois (mémorisé sur le téléphone) ; « Revoir le mini tuto » dans les Réglages remet tout à zéro. */
const TUTO_LS='ctcg-tuto';
const CARD=(c='',x='')=>`<i class="tc ${c}" ${x}></i>`;
const TUTO={
 accueil:[
  {t:'Tes collections',p:'Touche un jeu pour ouvrir ses classeurs : séries, extensions et toutes les cartes.',a:`<div class="ta-home">${['a','b','c','d'].map(k=>`<i class="tt tt-${k}"></i>`).join('')}<b class="tf"></b></div>`},
  {t:'La barre du bas',p:'Le scanner, tes souhaits, l’accueil au centre, tes decks, et « Plus » pour tes amis, ton compte et les réglages.',a:`<div class="ta-dock">${[0,1,2,3,4].map(i=>`<i class="td td-${i}"></i>`).join('')}<b class="tf"></b></div>`},
  {t:'La valeur de ta collection',p:'Touche le total en haut pour ouvrir le tableau de bord et suivre son évolution.',a:`<div class="ta-val"><span class="tv">1 248 €</span><svg viewBox="0 0 120 50"><path d="M4 44 L24 38 L40 40 L58 28 L76 30 L94 16 L116 8"/></svg><b class="tf"></b></div>`}],
 recherche:[
  {t:'Scanner une carte',p:'Choisis le jeu, place la carte dans le cadre, sur un fond uni, puis appuie sur le bouton.',a:`<div class="ta-scan"><div class="ts-ph"><div class="ts-fr"></div>${CARD('ts-card')}<i class="ts-fl"></i></div><b class="ts-bt"></b></div>`},
  {t:'La carte et son prix',p:'La carte reconnue s’ouvre avec son prix et sa courbe. Tu peux aussi taper un nom dans la recherche.',a:`<div class="ta-res">${CARD('tr-card')}<div class="tr-info"><i></i><i></i><span>12,40 €</span></div></div>`}],
 cartes:[
  {t:'Ajouter une carte',p:'Touche une carte pour ouvrir sa fiche, puis indique combien tu en as.',a:`<div class="ta-grid">${Array.from({length:8},(_,i)=>CARD('tg tg-'+i)).join('')}<b class="tf"></b><em class="tp">+1</em></div>`},
  {t:'Saisie rapide',p:'Active l’éclair en haut : chaque toucher ajoute la carte (+1), un appui long ouvre sa fiche.',a:`<div class="ta-quick"><span class="tq">⚡</span><div class="ta-grid sm">${Array.from({length:4},(_,i)=>CARD('tg tg-q'+i)).join('')}</div><b class="tf"></b><em class="tp">+1</em></div>`}],
 boosters:[
  {t:'Tes boosters',p:'Ajoute tes boosters et displays avec le +. Leur prix est relevé chaque nuit.',a:`<div class="ta-pack"><b class="tk-plus">+</b><i class="tk tk-1"></i><i class="tk tk-2"></i><span class="tk-p">5,90 €</span></div>`}],
 souhaits:[
  {t:'Tes souhaits',p:'Touche le cœur sur la fiche d’une carte ou d’un booster : il arrive ici, avec une alerte quand le prix baisse.',a:`<div class="ta-wish">${CARD('tw-card')}<svg class="tw-h" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.3 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.2 1.8-2 3.3-3.2 5.4-3.2 3.6 0 5.7 3.8 4.2 7.3C19.5 16.4 12 21 12 21z"/></svg><span class="tw-b">🔔 −15 %</span></div>`}],
 decks:[
  {t:'Tes decks',p:'Colle une liste trouvée sur internet, ou crée ton deck depuis la fiche des cartes : l’appli te montre ce qu’il te manque et ce que ça coûte.',a:`<div class="ta-amis">${CARD('ta-c1')}${CARD('ta-c2')}</div>`}],
 amis:[
  {t:'Tes amis',p:'Ajoute des amis par leur pseudo pour voir leurs collections et préparer des échanges.',a:`<div class="ta-amis"><i class="ta-av ta-a1">A</i>${CARD('ta-c1')}${CARD('ta-c2')}<i class="ta-av ta-a2">B</i></div>`}]
};
const tutoKey=r=>{r=decodeURIComponent(r||'accueil');if(r==='accueil')return 'accueil';if(r==='recherche')return 'recherche';if(/^(ext|set)-/.test(r))return 'cartes';if(r==='boosters')return 'boosters';if(r==='souhaits')return 'souhaits';if(r==='amis')return 'amis';if(r==='decks')return 'decks';return null};
const tutoSeen=()=>LS.get(TUTO_LS,{})||{};
let TUTOT=null;
function tutoCheck(){clearTimeout(TUTOT);const k=tutoKey(location.hash.slice(1));if(!k||FRIEND||tutoSeen()[k]||document.getElementById('tuto'))return;
 TUTOT=setTimeout(function wait(){
  // pas pendant l'écran de lancement, le viseur de scan ou une fenêtre ouverte
  if(document.documentElement.classList.contains('zboot')||document.getElementById('scv')||($('#sheetw')&&!$('#sheetw').hidden)||($('#modal')&&!$('#modal').hidden)){TUTOT=setTimeout(wait,700);return}
  if(tutoKey(location.hash.slice(1))===k&&!tutoSeen()[k])tutoShow(k)},900)}
function tutoDone(k){const s=tutoSeen();s[k]=1;LS.set(TUTO_LS,s)}
function tutoShow(k){const steps=TUTO[k];let i=0;
 const ov=document.createElement('div');ov.id='tuto';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','tuto-t');
 const draw=()=>{const s=steps[i],last=i===steps.length-1;
  ov.innerHTML=`<div class="tuto-c"><div class="tuto-a" aria-hidden="true">${s.a}</div><h3 id="tuto-t">${esc(s.t)}</h3><p>${esc(s.p)}</p>
   ${steps.length>1?`<div class="tuto-d" aria-label="Étape ${i+1} sur ${steps.length}">${steps.map((_,j)=>`<i class="${j===i?'on':''}"></i>`).join('')}</div>`:''}
   <div class="tuto-b"><button type="button" class="tuto-skip">${last?'':'Passer'}</button><button type="button" class="btn tuto-ok">${last?'J’ai compris':'Suivant'}</button></div></div>`;
  ov.querySelector('.tuto-skip').hidden=last};
 const close=()=>{tutoDone(k);ov.classList.add('out');setTimeout(()=>ov.remove(),250);document.removeEventListener('keydown',esck)};
 const esck=e=>{if(e.key==='Escape')close()};
 ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('.tuto-skip'))return close();if(e.target.closest('.tuto-ok')){if(i<steps.length-1){i++;draw();ov.querySelector('.tuto-ok').focus()}else close()}});
 document.addEventListener('keydown',esck);
 draw();document.body.appendChild(ov);ov.querySelector('.tuto-ok').focus({preventScroll:true});
 // en quittant la page, le tuto se ferme (et reviendra la prochaine fois tant qu'il n'a pas été vu jusqu'au bout ou passé)
 const hc=()=>{window.removeEventListener('hashchange',hc);if(document.body.contains(ov)){ov.remove();document.removeEventListener('keydown',esck)}};window.addEventListener('hashchange',hc)}
function tutoReset(){LS.set(TUTO_LS,{});toast('Le mini tuto s’affichera à nouveau sur chaque page.');setTimeout(tutoCheck,400)}
{const r0=render;render=function(){const out=r0.apply(this,arguments);tutoCheck();return out}}
tutoCheck();
