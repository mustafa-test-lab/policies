// Optional browser test for a release bundle. Used by GitHub Actions.
const {chromium}=require("playwright");
const {pathToFileURL}=require("node:url");
const assert=require("node:assert/strict");
const path=require("node:path");
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1340,height:920}});
    const errors=[];
    page.on("pageerror",err=>errors.push(err.message));
    const base=pathToFileURL(path.resolve(process.argv[2]||"published/index.html")).href;
    await page.goto(base);
    await page.click("#verify");
    await page.getByText("63 of 63 checks passed").waitFor();
    await page.keyboard.press("Escape");
    for(const width of [1340,390]){
      await page.setViewportSize({width,height:900});
      for(const name of ["home","claims","join","access","federation","release"]){
        await page.locator('nav a[href="#'+name+'"]').click();
        await page.locator('nav a[aria-current][href="#'+name+'"]').waitFor();
        assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+1));
        await page.screenshot({path:"published/"+name+"-"+width+".png",fullPage:true});
      }
    }
    await page.locator('nav a[href="#claims"]').click();
    await page.selectOption("#scenario","3");
    await page.selectOption("#map0","user.id");
    await page.getByText("4 of 4 matched").waitFor();
    await page.locator('nav a[href="#join"]').click();
    await page.click("#apply");
    await page.getByText("0 changes",{exact:true}).waitFor();
    await page.locator('nav a[href="#access"]').click();
    await page.selectOption("#request","R-401");
    await page.click("#decide");
    await page.getByText("Approved",{exact:true}).waitFor();
    await page.locator('nav a[href="#federation"]').click();
    await page.selectOption("#sample","clean");
    assert.equal(await page.getByText("7 of 7").count(),2);
    await page.locator('nav a[href="#release"]').click();
    await page.selectOption("#candidate","good");
    await page.click("#promote");await page.click("#rollback");
    await page.getByText("Restored v1",{exact:true}).first().waitFor();
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
