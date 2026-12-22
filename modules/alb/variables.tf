variable "name_prefix" {
  description = "Prefix for all resource names"
  type        = string
}

variable "vpc_id" {
  description = "VPC ID where ALB and Target Group reside"
  type        = string
}

variable "public_subnet_ids" {
  description = "List of public subnet IDs for ALB placement"
  type        = list(string)
}

variable "security_group_id" {
  description = "Security Group ID for the ALB"
  type        = string
}

variable "target_port" {
  description = "Port on which target app instances listen"
  type        = number
  default     = 8080
}

variable "health_check_path" {
  description = "Path for ALB health checks"
  type        = string
  default     = "/api/health"
}

variable "deletion_protection" {
  description = "If true, the ALB cannot be deleted until deletion protection is disabled"
  type        = bool
  default     = true
}

variable "certificate_arn" {
  description = "ARN of ACM certificate for the HTTPS listener (optional)"
  type        = string
  default     = ""
}

variable "logs_bucket_id" {
  description = "ID of S3 bucket for ALB access logging (optional)"
  type        = string
  default     = ""
}

variable "origin_verify_header_name" {
  description = "Name of the secret HTTP header CloudFront sends to prove it is the origin client"
  type        = string
  default     = "X-Origin-Verify"
}

variable "origin_verify_header_value" {
  description = "Expected value of the CloudFront origin-verify secret header. When empty, no forward rule is created and all requests receive 403."
  type        = string
  default     = ""
  sensitive   = true
}

variable "allowed_ingress_prefix_list_ids" {
  description = "Managed prefix list IDs (e.g. CloudFront origin-facing prefix list) allowed to reach the ALB. When the ALB security group is managed by the security_groups module, set this there instead."
  type        = list(string)
  default     = []
}

variable "tags" {
  description = "Map of tags to assign to resources"
  type        = map(string)
  default     = {}
}
