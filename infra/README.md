# MIRA OS - Infrastructure (AWS SAM / CloudFormation)

Phase 5.1: real-time GPS ingestion pipeline. 100% AWS, serverless, deployed with the
AWS CLI (no Terraform, no SAM CLI required).

```
GPS device  --POST /positions (x-api-key)-->  API Gateway (REST)
                                                    |  direct AWS->SQS integration
                                                    v
                                   SQS mira-os-gps-ingest  --(3 retries)--> DLQ
                                                    |  event source mapping (batch 10)
                                                    v
                              Lambda mira-os-gps-consumer (nodejs20)
                                                    |  writes via pg
                                                    v
                              PostgreSQL (Neon)  positions + vehicle_trackers
```

## Files
- `template.yaml` - SAM/CloudFormation template (SQS, Lambda, REST API + SQS integration, API key, usage plan)
- `lambda/gps-consumer/` - Lambda source (`index.mjs`, `package.json`; deps installed into `node_modules`)

## Deploy (AWS CLI only)

Prereqs: AWS CLI v2 (installed), valid session (`aws login --region eu-west-1 --profile <profile>`),
and an S3 bucket to hold the packaged Lambda zip.

```bash
# 1. install Lambda runtime deps (bundled into the package)
cd infra/lambda/gps-consumer && npm install --omit=dev && cd ../..

# 2. one-time: artifacts bucket (any unique name)
aws s3 mb s3://mira-os-cfn-artifacts --profile <profile> --region eu-west-1

# 3. package: zips CodeUri, uploads to S3, rewrites template
aws cloudformation package \
  --template-file template.yaml \
  --s3-bucket mira-os-cfn-artifacts \
  --output-template-file packaged.yaml \
  --profile <profile> --region eu-west-1

# 4. deploy the stack
aws cloudformation deploy \
  --template-file packaged.yaml \
  --stack-name mira-os-gps \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides DatabaseUrl="$MIRA_DATABASE_URL" \
  --profile <profile> --region eu-west-1
```

`MIRA_DATABASE_URL` = the Neon connection string (same one the API uses). Pass it via env/CI
secret, never commit it. `packaged.yaml` is git-ignored.

## Get outputs + test after deploy

```bash
aws cloudformation describe-stacks --stack-name mira-os-gps \
  --query "Stacks[0].Outputs" --profile <profile> --region eu-west-1

KEY_ID=<ApiKeyId output>
KEY=$(aws apigateway get-api-key --api-key "$KEY_ID" --include-value \
  --query value --output text --profile <profile> --region eu-west-1)
URL=<WebhookUrl output>

curl -X POST "$URL" -H "x-api-key: $KEY" -H "Content-Type: application/json" \
  -d '{"trackerId":"<TRACKER_UUID>","latitude":48.8566,"longitude":2.3522,"speed":42,"recordedAt":"2026-10-02T10:00:00Z"}'
# -> {"status":"queued"}
```

The Lambda drains the queue and writes the position; verify via `GET /vehicles/:id/last-position`
or the map at `/map`.

## Notes
- The consumer connects to Neon over the public internet, so the Lambda needs **no VPC**
  (simpler, no NAT gateway cost).
- `gen_random_uuid()` (Postgres 13+) generates the position id server-side.
- Partial batch failures are reported so only failed messages are retried, then dead-lettered after 3 attempts.
- To delete everything: `aws cloudformation delete-stack --stack-name mira-os-gps`.
- Phase 6 (ECS Fargate for the API, RDS/Aurora to drop Neon, CI/CD) is NOT included here.
