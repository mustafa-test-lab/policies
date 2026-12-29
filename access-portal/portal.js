const el = id=>document.querySelector(id);
async function call(route,payload) {
  const response=await fetch(route,payload?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}:{});
  const value=await response.json();
  if (!response.ok) throw Error(value.reason||value.error);
  return value;
}
function report(e){el("#feedback").textContent=e.message;}
async function refresh(){
  const {user,items}=await call("/requests");
  el("#who").textContent=user.name+" · "+user.role+" · "+user.team;
  el("#audit").hidden=false;
  el("main").replaceChildren();
  for(const row of items){
    const item=document.createElement("article");
    item.textContent=[row.id,row.topic,row.team,row.status].join("  ·  " );
    item.append(document.createElement("br"));
    for(const action of ["submit","approve"]){
      const button=document.createElement("button");
      button.textContent=action==="submit"?"Submit":"Approve";
      button.onclick=async()=>{
        try{
          const result=await call("/action",{action,id:row.id});
          el("#feedback").textContent=result.reason;
          await refresh();
        }catch(e){report(e);}
      };
      item.append(button);
    }
    el("main").append(item);
  }
}
el("#audit").onclick=async()=>{
  try{el("pre").textContent=JSON.stringify(await call("/audit"),null,2);el("pre").hidden=false;}
  catch(e){report(e);}
};
async function init(){
  const ticket=location.hash.slice(1);
  history.replaceState(null,"","/");
  if(ticket)await call("/session",{ticket});
  await refresh();
}
window.onhashchange=()=>location.reload();
init().catch(report);
