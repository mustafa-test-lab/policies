// All edits stay in this tab. Reloading restores the original cases.
const byId = id => document.getElementById(id);
const picker = byId("cases");
const rows = byId("rows");
let mapping;
let showingHint = false;
let solved = false;

lab.cases.forEach((scenario, i) => {
  picker.add(new Option(String(i + 1).padStart(2, "0") + "   " + scenario.title, i));
});

// Create the form once. Updating individual cells keeps keyboard focus in place.
for (const field of lab.fields) {
  const row = byId("row").content.firstElementChild.cloneNode(true);
  row.querySelector("th").textContent = field.name;
  const select = row.querySelector("select");
  select.setAttribute("aria-label", field.name + " source");
  select.add(new Option("Unmapped", ""));
  for (const choice of field.choices) select.add(new Option(choice, choice));
  select.onchange = () => {
    mapping[field.name] = select.value;
    showingHint = false;
    refresh();
  };
  rows.append(row);
}

function startCase() {
  const scenario = lab.cases[picker.selectedIndex];
  byId("title").textContent = scenario.title;
  byId("story").textContent = scenario.story;
  byId("number").textContent = "Case " + (picker.selectedIndex + 1) + " of " + lab.cases.length;
  mapping = initialMapping(lab, scenario);
  showingHint = false;
  refresh();
}

function refresh() {
  const checks = compareFields(lab, mapping);
  checks.forEach((check, i) => {
    const row = rows.children[i];
    row.classList.toggle("problem", check.result !== "Match");
    row.querySelector("select").value = check.source ?? "";
    row.querySelector(".sent").textContent = check.sent ?? "Not sent";
    row.querySelector(".expected").textContent = check.expected;
    row.querySelector(".result span").textContent = check.result;
  });

  const problems = checks.filter(check => check.result !== "Match");
  const first = problems[0];
  solved = problems.length === 0;
  byId("count").textContent = (checks.length - problems.length) + " of " + checks.length + " matched";
  byId("outcome").className = solved ? "sub ok" : "sub warn";
  byId("outcome").textContent = solved ? "Fields accepted" : "Fields rejected";
  byId("help").classList.toggle("primary", solved);
  byId("count").classList.toggle("complete", solved);

  if (solved) {
    byId("diagnosis").textContent = "All fields match";
    byId("advice").textContent = "Export the before and after values or try another case.";
    byId("help").textContent = picker.selectedIndex + 1 === lab.cases.length ? "Back to case 1 →" : "Next case →";
  } else {
    const field = lab.fields.find(item => item.name === first.field);
    byId("diagnosis").textContent = first.result === "Missing"
      ? "No value for " + first.field
      : "Unexpected value for " + first.field;
    byId("advice").textContent = showingHint
      ? field.hint
      : "Change the source mapping to send the value Harbor Reports expects.";
    byId("help").textContent = showingHint ? "Hide hint" : "Show hint";
  }
}

picker.onchange = startCase;
byId("reset").onclick = startCase;
byId("help").onclick = () => {
  if (solved) {
    picker.selectedIndex = (picker.selectedIndex + 1) % lab.cases.length;
    startCase();
  } else {
    showingHint = !showingHint;
    refresh();
  }
};

byId("run").onclick = () => {
  const tests = runTests(lab, { initialMapping, compareFields });
  const passed = tests.filter(test => test.passed).length;
  byId("summary").textContent = passed + " of " + tests.length + " passed · Tests use the saved examples.";
  byId("tests").replaceChildren();
  for (const test of tests) {
    const item = document.createElement("li");
    const state = document.createElement("b");
    state.textContent = test.passed ? "Pass" : "Fail";
    state.className = test.passed ? "pass" : "fail";
    item.append(state, test.name);
    byId("tests").append(item);
  }
  byId("testDialog").showModal();
};

byId("export").onclick = () => {
  const scenario = lab.cases[picker.selectedIndex];
  const report = {
    scenario: scenario.title,
    scope: "Synthetic field comparison only",
    before: compareFields(lab, initialMapping(lab, scenario)),
    after: compareFields(lab, mapping)
  };
  const file = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "sso-case-" + (picker.selectedIndex + 1) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

startCase();
