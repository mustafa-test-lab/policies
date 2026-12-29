// Produce a single offline file without copying the live realm, local state or any credentials.
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
function read(name){
  if(!/^[\w/-]+\.(js|css|html)$/.test(name)) throw Error("Unexpected asset name");
  return fs.readFileSync(path.join(root,name),"utf8");
}
function bundle(snapshot=null){
  let html=read("index.html");
  html=html.replace(/<link href="([^"]+)" rel="stylesheet">/,(_,name)=>"<style>\n"+read(name)+"</style>");
  html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>{
    const script=read(name);
    if(/<\/script/i.test(script))throw Error("Inline script closing tag in "+name);
    return "<script>\n"+script+"\n</script>";
  });
  if(snapshot){
    const payload=JSON.stringify(snapshot).replaceAll("<","\\u003c");
    html=html.replace("const deployedPolicy=null;",()=>"const deployedPolicy="+payload+";");
    if(!html.includes(payload))throw Error("Missing policy injection point");
  }
  if(/<script src=|<link href=/.test(html))throw Error("Unbundled asset");
  return html;
}
if(require.main===module)process.stdout.write(bundle());
module.exports=bundle;
