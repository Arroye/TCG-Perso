// Classeur TCG — déchiffre une sauvegarde externe (artefact « sauvegarde » du relevé de nuit).
// Usage : BACKUP_KEY='ta clé' node scripts/restaurer.mjs classeur-tcg-AAAA-MM-JJ.bin
// Produit classeur-tcg-AAAA-MM-JJ.json : profils, collections, amis et réglages de notifications de tous les comptes.
// Pour remettre une collection en ligne : copier son champ « data » dans la table collections (Supabase › Table Editor),
// ou demander à Claude d'écrire le script de restauration adapté à la situation.
import fs from 'node:fs';
import { createDecipheriv, scryptSync } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const [f] = process.argv.slice(2), KEY = process.env.BACKUP_KEY || '';
if (!f || !KEY) { console.error("Usage : BACKUP_KEY='ta clé' node scripts/restaurer.mjs fichier.bin"); process.exit(1); }
const b = fs.readFileSync(f);
if (b.subarray(0, 5).toString() !== 'CTCG1') { console.error('Ce fichier n’est pas une sauvegarde Classeur TCG.'); process.exit(1); }
const salt = b.subarray(5, 21), iv = b.subarray(21, 33), tag = b.subarray(33, 49), d = createDecipheriv('aes-256-gcm', scryptSync(KEY, salt, 32), iv);
d.setAuthTag(tag);
let out; try { out = gunzipSync(Buffer.concat([d.update(b.subarray(49)), d.final()])); } catch { console.error('Clé incorrecte ou fichier abîmé.'); process.exit(1); }
const dst = f.replace(/\.bin$/, '') + '.json'; fs.writeFileSync(dst, out);
const j = JSON.parse(out); console.log(`OK : ${dst} (sauvegarde du ${j.at}) · ` + Object.entries(j.tables).map(([k, v]) => `${k} : ${Array.isArray(v) ? v.length : 'erreur'}`).join(', '));
