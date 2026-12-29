# Identity and Access Management Engineering Lab

**Mustafa Baig · Personal portfolio**

Five projects follow the same fictional company through sign-in, employee changes, approvals, federation and delivery. Every project has a reproducible failure or decision, an observable result and a test.

## Open the demo

Download or clone this repository and open [index.html](index.html) in a browser. Select **Run all tests** for the 63 shared checks. The examples run offline without an account or a build step. Reload to clear the tab. Use fictional identities only.

| Project | Try it | What to look for |
| --- | --- | --- |
| [01 · SSO troubleshooting](sso-claims-lab/README.md) | Map NameID to a login name, then to a directory ID. | Distinguish missing values from incorrect ones. |
| [02 · Employee lifecycle](onboarding/README.md) | Run the same HR changes twice. | New hire, transfer, departure, approval hold and zero changes on repeat. |
| [03 · Access portal](access-portal/README.md) | Compare a manager’s own request with a teammate’s request. | Role, ownership, team and status checks enforced on the server. |
| [04 · SAML and OIDC](federation/README.md) | Change the expected audience or advance the clock. | Compare a SAML assertion with an OIDC sign-in, then try the local Keycloak integration. |
| [05 · Deployment pipeline](pipeline/README.md) | Attempt a QA policy on UAT, then promote and roll back a valid release. | Tested, isolated deployments with a verified artifact. |

## Architecture

```mermaid
flowchart TD
  HR["Fictional HR events"] --> L["Lifecycle planner"]
  L --> D["Local directory ledger"]
  B["Offline dashboard"] --> L
  B --> R["Authorization rules"]
  H["Session-based HTTP portal"] --> R
  B --> C["Claims and federation examples"]
  K["Local Keycloak"] --> S["SAML client"]
  K --> O["OIDC client"]
  S --> V["Callback checks"]
  O --> V
  T["Node test suite"] --> P["Deployment gate"]
  P --> Q["QA snapshot"]
  P --> U["UAT snapshot"]
```

The projects share patterns and sample identities. Each keeps its own state. The browser never sends data to the local servers, Microsoft Graph or Keycloak. The live adapters run separately.

## Test locally

Use Node.js 24 on macOS or Linux for command-line work. The main suite has no npm dependencies. Run these commands from the repository root.

```sh
node tools/test.cjs
node onboarding/directory.cjs plan
node access-portal/server.cjs
```

The last command starts a local service. Stop it with Control+C. The [verification guide](docs/verification.md) distinguishes offline logic, actual loopback requests, provider substitutes and live integrations. See [project walkthroughs](docs/walkthroughs.md) for demonstrations and limitations.

## Scope and provenance

This personal lab uses synthetic data and AI-assisted starter code. It is separate from employer systems. Local access decisions, interactive simulations, optional provider connections and deployed test artifacts have different trust boundaries. The individual guides explain each one. Never publish real logs, identity exports, environment files, credentials or a browser screenshot showing unrelated personal material.
