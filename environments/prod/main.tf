locals {
  name_prefix = "three-tier-${var.environment}"
  common_tags = {
    Project     = "Three-Tier-App"
    Environment = var.environment
    ManagedBy   = "Terraform"
    Compliance  = "SOC2-HIPAA"
  }

  app_root = "${path.module}/../.."

  # Files that make up the deployable Node API bundle.
  app_source_files = concat(
    ["package.json", "package-lock.json"],
    [for f in fileset("${local.app_root}/api", "**") : "api/${f}"],
    [for f in fileset("${local.app_root}/src/app", "**") : "src/app/${f}"],
  )
}

# Shared CloudFront -> ALB origin-verify secret.
resource "random_password" "origin_verify" {
  length  = 40
  special = false
}

# 1. VPC Module
module "vpc" {
  source = "../../modules/vpc"

  name_prefix                 = local.name_prefix
  vpc_cidr                    = var.vpc_cidr
  availability_zones          = var.availability_zones
  public_subnet_cidrs         = var.public_subnet_cidrs
  private_app_subnet_cidrs    = var.private_app_subnet_cidrs
  private_data_subnet_cidrs   = var.private_data_subnet_cidrs
  nat_gateway_count           = var.nat_gateway_count
  enable_vpc_endpoints        = var.enable_vpc_endpoints
  endpoint_interface_services = var.endpoint_interface_services
  tags                        = local.common_tags
}

# 2. Security Groups Module
module "security_groups" {
  source = "../../modules/security_groups"

  name_prefix                 = local.name_prefix
  vpc_id                      = module.vpc.vpc_id
  app_port                    = 8080
  db_port                     = 3306
  alb_ingress_cidrs           = var.alb_ingress_cidrs
  alb_ingress_prefix_list_ids = var.alb_ingress_prefix_list_ids
  tags                        = local.common_tags
}

# 3. S3 Module
module "s3" {
  source = "../../modules/s3"

  name_prefix    = local.name_prefix
  cloudfront_arn = module.cloudfront.distribution_arn
  force_destroy  = false
  tags           = local.common_tags
}

# 4. IAM Module
module "iam" {
  source = "../../modules/iam"

  name_prefix    = local.name_prefix
  s3_bucket_arns = [module.s3.static_bucket_arn, module.s3.logs_bucket_arn, module.s3.artifacts_bucket_arn]
  tags           = local.common_tags
}

# 5. ACM Module - regional certificate for the ALB
module "acm_regional" {
  count  = var.domain_name != "" ? 1 : 0
  source = "../../modules/acm"

  domain_name               = var.domain_name
  subject_alternative_names = ["*.${var.domain_name}"]
  hosted_zone_id            = var.hosted_zone_id
  tags                      = local.common_tags
}

# 5b. ACM Module - us-east-1 certificate required by CloudFront
module "acm_cloudfront" {
  count  = var.domain_name != "" ? 1 : 0
  source = "../../modules/acm"

  providers = {
    aws = aws.us_east_1
  }

  domain_name               = var.domain_name
  subject_alternative_names = ["*.${var.domain_name}"]
  hosted_zone_id            = var.hosted_zone_id
  tags                      = local.common_tags
}

# 6. WAFv2 Web ACL (scope CLOUDFRONT, created in us-east-1)
module "waf" {
  source = "../../modules/waf"

  providers = {
    aws = aws.us_east_1
  }

  name_prefix            = local.name_prefix
  enable_rate_based_rule = var.waf_enable_rate_based_rule
  rate_limit             = var.waf_rate_limit
  tags                   = local.common_tags
}

# 7. ALB Module
module "alb" {
  source = "../../modules/alb"

  name_prefix                = local.name_prefix
  vpc_id                     = module.vpc.vpc_id
  public_subnet_ids          = module.vpc.public_subnet_ids
  security_group_id          = module.security_groups.alb_security_group_id
  target_port                = 8080
  health_check_path          = "/api/health"
  certificate_arn            = var.domain_name != "" ? module.acm_regional[0].arn : ""
  logs_bucket_id             = module.s3.logs_bucket_id
  origin_verify_header_name  = "X-Origin-Verify"
  origin_verify_header_value = random_password.origin_verify.result
  tags                       = local.common_tags
}

