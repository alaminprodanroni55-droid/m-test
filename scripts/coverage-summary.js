// scripts/coverage-summary.js
// Renders the Jest json-summary coverage report as a Markdown block for the
// GitHub Actions step summary. Exits 0 with a short note when the report is
// missing so summary publication never fails a passing run.

const fs = require("fs");
const path = require("path");

const summaryPath = path.join(process.cwd(), "coverage", "coverage-summary.json");

if (!fs.existsSync(summaryPath)) {
  console.log("> 📊 Coverage report not found — `npm run test:coverage` did not emit a summary.");
  process.exit(0);
}

const summary = JSON.parse(fs.readFileSync(summaryPath, "utf8"));
const total = summary.total;
const pct = (n) => `${Number(n).toFixed(1)}%`;

console.log("> ## 📊 Unit Coverage Gate");
console.log(">");
console.log(`> | Lines | Statements | Functions | Branches |`);
console.log("> | :---: | :---: | :---: | :---: |");
console.log(
  `> | ${pct(total.lines.pct)} | ${pct(total.statements.pct)} | ${pct(total.functions.pct)} | ${pct(total.branches.pct)} |`
);
console.log(">");
console.log(
  "> Gate: statements ≥ 50%, branches ≥ 45%, lines ≥ 52%, functions ≥ 40% over the unit-testable shared-logic surface (`lib/**`, `context/**`), excluding server-only runtime clients."
);
