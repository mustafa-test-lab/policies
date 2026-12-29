// Build an immutable local snapshot. Switch a relative symlink only after validation.
// Requires macOS or Linux. No credentials or cloud writes are involved.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const gate=require("./engine.js"),bundle=require("../tools/bundle.cjs");
const readJSON=f=>JSON.parse(fs.readFileSync(f,"utf8"));
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
function verify(folder,target){
  const policy=readJSON(path.join(folder,"policy.json"));
  const manifest=readJSON(path.join(folder,"manifest.json"));
  const page=fs.readFileSync(path.join(folder,"index.html"),"utf8");
  if (!gate.evaluate(policy,target).ok || target!==manifest.target ||
      hash(page)!==manifest.web || hash(JSON.stringify(policy))!==manifest.policy ||
      !page.includes("const deployedPolicy="+JSON.stringify(policy)+";"))throw Error("Release verification failed");
  return manifest;
}
function publish(target,mode="deploy",root=path.resolve(__dirname,"../.lab-out"),policyFile=path.join(__dirname,target+".json")){
  if(!["qa","uat"].includes(target) || !["deploy","rollback","verify"].includes(mode)) throw Error("Use deploy, rollback or verify with qa or uat.");
  const dir=path.join(root,target);
  const current=path.join(dir,"current");
  if(mode==="verify")return verify(current,target);
  fs.mkdirSync(path.join(dir,"snapshots"),{recursive:true});
  const referenced=link=>{
    try {
      const rel=fs.readlinkSync(path.join(dir,link));
      if(!/^snapshots\/[0-9a-f-]+$/.test(rel))throw Error("Unknown release pointer");
      return rel;
    }catch(e){if(e.code==="ENOENT")return null;throw e;}
  };
  const active=referenced("current");
  let release;
  if(mode==="deploy"){
    const policy=readJSON(policyFile);
    const check=gate.evaluate(policy,target);
    if(!check.ok)throw Error("Promotion blocked for "+check.rows.filter(r=>!r.pass).map(r=>r.field).join(", "));
    const page=bundle(policy);
    release="snapshots/"+crypto.randomUUID();
    const folder=path.join(dir,release);
    fs.mkdirSync(folder);
    const manifest={target,release,web:hash(page),policy:hash(JSON.stringify(policy))};
    fs.writeFileSync(path.join(folder,"index.html"),page);
    fs.writeFileSync(path.join(folder,"policy.json"),JSON.stringify(policy,null,2));
    fs.writeFileSync(path.join(folder,"manifest.json"),JSON.stringify(manifest,null,2));
  } else {
    release=referenced("previous");
    if(!release)throw Error("No prior snapshot for this target");
  }
  const checked=verify(path.join(dir,release),target);
  if(checked.release!==release)throw Error("Mismatched snapshot");
  const point=(link,rel)=>{
    const tmp=path.join(dir,".swap-"+crypto.randomUUID());
    fs.symlinkSync(rel,tmp);
    fs.renameSync(tmp,path.join(dir,link));
  };
  if(active)point("previous",active);
  point("current",release);
  return verify(current,target);
}
if(require.main===module){
  const [mode="deploy",target="uat"]=process.argv.slice(2);
  if(mode==="deploy")require("node:child_process").execFileSync(process.execPath,[path.resolve(__dirname,"../tools/test.cjs")],{stdio:"inherit"});
  const manifest=publish(target,mode);
  console.log(mode,target,manifest.release,".lab-out/"+target+"/current/index.html");
}
module.exports={publish,verify};
