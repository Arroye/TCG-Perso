// Publications automatiques sur le Discord « Classeur TCG » par webhooks (aucun serveur à héberger).
//  - data/nouveautes.json : chaque nouvelle entrée est publiée dans 🆕-nouveautés (secret DISCORD_WEBHOOK_NOUVEAUTES)
//  - data/releases.json : nouvelle sortie annoncée, puis rappels à J-7 et le jour J dans 📅-prochaines-sorties (DISCORD_WEBHOOK_SORTIES)
// Ce qui est déjà publié est noté dans data/discord-etat.json. Sans webhook, rien n'est publié ni noté.
import fs from 'fs';
const R=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch{return null}};
const ETAT='data/discord-etat.json',st=R(ETAT)||{nouveautes:[],sorties:{}};
const NV=R('data/nouveautes.json')?.list||[],REL=R('data/releases.json')?.list||[];
const WN=process.env.DISCORD_WEBHOOK_NOUVEAUTES,WS=process.env.DISCORD_WEBHOOK_SORTIES,ESSAI=process.argv[2]==='essai';
const APP='https://arroye.github.io/TCG-Perso/',AVA=APP+'icon-512.png';
const JEU={pokemon:['⚡','Pokémon',0xc8372d],onepiece:['☠️','One Piece',0x4a4440],riftbound:['🗺️','Riftbound',0x7a5aa6],naruto:['🍜','Naruto Mythos',0xe0892b]};
const today=new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/Paris'}));today.setHours(0,0,0,0);
const jours=d=>Math.round((new Date(d+'T00:00:00')-today)/864e5);
const dateFR=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
async function post(url,embed){if(ESSAI){console.log('[essai]',JSON.stringify(embed));return true}
 const r=await fetch(url+'?wait=true',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'Classeur TCG',avatar_url:AVA,embeds:[embed],allowed_mentions:{parse:[]}})});
 if(!r.ok){console.log('Discord a refusé',r.status,(await r.text()).slice(0,200));return false}await new Promise(s=>setTimeout(s,1200));return true}
let n=0;
// 1) nouveautés (les plus anciennes d'abord)
if(WN||ESSAI)for(const e of [...NV].reverse()){if(!e?.id||st.nouveautes.includes(e.id))continue;
 const ok=await post(WN,{title:'🆕 '+e.titre,description:(e.texte?e.texte+'\n\n':'')+(e.points||[]).map(p=>'• '+p).join('\n')+`\n\n[Ouvrir l’appli](${APP})`,color:0xb8322a,footer:{text:'Classeur TCG'+(e.version?' · version '+e.version:'')}});
 if(ok){st.nouveautes.push(e.id);n++}}
// 2) prochaines sorties
if(WS||ESSAI)for(const r of REL){if(!r?.id||!r.date||!/^\d{4}-\d{2}-\d{2}$/.test(r.date))continue;const j=jours(r.date);if(j<0)continue;
 const s=st.sorties[r.id]=st.sorties[r.id]||{};const [em,nom,col]=JEU[r.tcg]||['🃏',r.tcg,0x2d2926];let msg=null,k=null;
 if(!s.annonce||s.date!==r.date){msg={title:`${em} ${nom} · ${r.name}`,description:`${s.annonce?'Nouvelle date de sortie':'Sortie prévue'} : **${dateFR(r.date)}**`};k='annonce'}
 else if(j===0&&!s.j0){msg={title:`${em} C’est aujourd’hui ! ${nom} · ${r.name}`,description:'Bonne ouverture à tous 🎉'};k='j0'}
 else if(j<=7&&j>0&&!s.j7){msg={title:`${em} ${nom} · ${r.name}`,description:`Sortie ${j===1?'demain':`dans ${j} jours`} : **${dateFR(r.date)}**`};k='j7'}
 if(!msg)continue;msg.color=col;
 if(await post(WS,msg)){s[k]=1;if(k==='annonce'){s.annonce=1;s.date=r.date;if(j<=7)s.j7=1;if(j===0)s.j0=1}n++}}
if(!ESSAI)fs.writeFileSync(ETAT,JSON.stringify(st,null,1)+'\n');
console.log(n+' publication(s)'+(WN||WS?'':' — aucun webhook configuré'));
