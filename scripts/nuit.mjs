// Relevé de nuit du Classeur TCG (lancé chaque nuit par GitHub Actions).
// 1. Met à jour les listes de cartes Riftbound (RiftHunt) et One Piece (PokéWallet) dans data/.
// 2. Relève les prix Cardmarket des cartes possédées ou souhaitées et des boosters,
//    puis enregistre la valeur du jour dans le gist de la collection.
// Prix One Piece : guide public de Cardmarket ; PokéWallet (facultatif) ne sert plus qu'en secours et pour les images.
// Secrets : GIST_TOKEN (jeton GitHub, droit « gist »), POKEWALLET_KEY (facultatif, pour One Piece), VALOTCG_KEY (facultatif, prix Naruto).
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.env.DATA_DIR || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'data');
const GIST_TOKEN = process.env.GIST_TOKEN || '';
const PW_KEY = process.env.POKEWALLET_KEY || '';
// comptes de l'appli (Supabase) : clé secrète du projet, jamais dans le code
const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SB_SVC = process.env.SUPABASE_SERVICE_KEY || '';
const FN = 'classeur-tcg.json';
const UA = 'ClasseurTCG/1.0 (collection personnelle; github.com/Arroye/TCG-Perso)';
const log = (...a) => console.log(...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ymd = (d = new Date()) => d.toISOString().slice(0, 10);
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const num = v => { const n = typeof v === 'string' ? parseFloat(v) : v; return typeof n === 'number' && isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };
const first = (...v) => { for (const x of v) { const n = num(x); if (n != null) return n; } return null; };
const report = [];

async function getJSON(url, headers = {}, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json', ...headers } });
    if (r.status === 429 || r.status >= 500) { await sleep(2000 * (i + 1)); continue; }
    if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
    return r.json();
  }
  throw new Error(`échec répété ${url}`);
}
async function readJSON(f, d) { try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return d; } }
async function writeJSON(f, v) { await fs.mkdir(path.dirname(f), { recursive: true }); await fs.writeFile(f, JSON.stringify(v)); }
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k], k); } catch (e) { log('  !', e.message); } } })); }
const listOf = j => Array.isArray(j) ? j : (j?.data || j?.cards || j?.sets || j?.results || []);

/* ---------- collections des comptes (Supabase) ---------- */
async function sb(p, opt = {}) {
  const auth = SB_SVC.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + SB_SVC };
  const r = await fetch(`${SB_URL}/rest/v1/${p}`, { ...opt, headers: { apikey: SB_SVC, ...auth, 'Content-Type': 'application/json', Prefer: 'return=minimal', ...(opt.headers || {}) } });
  if (!r.ok) throw new Error(`Supabase ${r.status} ${(await r.text()).slice(0, 160)}`);
  return r.status === 204 || r.headers.get('content-length') === '0' ? null : r.json();
}
const sbRows = () => sb('collections?select=user_id,data', { headers: { Prefer: '' } });
const sbOne = async id => (await sb(`collections?select=data&user_id=eq.${id}`, { headers: { Prefer: '' } }))?.[0]?.data || null;

