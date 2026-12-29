// Run on loopback only. Session links are ephemeral, single-use lab tickets.
const http=require("node:http");
const {randomBytes}=require("node:crypto");
const fs=require("node:fs");
const path=require("node:path");
const A=require("./engine.js");
const key=()=>randomBytes(32).toString("hex");
async function start(port=4391) {
  const store=A.fresh(), sessions=new Map(), tickets=new Map();
  const expires=Date.now()+30*60*1000;
  const page=fs.readFileSync(path.join(__dirname,"portal.html"));
  const script=fs.readFileSync(path.join(__dirname,"portal.js"));
  const server=http.createServer(async(req,res)=>{
    const send=(code,body,type="application/json")=>{
      res.writeHead(code,{"Content-Type":type+"; charset=utf-8","X-Content-Type-Options":"nosniff",
        "Content-Security-Policy":"default-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
        "Referrer-Policy":"no-referrer","Cache-Control":"no-store"});
      res.end(Buffer.isBuffer(body)?body:JSON.stringify(body));
    };
    const host="127.0.0.1:"+server.address().port;
    const {method,url}=req;
    if(req.headers.host!==host) return send(400,{error:"Local requests only"});
    if(method==="GET" && url==="/") return send(200,page,"text/html");
    if(method==="GET" && url==="/portal.js") return send(200,script,"text/javascript");
    try {
      let data={};
      if(method==="POST"){
        if(req.headers.origin!=="http://"+host || req.headers["content-type"]!=="application/json")
          return send(403,{error:"Use the local portal"});
        let raw="";
        for await (const part of req){raw+=part;if(raw.length>1024)return send(413,{error:"Too large"});}
        data=JSON.parse(raw);
        if(!data || typeof data!=="object" || Array.isArray(data)) throw Error();
      }
      if(method==="POST" && url==="/session"){
        const actor=tickets.get(data.ticket);
        if(!actor||Date.now()>expires) return send(401,{error:"Open a fresh link from the terminal"});
        tickets.delete(data.ticket);
        const sid=key();
        sessions.set(sid,{actor,until:Date.now()+30*60*1000});
        res.setHeader("Set-Cookie","harborLab="+sid+"; Path=/; HttpOnly; SameSite=Strict; Max-Age=1800");
        return send(200,{ok:true});
      }
      const cookie=(req.headers.cookie||"").match(/(?:^|; *)harborLab=([a-f0-9]{64})(?:;|$)/);
      const session=sessions.get(cookie?.[1]);
      if(!session || Date.now()>=session.until) return send(401,{error:"Open a fresh link from the terminal"});
      const {actor}=session;
      if(method==="GET" && url==="/requests"){
        return send(200,{user:A.users[actor],items:store.items.filter(r=>A.decide(actor,"read",r).allow)});
      }
      if(method==="GET" && url==="/audit"){
        const e=A.execute(store,actor,"audit","log");
        return e.allow?send(200,store.history):send(403,e);
      }
      if(method==="POST" && url==="/action"){
        if(!["approve","submit"].includes(data.action)||typeof data.id!=="string"||!/^R-[0-9]{3}$/.test(data.id))
          return send(400,{error:"Choose an action and a request"});
        const e=A.execute(store,actor,data.action,data.id);
        return send(e.allow?200:403,e);
      }
      return send(404,{error:"Unknown route"});
    }catch{return send(400,{error:"Invalid lab request"});}
  });
  await new Promise((ok,fail)=>{server.once("error",fail);server.listen(port,"127.0.0.1",ok);});
  const base="http://127.0.0.1:"+server.address().port;
  const links={};
  for (const actor of ["nia","evan","ravi","hana"]){
    const code=key(); tickets.set(code,actor); links[actor]=base+"/#"+code;
  }
  return {server,base,links};
}
if(require.main===module) start().then(({links})=>{
  console.log("Open a link per role. Use separate browser profiles for simultaneous sessions. Ctrl+C stops the server.");
  for(const [id,url] of Object.entries(links)) console.log(A.users[id].name,A.users[id].role,url);
});
module.exports=start;