# Package the Node API (api/**, src/app/**, package*.json) for the EC2 instances.
data "archive_file" "app" {
  type        = "zip"
  output_path = "${path.module}/.terraform-build/app.zip"

  dynamic "source" {
    for_each = toset(local.app_source_files)
    content {
      filename = source.value
      content  = file("${local.app_root}/${source.value}")
    }
  }
}

# Upload the bundle to S3 so instances can pull it during bootstrap instead of
# receiving it inline via (16 KB limited) user-data.
resource "aws_s3_object" "app_artifact" {
  bucket      = module.s3.artifacts_bucket_id
  key         = "app/${var.environment}/app.zip"
  source      = data.archive_file.app.output_path
  source_hash = data.archive_file.app.output_base64sha256

  tags = local.common_tags
}

# 8. Auto Scaling Group Module
module "asg" {
  source = "../../modules/asg"

  name_prefix               = local.name_prefix
  instance_type             = var.instance_type
  min_size                  = var.asg_min_size
  max_size                  = var.asg_max_size
  desired_capacity          = var.asg_desired_capacity
  private_subnet_ids        = module.vpc.private_app_subnet_ids
  target_group_arn          = module.alb.target_group_arn
  alb_arn_suffix            = module.alb.alb_arn_suffix
  target_group_arn_suffix   = module.alb.target_group_arn_suffix
  security_group_id         = module.security_groups.app_security_group_id
  iam_instance_profile_name = module.iam.instance_profile_name
  user_data_base64 = base64encode(templatefile("${path.module}/../../src/scripts/user_data.sh.tpl", {
    aws_region      = var.aws_region
    db_secret_arn   = module.rds.secret_arn
    db_host         = module.rds.db_address
    db_user         = "admin"
    db_name         = module.rds.db_name
    db_port         = module.rds.db_port
    app_port        = 8080
    log_group_name  = module.cloudwatch.log_group_name
    artifact_bucket = module.s3.artifacts_bucket_id
    artifact_key    = aws_s3_object.app_artifact.key
    artifact_sha256 = data.archive_file.app.output_sha256
  }))
  tags = local.common_tags
}

# 9. RDS MySQL Module
module "rds" {
  source = "../../modules/rds"

  name_prefix             = local.name_prefix
  private_data_subnet_ids = module.vpc.private_data_subnet_ids
  security_group_id       = module.security_groups.rds_security_group_id
  allocated_storage       = 100
  max_allocated_storage   = 500
  instance_class          = var.db_instance_class
  multi_az                = var.db_multi_az
  db_name                 = "appproddb"
  username                = "admin"
  deletion_protection     = true
  backup_retention_period = 30
  tags                    = local.common_tags
}

# 10. CloudFront Module
module "cloudfront" {
  source = "../../modules/cloudfront"

  name_prefix                = local.name_prefix
  s3_bucket_domain_name      = module.s3.static_bucket_domain_name
  alb_dns_name               = module.alb.alb_dns_name
  acm_certificate_arn        = var.domain_name != "" ? module.acm_cloudfront[0].arn : ""
  domain_names               = var.domain_name != "" ? [var.domain_name] : []
  logs_bucket_domain_name    = module.s3.logs_bucket_domain_name
  web_acl_id                 = module.waf.web_acl_arn
  origin_verify_header_name  = "X-Origin-Verify"
  origin_verify_header_value = random_password.origin_verify.result
  tags                       = local.common_tags
}

# 11. Route 53 Module
module "route53" {
  count  = var.domain_name != "" && var.hosted_zone_id != "" ? 1 : 0
  source = "../../modules/route53"

  domain_name        = var.domain_name
  hosted_zone_id     = var.hosted_zone_id
  target_domain_name = module.cloudfront.distribution_domain_name
  target_zone_id     = module.cloudfront.distribution_hosted_zone_id
}

# 12. CloudWatch Operations Module
module "cloudwatch" {
  source = "../../modules/cloudwatch"

  name_prefix        = local.name_prefix
  asg_name           = module.asg.asg_name
  alb_arn_suffix     = module.alb.alb_arn_suffix
  db_instance_id     = module.rds.db_instance_id
  alarm_email        = var.alarm_email
  log_retention_days = 90
  tags               = local.common_tags
}
