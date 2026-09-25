# MIRA OS

Système d'exploitation numérique central de MIRA Studio.
Centralise opérations, véhicules, chauffeurs, finance, documents, maintenance, GPS et gouvernance.

## Architecture

```
apps/
  api/     → NestJS (backend API REST)
  web/     → Next.js (frontend)
packages/
  shared/  → Types et utilitaires partagés
infra/     → Terraform (AWS)
```

## Stack

- **Backend** : NestJS + Prisma + PostgreSQL
- **Frontend** : Next.js + Tailwind CSS
- **Cloud** : AWS (100 %) — ECS Fargate, RDS, S3, Cognito, API Gateway, EventBridge
- **IaC** : Terraform
- **CI/CD** : GitHub Actions

## Démarrage rapide

### Prérequis

- Node.js 20+
- Docker & Docker Compose (pour PostgreSQL)
- Git

### Installation

```bash
# Cloner et installer
git clone <repo-url> mira-os
cd mira-os
npm install

# Copier les variables d'environnement
cp .env.example .env

# Lancer PostgreSQL
docker compose up -d

# Migrations et seed
npm run db:migrate
npm run db:seed

# Lancer en dev
npm run dev
```

### URLs

| Service  | URL                              |
|----------|----------------------------------|
| Frontend | http://localhost:3000             |
| API      | http://localhost:3001/api/v1      |
| Swagger  | http://localhost:3001/docs        |
| pgAdmin  | http://localhost:5050             |

## Roadmap

- [x] **v0.1** — Core, auth, véhicules, chauffeurs, finance, dashboard
- [ ] **v0.1-GPS** — Tracker, positions, carte, alertes
- [ ] **v0.2** — Maintenance, géofencing, workflows
- [ ] **v0.3** — CRM, fournisseurs, contrats
- [ ] **v0.4** — Data Lake, Athena, BI avancée
- [ ] **v1.0** — MIRA OS consolidé
- [ ] **v2.0** — Bedrock, anomalies, prédiction

## Licence

Propriétaire — MIRA Studio SASU
