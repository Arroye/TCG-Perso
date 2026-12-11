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

/* écran de lancement : le sceau sur papier, effacé en fondu dès que la première page est affichée (au moins 0,6 s, au plus 3 s) */
(()=>{const sp=document.getElementById('zsplash');if(!sp)return;const t0=performance.now();let done=false;
 const hide=()=>{if(done)return;done=true;setTimeout(()=>{sp.classList.add('out');setTimeout(()=>sp.remove(),500)},Math.max(0,600-(performance.now()-t0)))};
 const iv=setInterval(()=>{if(document.querySelector('#app .view')){clearInterval(iv);hide()}},100);setTimeout(()=>{clearInterval(iv);hide()},3000)})();
