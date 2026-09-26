# REST API webhook: devices POST GPS payloads -> API Gateway -> SQS (direct integration)
# API key + usage plan protect the endpoint.

resource "aws_api_gateway_rest_api" "gps" {
  name        = "${var.project_name}-gps-webhook"
  description = "GPS ingestion webhook for MIRA OS trackers"

  endpoint_configuration {
    types = ["REGIONAL"]
  }
}

resource "aws_api_gateway_resource" "positions" {
  rest_api_id = aws_api_gateway_rest_api.gps.id
  parent_id   = aws_api_gateway_rest_api.gps.root_resource_id
  path_part   = "positions"
}

resource "aws_api_gateway_method" "post_positions" {
  rest_api_id      = aws_api_gateway_rest_api.gps.id
  resource_id      = aws_api_gateway_resource.positions.id
  http_method      = "POST"
  authorization    = "NONE"
  api_key_required = true
}

# IAM role allowing API Gateway to send messages to SQS
resource "aws_iam_role" "apigw_sqs" {
  name = "${var.project_name}-apigw-sqs"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action    = "sts:AssumeRole"
      Effect    = "Allow"
      Principal = { Service = "apigateway.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy" "apigw_sqs" {
  name = "${var.project_name}-apigw-sqs"
  role = aws_iam_role.apigw_sqs.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "sqs:SendMessage"
      Resource = aws_sqs_queue.gps.arn
    }]
  })
}

resource "aws_api_gateway_integration" "positions_sqs" {
  rest_api_id             = aws_api_gateway_rest_api.gps.id
  resource_id             = aws_api_gateway_resource.positions.id
  http_method             = aws_api_gateway_method.post_positions.http_method
  type                    = "AWS"
  integration_http_method = "POST"
  credentials             = aws_iam_role.apigw_sqs.arn
  uri                     = "arn:aws:apigateway:${var.aws_region}:sqs:path/${data.aws_caller_identity.current.account_id}/${aws_sqs_queue.gps.name}"

  request_parameters = {
    "integration.request.header.Content-Type" = "'application/x-www-form-urlencoded'"
  }

  request_templates = {
    "application/json" = "Action=SendMessage&MessageBody=$util.urlEncode($input.body)"
  }
}

resource "aws_api_gateway_method_response" "positions_200" {
  rest_api_id = aws_api_gateway_rest_api.gps.id
  resource_id = aws_api_gateway_resource.positions.id
  http_method = aws_api_gateway_method.post_positions.http_method
  status_code = "200"
}

resource "aws_api_gateway_integration_response" "positions_200" {
  rest_api_id = aws_api_gateway_rest_api.gps.id
  resource_id = aws_api_gateway_resource.positions.id
  http_method = aws_api_gateway_method.post_positions.http_method
  status_code = aws_api_gateway_method_response.positions_200.status_code

  response_templates = {
    "application/json" = "{\"status\":\"queued\"}"
  }

  depends_on = [aws_api_gateway_integration.positions_sqs]
}

resource "aws_api_gateway_deployment" "gps" {
  rest_api_id = aws_api_gateway_rest_api.gps.id

  triggers = {
    redeploy = sha1(jsonencode([
      aws_api_gateway_resource.positions.id,
      aws_api_gateway_method.post_positions.id,
      aws_api_gateway_integration.positions_sqs.id,
    ]))
  }

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_api_gateway_stage" "gps" {
  rest_api_id   = aws_api_gateway_rest_api.gps.id
  deployment_id = aws_api_gateway_deployment.gps.id
  stage_name    = var.environment
}

resource "aws_api_gateway_api_key" "device" {
  name = "${var.project_name}-device-key"
}

resource "aws_api_gateway_usage_plan" "gps" {
  name = "${var.project_name}-gps-plan"

  api_stages {
    api_id = aws_api_gateway_rest_api.gps.id
    stage  = aws_api_gateway_stage.gps.stage_name
  }

  throttle_settings {
    burst_limit = 20
    rate_limit  = 10
  }
}

resource "aws_api_gateway_usage_plan_key" "gps" {
  key_id        = aws_api_gateway_api_key.device.id
  key_type      = "API_KEY"
  usage_plan_id = aws_api_gateway_usage_plan.gps.id
}

data "aws_caller_identity" "current" {}
