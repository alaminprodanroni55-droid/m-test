// scripts/package-zip.js
// Assembles the submission package. The zip root carries documentation for
// reviewers, while the full deployable application lives inside the
// Storefront/ folder (env examples and lockfile included).

const { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } = require("fs");
const { execFileSync } = require("child_process");
const { join } = require("path");

const ROOT = process.cwd();
const STAGE = join(ROOT, "dist", "MAISON-submission");
const ZIP_PATH = join(ROOT, "dist", "MAISON-luxury-theme-submission.zip");

const DOCS_AT_ROOT = [
  "README.md",
  "HowToSetup.md",
  "CHANGELOG.md",
  "LICENSE-NOTE.md",
];
const DIRS_AT_ROOT = ["docs"];

const MAISON_EXCLUDE_DIRS = new Set([
  ".git",
  ".github",
  ".next",
  ".swc",
  ".nyc_output",
  "node_modules",
  "dist",
  "coverage",
  "playwright-report",
  "test-results",
  "e2e-report",
  // This ships once at the zip root; no Storefront/ copy.
  "docs",
]);

const MAISON_EXCLUDE_FILES = new Set(["tsconfig.tsbuildinfo"]);

function copySubset(source, target, entries) {
  for (const entry of entries) {
    const from = join(source, entry);
    if (!existsSync(from)) {
      console.warn(`[package] Skipping missing path: ${entry}`);
      continue;
    }
    cpSync(from, join(target, entry), { recursive: true });
  }
}

function copyMaison(source, target) {
  mkdirSync(target, { recursive: true });
  for (const entry of readdirSync(source)) {
    if (MAISON_EXCLUDE_DIRS.has(entry)) continue;
    if (MAISON_EXCLUDE_FILES.has(entry)) continue;
    if (entry === ".env" || entry.startsWith("MAISON-")) continue;

    const from = join(source, entry);
    if (statSync(from).isDirectory()) {
      cpSync(from, join(target, entry), { recursive: true });
    } else {
      cpSync(from, join(target, entry));
    }
  }
}

rmSync(STAGE, { recursive: true, force: true });
rmSync(ZIP_PATH, { force: true });
mkdirSync(STAGE, { recursive: true });

copySubset(ROOT, STAGE, DOCS_AT_ROOT);
copySubset(ROOT, STAGE, DIRS_AT_ROOT);
copyMaison(ROOT, join(STAGE, "Storefront"));

try {
  execFileSync("zip", ["-qr", ZIP_PATH, "."], { cwd: STAGE, stdio: "inherit" });
  console.log(`[package] Created ${ZIP_PATH}`);
} catch (error) {
  console.warn(`[package] zip CLI unavailable (${error.message}); staged at ${STAGE}`);
}
