# LuNa

L'album de poses de **Lumi** (chat blanc calico) et **Navet** (chat noir). Une webapp installable (PWA) privée, pour deux personnes : pour chaque pose (« le pain », « Superman »…), chacune photographie son chat, et l'album les affiche côte à côte.

- **Interface** : Vite + React + TypeScript, CSS à variables, `vite-plugin-pwa` (service worker en mode `injectManifest`).
- **Back-end** : [PocketBase](https://pocketbase.io) **0.40.6** (SQLite, fichiers, temps réel, admin).
- **Hébergement** : une image Docker (PocketBase + interface dans `pb_public`), sur un Raspberry Pi 64 bits, derrière Nginx (ou Nginx Proxy Manager) et Let's Encrypt.
- **Notifications (V2)** : petit service Node.js (`push/`, bibliothèque `web-push`) qui écoute le temps réel de PocketBase et envoie des notifications Web Push.

```
luna/
├── Dockerfile               # front compilé + PocketBase linux/arm64 (ou amd64)
├── docker-compose.yml       # version de PocketBase figée ici
├── deploy/luna.nginx.conf   # HTTPS, temps réel (SSE), admin limité au réseau local
├── pb_migrations/           # collections, règles, 24 poses, réglages
├── pb_hooks/                # remplacement de photo, commandes `players` et `notifier`, clé VAPID
├── frontend/                # Vite + React + TS (src/sketches : les 24 croquis)
├── push/                    # V2 : service de notifications (Node.js + web-push)
├── .env.example             # modèle du .env des notifications (le vrai .env n'est jamais versionné)
└── scripts/
    ├── create-players.sh    # crée/réinitialise Lumi et Navet, affiche les liens
    ├── setup-push.sh        # V2 : clés VAPID + compte technique + démarrage des notifications
    └── backup.sh            # sauvegarde de pb_data avec rotation
```

---

## 1. Installation sur le Raspberry Pi

### Prérequis

- Raspberry Pi avec un **système 64 bits** (Raspberry Pi OS Bookworm 64 bits) : `uname -m` doit afficher `aarch64`.
- Docker et le plugin Compose :
  ```bash
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker $USER   # puis se déconnecter / reconnecter
  ```
- Nginx et certbot (déjà présents d'après le cahier des charges) : `sudo apt install nginx certbot python3-certbot-nginx`.
- `sqlite3` (recommandé, pour les sauvegardes à chaud) : `sudo apt install sqlite3`.
- Le sous-domaine (ex. `luna.votredomaine.fr`) qui pointe vers la box (voir §4), et les ports 80 et 443 de la box redirigés vers le Pi.

### Lancer l'appli

```bash
git clone <ce dépôt> ~/luna
cd ~/luna
docker compose up -d --build
docker compose logs -f luna     # Ctrl+C pour quitter les logs
```

Le premier build sur le Pi prend plusieurs minutes (installation des paquets npm). PocketBase écoute sur `127.0.0.1:8090` uniquement : seul Nginx est exposé. Les données vivent dans `~/luna/pb_data` (base SQLite + fichiers).

> **Variante : compiler sur un PC puis copier l'image.** Sur une machine x86 avec Docker Buildx :
> ```bash
> docker buildx build --platform linux/arm64 -t luna:latest --output type=docker,dest=luna-arm64.tar .
> scp luna-arm64.tar pi@raspberrypi:~/luna/
> # sur le Pi :
> docker load -i luna-arm64.tar && docker compose up -d   # sans --build
> ```

### Compte admin PocketBase

L'admin (`/_/`) n'est accessible que depuis le réseau local (règle Nginx). Le plus simple est de créer le superuser en ligne de commande :

```bash
docker exec -it luna /pb/pocketbase superuser upsert ton.email@exemple.fr 'un-mot-de-passe-long' --dir=/pb/pb_data
```

Puis ouvrir `https://luna.votredomaine.fr/_/` depuis le wifi de la maison. (Au tout premier démarrage, PocketBase affiche aussi un lien d'installation dans `docker compose logs luna`.)

### Créer les joueuses et envoyer les liens

```bash
./scripts/create-players.sh https://luna.votredomaine.fr
```

Le script crée (ou réinitialise) `lumi` et `navet` avec un mot de passe aléatoire de 48 caractères, et affiche deux liens de la forme `https://luna.votredomaine.fr/#/join/<jeton>`. **Ces liens sont des clés** : envoie chacun à sa propriétaire seulement, par message privé. Ils ne sont enregistrés nulle part.

- Ouvrir le lien connecte la joueuse (« Bienvenue, propriétaire de Lumi ! ») et la session reste ouverte (1 an, prolongée à chaque ouverture).
- Données du navigateur effacées ou nouveau téléphone : il suffit de rouvrir le même lien.
- Lien perdu ou partagé par erreur : relancer le script. Les anciens liens et les sessions ouvertes cessent de fonctionner ; renvoyer les nouveaux liens.

Installer l'appli : ouvrir le lien dans Chrome, Firefox ou Samsung Internet sur Android, puis « Ajouter à l'écran d'accueil » / « Installer l'application ».

---

## 2. Nginx et HTTPS (certbot)

1. Obtenir le certificat (le plugin Nginx de certbot crée aussi `options-ssl-nginx.conf` et `ssl-dhparams.pem`) :
   ```bash
   sudo certbot certonly --nginx -d luna.votredomaine.fr
   ```
2. Installer la configuration, en remplaçant `luna.votredomaine.fr` par ton sous-domaine :
   ```bash
   sudo cp deploy/luna.nginx.conf /etc/nginx/sites-available/luna.conf
   sudo sed -i 's/luna.votredomaine.fr/luna.mondomaine.fr/g' /etc/nginx/sites-available/luna.conf
   sudo ln -s /etc/nginx/sites-available/luna.conf /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```
3. Le renouvellement est automatique (`systemctl list-timers | grep certbot`). Test : `sudo certbot renew --dry-run`.

Ce que fait la configuration : redirection HTTP → HTTPS, `client_max_body_size 15M`, en-têtes `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, réglages SSE pour `/api/realtime` (pas de tampon, `proxy_read_timeout 360s`), et `/_/` limité à `192.168.0.0/16` et `10.0.0.0/8`.

**Vraies IP dans les journaux** : la migration `1764200200_reglages.js` déclare `X-Real-IP` comme en-tête de proxy de confiance (visible dans l'admin, *Settings → Application → Trusted proxy*).

**Pour Nginx ≥ 1.25**, remplacer `listen 443 ssl http2;` par `listen 443 ssl;` + `http2 on;` (simple avertissement sinon).

### Variante : Nginx lui-même dans Docker

Mettre les deux conteneurs sur un réseau Docker commun et viser le conteneur par son nom :

```yaml
# docker-compose.yml de LuNa
services:
  luna:
    # … comme avant, mais sans la section ports:
    networks: [web]
networks:
  web:
    external: true   # créé une fois : docker network create web
```

Rattacher le conteneur Nginx au réseau `web`, puis dans la conf remplacer `proxy_pass http://127.0.0.1:8090;` par `proxy_pass http://luna:8090;`. Les règles `allow`/`deny` de `/_/` doivent alors voir la vraie IP du client (Nginx en `network_mode: host`, ou en tête de chaîne).

### Variante : Nginx Proxy Manager (NPM)

Si le Pi a déjà Nginx Proxy Manager avec un réseau Docker partagé `proxy`, on ne touche pas à Nginx : on branche LuNa sur ce réseau avec un fichier d'override (lu automatiquement par Compose, et propre à ce Pi) :

```bash
cat > docker-compose.override.yml <<'YAML'
services:
  luna:
    networks: [default, proxy]   # default : pour joindre le service push
networks:
  proxy:
    external: true
YAML
docker compose up -d
```

Dans NPM, *Hosts → Proxy Hosts → Add Proxy Host* :

- **Details** : domaine `luna.mondomaine.fr`, scheme `http`, hostname `luna`, port `8090`, *Block Common Exploits*.
- **SSL** : *Request a new SSL Certificate* (challenge HTTP, aucune clé d'API nécessaire), *Force SSL*, *HTTP/2*.
- **Advanced** :
  ```nginx
  client_max_body_size 15M;
  proxy_buffering off;
  proxy_cache off;
  proxy_read_timeout 360s;

  location /_/ {
      deny all;
  }
  ```

L'admin PocketBase n'est alors joignable que par un tunnel SSH, depuis le PC : `ssh -L 8090:127.0.0.1:8090 utilisateur@pi`, puis http://localhost:8090/_/.

---

## 3. DNS chez OVH

- **IP fixe** : dans l'espace client OVH → *Noms de domaine* → ton domaine → *Zone DNS* → *Ajouter une entrée* → type **A**, sous-domaine `luna`, cible = l'IP publique de la box (`curl -4 ifconfig.me`). Ajouter un **AAAA** seulement si la box redirige aussi l'IPv6 vers le Pi.
- **IP qui change** : utiliser **DynHost**. Dans *Zone DNS → DynHost*, créer l'entrée `luna.votredomaine.fr`, puis un identifiant DynHost (*Gérer les accès*). Mettre à jour l'IP soit depuis la box (beaucoup de box proposent « DynDNS » / « OVH »), soit depuis le Pi avec `ddclient` :
  ```
  # /etc/ddclient.conf
  protocol=dyndns2
  use=web, web=checkip.dyndns.org
  server=www.ovh.com
  login=votredomaine.fr-identifiant
  password='mot-de-passe-dynhost'
  luna.votredomaine.fr
  ```

---

## 4. Sauvegardes et restauration

```bash
sudo ./scripts/backup.sh /home/pi/sauvegardes-luna    # garde les 14 dernières (LUNA_BACKUP_KEEP)
```

- Avec `sqlite3` installé : copie cohérente à chaud (`.backup`) de `data.db` et `auxiliary.db` + copie des fichiers (`storage/`), sans arrêter l'appli.
- Sans `sqlite3` : le conteneur est arrêté quelques secondes pendant la copie, puis relancé.
- Lancer en root (les fichiers de `pb_data` appartiennent à root). Cron quotidien à 3 h :
  ```
  sudo crontab -e
  0 3 * * * /home/pi/luna/scripts/backup.sh /home/pi/sauvegardes-luna >> /var/log/luna-backup.log 2>&1
  ```
- Copier régulièrement les archives **hors du Pi** (autre disque, NAS, cloud) : une carte SD peut lâcher.

**Restaurer** une archive :

```bash
cd ~/luna
docker compose stop luna
sudo mv pb_data pb_data.avant-restauration
sudo tar -xzf /home/pi/sauvegardes-luna/luna-AAAA-MM-JJ_HHMMSS.tar.gz -C .
docker compose start luna
```

(L'admin PocketBase propose aussi ses propres sauvegardes, *Settings → Backups*.)

---

## 5. Mettre à jour

- **L'appli** : `git pull && docker compose up -d --build`. Les nouvelles migrations s'appliquent au démarrage. Le service worker se met à jour tout seul à la visite suivante.
- **PocketBase** :
  1. Lire le [changelog](https://github.com/pocketbase/pocketbase/blob/master/CHANGELOG.md) (les versions 0.x peuvent casser l'API des hooks et des migrations).
  2. Faire une sauvegarde.
  3. Changer `PB_VERSION` dans `docker-compose.yml` (et la valeur par défaut dans le `Dockerfile`), puis `docker compose up -d --build`.

  ⚠️ D'après le changelog de la 0.40.6, les prochaines versions risquent de ne plus être publiées sur GitHub (nouvel hôte annoncé : `ganigeorgiev.com`). Si le téléchargement échoue, adapter l'URL dans le `Dockerfile`.

---

## 6. Développement local

```bash
# 1. PocketBase (binaire de ta plateforme dans .pocketbase/, ignoré par git)
#    https://github.com/pocketbase/pocketbase/releases/tag/v0.40.6
./.pocketbase/pocketbase serve --dir=pb_data --migrationsDir=pb_migrations --hooksDir=pb_hooks

# 2. Joueuses de test (liens vers le serveur Vite)
./.pocketbase/pocketbase players http://localhost:5173 --dir=pb_data

# 3. Interface (Vite redirige /api et /_/ vers localhost:8090)
cd frontend && npm install && npm run dev
```

- Tests : `npm test` (Vitest : score, chaque trophée, redimensionnement des photos, jeton).
- Build : `npm run build` (vérification TypeScript de l'appli et du service worker, puis Vite).
- Page de contrôle des croquis, en développement seulement : `http://localhost:5173/#/dev/croquis` (les 24 croquis + le générique, en clair et en sombre). Elle n'est pas incluse dans le build de production.
- Icônes : `npm run icons` régénère `public/favicon.svg` et les PNG.
- Image arm64 depuis un PC x86 : `docker buildx build --platform linux/arm64 -t luna:arm64 .`

---

## 7. Choix d'implémentation

Là où le cahier des charges laissait le choix, voici ce qui a été retenu.

**Identité et sécurité**

- Les joueuses sont `lumi@luna.local` et `navet@luna.local` (collection d'auth `players`). Le jeton du lien est `base64url("email:motdepasse")`.
- La création se fait par une **commande console PocketBase** (`pocketbase players <url>`) définie dans `pb_hooks/players.pb.js` : pas besoin d'identifiants admin ni de `jq`/`curl` sur le Pi. `create-players.sh` l'appelle via `docker exec`.
- Session d'un an, prolongée (`authRefresh`) à chaque ouverture ; jeton de fichiers de 7 jours.
- **Fichiers protégés** : les photos et images de référence ne sont lisibles qu'avec un jeton de fichier (récupéré au démarrage, renouvelé chaque jour). Le service worker retire ce jeton de la clé de cache des miniatures.
- Règles : toutes exigent une session ; une photo ou une réaction ne peut être créée qu'au nom de la joueuse connectée ; une photo ne peut pas changer de pose ni de propriétaire ; `created_by` d'une pose = la joueuse connectée.
- Les images envoyées (SVG compris) ne sont affichées qu'avec `<img src>`. Seuls nos propres croquis, intégrés au code, sont insérés dans le DOM (pour suivre la couleur du thème).

**Données**

- Le remplacement d'une photo supprime ses réactions **côté serveur**, dans un hook (`pb_hooks/photos.pb.js`), dans la même transaction que la mise à jour du fichier.
- Une nouvelle pose prend `order = max + 1` (en fin d'album). Pas d'écran pour réordonner (modifiable dans l'admin).
- Difficulté par défaut d'une nouvelle pose : « moyen ».
- Migration de réglages : nom de l'appli, en-tête de proxy de confiance `X-Real-IP`, journaux conservés 14 jours.

**Trophées**

- *Boulanger* et *Chat liquide* reconnaissent la pose par son croquis intégré (`pain`, `liquide`) ou, à défaut, par son nom (sans tenir compte des accents ni de la casse).
- *Rapide comme l'éclair* utilise la date de dernière mise à jour de chaque photo (remplacer une photo = la reposter).
- *Acrobate* et *Album complet* demandent au moins une pose concernée.
- Les photos d'une pose supprimée ne comptent plus (score comme trophées).

**Interface**

- Tuiles des croquis : `--t1` à `--t4` selon la position dans l'album (la maquette montrait un ordre de démonstration).
- L'autocollant de réaction d'un polaroïd montre l'icône la plus fréquente et le total.
- Réactions en **emoji natifs** (❤️ ⭐ 😂 😮 👎), à la demande des joueuses, au lieu des icônes au trait de la maquette : sur Android ils s'affichent comme dans les messageries. Le reste de l'interface garde des icônes SVG.
- On ne réagit **qu'aux photos de l'autre** (règle serveur + interface) : sur sa propre photo, on voit les réactions reçues sans pouvoir en ajouter. Cela remplace la règle d'origine qui autorisait à réagir à ses propres photos.
- Chaque joueuse peut **supprimer sa propre photo** (détail de la pose, avec confirmation) : ses réactions sont supprimées avec elle et la case repasse « À faire ».
- Dans l'album, toucher un polaroïd ouvre le détail de la pose ; dans le détail, il l'affiche en plein écran.
- Le bouton « + réaction » ouvre un petit sélecteur des 4 réactions (bascule).
- Lien « Modifier la pose » ajouté à côté de « Supprimer la pose » (absent de la maquette, nécessaire pour `/pose/:id/edit`).
- Routeur en mode hash (`/#/…`) : rien à configurer côté PocketBase ni Nginx.
- Hors connexion : un instantané de l'album est gardé dans `localStorage`, ce qui permet aussi de rouvrir l'appli sans réseau ; l'envoi d'une photo affiche alors une erreur claire.
- Image de partage : 1080 × 1350 px (format portrait des réseaux sociaux).
- Pas d'icône ni de réglage propre à iOS (Android uniquement).

**Croquis**

- Les 4 croquis de référence sont repris tels quels ; les 20 autres (et le croquis générique `generique.svg`) suivent le même style : `viewBox 0 0 130 92`, trait de 4 px, détails du visage à 3 px, aucun remplissage hormis les yeux en points.

**Docker**

- L'interface est compilée sur la plateforme de build (`--platform=$BUILDPLATFORM`) : rapide même en compilation croisée, le résultat ne dépend pas de l'architecture. Seul le binaire PocketBase est celui de la cible (`TARGETARCH`).
- Le service `push` est un second conteneur du même `docker-compose.yml` ; il joint PocketBase par le réseau Docker du projet (`http://luna:8090`).

---

## 8. V2 : notifications

Notifications Web Push sur Android, même appli fermée :

- « Navet a posté une photo » (ou « a changé sa photo ») — pose « Le pain » ;
- « Lumi a réagi à ta photo » — ❤️ 😂 sur « Superman » ;
- « Nouvelle pose ajoutée » — « Dans un sac », par Navet.

Jamais de notification pour ses propres actions. Toucher une notification ouvre la pose concernée.

### Mise en route sur le Pi

```bash
cd ~/luna && git pull
./scripts/setup-push.sh https://luna.mondomaine.fr
docker compose logs -f push          # « Service de notifications prêt »
```

Le script, relançable sans risque :

1. met LuNa à jour (migration : collections `push_subscriptions` et `services`) ;
2. génère les clés VAPID **une seule fois** (en changer désabonnerait tous les téléphones ; `--nouvelles-cles` pour forcer) ;
3. crée le compte technique `notifier@luna.local` (lecture seule) avec un mot de passe aléatoire ;
4. écrit le tout dans `.env` (droits `600`, jamais versionné) et démarre le service `push`.

Avec Nginx Proxy Manager, l'override doit garder le réseau `default` en plus de `proxy` (voir §2), sinon `push` ne joint pas `luna`.

Ensuite, sur chaque téléphone : **cloche** dans l'en-tête → **Activer les notifications** (ou le bandeau proposé dans l'album). Chacune choisit ce qu'elle reçoit : photos, réactions, nouvelles poses (réglage propre à chaque téléphone).

### Fonctionnement

- **Abonnement** : le téléphone demande la clé publique VAPID à `GET /api/luna/vapid` (session requise), s'abonne auprès du service de push de son navigateur et enregistre l'abonnement dans `push_subscriptions` (chacune ne voit et ne modifie que les siens).
- **Envoi** : le service `push` se connecte avec le compte technique, écoute le temps réel (`photos`, `reactions`, `poses`) et envoie à **l'autre** joueuse, selon ses préférences.
- **Réactions regroupées** : il attend 30 s de calme (2 min au plus) avant d'envoyer une seule notification ; une réaction retirée entre-temps n'y figure pas. Réglable par `REACTION_GROUP_DELAY_MS` et `REACTION_GROUP_MAX_WAIT_MS` dans `.env`.
- **Nettoyage** : un abonnement refusé par le service de push (téléphone désabonné, appli désinstallée) est supprimé automatiquement.
- **Sécurité** : le compte technique ne peut que lire l'album et supprimer des abonnements ; les règles d'écriture des poses sont réservées aux joueuses.

### Dépannage

| Symptôme | À vérifier |
| --- | --- |
| « Les notifications ne sont pas encore configurées » | `setup-push.sh` lancé ? `docker compose up -d` a bien recréé `luna` (variable `VAPID_PUBLIC_KEY`). |
| Rien ne s'affiche dans `docker compose logs push` après une photo | Le réseau `default` dans l'override NPM ; « Service de notifications prêt » dans les journaux. |
| « Notifications bloquées » sur le téléphone | Paramètres Android → Applications → LuNa (ou le navigateur) → Notifications. |
| Plus aucune notification après avoir changé les clés | Normal : réactiver les notifications sur chaque téléphone. |

### Développement local

```bash
cd push && npm install && npm test      # tests des textes et du regroupement
node src/vapid.js                       # clés de test
../.pocketbase/pocketbase notifier --dir=../pb_data
# puis, avec ces variables : PB_URL=http://127.0.0.1:8090 DRY_RUN=1 node src/index.js
```

`DRY_RUN=1` affiche les notifications dans le terminal au lieu de les envoyer. Côté PocketBase, lancer `serve` avec `VAPID_PUBLIC_KEY` dans l'environnement.
