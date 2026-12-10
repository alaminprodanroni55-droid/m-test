// __tests__/unit/seedSqlGuard.test.ts
// Guards database/seed.sql: the SQL demo seed must stay free of plaintext
// credentials and live-secret-shaped tokens, and every column it references
// must exist in database/schema.sql so the file keeps running on a fresh DB.

import fs from "fs";
import path from "path";

const schemaSql = fs.readFileSync(
  path.join(process.cwd(), "database", "schema.sql"),
  "utf8"
);
const seedSql = fs.readFileSync(
  path.join(process.cwd(), "database", "seed.sql"),
  "utf8"
);

function parseCreateTableColumns(): Record<string, Set<string>> {
  const tables: Record<string, Set<string>> = {};
  const re = /CREATE TABLE "(\w+)" \((.*?)\n\);/gs;
  let m: RegExpExecArray | null;
  while ((m = re.exec(schemaSql)) !== null) {
    const cols = Array.from(m[2].matchAll(/^\s*"(\w+)"/gm), (c) => c[1]);
    tables[m[1]] = new Set(cols);
  }
  return tables;
}

describe("database/seed.sql guard", () => {
  it("never contains plaintext demo passwords", () => {
    expect(seedSql).not.toMatch(/Maison@Demo|Customer@Demo/);
  });

  it("carries a demo-only warning and no live-secret-shaped tokens", () => {
    expect(seedSql).toContain("DEMO ONLY");
    expect(seedSql).not.toMatch(/sk_live_|pk_live_|whsec_[A-Za-z0-9]{8,}/);
  });

  it("only references columns that exist in database/schema.sql", () => {
    const tables = parseCreateTableColumns();
    const inserts = seedSql.matchAll(/INSERT INTO "(\w+)" \(([^)]*)\)/g);
    const unknown: string[] = [];
    for (const insert of inserts) {
      const table = insert[1];
      const cols = insert[2].split(",").map((c) => c.trim().replaceAll('"', ""));
      for (const col of cols) {
        if (!tables[table]?.has(col)) unknown.push(`${table}.${col}`);
      }
    }
    expect(unknown).toEqual([]);
  });

  it("inserts parents before foreign-key children", () => {
    const orderOf = (table: string) => seedSql.indexOf(`INSERT INTO "${table}"`);
    expect(orderOf("User")).toBeGreaterThanOrEqual(0);
    expect(orderOf("Address")).toBeGreaterThan(orderOf("User"));
    expect(orderOf("Product")).toBeGreaterThan(orderOf("User"));
    expect(orderOf("Order")).toBeGreaterThan(orderOf("Product"));
    expect(orderOf("OrderItem")).toBeGreaterThan(orderOf("Order"));
    expect(orderOf("Payment")).toBeGreaterThan(orderOf("Order"));
  });

  it("stores demo passwords only as bcrypt hashes", () => {
    const hashes = seedSql.match(/\$2a\$10\$[./A-Za-z0-9]{53}/g) || [];
    expect(hashes.length).toBe(2);
  });
});
