// __tests__/unit/apiAuthMatrix.test.ts
// Enforcement test for the API security matrix documented in README.md:
// every mutating handler (POST/PUT/PATCH/DELETE) must either be an admin route
// guarded by requireAdmin/getServerSession, a session-user route using the
// getAuthenticatedPatron helper, or an explicitly allow-listed public endpoint
// protected by rate limiting (or the Stripe webhook signature). Fails when a
// new mutating handler is added without one of those guards.

import fs from "fs";
import path from "path";

const API_DIR = path.join(process.cwd(), "app", "api");

// Public-by-design mutating endpoints: open to anonymous visitors on purpose,
// so they must be rate-limited; the Stripe webhook verifies its signature.
const PUBLIC_RATE_LIMITED = new Set([
  "auth/register",
  "auth/forgot-password",
  "auth/reset-password",
  "checkout/stripe",
  "coupons/validate",
  "newsletter",
  "contact",
  "waitlist",
  "orders",
]);

function collectRouteFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectRouteFiles(full));
    } else if (entry.name === "route.ts") {
      out.push(full);
    }
  }
  return out;
}

function handlerBody(src: string, start: number): string {
  const next = src.indexOf("export async function", start + 10);
  return src.slice(start, next === -1 ? src.length : next);
}

function routeKey(file: string): string {
  const rel = path.relative(API_DIR, file);
  const dir = path.dirname(rel);
  return dir === "." ? "" : dir.split(path.sep).join("/");
}

describe("API security matrix: every mutating handler has a guard", () => {
  const routeFiles = collectRouteFiles(API_DIR);

  it("discovers route files to audit", () => {
    expect(routeFiles.length).toBeGreaterThan(30);
  });

  it.each(routeFiles)("guards every mutating handler in %s", (file) => {
    const src = fs.readFileSync(file, "utf8");
    const key = routeKey(file);

    const handlers = [...src.matchAll(/export async function (POST|PUT|PATCH|DELETE)\s*\(/g)].map(
      (m) => ({ method: m[1], index: m.index as number })
    );
    if (handlers.length === 0) return;

    const violations: string[] = [];
    for (const { method, index } of handlers) {
      const body = handlerBody(src, index);
      const isWebhook = key === "webhooks/stripe";
      const isPatron = key === "patron";
      const isAdmin = key.startsWith("admin/");
      const isPublic = PUBLIC_RATE_LIMITED.has(key);

      if (isWebhook) {
        if (!/constructEvent|signature/i.test(body)) {
          violations.push(`${method}: Stripe webhook must verify its signature`);
        }
      } else if (isPatron) {
        if (!/getAuthenticatedPatron|getServerSession/.test(body)) {
          violations.push(`${method}: patron route must resolve the session user`);
        }
      } else if (isAdmin) {
        if (!/requireAdmin|getServerSession/.test(body)) {
          violations.push(`${method}: admin route must call requireAdmin or getServerSession`);
        }
      } else if (isPublic) {
        // Mixed routes may pair a public rate-limited POST with guarded
        // DELETE/PATCH handlers, so either mechanism satisfies the policy.
        if (!/rateLimit\(|getServerSession|requireAdmin/.test(body)) {
          violations.push(`${method}: public endpoint must be rate-limited or guarded`);
        }
      } else if (!/getServerSession|requireAdmin/.test(body)) {
        violations.push(
          `${method}: unguarded mutating handler — add an auth guard or allow-list it in apiAuthMatrix.test.ts`
        );
      }
    }

    expect(violations).toEqual([]);
  });
});
