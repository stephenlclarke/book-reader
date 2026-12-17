<!-- markdownlint-disable MD013 -->

# AWS hosting

AWS Amplify serves the static build at [read.xyzzy.engineering](https://read.xyzzy.engineering/) with an Amplify-managed TLS certificate. GitHub Actions builds the files and uploads a ZIP. A separate API Gateway route and Lambda function issue short-lived Azure Speech tokens. The AWS account uses the Free plan. Review the [AWS Amplify Hosting pricing](https://aws.amazon.com/amplify/amplifyhosting/) if the account moves to a paid plan.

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
| `SPEECH_TOKEN_URL` | `speech_token_url` |

Set the `INFRACOST_CLI_AUTHENTICATION_TOKEN` GitHub Actions secret using an Infracost CLI token. Run **AWS deployment** on `main`. The workflow uses short-lived AWS credentials and checks the HTTPS response and security headers after it publishes. Apply later hosting changes from reviewed Terraform code with an authorised AWS identity.

## Free pronunciation checks

The browser sends an empty POST to the token service when reading starts. Without the secure parameter the route returns 204 and browser recognition takes over. The service reads one Standard SecureString from AWS Systems Manager in Stockholm. The key stays outside Git, Terraform state and Amplify. The browser receives a short-lived bearer token in memory. The public prototype has no user accounts. Origin checks limit cross-site browser access and API Gateway throttles requests. Non-browser clients could still use the free allowance.

For initial activation, sign in to the intended personal subscription with Azure CLI. The setup script requires permission to create a Speech resource and a resource-level lock. It checks the AWS account and active Free Plan, creates a dedicated UK South SpeechServices resource in `storysprout-reader` using only F0, checks its tier, applies a ReadOnly lock, then verifies scope and tier before writing the parameter. It will not overwrite an existing parameter or switch to a paid SKU.

```sh
az login
az account show --query name
AWS_PROFILE=marketplace-admin python3 scripts/setup-speech.py
```

If F0 is unavailable, leave browser recognition enabled. [Microsoft’s free tier](https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/) lists five standard real-time audio hours monthly. [F0 quotas](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-services-quotas-and-limits) allow one concurrent recognition request. The app uses the resource limit and excludes paid prosody. It stops idle streams after 30 seconds and switches to browser recognition after five minutes. The service checks the provisioned configuration on each token request. It cannot monitor an administrator removing the Azure lock. Keep the lock in place.

To disable issuance, delete only `/book-reader/azure-speech-f0` in Parameter Store. Allow existing tokens to expire before removing the resource lock for maintenance. Review API Gateway, Lambda and Amplify usage before changing the AWS Free Plan.

Verify a new session at the live site with an adult. Look for **Listening with pronunciation checks**, try a missed word and verify the retry prompt. A browser-only test cannot establish live scoring accuracy.

## Security checks

- Amplify serves the build over HTTPS with HSTS and content security headers.
- The content security policy limits scripts, styles and media to the site. The browser permissions policy allows the microphone on the site and disables camera and geolocation.
- The GitHub role trusts only this repo's `main` branch and can deploy only the designated Amplify branch.
- The application processes recognised words in the open page. It sends no audio to this AWS stack. Browser speech services can process audio remotely.
