// Optional acceptance test. A fresh realm and a disposable account live only for this run.
const {chromium}=require("playwright");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const path=require("node:path");
(async()=>{
  const child=spawn(process.execPath,["start.mjs"],{cwd:path.join(__dirname,"../federation/live"),stdio:["ignore","pipe","inherit"]});
  let browser;
  try{
    const password=await new Promise((resolve,reject)=>{
      let log="";
      const timer=setTimeout(()=>reject(Error("Local realm startup timed out.")),190000);
      child.on("exit",()=>{clearTimeout(timer);reject(Error("Local realm stopped."));});
      child.stdout.on("data",chunk=>{
        log+=chunk;
        const found=log.match(/Temporary password +([A-Za-z0-9_-]{24})/);
        if(found){clearTimeout(timer);log="";resolve(found[1]);}
      });
    });
    browser=await chromium.launch();
    const page=await browser.newPage();
    for(const kind of ["oidc","saml"]){
      await page.goto("http://127.0.0.1:4385/start/"+kind);
      const username=page.locator("input[name=username]");
      if(await username.isVisible()){
        await username.fill("nia");
        await page.locator("input[name=password]").fill(password);
        await page.locator("#kc-login").click();
      }
      await page.getByText(kind==="oidc"?"OIDC · sub verified":"SAML · NameID verified").waitFor({timeout:16000});
      console.log("PASS live local "+kind);
    }
  }finally{
    if(browser)await browser.close();
    if(child.exitCode===null){
      const stop=once(child,"exit");child.kill("SIGTERM");await stop;
    }
  }
})().catch(()=>{console.error("Live sign-in check failed. Reproduce locally using federation/README.md.");process.exitCode=1;});
