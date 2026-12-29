/* aperçu Zen : tuiles en verre — l'arrière-plan est redessiné dans chaque tuile, légèrement grossi autour de son centre.
   Accueil : grande illustration qui défile avec la page. Autres pages : papier sans illustration, fixe derrière le contenu. */
(()=>{const Z=1.14,RW=1170,RH=2532,
 SEL='.mrow,.h2 .panel,.tcg,.hs,.rel,.bcase,.gdock,.panel,.band,.brow,.rw,.dv,.wg,.scanbig,.pgv.binder,.mbox,.sheet,.mytcg>button',
 HOME=new URL('img/zen/art/fond3.webp',location.href).href,PAGE=new URL('img/zen/art/fond-page2.webp',location.href).href;/* adresses complètes : une url() relative dans --gl se lirait depuis css/ */let raf=0;
 const isHome=()=>{const h=decodeURIComponent(location.hash.slice(1));return !h||h==='accueil'};
 const run=()=>{raf=0;const home=isHome(),R=document.documentElement;R.classList.toggle('zhome',home);R.classList.toggle('zpage',!home);
  const vw=R.clientWidth,vh=innerHeight;let ix,iy,IW,IH,img;
  if(home){const sa=parseFloat(getComputedStyle(document.querySelector('.top')||R).paddingTop)||0;IW=document.body.clientWidth;IH=IW*RH/RW;ix=-scrollX;iy=sa-scrollY;img=HOME}
  else{const s=Math.max(vw/RW,vh/RH);IW=RW*s;IH=RH*s;ix=(vw-IW)/2;iy=vh-IH;img=PAGE}
  for(const el of document.querySelectorAll(SEL)){const r=el.getBoundingClientRect();if(!r.width)continue;
   const px=Z*(ix-r.left)-(Z-1)*r.width/2-el.clientLeft,py=Z*(iy-r.top)-(Z-1)*r.height/2-el.clientTop;
   el.style.setProperty('--gl',`url(${img}) ${px.toFixed(1)}px ${py.toFixed(1)}px/${(IW*Z).toFixed(1)}px ${(IH*Z).toFixed(1)}px no-repeat`)}};
 const go=()=>{if(!raf)raf=requestAnimationFrame(run)};
 addEventListener('scroll',go,true);addEventListener('resize',go);addEventListener('hashchange',go);
 new MutationObserver(go).observe(document.documentElement,{childList:true,subtree:true});
 setInterval(go,1000);go()})();

/* écran de lancement : le sceau sur papier, affiché au moins 2 s, puis effacé en fondu une fois la première page, les polices et l'effet verre prêts (au plus 5 s) */
(()=>{const sp=document.getElementById('zsplash');if(!sp){document.documentElement.classList.remove('zboot');return}
 /* appli iPhone (App Store) : l'écran natif et celui de l'appli sont dessinés pareil ; on affiche tout de suite celui de l'appli
    (sceau visible d'emblée), puis on retire le natif dessous sans que rien ne bouge ; la suite est la même que dans Safari */
 const NS=window.Capacitor?.isNativePlatform?.()&&window.Capacitor?.Plugins?.SplashScreen;
 if(NS){const z0=sp.querySelector('.zs');if(z0){z0.style.transition='none';z0.style.height=innerHeight+'px';z0.classList.add('on')}
  const im=new Image();im.src='img/zen/art/lancement.webp';let hid=false;const off=()=>{if(hid)return;hid=true;requestAnimationFrame(()=>requestAnimationFrame(()=>NS.hide({fadeOutDuration:0}).catch(()=>{})))};
  im.decode().then(off,off);setTimeout(off,1500)}const t0=performance.now();let done=false;
 /* le fond beige couvre tout l'écran dès le départ ; le sceau apparaît en fondu une fois la hauteur réelle de l'écran connue (l'iPhone la corrige juste après l'ouverture) */
 const zs=sp.querySelector('.zs');if(!NS)setTimeout(()=>{if(zs){zs.style.height=innerHeight+'px';requestAnimationFrame(()=>zs.classList.add('on'))}},300);
 const hide=()=>{if(done)return;done=true;setTimeout(()=>{document.documentElement.classList.remove('zboot');sp.classList.add('out');setTimeout(()=>sp.remove(),500)},Math.max(0,2300-(performance.now()-t0)))};
 const ready=()=>new Promise(r=>{const iv=setInterval(()=>{if(document.querySelector('#app .view')){clearInterval(iv);r()}},100)});
 Promise.all([ready(),document.fonts?.ready||Promise.resolve(),new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r))]).then(()=>requestAnimationFrame(()=>requestAnimationFrame(hide)));
 setTimeout(hide,5000)})();
