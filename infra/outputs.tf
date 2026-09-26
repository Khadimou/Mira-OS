output "gps_webhook_url" {
  description = "POST GPS payloads here (add header: x-api-key)"
  value       = "${aws_api_gateway_stage.gps.invoke_url}/positions"
}

output "gps_api_key_id" {
  description = "API key id — retrieve value with: aws apigateway get-api-key --api-key <id> --include-value"
  value       = aws_api_gateway_api_key.device.id
}

output "gps_queue_url" {
  description = "SQS ingestion queue URL"
  value       = aws_sqs_queue.gps.url
}

output "gps_dlq_url" {
  description = "SQS dead-letter queue URL"
  value       = aws_sqs_queue.gps_dlq.url
}

output "gps_consumer_function" {
  description = "GPS consumer Lambda function name"
  value       = aws_lambda_function.gps_consumer.function_name
}
