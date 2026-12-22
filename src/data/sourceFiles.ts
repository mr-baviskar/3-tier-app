/**
 * Real repository source files embedded for the in-app "Source Code" viewer.
 * The content is reproduced verbatim from the files on disk: backslashes,
 * backticks and ${...} sequences are escaped so the module compiles as a TS
 * template literal while still rendering the original text.
 */

export interface SourceFile {
  name: string;
  lang: 'js' | 'bash' | 'json' | 'text';
  description: string;
  code: string;
}

export const SOURCE_FILES: SourceFile[] = [
  {
    name: 'api/index.js',
    lang: 'js',
    description: 'Vercel serverless entry point that wraps the consolidated Express app.',
    code: `import { createApp } from '../src/app/app.js';

/**
 * Vercel serverless entry point. Exports the Express app so the platform
 * (via @vercel/node) wraps it as a handler. All /api/* requests are rewritten
 * here by vercel.json. Static files are served by Vercel, not Express.
 */
const app = createApp({ serveStatic: false });

export default app;
`,
  },
  {
    name: 'Dockerfile',
    lang: 'text',
    description: 'Multi-stage container build: compiles the SPA, prunes dev deps and runs the API as a non-root user.',
    code: `# syntax=docker/dockerfile:1

# ── Stage 1: build the frontend ──────────────────────────────
FROM node:22.11.0-alpine3.20 AS web
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
RUN npm run build

# ── Stage 2: production dependencies only ────────────────────
FROM node:22.11.0-alpine3.20 AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && npm cache clean --force

# ── Stage 3: minimal runtime ─────────────────────────────────
FROM node:22.11.0-alpine3.20 AS runner
WORKDIR /app
ENV NODE_ENV=production \\
    PORT=8080

# Non-root user (least privilege).
RUN addgroup -g 1001 -S nodejs && adduser -u 1001 -S nodejs -G nodejs

COPY --from=deps  /app/node_modules ./node_modules
COPY package.json ./
COPY src/app ./src/app
COPY api ./api
COPY --from=web /app/dist ./dist

USER nodejs
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \\
  CMD wget -qO- http://127.0.0.1:8080/health >/dev/null 2>&1 || exit 1

CMD ["node", "src/app/index.js"]
`,
  },
  {
    name: 'user_data.sh.tpl',
    lang: 'bash',
    description: 'EC2 launch-template bootstrap: installs Node, pulls Secrets Manager credentials and registers a systemd service.',
    code: `#!/bin/bash
set -e

# Log user-data output to file and console
exec > >(tee /var/log/user-data.log|logger -t user-data -s 2>/dev/null) 2>&1
echo "Starting bootstrap script..."

# Update packages and install dependencies
dnf update -y
dnf install -y amazon-cloudwatch-agent jq nodejs npm

# Create application directory and user
mkdir -p /opt/three-tier-app
useradd -r -s /bin/false appuser || true

# Fetch Database Credentials from Secrets Manager if secret ARN provided
if [ -n "\${db_secret_arn}" ]; then
  echo "Fetching DB secrets from AWS Secrets Manager..."
  SECRET_JSON=$(aws secretsmanager get-secret-value --secret-id "\${db_secret_arn}" --region "\${aws_region}" --query SecretString --output text)
  export DB_HOST=$(echo $SECRET_JSON | jq -r .host)
  export DB_USER=$(echo $SECRET_JSON | jq -r .username)
  export DB_PASSWORD=$(echo $SECRET_JSON | jq -r .password)
  export DB_NAME=$(echo $SECRET_JSON | jq -r .dbname)
  export DB_PORT=$(echo $SECRET_JSON | jq -r .port)
else
  export DB_HOST="\${db_host}"
  export DB_USER="\${db_user}"
  export DB_PASSWORD="\${db_password}"
  export DB_NAME="\${db_name}"
  export DB_PORT="\${db_port}"
fi

# Write application files
cat <<'EOF' > /opt/three-tier-app/package.json
\${package_json}
EOF

cat <<'EOF' > /opt/three-tier-app/index.js
\${app_index_js}
EOF

mkdir -p /opt/three-tier-app/public
cat <<'EOF' > /opt/three-tier-app/public/index.html
\${app_index_html}
EOF

cd /opt/three-tier-app
npm install --production
chown -R appuser:appuser /opt/three-tier-app

# Create environment variable file for Systemd
cat <<EOF > /opt/three-tier-app/.env
PORT=\${app_port}
NODE_ENV=production
DB_HOST=$DB_HOST
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD
DB_NAME=$DB_NAME
DB_PORT=$DB_PORT
EOF

chmod 600 /opt/three-tier-app/.env
chown appuser:appuser /opt/three-tier-app/.env

# Create Systemd Service for App
cat <<EOF > /etc/systemd/system/three-tier-app.service
[Unit]
Description=AWS Three-Tier Sample Application Server
After=network.target

[Service]
Type=simple
User=appuser
WorkingDirectory=/opt/three-tier-app
EnvironmentFile=/opt/three-tier-app/.env
ExecStart=/usr/bin/node index.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable three-tier-app
systemctl start three-tier-app

# Configure CloudWatch Agent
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
            "log_group_name": "\${log_group_name}",
            "log_stream_name": "{instance_id}/system-messages"
          },
          {
            "file_path": "/var/log/user-data.log",
            "log_group_name": "\${log_group_name}",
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

/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl \\
  -a fetch-config \\
  -m ec2 \\
  -c file:/opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json \\
  -s

echo "Bootstrap completed successfully."
`,
  },
  {
    name: 'package.json',
    lang: 'json',
    description: 'Project manifest with scripts, dependencies and tooling for the console and Node API.',
    code: `{
  "name": "aws-three-tier-web-application",
  "version": "2.0.0",
  "description": "Production-grade AWS Three-Tier Web Application: modular Terraform, a secure Node/Express API, and a single interactive Vite + React console.",
  "private": true,
  "type": "module",
  "main": "api/index.js",
  "engines": {
    "node": ">=20"
  },
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview --port 4173",
    "start:api": "node src/app/index.js",
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "typecheck": "tsc -b --pretty",
    "test": "vitest run",
    "test:coverage": "vitest run --coverage",
    "test:e2e": "playwright test",
    "prepare": "node -e \\"process.exit(0)\\""
  },
  "dependencies": {
    "@aws-sdk/client-secrets-manager": "^3.620.0",
    "@radix-ui/react-dialog": "^1.1.1",
    "@radix-ui/react-dropdown-menu": "^2.1.1",
    "@radix-ui/react-slider": "^1.2.0",
    "@radix-ui/react-switch": "^1.1.0",
    "@radix-ui/react-tabs": "^1.1.0",
    "@radix-ui/react-tooltip": "^1.1.2",
    "@tanstack/react-query": "^5.51.23",
    "@xyflow/react": "^12.3.0",
    "clsx": "^2.1.1",
    "cmdk": "^1.0.0",
    "compression": "^1.7.4",
    "cors": "^2.8.5",
    "express": "^4.19.2",
    "express-rate-limit": "^7.4.0",
    "framer-motion": "^11.3.28",
    "helmet": "^7.1.0",
    "lucide-react": "^0.427.0",
    "mysql2": "^3.11.0",
    "pino": "^9.3.2",
    "pino-http": "^10.2.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^7.18.8",
    "recharts": "^2.12.7",
    "sonner": "^1.5.0",
    "tailwind-merge": "^2.5.2",
    "zod": "^4.6.7",
    "zustand": "^4.5.5"
  },
  "devDependencies": {
    "@eslint/js": "^9.9.0",
    "@playwright/test": "^1.46.1",
    "@tailwindcss/typography": "^0.5.15",
    "@testing-library/jest-dom": "^6.4.8",
    "@testing-library/react": "^16.0.0",
    "@testing-library/user-event": "^14.5.2",
    "@types/compression": "^1.7.5",
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/node": "^20.16.1",
    "@types/react": "^18.3.4",
    "@types/react-dom": "^18.3.0",
    "@types/supertest": "^6.0.2",
    "@vitejs/plugin-react": "^4.3.1",
    "@vitest/coverage-v8": "^2.0.5",
    "autoprefixer": "^10.4.20",
    "eslint": "^9.9.0",
    "eslint-config-prettier": "^9.1.0",
    "eslint-plugin-react-hooks": "^5.0.0",
    "eslint-plugin-react-refresh": "^0.4.9",
    "globals": "^15.9.0",
    "jsdom": "^24.1.1",
    "postcss": "^8.4.41",
    "prettier": "^3.3.3",
    "supertest": "^7.0.0",
    "tailwindcss": "^3.4.10",
    "typescript": "^5.5.4",
    "typescript-eslint": "^8.1.0",
    "vite": "^5.4.2",
    "vitest": "^2.0.5"
  }
}
`,
  },
];
