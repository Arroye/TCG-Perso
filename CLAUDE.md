# Classeur TCG — mémoire du projet

Appli de collection de cartes (Pokémon, One Piece, Riftbound, Naruto Mythos) créée par Adrien (« Arroye »).
Site : https://arroye.github.io/TCG-Perso/ · dépôt `Arroye/TCG-Perso`, branche `main` (GitHub Pages).
Ce dépôt est **public** : rien de personnel ni de secret dans les fichiers.

## Façon de travailler avec Adrien
- Il parle français et on le tutoie. Il travaille souvent depuis son iPhone 15 Plus ; il n'a pas de Mac.
- **Maquettes avant le code** pour tout changement visuel : 2 ou 3 variantes en capture plein écran, puis on code la variante choisie. Après chaque changement visuel, envoyer une capture **plein écran** (pas un zoom).
- Avant de construire ou corriger une fonction, regarder comment font les applis du marché (Collectr, Dex, TCGplayer…) et comparer.
- Interface sobre : pas de sous-titres explicatifs, comptes compacts (« 4/51 »), le moins de texte possible.
- Visuels officiels nécessaires (logos d'extension, images de produits) : aller les chercher et les ajouter sans demander, depuis les sources officielles prévues pour ça. Ne jamais redessiner un logo ou un personnage protégé.
- Ne pas modifier une tâche planifiée existante sans son accord.

## Sécurité (non négociable)
- Ne jamais demander, afficher ni écrire dans le dépôt : mots de passe, clés API, `.p8`, secrets. Adrien les saisit lui-même dans GitHub (Settings › Secrets), Codemagic, Supabase ou CardNexus.
- Secrets GitHub existants (noms seulement) : `CARDNEXUS_KEY`, `PUSH_SECRET`, `BACKUP_KEY`, plus ceux de Codemagic (`CLE_MDP`, groupe `cle_android`).
- La clé Supabase *publishable* est publique par nature et peut rester dans `js/comptes.js`. Jamais la clé `service_role`.
- Ne jamais créer de compte ni se connecter à sa place ; il se connecte lui-même.
- Ne pas aspirer un site qui l'interdit (robots.txt, Cloudflare) — ex. riftdecks.com est exclu.

## Architecture
- PWA en JavaScript sans framework. `index.html` charge `css/*.css` puis `js/*.js` (ordre important).
  - `base.js` constantes (`APPV`, `TCG`, séries, logos) · `vues.js` routes et écrans · `evenements.js` clics et retour
  - `boosters.js` boosters et listes d'extensions (onglets, dates de sortie J-15) · `decks.js` decks, suggestions, « Préparer le deck »
  - `collection.js` « Toute ma collection » · `accueil2.js` nouvel accueil (essai, compte d'Adrien seulement : 5 touchers sur « Version » dans Plus)
  - `comptes.js` Supabase (auth, profils, amis) · `reglages.js` page Plus · `admin.js` Plus › Inscriptions (admins seulement)
  - `zen.js` + `css/zen.css` thème japonais (verre, fonds) · `notifs.js`, `widgets.js`, `achats.js`, `tuto.js`
- Données publiques dans `data/` (index de cartes, prix, `releases.json`, `meta/` decks du moment) et images dans `img/`.
- Appli iPhone/Android : Capacitor (`mobile/`) qui charge le site ; une modification du site n'exige **pas** de nouveau build. Builds sur Codemagic (`codemagic.yaml`, machines `mac_mini_m2` car Linux n'est pas dans l'offre gratuite). iPhone via TestFlight ; Android en test interne Google Play (`fr.arroye.classeurtcg`, minSdk 24).

## Mettre en ligne une modification du site
1. Monter la version aux **trois** endroits : `js/base.js` `const APPV=N;` · `sw.js` `const V = 'ctcg-app-N'` · `sw.js` `<= N-1))`.
   Tout nouveau fichier JS/CSS s'ajoute aussi dans `index.html` et dans la liste du cache de `sw.js`.
2. Tester localement (serveur `python3 -m http.server`, Playwright, viewport 430×932) : aucune erreur console, capture plein écran.
3. `git pull --rebase origin main` (le relevé de nuit et d'autres sessions poussent aussi), commit en français, push.
4. GitHub Pages met ~10 min ; Adrien vérifie « Version N » en bas de la page Plus.

## Automatismes GitHub Actions
- `nuit.yml` (relevé de nuit ~3 h 17, secours 6 h 43, notifications 9 h) → `scripts/nuit.mjs` : prix, images, decks du moment (noms traduits en français), sauvegardes, notifications. Modes manuels : `meta`, `img-get`, `cn-check`… (workflow_dispatch, entrée `mode`).
- `don.yml` rattrapage des cartes DON!! (se désactive tout seul).
- `captures.yml` (manuel) : captures App Store avec une collection de démo → branche `captures`.
- `discord.yml` : publications automatiques sur Discord (voir plus bas).
- Les workflows qui écrivent dans le dépôt partagent le groupe de concurrence `releve`.

## Supabase (projet `vuavolwsmiknzyooatnv`)
- Scripts SQL dans `supabase/` (à exécuter par Adrien dans SQL Editor) : `schema.sql` (profils, collections), `securite.sql`, `notifications.sql`, `alertes-*.sql`, `discord*.sql`, `forum.sql`, `annonces-cartes.sql`, `etiquette.sql`, `admin.sql` (statistiques d'inscription, table `app_admins`).
- Fonction Edge `supabase/functions/push` (notifications).
- Le connecteur Supabase de Claude Code (`.mcp.json`) est en **lecture seule** : proposer le SQL, Adrien l'exécute.

## CardNexus (prix) — accès ouvert
- API `https://public-api.cardnexus.com/v1`, clé d'application dans le secret `CARDNEXUS_KEY`. Aucune donnée de compte demandée ; Cardmarket/TCGplayer par CardNexus refusés.
- Fiche carte : CardNexus s'il y a une annonce en français (la moins chère, proche du neuf d'abord), sinon Cardmarket, jamais les deux. La valeur de la collection reste calculée avec Cardmarket.
- `scripts/nuit.mjs` (`cn` = relevé seul, `cn-test` = essai sans rien enregistrer, `cn-check` = clé) → table Supabase `cn_prix` (`supabase/cardnexus.sql`) → `js/cardnexus.js` lit une carte à la fois (`cn_carte`).
- Engagements signés : logo + lien CardNexus à côté de chaque prix ; pas de revente ni de publication des données brutes (donc jamais de prix CardNexus dans le dépôt public) ; pas de prix d'autres places de marché à côté.

## Discord « Classeur TCG »
- 📢 Classeur TCG (lecture seule) : 📜-règles, 📅-prochaines-sorties, 🆕-nouveautés
- 💬 Discussions : général, échanges (forum), ouvertures, mes-plus-belles-cartes, devine-le-prix
- 🎴 Jeux : pokémon, one-piece, riftbound, naruto-mythos · 🛠️ L'appli : suggestions, bugs, 🧪-bêta-testeurs (rôle « Bêta-testeur ») · 🔊 Vocal
- Ne jamais cliquer « Synchroniser maintenant » sur 🧪-bêta-testeurs (le salon redeviendrait public).
- Publications automatiques (`scripts/discord.mjs`, webhooks dans les secrets `DISCORD_WEBHOOK_NOUVEAUTES` et `DISCORD_WEBHOOK_SORTIES`) :
  - une entrée ajoutée dans `data/nouveautes.json` est publiée dans 🆕-nouveautés ;
  - une nouvelle date dans `data/releases.json` est annoncée dans 📅-prochaines-sorties, puis rappelée à J-7 et le jour J.
  - Ce qui a déjà été publié est noté dans `data/discord-etat.json`.
- Pour annoncer une mise à jour : ajouter une entrée en tête de `data/nouveautes.json` (`id` unique, `titre`, `points`), ton simple et court, sans mentionner les fonctions réservées à Adrien.

## À faire / en attente
- Nouvel accueil : illustrations des coins de tuiles fournies par Adrien (`img/zen/art/coin-<tcg>.webp`, fond transparent ~520×570, motif en bas à droite).
- Suggestions de decks Riftbound/Naruto : API TopDeck.gg (clé gratuite à créer par Adrien, attribution obligatoire).
- Google Play : test fermé 12 testeurs / 14 jours avant la sortie publique. App Store : soumission.
