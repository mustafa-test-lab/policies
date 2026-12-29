import {spawnSync} from "node:child_process";
import {randomBytes} from "node:crypto";
import {setTimeout as wait} from "node:timers/promises";
import {createServer} from "./server.mjs";
import {connect,issuer,app} from "./providers.mjs";
const password=randomBytes(18).toString("base64url");
const docker=(...args)=>spawnSync("docker",["compose",...args],{
  stdio:"inherit",env:{...process.env,LAB_DEMO_PASSWORD:password}
}).status;
if (process.argv.includes("--stop"))process.exit(docker("down")??1);
for (const dep of ["openid-client","@node-saml/node-saml"])await import(dep);
if (docker("up","--detach","--force-recreate")!==0)throw Error("Open Docker Desktop and retry.");
let stopping=false;
function stop(code){
  if(stopping)return;
  stopping=true;
  const status=docker("down");
  process.exit(status===0?code:1);
}
process.on("SIGINT",()=>stop(0));
process.on("SIGTERM",()=>stop(0));
try{
  let ready=false;
  for(let n=0;n<120;n++){
    try{
      const reply=await fetch(issuer+"/.well-known/openid-configuration",{redirect:"error",signal:AbortSignal.timeout(2000)});
      if(reply.ok && (await reply.json()).issuer===issuer){ready=true;break;}
    }catch{}
    await wait(1000);
  }
  if(!ready)throw Error("Local realm startup timed out. Check Docker and port 8180.");
  const server=createServer(await connect());
  await new Promise((ok,fail)=>{server.once("error",fail);server.listen(4385,"127.0.0.1",ok);});
  console.log("Open",app,"\nTemporary demo login   nia\nTemporary password    "+password+"\nCtrl+C removes the local lab container.");
}catch(err){console.error(err.message);stop(1);}
