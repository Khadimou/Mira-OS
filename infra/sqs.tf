# GPS ingestion queue + dead-letter queue

resource "aws_sqs_queue" "gps_dlq" {
  name                      = "${var.project_name}-gps-dlq"
  message_retention_seconds = 1209600 # 14 days
}

resource "aws_sqs_queue" "gps" {
  name                       = "${var.project_name}-gps-ingest"
  visibility_timeout_seconds = 60 # >= lambda timeout
  message_retention_seconds  = 345600 # 4 days

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.gps_dlq.arn
    maxReceiveCount     = 3
  })
}
