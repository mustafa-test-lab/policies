import http from "node:http";
import {randomBytes} from "node:crypto";
import {app,issuer} from "./providers.mjs";
const fresh=()=>randomBytes(24).toString("hex");
const html=text=>"<!doctype html><html lang='en'><meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'><title>Harbor federation</title><style>body{font:18px/1.6 system-ui;background:#f6f8fb;color:#14233d;max-width:650px;padding:8vh 6%;margin:auto}a{display:inline-block;background:#294ac6;color:white;padding:8px 14px;text-decoration:none;border-radius:8px;margin-right:9px}b{color:#08765d}</style><main><small>HARBOR / LOCAL KEYCLOAK</small><h1>One user, two protocols</h1>"+text+"</main></html>";
const home=html("<p>Use the fictional account shown in your terminal. Complete both flows in this browser to see SSO across clients.</p><a href='/start/saml'>Sign in with SAML</a><a href='/start/oidc'>Sign in with OIDC</a>");
// A demonstration of sign-in only. The app keeps no user session or tokens after validation.
export function createServer(providers,endpoint=app){
  const flows=new Map();
  const server=http.createServer(async(req,res)=>{
    const origin=endpoint||'http://127.0.0.1:'+server.address().port;
    const done=(status,body,headers={})=>{
      res.writeHead(status,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store",
        "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
        "Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff",...headers});
      res.end(body);
    };
    const fail=()=>done(400,html("<p>Login check failed or expired. Start a new sign-in.</p><a href='/'>Back</a>"));
    try{
      if("http://"+req.headers.host!==origin || !req.url.startsWith("/") || req.url.startsWith("//"))return fail();
      const url=new URL(req.url,origin);
      if(url.origin!==origin)return fail();
      if(url.pathname==="/" && req.method==="GET")return done(200,home);
      const route=url.pathname.match(/^\/(start|return)\/(saml|oidc)$/);
      if(!route)return done(404,html("Unknown route"));
      const [,step,protocol]=route;
      for(const [id,f] of flows)if(f.until<Date.now())flows.delete(id);
      if(step==="start" && req.method==="GET"){
        if(flows.size>=100)return fail();
        const id=fresh(),flow=await providers[protocol].begin(fresh());
        if(new URL(flow.url).origin!==new URL(issuer).origin)return fail();
        flows.set(id,{flow,protocol,until:Date.now()+300000});
        return done(302,"",{Location:flow.url,"Set-Cookie":"harborFlow="+id+"; Path=/return; HttpOnly; SameSite=Lax; Max-Age=300"});
      }
      const id=(req.headers.cookie||"").match(/(?:^|; *)harborFlow=([a-f0-9]{48})(?:;|$)/)?.[1];
      const entry=flows.get(id);
      if(step!=="return"||!entry||entry.protocol!==protocol)return fail();
      flows.delete(id);
      const {flow}=entry;
      let body;
      if(protocol==="saml"){
        if(req.method!=="POST" || req.headers.origin!==new URL(issuer).origin ||
           req.headers["content-type"]?.split(";")[0]!=="application/x-www-form-urlencoded")return fail();
        let s="";
        for await(const chunk of req){s+=chunk;if(s.length>262144)return fail();}
        body=new URLSearchParams(s);
        if(body.getAll("RelayState").length!==1||body.get("RelayState")!==flow.state||
            body.getAll("SAMLResponse").length!==1||!body.get("SAMLResponse"))return fail();
      }else if(req.method!=="GET"||url.searchParams.getAll("state").length!==1||
        url.searchParams.get("state")!==flow.state||!url.searchParams.get("code"))return fail();
      const subject=await providers[protocol].finish(flow,url,body);
      if(typeof subject!=="string"||!subject.trim())return fail();
      const label=protocol==="saml"?"SAML · NameID":"OIDC · sub";
      return done(200,html("<p><b>"+label+" verified</b></p><p>The application checked the response and discarded the identity data.</p><a href='/'>Try the other protocol</a>"),
        {"Set-Cookie":"harborFlow=; Path=/return; HttpOnly; SameSite=Lax; Max-Age=0"});
    }catch{return fail();}
  });
  return server;
}
