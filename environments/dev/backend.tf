# Remote S3 backend with DynamoDB state locking.
# The bucket and lock table are created once by the ../bootstrap module.
# Each environment uses the same bucket with its own state `key`.
# Override any value at init time, e.g.:
#   terraform init -backend-config="bucket=<my-unique-bucket>" \
#                  -backend-config="dynamodb_table=<my-lock-table>"

terraform {
  backend "s3" {
    bucket         = "three-tier-tf-state"
    key            = "dev/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "three-tier-tf-locks"
    encrypt        = true
  }
}
