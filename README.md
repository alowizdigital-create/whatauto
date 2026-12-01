# WhatAuto : bot WhatsApp + Claude + plateforme d'administration

Une seule application qui :
- reçoit les messages WhatsApp (API Cloud officielle de Meta) sur 1, 2 ou 3 numéros ;
- répond 24h/24 avec Claude, à partir du **catalogue du pays** du numéro (Cameroun ou Centrafrique) ;
- enregistre les **commandes** (paiement à la livraison) après confirmation du client ;
- passe la main à un **conseiller** quand c'est nécessaire et prévient l'équipe sur Telegram ;
- propose une **plateforme web** pour gérer les produits, stocks, délais, numéros, contacts d'alerte et réglages de l'IA, et pour lire et répondre aux conversations.

## 1. Déploiement sur Dokploy

1. Créez un dépôt **GitHub privé** (par exemple `whatauto`) et envoyez-y tous les fichiers de ce dossier. Sur github.com, *Add file → Upload files* suffit.
2. Dans Dokploy : projet **WHATAUTO** → *Create Service* → **Compose**.
   - Provider : **GitHub**, puis choisissez le dépôt et la branche `main`.
   - Compose path : `./docker-compose.yml`
3. Onglet **Environment** : collez les variables de `.env.example` avec vos valeurs.
   Pour générer les secrets (console web Hostinger) : `openssl rand -hex 32`
4. DNS Hostinger : enregistrement `A` `bot` → `187.124.117.45`.
5. Onglet **Domains** → *Add Domain* :
   - Host : `bot.zweey.com`
   - Service : `app`
   - Port : `3000`
   - HTTPS activé, certificat Let's Encrypt
6. **Deploy**, puis ouvrez `https://bot.zweey.com` et connectez-vous avec `ADMIN_PASSWORD`.

## 2. Configuration Meta (WhatsApp Cloud API)

1. Sur developers.facebook.com : *Créer une app* → type **Business** → ajoutez le produit **WhatsApp**.
2. Dans *WhatsApp → Configuration de l'API*, ajoutez et vérifiez vos numéros. Notez le **Phone number ID** de chacun.
3. **Token permanent** : Business Manager → *Utilisateurs système* → créez un utilisateur administrateur, assignez-lui l'app et le compte WhatsApp, puis générez un token avec les permissions `whatsapp_business_messaging` et `whatsapp_business_management`. Il va dans `WHATSAPP_TOKEN`.
4. **App Secret** : *Paramètres de l'app → Général*. Il va dans `APP_SECRET`.
5. **Webhook** : *WhatsApp → Configuration*.
   - URL de rappel : `https://bot.zweey.com/webhook`
   - Token de vérification : la valeur de `VERIFY_TOKEN`
   - Abonnez-vous au champ **messages**.
6. Passez l'app en mode **Live** (publiée).

## 3. Mise en route dans la plateforme

1. **Numéros** : ajoutez chaque numéro avec son pays et son Phone number ID.
2. **Produits** : ajoutez les produits en vente, par pays, avec prix, stock, délai et description.
3. **Réglages** : nom de la boutique, ton, politique de paiement et de livraison, FAQ.
4. **Alertes (optionnel)** : créez un bot Telegram avec @BotFather et mettez son token dans `TELEGRAM_BOT_TOKEN`. Chaque personne écrit `/start` au bot ; récupérez son *chat ID* (par exemple avec @userinfobot) et ajoutez-le dans *Alertes*.
5. Testez en écrivant depuis votre téléphone au numéro configuré.

## Fonctionnement

- Le **pays** est celui du numéro WhatsApp contacté. L'IA ne voit que les produits de ce pays marqués « En vente ». Un stock à 0 est présenté comme épuisé.
- Toute modification de produit ou de réglage est prise en compte **dès le message suivant**, sans redéploiement.
- **Mode humain** : activé par l'IA (client mécontent, question hors catalogue, demande d'un conseiller) ou à la main depuis *Conversations*. L'IA se tait alors pour ce client, et vous répondez depuis la plateforme.
- WhatsApp n'autorise les messages libres que dans les **24 h** qui suivent le dernier message du client. Les conversations venant d'une pub Click-to-WhatsApp bénéficient en général d'une fenêtre gratuite de 72 h.
- Sécurité : signature Meta vérifiée sur chaque webhook, messages en double ignorés, limite de 30 messages par heure et par client, mot de passe avec limitation des tentatives.

## Variables d'environnement

Voir `.env.example`. Ne mettez **jamais** ces valeurs dans GitHub.