/* ---------- gist de la collection ---------- */
const GH = 'https://api.github.com';
async function gh(p, opt = {}) {
  const r = await fetch(GH + p, { ...opt, headers: { Authorization: 'Bearer ' + GIST_TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': UA, ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } });
  if (!r.ok) throw new Error(`GitHub ${r.status} ${p}`);
  return r.json();
}
async function loadGist() {
  if (!GIST_TOKEN) return null;
  for (let p = 1; p <= 5; p++) {
    const l = await gh(`/gists?per_page=100&page=${p}`);
    const g = l.find(x => x.files && x.files[FN]);
    if (g) {
      const full = await gh('/gists/' + g.id), f = full.files[FN];
      const txt = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
      return { id: g.id, S: JSON.parse(txt) };
    }
    if (l.length < 100) break;
  }
  return null;
}

/* ---------- Riftbound : RiftHunt (gratuit, sans clé) ---------- */
const RH = 'https://api.rifthunt.com';
// noms des extensions en version française (la galerie officielle et RiftHunt ne donnent que l'anglais)
const RBEN = { ogn: 'Origins', sfd: 'Spiritforged', unl: 'Unleashed', ven: 'Vendetta', rad: 'Radiance', ogs: 'Proving Grounds' };
const RBFR = { ogn: 'Origines', sfd: 'Armes Spirituelles', unl: 'Déchaînement', ven: 'Vendetta', rad: 'Radiance', ogs: 'Premiers Pas' };
function rhCard(c, set) {
  const im = c.images || c.image_uris || {};
  const cm = c.cardmarket_prices || c.cardmarket || {};
  const cmN = cm.normal || cm.nonfoil || cm;
  const cmF = cm.foil || null;
  const fin = c.finishes || [];
  const lid = String(c.collector_number ?? c.number ?? c.num ?? '');
  return {
    id: 'riftbound:' + (c.printing_id || c.id || `${set}-${lid}`),
    lid, name: c.name || '?',
    img: im.normal || im.large || im.small || '',
    rar: c.rarity ? c.rarity[0].toUpperCase() + c.rarity.slice(1) : '',
    cat: c.type || '',
    pn: first(cmN?.trend, cmN?.eur, cmN?.avg, cmN?.low, cm.eur),
    pf: first(cmF?.trend, cmF?.eur, cmF?.avg, cmF?.low, cm.eur_foil),
    foil: fin.length ? fin.some(f => /foil/i.test(f)) : true,
    nonfoil: fin.length ? fin.some(f => !/foil/i.test(f)) : true,
    x: rbText(c)
  };
}
/* texte de jeu Riftbound (fiche « jeu » des decks) : on prend ce que la source donne, sous ses différents noms */
function rbText(c) {
  const t = v => v == null ? '' : String(Array.isArray(v) ? v.join(', ') : v).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const x = { cost: t(c.energy ?? c.cost ?? c.mana_cost), pow: t(c.might ?? c.power), dom: t(c.domains ?? c.domain ?? c.colors), tags: t(c.tags ?? c.subtypes ?? c.supertypes), eff: t(c.oracle_text ?? c.rules_text ?? c.text ?? c.effect ?? c.description) };
  for (const k of Object.keys(x)) if (!x[k]) delete x[k];
  return Object.keys(x).length ? x : undefined;
}
async function riftbound() {
  const dir = path.join(ROOT, 'riftbound');
  const sets = listOf(await getJSON(RH + '/sets'));
  const out = [];
  for (const s of sets) {
    const code = String(s.code || s.set_code || s.id || '').toLowerCase();
    if (!code) continue;
    let url = s.search_uri || `${RH}/cards/search?q=${encodeURIComponent('set:' + code)}&unique=prints`;
    const cards = [];
    let total = 0;
    try {
      for (let p = 0; url && p < 20; p++) {
        const j = await getJSON(url);
        if (!p) total = +j.total_cards || 0;
        listOf(j).forEach(c => cards.push(rhCard(c, code)));
        url = j.has_more && j.next_page ? new URL(j.next_page, RH).href : null;
        await sleep(300);
      }
    } catch (e) { if (!/404/.test(e.message)) log('  ! Riftbound', code, e.message); }
    if (!cards.length) continue;
    // une page manquée (limite de requêtes) ne doit pas effacer la moitié de l'extension : on garde le fichier précédent
    if (total && cards.length < total) {
      const old = await readJSON(path.join(dir, code + '.json'), null);
      log('  ! Riftbound', code, `${cards.length}/${total} cartes reçues`);
      if (old?.cards?.length > cards.length) { const art = old.cards.find(c => /showcase|epic/i.test(c.rar) && c.img) || old.cards.find(c => c.img); out.push({ id: code, name: RBFR[code] || s.name, date: s.released_at || s.release_date || '', total: old.cards.length, art: art?.img || '' }); continue; }
    }
    cards.sort((a, b) => a.lid.localeCompare(b.lid, 'fr', { numeric: true }));
    const art = cards.find(c => /showcase|epic/i.test(c.rar) && c.img) || cards.find(c => c.img);
    await writeJSON(path.join(dir, code + '.json'), { id: code, tcg: 'riftbound', name: RBFR[code] || s.name, updated: ymd(), cards });
    out.push({ id: code, name: RBFR[code] || s.name, date: s.released_at || s.release_date || '', total: cards.length, art: art?.img || '' });
  }
  out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  await writeJSON(path.join(dir, 'sets.json'), { updated: ymd(), source: 'RiftHunt', sets: out });
  report.push(`Riftbound : ${out.length} extensions, ${out.reduce((a, s) => a + s.total, 0)} cartes`);
  try { const one = listOf(await getJSON(`${RH}/cards/search?q=${encodeURIComponent('set:' + (out[0]?.id || 'ogn'))}&unique=prints`))[0]; report.push('Riftbound · champs source : ' + Object.keys(one || {}).join(',').slice(0, 400)); } catch (e) {}
}


/* ---------- Riftbound : galerie officielle (noms FR des extensions, extensions absentes de RiftHunt, images) ---------- */
async function riftOfficial() {
  const dir = path.join(ROOT, 'riftbound');
  const html = await getText('https://playriftbound.com/fr-fr/card-gallery/');
  const m = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html);
  if (!m) throw new Error('galerie illisible');
  const d = JSON.parse(m[1]);
  let items = null, sets = null;
  const walk = o => { if (!o || typeof o !== 'object' || (items && sets)) return; if (Array.isArray(o)) { if (!items && o.length > 200 && o[0]?.set?.value?.id && o[0]?.cardImage) items = o; o.forEach(walk); return; } if (!sets && Array.isArray(o.sets?.items)) sets = o.sets.items; for (const k in o) walk(o[k]); };
  walk(d);
  if (!items) throw new Error('aucune carte dans la galerie');
  const idx = await readJSON(path.join(dir, 'sets.json'), { sets: [] });
  const by = {};
  for (const c of items) (by[c.set.value.id.toLowerCase()] ||= []).push(c);
  const lidOf = c => { const x = String(c.id || '').split('-')[1] || String(c.collectorNumber || ''); const m = /^(\d+)(\D*)$/.exec(x); return m ? m[1].padStart(3, '0') + m[2] : x.charAt(0).toUpperCase() + x.slice(1); };
  const img = c => c.cardImage?.url ? c.cardImage.url.replace(/\?.*$/, '') + '?w=480&fm=webp' : '';
  let added = 0, filled = 0, renamed = 0;
  for (const [code, list] of Object.entries(by)) {
    const fr = RBFR[code] || list[0].set.value.label || sets?.find(x => x.id.toLowerCase() === code)?.name || code.toUpperCase();
    const meta = idx.sets.find(x => x.id === code);
    if (meta) {
      const f = path.join(dir, code + '.json'), j = await readJSON(f, null);
      if (!j) continue;
      // visuels officiels (meilleure qualité que RiftHunt) ; la galerie ne publie pour l'instant que la version anglaise des cartes
      const m2 = {}, mn = {}; for (const c of list) { const k = lidOf(c); m2[k] ||= img(c); if (c.name) mn[k] ||= c.name; }
      for (const c of j.cards) {
        const k = c.lid, base = String(k).replace(/-\d+$/, '');
        const im = m2[k] || m2[base], nm = mn[k] || mn[base];
        if (im && c.img !== im) { c.img = im; filled++; }
        // noms : la galerie ne donne que le nom court du champion (sans son titre) ; on garde le nom complet de RiftHunt en attendant les noms français
        void nm;
      }
      j.name = meta.name = fr;
      if (!meta.art) meta.art = j.cards.find(c => c.img)?.img || '';
      await writeJSON(f, j);
    } else {
      const seen = new Set();
      const cards = list.map(c => { let lid = lidOf(c), k = lid, i = 2; while (seen.has(k)) k = lid + '-' + i++; seen.add(k); return { id: 'riftbound:' + c.id, lid: k, name: c.name, img: img(c), rar: c.rarity?.value?.label || '', cat: String(c.cardType?.type?.[0]?.label || '').replace(/\s*\(.*\)$/, ''), pn: null, pf: null }; });
      cards.sort((a, b) => a.lid.localeCompare(b.lid, 'fr', { numeric: true }));
      await writeJSON(path.join(dir, code + '.json'), { id: code, tcg: 'riftbound', name: fr, updated: ymd(), cards });
      idx.sets.push({ id: code, name: fr, date: '', total: cards.length, art: cards.find(c => c.img)?.img || '' });
      added++;
    }
  }
  idx.sets.sort((a, b) => String(b.date || '9999').localeCompare(String(a.date || '9999')));
  idx.source = 'RiftHunt + galerie officielle';
  await writeJSON(path.join(dir, 'sets.json'), idx);
  report.push(`Riftbound (galerie officielle) : ${items.length} cartes lues, ${added} extension(s) ajoutée(s), ${filled} visuel(s) officiels`);
}

/* ---------- Naruto Mythos : galerie officielle (flux JSON public, images FR) ---------- */
const NARUTO = 'https://services.agenziamarketingcarpi.it/proxy/naruto/proxy.php?lang=fr';
const NRAR = { C: 'Commune', UC: 'Peu commune', R: 'Rare', RA: 'Rare Art', S: 'Secret', SV: 'Secret V', M: 'Mythos', L: 'Legendary', Mission: 'Mission', CHIBI: 'Chibi', POP: 'Pop', Shinobi: 'Shinobi', SP: 'Spéciale' };
const NORD = ['C', 'UC', 'R', 'S', 'RA', 'SV', 'M', 'SP', 'Shinobi', 'CHIBI', 'POP', 'L', 'Mission'];
const NSETS = [{ re: /set 1/i, id: 'KSH', name: 'Konoha Shidō', date: '2025' }, { re: /set 2/i, id: 'SHS', name: 'Shinobi Shiren', date: '2026' }];
async function naruto(owned) {
  const dir = path.join(ROOT, 'naruto');
  const j = await getJSON(NARUTO);
  const all = (Array.isArray(j) ? j : [j]).flatMap(x => x.Cards || []);
  if (all.length < 100) throw new Error('flux incomplet (' + all.length + ')');
  const old = await readJSON(path.join(dir, 'sets.json'), { sets: [] });
  const out = [];
  for (const S of NSETS) {
    const prev = await readJSON(path.join(dir, S.id + '.json'), { cards: [] });
    // 1re édition + promos ; la 2de édition reprend les mêmes cartes
    const src = all.filter(c => S.re.test(c.Set || '') && c.Edition !== '2nd edition');
    const cards = [], seen = new Set();
    for (const c of src) {
      const raw = String(c.ID || '').split('/')[0].replace(/\s+/g, '');
      const ms = /^MSS?0?(\d+)$/i.exec(raw);
      const n = ms ? 'M' + ms[1].padStart(2, '0') : raw.padStart(3, '0');
      const r = c.Rarity || '';
      let lid = ms || ['C', 'UC', 'R', 'S'].includes(r) ? n : n + '-' + r;
      if (!c.Edition) lid += '-P';
      let k = lid, i = 2; while (seen.has(k)) k = lid + '-' + i++;
      seen.add(k);
      const nm = [c.Title, c.Version].filter(Boolean).join(' – ');
      const nt = v => v == null ? '' : String(Array.isArray(v) ? v.join(', ') : v).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const nx = { cost: nt(c.Chakra ?? c.Cost ?? c.ChakraCost), pow: nt(c.Power ?? c.Strength), kw: nt([c.Keyword1, c.Keyword2].filter(Boolean).join(', ') || c.Keywords), eff: nt(c.Effect ?? c.Text ?? c.Ability ?? c.Description) }; for (const q of Object.keys(nx)) if (!nx[q]) delete nx[q];
      cards.push({ id: `naruto:${S.id}-${k}`, lid: k, name: nm, img: c.Image || '', rar: NRAR[r] || r, cat: c.CardType === 'Mission' || ms ? 'Mission' : (c.Group || ''), pn: null, pf: null, _o: NORD.indexOf(r), ...(Object.keys(nx).length ? { x: nx } : {}) });
    }
    for (const c of cards) { const o = (prev.cards || []).find(x => x.id === c.id); if (o) Object.assign(c, { pn: o.pn ?? null, pf: o.pf ?? null, ...(o.vt ? { vt: o.vt, vs: o.vs } : {}) }); }
    if (!cards.length) continue;
    cards.sort((a, b) => (a.lid.startsWith('M') - b.lid.startsWith('M')) || (parseInt(a.lid) || 0) - (parseInt(b.lid) || 0) || (a._o - b._o) || a.lid.localeCompare(b.lid, 'fr', { numeric: true }));
    cards.forEach(c => delete c._o);
    // fiches déjà possédées dont l'identifiant n'existe plus : on les garde telles quelles
    const ids = new Set(cards.map(c => c.id));
    for (const c of prev.cards || []) if (!ids.has(c.id) && owned.has(c.id)) cards.push(c);
    const art = cards.find(c => /Legendary|Secret V/.test(c.rar) && c.img) || cards.find(c => c.img);
    await writeJSON(path.join(dir, S.id + '.json'), { id: S.id, tcg: 'naruto', name: S.name, updated: ymd(), cards });
    out.push({ id: S.id, name: S.name, date: old.sets.find(x => x.id === S.id)?.date || S.date, total: cards.length, art: art?.img || '' });
  }
  out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  await writeJSON(path.join(dir, 'sets.json'), { updated: ymd(), source: 'galerie officielle Naruto Mythos', sets: out });
  report.push(`Naruto : ${out.map(s => s.id + ' ' + s.total).join(', ')} cartes · champs source : ${Object.keys(all[0] || {}).join(',').slice(0, 300)}`);
}

/* ---------- Naruto Mythos : prix ValoTCG (clé gratuite « Sandbox » : 500 crédits par mois, 1 crédit par prix) ----------
   Seules les cartes possédées ou souhaitées sont relevées, quelques-unes par nuit, les plus anciennes d'abord.
   La correspondance carte ↔ fiche ValoTCG est gardée dans data/naruto/valotcg.json et refaite chaque mois. */
const VALO = 'https://api.valotcg.com/data/v1', VALO_KEY = process.env.VALOTCG_KEY || '';
const VALO_NIGHT = +(process.env.VALOTCG_PAR_NUIT || 12);
let VALO_USED = 0;
const valo = async (p, opt = {}) => {
  const r = await fetch(VALO + p, { ...opt, headers: { Authorization: 'Bearer ' + VALO_KEY, Accept: 'application/json', 'User-Agent': UA, ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } });
  VALO_USED++;
  if (!r.ok) throw new Error(`ValoTCG ${r.status} ${(await r.text()).slice(0, 160)}`);
  return r.json();
};
const vItems = j => Array.isArray(j) ? j : (j?.items || j?.data || j?.results || []);
async function valoAll(p) { const out = []; let cur = '', n = 0; do { const j = await valo(p + (p.includes('?') ? '&' : '?') + 'page_size=100' + (cur ? '&cursor=' + encodeURIComponent(cur) : '')); out.push(...vItems(j)); cur = j?.next_cursor || j?.cursor?.next || j?.next || ''; } while (cur && ++n < 15); return out; }
const vNum = x => parseInt(String(x ?? '').replace(/^\D+/, ''), 10);
const vRar = x => norm(x).replace(/\s+/g, '');
function valoPrice(j) {
  const L = vItems(j?.prices ?? j).flatMap(x => Array.isArray(x?.quotes) ? x.quotes.map(q => ({ source: x.source, ...q })) : [x]);
  const pick = [];
  for (const x of L) {
    if (!x || x.status === 'missing') continue;
    const a = first(x.amount_eur, x.amount, x.price, x.value, x.trend, x.avg, x.market, x.mid, x.median);
    if (a == null) continue;
    const cur = x.amount_eur != null ? 'EUR' : String(x.currency || 'EUR').toUpperCase(), eur = cur === 'EUR' ? a : cur === 'USD' ? Math.round(a * 86) / 100 : null;
    if (eur == null) continue;
    const src = String(x.source || '').toLowerCase(), rank = /cardmarket/.test(src) ? 0 : cur === 'EUR' ? 1 : 2;
    pick.push({ eur, rank, src: src || 'valotcg' });
  }
  pick.sort((a, b) => a.rank - b.rank);
  const v = first(j?.valotcg_price?.amount, j?.valotcg_price);
  return pick[0] || (v != null ? { eur: v, src: 'valotcg' } : null);
}
async function narutoPrices(wanted) {
  if (!VALO_KEY) { report.push('Naruto · prix : secret VALOTCG_KEY absent'); return; }
  const dir = path.join(ROOT, 'naruto'), mf = path.join(dir, 'valotcg.json');
  const M = await readJSON(mf, { at: '', map: {} });
  const sets = {}; for (const f of ['KSH', 'SHS']) sets[f] = await readJSON(path.join(dir, f + '.json'), null);
  const cards = Object.values(sets).filter(Boolean).flatMap(v => v.cards.map(c => ({ c, v })));
  const need = cards.filter(x => wanted.has(x.c.id));
  // correspondance, carte par carte (la clé gratuite ne lit que 250 cartes différentes par mois :
  // on ne cherche que les cartes suivies, par numéro dans leur édition)
  const todoMap = need.filter(x => !(x.c.id in M.map) || (M.map[x.c.id] === null && Date.now() - Date.parse(M.at || 0) > 30 * 864e5));
  if (todoMap.length) {
    if (!M.eds?.length || Date.now() - Date.parse(M.edAt || 0) > 30 * 864e5) {
      M.eds = (await valoAll('/editions?game=naruto_mythos&language=fr')).map(e => ({ id: e.edition_id ?? e.id, name: e.name, code: e.code, series: e.series }));
      M.edAt = new Date().toISOString();
    }
    const eds = M.eds;
    let ok = 0;
    for (const { c, v } of todoMap) {
      const promo = /-P(-\d+)?$/.test(c.lid), ser = eds.filter(e => norm(e.series || e.name).startsWith(norm(v.name)));
      const ed = ser.find(e => promo ? /promo/i.test(e.name) : /1/.test(e.name.slice(v.name.length)) && !/promo/i.test(e.name)) || ser.find(e => !/promo|2/i.test(e.name.slice(v.name.length)));
      if (!ed) { M.map[c.id] = null; continue; }
      const n = /^M/.test(c.lid) ? null : vNum(c.lid);
      try {
        const L = vItems(await valo(`/cards?game=naruto_mythos&language=fr&edition_id=${ed.id}&page_size=20&q=${encodeURIComponent(n != null ? String(n).padStart(3, '0') : c.name.split(' – ')[0])}`));
        if (process.env.DEBUG_OP && !ok) log('ValoTCG cartes :', JSON.stringify(L.slice(0, 3)).slice(0, 1200));
        let cand = L.filter(x => n != null ? vNum(x.number) === n : norm(x.name) === norm(c.name));
        if (cand.length > 1) { const r = cand.filter(x => vRar(x.rarity) === vRar(c.rar)); if (r.length) cand = r; }
        if (cand.length > 1 && c.name) { const r = cand.filter(x => norm(x.name) === norm(c.name)); if (r.length) cand = r; }
        M.map[c.id] = cand.length === 1 ? String(cand[0].card_id ?? cand[0].id) : null;
        if (M.map[c.id]) ok++;
      } catch (e) { log('  ! ValoTCG', c.id, e.message); if (/ 40[13] | 429 /.test(e.message)) break; }
    }
    M.at = new Date().toISOString();
    await writeJSON(mf, M);
    report.push(`Naruto · correspondance ValoTCG : ${ok} carte(s) trouvée(s) sur ${todoMap.length} cherchée(s)`);
  }
  // prix : les cartes voulues jamais relevées d'abord, puis les plus anciennes
  const todo = need.filter(x => M.map[x.c.id]).sort((a, b) => String(a.c.vt || '').localeCompare(String(b.c.vt || ''))).slice(0, VALO_NIGHT);
  let ok = 0;
  for (const { c } of todo) {
    try {
      const j = await valo(`/cards/${encodeURIComponent(M.map[c.id])}/prices`);
      if (process.env.DEBUG_OP) log('ValoTCG', c.id, 'sources :', JSON.stringify(vItems(j.prices).map(x => [x.source, x.metric, x.status, x.amount_eur ?? x.amount, x.currency])));
      let p = valoPrice(j);
      if (!p) { // pas de cote directe : estimation ValoTCG (ventes eBay)
        const z = await valo(`/analysis/cards/${encodeURIComponent(M.map[c.id])}/summary`).catch(e => (log('  ! ValoTCG résumé', e.message), null));
        if (process.env.DEBUG_OP) log('ValoTCG résumé :', JSON.stringify(z).slice(0, 900));
        p = valoPrice(z);
      }
      c.vt = ymd();
      if (p) { c.pn = p.eur; c.vs = p.src; ok++; }
    } catch (e) { log('  ! ValoTCG', c.id, e.message); if (/ 40[13] | 429 /.test(e.message)) break; }
  }
  for (const v of Object.values(sets)) if (v) await writeJSON(path.join(dir, v.id + '.json'), v);
  const left = need.filter(x => M.map[x.c.id] && !x.c.vt).length;
  report.push(`Naruto · prix ValoTCG : ${ok} relevés sur ${todo.length} cette nuit (${need.length} cartes suivies${left ? ', ' + left + ' jamais relevées' : ''}) · ${VALO_USED} crédits`);
}

/* ---------- One Piece : PokéWallet (clé gratuite, 100 requêtes par heure) ---------- */
const PW = 'https://api.pokewallet.io/op';
const opImg = n => n ? `https://en.onepiece-cardgame.com/images/cardlist/card/${encodeURIComponent(n)}.png` : '';
function pwPrice(cm, foil) {
  const P = Array.isArray(cm?.prices) ? cm.prices : [];
  const p = P.find(x => foil ? /foil|holo/i.test(x.variant_type || '') : !/foil|holo/i.test(x.variant_type || '')) || P[0];
  return p ? first(p.trend, p.avg, p.avg7, p.avg30, p.low) : null;
}
let PW_LEFT = 90; // PokéWallet gratuit : 100 requêtes par heure, on en garde une marge

/* ---------- One Piece : cartes DON!! (absentes du site officiel) via PokéWallet ----------
   La liste de chaque extension est relue toutes les deux semaines, les images arrivent par lots (100 requêtes par heure
   au plus) ; tout est gardé dans data/onepiece/don.json puis remis en fin de classeur après chaque relevé du site officiel. */
let USD_EUR = null;
async function usdEur() { if (USD_EUR) return USD_EUR; try { USD_EUR = (await getJSON('https://api.frankfurter.app/latest?from=USD&to=EUR')).rates.EUR; } catch { USD_EUR = 0.92; } return USD_EUR; }
const donName = n => { const p = [...String(n).matchAll(/\(([^)]+)\)/g)].map(m => m[1].replace(/^Gold$/i, 'dorée').replace(/^Textured$/i, 'texturée').replace(/^Alternate Art$/i, 'illustration alternative')); return 'DON!!' + (p.length ? ' (' + p.join(', ') + ')' : ''); };
async function opDon() {
  const dir = path.join(ROOT, 'onepiece'), f = path.join(dir, 'don.json'), D = await readJSON(f, { sets: {}, cards: {} });
  const ours = (await readJSON(path.join(dir, 'sets.json'), { sets: [] })).sets, map = {};
  for (const s of ours) for (const part of s.id === 'PROMO' ? ['OP-PR'] : s.id.split(/(?<=\d)-(?=[A-Z])/)) map[part.replace(/^OP-?(\d+)$/, 'OP$1').replace(/^(EB|PRB|ST)-?(\d+)$/, '$1-$2')] = s.id;
  const rate = await usdEur(), H = { 'X-API-Key': PW_KEY }, old = Date.now() - 14 * 864e5;
  let nS = 0, nI = 0;
  if (PW_KEY) {
    // listes : les extensions jamais lues d'abord, puis les plus anciennes
    for (const code of Object.keys(map).sort((a, b) => (D.sets[a]?.at || 0) - (D.sets[b]?.at || 0))) {
      const stale = (D.sets[code]?.at || 0) <= old || Object.values(D.cards).some(c => c.set === map[code] && c.sub === undefined);
      if (!stale || PW_LEFT < 40) continue;
      const got = []; let page = 1, total = 0, ok = true;
      do {
        try { const j = await getJSON(`${PW}/sets/${encodeURIComponent(code)}?page=${page}&limit=100`, H); PW_LEFT--; total = j.total || 0; got.push(...listOf(j)); }
        catch (e) { log('  ! DON', code, e.message); ok = false; break; }
      } while (page++ * 100 < total && PW_LEFT > 30);
      if (!ok || got.length < total) continue;
      for (const c of got.filter(c => /don/i.test(c.card_type || c.rarity || ''))) {
        const id = 'onepiece:DON-' + String(c.id).slice(-10), o = D.cards[id] || {};
        const usd = c.tcgplayer?.prices?.market_price ?? c.tcgplayer?.prices?.mid_price ?? null;
        const sub = /foil/i.test(c.sub_type_name || '') ? 'brillante' : '';
        D.cards[id] = { ...o, id, pw: c.id, set: map[code], sub, name: donName(c.name).replace(/\)$/, sub ? ', ' + sub + ')' : ')'), en: c.name, pn: usd != null ? Math.round(usd * rate * 100) / 100 : o.pn ?? null };
      }
      D.sets[code] = { at: Date.now(), n: got.length }; nS++;
    }
    // images : quelques-unes par nuit
    for (const c of Object.values(D.cards).filter(c => !c.img)) {
      if (PW_LEFT < 25) break;
      for (const u of [`${PW}/images/${encodeURIComponent(c.pw)}`, `https://api.pokewallet.io/images/${encodeURIComponent(c.pw)}`]) {
        const r = await fetch(u, { headers: { ...H, 'User-Agent': UA } }).catch(() => null); PW_LEFT--;
        const ct = r?.headers.get('content-type') || '';
        if (!r?.ok || !ct.startsWith('image/')) continue;
        const file = c.id.slice(9) + (ct.includes('png') ? '.png' : ct.includes('jpeg') ? '.jpg' : '.webp');
        await fs.mkdir(IMGDIR, { recursive: true }); await fs.writeFile(path.join(IMGDIR, file), Buffer.from(await r.arrayBuffer()));
        c.img = 'img/onepiece/' + file; nI++; break;
      }
      await sleep(200);
    }
    await writeJSON(f, D);
  }
  // en fin de classeur de chaque extension
  const by = {}; for (const c of Object.values(D.cards)) if (c.set) (by[c.set] ||= []).push(c);
  for (const s of ours) {
    const sf = path.join(dir, s.id + '.json'), j = await readJSON(sf, null); if (!j?.cards) continue;
    const keep = j.cards.filter(c => !String(c.id).startsWith('onepiece:DON-')), add = (by[s.id] || []).sort((a, b) => a.name.localeCompare(b.name, 'fr') || a.id.localeCompare(b.id));
    j.cards = [...keep, ...add.map(c => ({ id: c.id, lid: 'DON!!', name: c.name, img: c.img || '', rar: 'DON!!', cat: 'DON!!', pn: c.pn ?? null, pf: null }))];
    await writeJSON(sf, j);
  }
  const all = Object.values(D.cards);
  // tout est là (listes à jour et images) : le rattrapage horaire peut s'arrêter
  const left = Object.keys(map).filter(c => !D.sets[c]).length + all.filter(c => !c.img).length;
  if (PW_KEY) await fs.writeFile(path.join(dir, 'don-left.txt'), String(left));
  report.push(`One Piece · DON!! : ${all.length} cartes (${all.filter(c => c.img).length} avec image ; +${nI} images, ${nS} listes relues cette nuit)`);
}

