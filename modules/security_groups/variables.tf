variable "name_prefix" {
  description = "Prefix for all resource names"
  type        = string
}

variable "vpc_id" {
  description = "The VPC ID"
  type        = string
}

variable "app_port" {
  description = "Port on which EC2 app instances listen"
  type        = number
  default     = 8080
}

variable "db_port" {
  description = "Port on which RDS database listens"
  type        = number
  default     = 3306
}

variable "alb_ingress_cidrs" {
  description = "CIDR blocks allowed to reach the ALB on HTTP/HTTPS when no managed prefix lists are supplied"
  type        = list(string)
  default     = ["0.0.0.0/0", "::/0"]
}

variable "alb_ingress_prefix_list_ids" {
  description = "Managed prefix list IDs (e.g. the CloudFront origin-facing prefix list) allowed to reach the ALB. When non-empty, HTTP/HTTPS is restricted to these lists instead of the configured CIDRs."
  type        = list(string)
  default     = []
}

variable "tags" {
  description = "Map of tags to assign to security groups"
  type        = map(string)
  default     = {}
}
