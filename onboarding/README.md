# 02 · Employee onboarding and access changes

**Problem.** A batch of HR events can create duplicate accounts, leave users in old groups or grant access before approval. This project calculates a proposed change set, then writes approved changes to a fictional local directory.

## Reproduce

In **Onboarding** preview the four events. Select **Apply locally** twice. The first run applies three changes, the second applies zero. Approve Iris to see a fourth hire become eligible. The export contains the directory, next plan and an audit trail of applied runs.

| Identity | Change | Guardrail |
| --- | --- | --- |
| Theo | Join Analytics | Existing employee ID prevents duplicate creation. |
| Nia | Move to Finance | Remove report access and add invoice review. Preserve the independent book club group. |
| Felix | Leave Support | Disable the account and remove all group memberships in the fixture. |
| Iris | Join Support | Hold until explicitly approved. |

Duplicate employee IDs, conflicting names, missing accounts, unrecognized teams and unexpected rehires go to review. An omitted employee stays unchanged. The input feed is a trusted lab fixture. In a real system, an independent approval service would establish who authorized each change.

## File-backed directory

From the repository root, use Node.js 24. No external packages are needed.

```sh
node onboarding/directory.cjs plan
node onboarding/directory.cjs apply
node onboarding/directory.cjs apply
```

A plan never writes. Apply stores accounts and a run history in `.lab-out/directory/ledger.json` via an atomic file rename. Only run one writer at a time. Move this generated ledger aside to reset the CLI exercise. The browser and CLI have independent state.

## PowerShell and Microsoft Graph

PowerShell 7 can call the same planner, including a preview of local writes.

```powershell
./onboarding/Invoke-Onboarding.ps1 -Mode Plan
./onboarding/Invoke-Onboarding.ps1 -Mode ApplyLocal -WhatIf
./onboarding/Invoke-Onboarding.ps1 -Mode ApplyLocal
```

For a separate **read-only** check, use only a personal Entra workforce test tenant you administer. Install Microsoft.Graph.Authentication in PowerShell if needed. Start a fresh PowerShell session, set the two environment variables to that tenant’s GUID and its verified onmicrosoft.com domain, then run the following. No credentials belong in this repository.

```powershell
Install-Module Microsoft.Graph.Authentication -Scope CurrentUser
./onboarding/Invoke-Onboarding.ps1 -Mode GraphPreview -TestTenantId $env:LAB_TENANT -TestDomain $env:LAB_DOMAIN
```

The SDK handles sign-in. The script checks the tenant ID and queries only the synthetic hire alias with an exact filter. It returns the fictional employee ID and a collision flag. The mode makes no remote changes. Membership changes and termination apply only to the local sandbox. Directory replication can delay reads.

[Microsoft Graph authentication](https://learn.microsoft.com/en-us/powershell/module/microsoft.graph.authentication/connect-mggraph?view=graph-powershell-1.0) documents delegated sign-in. [List users](https://learn.microsoft.com/en-us/graph/api/user-list?view=graph-rest-1.0) documents the filter and the User.ReadBasic.All permission used for the lookup.

## Optional real onboarding in a personal workforce lab

[New-DisabledLabHire.ps1](New-DisabledLabHire.ps1) is separate from the read-only preview. It handles only Theo’s approved synthetic hire. With PowerShell 7.2 or newer, use the dry run below first. The dry run stops before Graph sign-in.

```powershell
./onboarding/New-DisabledLabHire.ps1 -TestTenantId $env:LAB_TENANT -TestDomain $env:LAB_DOMAIN -WhatIf
```

For an authorized personal workforce test tenant, check that the tenant and its verified domain are correct. Only if you intend to create a real, disabled directory object, replace `-WhatIf` with `-Confirm` and review the prompt. Use the delegated permissions listed by [Microsoft Graph for user creation](https://learn.microsoft.com/en-us/graph/api/user-post-users?view=graph-rest-1.0) and a test administrator permitted to create users. The script requests User.Create and User.ReadBasic.All. If your tenant does not support these permissions, stay in local mode.

The script checks for a matching alias first. It never modifies an existing account, exports a password, enables a sign-in or assigns a group. Verify the account is disabled in your test tenant. For cleanup, review the exact fictional UPN and remove only the object you created if you no longer need it. The local planner, dashboard and automated workflow never execute a cloud write.
