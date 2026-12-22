variable "name_prefix" {
  description = "Prefix for all resource names"
  type        = string
}

variable "managed_rule_groups" {
  description = "List of AWS managed rule groups to attach, in evaluation priority order (lower priority evaluates first)"
  type = list(object({
    name     = string
    priority = number
  }))
  default = [
    {
      name     = "AWSManagedRulesCommonRuleSet"
      priority = 10
    },
    {
      name     = "AWSManagedRulesKnownBadInputsRuleSet"
      priority = 20
    },
    {
      name     = "AWSManagedRulesAmazonIpReputationList"
      priority = 30
    },
  ]
}

variable "cloudwatch_metrics_enabled" {
  description = "Whether to publish WAF metrics to CloudWatch"
  type        = bool
  default     = true
}

variable "sampled_requests_enabled" {
  description = "Whether to capture sampled requests for the web ACL and its rules"
  type        = bool
  default     = true
}

variable "enable_rate_based_rule" {
  description = "Whether to create an IP-based rate-limiting rule"
  type        = bool
  default     = true
}

variable "rate_based_rule_priority" {
  description = "Evaluation priority of the rate-based rule (must not clash with managed rule group priorities)"
  type        = number
  default     = 1
}

variable "rate_limit" {
  description = "Maximum number of requests allowed from a single IP in any 5-minute window before blocking"
  type        = number
  default     = 2000
}

variable "tags" {
  description = "Map of tags to assign to the web ACL"
  type        = map(string)
  default     = {}
}
