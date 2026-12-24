# Contexte du projet WhatAuto

Bot WhatsApp (API Cloud officielle de Meta) + Claude + plateforme d'administration, pour une boutique
qui vend au **Cameroun** (base à Douala, indicatif +237) et en **Centrafrique** (Bangui, +236).
Langue de travail avec le propriétaire : **français**.

## Règles métier
- Deux stocks séparés, parfois des produits différents selon le pays : catalogue `offers` par pays (`CM` / `CF`).
- Paiement **à la livraison** dans les deux pays, livraison **gratuite**. Le délai dépend du produit (champ `delivery_delay`).
- Pays libres par boutique (table `countries` : code, nom, indicatif, devise ; onglet « Pays »). Le pays du client est deviné
  par l'indicatif de son numéro parmi les pays de vente du numéro contacté ; sinon `conversations.country_set = false` et l'IA
  le lui demande (`set_delivery_country`), aucune commande avant. Réglages par pays : `location_XX`, `group_XX`, `deposit_XX`.
- Phase actuelle : **un seul numéro**, pour valider le fonctionnement avant d'en ajouter (2 ou 3 prévus).
- Ne jamais utiliser d'API WhatsApp non officielle (QR code / WhatsApp Web) : risque de bannissement.

## Architecture
- **Plusieurs boutiques** (table `shops`, colonne `shop_id` sur numbers, offers, contacts, settings, conversations, orders, knowledge, advisors).
  La boutique n° 1 est celle d'origine (Bbindala Shop), illimitée. `ADMIN_PASSWORD` = administrateur WhatAuto (toutes les boutiques,
  boutique affichée choisie par le cookie `shop`) ; gérants (`advisors.role = 'manager'`) = accès complet à leur boutique sauf numéros ;
  conseillers = leurs conversations. Toute requête d'admin doit filtrer par `req.shopId`.
- Comptes commerçants (table `accounts`, `shops.account_id`) : un compte possède une ou plusieurs boutiques. Après la connexion, le compte
  et l'administrateur WhatAuto arrivent sur « Mes boutiques » (`/api/admin/hub`) et choisissent la boutique de travail (cookie `shop`).
- Inscription en ligne des commerçants (`POST /api/signup`, lien sur la page de connexion) : le compte (identifiant + mot de passe), puis la boutique (nom + langue, réglage `language`), essai `TRIAL_DAYS` (7) jours,
  `SIGNUP_ENABLED=false` pour fermer. Onglet « Démarrage » (étapes) ; le numéro WhatsApp est demandé (`/number-request`) puis connecté par l'administrateur WhatAuto.
- Langue : réglage `language` de la boutique (fr, en, es, pt, ar) = langue des réponses de l'IA, des messages fixes aux clients et des alertes ; interface
  en français ou en anglais (textes écrits en français, traduits à l'affichage par `t()` avec `public/i18n.js` ; tout nouveau texte y va aussi).
  « Mes boutiques » : `accounts.language`. L'administrateur WhatAuto reste en français.
- Interface (`public/index.html`) : menu à gauche sur ordinateur, barre d'onglets en bas sur téléphone, icônes SVG et alertes façon messagerie
  (fenêtres d'alerte, notifications via `public/sw.js`, application installable `manifest.webmanifest`). Fiche client dans les conversations,
  avec création de commande par l'équipe (`POST /conversations/:id/order`).
- Abonnement : `shops.paid_until` (vide = illimité), rappels WhatsApp 3 jours avant, IA et accès coupés `GRACE_DAYS` (5) jours après.
  Formules (`PLANS` : starter 500, pro 2000, business illimité ; `shops.plan`, `shops.conv_limit`) : conversations du mois = clients différents ayant écrit
  depuis le 1er ; alertes WhatsApp à 80 % et 100 % (`shops.usage_alert`), l'IA n'est jamais bloquée. Coût réel de l'IA par boutique et par jour : table `ai_usage`
  (jetons de chaque appel × `AI_PRICES`, affiché en FCFA avec `USD_TO_FCFA`).
- `server.js` : Express + PostgreSQL + SDK Anthropic. Webhook `/webhook` (signature `X-Hub-Signature-256`
  vérifiée avec `APP_SECRET`), API d'admin `/api/admin/*` (cookie de session), interface statique `public/index.html`.
- Claude (modèle `CLAUDE_MODEL`, par défaut `claude-haiku-5-5`) dispose de deux outils : `create_order` et `request_human`.
- Mode humain : l'IA se tait pour ce client, l'équipe est alertée (Telegram) et répond depuis la plateforme.
- `docker-compose.yml` : services `app` (port 3000) et `db` (postgres:17). Variables : voir `.env.example`.

## Serveur (VPS Hostinger KVM 2, Ubuntu 24.04, IP 187.124.117.45)
- Déploiement via **Dokploy** (panneau sur le port 3000 de l'hôte, en HTTP pour l'instant).
- Projet Dokploy `WHATAUTO` ; un ancien service `n8n-with-postgres` (n8n.zweey.com) n'est plus nécessaire, il peut être arrêté.
- Domaine prévu pour l'application : `bot.zweey.com` (enregistrement A → 187.124.117.45), service `app`, port 3000, HTTPS Let's Encrypt.
- Le pare-feu Hostinger n'a aucune règle : à durcir (22, 80, 443 ; fermer 3000 une fois Dokploy derrière un domaine HTTPS).
- Les secrets se saisissent dans Dokploy (onglet Environment), **jamais** dans Git ni dans le chat.

## Étapes restantes
1. Déployer le service Compose `whatauto` dans Dokploy et vérifier `https://bot.zweey.com`.
2. Configurer Meta : app Business, numéro, Phone number ID, App Secret, token permanent (utilisateur système),
   webhook `https://bot.zweey.com/webhook` abonné à `messages`, app en mode Live.
3. Renseigner le numéro, les produits et les réglages dans la plateforme, puis tester depuis un téléphone.
4. Pilote réel d'une à deux semaines avec une pub Click-to-WhatsApp, puis phase 2 (relances, photos, notes vocales, statistiques).

## Tests
Pas de suite de tests dans le dépôt. Pour vérifier une modification : `node --check server.js`, puis lancer l'application
contre une base PostgreSQL de test avec des services WhatsApp/Claude simulés (`GRAPH_URL` et `ANTHROPIC_BASE_URL` sont surchargeables).
