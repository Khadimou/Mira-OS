# MIRA OS — Plan de travail v0.1 + v0.1-GPS

Objectif : piloter et superviser la Mégane 001.
Estimation : ~10 semaines à temps partiel (soir/weekend).

---

## Phase 0 — Fondations (semaine 1)

### 0.1 Monorepo & tooling
- [ ] Initialiser le repo Git (monorepo)
- [ ] Structure : `apps/api` (NestJS), `apps/web` (Next.js), `infra/` (Terraform), `packages/` (shared types/utils)
- [ ] Node 20 LTS, pnpm workspaces
- [ ] ESLint + Prettier + tsconfig partagé
- [ ] `.env.example` avec variables documentées
- [ ] README avec instructions de dev local
> **Dépend de** : rien — point de départ

### 0.2 Base de données locale
- [ ] Docker Compose : PostgreSQL 16 + pgAdmin
- [ ] Prisma init dans `apps/api`
- [ ] Schema initial : modèle `User` minimal pour valider le pipeline
- [ ] `prisma migrate dev` fonctionnel
> **Dépend de** : 0.1

### 0.3 CI pipeline
- [ ] GitHub Actions : lint + type-check + tests sur PR
- [ ] Build Docker API + Web
- [ ] (pas de déploiement encore — local seulement)
> **Dépend de** : 0.1

---

## Phase 1 — Auth & Core (semaines 2-3)

### 1.1 Cognito + auth backend
- [ ] Terraform : User Pool Cognito (email/password, MFA optionnel)
- [ ] NestJS : module Auth (JWT strategy, Cognito verifier)
- [ ] Guards : `@Public()`, `@Roles()`, `@Permissions()`
- [ ] Endpoints : POST /auth/login, POST /auth/register, POST /auth/refresh
- [ ] Tests unitaires guards + strategy
> **Dépend de** : 0.2

### 1.2 Modèle Core / Gouvernance
- [ ] Prisma schema : Company, LegalEntity, User, Role, Permission, UserRole
- [ ] CRUD Company + LegalEntity (admin only)
- [ ] CRUD User + assignation de rôles
- [ ] Seed : 1 Company "MIRA Studio SASU", 1 LegalEntity "MIRA Mobility", rôles (admin, manager, driver, viewer)
- [ ] Middleware : inject `currentUser` dans chaque request
> **Dépend de** : 1.1

### 1.3 Audit trail
- [ ] Prisma : modèle AuditLog (user_id, action, entity_type, entity_id, before, after, timestamp)
- [ ] Intercepteur NestJS : log automatique sur Create/Update/Delete
- [ ] GET /audit-logs avec filtres (entity, user, date range) — admin only
> **Dépend de** : 1.2

### 1.4 Auth frontend
- [ ] Next.js : pages login + register
- [ ] Context auth (token, user, rôle)
- [ ] Middleware Next.js : redirect si non authentifié
- [ ] Layout principal : sidebar + header avec nom utilisateur et rôle
> **Dépend de** : 1.1

---

## Phase 2 — Véhicules & Chauffeurs (semaines 4-5)

### 2.1 Module Véhicules — backend
- [ ] Prisma : Vehicle (brand, model, year, VIN, plate, mileage, status, acquisition_date, acquisition_cost)
- [ ] Prisma : VehicleDocument (type, file_url, expiry_date, vehicle_id)
- [ ] CRUD Vehicle + VehicleDocument
- [ ] Validations : VIN unique (17 chars), plaque unique
- [ ] Enum VehicleStatus : active, maintenance, inactive, sold
- [ ] Seed : Mégane 001 avec données réelles
> **Dépend de** : 1.2

### 2.2 Module Véhicules — frontend
- [ ] Page liste véhicules (table avec statut, modèle, plaque, km)
- [ ] Page détail véhicule (fiche complète + onglets)
- [ ] Formulaire création/édition véhicule
- [ ] Section documents avec upload vers S3
> **Dépend de** : 2.1 + 1.4

### 2.3 Module Documents — S3
- [ ] Terraform : bucket S3 privé (versionné, chiffré KMS)
- [ ] Service upload : presigned URL (PUT) + download (GET)
- [ ] Modèle Document (entity_type, entity_id, type, s3_key, version, uploaded_by)
- [ ] Contrôle d'accès : seul le rôle autorisé peut télécharger
> **Dépend de** : 1.1 (Terraform) + 2.1

