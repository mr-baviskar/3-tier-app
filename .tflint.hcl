# TFLint configuration — referenced by .github/workflows/terraform.yml
# (`tflint --init` then `tflint --recursive`).
# Docs: https://github.com/terraform-linters/tflint
#
# The bundled `terraform` ruleset needs no version; the AWS ruleset plugin is
# fetched from GitHub during `tflint --init` (which is why the workflow passes
# GITHUB_TOKEN). Dependabot does not manage this pin — bump it deliberately.

plugin "terraform" {
  enabled = true
  preset  = "recommended"
}

plugin "aws" {
  enabled = true
  version = "0.35.0"
  source  = "github.com/terraform-linters/tflint-ruleset-aws"
}

# Require every variable and output to carry a description (terraform-docs
# compatible). Every module in this repository already documents its inputs and
# outputs, so these rules are safe to enforce.
rule "terraform_documented_variables" {
  enabled = true
}

rule "terraform_documented_outputs" {
  enabled = true
}
