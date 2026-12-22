terraform {
  required_version = "~> 1.9"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.4"
    }
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "Three-Tier-App"
      Environment = "staging"
      ManagedBy   = "Terraform"
      Owner       = "DevOps-Team"
    }
  }
}

# us-east-1 provider for the CloudFront ACM certificate and the CloudFront WAF.
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"

  default_tags {
    tags = {
      Project     = "Three-Tier-App"
      Environment = "staging"
      ManagedBy   = "Terraform"
      Owner       = "DevOps-Team"
    }
  }
}
