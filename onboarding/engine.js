// A policy-driven local directory. A missing HR record NEVER implies termination.
const Lifecycle = (() => {
  const teams = {
    Analytics: ["everyone", "report-readers"],
    Finance: ["everyone", "invoice-reviewers"],
    Support: ["everyone", "case-handlers"]
  };
  const managed = new Set(Object.values(teams).flat());
  function member(id, name, team, groups, active = true) {
    return {id, name, team, groups, active};
  }
  const seed = [
    member("U-1042","Nia Patel","Analytics",["everyone","report-readers","book-club"]),
    member("U-2051","Felix Lee","Support",["everyone","case-handlers"]),
    member("U-3260","Maya Gupta","Finance",["everyone","invoice-reviewers"])
  ];
  const events = [
    {id:"U-5011",name:"Theo Jones",type:"Join",team:"Analytics",approved:true},
    {id:"U-1042",name:"Nia Patel",type:"Move",team:"Finance",approved:true},
    {id:"U-2051",name:"Felix Lee",type:"Leave",team:"Support",approved:true},
    {id:"U-7890",name:"Iris Park",type:"Join",team:"Support",approved:false}
  ];
  const copy = value => JSON.parse(JSON.stringify(value));
  function plan(directory, feed) {
    if (!Array.isArray(directory) || !Array.isArray(feed)) throw Error("Use arrays for the directory and feed.");
    const next = copy(directory);
    const log = [];
    for (const e of feed) {
      const {id,name,team,type,approved} = e;
      const matches = directory.filter(account => account.id === id);
      const old = matches[0];
      function record(action, detail, add = [], remove = []) {
        log.push({id,name,event:type,action,detail,add,remove});
      }
      if (approved !== true) {record("Hold","Needs approval");continue;}
      if (typeof id !== "string" || !/^U-[0-9]{4}$/.test(id) || typeof name !== "string" || !name.trim()) {
        record("Hold","Invalid identity");continue;
      }
      if (matches.length > 1 || feed.filter(row=>row.id===id).length > 1) {
        record("Hold","Duplicate employee ID");continue;
      }
      if (old && old.name !== name) {record("Hold","Name conflict");continue;}
      if (!["Join","Move","Leave"].includes(type) || (type!=="Leave" && !Object.hasOwn(teams,team))) {
        record("Hold","Unknown event or team");continue;
      }
      if (!old && type!=="Join") {record("Hold","Missing account");continue;}
      if (old && !old.active && type!=="Leave") {record("Hold","Rehire review required");continue;}
      if (old && type==="Join" && old.team!==team) {record("Hold","Use an approved move");continue;}
      const before = old?.groups || [];
      const active = type !== "Leave";
      const groups = active ? [...teams[team], ...before.filter(g=>!managed.has(g))] : [];
      const add = groups.filter(g=>!before.includes(g));
      const remove = before.filter(g=>!groups.includes(g));
      const target = member(id,name,active ? team : old.team,groups,active);
      if (old && old.active===active && old.team===target.team && !add.length && !remove.length) {
        record("Unchanged","Already aligned");continue;
      }
      const action = !old ? "Create" : active ? "Update" : "Disable";
      record(action,active ? team : "Remove all access",add,remove);
      if (old) next[next.findIndex(a=>a.id===id)] = target;
      else next.push(target);
    }
    return {next,log,changes:log.filter(r=>!["Hold","Unchanged"].includes(r.action)).length};
  }
  return {teams,seed,events,plan,copy};
})();
if (typeof module!=="undefined") module.exports=Lifecycle;
