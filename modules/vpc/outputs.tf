output "vpc_id" {
  description = "The ID of the VPC"
  value       = aws_vpc.main.id
}

output "vpc_cidr_block" {
  description = "The CIDR block of the VPC"
  value       = aws_vpc.main.cidr_block
}

output "public_subnet_ids" {
  description = "List of IDs of public subnets"
  value       = aws_subnet.public[*].id
}

output "private_app_subnet_ids" {
  description = "List of IDs of private application subnets"
  value       = aws_subnet.private_app[*].id
}

output "private_data_subnet_ids" {
  description = "List of IDs of private database subnets"
  value       = aws_subnet.private_data[*].id
}

output "nat_gateway_ids" {
  description = "List of NAT Gateway IDs"
  value       = aws_nat_gateway.main[*].id
}

output "nat_gateway_ips" {
  description = "List of Public Elastic IP addresses associated with NAT Gateways"
  value       = aws_eip.nat[*].public_ip
}

output "s3_gateway_endpoint_id" {
  description = "ID of the S3 Gateway VPC endpoint (empty when VPC endpoints are disabled)"
  value       = var.enable_vpc_endpoints ? aws_vpc_endpoint.s3[0].id : ""
}

output "interface_endpoint_ids" {
  description = "Map of AWS service name to Interface VPC endpoint ID (empty when VPC endpoints are disabled)"
  value       = var.enable_vpc_endpoints ? { for i, svc in var.endpoint_interface_services : svc => aws_vpc_endpoint.interface[i].id } : {}
}

output "vpc_endpoint_security_group_ids" {
  description = "List of security group IDs attached to the Interface VPC endpoints"
  value       = aws_security_group.vpc_endpoint[*].id
}
