#!/bin/bash
set -euo pipefail

# Log user-data output to file and console (collected by the CloudWatch agent).
exec > >(tee /var/log/user-data.log | logger -t user-data -s 2>/dev/null) 2>&1
echo "Starting three-tier-app bootstrap..."

export AWS_REGION="${aws_region}"
export AWS_DEFAULT_REGION="${aws_region}"

APP_DIR="/opt/three-tier-app"
APP_PORT="${app_port}"

# --- Install OS packages (idempotent) ---
dnf update -y || true
dnf install -y amazon-cloudwatch-agent jq nodejs npm unzip

# Ensure unzip is present even on minimal images.
command -v unzip >/dev/null 2>&1 || dnf install -y unzip

# --- Dedicated unprivileged application user ---
if ! id -u appuser >/dev/null 2>&1; then
  useradd -r -s /bin/false appuser
fi

# --- Unpack the application bundle (Node API: api/**, src/app/**, package*.json) ---
# The bundle is fetched from S3 rather than embedded in user-data, which keeps
# this script well under the EC2 16 KB user-data limit and lets instances pull
# the exact artifact version Terraform uploaded (verified by SHA-256).
mkdir -p "$APP_DIR"
if [ -n "$APP_DIR" ] && [ "$APP_DIR" != "/" ]; then
  rm -rf "$APP_DIR"/*
fi

ARTIFACT_BUCKET="${artifact_bucket}"
ARTIFACT_KEY="${artifact_key}"
ARTIFACT_SHA256="${artifact_sha256}"

BUNDLE="/tmp/three-tier-app.zip"
echo "Downloading application bundle from s3://$ARTIFACT_BUCKET/$ARTIFACT_KEY ..."
aws s3 cp "s3://$ARTIFACT_BUCKET/$ARTIFACT_KEY" "$BUNDLE" --region "$AWS_REGION"
echo "$ARTIFACT_SHA256  $BUNDLE" | sha256sum -c -
unzip -o "$BUNDLE" -d "$APP_DIR"
rm -f "$BUNDLE"

# --- Install production dependencies ---
cd "$APP_DIR"
if [ -f package-lock.json ]; then
  npm ci --omit=dev
else
  npm install --omit=dev
fi

# --- Resolve database connection parameters ---
# Base values come from Terraform; the master password is never written to disk
# and is instead resolved at runtime from Secrets Manager via DB_SECRET_ARN.
DB_HOST="${db_host}"
DB_PORT="${db_port}"
DB_USER="${db_user}"
DB_NAME="${db_name}"
DB_SECRET_ARN="${db_secret_arn}"

if [ -n "$DB_SECRET_ARN" ]; then
  echo "Resolving database connection parameters from Secrets Manager..."
  SECRET_JSON="$(aws secretsmanager get-secret-value --secret-id "$DB_SECRET_ARN" --region "$AWS_REGION" --query SecretString --output text 2>/dev/null || echo '{}')"
  SECRET_HOST="$(echo "$SECRET_JSON" | jq -r '.host // empty')"
  SECRET_PORT="$(echo "$SECRET_JSON" | jq -r '.port // empty')"
  SECRET_USER="$(echo "$SECRET_JSON" | jq -r '.username // empty')"
  SECRET_DB="$(echo "$SECRET_JSON" | jq -r '.dbname // empty')"
  if [ -n "$SECRET_HOST" ] && [ "$SECRET_HOST" != "null" ]; then DB_HOST="$SECRET_HOST"; fi
  if [ -n "$SECRET_PORT" ] && [ "$SECRET_PORT" != "null" ]; then DB_PORT="$SECRET_PORT"; fi
  if [ -n "$SECRET_USER" ] && [ "$SECRET_USER" != "null" ]; then DB_USER="$SECRET_USER"; fi
  if [ -n "$SECRET_DB" ] && [ "$SECRET_DB" != "null" ]; then DB_NAME="$SECRET_DB"; fi
fi

# --- Write the environment file consumed by systemd ---
cat <<EOF > "$APP_DIR/.env"
NODE_ENV=production
PORT=$APP_PORT
AWS_REGION=$AWS_REGION
LOG_LEVEL=info
DB_HOST=$DB_HOST
DB_PORT=$DB_PORT
DB_USER=$DB_USER
DB_NAME=$DB_NAME
DB_SECRET_ARN=$DB_SECRET_ARN
EOF

chmod 600 "$APP_DIR/.env"
chown appuser:appuser "$APP_DIR/.env"
chown -R appuser:appuser "$APP_DIR"

# --- systemd unit ---
cat <<EOF > /etc/systemd/system/three-tier-app.service
[Unit]
Description=AWS Three-Tier Sample Application API
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=appuser
Group=appuser
WorkingDirectory=$APP_DIR
EnvironmentFile=$APP_DIR/.env
ExecStart=/usr/bin/node src/app/index.js
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable three-tier-app
systemctl restart three-tier-app

# --- CloudWatch Agent configuration ---
cat <<EOF > /opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json
{
  "agent": {
    "metrics_collection_interval": 60,
    "run_as_user": "root"
  },
  "logs": {
    "logs_collected": {
      "files": {
        "collect_list": [
          {
            "file_path": "/var/log/messages",
            "log_group_name": "${log_group_name}",
            "log_stream_name": "{instance_id}/system-messages"
          },
          {
            "file_path": "/var/log/user-data.log",
            "log_group_name": "${log_group_name}",
            "log_stream_name": "{instance_id}/user-data"
          }
        ]
      }
    }
  },
  "metrics": {
    "metrics_collected": {
      "mem": {
        "measurement": ["mem_used_percent"]
      },
      "disk": {
        "measurement": ["used_percent"],
        "resources": ["/"]
      }
    }
  }
}
EOF

/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl \
  -a fetch-config \
  -m ec2 \
  -c file:/opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json \
  -s

echo "Bootstrap completed successfully."
