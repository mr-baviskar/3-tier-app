<!--
  Pull request template — keep it short and actionable.
  Delete sections that do not apply to your change.
-->

## Summary

<!-- What does this change do, and why? Link related issues. -->

## Type of change

- [ ] Feature
- [ ] Bug fix
- [ ] Refactor / chore
- [ ] Infrastructure (Terraform)
- [ ] CI/CD
- [ ] Documentation

## Definition of Done

<!-- Check every box that applies before requesting review. -->

- [ ] `npm run lint` passes
- [ ] `npm test` passes
- [ ] `npm run build` passes
- [ ] Docker image builds and the container health check (`GET /api/health`) returns `200`
- [ ] Terraform: `terraform fmt -check -recursive` passes
- [ ] Terraform: `terraform init -backend=false` + `terraform validate` pass for dev/staging/prod
- [ ] Terraform: `tflint` passes (no new findings)
- [ ] Terraform: `checkov` passes (no new HIGH/CRITICAL findings, or risks documented)
- [ ] Lighthouse CI: performance / accessibility / best-practices / SEO all >= 0.9
- [ ] Playwright E2E suite passes (`npm run test:e2e`)

## Notes for reviewers

<!-- Anything specific you want eyes on: risky migrations, new OIDC perms,
     new IAM policies, breaking API changes, follow-ups, etc. -->
