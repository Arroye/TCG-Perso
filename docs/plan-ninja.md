# Plan « ninja » — comptes, amis, échanges (à lancer sur PC)

1. Comptes Supabase (projet dédié dans le compte Supabase existant d'Adrien)
   - Écran Créer un compte / Se connecter / Mot de passe oublié (Réglages)
   - Collection stockée par compte, lecture limitée à son propriétaire (RLS)
   - Migration de la collection actuelle (gist) vers le compte d'Adrien ; gist gardé quelques semaines en secours
   - Relevé de nuit : prix de toutes les cartes de tous les comptes (une fois par carte), courbes par compte
2. Amis
   - Pseudo par compte, demande d'ami + acceptation obligatoire
   - Consultation seule de la collection et des souhaits de l'ami (classeurs, cartes en couleur / grisées) — bloqué côté serveur
   - Jamais visibles : boosters (scellés et « Mes boosters »), photos, prix d'achat, alertes
   - Réglage « Masquer la valeur de ma collection à mes amis » (total, extensions, cartes) — appliqué côté serveur
   - Échanges possibles : SEULEMENT les doubles (mes doubles dans ses souhaits / ses doubles dans mes souhaits)
3. Barre du bas : « Amis » remplace « Tableau » ; le tableau de bord s'ouvre en touchant la valeur totale de l'accueil
4. Échanges : aucune modification automatique des collections (chacun met à jour à la main)
   - Bouton « Proposer sur Discord » : publie dans le salon #échanges du serveur Discord de l'appli via webhook
   - URL du webhook stockée côté Supabase (fonction serveur), jamais dans le code public
   - Identifiant Discord (numéro) de chacun dans ses réglages pour la mention @ ; pseudo Discord visible sur la fiche
   - Message : « @A propose un échange à @B : carte (EXT n°) contre carte (EXT n°) » + images
À fournir par Adrien : URL et clé publique (anon) du projet Supabase, URL du webhook Discord.
