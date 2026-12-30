# Deploiement MIRA OS

Architecture cible :
- **Web (Next.js)** -> **Vercel**
- **API (NestJS)** -> **Railway** (conteneur Docker)
- **Base** -> **Neon Postgres** (deja provisionnee et seedee, rien a migrer)

Ordre : 1) API sur Railway  ->  2) Web sur Vercel  ->  3) brancher CORS.

---

## 1. API sur Railway

### Pre-requis
- Compte https://railway.app (login GitHub)
- Le repo pousse sur GitHub

### Etapes
1. **New Project -> Deploy from GitHub repo** -> choisir le repo MIRA OS.
2. Dans le service cree : **Settings -> Build**
   - **Root Directory** = laisser vide (racine du repo)
   - Railway detecte automatiquement le `Dockerfile` a la racine (Builder = Dockerfile).
   - (Le Dockerfile build uniquement `apps/api` ; `apps/web` et `packages` sont
     ignores via `.dockerignore`.)
3. **Settings -> Variables** : ajouter
   | Variable | Valeur |
   |----------|--------|
   | `DATABASE_URL` | URL **pooled** Neon (`...-pooler...sslmode=require`) |
   | `JWT_SECRET` | une longue chaine aleatoire (ex: `openssl rand -hex 32`) |
   | `API_PREFIX` | `api/v1` |
   | `CORS_ORIGINS` | (a remplir apres Vercel, ex: `https://mira-os.vercel.app`) |
   - NE PAS definir `PORT` : Railway l'injecte, l'app le lit.
4. **Deploy**. Une fois vert : **Settings -> Networking -> Generate Domain**.
   -> URL type `https://mira-os-api.up.railway.app`.
5. Verifier : `https://<domaine>/api/v1/health` doit repondre `200`.
   Swagger : `https://<domaine>/docs`.

> La base Neon contient deja le schema + le seed (admin@mira.studio). Aucune
> migration au deploiement. Si un jour le schema change : `prisma db push`
> depuis le poste de dev (ce projet utilise `db push`, pas `migrate`).

---

## 2. Web sur Vercel

### Etapes
1. https://vercel.com -> **Add New -> Project** -> importer le repo GitHub.
2. **Configure Project** :
   - **Root Directory** = `apps/web`
   - Framework = Next.js (auto), Build = `next build` (auto).
3. **Environment Variables** :
   | Variable | Valeur |
   |----------|--------|
   | `NEXT_PUBLIC_API_URL` | `https://<domaine-railway>/api/v1` |
4. **Deploy**. Vercel donne une URL `https://<projet>.vercel.app`.

> `apps/web` ne depend pas de `packages/shared` : il build seul, pas de config
> monorepo particuliere cote Vercel.

---

## 3. Brancher CORS

1. Retour sur Railway -> Variables -> `CORS_ORIGINS` = l'URL Vercel exacte
   (ex: `https://mira-os.vercel.app`). Pour plusieurs domaines : separer par
   des virgules (ajouter aussi l'URL de preview si besoin).
2. Railway redeploie. Se connecter sur l'app Vercel avec admin@mira.studio.

---

## Rappels variables (detail : `.env.example` a la racine)

**API (Railway)** : `DATABASE_URL`, `JWT_SECRET`, `API_PREFIX`, `CORS_ORIGINS`
**WEB (Vercel)** : `NEXT_PUBLIC_API_URL`

## Depannage
- **CORS error dans la console du navigateur** : `CORS_ORIGINS` ne correspond pas
  exactement a l'URL Vercel (https, pas de slash final).
- **401 sur les pages** : `JWT_SECRET` different entre deux redeploys invalide les
  tokens -> se reconnecter.
- **Build Railway echoue sur Prisma** : verifier que `openssl` est bien installe
  (il l'est dans le Dockerfile) et que `DATABASE_URL` est defini.
- **502 / app ne demarre pas** : l'app doit ecouter `0.0.0.0` et le `PORT` de
  Railway (deja gere dans `main.ts`).
