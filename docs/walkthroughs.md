# Five short demonstrations

Use the dashboard after opening `index.html`. The examples demonstrate identity engineering decisions using fictional data. The optional local servers have separate instructions.

## 01 • Missing and incorrect claims

Select **NameID mismatch**. A login name is present, but this app looks up the directory ID. Change `user.login` to `user.id`. Explain how the same authenticated person can still fail an application lookup. Export the before and after values. Inspect `sso-claims-lab/cases.js` and `tests.js` to find the fourth example and its regression test.

**Explain it yourself.** What would break if a login name changed and the app used it as the permanent account key?

## 02 • Repeatable onboarding

Show the pending changes, then apply them twice. Nia loses the reader group and gains invoice review. Felix loses access and Iris waits for approval. The second run has zero changes. Explain how comparing current and desired state prevents duplicate work. Review `onboarding/engine.js`.

**Explain it yourself.** Why does the planner leave Maya alone when her name is absent from the HR feed?

## 03 • Separation of duties

Keep Evan as manager. Approve his own R-402 and observe the denial, then approve Nia’s R-401. Export the decisions. Explain how the server derives the actor from a session and checks permissions on every action. Review `access-portal/engine.js` and `server.cjs`.

**Explain it yourself.** Why would hiding a button in the browser alone be insufficient?

## 04 • SAML and OIDC

Choose **Wrong application**, then **Aligned messages**. Both protocols identify an audience using different values. Set the clock to 1300 and explain why both messages expire. Review `federation/engine.js`, then `federation/live/providers.mjs` for the optional real adapters.

**Explain it yourself.** Which step uses the return address, which parameter correlates the browser transaction, and where is the identity verified?

## 05 • Deployment and recovery

Promote the wrong QA audience. Observe that v1 is still active. Choose the approved mapping, promote to v2, roll back to v1 and export the history. Review `pipeline/engine.js`, `pipeline/deploy.cjs` and the Actions workflow.

**Explain it yourself.** What prevents a failed preflight from changing the active snapshot?

## Portfolio checklist

- Demo a case from a clean page without notes. Explain the starting problem, decision and evidence.
- Write a small change you can explain and show the test that checks it.
- Distinguish your own contributions from the supplied AI-assisted implementation. Describe simulations, local servers and connected runs accurately.
- Share only reviewed fictional material. A private repository is visible only to people with access. A standalone demo can be shared separately after review.
