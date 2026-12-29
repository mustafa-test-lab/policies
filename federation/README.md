# 04 · Two routes to the same application

## Offline comparison

Open **SAML and OIDC** in the portfolio. Switch between six message pairs and use the lab clock to test boundary conditions. The examples start at second 1000. The ordinary messages expire at 1300. The short-lived pair expires exactly at 1200.

| Concern | SAML exercise | OpenID Connect exercise |
| --- | --- | --- |
| Provider | Issuer | iss |
| Intended client | Audience | aud |
| Identity | NameID chosen by the app | sub interpreted within the issuer |
| Correlation | InResponseTo | state at the callback and nonce in the ID token |
| Timing | NotBefore and NotOnOrAfter | iat and exp under the sample clock rule |
| Profile field | Email attribute | email claim |

This view compares decoded sample values. No signature, certificate or token is accepted by the offline page.

## Live local integration

Use a personal Mac with Node.js 24, npm, Docker Desktop and the Docker Compose plugin. The first run downloads the two Node libraries and a Keycloak container. Use an isolated local lab. Ports 4385 and 8180 must be available.

From the repository root, run the following.

```sh
cd federation/live
npm install --ignore-scripts --no-audit --no-fund
npm start
```

1. Wait for the terminal to print the local link and a disposable login for nia. The password is generated at launch and supplied to a local container. Do not copy it to this repository or a screenshot.
2. Open [the local app](http://127.0.0.1:4385) exactly as printed. Use the OIDC option and sign in to the local realm. Look for confirmation that a subject was verified.
3. Return to the app in the same browser and select SAML. Keycloak can reuse its session. The SAML app should confirm a verified NameID. The live SAML client uses an email NameID. The offline directory-ID example is a different integration contract.
4. Control+C removes the lab container. If interrupted, run `node start.mjs --stop` from the same folder. A fresh start recreates this dedicated demo container.

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Local app
  participant K as Keycloak
  B->>A: Choose a protocol
  A->>B: Issue a one-time flow cookie
  B->>K: Redirect to sign-in
  alt OIDC
    K->>B: Return a code and state
    B->>A: Callback
    A->>K: Exchange code with PKCE
    K->>A: Return tokens
    A->>A: Verify ID token and nonce
  else SAML
    K->>B: Signed response and assertion
    B->>A: POST to the ACS
    A->>A: Verify issuer, audience and request binding
  end
  A->>B: Display a verification result
```

The integration is hardwired to loopback HTTP for development. Use only the disposable demo identity. The flow cookie binds the callback to the initiating browser. The app discards the result after displaying the protocol outcome. Each new attempt replaces the previous flow in that browser. The fixture engine and the live clients have separate purposes.

The realm uses [Keycloak container import](https://www.keycloak.org/server/importExport) with [container settings](https://www.keycloak.org/server/containers). The adapters use [Node-SAML](https://github.com/node-saml/node-saml) for signed SAML processing and [openid-client](https://github.com/panva/openid-client) for discovery, PKCE and token checks. Package versions are in [package.json](live/package.json). Commit a reviewed dependency lockfile if you maintain this as an ongoing connected deployment.
