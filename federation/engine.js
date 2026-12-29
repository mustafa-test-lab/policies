// Compare a pair of fictional, already decoded messages. Live sign-in is in live/.
const Federation=(()=>{
  const saml={issuer:"https://id.example.org/harbor",audience:"urn:harbor:reports",
    recipient:"https://reports.example.org/saml/acs",inResponseTo:"req-542",nameID:"U-1042",
    email:"nia@example.org",notBefore:1000,notOnOrAfter:1300};
  const oidc={iss:saml.issuer,aud:"harbor-web",sub:"sub-6c41",email:saml.email,
    state:"tx-005",nonce:"n-47",iat:1000,exp:1300};
  const cases={
    clean:{label:"Aligned messages",s:{},o:{}},
    audience:{label:"Wrong application",s:{audience:"urn:harbor:qa"},o:{aud:"harbor-qa"}},
    route:{label:"Recipient or issuer drift",s:{recipient:"https://qa.example.org/saml/acs"},o:{iss:"https://id.example.org/qa"}},
    transaction:{label:"Stale login transaction",s:{inResponseTo:"req-123"},o:{state:"tx-004",nonce:"n-23"}},
    expiry:{label:"Expired session material",s:{notOnOrAfter:1200},o:{exp:1200}},
    email:{label:"Missing profile field",s:{email:null},o:{email:null}}
  };
  function inspect(key,now=1200){
    if (!Object.hasOwn(cases,key) || !Number.isFinite(now)) throw Error("Invalid scenario");
    const {s,o}=cases[key];
    const a={...saml,...s},b={...oidc,...o};
    function test(label,expected,actual,pass=expected===actual){return {label,expected,actual,pass};}
    const samlRows=[
      test("Issuer",saml.issuer,a.issuer),test("Audience",saml.audience,a.audience),
      test("Recipient",saml.recipient,a.recipient),test("InResponseTo",saml.inResponseTo,a.inResponseTo),
      test("NameID",saml.nameID,a.nameID),test("Email",saml.email,a.email),
      test("Time window","start ≤ now < end",a.notBefore+" – "+a.notOnOrAfter,a.notBefore<=now && now<a.notOnOrAfter)
    ];
    const oidcRows=[
      test("iss",oidc.iss,b.iss),test("aud",oidc.aud,b.aud),test("state · callback",oidc.state,b.state),
      test("nonce",oidc.nonce,b.nonce),test("sub",oidc.sub,b.sub),test("email",oidc.email,b.email),
      test("Token time","issued ≤ now < expiry",b.iat+" – "+b.exp,b.iat<=now && now<b.exp)
    ];
    return {saml:samlRows,oidc:oidcRows,now};
  }
  return {cases,inspect};
})();
if(typeof module!=="undefined")module.exports=Federation;
