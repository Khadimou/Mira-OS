# Deploiement MIRA OS

Architecture cible :
- **Web (Next.js)** -> **Vercel**
- **API (NestJS)** -> **Render** (Web Service Docker, offre gratuite)
- **Base** -> **Neon Postgres** (deja provisionnee et seedee, rien a migrer)

Ordre : 1) API sur Render  ->  2) Web sur Vercel  ->  3) brancher CORS.

> Offre gratuite Render : le service s'endort apres 15 min d'inactivite ; le
> 1er appel suivant est lent (~30-50 s, cold start) puis redevient rapide.
> Sans impact pour un usage perso.

---

## 1. API sur Render

### Pre-requis
- Compte https://render.com (login GitHub)
- Repo pousse sur GitHub : `Khadimou/Mira-OS`

### Etapes
1. Dashboard Render -> **New + -> Web Service** -> connecter le repo `Khadimou/Mira-OS`.
2. Configuration :
   - **Language / Runtime** = **Docker** (auto-detecte grace au `Dockerfile` racine)
   - **Root Directory** = laisser vide (Dockerfile a la racine)
   - **Branch** = `main`
   - **Instance Type** = **Free**
   - **Health Check Path** = `/api/v1/health`
   - (Le Dockerfile build uniquement `apps/api` ; `apps/web` + `packages` sont
     ignores via `.dockerignore`.)
3. **Environment** -> **Add Environment Variable** :
   | Variable | Valeur |
   |----------|--------|
   | `DATABASE_URL` | URL **pooled** Neon (`...-pooler...sslmode=require`) |
   | `JWT_SECRET` | une longue chaine aleatoire (ex: `openssl rand -hex 32`) |
   | `API_PREFIX` | `api/v1` |
   | `CORS_ORIGINS` | (a remplir apres Vercel, ex: `https://mira-os.vercel.app`) |
   - NE PAS definir `PORT` : Render l'injecte, l'app le lit (main.ts).
4. **Create Web Service**. Render build l'image puis demarre.
5. Une fois "Live" : l'URL est du type `https://mira-os-api.onrender.com`.
   Verifier : `https://<url>/api/v1/health` doit repondre `200`.
   Swagger : `https://<url>/docs`.

> La base Neon contient deja le schema + le seed (admin@mira.studio). Aucune
> migration au deploiement. Si un jour le schema change : `prisma db push`
> depuis le poste de dev (ce projet utilise `db push`, pas `migrate`).

---

## 2. Web sur Vercel

### Etapes
1. https://vercel.com -> **Add New -> Project** -> importer `Khadimou/Mira-OS`.
2. **Configure Project** :
   - **Root Directory** = `apps/web`
   - Framework = Next.js (auto), Build = `next build` (auto).
3. **Environment Variables** :
   | Variable | Valeur |
   |----------|--------|
   | `NEXT_PUBLIC_API_URL` | `https://<url-render>/api/v1` |
4. **Deploy**. Vercel donne une URL `https://<projet>.vercel.app`.

> `apps/web` ne depend pas de `packages/shared` : il build seul, pas de config
> monorepo particuliere cote Vercel.

---

## 3. Brancher CORS

1. Retour sur Render -> service -> **Environment** -> `CORS_ORIGINS` = l'URL Vercel
   exacte (ex: `https://mira-os.vercel.app`). Plusieurs domaines : separer par des
   virgules (ajouter aussi l'URL de preview Vercel si besoin).
2. Render redeploie automatiquement. Se connecter sur l'app Vercel avec
   admin@mira.studio.

---

## Rappels variables (detail : `.env.example` a la racine)

**API (Render)** : `DATABASE_URL`, `JWT_SECRET`, `API_PREFIX`, `CORS_ORIGINS`
**WEB (Vercel)** : `NEXT_PUBLIC_API_URL`

## Depannage
- **1er appel tres lent** : normal sur Render Free (cold start apres inactivite).
- **CORS error dans la console du navigateur** : `CORS_ORIGINS` ne correspond pas
  exactement a l'URL Vercel (https, pas de slash final).
- **401 sur les pages** : `JWT_SECRET` different entre deux redeploys invalide les
  tokens -> se reconnecter.
- **Build Render echoue sur Prisma** : verifier que `DATABASE_URL` est defini
  (openssl est deja installe dans le Dockerfile).
- **Service "Live" mais 502** : l'app doit ecouter `0.0.0.0` et le `PORT` injecte
  (deja gere dans `main.ts`). Verifier le Health Check Path `/api/v1/health`.
