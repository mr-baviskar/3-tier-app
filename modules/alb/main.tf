# 1. Application Load Balancer
resource "aws_lb" "main" {
  name               = "${var.name_prefix}-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [var.security_group_id]
  subnets            = var.public_subnet_ids

  enable_deletion_protection = var.deletion_protection

  # Drop requests with malformed/ambiguous headers (checkov CKV_AWS_131).
  drop_invalid_header_fields = true

  dynamic "access_logs" {
    for_each = var.logs_bucket_id != "" ? toset(["enabled"]) : toset([])
    content {
      bucket  = var.logs_bucket_id
      prefix  = "alb-access-logs"
      enabled = true
    }
  }

  tags = merge(
    var.tags,
    {
      Name = "${var.name_prefix}-alb"
    }
  )
}

# 2. Target Group for Application Tier EC2 instances
resource "aws_lb_target_group" "app" {
  name        = "${var.name_prefix}-app-tg"
  port        = var.target_port
  protocol    = "HTTP"
  vpc_id      = var.vpc_id
  target_type = "instance"

  health_check {
    enabled             = true
    path                = var.health_check_path
    port                = var.target_port
    protocol            = "HTTP"
    interval            = 30
    timeout             = 5
    healthy_threshold   = 3
    unhealthy_threshold = 3
    matcher             = "200"
  }

  lifecycle {
    create_before_destroy = true
  }

  tags = merge(
    var.tags,
    {
      Name = "${var.name_prefix}-app-tg"
    }
  )
}

# 3. HTTP Listener.
# When a certificate is configured the HTTP listener redirects to HTTPS; when no
# certificate is configured it returns a hard 403 so the origin is never reached
# without the CloudFront origin-verify secret header.
resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.main.arn
  port              = 80
  protocol          = "HTTP"

  dynamic "default_action" {
    for_each = var.certificate_arn != "" ? toset(["enabled"]) : toset([])
    content {
      type = "redirect"

      redirect {
        port        = "443"
        protocol    = "HTTPS"
        status_code = "HTTP_301"
      }
    }
  }

  dynamic "default_action" {
    for_each = var.certificate_arn == "" ? toset(["enabled"]) : toset([])
    content {
      type = "fixed-response"

      fixed_response {
        content_type = "text/plain"
        message_body = "Forbidden"
        status_code  = "403"
      }
    }
  }
}

# 4. HTTPS Listener (Created only if Certificate ARN provided).
# Default action is a hard 403; traffic is only forwarded by the listener rule
# below when it presents the expected CloudFront origin-verify header.
resource "aws_lb_listener" "https" {
  count             = var.certificate_arn != "" ? 1 : 0
  load_balancer_arn = aws_lb.main.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  certificate_arn   = var.certificate_arn

  default_action {
    type = "fixed-response"

    fixed_response {
      content_type = "text/plain"
      message_body = "Forbidden"
      status_code  = "403"
    }
  }
}

# 5. Forward rule matching ONLY on the shared CloudFront origin-verify header.
# Attached to the HTTP listener when no certificate exists (HTTP is the
# origin-facing listener) and to the HTTPS listener otherwise.
resource "aws_lb_listener_rule" "http_origin_verify" {
  count        = var.certificate_arn == "" && var.origin_verify_header_value != "" ? 1 : 0
  listener_arn = aws_lb_listener.http.arn
  priority     = 100

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.app.arn
  }

  condition {
    http_header {
      http_header_name = var.origin_verify_header_name
      values           = [var.origin_verify_header_value]
    }
  }
}

resource "aws_lb_listener_rule" "https_origin_verify" {
  count        = var.certificate_arn != "" && var.origin_verify_header_value != "" ? 1 : 0
  listener_arn = aws_lb_listener.https[0].arn
  priority     = 100

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.app.arn
  }

  condition {
    http_header {
      http_header_name = var.origin_verify_header_name
      values           = [var.origin_verify_header_value]
    }
  }
}

# 6. Optional ALB security group ingress from managed prefix lists.
# Provided for standalone use; when the ALB security group is managed by the
# security_groups module, supply the prefix lists there instead to avoid
# creating duplicate rules.
resource "aws_security_group_rule" "alb_prefix_list_ingress" {
  count = length(var.allowed_ingress_prefix_list_ids)

  type              = "ingress"
  description       = "Allow HTTP/HTTPS from managed prefix list ${var.allowed_ingress_prefix_list_ids[count.index]}"
  from_port         = 80
  to_port           = 443
  protocol          = "tcp"
  prefix_list_ids   = [var.allowed_ingress_prefix_list_ids[count.index]]
  security_group_id = var.security_group_id
}