### 2.4 Module Chauffeurs
- [ ] Prisma : Driver (user_id, license_number, license_expiry, contract_type, start_date)
- [ ] Prisma : DriverContract (driver_id, vehicle_id, start_date, end_date, terms)
- [ ] CRUD Driver + affectation véhicule
- [ ] Page liste chauffeurs + page détail
- [ ] Contrainte : 1 véhicule = max 1 chauffeur actif à la fois
> **Dépend de** : 2.1 + 1.4

---

## Phase 3 — Finance (semaines 5-6)

### 3.1 Recettes & Dépenses — backend
- [ ] Prisma : RevenueTransaction (vehicle_id, driver_id, date, amount, type, platform, trip_ref, notes)
- [ ] Prisma : Expense (vehicle_id, date, amount, category, supplier, description, receipt_url)
- [ ] Enum ExpenseCategory : fuel, insurance, maintenance, toll, parking, tax, other
- [ ] CRUD Revenue + Expense
- [ ] Validations : montant > 0, date ≤ today, vehicle_id exists
> **Dépend de** : 2.1

### 3.2 Recettes & Dépenses — frontend
- [ ] Page recettes : liste + formulaire ajout rapide
- [ ] Page dépenses : liste + formulaire + upload justificatif
- [ ] Filtres : véhicule, période, catégorie
- [ ] Totaux en temps réel (somme filtrée)
> **Dépend de** : 3.1 + 1.4

### 3.3 Résultat économique par véhicule
- [ ] Endpoint : GET /vehicles/:id/economics?from=&to=
- [ ] Calcul : CA brut, total dépenses, marge, CA/km, coût/km (si km renseigné)
- [ ] Composant frontend : carte KPI sur la fiche véhicule
> **Dépend de** : 3.1 + 2.1

### 3.4 Fournisseurs & Factures (basique)
- [ ] Prisma : Supplier (name, type, contact, notes)
- [ ] Prisma : Invoice (supplier_id, expense_id, number, amount, due_date, status)
- [ ] CRUD Supplier + association facture ↔ dépense
- [ ] Page liste fournisseurs
> **Dépend de** : 3.1

---

## Phase 4 — Dashboard v0.1 (semaine 7)

### 4.1 Command Center — backend
- [ ] Endpoint : GET /dashboard/summary (agrégation : CA, dépenses, marge, véhicules actifs, docs expirants, maintenance à venir)
- [ ] Endpoint : GET /dashboard/vehicle/:id (KPIs individuels)
- [ ] Cache léger (60s) pour éviter les requêtes lourdes à chaque refresh
> **Dépend de** : 3.3 + 2.1

### 4.2 Command Center — frontend
- [ ] Page dashboard : cartes KPI (CA, marge, trésorerie, véhicules, chauffeurs)
- [ ] Graphique : CA vs dépenses sur 30/90 jours (chart.js ou recharts)
- [ ] Liste : documents expirant dans 30 jours
- [ ] Liste : dernières opérations
> **Dépend de** : 4.1

---

## Phase 5 — GPS / Télématique (semaines 8-9)

### 5.1 Infra GPS ingestion
- [ ] Terraform : API Gateway (endpoint webhook), SQS (queue GPS), IAM roles
- [ ] Lambda ou service ECS : consommateur SQS → normalise → écrit en RDS + S3
- [ ] Interface abstraite : `GPSEventNormalized { tracker_id, lat, lng, speed, heading, recorded_at, odometer?, ignition?, battery? }`
- [ ] Validation + dead-letter queue pour les messages malformés
> **Dépend de** : 0.2 (Terraform de base)

### 5.2 Modèle tracker & positions
- [ ] Prisma : VehicleTracker (vehicle_id, provider, device_id, imei, status, last_seen_at, last_lat, last_lng)
- [ ] Prisma : Position (tracker_id, lat, lng, speed, heading, recorded_at, raw_payload)
- [ ] CRUD Tracker + association véhicule
- [ ] Endpoint : GET /vehicles/:id/positions?from=&to= (paginé)
- [ ] Endpoint : GET /vehicles/:id/last-position
> **Dépend de** : 5.1 + 2.1

### 5.3 Carte & historique — frontend
- [ ] Intégration MapLibre GL JS (gratuit, pas de clé API)
- [ ] Carte : dernière position de chaque véhicule (markers)
- [ ] Vue détail : rejeu de trajet (polyline sur carte)
- [ ] Indicateur de connectivité (dernière transmission, statut)
> **Dépend de** : 5.2 + 1.4

