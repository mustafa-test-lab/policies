# 03 · Role-based access portal

A role grants a set of actions. Resource ownership, team scope and request state narrow those actions. The policy denies unknown identities and actions.

| User | Team | Role | Useful check |
| --- | --- | --- | --- |
| Nia | East | Analyst | Read own requests and submit draft R-404. |
| Evan | East | Manager | Approve Nia’s R-401. Refuse Evan’s own R-402. |
| Ravi | West | Manager | Cannot approve an East request. |
| Hana | All | Auditor | Read decisions without approval rights. |
| Alex | East | Disabled | Every access attempt is refused. |

## Try the server

From the repository root with Node.js 24, run the following.

```sh
node access-portal/server.cjs
```

Use the local, single-use links printed in the terminal. Treat them as temporary credentials. Do not share them. The browser strips the fragment after reading it. Each link establishes a 30-minute session. Use separate browser profiles for simultaneous sessions or open the next unused link to replace the session.

1. Open Nia’s link and submit R-404.
2. Open Evan’s link. Try self-approval on R-402, then approve R-404.
3. Open Hana’s link and choose **Read audit log**. Inspect the refused and permitted decisions.
4. Stop with Control+C. Restart to generate fresh sessions and reset all requests.

## Enforcement

[server.cjs](server.cjs) looks up the actor from an HTTP-only cookie. The browser supplies only an operation and request ID. The server passes every decision to [engine.js](engine.js) and sends only visible requests. An unauthorized authenticated action receives HTTP 403. User roles and team memberships in the UI never grant access on this server.

The dashboard is a separate open policy simulator. The loopback portal has a real permission check with disposable sessions. Neither uses a production login, durable audit store or an employer directory.
