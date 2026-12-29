// Start here. Each case changes one or more sources in the working mapping.
// Use fictional examples only. The case list and the table update automatically.
const lab = {
  cases: [
    {
      title: "Missing email",
      story: "Nia signs in to Atlas ID, but Harbor Reports needs an email to find her account.",
      overrides: { email: "" }
    },
    {
      title: "Wrong audience",
      story: "Nia opens the UAT app, but the identity provider sends the identifier for QA.",
      overrides: { Audience: "app.qa" }
    },
    {
      title: "Role mismatch",
      story: "Harbor Reports expects an assigned role. The identity provider sends Nia’s team instead.",
      overrides: { role: "user.team" }
    },
    {
      title: "NameID mismatch",
      story: "Nia signs in, but Harbor looks up accounts by directory ID. The provider sends her login name.",
      overrides: { NameID: "user.login" }
    }
  ],

  // These values stand in for directory attributes and app settings.
  sources: {
    "user.id": "U-1042",
    "user.login": "npatel",
    "user.mail": "nia@example.org",
    "user.role": "Viewer",
    "user.team": "Analytics",
    "app.uat": "urn:harbor:uat",
    "app.qa": "urn:harbor:qa"
  },

  // Expected values are independent fixtures for this particular test user and app.
  fields: [
    {
      name: "NameID",
      expected: "U-1042",
      source: "user.id",
      choices: ["user.id", "user.login", "user.mail"],
      hint: "Harbor identifies Nia by her directory ID. Select user.id to send U-1042."
    },
    {
      name: "email",
      expected: "nia@example.org",
      source: "user.mail",
      choices: ["user.mail", "user.login", "user.id"],
      hint: "Select user.mail for email. Nia’s login name and email address are different."
    },
    {
      name: "role",
      expected: "Viewer",
      source: "user.role",
      choices: ["user.role", "user.team", "user.login"],
      hint: "Select user.role. Nia’s team is Analytics, but her assigned role in this app is Viewer."
    },
    {
      name: "Audience",
      expected: "urn:harbor:uat",
      source: "app.uat",
      choices: ["app.uat", "app.qa"],
      hint: "Select app.uat. The UAT and QA instances of Harbor have different entity IDs."
    }
  ]
};

if (typeof module !== "undefined") module.exports = lab;
