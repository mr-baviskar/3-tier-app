locals {
  # Split the configured ingress CIDRs into IPv4 and IPv6 families. The ALB
  # security group only opens 0.0.0.0/0 (or the supplied CIDRs) when no managed
  # prefix lists are provided.
  alb_ingress_ipv4 = [for cidr in var.alb_ingress_cidrs : cidr if !strcontains(cidr, ":")]
  alb_ingress_ipv6 = [for cidr in var.alb_ingress_cidrs : cidr if strcontains(cidr, ":")]
}

# 1. ALB Security Group (Public facing)
resource "aws_security_group" "alb" {
  name        = "${var.name_prefix}-alb-sg"
  description = "Controls HTTP/HTTPS traffic to the Application Load Balancer"
  vpc_id      = var.vpc_id

  # When no prefix lists are supplied, allow HTTP/HTTPS from the configured CIDRs.
  dynamic "ingress" {
    for_each = length(var.alb_ingress_prefix_list_ids) == 0 ? [80, 443] : []
    content {
      description      = "Allow HTTP/HTTPS on port ${ingress.value} from configured CIDRs"
      from_port        = ingress.value
      to_port          = ingress.value
      protocol         = "tcp"
      cidr_blocks      = local.alb_ingress_ipv4
      ipv6_cidr_blocks = local.alb_ingress_ipv6
    }
  }

  # When prefix lists are supplied, restrict HTTP/HTTPS strictly to them
  # (e.g. the CloudFront origin-facing managed prefix list).
  dynamic "ingress" {
    for_each = toset(var.alb_ingress_prefix_list_ids)
    content {
      description     = "Allow HTTP/HTTPS from managed prefix list ${ingress.value}"
      from_port       = 80
      to_port         = 443
      protocol        = "tcp"
      prefix_list_ids = [ingress.value]
    }
  }

  egress {
    description      = "Allow all outbound traffic"
    from_port        = 0
    to_port          = 0
    protocol         = "-1"
    cidr_blocks      = ["0.0.0.0/0"]
    ipv6_cidr_blocks = ["::/0"]
  }

  tags = merge(
    var.tags,
    {
      Name = "${var.name_prefix}-alb-sg"
    }
  )
}

# 2. Application Security Group (EC2 Instances in Private App Subnets)
resource "aws_security_group" "app" {
  name        = "${var.name_prefix}-app-sg"
  description = "Controls traffic to EC2 app instances (Strictly allowed from ALB only)"
  vpc_id      = var.vpc_id

  ingress {
    description     = "Allow app port traffic strictly from ALB Security Group"
    from_port       = var.app_port
    to_port         = var.app_port
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  egress {
    description      = "Allow outbound internet egress for package updates & SSM"
    from_port        = 0
    to_port          = 0
    protocol         = "-1"
    cidr_blocks      = ["0.0.0.0/0"]
    ipv6_cidr_blocks = ["::/0"]
  }

  tags = merge(
    var.tags,
    {
      Name = "${var.name_prefix}-app-sg"
    }
  )
}

# 3. Database Security Group (RDS in Isolated Data Subnets)
resource "aws_security_group" "rds" {
  name        = "${var.name_prefix}-rds-sg"
  description = "Controls traffic to RDS MySQL (Strictly allowed from App Security Group only)"
  vpc_id      = var.vpc_id

  ingress {
    description     = "Allow MySQL traffic strictly from App Security Group"
    from_port       = var.db_port
    to_port         = var.db_port
    protocol        = "tcp"
    security_groups = [aws_security_group.app.id]
  }

  egress {
    description = "No outbound connection allowed from Database Tier"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = []
  }

  tags = merge(
    var.tags,
    {
      Name = "${var.name_prefix}-rds-sg"
    }
  )
}
