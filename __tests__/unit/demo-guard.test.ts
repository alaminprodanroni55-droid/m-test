// __tests__/unit/demo-guard.test.ts
// Verifies the demo-account protection helpers: the guards are strict no-ops
// outside demo mode and match the configured (or default) demo emails
// case-insensitively inside demo mode.

type DemoGuard = typeof import("@/lib/demo-guard");

function loadDemoGuard(): DemoGuard {
  jest.resetModules();
  return require("@/lib/demo-guard");
}

describe("demo-guard", () => {
  afterEach(() => {
    delete process.env.DEMO_MODE;
    delete process.env.DEMO_ADMIN_EMAIL;
    delete process.env.DEMO_CUSTOMER_EMAIL;
    delete process.env.ALLOW_DEMO_IN_PRODUCTION;
  });

  describe("when DEMO_MODE is not enabled", () => {
    it("flags nothing, even for the default demo emails", () => {
      process.env.DEMO_MODE = "false";
      const guard = loadDemoGuard();

      expect(guard.DEMO_MODE_ENABLED).toBe(false);
      expect(guard.isDemoAccountEmail("admin@maison-demo.com")).toBe(false);
      expect(guard.isDemoAccountEmail("customer@maison-demo.com")).toBe(false);
      expect(guard.getDemoAccountEmails()).toEqual([]);
    });

    it("returns false for missing or empty emails", () => {
      process.env.DEMO_MODE = "false";
      const guard = loadDemoGuard();

      expect(guard.isDemoAccountEmail(null)).toBe(false);
      expect(guard.isDemoAccountEmail(undefined)).toBe(false);
      expect(guard.isDemoAccountEmail("")).toBe(false);
    });
  });

  describe("when DEMO_MODE is enabled", () => {
    it("matches the default demo emails case-insensitively", () => {
      process.env.DEMO_MODE = "true";
      const guard = loadDemoGuard();

      expect(guard.DEMO_MODE_ENABLED).toBe(true);
      expect(guard.isDemoAccountEmail("Admin@Maison-Demo.com")).toBe(true);
      expect(guard.isDemoAccountEmail("  customer@maison-demo.com  ")).toBe(true);
    });

    it("ignores ordinary accounts", () => {
      process.env.DEMO_MODE = "true";
      const guard = loadDemoGuard();

      expect(guard.isDemoAccountEmail("reviewer@example.com")).toBe(false);
      expect(guard.isDemoAccountEmail("admin@maison-demo.com.evil.io")).toBe(false);
    });

    it("honours custom DEMO_ADMIN_EMAIL / DEMO_CUSTOMER_EMAIL overrides", () => {
      process.env.DEMO_MODE = "true";
      process.env.DEMO_ADMIN_EMAIL = "root@shop.example";
      process.env.DEMO_CUSTOMER_EMAIL = "guest@shop.example";
      const guard = loadDemoGuard();

      expect(guard.isDemoAccountEmail("root@shop.example")).toBe(true);
      expect(guard.isDemoAccountEmail("guest@shop.example")).toBe(true);
      expect(guard.isDemoAccountEmail("admin@maison-demo.com")).toBe(false);
    });

    it("never returns true for nullish emails", () => {
      process.env.DEMO_MODE = "true";
      const guard = loadDemoGuard();

      expect(guard.isDemoAccountEmail(null)).toBe(false);
      expect(guard.isDemoAccountEmail(undefined)).toBe(false);
    });
  });
});

describe("demo-guard production guard", () => {
  const realEnv = process.env.NODE_ENV as string;
  const setNodeEnv = (value: string) => {
    (process.env as Record<string, string | undefined>).NODE_ENV = value;
  };

  afterEach(() => {
    setNodeEnv(realEnv);
    delete process.env.DEMO_MODE;
    delete process.env.ALLOW_DEMO_IN_PRODUCTION;
  });

  it("stays enabled outside production", () => {
    setNodeEnv("development");
    process.env.DEMO_MODE = "true";
    const guard = loadDemoGuard();

    expect(guard.DEMO_MODE_ENABLED).toBe(true);
  });

  it("is hard-disabled in production even with DEMO_MODE=true", () => {
    setNodeEnv("production");
    process.env.DEMO_MODE = "true";
    const guard = loadDemoGuard();

    expect(guard.DEMO_MODE_ENABLED).toBe(false);
    expect(guard.isDemoAccountEmail("admin@maison-demo.com")).toBe(false);
  });

  it("allows production only through the explicit override", () => {
    setNodeEnv("production");
    process.env.DEMO_MODE = "true";
    process.env.ALLOW_DEMO_IN_PRODUCTION = "true";
    const guard = loadDemoGuard();

    expect(guard.DEMO_MODE_ENABLED).toBe(true);
  });
});
