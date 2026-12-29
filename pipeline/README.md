# 05 · Test, deploy and roll back a policy

## How to try it

Open **Deployment** in the dashboard. Attempt to promote the QA audience. Check that UAT stays on v1. Select **Approved mapping**, promote, then roll back. This exercise keeps a local event log and exports its decisions.

The command-line deployment actually builds and writes a single-file site, a policy and a manifest into a local release directory. From the repository root on macOS or Linux with Node.js 24, run these commands.

```sh
node pipeline/deploy.cjs deploy qa
node pipeline/deploy.cjs deploy uat
node pipeline/deploy.cjs deploy uat
node pipeline/deploy.cjs rollback uat
node pipeline/deploy.cjs verify uat
open .lab-out/uat/current/index.html
```

The last command is for macOS. Use the browser directly on Linux. The active bundle displays its target and the packaged audience on its overview. Interactive examples remain independent fixtures.

## Checks and recovery

[engine.js](engine.js) requires a configured target, the correct audience, known mappings for NameID, email and role, and no extra properties. [deploy.cjs](deploy.cjs) runs the suite, validates the selected environment file, builds a fresh snapshot, checks its manifest and switches a relative link. QA and UAT keep separate histories. Rollback needs two successful deployments in the same target. A manifest detects changes to local files. It carries no release signature.

```mermaid
flowchart TD
  E["Push or pull request"] --> T["Test local features"]
  T --> G{"Policy valid for target?"}
  G -->|No| B["Stop before promotion"]
  G -->|Yes| D["Write new snapshot"]
  D --> V{"Verify files"}
  V -->|Pass| P["Switch current pointer"]
  V -->|Fail| B
  P --> R["Keep prior version for rollback"]
```

## GitHub Actions

The [workflow](../.github/workflows/identity.yml) runs on feature branches, main and pull requests to main. It uses read-only repository permissions and pinned action revisions. The runner validates PowerShell local mode, runs the Node suite, exercises rollback, opens the bundled page in Chromium and uploads the sample site with desktop and mobile screenshots. Main selects UAT. Other refs select QA. The output lives in the Actions artifact store. There is no public site, production deployment or cloud directory write.

Once the workflow is on the default branch, a manual run with the live lab option also starts an ephemeral Keycloak realm. Only select it if Docker and dependency downloads are available on the runner. The workflow source follows the [GitHub workflow reference](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) and the [artifact action](https://github.com/actions/upload-artifact).
