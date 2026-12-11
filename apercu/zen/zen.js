/* aperçu Zen : tuiles en verre — l'arrière-plan est redessiné dans chaque tuile, légèrement grossi autour de son centre */
(()=>{const Z=1.14,SEL='.tcg,.hs,.rel,.bcase,.gdock,.panel',IMG='apercu/zen/art/fond3.webp',RW=1170,RH=2532;let raf=0;
 const run=()=>{raf=0;
  // nom du jeu + nombre de cartes regroupés dans un petit encadré
  for(const t of document.querySelectorAll('.tcg:not(.zl)')){const b=t.querySelector(':scope>b'),sm=t.querySelector(':scope>small');if(b&&sm){const w=document.createElement('span');w.className='tlab';b.before(w);w.append(b,sm);t.classList.add('zl')}}
  const W=document.body.clientWidth,H=W*RH/RW,sx=scrollX,sy=scrollY;
  for(const el of document.querySelectorAll(SEL)){const r=el.getBoundingClientRect();if(!r.width)continue;
   const ox=r.left+sx,oy=r.top+sy,px=-(Z*ox+(Z-1)*r.width/2)-el.clientLeft,py=-(Z*oy+(Z-1)*r.height/2)-el.clientTop;
   el.style.setProperty('--gl',`url(${IMG}) ${px.toFixed(1)}px ${py.toFixed(1)}px/${(W*Z).toFixed(1)}px ${(H*Z).toFixed(1)}px no-repeat`)}};
 const go=()=>{if(!raf)raf=requestAnimationFrame(run)};
 addEventListener('scroll',go,true);addEventListener('resize',go);
 new MutationObserver(go).observe(document.documentElement,{childList:true,subtree:true});
 setInterval(go,1000);go()})();