### 5.4 Alertes basiques
- [ ] Prisma : Alert (type, vehicle_id, tracker_id, message, severity, created_at, acknowledged_at)
- [ ] EventBridge rule : tracker silencieux > 30 min → alerte
- [ ] Détection survitesse (seuil configurable par véhicule)
- [ ] Page alertes dans le dashboard
- [ ] (SNS/email notifications → v0.2, pas MVP)
> **Dépend de** : 5.2

---

## Phase 6 — Infrastructure AWS & déploiement (semaine 10)

### 6.1 Terraform complet
- [ ] VPC + subnets (public/private)
- [ ] RDS PostgreSQL (db.t3.micro, multi-AZ = off pour le MVP, backups daily)
- [ ] ECS Fargate : cluster + service API + task definition
- [ ] ALB + target group + health check
- [ ] S3 buckets : documents + data lake GPS
- [ ] CloudFront + S3 pour le frontend
- [ ] Route 53 : DNS (si domaine prêt)
- [ ] WAF : règles basiques (rate limiting, SQL injection)
- [ ] Secrets Manager : DB password, JWT secret, GPS API key
- [ ] CloudWatch : logs + métriques basiques
> **Dépend de** : toutes les phases précédentes validées en local

### 6.2 CI/CD vers AWS
- [ ] GitHub Actions : build → push ECR → deploy ECS (staging)
- [ ] Build Next.js → sync S3 + invalidation CloudFront
- [ ] Prisma migrate en CI (avec approbation manuelle pour prod)
- [ ] Environnements : dev (local), staging (AWS), prod (AWS)
> **Dépend de** : 6.1

### 6.3 Validation MVP
- [ ] Test complet des critères d'acceptation (§16 du cahier des charges)
- [ ] Test backup/restore RDS
- [ ] Test permissions (un driver ne peut pas voir la finance)
- [ ] Test ingestion GPS de bout en bout
- [ ] Seed données Mégane 001 en staging
> **Dépend de** : 6.2

---

## Diagramme de dépendances

```
Phase 0 ─────┬── 0.1 Monorepo
              │    ├── 0.2 DB locale ──┐
              │    └── 0.3 CI          │
              │                        │
Phase 1 ─────┼── 1.1 Auth backend ────┤
              │    ├── 1.2 Core ───────┤
              │    ├── 1.3 Audit ──────┘
              │    └── 1.4 Auth frontend
              │
Phase 2 ─────┼── 2.1 Véhicules API ───┬── 2.2 Véhicules UI
              │    │                    ├── 2.3 Documents S3
              │    └── 2.4 Chauffeurs   │
              │                         │
Phase 3 ─────┼── 3.1 Finance API ──────┬── 3.2 Finance UI
              │    │                    ├── 3.3 Économie/véhicule
              │    └── 3.4 Fournisseurs │
              │                         │
Phase 4 ─────┼── 4.1 Dashboard API ────┴── 4.2 Dashboard UI
              │
Phase 5 ─────┼── 5.1 Infra GPS ────── 5.2 Tracker/Positions
              │                         ├── 5.3 Carte UI
              │                         └── 5.4 Alertes
              │
Phase 6 ─────┴── 6.1 Terraform ────── 6.2 CI/CD ────── 6.3 Validation
```

## Coûts AWS estimés (MVP, 1 véhicule)

| Service | Estimation mensuelle |
|---|---|
| RDS db.t3.micro | ~15 € (free tier possible) |
| ECS Fargate (0.25 vCPU, 0.5 GB) | ~10 € |
| S3 + CloudFront | < 1 € |
| Cognito | gratuit < 50k MAU |
| API Gateway + SQS | < 1 € |
| CloudWatch | ~2 € |
| Route 53 | ~0.50 € |
| **Total estimé** | **~30 €/mois** |

## Principes de travail

1. **Chaque tâche = 1 branche + 1 PR** — pas de commits monolithiques
2. **Tests d'abord pour l'API** — chaque endpoint a au moins 1 test
3. **Seed réaliste** — la Mégane 001 avec vraies données dès la Phase 1
4. **Local d'abord** — Docker Compose pour tout ; AWS seulement en Phase 6
5. **Schema Prisma = source de vérité** — jamais de SQL direct pour le DDL
