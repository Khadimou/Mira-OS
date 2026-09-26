# MIRA OS — Infrastructure (Terraform)

Phase 5.1: real-time GPS ingestion pipeline.

```
GPS device  --POST /positions (x-api-key)-->  API Gateway (REST)
                                                    |  (direct AWS integration)
                                                    v
                                              SQS  mira-os-gps-ingest  --(3 retries)--> DLQ
                                                    |  (event source mapping, batch 10)
                                                    v
                                        Lambda  mira-os-gps-consumer (nodejs20)
                                                    |  writes via pg
                                                    v
                                        PostgreSQL (Neon)  positions + vehicle_trackers
```

## Files
- `main.tf` — provider + backend (S3 backend commented until state bucket exists)
- `variables.tf` — region, environment, project_name, db_instance_class, `database_url` (sensitive)
- `sqs.tf` — ingestion queue + dead-letter queue (maxReceiveCount 3)
- `lambda.tf` — consumer Lambda, IAM role, log group, SQS event source mapping (ReportBatchItemFailures)
- `apigateway.tf` — REST API `/positions` (API key required) with direct AWS→SQS integration, usage plan
- `outputs.tf` — webhook URL, API key id, queue URLs, function name
- `lambda/gps-consumer/` — Lambda source (`index.mjs`, `package.json`, deps installed into `node_modules`)

## Deploy

Prereqs: Terraform >= 1.6, AWS credentials (`aws login --profile lys2`), the Lambda deps installed.

```bash
# 1. install Lambda runtime deps (bundled into the zip by archive_file)
cd infra/lambda/gps-consumer && npm install --omit=dev && cd ../../..

# 2. terraform
cd infra
terraform init
terraform plan  -var="database_url=$MIRA_DATABASE_URL"
terraform apply -var="database_url=$MIRA_DATABASE_URL"
```

`MIRA_DATABASE_URL` = the Neon connection string (same one the API uses). Prefer passing it
via env/CI secret or a `*.auto.tfvars` file that is git-ignored — never commit it.

## Test the webhook after apply

```bash
KEY=$(aws apigateway get-api-key --api-key "$(terraform output -raw gps_api_key_id)" --include-value --query value --output text)
URL=$(terraform output -raw gps_webhook_url)

curl -X POST "$URL" -H "x-api-key: $KEY" -H "Content-Type: application/json" \
  -d '{"trackerId":"<TRACKER_UUID>","latitude":48.8566,"longitude":2.3522,"speed":42,"recordedAt":"2026-09-26T10:00:00Z"}'
# -> {"status":"queued"}
```

The Lambda drains the queue and writes the position; verify via the app `GET /vehicles/:id/last-position`
or the map at `/map`.

## Notes
- The consumer connects to Neon over the public internet, so the Lambda needs **no VPC** (simpler, no NAT gateway cost).
- `gen_random_uuid()` (Postgres 13+) generates the position id server-side; Prisma normally does this app-side.
- Partial batch failures are reported so only failed messages are retried, then dead-lettered after 3 attempts.
- Phase 6 (ECS Fargate / RDS / CI-CD) is NOT included here — the app + DB currently run locally + Neon.