/* ---------- empreinte visuelle de chaque carte pour le scan (One Piece, Naruto, Riftbound) ----------
   Carte réduite à 64×88 puis moyennée en 8×11 cases, en couleur (264 valeurs) ; l'appli fait le même calcul sur la photo
   recadrée et cherche l'empreinte la plus proche. Calcul identique côté appli (js/vues.js, visBox). */
function visBox(px, ch) {
  const v = new Uint8Array(264);
  for (let gy = 0; gy < 11; gy++) for (let gx = 0; gx < 8; gx++) {
    const s = [0, 0, 0];
    for (let y = 0; y < 8; y++) for (let i = 0; i < 8; i++) { const p = ((gy * 8 + y) * 64 + gx * 8 + i) * ch; s[0] += px[p]; s[1] += px[p + 1]; s[2] += px[p + 2]; }
    for (let c = 0; c < 3; c++) v[c * 88 + gy * 8 + gx] = Math.round(s[c] / 64);
  }
  return v;
}
async function opVis(max = 1500, game = 'onepiece', label = 'One Piece') {
  const sharp = (await import('sharp').catch(() => null))?.default; if (!sharp) { report.push(`Empreintes ${label} : sharp absent`); return; }
  const dir = path.join(ROOT, game), vf = path.join(dir, 'vis.json'), sf = path.join(dir, 'vis-src.json');
  const V = await readJSON(vf, { w: 8, h: 11, d: {} }), SRC = await readJSON(sf, {});
  const ours = (await readJSON(path.join(dir, 'sets.json'), { sets: [] })).sets, todo = [], live = new Set();
  for (const s of ours) { const j = await readJSON(path.join(dir, s.id + '.json'), null); for (const c of j?.cards || []) { live.add(c.id); if (c.img && SRC[c.id] !== c.img) todo.push(c); } }
  for (const id of Object.keys(V.d)) if (!live.has(id)) { delete V.d[id]; delete SRC[id]; }
  let n = 0, ko = 0;
  await pool(todo.slice(0, max), 6, async c => {
    try {
      const buf = /^img\//.test(c.img) ? await fs.readFile(path.resolve(ROOT, '..', c.img))
        : Buffer.from(await (await fetch(c.img, { headers: { 'User-Agent': UA } }).then(r => { if (!r.ok) throw new Error(r.status); return r; })).arrayBuffer());
      const px = await sharp(buf).removeAlpha().resize(64, 88, { fit: 'fill' }).raw().toBuffer();
      V.d[c.id] = Buffer.from(visBox(px, 3)).toString('base64'); SRC[c.id] = c.img; n++;
    } catch (e) { ko++; }
  });
  await writeJSON(vf, V); await writeJSON(sf, SRC);
  report.push(`Empreintes ${label} : ${Object.keys(V.d).length} cartes (+${n} cette nuit${ko ? `, ${ko} images injoignables` : ''}${todo.length > max ? `, ${todo.length - max} restantes` : ''})`);
}

/* ---------- Pokémon : empreintes visuelles de toutes les cartes françaises (images TCGdex, anglaises à défaut) ----------
   Même empreinte 8×11 en couleur que les autres jeux, mais chaque valeur est réduite à 4 bits (2 par octet)
   pour que le fichier reste léger malgré les ~20 000 cartes. Calcul progressif : seules les cartes nouvelles sont traitées. */
async function pkVis(max = 4000) {
  const sharp = (await import('sharp').catch(() => null))?.default; if (!sharp) { report.push('Empreintes Pokémon : sharp absent'); return; }
  const dir = path.join(ROOT, 'pokemon'); await fs.mkdir(dir, { recursive: true });
  const vf = path.join(dir, 'vis.json'), sf = path.join(dir, 'vis-src.json');
  const V = await readJSON(vf, { w: 8, h: 11, q: 4, d: {} }), SRC = await readJSON(sf, {});
  const [fr, en] = await Promise.all(['fr', 'en'].map(l => getJSON(`https://api.tcgdex.net/v2/${l}/cards`).catch(() => [])));
  if (!fr.length) { report.push('Empreintes Pokémon : liste TCGdex injoignable'); return; }
  const enImg = new Map(en.filter(c => c.image).map(c => [c.id, c.image]));
  const live = new Set(), todo = [];
  for (const c of fr) { const img = c.image || enImg.get(c.id); if (!img) continue; live.add(c.id); if (SRC[c.id] !== img) todo.push({ id: c.id, img }); }
  for (const id of Object.keys(V.d)) if (!live.has(id)) { delete V.d[id]; delete SRC[id]; }
  let n = 0, ko = 0;
  await pool(todo.slice(0, max), 10, async c => {
    try {
      const buf = Buffer.from(await (await fetch(c.img + '/low.png', { headers: { 'User-Agent': UA } }).then(r => { if (!r.ok) throw new Error(r.status); return r; })).arrayBuffer());
      const px = await sharp(buf).removeAlpha().resize(64, 88, { fit: 'fill' }).raw().toBuffer(), v = visBox(px, 3), b = Buffer.alloc(132);
      for (let k = 0; k < 132; k++) b[k] = (Math.min(15, v[2 * k] >> 4) << 4) | Math.min(15, v[2 * k + 1] >> 4);
      V.d[c.id] = b.toString('base64'); SRC[c.id] = c.img; n++;
    } catch (e) { ko++; }
  });
  V.q = 4; await writeJSON(vf, V); await writeJSON(sf, SRC);
  report.push(`Empreintes Pokémon : ${Object.keys(V.d).length} cartes (+${n} cette nuit${ko ? `, ${ko} images injoignables` : ''}${todo.length > max ? `, ${todo.length - max} restantes` : ''})`);
}

/* ---------- One Piece : guide des prix public de Cardmarket (gratuit, sans clé, mis à jour chaque nuit) ----------
   Fichiers du jeu 18 : liste des produits (le nom contient le numéro, ex. « Roronoa Zoro (OP01-001) »), prix et produits scellés.
   Cardmarket range à part les éditions asiatiques (« Non-English ») : on les écarte. Dans l'extension de la carte,
   les produits d'un même numéro sont dans l'ordre de sortie : normale, puis parallèles 1, 2… comme sur le site officiel. */
const CMS = 'https://downloads.s3.cardmarket.com/productCatalog/';
/* prix d'un booster à l'unité à partir du guide Cardmarket.
   1. jamais sous l'offre la moins chère du moment (sauf si elle dépasse la tendance de moitié : annonce isolée hors de prix) ;
   2. si le prix tombe sous la moitié du prix d'un booster acheté en boîte (boîte ÷ nombre de boosters), la tendance
      n'est pas fiable (trop peu de ventes, annonces douteuses) : on prend le prix en boîte. Exemple OP-18 : tendance
      2,06 €, boîte 134,61 € soit 5,61 € par booster, alors qu'il se vend 5,99 € en boutique. Un booster seul se vend
      d'habitude 55 à 100 % du prix en boîte : ces cas-là ne sont pas touchés. */
