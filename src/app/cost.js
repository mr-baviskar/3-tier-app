/**
 * Cost model for the interactive calculator. Unit prices are illustrative
 * list prices for us-east-1 (USD/month) and are labelled as estimates in the
 * UI — they are not a quote.
 */
export const HOURLY = 730; // average hours per month

export const PRICES = {
  ec2: {
    't3.micro': 0.0104,
    't3.small': 0.0208,
    't3.medium': 0.0416,
    'c6i.large': 0.085,
    'c6i.xlarge': 0.17,
    'm6i.large': 0.096,
  },
  rds: {
    'db.t4g.micro': 0.016,
    'db.t4g.small': 0.032,
    'db.t4g.medium': 0.064,
    'db.r6g.large': 0.29,
    'db.r6g.xlarge': 0.58,
    'db.r6g.2xlarge': 1.16,
  },
  natGatewayMonthly: 32.85,
  natDataGb: 0.045,
  albMonthly: 22.27,
  albLcu: 0.008,
  s3Gb: 0.023,
  cloudfrontGb: 0.085,
  rdsStorageGb: 0.115,
  rdsBackupGb: 0.095,
};

export const DEFAULT_INPUTS = {
  environment: 'dev',
  instanceType: 't3.micro',
  asgSize: 1,
  natCount: 1,
  rdsClass: 'db.t4g.micro',
  multiAz: false,
  storageGb: 20,
  backupRetentionDays: 7,
  monthlyRequestsM: 5,
  trafficGb: 50,
};

export function estimateCost(input = {}) {
  const i = { ...DEFAULT_INPUTS, ...input };
  const ec2Rate = PRICES.ec2[i.instanceType] ?? PRICES.ec2['t3.micro'];
  const rdsRate = PRICES.rds[i.rdsClass] ?? PRICES.rds['db.t4g.micro'];

  const ec2 = ec2Rate * HOURLY * i.asgSize;
  const nat = PRICES.natGatewayMonthly * i.natCount + PRICES.natDataGb * i.trafficGb;
  const alb = PRICES.albMonthly + PRICES.albLcu * (i.monthlyRequestsM * 1.2);
  const rdsCompute = rdsRate * HOURLY * (i.multiAz ? 2 : 1);
  const rdsStorage = PRICES.rdsStorageGb * i.storageGb * (i.multiAz ? 2 : 1);
  const rdsBackup = PRICES.rdsBackupGb * (i.storageGb * 0.4);
  const s3 = PRICES.s3Gb * 20;
  const cloudfront = PRICES.cloudfrontGb * i.trafficGb;

  const lineItems = [
    { key: 'ec2', label: `EC2 (${i.instanceType} x${i.asgSize})`, amount: ec2 },
    { key: 'nat', label: `NAT Gateway x${i.natCount} + data`, amount: nat },
    { key: 'alb', label: 'Application Load Balancer', amount: alb },
    { key: 'rdsCompute', label: `RDS compute (${i.rdsClass}${i.multiAz ? ', Multi-AZ' : ''})`, amount: rdsCompute },
    { key: 'rdsStorage', label: `RDS storage (${i.storageGb} GB)`, amount: rdsStorage },
    { key: 'rdsBackup', label: 'RDS backups', amount: rdsBackup },
    { key: 's3', label: 'S3 static assets', amount: s3 },
    { key: 'cloudfront', label: 'CloudFront data transfer', amount: cloudfront },
  ].map((x) => ({ ...x, amount: Number(x.amount.toFixed(2)) }));

  const monthlyTotal = Number(lineItems.reduce((a, b) => a + b.amount, 0).toFixed(2));

  return {
    currency: 'USD',
    period: 'month',
    monthlyTotal,
    annualTotal: Number((monthlyTotal * 12).toFixed(2)),
    inputs: i,
    lineItems,
    tips: buildTips(i),
  };
}

function buildTips(i) {
  const tips = [];
  if (i.multiAz) tips.push('Multi-AZ roughly doubles RDS compute + storage — keep it for prod, disable for dev.');
  if (i.natCount > 1) tips.push('A single NAT gateway saves ~$33/mo per extra AZ (accept lower egress resilience in non-prod).');
  if (i.asgSize > 3 && i.rdsClass.startsWith('db.t4g')) tips.push('A large fleet with a burstable DB is usually memory-bound — consider a larger RDS class.');
  if (i.trafficGb > 100) tips.push('Add CloudFront caching + compression to cut origin data transfer.');
  tips.push('Reserved Instances / Savings Plans can cut steady EC2 and RDS spend by up to 40%.');
  return tips;
}
