// Run the offline UI handlers in a tiny, deterministic DOM stand-in. Browser tests run separately.
const vm=require("node:vm"), assert=require("node:assert/strict");
function exercise(html) {
  const nodes={},listeners={};
  for (const [,id] of html.matchAll(/\sid="([^"]+)"/g)){
    nodes[id]={innerHTML:"",addEventListener:(name,f)=>listeners[name]=f,showModal(){this.open=true;},focus(){}};
  }
  const ctx=vm.createContext({
    document:{getElementById:id=>nodes[id],createElement:()=>({click(){}})},
    window:{addEventListener:(name,f)=>listeners[name]=f,scrollTo(){}},
    location:{hash:"#home"},URL,Blob,setTimeout:f=>f()
  });
  for(const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(script,ctx);
  const look=text=>assert(nodes.main.innerHTML.includes(text),"Missing result: "+text);
  const visit=slug=>{ctx.location.hash="#"+slug;listeners.hashchange();};
  const click=action=>{look('id="'+action+'"');listeners.click({target:{closest:()=>({dataset:{action}})}});};
  const pick=(id,value,checked=false)=>{look('id="'+id+'"');listeners.change({target:{id,value,checked}});};
  look("Identity engineering");
  nodes.verify.onclick();assert(nodes.dialog.open && nodes.results.innerHTML.includes("checks passed"));
  visit("claims");look("3 of 4 matched");pick("map1","user.mail");look("Fields accepted");click("next");
  pick("scenario","3");look("NameID mismatch");pick("map0","user.id");look("4 of 4 matched");click("export");
  visit("join");look("3 changes");click("apply");look("0 changes");pick("approveHire","",true);look("1 change");click("apply");look("0 changes");
  visit("access");look("Deny");click("decide");pick("request","R-401");look("Allow");click("decide");look("Approved");
  visit("federation");look("6 of 7");pick("sample","clean");look("7 of 7");pick("clock","1300");look("6 of 7");
  visit("release");click("promote");look("Blocked.");pick("candidate","good");click("promote");look("Promoted v2");click("rollback");look("Restored v1");
  click("reset");look("Rehearse a release");
}
module.exports=exercise;
