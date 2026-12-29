export const app="http://127.0.0.1:4385";
export const issuer="http://127.0.0.1:8180/realms/harbor";
export const entity="urn:harbor:reports";

// Only for the fixed local realm. No user-configurable metadata or redirect URLs.
export async function connect() {
  const oidc=await import("openid-client");
  const {SAML}=await import("@node-saml/node-saml");
  const provider=await oidc.discovery(new URL(issuer),"harbor-web",{token_endpoint_auth_method:"none"},
    oidc.None(),{execute:[oidc.allowInsecureRequests,oidc.enableNonRepudiationChecks]});
  const res=await fetch(issuer+"/protocol/openid-connect/certs",{redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!res.ok)throw Error("Could not load local realm certificates");
  const certs=(await res.json()).keys.filter(k=>k.use==="sig" && k.alg==="RS256" && k.x5c?.length).map(k=>k.x5c[0]);
  if(!certs.length)throw Error("Missing local signing certificate");
  return {
    oidc:{
      async begin(state) {
        const verifier=oidc.randomPKCECodeVerifier();
        const nonce=oidc.randomNonce();
        const url=oidc.buildAuthorizationUrl(provider,{
          redirect_uri:app+"/return/oidc",scope:"openid profile email",response_type:"code",
          code_challenge:await oidc.calculatePKCECodeChallenge(verifier),code_challenge_method:"S256",nonce,state
        });
        return {url:url.href,verifier,nonce,state};
      },
      async finish(flow,url) {
        const tokens=await oidc.authorizationCodeGrant(provider,url,{
          pkceCodeVerifier:flow.verifier,expectedState:flow.state,expectedNonce:flow.nonce,idTokenExpected:true
        });
        const claims=tokens.claims();
        if(!claims?.sub || claims.iss!==issuer)throw Error("Incomplete identity");
        return claims.sub;
      }
    },
    saml:{
      async begin(state) {
        // Each browser flow owns its own request cache to bind the response to that login.
        const service=new SAML({issuer:entity,audience:entity,idpIssuer:issuer,
          idpCert:certs,entryPoint:issuer+"/protocol/saml",callbackUrl:app+"/return/saml",
          wantAuthnResponseSigned:true,wantAssertionsSigned:true,requestIdExpirationPeriodMs:300000,
          validateInResponseTo:"always",acceptedClockSkewMs:3000,maxAssertionAgeMs:300000,
          signatureAlgorithm:"sha256",digestAlgorithm:"sha256",disableRequestedAuthnContext:true,
          identifierFormat:"urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress"});
        return {service,url:await service.getAuthorizeUrlAsync(state,{}),state};
      },
      async finish(flow,url,body) {
        const {profile}=await flow.service.validatePostResponseAsync({SAMLResponse:body.get("SAMLResponse")});
        if(!profile?.nameID || profile.issuer!==issuer)throw Error("Incomplete subject");
        return profile.nameID;
      }
    }
  };
}
