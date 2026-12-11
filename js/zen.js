/* aperçu Zen : tuiles en verre — l'arrière-plan est redessiné dans chaque tuile, légèrement grossi autour de son centre.
   Accueil : grande illustration qui défile avec la page. Autres pages : papier sans illustration, fixe derrière le contenu. */
(()=>{const Z=1.14,RW=1170,RH=2532,
 SEL='.tcg,.hs,.rel,.bcase,.gdock,.panel,.band,.brow,.rw,.dv,.wg,.scanbig,.pgv.binder,.mbox,.sheet,.mytcg>button',
 HOME='img/zen/art/fond3.webp',PAGE='img/zen/art/fond-page.webp';let raf=0;
 const isHome=()=>{const h=decodeURIComponent(location.hash.slice(1));return !h||h==='accueil'};
 const run=()=>{raf=0;const home=isHome(),R=document.documentElement;R.classList.toggle('zhome',home);R.classList.toggle('zpage',!home);
  const vw=R.clientWidth,vh=innerHeight;let ix,iy,IW,IH,img;
  if(home){const sa=parseFloat(getComputedStyle(document.querySelector('.top')||R).paddingTop)||0;IW=document.body.clientWidth;IH=IW*RH/RW;ix=-scrollX;iy=sa-scrollY;img=HOME}
  else{const s=Math.max(vw/RW,vh/RH);IW=RW*s;IH=RH*s;ix=(vw-IW)/2;iy=0;img=PAGE}
  for(const el of document.querySelectorAll(SEL)){const r=el.getBoundingClientRect();if(!r.width)continue;
   const px=Z*(ix-r.left)-(Z-1)*r.width/2-el.clientLeft,py=Z*(iy-r.top)-(Z-1)*r.height/2-el.clientTop;
   el.style.setProperty('--gl',`url(${img}) ${px.toFixed(1)}px ${py.toFixed(1)}px/${(IW*Z).toFixed(1)}px ${(IH*Z).toFixed(1)}px no-repeat`)}};
 const go=()=>{if(!raf)raf=requestAnimationFrame(run)};
 addEventListener('scroll',go,true);addEventListener('resize',go);addEventListener('hashchange',go);
 new MutationObserver(go).observe(document.documentElement,{childList:true,subtree:true});
 setInterval(go,1000);go()})();
/* mesures d'écran (provisoire) en bas des Réglages, pour caler l'appli sous la barre d'état de l'iPhone */
setInterval(()=>{const r=document.querySelector('.view.reg')||(decodeURIComponent(location.hash)==='#reglages'&&document.querySelector('#app>.view'));if(!r||r.querySelector('.zdiag'))return;
 const p=document.createElement('div');p.style.cssText='position:fixed;left:0;right:0;top:calc(100% - 1px);height:1px;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';document.body.appendChild(p);
 const cs=getComputedStyle(p),b=document.body.getBoundingClientRect();
 const t=`écran ${screen.width}×${screen.height} · fenêtre ${innerWidth}×${innerHeight} · html ${document.documentElement.clientHeight} · body ${Math.round(b.top)}→${Math.round(b.bottom)} · haut ${cs.paddingTop} · bas ${cs.paddingBottom} · vv ${Math.round(visualViewport?.height||0)} · ${matchMedia('(display-mode:standalone)').matches?'appli':'navigateur'}`;p.remove();
 r.insertAdjacentHTML('beforeend',`<p class="note zdiag" style="font-size:11px;text-align:center;opacity:.7">${t}</p>`)},800);
