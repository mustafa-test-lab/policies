const views=[overview,claimsView,joinView,accessView,federationView,releaseView];
function pageIndex(){return Math.max(0,projects.findIndex(p=>p[0]===location.hash.slice(1)));}
function draw(focus=""){
  const idx=pageIndex(),[slug,section,title,summary]=projects[idx];
  $("nav").innerHTML=projects.map(([id,short],i)=>
    (i===1?'<div class="section-label">Projects</div>':"")+
    `<a href="#${id}" ${i===idx?'aria-current="page"':""}><span>${i?num(i):"◇"}</span>${short}</a>`).join("");
  $("main").innerHTML=(idx?`<div class="kicker">Project ${num(idx)} / ${section}</div><h1>${title}</h1><p class="lead">${summary}</p>`:"")+views[idx]();
  document.title=title+" · Mustafa Baig";
  if(focus)$(focus)?.focus({preventScroll:true});
}
function selectCase(n){caseIndex=n;showHint=false;mapping=initialMapping(lab,lab.cases[n]);}
$("main").addEventListener("change",event=>{
  const {id,value,checked}=event.target;
  if(id==="scenario")selectCase(Number(value));
  if(/^map[0-9]+$/.test(id)){mapping[lab.fields[Number(id.slice(3))].name]=value;showHint=false;}
  if(id==="approveHire")feed[3].approved=checked;
  if(id==="actor")actor=value;
  if(id==="verb")verb=value;
  if(id==="request")request=value;
  if(id==="sample")sample=value;
  if(id==="clock")clock=Number(value);
  if(id==="candidate")candidate=value;
  draw(id);
});
$("main").addEventListener("click",event=>{
  const action=event.target.closest("button")?.dataset.action;
  if(!action)return;
  if(action==="export"){
    const link=document.createElement("a");
    link.download="lab-export-"+projects[pageIndex()][0]+".json";
    link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);return;
  }
  if(action==="reset"){
    switch(pageIndex()){
      case 1: selectCase(caseIndex);break;
      case 2: feed=Lifecycle.copy(Lifecycle.events);directory=Lifecycle.copy(Lifecycle.seed);ledger=[];break;
      case 3: desk=Access.fresh();actor="evan";verb="approve";request="R-402";break;
      case 4: sample="audience";clock=1200;break;
      case 5: candidate="mix";active="v1";previous=null;revision=1;rollout=[];break;
    }
  }
  if(action==="hint")showHint=!showHint;
  if(action==="next")selectCase((caseIndex+1)%lab.cases.length);
  if(action==="apply"){
    const {changes,next,log}=Lifecycle.plan(directory,feed);
    directory=next;
    ledger.push({changes,log});
  }
  if(action==="decide")Access.execute(desk,actor,verb,request);
  if(action==="promote"){
    const chosen=ReleaseGate.samples[candidate],{ok}=ReleaseGate.evaluate(chosen.policy);
    if(ok){previous=active;active="v"+(++revision);}
    rollout.push({n:rollout.length+1,ok,label:chosen.label,active,reason:ok?"Promoted "+active:"Blocked. The active release is unchanged."});
  }
  if(action==="rollback" && previous){
    active=previous;previous=null;
    rollout.push({n:rollout.length+1,ok:true,label:"Rollback",active,reason:"Restored "+active});
  }
  draw(action);
});
$("verify").onclick=()=>{
  let results;
  try{results=checks();}catch{
    $("results").innerHTML=note("Tests stopped","Run node tools/test.cjs from the source package for details.","bad");
    $("dialog").showModal();return;
  }
  const count=results.filter(x=>x.passed).length;
  $("results").innerHTML=note(count+" of "+results.length+" checks passed","These checks use the saved examples. Server and integration tests run separately.",count===results.length?"good":"bad")+
    projects.slice(1).map((p,i)=>`<h3>${num(i+1)} / ${p[1]}</h3><ul>${results.filter(r=>r.project===i+1).map(test=>`<li>${badge(test.passed?"Pass":"Fail",test.passed)} ${esc(test.name)}</li>`).join("")}</ul>`).join("");
  $("dialog").showModal();
};
window.addEventListener("hashchange",()=>{draw("main");window.scrollTo(0,0);});
draw();
