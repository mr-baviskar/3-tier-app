/**
 * Generates the onboarding artifacts a customer needs to grant read-only,
 * cross-account access: the trust policy, the scoped permission policy, a
 * CloudFormation template and a Terraform snippet.
 *
 * Everything is derived from the app's account id + the per-user External ID.
 * The permission set is deliberately read-only and narrow.
 */
import { config } from './config.js';

export const READ_ONLY_ACTIONS = [
  'sts:GetCallerIdentity',
  'cloudwatch:GetMetricData',
  'cloudwatch:GetMetricStatistics',
  'cloudwatch:ListMetrics',
  'cloudwatch:DescribeAlarms',
  'ec2:DescribeInstances',
  'ec2:DescribeInstanceStatus',
  'ec2:DescribeTags',
  'ec2:DescribeRegions',
  'ec2:DescribeAvailabilityZones',
  'autoscaling:DescribeAutoScalingGroups',
  'autoscaling:DescribeAutoScalingInstances',
  'elasticloadbalancing:DescribeLoadBalancers',
  'elasticloadbalancing:DescribeTargetGroups',
  'elasticloadbalancing:DescribeTargetHealth',
  'rds:DescribeDBInstances',
  'rds:DescribeDBClusters',
  'ce:GetCostAndUsage',
  'ce:GetCostForecast',
  'ce:GetDimensionValues',
];

function trustPolicy(appAccountId, externalId) {
  return {
    Version: '2012-10-17',
    Statement: [
      {
        Effect: 'Allow',
        Principal: { AWS: `arn:aws:iam::${appAccountId || 'APP_ACCOUNT_ID'}:root` },
        Action: 'sts:AssumeRole',
        Condition: { StringEquals: { 'sts:ExternalId': externalId } },
      },
    ],
  };
}

function permissionPolicy() {
  return {
    Version: '2012-10-17',
    Statement: [{ Effect: 'Allow', Action: READ_ONLY_ACTIONS, Resource: '*' }],
  };
}

function cfnTemplate({ appAccountId, externalId }) {
  const principal = appAccountId || 'APP_ACCOUNT_ID';
  const actions = READ_ONLY_ACTIONS.map((a) => `                    - ${a}`).join('\n');
  return `AWSTemplateFormatVersion: '2010-09-09'
Description: >-
  Read-only, cross-account access for the AWS Three-Tier Console. Creates an IAM
  role the console can assume, gated by a unique External ID. No access keys.
Parameters:
  ExternalId:
    Type: String
    Description: External ID shown in the console (do not change).
    Default: ${externalId}
  AppPrincipalAccountId:
    Type: String
    Description: AWS account ID of the console (do not change).
    Default: ${principal}
Resources:
  ThreeTierConsoleReadOnlyRole:
    Type: AWS::IAM::Role
    Properties:
      RoleName: ThreeTierConsoleReadOnly
      Description: Read-only role assumed by the AWS Three-Tier Console.
      MaxSessionDuration: 3600
      AssumeRolePolicyDocument:
        Version: '2012-10-17'
        Statement:
          - Effect: Allow
            Principal:
              AWS: !Sub 'arn:aws:iam::\${AppPrincipalAccountId}:root'
            Action: sts:AssumeRole
            Condition:
              StringEquals:
                sts:ExternalId: !Ref ExternalId
      Policies:
        - PolicyName: ThreeTierConsoleReadOnly
          PolicyDocument:
            Version: '2012-10-17'
            Statement:
              - Effect: Allow
                Resource: '*'
                Action:
${actions}
Outputs:
  RoleArn:
    Description: Paste this into the console.
    Value: !GetAtt ThreeTierConsoleReadOnlyRole.Arn
`;
}

function terraformSnippet({ appAccountId, externalId }) {
  const principal = appAccountId || 'APP_ACCOUNT_ID';
  return `# Read-only cross-account role for the AWS Three-Tier Console.
# Creates an IAM role with a unique External ID — no access keys.

variable "console_account_id" {
  type        = string
  description = "AWS account ID of the Three-Tier Console."
  default     = "${principal}"
}

resource "aws_iam_role" "three_tier_console_readonly" {
  name                 = "ThreeTierConsoleReadOnly"
  max_session_duration = 3600

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Principal = { AWS = "arn:aws:iam::\${var.console_account_id}:root" }
      Action = "sts:AssumeRole"
      Condition = { StringEquals = { "sts:ExternalId" = "${externalId}" } }
    }]
  })
}

resource "aws_iam_role_policy" "readonly" {
  name = "ThreeTierConsoleReadOnly"
  role = aws_iam_role.three_tier_console_readonly.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Resource = "*"
      Action   = ${JSON.stringify(READ_ONLY_ACTIONS, null, 4).replace(/\n/g, '\n      ')}
    }]
  })
}

output "role_arn" {
  value = aws_iam_role.three_tier_console_readonly.arn
}
`;
}

export function buildSetup({ externalId }) {
  const appAccountId = config.aws.appAccountId;
  const region = config.aws.region;
  const template = cfnTemplate({ appAccountId, externalId });

  // A CloudFormation quick-create link needs a publicly reachable template URL.
  // When one is configured we build the link; otherwise the UI offers copy-paste.
  const quickCreateUrl = config.aws.cfnTemplateUrl
    ? `https://${region}.console.aws.amazon.com/cloudformation/home?region=${region}#/stacks/quickcreate?templateURL=${encodeURIComponent(
        config.aws.cfnTemplateUrl,
      )}&stackName=ThreeTierConsoleReadOnly&param_ExternalId=${encodeURIComponent(externalId)}`
    : null;

  return {
    appAccountId: appAccountId || null,
    appRoleArn: config.aws.roleAssumerArn || null,
    region,
    externalId,
    trustPolicy: trustPolicy(appAccountId, externalId),
    permissionPolicy: permissionPolicy(),
    permissions: READ_ONLY_ACTIONS,
    cfnTemplate: template,
    cfnQuickCreateUrl: quickCreateUrl,
    terraformSnippet: terraformSnippet({ appAccountId, externalId }),
  };
}
