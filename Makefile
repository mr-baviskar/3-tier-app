# AWS Three-Tier Web Application - task runner
#
#   make            # list targets
#   make verify     # the full local gate (lint + types + tests + build + tf validate)
#
# Override the environment for the Terraform targets with ENV=dev|staging|prod
# (default: dev).  e.g.  make tf-plan ENV=prod

SHELL := /bin/bash
.DEFAULT_GOAL := help
ENV ?= dev
TF_DIR := environments/$(ENV)

.PHONY: help install dev build preview lint lint-fix typecheck test test-coverage test-e2e format format-check verify clean \
        docker-build docker-up docker-down docker-logs \
        tf-fmt tf-init tf-validate tf-plan tf-apply tf-destroy tf-output bootstrap-init bootstrap-apply

## ---- Help ---------------------------------------------------------------
help: ## Show this help
	@grep -hE '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN{FS=":.*?## "}{printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'

## ---- Application --------------------------------------------------------
install: ## Install dependencies (clean, reproducible)
	npm ci

dev: ## Run the Vite dev server (frontend HMR on :5173)
	npm run dev

build: ## Type-check and build the production frontend bundle into dist/
	npm run build

preview: ## Serve the built bundle locally on :4173
	npm run preview

lint: ## ESLint the whole project (fails on errors)
	npm run lint

lint-fix: ## ESLint with --fix
	npm run lint:fix

typecheck: ## TypeScript project build (no emit)
	npm run typecheck

test: ## Run the unit/API test suite (vitest)
	npm run test

test-coverage: ## Run tests with coverage
	npm run test:coverage

test-e2e: ## Run the Playwright end-to-end suite
	npm run test:e2e

format: ## Prettier write
	npm run format

format-check: ## Prettier check
	npm run format:check

verify: lint typecheck test build ## Full local gate before opening a PR

clean: ## Remove build output and caches
	rm -rf dist coverage playwright-report test-results

## ---- Docker -------------------------------------------------------------
docker-build: ## Build the production image
	docker build -t three-tier-app:local .

docker-up: ## Start the local stack (API + MySQL)
	docker compose up --build

docker-down: ## Stop the local stack and remove volumes
	docker compose down -v

docker-logs: ## Tail the local stack logs
	docker compose logs -f

## ---- Terraform ----------------------------------------------------------
tf-fmt: ## Check Terraform formatting (recursive)
	terraform fmt -check -recursive

tf-init: ## terraform init for ENV (override with ENV=prod)
	terraform -chdir=$(TF_DIR) init

tf-validate: ## fmt check + init (no backend) + validate for ENV
	terraform fmt -check -recursive
	terraform -chdir=$(TF_DIR) init -backend=false -input=false
	terraform -chdir=$(TF_DIR) validate

tf-plan: ## terraform plan for ENV
	terraform -chdir=$(TF_DIR) plan

tf-apply: ## terraform apply for ENV
	terraform -chdir=$(TF_DIR) apply

tf-destroy: ## terraform destroy for ENV
	terraform -chdir=$(TF_DIR) destroy

tf-output: ## terraform output for ENV
	terraform -chdir=$(TF_DIR) output

## ---- Bootstrap (remote state) ------------------------------------------
bootstrap-init: ## terraform init for the state bootstrap
	terraform -chdir=bootstrap init

bootstrap-apply: ## Create the S3 state bucket + DynamoDB lock table
	terraform -chdir=bootstrap apply
