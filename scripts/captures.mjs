// Captures pour l'App Store : collection de démonstration construite dans le site en ligne, écrans iPhone 430×932 @3x.
import { chromium } from 'playwright';
import fs from 'fs';
const URL='https://arroye.github.io/TCG-Perso/index.html';
const OUT='captures';fs.mkdirSync(OUT,{recursive:true});
const log=[];const L=(...a)=>{const s=a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ');console.log(s);log.push(s)};
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:430,height:932},deviceScaleFactor:3,isMobile:true,hasTouch:true,locale:'fr-FR',timezoneId:'Europe/Paris',
 userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'});
const pg=await ctx.newPage();pg.on('pageerror',e=>L('ERR',String(e).slice(0,200)));
await pg.addInitScript(()=>{if(sessionStorage.x)return;sessionStorage.x=1;localStorage.setItem('ctcg-tuto',JSON.stringify({accueil:1,recherche:1,cartes:1,boosters:1,souhaits:1,amis:1,decks:1}))});
const W=ms=>pg.waitForTimeout(ms);
const go=async r=>{await pg.evaluate(r=>{location.hash='#'+r},r);await W(400);await pg.waitForFunction(()=>!(typeof CUR!=='undefined'&&CUR&&CUR.loading),null,{timeout:60000}).catch(()=>L('timeout',r));await W(2500)};
await pg.goto(URL);await W(5000);
await pg.evaluate(()=>{document.documentElement.classList.remove('zboot');document.getElementById('zsplash')?.remove()});
// 1) collection : une partie de chaque extension choisie
const SETS=[['ext-MEG',.62],['ext-PFL',.55],['ext-ASC',.45],['ext-DLR',.35],['x-onepiece-OP-09',.5],['x-onepiece-OP-13',.4],['x-riftbound-ogn',.5],['x-naruto-KSH',.5]];
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
for(const[r,f]of SETS){await go(r);
 const res=await pg.evaluate(([f,s])=>{let x=s;const R=()=>(x=(x*16807)%2147483647)/2147483647;if(!CUR?.cards?.length)return {n:0,s:x};let n=0,p=0;
  for(const c of CUR.cards){if(c.cat==='DON!!')continue;if(R()>f)continue;const t=DET[c.id];if((t?.pz?.pn||0)>120)continue;const e=entry(c);e.n=1;if(R()<.18)e.h=1;e.u=Date.now()-Math.floor(R()*30)*864e5;if(t){snap(t);}if(e.pn!=null)p++;n++}
  save(true);return {n,p,s:x,tot:CUR.cards.length}},[f,seed]);seed=res.s;L(r,res)}
// 2) souhaits : les cartes les plus chères non possédées des extensions vues
await pg.evaluate(()=>{});
for(const r of ['ext-MEG','ext-PFL','x-onepiece-OP-09']){await go(r);
 const w=await pg.evaluate(()=>{const L=CUR.cards.filter(c=>!qty(S.cards[c.id])).map(c=>[c,DET[c.id]?.pz?.pn||0]).filter(x=>x[1]<260).sort((a,b)=>b[1]-a[1]).slice(0,4);for(const[c]of L){const e=entry(c);e.w=true;const t=DET[c.id];if(t)snap(t)}save(true);return L.length});L('souhaits',r,w)}
// 3) boosters, rangements, historique de valeur, deck
await go('boosters');
const st=await pg.evaluate(async()=>{const now=Date.now();
 const PZ=await pkPrices();S.sealed=[['pokemon','Méga-Évolution','MEG',3],['onepiece','Les Nouveaux Empereurs','OP-09',4],['riftbound','Origins','ogn',2],['pokemon','Flammes Fantasmagoriques','PFL',2],['pokemon','Héros Transcendants','ASC',1]].map(([tcg,ext,sid,qty],i)=>{const n={id:'b'+i,tcg,ext,sid,qty,cur:null,curAt:null,u:now-i*864e5};const v=PZ[tcg+':'+sid];if(v!=null)setCur(n,v);return n});
 S.rgs=[{id:'rg1',name:'Classeur rouge',col:'#b8322a',u:now},{id:'rg2',name:'Boîte à decks',col:'#2d2926',u:now},{id:'rg3',name:'Classeur Méga',col:'#c08a2a',u:now}];
 const T=totals();S.hist=S.hist||{};const H=[];let v=T.cv*.78;for(let i=60;i>=0;i--){const d=new Date(now-i*864e5);v=v*(1+Math.sin(i*.45)*.006+Math.sin(i*1.3)*.003+.004);H.push([d.toISOString().slice(0,10),Math.round(v*100)/100])}
 const k=T.cv/H.at(-1)[1];S.hist.cv=H.map(([d,x])=>[d,Math.round(x*k*100)/100]);
 const d=await metaDeck('pokemon',0);let deck=null;if(d){deck={id:'deck1',tcg:d.tcg,name:d.name,cards:d.cards.map(c=>({...c})),cover:d.cover,u:now};S.decks=[deck]}
 // exemplaires rangés pour les cartes du deck possédées
 let nx=0;if(deck){S.ex=S.ex||[];let i=0;for(const c of deck.cards){const id=c.k||c.id;if(!id)continue;const e=S.cards[id]||(S.cards[id]={n:0,h:0,r:0,w:false,tcg:'pokemon',name:c.name||'',img:c.img||'',set:''});if(i%3!==2){e.n=Math.max(e.n||0,c.q||1);S.ex.push({id:'x'+i,cid:id,v:'n',q:c.q||1,rg:['rg1','rg2','rg3'][i%3],u:now});nx++}i++}}
 save(true);return {sealed:S.sealed.map(x=>x.cur),cv:T.cv,deck:deck?.name,cards:deck?.cards?.length,nx,keys:deck?Object.keys(deck.cards[0]):null}});
L('etat',st);
await pg.reload();await W(6000);
await pg.evaluate(()=>{document.documentElement.classList.remove('zboot');document.getElementById('zsplash')?.remove()});
// 4) captures
const SH=[['accueil','01-accueil'],['souhaits','02-souhaits'],['tableau','03-tableau'],['serie-me','04-series'],['ext-MEG','05-extension'],['boosters','06-boosters'],['decks-deck1','07-deck'],['decks','08-suggestions'],['decks-prep-deck1','09-preparer'],['mine-pokemon','10-collection'],['pokemon','11-pokemon']];
for(const[r,n]of SH){await go(r);
 if(n==='08-suggestions'){await pg.evaluate(()=>{const b=[...document.querySelectorAll('.dseg button,.dseg [data-act]')].find(x=>/Suggestions/.test(x.textContent));b?.click()});await W(6000)}
 await pg.evaluate(()=>scrollTo(0,0));await W(800);await pg.screenshot({path:`${OUT}/${n}.png`});L('capture',n)}
fs.writeFileSync(`${OUT}/journal.txt`,log.join('\n'));await b.close();
