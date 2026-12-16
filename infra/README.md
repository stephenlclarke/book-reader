<!-- markdownlint-disable MD013 -->

# AWS hosting

The Terraform stack serves `read.xyzzy.engineering` through CloudFront. A private S3 Standard bucket holds the build assets and video. The stack uses the standard CloudFront free allowance. The account policy blocks the flat-rate pricing plan API. AWS can bill S3 storage and requests and CloudFront usage outside the applicable allowances. The app needs no compute, database or speech API in AWS.

## Initial setup

Use the marketplace AWS account. Terraform stores this site's state in the existing versioned, private S3 state bucket under `book-reader/terraform.tfstate`. The AWS account needs its existing `token.actions.githubusercontent.com` IAM identity provider. Request an ACM certificate for the site in `us-east-1`, add the DNS validation record in Porkbun, and wait for ACM to issue it.

```sh
AWS_PROFILE=marketplace-admin terraform -chdir=infra init -backend-config=backend.hcl
AWS_PROFILE=marketplace-admin terraform -chdir=infra plan -out=site.tfplan
AWS_PROFILE=marketplace-admin terraform -chdir=infra apply site.tfplan
```

Add a Porkbun CNAME for `read` pointing to the `distribution_host` output. Set the GitHub repository variables below from `terraform -chdir=infra output`.

| GitHub repository variable | Terraform output |
| --- | --- |
| `AWS_DEPLOY_ROLE_ARN` | `publish_role_arn` |
| `AWS_SITE_BUCKET` | `bucket` |
| `AWS_SITE_DISTRIBUTION` | `distribution_id` |
| `AWS_SITE_URL` | `site_url` |

Set the `INFRACOST_CLI_AUTHENTICATION_TOKEN` GitHub Actions secret using an Infracost CLI token. Run **AWS deployment** on `main` after the DNS record resolves. The workflow uses short-lived AWS credentials and checks the response from the site after it publishes. Apply later stack changes from reviewed infrastructure code with an authorised AWS identity.

## Security checks

- CloudFront redirects HTTP to HTTPS and uses TLS 1.2 or newer.
- S3 blocks public access. CloudFront signs origin requests. The bucket policy scopes read access to the site distribution.
- A restrictive content security policy limits app assets to the site. Browser permissions allow the microphone on the site and disable camera and geolocation.
- The GitHub role only trusts this repo's `main` branch and can publish site objects and invalidate the site distribution.
- The app serves original demo content and processes recognised words in the open page. It sends no audio to this AWS stack. Browser speech services can process audio remotely.
