// The release target is chosen outside the input, so a file cannot select its own gate.
const ReleaseGate=(()=>{
  const expected={qa:"urn:harbor:qa",uat:"urn:harbor:uat"};
  const safe=target=>({environment:target,audience:expected[target],email:"user.mail",NameID:"user.id",role:"user.role"});
  const samples={
    good:{label:"Approved mapping",policy:safe("uat")},
    mix:{label:"QA audience in UAT",policy:{...safe("uat"),audience:expected.qa}},
    missing:{label:"Email mapping removed",policy:{...safe("uat"),email:""}},
    role:{label:"Wrong role source",policy:{...safe("uat"),role:"user.team"}},
    extra:{label:"Unexpected property",policy:{...safe("uat"),debug:true}}
  };
  function evaluate(policy,target="uat"){
    if(!Object.hasOwn(expected,target)) throw Error("Use qa or uat only");
    if(!policy||typeof policy!=="object"||Array.isArray(policy))throw Error("Expected a configuration object");
    const spec=safe(target);
    const rows=Object.entries(spec).map(([field,value])=>({
      field,expected:value,actual:policy[field]??null,pass:Object.hasOwn(policy,field)&&value===policy[field]
    }));
    const extras=Object.keys(policy).filter(k=>!Object.hasOwn(spec,k));
    rows.push({field:"Other properties",expected:"None",actual:extras.length?extras.join(", "):"None",pass:!extras.length});
    return {target,rows,ok:rows.every(r=>r.pass)};
  }
  return {expected,safe,samples,evaluate};
})();
if(typeof module!=="undefined")module.exports=ReleaseGate;
