# Add five identity engineering labs

## What changed

- Added the login-name versus directory-ID case and a regression test to the SSO troubleshooting lab.
- Added approved employee lifecycle changes with repeat-run checks, a local directory ledger and a read-only Graph preview. A separate opt-in script creates a single disabled test identity.
- Added an access review portal with role, scope and ownership checks.
- Added paired SAML and OIDC examples and a local Keycloak option.
- Added a release gate with QA and UAT snapshots, verification, rollback and a GitHub Actions workflow.

## Verification

The supplied package passed 63 shared checks and 23 local integration checks. The GUI harness used a DOM stand-in. Federation callback routing used substitute providers. The Actions run and connected integrations have separate checks in the verification guide.

## Scope

Fictional data only. The projects use AI-assisted starter code. The Graph preview has no remote write mode.

Closes #1
