# Verification record

This record describes checks on the supplied version. Re-run after editing. No employer systems or cloud tenant were used.

| Check | Scope | Result during packaging |
| --- | --- | --- |
| 01 | Four case fixtures and mapping comparisons | 13 passed |
| 02 | Lifecycle plan, identity collisions, approvals and repeat runs | 12 passed |
| 03 | Role, team, owner, request state and audit decisions | 14 passed |
| 04 | Decoded SAML and OIDC examples | 16 passed |
| 05 | Release policy and environment gates | 8 passed |
| Integration | Directory persistence, loopback HTTP, callback state, workflow snapshots and UI logic | 23 passed |
| Total | Node.js offline suite | **86 passed** |

## Reproduce

Open the root `index.html` and choose **Run all tests** to invoke the first 63 checks. With Node.js 24 installed, run `node tools/test.cjs` for those checks plus the other 23. The latter uses a temporary directory and transient loopback ports. The output captured for this version is in [local-test-output.txt](local-test-output.txt).

The portal test sends real loopback HTTP requests. The federation test uses real HTTP callbacks with substituted external providers. The interface harness runs the bundled JavaScript against a small DOM stand-in. The CLI publishes real local QA and UAT snapshots, then checks restoration of a previous release. This record does not establish that a live identity provider or cloud tenant accepted a request.

## Checks for a connected environment

| Check | Where to run it | Evidence to keep |
| --- | --- | --- |
| Browser layout and interactions | Chromium in Actions, or manually on the Mac | Screenshots of just the sample page |
| PowerShell wrapper | PowerShell 7 in Actions or on your laptop | Three local changes, then zero |
| Graph preview | Your own authorized Entra workforce test tenant | Boolean alias check only, no IDs or sign-in data |
| Keycloak sign-ins | Docker on your Mac or optional manual CI run | Both verification messages, with all session material excluded |
| GitHub delivery | Your personal repository | Successful Actions run, artifact and reviewed pull request |

These connected checks were not run during packaging. The separate optional creation script can create one disabled test user only when invoked in a connected tenant. It was not run against Graph. The CI artifact is a test release, with no public hosting enabled.
