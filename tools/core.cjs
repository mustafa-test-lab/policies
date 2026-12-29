const run=require("../site/checks.js");
function check() {
  const rows=run({
    claims:require("../sso-claims-lab/cases.js"),
    mapping:require("../sso-claims-lab/mapping.js"),
    claimTests:require("../sso-claims-lab/tests.js"),
    life:require("../onboarding/engine.js"),
    access:require("../access-portal/engine.js"),
    federation:require("../federation/engine.js"),
    gate:require("../pipeline/engine.js")
  });
  const errors=rows.filter(row=>!row.passed);
  if (!rows.length || errors.length)throw Error("Failed checks: "+JSON.stringify(errors));
  return rows;
}
if (require.main===module) console.log(check().length+" browser-compatible checks passed");
module.exports=check;
