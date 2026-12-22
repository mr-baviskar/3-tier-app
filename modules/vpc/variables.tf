variable "name_prefix" {
  description = "Prefix for all resource names"
  type        = string
}

variable "vpc_cidr" {
  description = "CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "availability_zones" {
  description = "List of Availability Zones to deploy subnets"
  type        = list(string)
}

variable "public_subnet_cidrs" {
  description = "CIDR blocks for public subnets"
  type        = list(string)
}

variable "private_app_subnet_cidrs" {
  description = "CIDR blocks for private application subnets"
  type        = list(string)
}

variable "private_data_subnet_cidrs" {
  description = "CIDR blocks for private database subnets"
  type        = list(string)
}

variable "nat_gateway_count" {
  description = "Number of NAT gateways (and Elastic IPs) to create. Must not exceed the number of public subnets. App subnets in AZs beyond this count reuse the first NAT gateway."
  type        = number
  default     = 1

  validation {
    condition     = var.nat_gateway_count >= 1 && var.nat_gateway_count <= length(var.public_subnet_cidrs)
    error_message = "nat_gateway_count must be between 1 and the number of public subnets."
  }
}

variable "enable_vpc_endpoints" {
  description = "Whether to create VPC endpoints (S3 gateway + selected interface endpoints) for private AWS service access"
  type        = bool
  default     = false
}

variable "endpoint_interface_services" {
  description = "List of AWS service names (short form) for which to create Interface VPC endpoints"
  type        = list(string)
  default     = ["ssm", "ssmmessages", "ec2messages", "secretsmanager", "kms"]
}

variable "tags" {
  description = "A map of tags to add to all resources"
  type        = map(string)
  default     = {}
}
