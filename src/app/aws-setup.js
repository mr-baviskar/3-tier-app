/**
 * Generates the onboarding artifacts a customer needs to grant read-only,
 * cross-account access: the trust policy, the scoped permission policy, a
 * CloudFormation template and a Terraform snippet.
 *
 * Everything is derived from the app's account id + the per-user External ID.
 * The permission set is deliberately read-only and narrow, and is split into
 * the actions the console needs for every page (required) and the actions that
 * unlock optional panes such as Security Hub / GuardDuty (optional).
 */
import { config } from './config.js';

/** Needed for Dashboard, Resources, CloudWatch, Topology and Cost. */
export const REQUIRED_ACTIONS = [
  'sts:GetCallerIdentity',
  'cloudwatch:GetMetricData',
  'cloudwatch:ListMetrics',
  'ec2:DescribeInstances',
  'ec2:DescribeInstanceStatus',
  'ec2:DescribeTags',
  'ec2:DescribeRegions',
  'ec2:DescribeAvailabilityZones',
  'ec2:DescribeVpcs',
  'ec2:DescribeSubnets',
  'ec2:DescribeSecurityGroups',
  'ec2:DescribeNetworkAcls',
  'ec2:DescribeInternetGateways',
  'ec2:DescribeNatGateways',
  'autoscaling:DescribeAutoScalingGroups',
  'autoscaling:DescribeAutoScalingInstances',
  'elasticloadbalancing:DescribeLoadBalancers',
  'elasticloadbalancing:DescribeListeners',
  'elasticloadbalancing:DescribeTargetGroups',
  'elasticloadbalancing:DescribeTargetHealth',
  'rds:DescribeDBInstances',
  'rds:DescribeDBClusters',
  'ce:GetCostAndUsage',
];

/** Unlock Security (S3 / Secrets Manager / Security Hub / GuardDuty) and Logs. */
export const OPTIONAL_ACTIONS = [
  'cloudwatch:GetMetricStatistics',
  'cloudwatch:DescribeAlarms',
  'ce:GetCostForecast',
  'ce:GetDimensionValues',
  's3:ListAllMyBuckets',
  's3:GetBucketLocation',
  's3:GetBucketVersioning',
  's3:GetBucketPublicAccessBlock',
  'logs:DescribeLogGroups',
  'logs:FilterLogEvents',
  'secretsmanager:ListSecrets',
  'securityhub:DescribeHub',
  'securityhub:GetFindings',
  'guardduty:ListDetectors',
  'guardduty:GetDetector',
];

/** The full union - kept for the `/api/aws/permissions` endpoint + tests. */
export const READ_ONLY_ACTIONS = [...REQUIRED_ACTIONS, ...OPTIONAL_ACTIONS];

/**
 * Every one of these actions operates on account-wide inventory, so IAM cannot
 * express a tighter resource scope than `*` - AWS only supports `*` for these
 * Describe/List/Get calls. This wildcard is unavoidable and read-only.
 */
export const WILDCARD_NOTE =
  'Resource is "*" for all actions because AWS does not support scoping Describe/List/Get inventory calls to specific ARNs. The grant is read-only (no Create/Delete/Put/Modify action is included).';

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
    Statement: [
      { Sid: 'RequiredReadOnly', Effect: 'Allow', Action: REQUIRED_ACTIONS, Resource: '*' },
      { Sid: 'OptionalReadOnly', Effect: 'Allow', Action: OPTIONAL_ACTIONS, Resource: '*' },
    ],
  };
}

function cfnTemplate({ appAccountId, externalId }) {
  const principal = appAccountId || 'APP_ACCOUNT_ID';
  const required = REQUIRED_ACTIONS.map((a) => `                    - ${a}`).join('\n');
  const optional = OPTIONAL_ACTIONS.map((a) => `                    - ${a}`).join('\n');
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
              - Sid: RequiredReadOnly
                Effect: Allow
                Resource: '*'
                Action:
${required}
              - Sid: OptionalReadOnly
                Effect: Allow
                Resource: '*'
                Action:
${optional}
Outputs:
  RoleArn:
    Description: Paste this into the console.
    Value: !GetAtt ThreeTierConsoleReadOnlyRole.Arn
`;
}

function terraformSnippet({ appAccountId, externalId }) {
  const principal = appAccountId || 'APP_ACCOUNT_ID';
  const requiredJson = JSON.stringify(REQUIRED_ACTIONS, null, 4).replace(/\n/g, '\n      ');
  const optionalJson = JSON.stringify(OPTIONAL_ACTIONS, null, 4).replace(/\n/g, '\n      ');
  return `# Read-only cross-account role for the AWS Three-Tier Console.
# Creates an IAM role with a unique External ID - no access keys.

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
    Statement = [
      {
        Sid      = "RequiredReadOnly"
        Effect   = "Allow"
        Resource = "*"
        Action   = ${requiredJson}
      },
      {
        Sid      = "OptionalReadOnly"
        Effect   = "Allow"
        Resource = "*"
        Action   = ${optionalJson}
      }
    ]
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
    requiredActions: REQUIRED_ACTIONS,
    optionalActions: OPTIONAL_ACTIONS,
    wildcardNote: WILDCARD_NOTE,
    cfnTemplate: template,
    cfnQuickCreateUrl: quickCreateUrl,
    terraformSnippet: terraformSnippet({ appAccountId, externalId }),
  };
}
