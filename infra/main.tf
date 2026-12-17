terraform {
  required_version = ">= 1.10.0"
  backend "s3" {}
  required_providers {
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.7"
    }
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

locals {
  account_id = "426770175389"
  region     = "eu-north-1"
}

provider "aws" {
  region              = local.region
  allowed_account_ids = [local.account_id]
}

resource "aws_amplify_app" "site" {
  name     = "storysprout-book-reader"
  platform = "WEB"
  tags     = { Project = "book-reader" }

  custom_headers = yamlencode({
    customHeaders = [{
      pattern = "**"
      headers = [
        { key = "Content-Security-Policy", value = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self' ${aws_apigatewayv2_api.speech.api_endpoint} wss://uksouth.stt.speech.microsoft.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'" },
        { key = "Strict-Transport-Security", value = "max-age=31536000" },
        { key = "X-Content-Type-Options", value = "nosniff" },
        { key = "X-Frame-Options", value = "DENY" },
        { key = "Referrer-Policy", value = "no-referrer" },
        { key = "Permissions-Policy", value = "microphone=(self), camera=(), geolocation=()" }
      ]
    }]
  })
}

resource "aws_amplify_branch" "site" {
  app_id            = aws_amplify_app.site.id
  branch_name       = "main"
  stage             = "PRODUCTION"
  enable_auto_build = false
}

resource "aws_amplify_domain_association" "site" {
  app_id                 = aws_amplify_app.site.id
  domain_name            = "read.xyzzy.engineering"
  enable_auto_sub_domain = false
  # Porkbun needs the generated CNAMEs before Amplify can verify the domain.
  wait_for_verification = false

  certificate_settings {
    type = "AMPLIFY_MANAGED"
  }

  sub_domain {
    branch_name = aws_amplify_branch.site.branch_name
    prefix      = ""
  }
}

resource "aws_iam_role" "publish" {
  name = "book-reader-github-deploy"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = "sts:AssumeRoleWithWebIdentity"
      Principal = {
        Federated = "arn:aws:iam::${local.account_id}:oidc-provider/token.actions.githubusercontent.com"
      }
      Condition = {
        StringEquals = {
          "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
          "token.actions.githubusercontent.com:sub" = "repo:stephenlclarke@22142777/book-reader@1499882428:ref:refs/heads/main"
        }
      }
    }]
  })
}

resource "aws_iam_role_policy" "publish" {
  name = "publish-static-site"
  role = aws_iam_role.publish.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["amplify:CreateDeployment", "amplify:StartDeployment"]
        Resource = [aws_amplify_branch.site.arn, "${aws_amplify_branch.site.arn}/deployments/*"]
      },
      {
        Effect   = "Allow"
        Action   = ["amplify:GetJob"]
        Resource = "${aws_amplify_branch.site.arn}/jobs/*"
      }
    ]
  })
}

output "app_id" {
  value = aws_amplify_app.site.id
}

output "publish_role_arn" {
  value = aws_iam_role.publish.arn
}

output "site_url" {
  value = "https://${aws_amplify_domain_association.site.domain_name}/"
}

output "certificate_dns_record" {
  value = aws_amplify_domain_association.site.certificate_verification_dns_record
}

output "site_dns_record" {
  value = one(aws_amplify_domain_association.site.sub_domain).dns_record
}

output "amplify_url" {
  value = "https://${aws_amplify_branch.site.branch_name}.${aws_amplify_app.site.default_domain}/"
}
