// Every action runs through decide(), including actions invoked by the HTTP server.
const Access = (() => {
  const users = {
    nia:   {name:"Nia Patel",role:"Analyst",team:"East"},
    evan:  {name:"Evan Chang",role:"Manager",team:"East"},
    ravi:  {name:"Ravi Shah",role:"Manager",team:"West"},
    hana:  {name:"Hana Ali",role:"Auditor",team:"All"},
    alex:  {name:"Alex Tan",role:"Manager",team:"East",disabled:true}
  };
  const rights = { Analyst:["read","submit"], Manager:["read","approve"], Auditor:["read","audit"] };
  const requests = [
    {id:"R-401",owner:"nia",team:"East",topic:"Analytics workspace",status:"Pending"},
    {id:"R-402",owner:"evan",team:"East",topic:"Forecast viewer",status:"Pending"},
    {id:"R-403",owner:"ravi",team:"West",topic:"West case export",status:"Pending"},
    {id:"R-404",owner:"nia",team:"East",topic:"Weekly metrics",status:"Draft"}
  ];
  const fresh = () => ({items:requests.map(r=>({...r})),history:[]});
  function decide(actor,action,item) {
    const no = reason => ({allow:false,reason});
    if (!Object.hasOwn(users,actor) || users[actor].disabled) return no("Account unavailable");
    const person=users[actor];
    if (!rights[person.role]?.includes(action)) return no("Role does not grant this action");
    if (action==="audit") return {allow:true,reason:"Audit role grants log access"};
    if (!item) return no("Unknown request");
    if (person.role!=="Auditor" && person.team!==item.team) return no("Outside your team");
    if (person.role==="Analyst" && item.owner!==actor) return no("Analysts can only access their own requests");
    if (action==="approve" && item.owner===actor) return no("A requester cannot approve their own access");
    if (action==="approve" && item.status!=="Pending") return no("Only pending requests can be approved");
    if (action==="submit" && item.status!=="Draft") return no("Only draft requests can be submitted");
    return {allow:true,reason:"Role, scope and request state permit this action"};
  }
  function execute(store,actor,action,id) {
    const item = store.items.find(r=>r.id===id);
    const result = decide(actor,action,item);
    if (result.allow && action==="submit") item.status="Pending";
    if (result.allow && action==="approve") item.status="Approved";
    const entry={n:store.history.length+1,actor,action,id:action==="audit"?"log":id,...result};
    store.history.push(entry);
    return entry;
  }
  return {users,rights,requests,fresh,decide,execute};
})();
if (typeof module!=="undefined") module.exports=Access;