const PER_BOX = { 18: 24, 22: 24 };   // pas Pokémon : un vieux booster seul vaut bien moins que sa part d'une boîte scellée
function packPz(g, boxG, gid) {
  if (!g) return null;
  let t = first(g.trend, g.avg7, g.avg30, g.avg); if (t == null) return null;
  const low = num(g.low); if (low != null && t < low && low < t * 1.5) t = low;   // une seule annonce hors de prix (vieux boosters) ne compte pas
  const box = boxG ? first(boxG.trend, boxG.low) : null, per = box != null && PER_BOX[gid] ? box / PER_BOX[gid] : null;
  if (per != null && t < per / 2) t = per;
  return Math.round(t * 100) / 100;
}
// boîte d'une extension (pas le carton, pas l'édition asiatique) pour chaque booster
function boxOf(N, x) {
  const base = x.name.trim().replace(/\s+Booster(\s*\(French\))?$/i, '');
  return (N.products || []).find(b => b.idExpansion === x.idExpansion && new RegExp('^' + base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+(Booster Box|Display)' + (/\(French\)/i.test(x.name) ? '\\s*\\(French\\)' : '') + '$', 'i').test(b.name.trim()));
}

const CMPACK = {}, CMPACK_EN = {};
const OPEN = { 'PRB-01': 'The Best Booster' };   // extensions dont les cartes ne permettent pas de retrouver le booster
const opPrefix = code => { const m = /^([A-Z]+)-?(\d*)/.exec(String(code).toUpperCase()); return m ? m[1] + m[2] : ''; };
async function cmOnePiece() {
  const [P, G, N] = await Promise.all(['productList/products_singles_18.json', 'priceGuide/price_guide_18.json', 'productList/products_nonsingles_18.json'].map(f => getJSON(CMS + f)));
  const pz = {}; for (const x of G.priceGuides || []) pz[x.idProduct] = first(x.trend, x.avg7, x.avg30, x.avg);
  const asia = new Set(), west = new Set();
  for (const x of N.products || []) (/non-english|asia region|japanese|chinese/i.test(x.name) ? asia : west).add(x.idExpansion);
  const asian = e => asia.has(e) && !west.has(e);
  const by = {}, cnt = {};
  for (const x of P.products || []) {
    const m = /\(((?:[A-Z]{2,3}\d{2}|P)-\d{3})\)/.exec(x.name); if (!m || asian(x.idExpansion)) continue;
    (by[m[1]] ||= []).push({ id: x.idProduct, e: x.idExpansion, p: pz[x.idProduct] ?? null });
    const pf = opPrefix(m[1]); (cnt[pf] ||= {})[x.idExpansion] = (cnt[pf][x.idExpansion] || 0) + 1;
  }
  for (const k in by) by[k].sort((a, b) => a.id - b.id);
  const home = {}; for (const [pf, c] of Object.entries(cnt)) home[pf] = +Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
  // booster à l'unité de chaque extension (pas la boîte ni le carton)
  const gz = {}; for (const x of G.priceGuides || []) gz[x.idProduct] = x;
  for (const x of N.products || []) if (!asian(x.idExpansion) && /booster$/i.test(x.name.trim()) && pz[x.idProduct] != null) CMPACK_EN[x.name.trim()] ??= { name: x.name, pn: packPz(gz[x.idProduct], gz[boxOf(N, x)?.idProduct], 18) };
  for (const x of N.products || []) if (!asian(x.idExpansion) && /booster$/i.test(x.name.trim()) && pz[x.idProduct] != null)
    for (const [pf, e] of Object.entries(home)) if (e === x.idExpansion && !(pf in CMPACK)) CMPACK[pf] = { name: x.name, pn: packPz(gz[x.idProduct], gz[boxOf(N, x)?.idProduct], 18), dbg: [gz[x.idProduct]?.trend, gz[x.idProduct]?.low, boxOf(N, x) ? first(gz[boxOf(N, x).idProduct]?.trend, gz[boxOf(N, x).idProduct]?.low) : null] };
  const dir = path.join(ROOT, 'onepiece'); let ok = 0, tot = 0;
  for (const f of (await fs.readdir(dir)).filter(f => f.endsWith('.json') && !/^(sets|images|don|vis|vis-src)\.json$/.test(f))) {
    const j = await readJSON(path.join(dir, f), null); if (!j?.cards) continue;
    const fp = opPrefix(f.replace(/\.json$/, '') === 'PROMO' ? 'P' : f.replace(/\.json$/, ''));
    const rank = {}; // ordre des versions d'un même numéro dans ce fichier : normale puis parallèles
    for (const c of j.cards) if (!/_r\d+$/.test(c.id)) (rank[c.lid] ||= []).push(c.id);
    for (const k in rank) rank[k].sort((a, b) => (+(/_p(\d+)$/.exec(a)?.[1] || 0)) - (+(/_p(\d+)$/.exec(b)?.[1] || 0)));
    for (const c of j.cards) {
      tot++; const L = by[c.lid]; if (!L) continue;
      const base = (L.filter(x => x.e === home[opPrefix(c.lid)])[0] || L[0]);
      let hit;
      if (/_r\d+$/.test(c.id)) hit = L.find(x => x.e === home[fp]) || base; // réimpression : même illustration
      else { const H = L.filter(x => x.e === home[fp]), i = rank[c.lid].indexOf(c.id); hit = H.length ? H[i] : i === 0 ? base : null; }
      if (hit?.p != null) { c.pn = hit.p; c.cm = hit.id; ok++; }
    }
    await writeJSON(path.join(dir, f), j);
  }
  report.push(`One Piece · prix Cardmarket : ${ok} cartes sur ${tot}, ${Object.keys(CMPACK).length} boosters`);
}

/* ---------- One Piece : liste officielle française (fr.onepiece-cardgame.com) ---------- */
const OPFR = 'https://fr.onepiece-cardgame.com';
const unhtml = t => String(t || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<br[^>]*>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&apos;|&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
async function getText(url) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ' + UA + ')', 'Accept-Language': 'fr-FR,fr;q=0.9' } });
    if (r.ok) return r.text();
    if (r.status < 500 && r.status !== 429) throw new Error(`HTTP ${r.status} ${url}`);
    await sleep(3000 * (i + 1));
  }
  throw new Error('échec répété ' + url);
}
let OPX = 0;
const variantLabel = id => { const m = /_p(\d+)$/.exec(id); return m ? ` (parallèle${m[1] > 1 ? ' ' + m[1] : ''})` : /_r(\d+)$/.test(id) ? ' (réimpression)' : ''; };
async function onepiece() {
  const dir = path.join(ROOT, 'onepiece');
  const home = await getText(OPFR + '/cardlist/');
  const sel = /<select[^>]*name="series"[^>]*>([\s\S]*?)<\/select>/.exec(home)?.[1] || '';
  const series = [...sel.matchAll(/<option value="(\d+)"[^>]*>([\s\S]*?)<\/option>/g)].map(m => ({ sid: m[1], label: unhtml(m[2]) }));
  if (!series.length) throw new Error('liste des séries introuvable');
  const out = [];
  for (const [n, se] of series.entries()) {
    const code = /\[([^\]]+)\]\s*$/.exec(se.label)?.[1] || (/promo/i.test(se.label) ? 'PROMO' : 'AUTRES-' + se.sid);
    const name0 = se.label.replace(/\s*\[[^\]]+\]\s*$/, '').replace(/^(BOOSTER|EXTRA BOOSTER|PREMIUM BOOSTER|DECK [^-]*)\s*-?\s*/i, '').replace(/^-|-$/g, '').trim() || se.label;
    const name = name0 === name0.toUpperCase() ? name0.toLowerCase().replace(/(^|[\s'(/-])(\p{L})/gu, (m, p, l) => p + l.toUpperCase()).replace(/\b(De|Du|Des|La|Le|Les|Et|Sur|Au|Aux|L')\b(?!$)/g, w => w.toLowerCase()).replace(/ L'/g, " l'").replace(/^./, c => c.toUpperCase()) : name0;
    let html;
    try { html = await getText(`${OPFR}/cardlist/?search=true&series=${se.sid}`); } catch (e) { log('  ! One Piece', code, e.message); continue; }
    const cards = [];
    for (const m of html.matchAll(/<dl class="modalCol" id="([^"]+)">([\s\S]*?)<\/dl>/g)) {
      const id = m[1], b = m[2];
      const info = [...(/<div class="infoCol">([\s\S]*?)<\/div>/.exec(b)?.[1] || '').matchAll(/<span>([\s\S]*?)<\/span>/g)].map(x => unhtml(x[1]));
      const nm = unhtml(/<div class="cardName">([\s\S]*?)<\/div>/.exec(b)?.[1]);
      const src = /data-src="([^"]+)"/.exec(b)?.[1] || '';
      const fld = cls => { const h = new RegExp(`<div class="${cls}">([\\s\\S]*?)<\\/div>`).exec(b)?.[1]; if (h == null) return ''; const alt = cls === 'attribute' ? (/<i>([\s\S]*?)<\/i>/.exec(h)?.[1] || /alt="([^"]+)"/.exec(h)?.[1] || '') : ''; const v = unhtml((alt || h).replace(/<h3>[\s\S]*?<\/h3>/, '')); return /^[-–]$/.test(v) ? '' : v; };
      const x = { cost: fld('cost'), attr: fld('attribute'), pow: fld('power'), ctr: fld('counter'), col: fld('color'), type: fld('feature'), eff: fld('text'), trig: fld('trigger') };
      for (const k of Object.keys(x)) if (!x[k]) delete x[k];
      cards.push({ id: 'onepiece:' + id, lid: info[0] || id, name: nm + variantLabel(id), img: src ? new URL(src.split('?')[0], OPFR + '/cardlist/').href : '', rar: info[1] || '', cat: info[2] || '', pn: null, pf: null, ...(Object.keys(x).length ? { x } : {}) }); if (x.eff || x.pow) OPX++;
    }
    // image officielle du booster : page produit de la série
    let packs = [];
    let prod = new RegExp(`series=${se.sid}"[^>]*>[\\s\\S]{0,200}?href="(/products/[^"]+\\.html)"`).exec(html)?.[1];
    if (!prod && /BOOSTER/.test(se.label)) { const g = '/products/' + code.toLowerCase().replace(/-/g, '') + '.html'; if ((await fetch(OPFR + g, { method: 'HEAD' }).catch(() => null))?.ok) prod = g; }
    if (prod) try {
      const ph = await getText(OPFR + prod);
      packs = [...ph.matchAll(/<img[^>]+src="([^"]*\/bccard\/[^"]+)"[^>]+alt="[^"]*packaging[^"]*"/gi)].map(x => new URL(x[1], OPFR).href);
      packs = [...new Set(packs)].slice(0, 6);
    } catch (e) { log('  ! produit One Piece', code, e.message); }
    if (!cards.length) continue;
    const own = code.replace(/-.*$/, '').replace(/-/g, '') + (code.match(/-(\d+)/)?.[1] || '');
    const mine = c => c.lid.replace(/-.*$/, '').toUpperCase() === own.toUpperCase() ? 0 : 1;
    cards.sort((a, b) => mine(a) - mine(b) || a.id.localeCompare(b.id, 'en', { numeric: true }));
    const old = await readJSON(path.join(dir, code + '.json'), null);
    for (const c of cards) { const o = old?.cards?.find(x => x.id === c.id); if (o) { c.pn = o.pn; c.pf = o.pf; } }
    await writeJSON(path.join(dir, code + '.json'), { id: code, tcg: 'onepiece', name, updated: ymd(), cards });
    const art = cards.find(c => /^(SEC|SP|L)$/i.test(c.rar) && /_p\d/.test(c.id)) || cards.find(c => /^(SEC|L)$/i.test(c.rar)) || cards[0];
    out.push({ id: code, name, kind: se.label.split(/\s-|\s</)[0].trim(), order: n, total: cards.length, art: art?.img || '', packs });
    await sleep(800);
  }
  // « Carte d'autres produits » : chaque carte rejoint l'extension de son numéro (OP11-041 → OP-11, ST21-001 → ST-21)
  for (const o of out.filter(x => /^AUTRES/.test(x.id))) {
    const f = path.join(dir, o.id + '.json'), j = await readJSON(f, { cards: [] }), left = [];
    for (const c of j.cards) {
      const pre = String(c.lid).split('-')[0].toUpperCase();
      const t = out.find(x => !/^(AUTRES|PROMO)/.test(x.id) && x.id.replace(/-/g, '').toUpperCase().startsWith(pre));
      if (!t) { left.push(c); continue; }
      const tf = path.join(dir, t.id + '.json'), tj = await readJSON(tf, null);
      if (!tj) { left.push(c); continue; }
      if (!tj.cards.some(x => x.id === c.id)) { tj.cards.push(c); tj.cards.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })); await writeJSON(tf, tj); t.total = tj.cards.length; }
    }
    if (left.length) { j.cards = left; o.total = left.length; await writeJSON(f, j); } else out.splice(out.indexOf(o), 1);
  }
  // les anciennes listes PokéWallet (identifiants op_…) sont remplacées
  for (const f of await fs.readdir(dir).catch(() => [])) if (f.endsWith('.json') && !/^(sets|images|don|vis|vis-src)\.json$/.test(f) && !out.some(s => s.id + '.json' === f)) await fs.unlink(path.join(dir, f));
  await writeJSON(path.join(dir, 'sets.json'), { updated: ymd(), source: 'site officiel One Piece Card Game', sets: out });
  report.push(`One Piece : ${out.length} séries, ${out.reduce((a, s) => a + s.total, 0)} cartes (site officiel), ${OPX} avec texte de jeu`);
}

