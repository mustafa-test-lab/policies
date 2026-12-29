// Keep the comparison independent of the web page so it is easy to test.
function initialMapping(data, scenario) {
  const mapping = {};
  for (const field of data.fields) {
    mapping[field.name] = field.source;
  }
  return { ...mapping, ...scenario.overrides };
}

function compareFields(data, mapping) {
  return data.fields.map(field => {
    const source = mapping[field.name] || "";
    const value = source && Object.hasOwn(data.sources, source) ? data.sources[source] : null;
    const missing = typeof value !== "string" || value.trim() === "";

    let result = "Match";
    if (missing) {
      result = "Missing";
    } else if (value !== field.expected) {
      result = "Mismatch";
    }

    return {
      field: field.name,
      source: source || null,
      sent: missing ? null : value,
      expected: field.expected,
      result
    };
  });
}

if (typeof module !== "undefined") module.exports = { initialMapping, compareFields };
