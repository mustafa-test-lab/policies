// The same checks run from the browser and from the command line.
function runTests(data, engine) {
  const results = [];
  function check(name, passed) {
    results.push({ name, passed: Boolean(passed) });
  }

  const baseline = engine.initialMapping(data, { overrides: {} });
  const compare = overrides => engine.compareFields(data, { ...baseline, ...overrides });
  const resultFor = (rows, field) => rows.find(row => row.field === field)?.result;
  const issues = rows => rows.filter(row => row.result !== "Match");

  check("The reference mapping matches every field", issues(compare({})).length === 0);
  check("An unmapped email is missing", resultFor(compare({ email: "" }), "email") === "Missing");
  check("QA does not match the UAT audience", resultFor(compare({ Audience: "app.qa" }), "Audience") === "Mismatch");
  check("A team name cannot stand in for an app role", resultFor(compare({ role: "user.team" }), "role") === "Mismatch");
  check("Multiple issues are reported together", issues(compare({ email: "", role: "user.team" })).length === 2);
  check("An unknown source is missing", resultFor(compare({ email: "user.absent" }), "email") === "Missing");

  check("A login name fails the directory ID comparison",
    resultFor(compare({ NameID: "user.login" }), "NameID") === "Mismatch");

  const sample = { ...data, sources: { ...data.sources, "user.mail": "   ", "user.role": "viewer" } };
  const edgeCases = engine.compareFields(sample, baseline);
  check("A blank directory value is missing", resultFor(edgeCases, "email") === "Missing");
  check("Role comparisons respect case", resultFor(edgeCases, "role") === "Mismatch");

  for (const scenario of data.cases) {
    const start = engine.initialMapping(data, scenario);
    const broken = issues(engine.compareFields(data, start)).map(row => row.field).sort();
    const intended = Object.keys(scenario.overrides).sort();
    const optionsExist = data.fields.every(field =>
      field.choices.includes(baseline[field.name]) &&
      (start[field.name] === "" || field.choices.includes(start[field.name]))
    );
    check(scenario.title + " starts with the intended issues",
      optionsExist && broken.length > 0 && JSON.stringify(broken) === JSON.stringify(intended));
  }
  return results;
}

if (typeof module !== "undefined") module.exports = runTests;
if (typeof module !== "undefined" && require.main === module) {
  const results = runTests(require("./cases.js"), require("./mapping.js"));
  for (const test of results) console.log(test.passed ? "PASS" : "FAIL", test.name);
  if (results.some(test => !test.passed)) process.exitCode = 1;
}
