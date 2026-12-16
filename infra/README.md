<!-- markdownlint-disable MD013 -->

# AWS hosting

AWS Amplify serves the static build at [read.xyzzy.engineering](https://read.xyzzy.engineering/) with an Amplify-managed TLS certificate. GitHub Actions builds the files and uploads a ZIP. Amplify runs no application server, database, server-side rendering or managed build for this project. The AWS account uses the Free plan. Review the [AWS Amplify Hosting pricing](https://aws.amazon.com/amplify/amplifyhosting/) if the account moves to a paid plan.

## Initial setup

Use the marketplace AWS account. Terraform stores the site's state in the existing versioned, private S3 state bucket under `book-reader/terraform.tfstate`. The AWS account needs its existing `token.actions.githubusercontent.com` IAM identity provider.

```sh
AWS_PROFILE=marketplace-admin terraform -chdir=infra init -backend-config=backend.hcl
AWS_PROFILE=marketplace-admin terraform -chdir=infra plan -out=site.tfplan
AWS_PROFILE=marketplace-admin terraform -chdir=infra apply site.tfplan
```

## Custom domain

Terraform associates only `read.xyzzy.engineering` with the `main` branch. DNS stays at Porkbun. On first setup, Terraform returns before Amplify verifies the domain. Add these two CNAME records in the `xyzzy.engineering` zone.

| Porkbun host | Target |
| --- | --- |
| Host from `certificate_dns_record` without the trailing `.xyzzy.engineering.` | Target after `CNAME` in the same output |
| `read` | Target after `CNAME` in `site_dns_record` |

Keep the certificate record for renewal. Leave the wildcard and `mcp` records unchanged. If either output is pending, check the current records and status in Amplify.

```sh
AWS_PROFILE=marketplace-admin aws amplify get-domain-association \
  --region eu-north-1 --app-id "$(terraform -chdir=infra output -raw app_id)" \
  --domain-name read.xyzzy.engineering --query domainAssociation
```

Wait for `AVAILABLE` and check that `https://read.xyzzy.engineering/` serves the story before switching deployment checks. The default Amplify address remains available as `amplify_url`.

## GitHub deployment

Set the GitHub repository variables below from `terraform -chdir=infra output`.

| GitHub repository variable | Terraform output |
| --- | --- |
| `AWS_DEPLOY_ROLE_ARN` | `publish_role_arn` |
| `AWS_AMPLIFY_APP_ID` | `app_id` |
| `AWS_SITE_URL` | `site_url` |

Set the `INFRACOST_CLI_AUTHENTICATION_TOKEN` GitHub Actions secret using an Infracost CLI token. Run **AWS deployment** on `main`. The workflow uses short-lived AWS credentials and checks the HTTPS response and security headers after it publishes. Apply later hosting changes from reviewed Terraform code with an authorised AWS identity.

## Security checks

- Amplify serves the build over HTTPS with HSTS and content security headers.
- The content security policy limits scripts, styles and media to the site. The browser permissions policy allows the microphone on the site and disables camera and geolocation.
- The GitHub role trusts only this repo's `main` branch and can deploy only the designated Amplify branch.
- The application processes recognised words in the open page. It sends no audio to this AWS stack. Browser speech services can process audio remotely.
