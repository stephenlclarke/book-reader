locals {
  speech_name      = "book-reader-speech"
  speech_parameter = "/book-reader/azure-speech-f0"
}

data "archive_file" "speech" {
  type        = "zip"
  source_file = "${path.module}/speech-token.mjs"
  output_path = "${path.module}/.terraform/speech-token.zip"
}

resource "aws_iam_role" "speech" {
  name = local.speech_name
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "lambda.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy" "speech" {
  role = aws_iam_role.speech.id
  name = "read-speech-parameter"
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "ssm:GetParameter"
      Resource = "arn:aws:ssm:${local.region}:${local.account_id}:parameter${local.speech_parameter}"
    }]
  })
}

resource "aws_lambda_function" "speech" {
  function_name    = local.speech_name
  role             = aws_iam_role.speech.arn
  runtime          = "nodejs22.x"
  handler          = "speech-token.handler"
  architectures    = ["arm64"]
  timeout          = 8
  filename         = data.archive_file.speech.output_path
  source_code_hash = data.archive_file.speech.output_base64sha256

  environment {
    variables = { PARAMETER = local.speech_parameter }
  }
}

resource "aws_apigatewayv2_api" "speech" {
  name          = local.speech_name
  protocol_type = "HTTP"
  cors_configuration {
    allow_methods = ["POST"]
    allow_origins = ["https://read.xyzzy.engineering"]
  }
}

resource "aws_apigatewayv2_stage" "speech" {
  api_id      = aws_apigatewayv2_api.speech.id
  name        = "$default"
  auto_deploy = true
  default_route_settings {
    throttling_rate_limit  = 0.2
    throttling_burst_limit = 3
  }
}

resource "aws_apigatewayv2_integration" "speech" {
  api_id                 = aws_apigatewayv2_api.speech.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.speech.invoke_arn
  payload_format_version = "2.0"
  timeout_milliseconds   = 9000
}

resource "aws_apigatewayv2_route" "speech" {
  api_id    = aws_apigatewayv2_api.speech.id
  route_key = "POST /token"
  target    = "integrations/${aws_apigatewayv2_integration.speech.id}"
}

resource "aws_lambda_permission" "speech" {
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.speech.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.speech.execution_arn}/*/POST/token"
}

output "speech_token_url" {
  value = "${aws_apigatewayv2_api.speech.api_endpoint}/token"
}
