// lib/wallet-policy.ts
// Resolves the wallet registration policy shared by every account-creation
// path (email registration API and the NextAuth Prisma adapter used for
// Google sign-ups), so both grant the same admin-configured welcome bonus
// instead of one path reading store settings and the other falling back to
// an unrelated schema default.

import { prisma } from "@/lib/prisma";

export interface WalletRegistrationPolicy {
  walletEnabled: boolean;
  welcomeBonusAmount: number;
}

interface StatsConfigParsed {
  enabled?: boolean;
  welcomeBonus?: number;
}

// Safe defaults mirrored from the registration API: wallet on, 25 credits.
const DEFAULT_POLICY: WalletRegistrationPolicy = {
  walletEnabled: true,
  welcomeBonusAmount: 25,
};

export function parseWalletRegistrationConfig(raw: unknown): WalletRegistrationPolicy {
  if (raw === null || raw === undefined || raw === "") {
    return { ...DEFAULT_POLICY };
  }
  try {
    const parsed: StatsConfigParsed =
      typeof raw === "string" ? JSON.parse(raw) : (raw as StatsConfigParsed);
    const walletEnabled = parsed?.enabled !== false;
    return {
      walletEnabled,
      welcomeBonusAmount: walletEnabled ? Number(parsed?.welcomeBonus ?? 25) : 0,
    };
  } catch {
    return { ...DEFAULT_POLICY };
  }
}

// Reads the store's statsConfig and resolves the registration policy. Never
// throws — a database outage yields the documented defaults so account
// creation keeps working.
export async function getWalletRegistrationPolicy(): Promise<WalletRegistrationPolicy> {
  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { id: "store-config-default" },
      select: { statsConfig: true },
    });
    if (setting) {
      return parseWalletRegistrationConfig(setting.statsConfig);
    }
  } catch (error) {
    console.warn("[WalletPolicy] Failed to read store statsConfig:", error);
  }
  return { ...DEFAULT_POLICY };
}
