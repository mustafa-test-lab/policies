// A self-contained, file-backed sandbox. Never connects to a remote tenant.
const fs = require("node:fs");
const path = require("node:path");
const L = require("./engine.js");
function run(command="plan", root=path.resolve(__dirname,"../.lab-out/directory"), feed=L.events) {
  if (!["plan","apply","feed"].includes(command)) throw Error("Choose plan, apply or feed.");
  if (command==="feed") return feed;
  const file = path.join(root,"ledger.json");
  const state = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,"utf8")) : {accounts:L.seed,history:[]};
  const {next,log,changes}=L.plan(state.accounts,feed);
  if (command==="apply") {
    fs.mkdirSync(root,{recursive:true});
    const temp=path.join(root,"ledger-"+process.pid+".tmp");
    const history=state.history.concat([{at:new Date().toISOString(),log}]);
    fs.writeFileSync(temp,JSON.stringify({accounts:next,history},null,2),{flag:"wx",mode:0o600});
    fs.renameSync(temp,file);
  }
  return {command,changes,log};
}
if (require.main===module) console.log(JSON.stringify(run(process.argv[2]),null,2));
module.exports=run;
