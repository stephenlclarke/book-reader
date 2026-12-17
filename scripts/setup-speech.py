"""Create and lock a dedicated F0 Speech resource before enabling the token service."""

import hashlib
import json
import subprocess

GROUP = "storysprout-reader"
REGION = "uksouth"
PARAMETER = "/book-reader/azure-speech-f0"


def az(*args):
    return json.loads(
        subprocess.check_output(["az", *args, "--only-show-errors", "-o", "json"])
    )


def aws(*args, data=None):
    return subprocess.check_output(
        ["aws", "--region", "eu-north-1", "--no-cli-pager", *args],
        input=data,
        text=True,
    ).strip()


def check_resource(resource):
    if (
        resource["kind"] != "SpeechServices"
        or resource["location"] != REGION
        or resource["sku"]["name"] != "F0"
        or resource.get("tags", {}).get("Project") != "book-reader"
    ):
        raise SystemExit(
            "Expected a dedicated Storysprout UK South F0 resource. No key published."
        )


def main():
    subscription = az("account", "show")["id"]
    name = "storysprout-" + hashlib.sha256(subscription.encode()).hexdigest()[:12]
    if (
        aws("sts", "get-caller-identity", "--query", "Account", "--output", "text")
        != "426770175389"
    ):
        raise SystemExit("Select the AWS account that hosts Storysprout.")
    if aws(
        "freetier",
        "get-account-plan-state",
        "--region",
        "us-east-1",
        "--query",
        "[accountPlanType,accountPlanStatus]",
        "--output",
        "text",
    ).split() != ["FREE", "ACTIVE"]:
        raise SystemExit("Expected an active AWS Free Plan.")

    target = ["--subscription", subscription, "-g", GROUP, "-n", name]
    service = ["cognitiveservices", "account"]
    if not az("group", "exists", "-n", GROUP, "--subscription", subscription):
        az("group", "create", "-n", GROUP, "-l", REGION, "--subscription", subscription)
    resources = az(*service, "list", "-g", GROUP, "--subscription", subscription)
    if not any(item["name"] == name for item in resources):
        az(
            *service,
            "create",
            *target,
            "--kind",
            "SpeechServices",
            "-l",
            REGION,
            "--sku",
            "F0",
            "--tags",
            "Project=book-reader",
        )
    resource = az(*service, "show", *target)
    check_resource(resource)
    # A read-only lock can block listKeys. Hold the key only in memory until verified.
    key = az(*service, "keys", "list", *target)["key1"]
    lock = az(
        "lock",
        "create",
        "--name",
        "free-only",
        "--lock-type",
        "ReadOnly",
        "--resource-group",
        GROUP,
        "--resource-type",
        "Microsoft.CognitiveServices/accounts",
        "--resource",
        name,
        "--subscription",
        subscription,
    )
    expected = resource["id"] + "/providers/Microsoft.Authorization/locks/free-only"
    if lock.get("level") != "ReadOnly" or lock["id"].lower() != expected.lower():
        raise SystemExit("Could not verify the Azure resource lock. No key published.")
    check_resource(az(*service, "show", *target))
    config = {"key": key, "region": REGION, "sku": "F0", "lock": lock["level"]}
    # Keep the key out of shell arguments, Terraform state, build logs and local files.
    aws(
        "ssm",
        "put-parameter",
        "--name",
        PARAMETER,
        "--type",
        "SecureString",
        "--tier",
        "Standard",
        "--value",
        "file:///dev/stdin",
        data=json.dumps(config),
    )
    print("Published the locked UK South F0 credential to Parameter Store.")


if __name__ == "__main__":
    main()
