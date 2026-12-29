# SSO Claims Lab

Why can a user authenticate successfully and still fail an application’s sign-in checks? This interactive lab follows a fictional user from a directory through an identity provider to a reporting app. Change a mapping, inspect the value the app receives, then export the evidence.

**Try it locally** — Open `index.html` in a modern browser. The lab uses plain HTML, CSS and JavaScript. Everything runs locally with the included fictional data.

## Reproduce a mapping issue

In **Missing email**, Atlas ID has authenticated Nia Patel. Harbor Reports needs an email to look up her account. The directory already has one, but the outbound mapping omits it.

1. Compare **Sent value** with **App expects**. Three of four fields match.
2. Set the source for `email` to `user.login`. The missing value becomes a mismatch. A login name is present, but it is the wrong identifier.
3. Change the source to `user.mail`. All four fields now match.
4. Select **Export JSON** to compare the starting state with the current one. Select **Reset case** to reproduce the original failure.

## Cases

| Case | What the app receives | What this example requires |
| --- | --- | --- |
| Missing email | No email attribute | `nia@example.org` |
| Wrong audience | `urn:harbor:qa` | `urn:harbor:uat` |
| Role mismatch | `Analytics`, the directory team | `Viewer`, the assigned app role |
| NameID mismatch | `npatel`, the login name | `U-1042`, the directory ID |

The examples distinguish the SAML subject identifier (`NameID`), attributes (`email`, `role`) and intended audience (`Audience`). These exact names and expected values are choices for this fictional app. [Microsoft’s overview of SAML claims](https://learn.microsoft.com/en-us/entra/identity-platform/saml-claims-customization) describes how applications can differ.

## How the comparison works

- [cases.js](cases.js) defines sample values, the app’s expectations and the source changes that reproduce each problem.
- [mapping.js](mapping.js) copies a working mapping and applies the case changes. Missing, unknown and blank values count as missing. Other strings must match exactly, including case.
- [app.js](app.js) updates the table, explains the first issue and exports the starting and current field values.
- [tests.js](tests.js) checks the comparison logic and verifies that each example starts with the intended failures.

## Tests

Click **Run tests**. These checks use the saved examples, so they can pass while the current exercise shows an intentional mismatch. To run the same checks in a terminal with a recent Node.js installation, run the following from this directory.

```sh
node tests.js
```

The command exits with a nonzero status on failure. No packages are required.

## Scope

This is an offline mapping exercise with simulated field values. It performs no authentication, token parsing, signature verification or authorization. A complete match only confirms that the sample values match the fixture for this user. Keep the examples fictional and leave real assertions, tenant settings and credentials out of this project.
