# Terraform Remote State Bootstrap

This root module creates the shared infrastructure that every environment
(`environments/dev`, `environments/staging`, `environments/prod`) uses as its
remote backend:

- an **S3 bucket** for `.tfstate` files — encrypted (SSE), versioned and with all
  public access blocked, and
- a **DynamoDB table** for state locking (`PAY_PER_REQUEST`, hash key `LockID`
  of type `S`).

Both resources use `prevent_destroy` so the state store is not accidentally
deleted by a later `terraform destroy`.

## Usage

Run this module **once**, with credentials that can create S3 and DynamoDB
resources, before initialising any environment:

```bash
cd bootstrap
terraform init
terraform apply
```

Then feed the outputs into each environment's backend configuration. The
`backend_config` output already contains the `bucket`, `dynamodb_table`,
`region` and `encrypt` values:

```bash
cd ../environments/dev
terraform init \
  -backend-config="bucket=$(terraform -chdir=../../bootstrap output -raw state_bucket_name)" \
  -backend-config="dynamodb_table=$(terraform -chdir=../../bootstrap output -raw lock_table_name)" \
  -backend-config="region=us-east-1" \
  -backend-config="encrypt=true"
```

Each environment also declares its own `key` (for example
`dev/terraform.tfstate`) inside `environments/*/backend.tf`, so a single bucket
and table can back all environments.

## Inputs

| Name                | Description                          | Default                  |
| ------------------- | ------------------------------------ | ------------------------ |
| `aws_region`        | Region for the state resources       | `us-east-1`              |
| `state_bucket_name` | S3 bucket name for state             | `three-tier-tf-state`    |
| `lock_table_name`   | DynamoDB table name for locking      | `three-tier-tf-locks`    |
| `tags`              | Tags applied to the state resources  | project/default tags     |

## Outputs

| Name                 | Description                                        |
| -------------------- | -------------------------------------------------- |
| `state_bucket_name`  | S3 bucket name for Terraform state                 |
| `state_bucket_arn`   | S3 bucket ARN for Terraform state                  |
| `lock_table_name`    | DynamoDB table name for state locking              |
| `lock_table_arn`     | DynamoDB table ARN for state locking               |
| `backend_config`     | Map of values for `terraform init -backend-config` |

> Note: the bucket name must be globally unique. Change `state_bucket_name`
> (e.g. add a suffix) if the default name is already taken. Remember to update
> the `bucket` value passed via `-backend-config` accordingly.
