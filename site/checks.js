// The portfolio, terminal and CI runner share these checks.
function portfolioChecks(modules) {
  const {claims,mapping,claimTests,life,access,federation,gate}=modules;
  const results=claimTests(claims,mapping).map(item=>({project:1,...item}));
  const check=(project,name,pass)=>results.push({project,name,passed:Boolean(pass)});

  const plan=life.plan(life.seed,life.events);
  const user=id=>plan.next.find(row=>row.id===id);
  const again=life.plan(plan.next,life.events);
  check(2,"One approved hire, one move and one departure",plan.changes===3);
  check(2,"The new analyst receives the reader group",user("U-5011")?.groups.includes("report-readers"));
  check(2,"A transfer removes obsolete team access",!user("U-1042").groups.includes("report-readers"));
  check(2,"A transfer keeps independent memberships",user("U-1042").groups.includes("book-club"));
  check(2,"A departure disables access and removes every group",!user("U-2051").active && !user("U-2051").groups.length);
  check(2,"An unapproved hire stays on hold",!user("U-7890")&&plan.log[3].action==="Hold");
  check(2,"A missing HR event leaves the account alone",user("U-3260").active);
  check(2,"A second apply makes no changes",again.changes===0);
  check(2,"Repeated IDs are held for review",life.plan([], [life.events[0],life.events[0]]).changes===0);
  check(2,"A new hire cannot silently rename an account",life.plan(plan.next,[{...life.events[0],name:"Different person"}]).changes===0);
  check(2,"The preview leaves the input directory untouched",life.seed.length===3 && life.seed[0].team==="Analytics");
  check(2,"Unknown departments stay on hold",life.plan([],[{...life.events[0],team:"Unlisted"}]).log[0].action==="Hold");

  const desk=access.fresh();
  const allowed=(who,verb,id="R-401")=>access.execute(desk,who,verb,id).allow;
  check(3,"A manager cannot approve their own request",!allowed("evan","approve","R-402"));
  check(3,"A manager cannot approve another team’s request",!allowed("ravi","approve"));
  check(3,"An analyst cannot grant their own access",!allowed("nia","approve"));
  check(3,"A disabled account is refused",!allowed("alex","read"));
  check(3,"Unknown users are refused",!allowed("unknown","read"));
  check(3,"An unknown operation is refused",!allowed("evan","transfer"));
  check(3,"An unknown request is refused",!allowed("evan","read","R-000"));
  check(3,"A manager can approve a pending team request",allowed("evan","approve"));
  check(3,"An approval cannot be repeated",!allowed("evan","approve"));
  check(3,"A draft must be submitted first",!allowed("evan","approve","R-404"));
  check(3,"The owner can submit their own draft",allowed("nia","submit","R-404"));
  check(3,"A different actor can approve the submitted request",allowed("evan","approve","R-404"));
  check(3,"An auditor can review the history",allowed("hana","audit") && !allowed("evan","audit"));
  check(3,"Both denials and approvals appear in the history",desk.history.some(r=>r.allow) && desk.history.some(r=>!r.allow));

  const issues=(key,protocol,time)=>federation.inspect(key,time)[protocol].filter(r=>!r.pass).length;
  for(const protocol of ["saml","oidc"]){
    const prefix=protocol.toUpperCase()+" · ";
    check(4,prefix+"Aligned example passes",!issues("clean",protocol));
    check(4,prefix+"A different audience fails",issues("audience",protocol)===1);
    check(4,prefix+"Environment drift is visible",issues("route",protocol)===1);
    check(4,prefix+"The transaction must match",issues("transaction",protocol)===(protocol==="saml"?1:2));
    check(4,prefix+"Expiry is exclusive",issues("expiry",protocol)===1);
    check(4,prefix+"The app requires an email",issues("email",protocol)===1);
    check(4,prefix+"A future start time is caught",issues("clean",protocol,999)===1);
    check(4,prefix+"The exact start time is accepted",issues("clean",protocol,1000)===0);
  }

  for(const [name,sample] of Object.entries(gate.samples)){
    check(5,sample.label+" · "+(name==="good"?"accepted":"blocked"),gate.evaluate(sample.policy).ok===(name==="good"));
  }
  check(5,"The QA configuration passes only in QA",gate.evaluate(gate.safe("qa"),"qa").ok&&!gate.evaluate(gate.safe("qa")).ok);
  check(5,"A login name cannot replace a directory ID",!gate.evaluate({...gate.safe("uat"),NameID:"user.login"}).ok);
  let refused=false;
  try{gate.evaluate({},"prod");}catch{refused=true;}
  check(5,"An unconfigured target is refused",refused);
  return results;
}
if (typeof module!=="undefined")module.exports=portfolioChecks;
