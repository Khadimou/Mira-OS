# GPS consumer Lambda: drains the SQS queue, writes positions to Postgres (Neon)

data "archive_file" "gps_consumer" {
  type        = "zip"
  source_dir  = "${path.module}/lambda/gps-consumer"
  output_path = "${path.module}/.build/gps-consumer.zip"
}

resource "aws_iam_role" "gps_consumer" {
  name = "${var.project_name}-gps-consumer"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action    = "sts:AssumeRole"
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy" "gps_consumer" {
  name = "${var.project_name}-gps-consumer"
  role = aws_iam_role.gps_consumer.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "arn:aws:logs:*:*:*"
      },
      {
        Effect = "Allow"
        Action = [
          "sqs:ReceiveMessage",
          "sqs:DeleteMessage",
          "sqs:GetQueueAttributes"
        ]
        Resource = aws_sqs_queue.gps.arn
      }
    ]
  })
}

resource "aws_cloudwatch_log_group" "gps_consumer" {
  name              = "/aws/lambda/${var.project_name}-gps-consumer"
  retention_in_days = 14
}

resource "aws_lambda_function" "gps_consumer" {
  function_name    = "${var.project_name}-gps-consumer"
  role             = aws_iam_role.gps_consumer.arn
  runtime          = "nodejs20.x"
  handler          = "index.handler"
  filename         = data.archive_file.gps_consumer.output_path
  source_code_hash = data.archive_file.gps_consumer.output_base64sha256
  timeout          = 30
  memory_size      = 256

  environment {
    variables = {
      DATABASE_URL = var.database_url
    }
  }

  depends_on = [aws_cloudwatch_log_group.gps_consumer]
}

resource "aws_lambda_event_source_mapping" "gps_consumer" {
  event_source_arn                   = aws_sqs_queue.gps.arn
  function_name                      = aws_lambda_function.gps_consumer.arn
  batch_size                         = 10
  maximum_batching_window_in_seconds = 5
  function_response_types            = ["ReportBatchItemFailures"]
}
