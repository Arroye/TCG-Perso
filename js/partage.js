/* Inviter un ami (lien de l'appli) et partager sa collection (image au format story, 3 styles au choix) */
const SITEURL='https://arroye.github.io/TCG-Perso/',SHFOOT='Bientôt sur App Store et Android';
async function shareInvite(){const text='Je range mes cartes Pokémon, One Piece, Riftbound et Naruto dans Classeur TCG :';
 try{if(navigator.share){await navigator.share({title:'Classeur TCG',text,url:SITEURL});return}}catch(e){if(e?.name==='AbortError')return}
 try{await navigator.clipboard.writeText(text+' '+SITEURL);toast('Lien copié : colle-le à ton ami.')}catch(e){toast(SITEURL)}}

/* ---------- image de collection ---------- */
const SHW=1080,SHH=1920,SHMI='"Shippori Mincho B1",serif',SHSA='Manrope,system-ui,sans-serif';
function shData(){const L=owned().map(([id,e])=>({id,e,k:tcgOf(id,e),p:e.pn||0}));
 const by={};for(const c of L){const b=by[c.k]||(by[c.k]={k:c.k,n:0,v:0,top:null});b.n++;b.v+=val(c.e);if(!b.top||c.p>b.top.p)b.top=c}
 const games=Object.keys(TCG).filter(k=>by[k]).map(k=>by[k]);
 return {n:L.length,v:L.reduce((s,c)=>s+val(c.e),0),top:L.sort((a,b)=>b.p-a.p),games}}
