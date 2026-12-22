# Remote S3 backend with DynamoDB state locking.
# The bucket and lock table are created once by the ../bootstrap module.
# Each environment uses the same bucket with its own state `key`.

terraform {
  backend "s3" {
    bucket         = "three-tier-tf-state"
    key            = "staging/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "three-tier-tf-locks"
    encrypt        = true
  }
}
