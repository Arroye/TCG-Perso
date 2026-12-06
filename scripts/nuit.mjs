// Relevé de nuit du Classeur TCG (lancé chaque nuit par GitHub Actions).
// 1. Met à jour les listes de cartes Riftbound (RiftHunt) et One Piece (PokéWallet) dans data/.
// 2. Relève les prix Cardmarket des cartes possédées ou souhaitées et des boosters,
//    puis enregistre la valeur du jour dans le gist de la collection.
// Secrets : GIST_TOKEN (jeton GitHub, droit « gist ») et POKEWALLET_KEY (facultatif, pour One Piece).
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.env.DATA_DIR || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'data');
const GIST_TOKEN = process.env.GIST_TOKEN || '';
const PW_KEY = process.env.POKEWALLET_KEY || '';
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
    nonfoil: fin.length ? fin.some(f => !/foil/i.test(f)) : true
  };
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
    try {
      for (let p = 0; url && p < 20; p++) {
        const j = await getJSON(url);
        listOf(j).forEach(c => cards.push(rhCard(c, code)));
        url = j.has_more && j.next_page ? new URL(j.next_page, RH).href : null;
        await sleep(300);
      }
    } catch (e) { if (!/404/.test(e.message)) log('  ! Riftbound', code, e.message); }
    if (!cards.length) continue;
    cards.sort((a, b) => a.lid.localeCompare(b.lid, 'fr', { numeric: true }));
    const art = cards.find(c => /showcase|epic/i.test(c.rar) && c.img) || cards.find(c => c.img);
    await writeJSON(path.join(dir, code + '.json'), { id: code, tcg: 'riftbound', name: s.name, updated: ymd(), cards });
    out.push({ id: code, name: s.name, date: s.released_at || s.release_date || '', total: cards.length, art: art?.img || '' });
  }
  out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  await writeJSON(path.join(dir, 'sets.json'), { updated: ymd(), source: 'RiftHunt', sets: out });
  report.push(`Riftbound : ${out.length} extensions, ${out.reduce((a, s) => a + s.total, 0)} cartes`);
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
async function onepiece(S) {
  if (!PW_KEY) { report.push('One Piece : ignoré (secret POKEWALLET_KEY absent)'); return; }
  const H = { 'X-API-Key': PW_KEY };
  const dir = path.join(ROOT, 'onepiece');
  const prev = await readJSON(path.join(dir, 'sets.json'), { sets: [] });
  const raw = listOf(await getJSON(PW + '/sets', H)); PW_LEFT--;
  const sets = raw.filter(s => !s.language || /^en/i.test(s.language)).map(s => ({
    id: String(s.set_code || s.set_id || s.group_id), name: s.name, date: s.release_date || '', total: s.card_count || s.total || 0, sealed: s.sealed_count || 0
  })).filter(s => s.id);
  const old = Object.fromEntries((prev.sets || []).map(s => [s.id, s]));
  // d'abord les extensions où Adrien a des cartes, des souhaits ou des boosters, puis les plus anciennes mises à jour
  const mine = new Set();
  for (const [id, e] of Object.entries(S?.cards || {})) if (id.startsWith('onepiece:')) mine.add(e.set);
  for (const s of S?.sealed || []) if (s.tcg === 'onepiece' && !s.del) { const m = sets.find(x => norm(x.name) === norm(s.ext) || norm(s.ext).includes(norm(x.id))); if (m) mine.add(m.id); }
  const order = sets.slice().sort((a, b) => (mine.has(b.id) - mine.has(a.id)) || String(old[a.id]?.updated || '').localeCompare(String(old[b.id]?.updated || '')));
  // les listes changent peu : une extension est relue au plus une fois par semaine (chaque jour pour les tiennes),
  // et on laisse au moins 45 requêtes pour les prix de tes cartes
  const age = id => old[id]?.updated ? (Date.now() - Date.parse(old[id].updated)) / 864e5 : 999;
  let done = 0;
  for (const s of order) {
    if (PW_LEFT <= 45) break;
    if (age(s.id) < (mine.has(s.id) ? 1 : 7)) continue;
    const cards = [], sealed = [];
    try {
      for (let page = 1; page <= 5 && PW_LEFT > 45; page++) {
        const j = await getJSON(`${PW}/sets/${encodeURIComponent(s.id)}?page=${page}&limit=200`, H); PW_LEFT--;
        const L = listOf(j);
        for (const c of L) {
          const ci = c.card_info || c;
          if ((ci.product_type || c.product_type) === 'sealed') { sealed.push({ name: ci.name, pn: pwPrice(c.cardmarket, false) }); continue; }
          const n = ci.card_number || '';
          cards.push({ id: 'onepiece:' + (c.id || n), lid: n, name: ci.name || '?', img: opImg(String(n).split(/\s|_/)[0]), rar: ci.rarity || '', cat: ci.card_type || '', pn: pwPrice(c.cardmarket, false), pf: null });
        }
        const pg = j.pagination || j.meta || {};
        if (L.length < 200 || (pg.total_pages && page >= pg.total_pages)) break;
        await sleep(400);
      }
    } catch (e) { log('  ! One Piece', s.id, e.message); continue; }
    if (!cards.length && !sealed.length) continue;
    cards.sort((a, b) => a.lid.localeCompare(b.lid, 'en', { numeric: true }));
    await writeJSON(path.join(dir, s.id + '.json'), { id: s.id, tcg: 'onepiece', name: s.name, updated: ymd(), cards, sealed });
    const art = cards.find(c => /^(SEC|SP|L)$/i.test(c.rar)) || cards[0];
    old[s.id] = { ...s, total: cards.length || s.total, art: art?.img || '', updated: ymd() };
    done++;
  }
  report.push(`One Piece : ${done} extensions relues`);
  const list = sets.map(s => old[s.id] ? { ...old[s.id], name: s.name, date: s.date } : null).filter(Boolean)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  await writeJSON(path.join(dir, 'sets.json'), { updated: ymd(), source: 'PokéWallet', sets: list });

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
async function prices(S) {
  report.push(`Gist : ${Object.keys(S.cards || {}).length} fiches de cartes, ${(S.sealed || []).filter(s => !s.del).length} lots de boosters`);
  S.hist = Object.assign({ total: [], c: {}, cv: [], sv: [] }, S.hist || {});
  const today = ymd(), ids = Object.keys(S.cards || {}).filter(id => qty(S.cards[id]) > 0 || S.cards[id].w);
  // Pokémon : TCGdex
  const pk = ids.filter(id => !id.includes(':'));
  let okP = 0;
  await pool(pk, 6, async id => {
    const d = await getJSON('https://api.tcgdex.net/v2/fr/cards/' + encodeURIComponent(id));
    const z = tcgdexPz(d), e = S.cards[id];
    Object.assign(e, { pn: z.pn, ph: z.ph, pr: z.pr, pt: today });
    if (z.pn != null) S.hist.c[id] = addHist(S.hist.c[id], z.pn);
    okP++;
  });
  // autres TCG : fichiers data/ tout juste mis à jour
  let okX = 0; const files = {};
  for (const id of ids.filter(i => i.includes(':'))) {
    const e = S.cards[id], tcg = id.split(':')[0];
    if (!e.set || tcg === 'naruto') continue;
    const f = path.join(ROOT, tcg, e.set + '.json');
    files[f] ??= await readJSON(f, null);
    const c = files[f]?.cards?.find(x => x.id === id);
    if (!c) continue;
    if (tcg === 'onepiece' && c.pn == null && PW_KEY && PW_LEFT > 2) {
      // les listes gratuites n'ont pas de prix : on lit la fiche de la carte
      try {
        const d = await getJSON(`${PW}/cards/${encodeURIComponent(id.slice(9))}`, { 'X-API-Key': PW_KEY }); PW_LEFT--;
        const card = d.data && !Array.isArray(d.data) ? d.data : d;
        if (process.env.DEBUG_OP && !globalThis.__dbg) { globalThis.__dbg = 1; log('EXEMPLE FICHE ONE PIECE ' + JSON.stringify(d).slice(0, 3000)); }
        c.pn = pwPrice(card.cardmarket, false); c.pf = null;
        await sleep(300);
      } catch (x) { log('  ! prix One Piece', id, x.message); }
    }
    Object.assign(e, { pn: c.pn, ph: c.pf ?? c.pn, pr: c.pn, pt: today });
    if (c.pn != null) S.hist.c[id] = addHist(S.hist.c[id], c.pn);
    okX++;
  }
  // boosters : prix Cardmarket d'un booster quand la source en donne un
  let okB = 0;
  for (const s of (S.sealed || []).filter(s => !s.del && s.tcg === 'onepiece')) {
    const sets = (await readJSON(path.join(ROOT, 'onepiece', 'sets.json'), { sets: [] })).sets;
    const m = sets.find(x => s.sid === x.id || norm(s.ext) === norm(x.name) || norm(s.ext).includes(norm(x.id)));
    if (!m) continue;
    const f = await readJSON(path.join(ROOT, 'onepiece', m.id + '.json'), null);
    let pack = (f?.sealed || []).filter(p => p.pn != null && /booster/i.test(p.name) && !/box|case|display/i.test(p.name))[0];
    if (!pack && PW_KEY && PW_LEFT > 3) try {
      const j = await getJSON(`${PW}/search?q=${encodeURIComponent(m.name + ' booster pack')}&limit=20`, { 'X-API-Key': PW_KEY }); PW_LEFT--;
      const hit = listOf(j).find(c => ((c.card_info || c).product_type === 'sealed') && /booster pack/i.test((c.card_info || c).name) && !/box|case|display/i.test((c.card_info || c).name));
      let pn = hit ? pwPrice(hit.cardmarket, false) : null;
      if (hit && pn == null) { const d = await getJSON(`${PW}/cards/${encodeURIComponent(hit.id)}`, { 'X-API-Key': PW_KEY }); PW_LEFT--; pn = pwPrice((d.data && !Array.isArray(d.data) ? d.data : d).cardmarket, false); }
      if (pn != null) pack = { name: (hit.card_info || hit).name, pn };
    } catch (x) { log('  ! booster One Piece', s.ext, x.message); }
    if (!pack) continue;
    s.cur = pack.pn; s.curAt = today; s.ph = addHist(s.ph, pack.pn); s.auto = 'Cardmarket'; s.u = Date.now(); okB++;
  }
  // valeur du jour
  let cv = 0, sc = 0;
  for (const e of Object.values(S.cards || {})) if (qty(e) > 0) cv += val(e);
  for (const s of (S.sealed || []).filter(s => !s.del)) sc += s.qty * (s.cur ?? s.buy ?? 0);
  const r = x => Math.round(x * 100) / 100;
  if (cv > 0) S.hist.cv = addHist(S.hist.cv, r(cv));
  if (sc > 0) S.hist.sv = addHist(S.hist.sv, r(sc));
  if (cv + sc > 0) S.hist.total = addHist(S.hist.total, r(cv + sc));
  S.night = { at: new Date().toISOString(), cards: okP + okX, packs: okB };
  report.push(`Prix : ${okP} cartes Pokémon, ${okX} autres cartes, ${okB} boosters · valeur des cartes ${r(cv)} €, boosters ${r(sc)} €`);
}

/* ---------- programme ---------- */
const only = process.argv[2] || 'all';
const g = await loadGist().catch(e => { log('! gist :', e.message); return null; });
if (!g) report.push(GIST_TOKEN ? 'Gist introuvable : synchronise d’abord l’appli une fois.' : 'Prix : ignorés (secret GIST_TOKEN absent)');
if (only === 'all' || only === 'data') {
  await riftbound().catch(e => report.push('Riftbound : erreur ' + e.message));
  await onepiece(g?.S).catch(e => report.push('One Piece : erreur ' + e.message));
}
if (g && (only === 'all' || only === 'prices')) {
  await prices(g.S);
  // on relit le gist juste avant d'écrire pour ne rien écraser fait entre-temps dans l'appli
  const now = await loadGist();
  const cur = now?.S || g.S;
  for (const [id, e] of Object.entries(g.S.cards)) if (cur.cards?.[id] && e.pt) Object.assign(cur.cards[id], { pn: e.pn, ph: e.ph, pr: e.pr, pt: e.pt });
  for (const s of g.S.sealed || []) { const c = (cur.sealed || []).find(x => x.id === s.id); if (c && s.auto) Object.assign(c, { cur: s.cur, curAt: s.curAt, ph: s.ph, auto: s.auto, u: Math.max(c.u || 0, s.u) }); }
  const mh = (p, q) => { const m = {}; for (const [d, v] of [...(p || []), ...(q || [])]) m[d] = v; return Object.entries(m).sort((x, y) => x[0].localeCompare(y[0])); };
  cur.hist = cur.hist || {}; cur.hist.c = cur.hist.c || {};
  for (const k of ['total', 'cv', 'sv']) cur.hist[k] = mh(cur.hist[k], g.S.hist[k]);
  for (const id of Object.keys(g.S.hist.c)) cur.hist.c[id] = mh(cur.hist.c[id], g.S.hist.c[id]);
  cur.night = g.S.night;
  await gh('/gists/' + g.id, { method: 'PATCH', body: JSON.stringify({ files: { [FN]: { content: JSON.stringify(cur) } } }) });
}
log(report.map(l => '• ' + l).join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) await fs.appendFile(process.env.GITHUB_STEP_SUMMARY, '### Relevé de nuit\n' + report.map(l => '- ' + l).join('\n') + '\n');