const shEur=v=>Math.round(v).toLocaleString('fr-FR')+' €';
const shLoad=u=>new Promise((ok,ko)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=ko;i.src=u});
async function shCardIm(c){const u=cImg(c.id,c.e.img,'high');if(!u)return null;
 try{return await shLoad(u)}catch(e){}
 try{return await shLoad('https://images.weserv.nl/?url='+encodeURIComponent(u.replace(/^https?:\/\//,''))+'&output=png')}catch(e){return null}}
function shBg(x){const g=x.createRadialGradient(SHW/2,0,60,SHW/2,300,SHH);g.addColorStop(0,'#f8f1e3');g.addColorStop(.55,'#efe6d4');g.addColorStop(1,'#e4d6bc');x.fillStyle=g;x.fillRect(0,0,SHW,SHH);
 x.save();x.strokeStyle='rgba(184,50,42,.18)';x.lineWidth=10;for(let r=24;r<300;r+=28){x.beginPath();x.arc(SHW-120,SHH-120,r,0,7);x.stroke()}x.restore()}
function shSeal(x,t,cx,y,al){x.save();x.font=`800 30px ${SHSA}`;const w=x.measureText(t).width+44,X=al==='left'?cx:cx-w/2;
 x.fillStyle='#b8322a';x.beginPath();x.roundRect(X,y,w,58,10);x.fill();x.fillStyle='#fff';x.textAlign='left';x.textBaseline='middle';x.fillText(t,X+22,y+31);x.restore()}
function shFoot(x){x.save();x.textAlign='center';x.fillStyle='#1d1a17';x.font=`800 58px ${SHMI}`;x.fillText('Classeur TCG',SHW/2,SHH-130);
 x.fillStyle='#6b5f52';x.font=`700 32px ${SHSA}`;x.fillText(SHFOOT,SHW/2,SHH-76);x.restore()}
function shCard(x,im,X,Y,w,rot){const h=w*1.395;x.save();x.translate(X+w/2,Y+h/2);x.rotate(rot||0);
 x.shadowColor='rgba(0,0,0,.28)';x.shadowBlur=50;x.shadowOffsetY=24;x.beginPath();x.roundRect(-w/2,-h/2,w,h,w*.05);x.fillStyle='#d9ccb4';x.fill();x.shadowColor='transparent';
 if(im){x.clip();const r=Math.max(w/im.width,h/im.height),dw=im.width*r,dh=im.height*r;x.drawImage(im,-dw/2,-dh/2,dw,dh)}x.restore();return h}
function shText(x,t,X,Y,font,col,al){x.save();x.font=font;x.fillStyle=col;x.textAlign=al||'center';x.fillText(t,X,Y);x.restore()}
async function shDraw(style,d,ims,logos){const cv=document.createElement('canvas');cv.width=SHW;cv.height=SHH;const x=cv.getContext('2d');shBg(x);
 const sub=`${d.n} carte${d.n>1?'s':''}`;
 if(style==='A'){shSeal(x,'MA COLLECTION',SHW/2,140);shText(x,shEur(d.v),SHW/2,430,`800 170px ${SHMI}`,'#1d1a17');
  shText(x,sub+(d.games.length>1?` · ${d.games.length} jeux`:''),SHW/2,520,`700 44px ${SHSA}`,'#6b5f52');
  const t=ims.slice(0,3);if(t[1])shCard(x,t[1],110,740,380,-.21);if(t[2])shCard(x,t[2],SHW-490,740,380,.21);if(t[0])shCard(x,t[0],SHW/2-200,660,400,0);
  const g=d.games,sp=SHW/(g.length+1);g.forEach((b,i)=>{const lg=logos[b.k],cx=sp*(i+1);if(lg){const h=64,w=h*lg.width/lg.height;x.drawImage(lg,cx-w/2,1420,w,h)}shText(x,String(b.n),cx,1540,`800 40px ${SHSA}`,'#1d1a17')})}
 if(style==='B'){shSeal(x,'MES PLUS BELLES CARTES',72,112,'left');if(PROF?.pseudo)shText(x,PROF.pseudo,72,270,`800 84px ${SHMI}`,'#1d1a17','left');
  shText(x,shEur(d.v),SHW-72,230,`800 84px ${SHMI}`,'#1d1a17','right');shText(x,sub,SHW-72,290,`700 34px ${SHSA}`,'#6b5f52','right');
  const w=292,gx=(SHW-144-3*w)/2;ims.slice(0,6).forEach((im,i)=>{const X=72+(i%3)*(w+gx),Y=380+Math.floor(i/3)*500,h=shCard(x,im,X,Y,w,0);shText(x,shEur(d.top[i].p),X+w/2,Y+h+56,`800 36px ${SHSA}`,'#1d1a17')})}
 if(style==='C'){shSeal(x,'MA COLLECTION',SHW/2,140);shText(x,shEur(d.v),SHW/2,410,`800 150px ${SHMI}`,'#1d1a17');shText(x,sub,SHW/2,490,`700 44px ${SHSA}`,'#6b5f52');
  d.games.forEach((b,i)=>{const Y=600+i*256;x.save();x.shadowColor='rgba(0,0,0,.08)';x.shadowBlur=30;x.fillStyle='#fbf7ef';x.beginPath();x.roundRect(72,Y,SHW-144,226,32);x.fill();x.restore();
   const im=ims[d.top.indexOf(b.top)]||b.im;shCard(x,im||null,108,Y+28,122,0);const lg=logos[b.k];if(lg){const h=60,w=Math.min(220,h*lg.width/lg.height);x.drawImage(lg,264,Y+50,w,h)}
   shText(x,`${b.n} carte${b.n>1?'s':''}`,264,Y+170,`700 34px ${SHSA}`,'#6b5f52','left');shText(x,shEur(b.v),SHW-110,Y+136,`800 62px ${SHMI}`,'#1d1a17','right')})}
 shFoot(x);return cv}
let SHIMG=null;
async function shareColl(){const d=shData();if(!d.n){toast('Ajoute d’abord des cartes à ta collection.');return}
 sheet(`<h2>Partager ma collection</h2><p class="note" style="margin:0">Préparation…</p>`);
 try{await Promise.all(['800 40px "Shippori Mincho B1"','800 40px Manrope','700 40px Manrope'].map(f=>document.fonts.load(f)))}catch(e){}
 const need=[...d.top.slice(0,6),...d.games.map(b=>b.top)].filter((c,i,a)=>a.indexOf(c)===i);
 const got=new Map(await Promise.all(need.map(async c=>[c,await shCardIm(c)])));const ims=d.top.slice(0,6).map(c=>got.get(c));d.games.forEach(b=>b.im=got.get(b.top));
 const logos={};await Promise.all(d.games.map(async b=>{try{logos[b.k]=await shLoad(logoSrc(b.k))}catch(e){}}));
 const cvs={};for(const s of ['A','B','C'])cvs[s]=await shDraw(s,d,ims,logos);
 SHIMG={};for(const s in cvs)SHIMG[s]=await new Promise(r=>cvs[s].toBlob(r,'image/png'));
 if($('#sheetw').hidden)return;
 $('#sheet').innerHTML=SHGRAB+`<h2>Partager ma collection</h2><div class="shpick">${Object.keys(SHIMG).map(s=>`<button data-act="shcoll" data-s="${s}"><img alt="" src="${URL.createObjectURL(SHIMG[s])}"></button>`).join('')}</div>`}
async function shareCollSend(s){const b=SHIMG?.[s];if(!b)return;const f=new File([b],'ma-collection-classeur-tcg.png',{type:'image/png'});
 if(navigator.canShare?.({files:[f]})){navigator.share({files:[f]}).catch(()=>{});return}
 const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);toast('Image enregistrée.')}
document.addEventListener('click',e=>{const t=e.target.closest('[data-act="shcoll"],[data-act="shinv"],[data-act="shcol0"]');if(!t)return;
 if(t.dataset.act==='shinv')shareInvite();else if(t.dataset.act==='shcol0')shareColl();else shareCollSend(t.dataset.s)});
