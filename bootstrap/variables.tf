variable "aws_region" {
  description = "AWS region in which the remote state resources are created"
  type        = string
  default     = "us-east-1"
}

variable "state_bucket_name" {
  description = "Globally unique name of the S3 bucket that stores Terraform remote state"
  type        = string
  default     = "three-tier-tf-state"
}

variable "lock_table_name" {
  description = "Name of the DynamoDB table used for Terraform state locking"
  type        = string
  default     = "three-tier-tf-locks"
}

variable "tags" {
  description = "A map of tags to apply to the remote state resources"
  type        = map(string)
  default = {
    Project   = "Three-Tier-App"
    ManagedBy = "Terraform"
    Component = "Terraform-Backend"
  }
}
