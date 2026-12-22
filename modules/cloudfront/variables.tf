variable "name_prefix" {
  description = "Prefix for all resource names"
  type        = string
}

variable "s3_bucket_domain_name" {
  description = "S3 bucket regional domain name for static origin"
  type        = string
}

variable "alb_dns_name" {
  description = "ALB DNS name for dynamic API origin"
  type        = string
}

variable "acm_certificate_arn" {
  description = "ACM Certificate ARN in us-east-1 for CloudFront custom domain"
  type        = string
  default     = ""
}

variable "domain_names" {
  description = "List of custom domain names / CNAMEs"
  type        = list(string)
  default     = []
}

variable "logs_bucket_domain_name" {
  description = "Domain name of S3 logging bucket"
  type        = string
  default     = ""
}

variable "web_acl_id" {
  description = "ARN of the WAFv2 web ACL (scope CLOUDFRONT) to associate with the distribution (optional)"
  type        = string
  default     = ""
}

variable "origin_verify_header_name" {
  description = "Name of the secret header added to requests sent to the ALB origin"
  type        = string
  default     = "X-Origin-Verify"
}

variable "origin_verify_header_value" {
  description = "Value of the secret header added to requests sent to the ALB origin. When empty, no header is added."
  type        = string
  default     = ""
  sensitive   = true
}

variable "tags" {
  description = "Map of tags to assign to resources"
  type        = map(string)
  default     = {}
}
