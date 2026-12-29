// These checks work offline on Node 22.12+ or 24. They never call a cloud account.
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const assert=require("node:assert/strict");
const {once}=require("node:events");
const dir=require("../onboarding/directory.cjs");
const {publish}=require("../pipeline/deploy.cjs");
const root=path.resolve(__dirname,"..");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"iam-lab-"));
let passed=0;
function check(label,condition){
  assert(condition,label);
  console.log("PASS",label);
  passed++;
}
async function portalTest(){
  const {server,base,links}=await require("../access-portal/server.cjs")(0);
  try{
    const call=(route,cookie,data,origin=base)=>fetch(base+route,{
      method:data?"POST":"GET",headers:{origin,cookie:cookie||"","Content-Type":"application/json"},
      body:data?JSON.stringify(data):undefined});
    const login=async name=>{
      const resp=await call("/session","",{ticket:links[name].split("#")[1]});
      return resp.headers.get("set-cookie")?.split(";")[0];
    };
    check("Portal requires a session",(await call("/requests")).status===401);
    const manager=await login("evan"),analyst=await login("nia"),auditor=await login("hana");
    check("Role invitations are one use",manager && analyst && auditor && !(await login("evan")));
    const visible=(await (await call("/requests",analyst)).json()).items;
    check("The analyst sees only their own requests",visible.length===2&&visible.every(r=>r.owner==="nia"));
    const action={action:"approve",id:"R-401"};
    check("Client role fields cannot grant access",(await call("/action",analyst,{...action,actor:"evan",role:"Manager"})).status===403);
    check("Request origin is checked",(await call("/action",manager,action,"https://other.example.org")).status===403);
    check("The assigned manager can approve",(await call("/action",manager,action)).ok);
    check("A manager cannot read the audit log",(await call("/audit",manager)).status===403);
    const trail=await (await call("/audit",auditor)).json();
    check("The auditor can see both decisions",trail.some(x=>x.allow) && trail.some(x=>!x.allow));
  }finally{server.close();server.closeAllConnections();}
}
async function callbackTest(){
  const {createServer}=await import("../federation/live/server.mjs");
  const {app,issuer,entity}=await import("../federation/live/providers.mjs");
  const realm=JSON.parse(fs.readFileSync(path.join(root,"federation/live/harbor-realm.json")));
  check("The realm fixes both client return addresses",realm.clients.every(c=>c.redirectUris[0]===app+"/return/"+(c.clientId===entity?"saml":"oidc")));
  // Stub only the external identity providers to exercise our HTTP routing and flow binding.
  // Live protocol checks belong to the separate Keycloak run.
  const fake={
    begin:async state=>({state,url:issuer+"/test?state="+state}),
    finish:async()=> "synthetic-subject"
  };
  const server=createServer({oidc:fake,saml:fake},null);
  server.listen(0,"127.0.0.1");await once(server,"listening");
  const origin="http://127.0.0.1:"+server.address().port;
  try{
    async function start(proto){
      const res=await fetch(origin+"/start/"+proto,{redirect:"manual"});
      return {cookie:res.headers.get("set-cookie").split(";")[0],state:new URL(res.headers.get("location")).searchParams.get("state")};
    }
    const a=await start("oidc");
    const back=(session,state)=>fetch(origin+"/return/oidc?code=demo&state="+state,{headers:{cookie:session.cookie}});
    check("OIDC callback refuses mismatched state",(await back(a,"unknown")).status===400);
    const b=await start("oidc");
    check("OIDC callback consumes the saved flow",(await back(b,b.state)).ok && (await back(b,b.state)).status===400);
    const saml=(session,state)=>fetch(origin+"/return/saml",{method:"POST",headers:{cookie:session.cookie,origin:new URL(issuer).origin},
      body:new URLSearchParams({SAMLResponse:"demo",RelayState:state})});
    const c=await start("saml");
    check("SAML callback refuses mismatched relay state",(await saml(c,"other")).status===400);
    const d=await start("saml");
    check("SAML callback consumes the saved flow",(await saml(d,d.state)).ok&&(await saml(d,d.state)).status===400);
  }finally{server.close();server.closeAllConnections();}
}
async function test(){
  const rows=require("./core.cjs")();
  console.log(rows.length+" shared checks passed");
  require("./preview-test.cjs")(require("./bundle.cjs")());
  check("The five offline views respond to changes and resets",true);
  const db=path.join(temp,"db");
  check("Dry-run does not write a ledger",dir("plan",db).changes===3&&!fs.existsSync(db));
  check("Two local applies do not duplicate a hire",dir("apply",db).changes===3&&dir("apply",db).changes===0);
  check("Both local runs have audit records",JSON.parse(fs.readFileSync(path.join(db,"ledger.json"))).history.length===2);
  await portalTest();
  await callbackTest();
  const valid=publish("uat","deploy",temp);
  const invalid=path.join(root,"pipeline/qa.json");
  assert.throws(()=>publish("uat","deploy",temp,invalid),/blocked/);
  check("Cross-environment input leaves the release untouched",publish("uat","verify",temp).release===valid.release);
  const second=publish("uat","deploy",temp);
  check("A new deployment has a separate snapshot",valid.release!==second.release);
  check("Rollback returns to the first snapshot",publish("uat","rollback",temp).release===valid.release);
  fs.appendFileSync(path.join(temp,"uat",second.release,"index.html"),"changed");
  assert.throws(()=>publish("uat","rollback",temp),/verification/);
  check("A changed snapshot cannot replace the current one",publish("uat","verify",temp).release===valid.release);
  check("The QA profile deploys in its own directory",publish("qa","deploy",temp).target==="qa");
  require("./preview-test.cjs")(fs.readFileSync(path.join(temp,"qa/current/index.html"),"utf8"));
  check("The deployed site passes the same interface checks",true);
  console.log("PASS · "+rows.length+" shared checks + "+passed+" integration checks = "+(rows.length+passed));
}
test().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>fs.rmSync(temp,{recursive:true,force:true}));
