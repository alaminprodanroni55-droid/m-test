// __tests__/unit/walletPolicy.test.ts
// Verifies the shared wallet registration policy: store-configured welcome
// bonus, wallet-disabled zeroing, malformed-config resilience, and the
// database-outage fallback.

jest.mock("@/lib/prisma", () => ({
  prisma: {
    storeSetting: {
      findUnique: jest.fn(),
    },
  },
}));

import {
  getWalletRegistrationPolicy,
  parseWalletRegistrationConfig,
} from "@/lib/wallet-policy";

function mockedFindUnique(): jest.Mock {
  return (require("@/lib/prisma").prisma.storeSetting.findUnique as jest.Mock);
}

describe("wallet registration policy", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("parses an admin-configured welcome bonus", () => {
    expect(parseWalletRegistrationConfig(JSON.stringify({ enabled: true, welcomeBonus: 40 }))).toEqual({
      walletEnabled: true,
      welcomeBonusAmount: 40,
    });
  });

  it("zeroes the bonus when the wallet is disabled", () => {
    expect(parseWalletRegistrationConfig(JSON.stringify({ enabled: false, welcomeBonus: 40 }))).toEqual({
      walletEnabled: false,
      welcomeBonusAmount: 0,
    });
  });

  it("falls back to the documented default of 25 on malformed config", () => {
    expect(parseWalletRegistrationConfig("not-json")).toEqual({
      walletEnabled: true,
      welcomeBonusAmount: 25,
    });
  });

  it("resolves the store setting through the database", async () => {
    mockedFindUnique().mockResolvedValue({ statsConfig: JSON.stringify({ enabled: true, welcomeBonus: 60 }) });
    await expect(getWalletRegistrationPolicy()).resolves.toEqual({
      walletEnabled: true,
      welcomeBonusAmount: 60,
    });
    expect(mockedFindUnique()).toHaveBeenCalledWith({
      where: { id: "store-config-default" },
      select: { statsConfig: true },
    });
  });

  it("never throws on a database outage and returns the defaults", async () => {
    mockedFindUnique().mockRejectedValue(new Error("db down"));
    await expect(getWalletRegistrationPolicy()).resolves.toEqual({
      walletEnabled: true,
      welcomeBonusAmount: 25,
    });
  });
});
