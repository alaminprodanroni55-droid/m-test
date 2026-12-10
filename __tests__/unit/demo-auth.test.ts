// __tests__/unit/demo-auth.test.ts
// Verifies the one-click demo login gate: the demo provider only exists in
// demo mode and resolves the seeded role account server-side.

jest.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
    },
  },
}));

// The auth module now imports the rate limiter, whose Upstash dependency
// ships ESM that jsdom Jest cannot parse. The login throttle itself is
// covered by the rateLimit unit tests — here it just always allows.
jest.mock("@/lib/rate-limit", () => ({
  rateLimitByIdentifier: jest.fn().mockResolvedValue({
    success: true,
    limit: 10,
    remaining: 9,
    reset: new Date(0),
  }),
}));

jest.mock("next-auth", () => ({
  CredentialsProvider: (config: Record<string, unknown>) => ({ type: "credentials", ...config }),
}));

jest.mock("next-auth/providers/credentials", () => ({
  __esModule: true,
  default: (config: Record<string, unknown>) => ({ type: "credentials", ...config }),
}));

jest.mock("next-auth/providers/google", () => ({
  __esModule: true,
  default: () => ({ id: "google", type: "oauth" }),
}));

jest.mock("@auth/prisma-adapter", () => ({
  PrismaAdapter: () => ({}),
}));

type AuthModule = typeof import("@/lib/auth");

type AuthPrisma = typeof import("@/lib/prisma");

// jest.resetModules() gives each freshly loaded auth module its own prisma
// mock instance, so resolve it from the same registry as the module.
function loadAuthModule(): AuthModule & AuthPrisma {
  jest.resetModules();
  return require("@/lib/auth") as AuthModule & AuthPrisma;
}

function getMockedUserFindUnique(): jest.Mock {
  return (require("@/lib/prisma").prisma.user.findUnique as jest.Mock);
}

describe("demo login provider", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    delete process.env.DEMO_MODE;
  });

  it("is not registered outside demo mode", () => {
    process.env.DEMO_MODE = "false";
    const { authOptions } = loadAuthModule();
    expect(authOptions.providers.some((p: { id?: string }) => p.id === "demo")).toBe(false);
  });

  it("registers the demo provider in demo mode and resolves the admin account", async () => {
    process.env.DEMO_MODE = "true";
    const { authOptions } = loadAuthModule();
    const demoProvider = authOptions.providers.find((p: { id?: string }) => p.id === "demo") as
      | { authorize?: (credentials: { role?: string }) => Promise<unknown> }
      | undefined;

    expect(demoProvider).toBeDefined();

    getMockedUserFindUnique().mockResolvedValue({
      id: "admin-1",
      name: "Demo Admin",
      email: "admin@maison-demo.com",
      image: null,
      role: "admin",
      status: "Active",
    });

    const user = await demoProvider!.authorize!({ role: "admin" });
    expect(user).toMatchObject({ role: "admin", email: "admin@maison-demo.com" });
    expect(getMockedUserFindUnique()).toHaveBeenCalledWith({ where: { email: "admin@maison-demo.com" } });
  });

  it("rejects requests when demo mode is disabled server-side", async () => {
    process.env.DEMO_MODE = "false";
    const { DEMO_ENABLED } = loadAuthModule();
    expect(DEMO_ENABLED).toBe(false);
  });

  it("returns null for a suspended demo account", async () => {
    process.env.DEMO_MODE = "true";
    const { authOptions } = loadAuthModule();
    const demoProvider = authOptions.providers.find((p: { id?: string }) => p.id === "demo") as
      | { authorize?: (credentials: { role?: string }) => Promise<unknown> }
      | undefined;

    getMockedUserFindUnique().mockResolvedValue({
      id: "cust-1",
      email: "customer@maison-demo.com",
      role: "user",
      status: "Suspended",
    });

    await expect(demoProvider!.authorize!({ role: "customer" })).resolves.toBeNull();
  });
});