/* prix Cardmarket d'une carte One Piece : recherche PokéWallet par numéro */
async function opPrice(card) {
  const base = String(card.lid).trim(), par = /_p(\d+)$/.exec(card.id.slice(9));
  const j = await getJSON(`${PW}/search?q=${encodeURIComponent(base)}&limit=40`, { 'X-API-Key': PW_KEY }); PW_LEFT--;
  const L = listOf(j).filter(c => { const ci = c.card_info || c; return ci.product_type !== 'sealed' && String(ci.card_number || '').toUpperCase().startsWith(base.toUpperCase()); });
  const alt = c => /\((parallel|alternate|sp|manga|.*art)/i.test((c.card_info || c).name || '');
  const pick = par ? L.filter(alt)[+par[1] - 1] || L.find(alt) : L.find(c => !alt(c)) || L[0];
  if (!pick) return { pn: null, pid: null };
  let pn = pwPrice(pick.cardmarket, false);
  if (pn == null && PW_LEFT > 1) { const d = await getJSON(`${PW}/cards/${encodeURIComponent(pick.id)}`, { 'X-API-Key': PW_KEY }); PW_LEFT--; pn = pwPrice((d.data && !Array.isArray(d.data) ? d.data : d).cardmarket, false); }
  return { pn, pid: pick.id };
}

/* image anglaise d'une carte One Piece (PokéWallet), enregistrée dans img/onepiece/ */
const IMGDIR = path.resolve(ROOT, '..', 'img', 'onepiece');
async function opImage(card, pid) {
  const id = card.id.slice(9), H = { 'X-API-Key': PW_KEY, 'User-Agent': UA };
  for (const u of [pid && `${PW}/images/${encodeURIComponent(pid)}`, `${PW}/images/${encodeURIComponent(id.replace(/_r\d+$/, ''))}`, `https://api.pokewallet.io/images/${encodeURIComponent(pid || id)}`].filter(Boolean)) {
    if (PW_LEFT < 2) return null;
    const r = await fetch(u, { headers: H }); PW_LEFT--;
    const ct = r.headers.get('content-type') || '';
    if (!r.ok || !ct.startsWith('image/')) continue;
    const ext = ct.includes('png') ? 'png' : ct.includes('jpeg') ? 'jpg' : 'webp', file = `${id}.${ext}`;
    await fs.mkdir(IMGDIR, { recursive: true }); await fs.writeFile(path.join(IMGDIR, file), Buffer.from(await r.arrayBuffer()));
    return 'img/onepiece/' + file;
  }
  return null;
}


/* cartes parallèles sans visuel sur Limitless : on complète avec PokéWallet, dans la limite du quota restant */
async function opParallels() {
  if (!PW_KEY) return;
  const OPIMG = await readJSON(path.join(ROOT, 'onepiece', 'images.json'), {}), LT = 'https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/one-piece/';
  const sets = (await readJSON(path.join(ROOT, 'onepiece', 'sets.json'), { sets: [] })).sets;
  let n = 0;
  for (const s of sets) {
    const d = await readJSON(path.join(ROOT, 'onepiece', s.id + '.json'), null);
    for (const c of d?.cards || []) {
      const id = c.id.slice(9); if (!/_p\d+$/.test(id) || OPIMG[c.id]) continue;
      if (PW_LEFT < 4) break;
      const set = id.split('-')[0];
      const ok = async u => { try { return (await fetch(u, { method: 'HEAD' })).ok; } catch { return false; } };
      if (await ok(`${LT}${set}/${id}_EN.webp`) || await ok(`${LT}${set}/${id}_JP.webp`)) continue;
      try { const { pid } = await opPrice(c); const im = pid ? await opImage(c, pid) : null; if (im) { OPIMG[c.id] = im; n++; } } catch (e) { log('  ! image parallèle', id, e.message); }
      await sleep(300);
    }
  }
  if (n) await writeJSON(path.join(ROOT, 'onepiece', 'images.json'), OPIMG);
  report.push(`Visuels parallèles One Piece ajoutés : ${n}`);
}

/* ---------- prochaines sorties (Pokémon, One Piece, Riftbound) ---------- */
const MOIS = { janvier: 1, février: 2, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, août: 8, aout: 8, septembre: 9, octobre: 10, novembre: 11, décembre: 12, decembre: 12 };
async function releases() {
  const today = ymd(), out = [];
  // Pokémon : dernières extensions de la liste française de TCGdex
  try {
    const fr = await getJSON('https://api.tcgdex.net/v2/fr/sets');
    for (const x of fr.slice(-12)) {
      const d = await getJSON('https://api.tcgdex.net/v2/fr/sets/' + encodeURIComponent(x.id)).catch(() => null);
      if (d?.releaseDate && d.releaseDate >= today && d.serie?.id !== 'tcgp') out.push({ id: 'auto:pokemon:' + x.id, tcg: 'pokemon', name: d.name, date: d.releaseDate });
    }
    // appli centrée sur le marché français : seules les extensions de la liste française (TCGdex fr) sont annoncées
  } catch (e) { log('  ! sorties Pokémon', e.message); }
  // Riftbound : RiftHunt
  try {
    for (const x of listOf(await getJSON(RH + '/sets'))) {
      const d = String(x.released_at || x.release_date || '').slice(0, 10);
      if (d >= today) out.push({ id: 'auto:riftbound:' + (x.code || x.id), tcg: 'riftbound', name: RBFR[String(x.code || x.id).toLowerCase()] || x.name, date: d });
    }
  } catch (e) { log('  ! sorties Riftbound', e.message); }
  // One Piece : pages produits du site officiel français
  try {
    const home = await getText(OPFR + '/products/');
    const links = [...new Set([...home.matchAll(/href="([^"]*\/products\/((?:op|eb|prb|st|peb)\d+[^"/]*)\.html)"/gi)].map(m => new URL(m[1], OPFR + '/products/').href))];
    for (const u of links.slice(0, 12)) {
      const h = await getText(u).catch(() => '');
      const m = /(\d{1,2})\s*(janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)\s*(\d{4})/i.exec(h.replace(/<[^>]+>/g, ' '));
      if (!m) continue;
      const date = `${m[3]}-${String(MOIS[m[2].toLowerCase()]).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
      const t = unhtml(/<title>([\s\S]*?)<\/title>/i.exec(h)?.[1] || '').split(/[｜|]/)[0].trim();
      const code = /\[([^\]]+)\]/.exec(t)?.[1] || u.split('/').pop().replace('.html', '').toUpperCase();
      const nm = t.replace(/\s*\[[^\]]+\]\s*/, '').replace(/^(BOOSTER|EXTRA BOOSTER|PREMIUM BOOSTER|DECK [^-]*)\s*-?\s*/i, '').replace(/^-|-$/g, '').trim();
      const pretty = nm === nm.toUpperCase() ? nm.toLowerCase().replace(/(^|[\s'(/-])(\p{L})/gu, (a, p, l) => p + l.toUpperCase()) : nm;
      if (date >= today) out.push({ id: 'auto:onepiece:' + code, tcg: 'onepiece', name: `${code} « ${pretty || code} »`, date });
      await sleep(500);
    }
  } catch (e) { log('  ! sorties One Piece', e.message); }
  out.sort((a, b) => a.date.localeCompare(b.date));
  await writeJSON(path.join(ROOT, 'releases.json'), { updated: ymd(), list: out });
  report.push(`Sorties à venir : ${out.length} (${out.map(r => r.tcg).join(', ') || 'aucune'})`);
}

/* ---------- prix de la collection ---------- */
function addHist(arr, v) { if (v == null) return arr || []; arr = arr || []; const t = ymd(), l = arr[arr.length - 1]; if (l && l[0] === t) l[1] = v; else arr.push([t, v]); if (arr.length > 400) arr.splice(0, arr.length - 400); return arr; }
const qty = e => e ? (e.n || 0) + (e.h || 0) + (e.r || 0) : 0;
const val = e => e ? (e.n || 0) * (e.pn || 0) + (e.h || 0) * (e.ph || e.pn || 0) + (e.r || 0) * (e.pr || e.pn || 0) : 0;
function tcgdexPz(d) {
  const cm = d.pricing?.cardmarket, v = d.variants;
  const has = { n: v ? !!v.normal : true, h: v ? !!v.holo : true, r: v ? !!v.reverse : true };
  if (!has.n && !has.h && !has.r) has.n = true;
  const tr = cm ? first(cm.trend, cm.avg) : null, th = cm ? first(cm['trend-holo'], cm['avg-holo']) : null;
  return { pn: tr, ph: has.n ? (th ?? tr) : tr, pr: th ?? tr };
}
const PZ = new Map(), FILES = {}, OPDONE = new Set();
/* ---------- boosters : guide des prix Cardmarket (Pokémon = jeu 6, Riftbound = jeu 22 ; One Piece plus haut) ----------
   On garde le booster à l'unité d'une extension (pas sleeved, jumbo, promo, asiatique…), en préférant la version française. */
const CMB = {};
async function cmBoosters(gid) {
  if (CMB[gid]) return CMB[gid];
  const [N, G] = await Promise.all([`productList/products_nonsingles_${gid}.json`, `priceGuide/price_guide_${gid}.json`].map(f => getJSON(CMS + f)));
  const pz = {}, gz = {}; for (const x of G.priceGuides || []) { pz[x.idProduct] = first(x.trend, x.avg7, x.avg30, x.avg); gz[x.idProduct] = x; }
  const out = {};
  for (const x of N.products || []) {
    const n = x.name.trim(); if (!/booster/i.test(x.categoryName || '') || pz[x.idProduct] == null) continue;
    const m = /^(.*?)\s+Booster(?:\s*\((French)\))?$/i.exec(n); if (!m) continue;
    if (/sleeved|jumbo|promo|prize|participation|replacement|commemorative|nexus night|\bset [ab]\b|id\/th|\bjp\b|chinese|japanese|korean|^[a-z]{1,3}\d*[a-z]?:/i.test(n)) continue;
    const k = norm(m[1]), fr = !!m[2];
    if (!out[k] || (fr && !out[k].fr) || (fr === out[k].fr && x.idProduct > out[k].id)) out[k] = { pn: packPz(gz[x.idProduct], gz[boxOf(N, x)?.idProduct], gid), fr, id: x.idProduct, name: n, dbg: [gz[x.idProduct]?.trend, gz[x.idProduct]?.low, boxOf(N, x) ? first(gz[boxOf(N, x).idProduct]?.trend, gz[boxOf(N, x).idProduct]?.low) : null] };
  }
  return (CMB[gid] = out);
}
// extensions Pokémon de l'appli (code → identifiants TCGdex), lues dans js/base.js
let PCDX_N = null;
async function pcdx() {
  if (PCDX_N) return PCDX_N;
  const src = await fs.readFile(path.resolve(ROOT, '..', 'js', 'base.js'), 'utf8'), m = /const PCD=(\[.*?\]);\n/s.exec(src);
  PCDX_N = {}; for (const [, , L] of (m ? JSON.parse(m[1]) : [])) for (const [code, name, ids] of L) PCDX_N[code] = { name, ids };
  return PCDX_N;
}
const EN_SET = {};
async function enSetName(id) { if (!(id in EN_SET)) EN_SET[id] = (await getJSON('https://api.tcgdex.net/v2/en/sets/' + encodeURIComponent(id)).catch(() => null))?.name || ''; return EN_SET[id]; }
async function packPrice(s, noPW = false) {
  if (s.tcg === 'pokemon') {
    const P = await pcdx(), e = P[s.sid] || Object.values(P).find(p => norm(p.name) === norm(s.ext)); if (!e) return null;
    const B = await cmBoosters(6);
    for (const id of e.ids) { const en = await enSetName(id); const hit = en && (B[norm(en)] || B[norm(en.replace(/^[^—–:]+[—–:]\s*/, ''))] || B[norm('EX ' + en)]); if (hit) return hit; }
    return null;
  }
  if (s.tcg === 'riftbound') {
    const sets = (await readJSON(path.join(ROOT, 'riftbound', 'sets.json'), { sets: [] })).sets, m = sets.find(x => x.id === s.sid || norm(x.name) === norm(s.ext));
    const B = await cmBoosters(22); return B[norm(RBEN[m?.id || s.sid] || '')] || B[norm(m?.name || s.ext)] || null;
  }
  if (s.tcg === 'onepiece') {
    const sets = (await readJSON(path.join(ROOT, 'onepiece', 'sets.json'), { sets: [] })).sets;
    const m = sets.find(x => s.sid === x.id || norm(s.ext) === norm(x.name) || norm(s.ext).includes(norm(x.id)));
    if (!m || /^ST/i.test(m.id)) return null;   // deck de démarrage : ce n'est pas un booster
    const cm = /^(OP|EB|PRB|ST)-?(\d+)/i.exec(m.id || '');
    let pack = CMPACK[opPrefix(m.id)] || (CMPACK_EN[OPEN[m.id]] ?? null);
    if (!pack && !noPW && PW_KEY && PW_LEFT > 3) {
      const j = await getJSON(`${PW}/search?q=${encodeURIComponent((cm ? cm[1].toUpperCase() + cm[2].padStart(2, '0') : m.name) + ' booster pack')}&limit=20`, { 'X-API-Key': PW_KEY }); PW_LEFT--;
      const hit = listOf(j).find(c => ((c.card_info || c).product_type === 'sealed') && /booster pack/i.test((c.card_info || c).name) && !/box|case|display/i.test((c.card_info || c).name));
      let pn = hit ? pwPrice(hit.cardmarket, false) : null;
      if (hit && pn == null) { const d = await getJSON(`${PW}/cards/${encodeURIComponent(hit.id)}`, { 'X-API-Key': PW_KEY }); PW_LEFT--; pn = pwPrice((d.data && !Array.isArray(d.data) ? d.data : d).cardmarket, false); }
      if (pn != null) pack = { name: (hit.card_info || hit).name, pn };
    }
    return pack;
  }
  return null; // Naruto : pas de produits scellés sur Cardmarket
}

/* table des prix de tous les boosters connus, pour l'afficher dès l'ajout d'un booster dans l'appli (data/boosters-prix.json) */
async function packTable() {
  const out = {}, NOPACK = /^(PR(?!E$|C$)|MEE$|MEP$|SVE$|SVP$)/, todo = [];
  for (const code of Object.keys(await pcdx())) if (!NOPACK.test(code)) todo.push({ tcg: 'pokemon', sid: code, ext: '' });
  for (const k of ['onepiece', 'riftbound']) for (const x of (await readJSON(path.join(ROOT, k, 'sets.json'), { sets: [] })).sets) todo.push({ tcg: k, sid: x.id, ext: x.name });
  await pool(todo, 4, async s => { const p = await packPrice(s, true).catch(() => null); if (p?.pn != null) out[s.tcg + ':' + s.sid] = Math.round(p.pn * 100) / 100; });
  await writeJSON(path.join(ROOT, 'boosters-prix.json'), { at: today0(), p: out });
  report.push(`Prix des boosters (table de l'appli) : ${Object.keys(out).length} / ${todo.length}`);
}
const today0 = () => new Date().toISOString().slice(0, 10);

async function prices(S, label = 'Gist') {
  report.push(`${label} : ${Object.keys(S.cards || {}).length} fiches de cartes, ${(S.sealed || []).filter(s => !s.del).length} lots de boosters`);
  S.hist = Object.assign({ total: [], c: {}, cv: [], sv: [] }, S.hist || {});
  const today = ymd(), ids = Object.keys(S.cards || {}).filter(id => qty(S.cards[id]) > 0 || S.cards[id].w);
  // Pokémon : TCGdex
  const pk = ids.filter(id => !id.includes(':'));
  let okP = 0;
  await pool(pk, 6, async id => {
    if (!PZ.has(id)) PZ.set(id, tcgdexPz(await getJSON('https://api.tcgdex.net/v2/fr/cards/' + encodeURIComponent(id))));
    const z = PZ.get(id), e = S.cards[id];
    Object.assign(e, { pn: z.pn, ph: z.ph, pr: z.pr, pt: today });
    if (z.pn != null) S.hist.c[id] = addHist(S.hist.c[id], z.pn);
    okP++;
  });
  // autres TCG : fichiers data/ tout juste mis à jour
  let okX = 0, okI = 0; const files = FILES, dirty = {};
  const OPIMG = await readJSON(path.join(ROOT, 'onepiece', 'images.json'), {});
  for (const id of ids.filter(i => i.includes(':'))) {
    const e = S.cards[id], tcg = id.split(':')[0];
    if (!e.set) continue;
    const f = path.join(ROOT, tcg, e.set + '.json');
    files[f] ??= await readJSON(f, null);
    const c = files[f]?.cards?.find(x => x.id === id);
    if (!c) continue;
    if (tcg === 'onepiece' && c.pn == null && PW_KEY && PW_LEFT > 3 && !OPDONE.has(id)) {
      OPDONE.add(id);
      try {
        const { pn, pid } = await opPrice(c); if (pn != null) { c.pn = pn; dirty[f] = 1; }
        if (!OPIMG[id] && PW_LEFT > 3) { const im = await opImage(c, pid); if (im) { OPIMG[id] = im; okI++; } }
        await sleep(300);
      }
      catch (x) { log('  ! prix One Piece', id, x.message); }
    }
    Object.assign(e, { pn: c.pn, ph: c.pf ?? c.pn, pr: c.pn, pt: today });
    if (c.pn != null) S.hist.c[id] = addHist(S.hist.c[id], c.pn);
    okX++;
  }
  for (const f of Object.keys(dirty)) await writeJSON(f, files[f]);
  if (okI) await writeJSON(path.join(ROOT, 'onepiece', 'images.json'), OPIMG);
  // boosters (en stock et souhaités) : prix Cardmarket d'un booster à l'unité
  let okB = 0;
  for (const s of [...(S.sealed || []), ...(S.wpacks || [])].filter(s => !s.del)) {
    const pack = await packPrice(s).catch(x => { log('  ! booster', s.tcg, s.sid || '-', x.message); return null; });
    if (!pack) continue;
    s.cur = pack.pn; s.curAt = today; s.ph = addHist(s.ph, pack.pn); s.auto = 'Cardmarket'; s.u = Date.now(); okB++;
  }
  // valeur du jour
  let cv = 0, sc = 0;
  for (const e of Object.values(S.cards || {})) if (qty(e) > 0) cv += val(e);
  for (const s of (S.sealed || []).filter(s => !s.del)) sc += s.qty * (s.cur ?? 0);
  const r = x => Math.round(x * 100) / 100;
  if (cv > 0) S.hist.cv = addHist(S.hist.cv, r(cv));
  if (sc > 0) S.hist.sv = addHist(S.hist.sv, r(sc));
  if (cv + sc > 0) S.hist.total = addHist(S.hist.total, r(cv + sc));
  S.hist.t = S.hist.t || {};
  for (const k of ['pokemon', 'onepiece', 'naruto', 'riftbound']) {
    let c = 0, b = 0;
    for (const [id, e] of Object.entries(S.cards || {})) if (qty(e) > 0 && (e.tcg || (id.includes(':') ? id.split(':')[0] : 'pokemon')) === k) c += val(e);
    for (const s of (S.sealed || []).filter(s => !s.del && s.tcg === k)) b += s.qty * (s.cur ?? 0);
    const h = S.hist.t[k] || (S.hist.t[k] = { cv: [], sv: [] });
    if (c > 0) h.cv = addHist(h.cv, r(c)); if (b > 0) h.sv = addHist(h.sv, r(b));
  }
  S.night = { at: new Date().toISOString(), cards: okP + okX, packs: okB };
  report.push(`Images One Piece : ${okI} nouvelle${okI > 1 ? 's' : ''}`);
  // le dépôt est public, donc les comptes rendus aussi : la valeur d'une collection n'y figure que pour le gist d'Adrien, jamais pour les comptes
  report.push(`${label} · prix : ${okP} cartes Pokémon, ${okX} autres cartes, ${okB} boosters` + (/^Compte/.test(label) ? '' : ` · valeur des cartes ${r(cv)} €, boosters ${r(sc)} €`));
}

function mergeNight(cur, src) {
  for (const [id, e] of Object.entries(src.cards || {})) if (cur.cards?.[id] && e.pt) Object.assign(cur.cards[id], { pn: e.pn, ph: e.ph, pr: e.pr, pt: e.pt });
  for (const f of ['sealed', 'wpacks']) for (const s of src[f] || []) { const c = (cur[f] || []).find(x => x.id === s.id); if (c && s.auto) Object.assign(c, { cur: s.cur, curAt: s.curAt, ph: s.ph, auto: s.auto, u: Math.max(c.u || 0, s.u) }); }
  const mh = (p, q) => { const m = {}; for (const [d, v] of [...(p || []), ...(q || [])]) m[d] = v; return Object.entries(m).sort((x, y) => x[0].localeCompare(y[0])); };
  cur.hist = cur.hist || {}; cur.hist.c = cur.hist.c || {};
  for (const k of ['total', 'cv', 'sv']) cur.hist[k] = mh(cur.hist[k], src.hist[k]);
  cur.hist.t = cur.hist.t || {};
  for (const [k, h] of Object.entries(src.hist.t || {})) cur.hist.t[k] = { cv: mh(cur.hist.t[k]?.cv, h.cv), sv: mh(cur.hist.t[k]?.sv, h.sv) };
  for (const id of Object.keys(src.hist.c)) cur.hist.c[id] = mh(cur.hist.c[id], src.hist.c[id]);
  cur.night = src.night;
  return cur;
}

/* ---------- programme ---------- */
const only = process.argv[2] || 'all';
// sorties connues avant ce relevé (pour repérer les nouvelles annonces)
const REL0 = await readJSON(path.join(ROOT, 'releases.json'), { list: [] });
// 9 h : envoi des notifications préparées pendant la nuit (rien d'autre)
if (only === 'push') {
  if (SB_URL && SB_SVC) await sb('rpc/push_flush', { method: 'POST', body: '{}' }).then(() => log('Notifications : envoi demandé')).catch(e => log('Notifications : ' + e.message));
  process.exit(0);
}
const skip = new Set((process.env.SKIP || '').split(',').filter(Boolean));
const g = await loadGist().catch(e => { log('! gist :', e.message); return null; });
const accounts = SB_URL && SB_SVC ? await sbRows().catch(e => { report.push('Comptes : erreur ' + e.message); return []; }) : [];
if (!g && !accounts.length) report.push(GIST_TOKEN ? 'Gist introuvable : synchronise d’abord l’appli une fois.' : SB_SVC ? 'Aucun compte avec une collection pour le moment.' : 'Prix : ignorés (secrets GIST_TOKEN / SUPABASE_SERVICE_KEY absents)');
// diagnostic des images d'une extension Pokémon : « audit:mep » (rien n'est modifié)
if (only.startsWith('audit:')) {
  const id = only.slice(6), head = async u => { try { const r = await fetch(u, { method: 'HEAD', headers: { 'User-Agent': UA } }); return r.ok; } catch { return false; } };
  const fr = await getJSON(`https://api.tcgdex.net/v2/fr/sets/${id}`).catch(() => null), en = await getJSON(`https://api.tcgdex.net/v2/en/sets/${id}`).catch(() => null);
  const enBy = {}; for (const c of en?.cards || []) enBy[String(c.localId).toLowerCase()] = c;
  const all = [...(fr?.cards || [])]; for (const c of en?.cards || []) if (!all.some(x => String(x.localId).toLowerCase() === String(c.localId).toLowerCase())) all.push({ ...c, enOnly: 1 });
  let ok = 0; const miss = [];
  for (const c of all) {
    const lid = String(c.localId), n = /^\d+$/.test(lid) ? String(+lid) : lid, D = id.toUpperCase();
    const off = await head(`https://assets.pokemon.com/static-assets/content-assets/cms2-fr-fr/img/cards/web/${D}/${D}_FR_${n}.png`);
    const fi = !c.enOnly && c.image && await head(c.image + '/low.webp'), e = enBy[lid.toLowerCase()], ei = e?.image && await head(e.image + '/low.webp');
    if (fi || off || ei) { ok++; continue; }
    const alt = [`https://assets.pokemon.com/static-assets/content-assets/cms2-en-us/img/cards/web/${D}/${D}_EN_${n}.png`, `https://assets.pokemon.com/static-assets/content-assets/cms2/img/cards/web/${D}/${D}_EN_${n}.png`, `https://images.pokemontcg.io/${id}/${n}.png`, `https://images.pokemontcg.io/${id}/${n}_hires.png`, `https://assets.pokemon.com/static-assets/content-assets/cms2-de-de/img/cards/web/${D}/${D}_DE_${n}.png`];
    const found = []; for (const u of alt) if (await head(u)) found.push(u.replace(/^https:\/\/[^/]+/, '').slice(0, 90));
    miss.push(`${lid} ${c.name}${c.enOnly ? ' (liste anglaise)' : ''}${found.length ? ' → trouvée : ' + found.join(' | ') : ''}`);
  }
  report.push(`Audit ${id} : ${fr?.cards?.length ?? 0} cartes FR, ${en?.cards?.length ?? 0} EN, ${ok} avec image, ${miss.length} sans`);
  for (const m of miss) report.push('  sans image : ' + m);
}
// diagnostic des produits scellés Cardmarket : « cm-probe » (rien n'est modifié)
/* ---------- decks méta et popularité des cartes (Limitless TCG, 30 derniers jours) ---------- */
async function meta() {
  const L = 'https://play.limitlesstcg.com/api', since = Date.now() - 30 * 864e5, dir = path.join(ROOT, 'meta');
  await fs.mkdir(dir, { recursive: true });
  // codes d'extension Pokémon TCG Live → extensions TCGdex (table de l'appli)
  const src = await fs.readFile(path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'js', 'base.js'), 'utf8');
  const PCD = JSON.parse(/const PCD=(\[.*?\]);/s.exec(src)[1]); const CODE = {}; for (const [, , Ls] of PCD) for (const [k, , ids] of Ls) CODE[k] = ids;
  const SETS = {};
  const pkSet = async id => SETS[id] ??= (await getJSON('https://api.tcgdex.net/v2/fr/sets/' + encodeURIComponent(id)).catch(() => null))?.cards || [];
  const EN = { Grass: 'Plante', Fire: 'Feu', Water: 'Eau', Lightning: 'Électrique', Psychic: 'Psy', Fighting: 'Combat', Darkness: 'Obscurité', Metal: 'Métal', Fairy: 'Fée' };
  async function pkCard(c) {
    for (const id of CODE[c.set] || []) { const b = (await pkSet(id)).find(x => String(x.localId).replace(/^0+/, '').toLowerCase() === String(c.number).replace(/^0+/, '').toLowerCase()); if (b) return { id: b.id, lid: b.localId, name: b.name, img: b.image || '' }; }
    const m = /^(\w+) Energy$/.exec(c.name); if (m && EN[m[1]]) return { id: 'pokemon:energie-' + m[1].toLowerCase(), lid: '', name: `Énergie ${EN[m[1]]} de base`, img: '', unk: 1 };
    return { id: 'pokemon:' + c.set + '-' + c.number, lid: c.set + ' ' + c.number, name: c.name, img: '', unk: 1 };
  }
  for (const [game, tcg, minP] of [['PTCG', 'pokemon', 32], ['OP', 'onepiece', 24]]) {
    try {
      const T = [];
      for (let page = 1; page <= 8 && T.length < 60; page++) {
        const r = await getJSON(`${L}/tournaments?game=${game}${game === 'PTCG' ? '&format=STANDARD' : ''}&limit=50&page=${page}`).catch(() => []);
        if (!r?.length) break;
        for (const t of r) if (Date.parse(t.date) >= since && t.players >= minP) T.push(t);
        if (Date.parse(r[r.length - 1].date) < since) break;
        await sleep(400);
      }
      const decks = [];
      for (const t of T.slice(0, 60)) {
        const st = await getJSON(`${L}/tournaments/${t.id}/standings`).catch(() => []);
        for (const x of st || []) if (x.decklist && x.deck?.id) decks.push({ t, x });
        await sleep(400);
      }
      if (decks.length < 30) { report.push(`Méta ${tcg} : trop peu de listes (${decks.length})`); continue; }
      const cardsOf = x => game === 'PTCG' ? ['pokemon', 'trainer', 'energy'].flatMap(k => (x.decklist[k] || []).map(c => ({ ...c, cat: { pokemon: 'Pokémon', trainer: 'Dresseur', energy: 'Énergie' }[k] })))
        : [...(x.decklist.leader ? [{ ...x.decklist.leader, count: 1, cat: 'LEADER' }] : []), ...['character', 'event', 'stage'].flatMap(k => (x.decklist[k] || []).map(c => ({ ...c, cat: { character: 'PERSONNAGE', event: 'ÉVÉNEMENT', stage: 'LIEU' }[k] })))];
      // popularité : part des listes qui jouent la carte (Pokémon par nom anglais, One Piece par numéro), et nombre moyen
      const key = c => game === 'PTCG' ? c.name.toLowerCase() : `${c.set}-${c.number}`;
      const pop = {}, prints = {};
      for (const { x } of decks) { const seen = {}; for (const c of cardsOf(x)) { const k = key(c); seen[k] = (seen[k] || 0) + (c.count || 1); (prints[k] ??= new Set()).add(`${c.set}-${c.number}`); } for (const [k, q] of Object.entries(seen)) { (pop[k] ??= [0, 0]); pop[k][0]++; pop[k][1] += q; } }
      const cards = {};
      for (const [k, [n, q]] of Object.entries(pop)) { if (n / decks.length < 0.01) continue; const v = [Math.round(n / decks.length * 1000) / 10, Math.round(q / n * 10) / 10]; for (const pr of prints[k]) cards[pr] = v; }
      // archétypes : part, top 8, victoires ; liste type = meilleure place dans le plus gros tournoi
      const A = {};
      for (const d of decks) { const a = A[d.x.deck.id] ??= { id: d.x.deck.id, name: d.x.deck.name, n: 0, top8: 0, wins: 0, best: null }; a.n++; if (d.x.placing <= 8) a.top8++; if (d.x.placing === 1) a.wins++;
        const sc = (d.x.placing || 999) / Math.log2(d.t.players + 1); if (!a.best || sc < a.bestSc) { a.best = d; a.bestSc = sc; } }
      const arch = Object.values(A).sort((a, b) => b.n - a.n).slice(0, 12);
      const FRN = {}; // nom anglais → nom français (Pokémon), appris des cartes résolues
      const exless = (s, fr) => String(s).replace(fr ? /[-‑\s]ex\b/gi : /\s+ex\b/gi, '').replace(/\s+/g, ' ').trim();
      for (const a of arch) {
        const list = [];
        for (const c of cardsOf(a.best.x)) {
          let r;
          if (game === 'PTCG') { r = await pkCard(c); if (!r.unk && c.cat === 'Pokémon') { const k = exless(c.name).toLowerCase(), f = exless(r.name, 1); FRN[k] ??= f; FRN[k.replace(/^team /, '')] ??= f; } }
          else { const lid = `${c.set}-${c.number}`; r = { id: '', lid, name: c.name, img: '' }; }
          const o = list.find(y => (y.id && y.id === r.id) || (!r.id && y.lid === r.lid)); if (o) o.q += c.count || 1; else list.push({ ...r, q: c.count || 1, cat: c.cat });
        }
        Object.assign(a, { share: Math.round(a.n / decks.length * 1000) / 10, from: { t: a.best.t.name, date: a.best.t.date.slice(0, 10), place: a.best.x.placing, players: a.best.t.players }, list });
        delete a.best; delete a.bestSc;
      }
      if (game === 'PTCG') for (const a of arch) { // « Dragapult Dusknoir » → « Lanssorien Noctunoir »
        const w = a.name.split(' '), out = []; let tr = false;
        for (let i = 0; i < w.length;) { let j = w.length; for (; j > i; j--) { const f = FRN[w.slice(i, j).join(' ').toLowerCase()]; if (f) { out.push(f); tr = true; break; } } if (j > i) i = j; else out.push(w[i++]); }
        if (a.name === 'Other') { tr = true; out.splice(0, 9, 'Autres decks'); }
        if (tr) { a.en = a.name; a.name = out.join(' '); }
      }
      await writeJSON(path.join(dir, tcg + '.json'), { tcg, updated: ymd(), days: 30, decks: decks.length, tournaments: T.length, arch, cards });
      report.push(`Méta ${tcg} : ${T.length} tournois, ${decks.length} listes, ${arch.length} decks, ${Object.keys(cards).length} cartes suivies`);
    } catch (e) { report.push(`Méta ${tcg} : erreur ${e.message}`); }
  }
}
if (only === 'meta') await meta();
// CardNexus : vérifie seulement que la clé est acceptée (codes de réponse, aucune donnée enregistrée)
if (only === 'cn-check') {
  const K = process.env.CARDNEXUS_KEY;
  if (!K) report.push('CardNexus : secret CARDNEXUS_KEY absent');
  else {
    report.push(`CardNexus : clé présente (${K.slice(0, 9)}…)`);
    for (const u of ['/account/me', '/games', '/feeds/prices']) {
      try { const r = await fetch('https://public-api.cardnexus.com/v1' + u, { headers: { Authorization: 'Bearer ' + K } }); const t = await r.text(); let c = ''; try { const j = JSON.parse(t); c = j.code || j.message || (Array.isArray(j.data) ? `${j.data.length} éléments` : Object.keys(j).slice(0, 6).join(',')); } catch { c = t.slice(0, 80).replace(/\s+/g, ' '); } report.push(`CardNexus ${u} : HTTP ${r.status} ${c}`); }
      catch (e) { report.push(`CardNexus ${u} : erreur ${e.message}`); }
    }
  }
}
/* ---------- CardNexus : prix des annonces en français, une fois par nuit ----------
   Les prix vont dans Supabase (jamais dans ce dépôt public : engagement CardNexus), voir supabase/cardnexus.sql.
   Pokémon et One Piece sont reliés par l'identifiant Cardmarket, Riftbound et Naruto par extension + numéro.
   « cn » = relevé seul ; « cn-test » = mêmes calculs, totaux affichés, rien d'enregistré. */
async function cardnexus(dry) {
  const K = process.env.CARDNEXUS_KEY; if (!K) { report.push('CardNexus : secret CARDNEXUS_KEY absent'); return; }
  const zlib = await import('node:zlib');
  const feed = async (id, f) => {
    const r = await fetch(`https://public-api.cardnexus.com/v1/feeds/${id}/${f}`, { headers: { Authorization: 'Bearer ' + K } }); if (!r.ok) throw new Error(`${f} HTTP ${r.status}`);
    const d = await fetch((await r.json()).url); if (!d.ok) throw new Error(`fichier ${f} HTTP ${d.status}`);
    return zlib.gunzipSync(Buffer.from(await d.arrayBuffer())).toString().split('\n').filter(Boolean).map(l => JSON.parse(l));
  };
  // l'annonce française la moins chère d'une finition : proche du neuf d'abord, sinon le meilleur état disponible
  const best = b => {
    const C = b?.cardnexus?.regions?.eu; if (!C || C.currency !== 'EUR') return null; let n = 0, r = null;
    for (const k of ['NM', 'LP', 'MP', 'HP', 'DMG']) { const x = C.byCondition?.[k]?.byLanguage?.fr; if (!x) continue; n += x.listingCount || 0; if (!r && x.low > 0) r = [x.low, k]; }
    return r && [r[0], n, r[1]];
  };
  const fin = (g, P) => {
    const B = {}; for (const [f, b] of Object.entries(P || {})) { const v = best(b); if (v) B[f] = v; }
    const o = {}, rest = Object.entries(B).find(([f]) => f !== 'Standard' && f !== 'Foil')?.[1];
    if (g === 'pokemon' || g === 'riftbound') { if (B.Standard) o.n = B.Standard; if (B.Foil) o.h = B.Foil; if (B['Reverse Holo']) o.r = B['Reverse Holo']; }
    else { const v = B.Standard || rest || B.Foil; if (v) o.n = v; }
    return Object.keys(o).length ? o : null;
  };
  const num = s => String(s || '').toLowerCase().replace(/\*/g, 's').replace(/(^|[a-z])0+(?=\d)/g, '$1');
  const loc = async g => (await Promise.all((await fs.readdir(path.join(ROOT, g))).filter(f => /\.json$/.test(f) && !/^(sets|vis|images|valotcg|don)/.test(f)).map(f => readJSON(path.join(ROOT, g, f), null)))).filter(x => Array.isArray(x?.cards));
  for (const [g, id] of [['pokemon', 'pokemon'], ['onepiece', 'onepiece'], ['riftbound', 'riftbound'], ['naruto', 'naruto-mythos']]) {
    try {
      const [cat, pz, ext] = await Promise.all(['catalog', 'prices', 'expansions'].map(f => feed(id, f)));
      const P = new Map(pz.map(x => [x.productId, x.pricesByFinish])), C = cat.filter(x => x.productType === 'card'), code = new Map(ext.map(e => [e.id, String(e.code || '').toLowerCase()]));
      const out = new Map(); let two = 0;
      const put = (key, x) => {
        const p = fin(g, P.get(x.id)); if (!p) return; const n = Object.values(p).reduce((a, v) => a + v[1], 0) - (/1st|first-edition|shadowless/.test(x.slug || '') ? 1e6 : 0), o = out.get(key);
        if (o) two++; if (!o || n > o.n) out.set(key, { n, id: key, g, u: `explore/${id}/${x.expansionSlug}/card/${x.nameSlug}-${x.id}`, p });
      };
      let info = '';
      if (g === 'pokemon' || g === 'onepiece') {
        for (const x of C) for (const i of new Set((x.externalIds?.cardmarket || []).map(y => y.id))) put('cm:' + i, x);
        if (g === 'onepiece') { const L = (await loc(g)).flatMap(s => s.cards); info = `, ${L.filter(c => c.cm && out.has('cm:' + c.cm)).length} des ${L.length} cartes de l'appli`; }
      } else {
        const I = new Map(); for (const x of C) { const k = code.get(x.expansionId) + '|' + num(x.printNumber); (I.get(k) || I.set(k, []).get(k)).push(x); }
        const RAR = { commune: 'common', 'peu commune': 'uncommon', rare: 'rare', secret: 'secret', mythos: 'mythos', legendary: 'legendary', shinobi: 'shinobi', chibi: 'chibi', spéciale: 'special', mission: 'mission', 'rare art': 'rare art', 'secret v': 'secret variant', pop: 'pop' };
        let tot = 0, rel = 0; const non = [];
        for (const s of await loc(g)) for (const c of s.cards) {
          tot++; let L;
          if (g === 'riftbound') { const w = t => norm(String(t).split(/[ ,(-]/)[0]); L = (I.get(String(s.id).toLowerCase() + '|' + num(c.lid)) || []).filter(x => w(x.name) === w(c.name)); }
          else {
            const m = /^(M?\d+)(-M|-L|-Shinobi|-CHIBI|-SP|-RA|-SV|-POP)?(-P)?$/.exec(c.lid), base = { KSH: 'konoha-shido', SHS: 'shinobi-shiren' }[s.id], r = RAR[String(c.rar).toLowerCase()];
            const T = e => (I.get(e + '|' + num(m[1])) || []).filter(x => (!x.variant || r === 'rare art') && String(x.rarity || (/^M/.test(m[1]) ? 'mission' : '')).toLowerCase() === r);
            L = m && base && r ? (m[3] ? T(base + '-promo') : T(base)) : []; if (!L.length && m && base && r) L = T(base + '-promo');
          }
          if (L.length === 1) { rel++; put(c.id, L[0]); } else non.push(`${s.id} ${c.lid} ${c.rar}${L.length ? ' ×' + L.length : ''}`);
        }
        info = `, ${rel} des ${tot} cartes de l'appli reliées`; if (dry) info += ` ; non reliées : ${non.filter((_, i) => i % Math.ceil(non.length / 25) === 0).join(' ; ')} ; raretés ${[...new Set(C.map(x => x.rarity + (x.variant ? '/' + x.variant : '')))].slice(0, 40).join(', ')}`;
      }
      const R = [...out.values()].map(({ n, ...x }) => x);
      if (!dry) {
        if (R.length < 50) throw new Error(`seulement ${R.length} prix reçus, relevé ignoré`);
        for (let i = 0; i < R.length; i += 500) await sb('rpc/cn_maj', { method: 'POST', body: JSON.stringify({ r: R.slice(i, i + 500), j: ymd() }), headers: { Prefer: '' } });
        await sb('rpc/cn_fin', { method: 'POST', body: JSON.stringify({ jeu: g, j: ymd() }), headers: { Prefer: '' } });
      }
      report.push(`CardNexus ${g} : ${R.length} prix en français${info}${dry ? ` ; ${two} doublons d'identifiant` : ''}`);
    } catch (e) { report.push(`CardNexus ${g} : ${/42883|42P01|Could not find|PGRST202/.test(e.message) ? 'script SQL pas encore installé (supabase/cardnexus.sql)' : 'erreur ' + e.message}`); }
  }
}
if (only === 'cn-test') await cardnexus(true);
if ((only === 'cn' || only === 'all') && SB_URL && SB_SVC) await cardnexus(false).catch(e => report.push('CardNexus : erreur ' + e.message));
// images à télécharger une fois (liste dans data/img-get.json) → img/src-dl/, pour retouche
if (only === 'img-get') {
  const L = await readJSON(path.join(ROOT, 'img-get.json'), []), out = path.resolve(ROOT, '..', 'img', 'src-dl'); await fs.mkdir(out, { recursive: true });
  for (const x of L) { try { const r = await fetch(x.url, { headers: { 'User-Agent': 'Mozilla/5.0' } }); if (!r.ok) throw new Error('HTTP ' + r.status); const b = Buffer.from(await r.arrayBuffer()); await fs.writeFile(path.join(out, path.basename(x.out)), b); report.push(`Image ${x.out} : ${b.length} octets`); } catch (e) { report.push(`Image ${x.out} : erreur ${e.message}`); } }
}
if (only === 'meta-probe') {
  const L = 'https://play.limitlesstcg.com/api', cut = (o, n = 1500) => JSON.stringify(o, (k, v) => typeof v === 'string' && v.length > 120 ? v.slice(0, 120) + '…' : v).slice(0, n);
  try { const g = await getJSON(L + '/games'); report.push('Limitless · jeux : ' + cut((g || []).map(x => ({ id: x.id, name: x.name, formats: x.formats && Object.keys(x.formats).slice(0, 6) })), 2500)); } catch (e) { report.push('Limitless games : ' + e.message); }
  for (const game of ['PTCG', 'OP', 'OPTCG', 'RB', 'RIFTBOUND']) {
    try {
      const T = await getJSON(`${L}/tournaments?game=${game}&limit=8`);
      report.push(`Limitless ${game} · ${T?.length || 0} tournois : ` + cut((T || []).slice(0, 3), 900));
      const t = (T || []).find(x => x.players >= 16) || T?.[0];
      if (t) { const st = await getJSON(`${L}/tournaments/${t.id}/standings`); report.push(`Limitless ${game} · classement ${t.id} (${st.length}) exemple : ` + cut(st[0], 2500)); }
    } catch (e) { report.push(`Limitless ${game} : ${e.message}`); }
  }
}
if (only === 'rift-probe') {
  const html = await getText('https://playriftbound.com/fr-fr/card-gallery/'), m = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html), d = JSON.parse(m[1]);
  let items = null; const walk = o => { if (!o || typeof o !== 'object' || items) return; if (Array.isArray(o)) { if (o.length > 200 && o[0]?.set?.value?.id && o[0]?.cardImage) items = o; o.forEach(walk); return; } for (const k in o) walk(o[k]); }; walk(d);
  const x = items?.find(c => /darius/i.test(JSON.stringify(c))) || items?.[0];
  report.push('Galerie Riftbound, exemple : ' + JSON.stringify(x, (k, v) => typeof v === 'string' && v.length > 160 ? v.slice(0, 160) + '…' : v).slice(0, 6000));
}
if (only === 'pack-test') {
  for (const s of [{ tcg: 'pokemon', sid: 'PRE', ext: 'Évolutions Prismatiques' }, { tcg: 'pokemon', sid: 'PRC', ext: 'Primo-Choc' }, { tcg: 'pokemon', sid: 'SSP', ext: 'Étincelles Déferlantes' }]) {
    const p = await packPrice(s).catch(e => ({ err: e.message })); report.push(`booster ${s.sid} → ${p ? (p.err || `${p.name} ${p.pn} €`) : 'rien'}`);
  }
  const B = await cmBoosters(6); report.push('Cardmarket (prismatic/primal) : ' + Object.entries(B).filter(([k]) => /prism|primal/.test(k)).map(([k, v]) => `${k} → ${v.name} ${v.pn}`).join(' ; '));
}
if (only === 'cm-time') {
  for (const f of ['priceGuide/price_guide_18.json', 'priceGuide/price_guide_6.json', 'priceGuide/price_guide_22.json', 'productList/products_singles_18.json']) {
    const r = await fetch(CMS + f, { method: 'HEAD' }).catch(() => null);
    report.push(`${f} : Last-Modified ${r?.headers.get('last-modified')} · ETag ${r?.headers.get('etag')}`);
  }
  const G = await getJSON(CMS + 'priceGuide/price_guide_18.json'); report.push('createdAt du guide One Piece : ' + G.createdAt);
}
if (only === 'don-probe') {
  const P = await getJSON(CMS + 'productList/products_singles_18.json'), G = await getJSON(CMS + 'priceGuide/price_guide_18.json');
  const pz = {}; for (const x of G.priceGuides || []) pz[x.idProduct] = first(x.trend, x.avg7, x.avg30, x.avg);
  const D = (P.products || []).filter(x => /don!!/i.test(x.name));
  report.push(`Cardmarket : ${D.length} produits DON!!, catégories ${[...new Set(D.map(x => x.categoryName))].join(' / ')}`);
  for (const x of D.slice(-30)) report.push(`  ${x.idProduct} exp${x.idExpansion} cat${x.idCategory} ${x.name} → ${pz[x.idProduct] ?? '-'} €`);
  if (PW_KEY) try {
    const S0 = await getJSON(`${PW}/sets`, { 'X-API-Key': PW_KEY }); PW_LEFT--; const L = listOf(S0);
    report.push(`PokéWallet sets : ${L.length} ; clés ${Object.keys(L[0] || {}).join(',')} ; méta ${JSON.stringify(Object.fromEntries(Object.entries(S0).filter(([k]) => !Array.isArray(S0[k])))).slice(0, 200)}`);
    report.push('  ' + L.map(x => `${x.set_code || x.code}|${x.set_id || x.id}|${(x.name || x.set_name || '').slice(0, 30)}|${x.card_count ?? x.total ?? ''}`).join(' ; ').slice(0, 3000));
    const one = await getJSON(`${PW}/sets/OP17`, { 'X-API-Key': PW_KEY }).catch(e => ({ err: e.message })); PW_LEFT--;
    report.push(`sets/OP17 : clés ${Object.keys(one).join(',')} ; ${JSON.stringify(Object.fromEntries(Object.entries(one).filter(([k]) => !Array.isArray(one[k]) && typeof one[k] !== 'object'))).slice(0, 300)}`);
    const C = listOf(one).length ? listOf(one) : (one.data?.cards || one.cards || []);
    report.push(`  ${C.length} cartes ; DON : ${C.filter(c => /don/i.test(c.card_type || c.rarity || '')).map(c => c.name + ' [' + c.id.slice(-6) + '] ' + (c.tcgplayer?.prices?.market_price ?? '')).join(' ; ').slice(0, 1500)}`);
    const im = await fetch(`https://api.pokewallet.io/images/${C.find(c => /don/i.test(c.card_type || ''))?.id}`, { headers: { 'X-API-Key': PW_KEY } }); PW_LEFT--;
    report.push(`image : ${im.status} ${im.headers.get('content-type')} ${(await im.arrayBuffer()).byteLength}`);
  } catch (e) { report.push('PokéWallet : ' + e.message); }
}
if (only === 'op-pack-probe') {   // produits scellés d'une extension One Piece et leurs prix (diagnostic)
  const [P, G, N] = await Promise.all(['productList/products_singles_18.json', 'priceGuide/price_guide_18.json', 'productList/products_nonsingles_18.json'].map(f => getJSON(CMS + f)));
  const pz = {}, gz = {}; for (const x of G.priceGuides || []) { pz[x.idProduct] = first(x.trend, x.avg7, x.avg30, x.avg); gz[x.idProduct] = x; }
  const ex = {}; for (const x of P.products || []) { const m = /\((OP18|OP-18|OP17|OP-17)-?\d{3}\)/.exec(x.name.replace('OP18-', 'OP18-')); if (/\(OP18-\d{3}\)/.test(x.name)) ex[x.idExpansion] = (ex[x.idExpansion] || 0) + 1; }
  report.push('Extensions des cartes OP18 : ' + JSON.stringify(ex));
  for (const x of (N.products || []).filter(x => ex[x.idExpansion] || /OP-?18|dominance|domination/i.test(x.name)))
    report.push(`  ${x.idProduct} exp${x.idExpansion} ${x.name} [${x.categoryName}] → ${pz[x.idProduct] ?? '-'} € (trend ${gz[x.idProduct]?.trend} low ${gz[x.idProduct]?.low} avg7 ${gz[x.idProduct]?.avg7} avg30 ${gz[x.idProduct]?.avg30})`);
}
if (only === 'pack-probe') {   // diagnostic : tous les boosters One Piece, Pokémon, Riftbound avec tendance, offre la plus basse, moyennes et boîte
  for (const gid of [18, 6, 22]) {
    const [N, G] = await Promise.all([`productList/products_nonsingles_${gid}.json`, `priceGuide/price_guide_${gid}.json`].map(f => getJSON(CMS + f)));
    const gz = {}; for (const x of G.priceGuides || []) gz[x.idProduct] = x;
    const L = (N.products || []).filter(x => /\sBooster(\s*\(French\))?$/i.test(x.name.trim()) && !/asia|sleeved|jumbo/i.test(x.name) && gz[x.idProduct]).sort((a, b) => b.idProduct - a.idProduct).slice(0, gid === 6 ? 25 : 18);
    for (const x of L) { const g = gz[x.idProduct], b = gz[boxOf(N, x)?.idProduct];
      report.push(`  [${gid}] ${x.name} : tendance ${g.trend} · basse ${g.low} · moy7 ${g.avg7} · moy30 ${g.avg30} · boîte ${b ? first(b.trend, b.low) : '-'} → retenu ${packPz(g, b, gid)}`); }
  }
}
if (only === 'pack-audit') {   // diagnostic : chaque booster connu de l'appli, le produit Cardmarket retenu et son prix
  await cmOnePiece().catch(() => {});
  const NOPACK = /^(PR(?!E$|C$)|MEE$|MEP$|SVE$|SVP$)/, todo = [];
  for (const code of Object.keys(await pcdx())) if (!NOPACK.test(code)) todo.push({ tcg: 'pokemon', sid: code, ext: (await pcdx())[code].name });
  for (const k of ['onepiece', 'riftbound']) for (const x of (await readJSON(path.join(ROOT, k, 'sets.json'), { sets: [] })).sets) todo.push({ tcg: k, sid: x.id, ext: x.name });
  for (const s of todo) { const p = await packPrice(s, true).catch(e => ({ err: e.message }));
    report.push(`AUDIT|${s.tcg}|${s.sid}|${s.ext}|${p?.name || ''}|${p?.pn ?? ''}|${(p?.dbg || []).join('|')}`); }
}
if (only === 'cm-probe') {
  for (const S of [g?.S, ...accounts.map(a => a.data)].filter(Boolean)) for (const s of [...(S.sealed || []), ...(S.wpacks || [])].filter(s => !s.del)) {
    const p = await packPrice(s).catch(e => ({ err: e.message })); report.push(`booster ${s.tcg} (${s.sid || '-'}) → ${p ? (p.err || `${p.name} ${p.pn} €`) : 'rien'}`);
  }
  if (0)
  for (const gid of [6, 19, 20, 21, 22, 23, 24, 25]) {
    const N = await getJSON(CMS + `productList/products_nonsingles_${gid}.json`).catch(() => null); if (!N) { report.push(`jeu ${gid} : rien`); continue; }
    const L = N.products || [], B = L.filter(x => /booster/i.test(x.name) && !/box|display|case|bundle|blister|collection|tin/i.test(x.name));
    report.push(`jeu ${gid} : ${L.length} produits, clés ${Object.keys(L[0] || {}).join(',')}, catégories ${[...new Set(L.map(x => x.categoryName))].slice(0, 12).join(' / ')}`);
    for (const x of B.sort((a, b) => b.idProduct - a.idProduct).slice(0, 25)) report.push(`  ${x.idProduct} exp${x.idExpansion} ${x.name} [${x.categoryName}]`);
  }
}
// images de l'accueil (S.logos) : export pour retouche, puis renvoi des images retouchées depuis img/logos/
if (only === 'logos-get' && accounts.length) {
  const out = path.resolve(ROOT, '..', 'img', 'logos-src'); await fs.mkdir(out, { recursive: true });
  for (const [i, a] of accounts.entries()) for (const [k, v] of Object.entries(a.data?.logos || {})) { const m = /^data:image\/(\w+);base64,(.*)$/.exec(v?.d || ''); if (m) { await fs.writeFile(`${out}/compte${i + 1}-${k}.${m[1]}`, Buffer.from(m[2], 'base64')); report.push(`Compte ${i + 1} : image ${k} exportée`); } }
}
if (g && only === 'logos-get') {
  const out = path.resolve(ROOT, '..', 'img', 'logos-src'); await fs.mkdir(out, { recursive: true });
  for (const [k, v] of Object.entries(g.S.logos || {})) { const m = /^data:image\/(\w+);base64,(.*)$/.exec(v?.d || ''); if (m) { await fs.writeFile(`${out}/${k}.${m[1]}`, Buffer.from(m[2], 'base64')); report.push(`Image ${k} exportée`); } }
}
if (g && only === 'logos-set') {
  const dir = path.resolve(ROOT, '..', 'img', 'logos'), now = await loadGist(), cur = now?.S || g.S;
  cur.logos = cur.logos || {};
  for (const f of await fs.readdir(dir).catch(() => [])) {
    const m = /^(\w+)\.(webp|png)$/.exec(f); if (!m) continue;
    cur.logos[m[1]] = { d: `data:image/${m[2]};base64,` + (await fs.readFile(path.join(dir, f))).toString('base64'), u: Date.now(), cut: 1 };
    report.push(`Image ${m[1]} envoyée vers l’appli`);
  }
  await gh('/gists/' + g.id, { method: 'PATCH', body: JSON.stringify({ files: { [FN]: { content: JSON.stringify(cur) } } }) });
}
if (only === 'vis') { await opDon().catch(e => report.push('DON!! : erreur ' + e.message)); await opVis(5000).catch(e => report.push('Empreintes : erreur ' + e.message)); await opVis(5000, 'naruto', 'Naruto').catch(e => report.push('Empreintes Naruto : erreur ' + e.message)); await opVis(5000, 'riftbound', 'Riftbound').catch(e => report.push('Empreintes Riftbound : erreur ' + e.message)); await pkVis(25000).catch(e => report.push('Empreintes Pokémon : erreur ' + e.message)); }
if (only === 'all' || only === 'data') {
  await releases().catch(e => report.push('Sorties : erreur ' + e.message));
  if (!skip.has('riftbound')) await riftbound().catch(e => report.push('Riftbound : erreur ' + e.message));
  await riftOfficial().catch(e => report.push('Riftbound (galerie) : erreur ' + e.message));
  await onepiece().catch(e => report.push('One Piece : erreur ' + e.message));
  await opDon().catch(e => report.push('One Piece · DON!! : erreur ' + e.message));
  await opVis().catch(e => report.push('Empreintes One Piece : erreur ' + e.message));
  await naruto(new Set([...Object.keys(g?.S?.cards || {}), ...accounts.flatMap(a => Object.keys(a.data?.cards || {}))])).catch(e => report.push('Naruto : erreur ' + e.message));
  // empreintes visuelles pour le scan : Naruto et Riftbound aussi (après la mise à jour de leurs listes)
  await opVis(3000, 'naruto', 'Naruto').catch(e => report.push('Empreintes Naruto : erreur ' + e.message));
  await opVis(3000, 'riftbound', 'Riftbound').catch(e => report.push('Empreintes Riftbound : erreur ' + e.message));
  await pkVis(4000).catch(e => report.push('Empreintes Pokémon : erreur ' + e.message));
}
if (only === 'all' || only === 'data' || only === 'prices') {
  const want = new Set(); for (const S of [g?.S, ...accounts.map(a => a.data)].filter(Boolean)) for (const [id, e] of Object.entries(S.cards || {})) if (id.startsWith('naruto:') && (qty(e) > 0 || e.w)) want.add(id);
  await narutoPrices(want).catch(e => report.push('Naruto · prix : erreur ' + e.message));
}
if (only === 'all' || only === 'data' || only === 'prices' || only === 'packs') await cmOnePiece().catch(e => report.push('One Piece · prix Cardmarket : erreur ' + e.message));
if (only === 'all') await meta().catch(e => report.push('Méta : erreur ' + e.message));
if (only === 'all' || only === 'data' || only === 'prices' || only === 'packs') await packTable().catch(e => report.push('Prix des boosters : erreur ' + e.message));
if (g && (only === 'all' || only === 'prices')) {
  await prices(g.S);
  // on relit le gist juste avant d'écrire pour ne rien écraser fait entre-temps dans l'appli
  const now = await loadGist();
  const cur = mergeNight(now?.S || g.S, g.S);
  await gh('/gists/' + g.id, { method: 'PATCH', body: JSON.stringify({ files: { [FN]: { content: JSON.stringify(cur) } } }) });
}
if (SB_URL && /^sb_publishable_/.test(SB_SVC)) report.push('Comptes : SUPABASE_SERVICE_KEY contient la clé publishable, il faut la clé secret (sb_secret_…)');
else if (SB_URL) report.push(SB_SVC ? `Comptes : ${accounts.filter(a => a.data?.cards).length} collection(s) dans Supabase` : 'Comptes : secret SUPABASE_SERVICE_KEY absent');
if (only === 'all') await opParallels().catch(e => report.push('Parallèles One Piece : erreur ' + e.message));
if (accounts.length && (only === 'all' || only === 'prices')) {
  let n = 0;
  for (const a of accounts) {
    if (!a.data?.cards) continue;
    try {
      await prices(a.data, 'Compte ' + (++n));
      const cur = mergeNight((await sbOne(a.user_id)) || a.data, a.data);
      await sb(`collections?user_id=eq.${a.user_id}`, { method: 'PATCH', body: JSON.stringify({ data: cur, updated_at: new Date().toISOString() }) });
    } catch (e) { report.push(`Compte ${n} : erreur ${e.message}`); }
  }
}
if (SB_URL && SB_SVC && !/^sb_publishable_/.test(SB_SVC) && only === 'all') {
  for (const [fn, lab] of [['night_backup', 'Sauvegardes du jour'], ['night_alerts', 'Alertes « souhait dispo chez un ami »'], ['night_price_alerts', 'Alertes « prix cible atteint »'], ['night_big_cards', 'Annonces « belle carte scannée »']]) {
    try { const n = await sb('rpc/' + fn, { method: 'POST', body: '{}', headers: { Prefer: '' } }); report.push(`${lab} : ${n ?? 0}`); }
    catch (e) { report.push(`${lab} : ${/42883|Could not find|PGRST202/.test(e.message) ? 'script SQL pas encore installé' : 'erreur ' + e.message}`); }
  }
}
/* ---------- sauvegarde externe : copie chiffrée de toute la base, gardée 30 jours dans les artefacts GitHub ----------
   Chiffrement AES-256-GCM avec le secret BACKUP_KEY (connu seulement d'Adrien) : sans lui, le fichier est illisible,
   même pour quelqu'un qui le téléchargerait. Restauration : node scripts/restaurer.mjs fichier.bin (voir ce script). */
async function offsiteBackup() {
  const KEY = process.env.BACKUP_KEY || '';
  if (!KEY) { report.push('Sauvegarde externe : ajoute le secret BACKUP_KEY pour l’activer'); return; }
  const { createCipheriv, randomBytes, scryptSync } = await import('node:crypto'), { gzipSync } = await import('node:zlib');
  const all = async t => { const out = []; for (let o = 0; ; o += 1000) { const r = await sb(`${t}?select=*&order=${t === 'collections' ? 'user_id' : t === 'friendships' ? 'id' : t === 'notif_prefs' ? 'user_id' : 'id'}&limit=1000&offset=${o}`, { headers: { Prefer: '' } }) || []; out.push(...r); if (r.length < 1000) return out; } };
  const dump = { at: new Date().toISOString(), tables: {} };
  for (const t of ['profiles', 'collections', 'friendships', 'notif_prefs']) { try { dump.tables[t] = await all(t); } catch (e) { dump.tables[t] = { erreur: e.message }; } }
  const salt = randomBytes(16), iv = randomBytes(12), key = scryptSync(KEY, salt, 32), c = createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([c.update(gzipSync(Buffer.from(JSON.stringify(dump)))), c.final()]);
  const f = `/tmp/sauvegarde/classeur-tcg-${ymd()}.bin`; await fs.mkdir(path.dirname(f), { recursive: true });
  await fs.writeFile(f, Buffer.concat([Buffer.from('CTCG1'), salt, iv, c.getAuthTag(), enc]));
  report.push(`Sauvegarde externe : ${dump.tables.collections?.length ?? 0} collections, ${Math.round(enc.length / 1024)} Ko chiffrés`);
}
if (SB_URL && SB_SVC && !/^sb_publishable_/.test(SB_SVC) && only === 'all') await offsiteBackup().catch(e => report.push('Sauvegarde externe : erreur ' + e.message));

/* ---------- notifications sur le téléphone : mises en file maintenant, envoyées à 9 h ---------- */
async function pushNight() {
  const enq = (u, kind, key, title, body, url) => sb('rpc/push_enqueue', { method: 'POST', headers: { Prefer: '' }, body: JSON.stringify({ p_user: u, p_kind: kind, p_key: key, p_title: title, p_body: body, p_url: url }) }).catch(() => false);
  const eur = v => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',') + ' €';
  const now = new Date(), today = ymd(now), day = now.getUTCDay(), plus = n => ymd(new Date(now.getTime() + n * 864e5));
  const week = (() => { const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); const y = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)); return d.getUTCFullYear() + '-S' + Math.ceil(((d - y) / 864e5 + 1) / 7); })();
  const at = (h, d) => { let v = null; for (const [t, x] of h || []) if (t <= d) v = x; return v; };
  const tcgOf = (id, e) => e?.tcg || (id.includes(':') ? id.split(':')[0] : 'pokemon');
  const REL = (await readJSON(path.join(ROOT, 'releases.json'), { list: [] })).list || [];
  const old = new Set((REL0.list || []).map(r => r.id)), fresh = REL.filter(r => !old.has(r.id) && r.date >= today);
  let pseudo = {}, friends = [];
  try { pseudo = Object.fromEntries((await sb('profiles?select=id,pseudo', { headers: { Prefer: '' } }) || []).map(p => [p.id, p.pseudo])); } catch (e) {}
  try { friends = await sb('friendships?status=eq.accepted&select=requester,addressee', { headers: { Prefer: '' } }) || []; } catch (e) {}
  const data = Object.fromEntries(accounts.filter(a => a.data?.cards).map(a => [a.user_id, a.data]));
  let n = 0;
  for (const [u, S] of Object.entries(data)) {
    const mine = S.ui?.tcgs?.length ? new Set(S.ui.tcgs) : null, okT = t => !mine || mine.has(t);
    // forte hausse d'une de tes cartes (le lundi, sur 7 jours, cartes d'au moins 5 €)
    if (day === 1) {
      const up = [];
      for (const [id, e] of Object.entries(S.cards || {})) { if (!qty(e)) continue; const h = S.hist?.c?.[id], v1 = at(h, today), v0 = at(h, plus(-7)); if (v1 >= 5 && v0 > 0 && v1 / v0 >= 1.3) up.push({ e, v1, p: Math.round((v1 / v0 - 1) * 100) }); }
      up.sort((a, b) => b.p - a.p);
      if (up.length) { const t = up[0]; if (await enq(u, 'hausse', 'hausse:' + week, up.length > 1 ? `${up.length} de tes cartes s'envolent` : 'Une de tes cartes s’envole', `${t.e.name || 'Une carte'} a pris +${t.p} % cette semaine (${eur(t.v1)})` + (up.length > 1 ? ` et ${up.length - 1} autre${up.length > 2 ? 's' : ''}` : ''), '#tableau')) n++; }
    }
    // bilan du mois (le 1er)
    if (now.getUTCDate() === 1) {
      const v1 = at(S.hist?.total, today), v0 = at(S.hist?.total, plus(-30));
      if (v1 > 0) { const d = v0 ? v1 - v0 : 0; if (await enq(u, 'bilan', 'bilan:' + today.slice(0, 7), 'Bilan de ta collection', `Ta collection vaut ${eur(v1)}` + (v0 ? ` (${d >= 0 ? '+' : '−'}${eur(Math.abs(d))} ce mois-ci)` : ''), '#tableau')) n++; }
    }
    // sortie qui approche (3 jours avant et le jour même) : sorties de l'appli + celles ajoutées par le joueur
    const rels = [...REL, ...(S.releases || []).filter(r => !r.del)];
    const seen = new Set();
    for (const r of rels) {
      if (!r?.date || seen.has(r.id) || !okT(r.tcg || 'pokemon')) continue; seen.add(r.id);
      const k = r.date === today ? 0 : r.date === plus(3) ? 3 : -1; if (k < 0) continue;
      if (await enq(u, 'sortie', `sortie:${r.id}:${k}`, k ? 'Sortie dans 3 jours' : 'Sortie aujourd’hui', k ? `${r.name} sort dans 3 jours.` : `${r.name} sort aujourd’hui !`, '#accueil')) n++;
    }
    // nouvelle sortie annoncée
    const fr = fresh.filter(r => okT(r.tcg || 'pokemon'));
    if (fr.length) { if (await enq(u, 'annonce', 'annonce:' + fr.map(r => r.id).join(','), fr.length > 1 ? `${fr.length} nouvelles sorties annoncées` : 'Nouvelle sortie annoncée', fr.slice(0, 3).map(r => `${r.name}, le ${r.date.split('-').reverse().join('/')}`).join(' · '), '#accueil')) n++; }
    // un ami possède une carte de tes souhaits (le lundi)
    if (day === 1) {
      const wish = Object.entries(S.cards || {}).filter(([, e]) => e?.w && !qty(e));
      const hits = [];
      for (const f of friends) { const o = f.requester === u ? f.addressee : f.addressee === u ? f.requester : null; const F = o && data[o]; if (!F) continue;
        for (const [id, e] of wish) if (qty(F.cards?.[id]) > 0) hits.push({ who: pseudo[o] || 'Un ami', name: e.name || id }); }
      if (hits.length) { const h = hits[0]; if (await enq(u, 'ami_souhait', 'amisouhait:' + week, 'Chez tes amis', `${h.who} possède ${h.name}, qui est dans tes souhaits` + (hits.length > 1 ? ` (+${hits.length - 1} autre${hits.length > 2 ? 's' : ''})` : '') + '.', '#amis')) n++; }
    }
  }
  let p = 0; try { p = await sb('rpc/night_push_prices', { method: 'POST', body: '{}', headers: { Prefer: '' } }) || 0; } catch (e) { if (!/42883|Could not find|PGRST202/.test(e.message)) report.push('Notifications prix : erreur ' + e.message); else { report.push('Notifications : script SQL pas encore installé'); return; } }
  await sb('rpc/push_flush', { method: 'POST', body: '{}' }).catch(() => {});
  report.push(`Notifications préparées : ${n + p} (envoi à 9 h)`);
}
if (SB_URL && SB_SVC && !/^sb_publishable_/.test(SB_SVC) && only === 'all') await pushNight().catch(e => report.push('Notifications : erreur ' + e.message));
log(report.map(l => '• ' + l).join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) await fs.appendFile(process.env.GITHUB_STEP_SUMMARY, '### Relevé de nuit\n' + report.map(l => '- ' + l).join('\n') + '\n');
