"use strict";
// All data comes from the included examples. No remote calls, file reads or token inputs.
const deployedPolicy=null;
const projects=[
  ["home","Overview","Identity engineering","Five interactive projects follow one fictional company from sign-in to access reviews and software delivery."],
  ["claims","SSO claims","Troubleshoot a sign-in","Compare the values a provider sends with the fields a reporting app expects. Change one source to fix the sign-in.","JavaScript · SAML"],
  ["join","Onboarding","Automate account changes","Review a hire, a transfer and a departure. Apply the approved changes and repeat the run to check for duplicates.","PowerShell · Graph"],
  ["access","Access portal","Control who can approve","Choose a person and a request. Check role permissions, team boundaries and separation of duties.","RBAC · Node.js"],
  ["federation","SAML and OIDC","Compare two sign-ins","Trace how two protocols describe the same person and pinpoint differences in audience, timing and correlation.","Keycloak · OIDC"],
  ["release","Deployment","Gate a policy release","Test a configuration against UAT rules, promote a passing version and rehearse a rollback.","GitHub Actions · CI/CD"]
];
const $=id=>document.getElementById(id);
const esc=v=>String(v??"—").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const code=v=>`<code>${esc(v)}</code>`;
const num=n=>String(n).padStart(2,"0");
const badge=(text,pass)=>`<span class="badge ${pass===true?"good":pass===false?"bad":""}">${esc(text)}</span>`;
const btn=(id,text,primary=false,disabled=false)=>`<button data-action="${id}" id="${id}" class="${primary?"primary":""}" ${disabled?"disabled":""}>${text}</button>`;
const pick=(id,label,opts,current)=>`<select aria-label="${esc(label)}" id="${id}">${opts.map(([val,title])=>`<option value="${esc(val)}" ${String(val)===String(current)?"selected":""}>${esc(title)}</option>`).join("")}</select>`;
const field=(label,html)=>`<label>${label}${html}</label>`;
const table=(names,rows)=>`<div class="table-wrap"><table><thead><tr>${names.map(n=>`<th scope="col">${n}</th>`).join("")}</tr></thead><tbody>${rows.map(([bad,...cells])=>`<tr class="${bad?"issue":""}">${cells.map((cell,i)=>`<td data-title="${names[i]}">${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const box=(title,extra,content)=>`<section class="box"><div class="boxhead"><h2>${title}</h2>${extra}</div>${content}</section>`;
const note=(heading,copy,cls="")=>`<div class="detail ${cls}" role="status"><b>${heading}</b><p>${copy}</p></div>`;
const ribbon=items=>`<div class="ribbon">${items.map(([key,value,sub])=>`<div><div class="kicker">${key}</div><strong>${value}</strong><small>${sub}</small></div>`).join("")}</div>`;
const more=(heading,copy)=>`<details><summary>${heading}</summary><p>${copy}</p></details>`;
const checks=()=>portfolioChecks({claims:lab,mapping:{initialMapping,compareFields},claimTests:runTests,life:Lifecycle,access:Access,federation:Federation,gate:ReleaseGate});
function overview(){
  return `<section class="hero"><div class="kicker">Portfolio / Identity &amp; access management</div>
    <h1>Identity engineering</h1><p>${projects[0][3]}</p>
    <svg aria-hidden="true" viewBox="0 0 315 230" fill="none">
      <g stroke="#78a8ff" stroke-width="1.3"><path d="M0 115h111m62 0h150M47 48h36q12 0 12 12v17q0 15 18 15h20m0 46h-20q-18 0-18 15v17q0 12-12 12H30M151 93h27q14 0 14-15V55q0-12 13-12h93M151 137h27q14 0 14 15v22q0 12 13 12h93" stroke-dasharray="5 5"/>
      <circle cx="144" cy="115" r="56" stroke-opacity=".45"/><circle cx="144" cy="115" r="43" fill="#274daf"/>
      <path d="M144 91l20 8v14q0 17-20 26-20-9-20-26V99z" fill="#132f66" stroke="#dfeaff" stroke-width="2.5"/>
      <path d="M135 114l7 7 12-14" stroke="#8df7d2" stroke-width="3" stroke-linecap="round"/></g>
      <g fill="#96f1da"><circle cx="47" cy="48" r="5"/><circle cx="48" cy="182" r="5"/><circle cx="65" cy="115" r="5"/><circle cx="236" cy="43" r="5"/><circle cx="226" cy="115" r="5"/><circle cx="239" cy="186" r="5"/></g>
    </svg></section>
    ${deployedPolicy?note("Deployed profile · "+esc(deployedPolicy.environment.toUpperCase()),"This bundle includes policy for "+esc(deployedPolicy.audience)+". The independent exercises still use fixed examples.","good"):""}
    <div class="spread section"><h2>Explore the projects</h2><small>Choose a lab to begin</small></div>
    <div class="cards">${projects.slice(1).map(([slug,short,title,copy,tech],i)=>`<a href="#${slug}" class="card">
      <div class="spread"><span class="kicker">${num(i+1)} / ${short}</span><span class="mark" aria-hidden="true">↗</span></div>
      <h2>${title}</h2><p>${copy}</p><small>${tech}</small></a>`).join("")}</div>
    <p class="footnote">Everything on this page runs offline with sample data. The source package includes a local API, directory automation, an optional Keycloak server and a GitHub Actions workflow.</p>`;
}

let caseIndex=0, mapping=initialMapping(lab,lab.cases[0]),showHint=false;
let feed=Lifecycle.copy(Lifecycle.events),directory=Lifecycle.copy(Lifecycle.seed),ledger=[];
let desk=Access.fresh(),actor="evan",verb="approve",request="R-402";
let sample="audience",clock=1200;
let candidate="mix",active="v1",previous=null,revision=1,rollout=[];
let report={};
function claimsView(){
  const scenario=lab.cases[caseIndex],rows=compareFields(lab,mapping);
  const failures=rows.filter(row=>row.result!=="Match"),first=failures[0];
  report={scenario:scenario.title,scope:"Synthetic comparison",before:compareFields(lab,initialMapping(lab,scenario)),after:rows};
  return `<div class="spread tools">${pick("scenario","Select a case",lab.cases.map((s,i)=>[i,num(i+1)+" · "+s.title]),caseIndex)}
    <div class="buttons">${btn("reset","Reset case")}${btn("export","Export JSON",true)}</div></div>`+
    ribbon([["Directory","Nia Patel","U-1042"],["Atlas ID","Authenticated","Simulated identity provider"],["Harbor Reports",first?"Fields rejected":"Fields accepted","UAT · Application"]])+
    box(scenario.title,badge((rows.length-failures.length)+" of "+rows.length+" matched",!first),
    `<p style="padding:0 22px 16px">${esc(scenario.story)}</p>`+table(["Field","Source","Sent","Expected","Result"],rows.map((r,i)=>[
      r.result!=="Match",code(r.field),pick("map"+i,r.field+" source",[["","Unmapped"],...lab.fields[i].choices.map(c=>[c,c])],r.source||""),
      code(r.sent??"Not sent"),code(r.expected),badge(r.result,r.result==="Match") ])))+
    (first?note("Investigate "+esc(first.field),showHint?esc(lab.fields.find(f=>f.name===first.field).hint):"Try a different source and watch how the value changes.")+
      `<div class="buttons tools">${btn("hint",showHint?"Hide hint":"Show hint")}</div>`:
      note("All fields match","Export the result or try another case.","good")+`<div class="buttons tools">${btn("next","Next case →",true)}</div>`)+
    more("What does this prove?","This demo checks field values after simulated authentication. The application expects a stable ID. Try user.login in the NameID row to see why a valid login name can still fail the lookup.");
}
function joinView(){
  const plan=Lifecycle.plan(directory,feed);
  const held=plan.log.filter(row=>row.action==="Hold").length;
  report={directory,plan:plan.log,applied:ledger};
  return ribbon([["Directory",directory.length+" people",directory.filter(r=>r.active).length+" active"],["Next run",plan.changes+(plan.changes===1?" change":" changes"),held+" awaiting review"],["History",ledger.length+" runs","Local to this tab"]])+
    `<div class="spread tools"><label class="review"><input type="checkbox" id="approveHire" ${feed[3].approved?"checked":""}> Approve Iris’s hire</label>
    <div class="buttons">${btn("reset","Reset")}${btn("export","Export plan")}${btn("apply","Apply locally",true)}</div></div>`+
    box("Preview the next run",badge("Local directory"),
      table(["Employee","HR event","Decision","Grant","Remove"],plan.log.map(r=>[r.action==="Hold",`<div>${esc(r.name)}<small>${r.id}</small></div>`,r.event,
        badge(r.action,r.action==="Hold"?false:r.action==="Unchanged"?null:true),code(r.add.join(", ")||"—"),code(r.remove.join(", ")||"—")])))+
    (ledger.length?note("Last run · "+ledger.at(-1).changes+(ledger.at(-1).changes===1?" change applied":" changes applied"),"The table above now previews a repeat run. Already aligned accounts need no more changes.","good"):
     note("Before you apply","Nia is moving to Finance. Check that she loses report access, gains invoice review and keeps her independent book club membership."))+
    box("Directory state","",table(["Name","Team","Memberships","Status"],directory.map(r=>[false,esc(r.name),esc(r.team),code(r.groups.join(", ")||"—"),badge(r.active?"Active":"Disabled",r.active?true:null)])))+
    more("What runs outside the browser?","The source package includes a file-backed directory and a PowerShell entry point. The separate Microsoft Graph preview only checks for a synthetic alias in your own test tenant.");
}
function accessView(){
  const last=desk.history.at(-1);
  const user=Access.users[actor],item=desk.items.find(r=>r.id===request);
  const preview=Access.decide(actor,verb,item);
  report={requests:desk.items,events:desk.history};
  return `<section class="box pad"><div class="controlbar">
    ${field("Act as",pick("actor","Act as",Object.entries(Access.users).map(([v,u])=>[v,u.name+" · "+u.role+(u.disabled?" (disabled)":"")]),actor))}
    ${field("Request",pick("request","Request",desk.items.map(r=>[r.id,r.id+" · "+r.topic]),request))}
    ${field("Action",pick("verb","Action",["read","submit","approve","audit"].map(a=>[a,a==="audit"?"Read audit log":a[0].toUpperCase()+a.slice(1)]),verb))}
    ${btn("decide","Run check",true)}</div>
    ${note("Policy preview · "+(preview.allow?"Allow":"Deny"),esc(preview.reason)+". Acting team: "+esc(user.team)+".",preview.allow?"good":"bad")}</section>`+
    box("Fictional access requests",btn("reset","Reset"),table(["ID","Requested by","Team","Access","Status"],desk.items.map(r=>[false,code(r.id),Access.users[r.owner].name,r.team,r.topic,badge(r.status,r.status==="Approved"?true:null)])))+
    box("Decision log",btn("export","Export JSON",false,!last),last?table(["#","Actor","Action","Outcome","Explanation"],
      desk.history.slice(-8).reverse().map(r=>[!r.allow,r.n,Access.users[r.actor].name,code(r.action+" · "+r.id),badge(r.allow?"Allow":"Deny",r.allow),esc(r.reason)])):
      '<p class="pad">Run a check for Evan’s own request. Then choose R-401 and try again.</p>')+
    more("How is access enforced?","This view is a policy simulator with full visibility for learning. The local server in the source package resolves a session on each request and checks permissions before returning data.");
}
function federationView(){
  const r=Federation.inspect(sample,Number(clock));
  report={case:sample,...r};
  function panel(title,rows){
    const good=rows.filter(x=>x.pass).length;
    return box(title,badge(good+" of "+rows.length,good===rows.length),
      table(["Check","Observed","Expected"],rows.map(row=>[!row.pass,esc(row.label),code(row.actual),code(row.expected)])));
  }
  return `<section class="box pad"><div class="controlbar">
    ${field("Message pair",pick("sample","Message pair",Object.entries(Federation.cases).map(([k,v])=>[k,v.label]),sample))}
    ${field("Lab clock · seconds",pick("clock","Lab clock",[999,1000,1199,1200,1299,1300].map(v=>[v,String(v)]),clock))}
    ${btn("reset","Reset")}${btn("export","Export JSON",true)}</div></section>`+
    '<div class="split">'+panel("SAML · assertion",r.saml)+panel("OIDC · sign-in",r.oidc)+'</div>'+
    note("Different identifiers can both be correct","Harbor checks a directory ID in this SAML example. For OIDC it recognizes a subject within its issuer. The callback carries state, while the ID token carries nonce.")+
    more("Try live sign-in with Keycloak","These examples use decoded fictional fields and a fixed clock. The source package also contains a local Keycloak realm, SAML service provider and OIDC code flow with PKCE. Follow federation/README.md for the optional live lab.");
}
function releaseView(){
  const {policy}=ReleaseGate.samples[candidate],decision=ReleaseGate.evaluate(policy);
  report={decision,active,previous,rollout};
  return ribbon([["Lab target","UAT","Policy preview"],["Current release",active,"Previous · "+(previous||"none")],["Preflight",decision.ok?"Ready":"Blocked","6 configuration checks"]])+
    `<div class="spread tools">${pick("candidate","Release candidate",Object.entries(ReleaseGate.samples).map(([k,v])=>[k,v.label]),candidate)}
    <div class="buttons">${btn("promote","Promote",true)}${btn("rollback","Roll back",false,!previous)}${btn("reset","Reset")}</div></div>`+
    box("Release checks",btn("export","Export JSON"),table(["Setting","Candidate","UAT expects","Gate"],decision.rows.map(r=>[!r.pass,code(r.field),code(r.actual),code(r.expected),badge(r.pass?"Pass":"Block",r.pass)])))+
    (rollout.length?note("Latest attempt",esc(rollout.at(-1).reason),rollout.at(-1).ok?"good":"bad"):
    note("Rehearse a release","Try to promote the QA audience. Then choose Approved mapping, promote it and roll back once."))+
    (rollout.length?box("Release history","",table(["Attempt","Candidate","Result","Active"],rollout.slice(-6).reverse().map(r=>[!r.ok,r.n,esc(r.label),esc(r.reason),code(r.active)]))):"")+
    more("Where does deployment happen?","This page rehearses the decision in memory. The packaged pipeline tests, builds and deploys a real static bundle into a local QA or UAT directory. GitHub Actions runs it on an isolated runner after you push.");
}
