// lib/auth.ts
// Configures NextAuth.js for the application, supporting both Google OAuth
// and credentials-based authentication. Integrates with Prisma for user
// management, includes role-based access control, and handles account
// suspension checks during login and sign-in attempts.

import type { NextAuthOptions } from "next-auth";
import type { AdapterUser } from "next-auth/adapters";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { verifyPassword } from "@/lib/password";
import { rateLimitByIdentifier } from "@/lib/rate-limit";
import { getWalletRegistrationPolicy } from "@/lib/wallet-policy";
import { DEMO_MODE_ENABLED } from "@/lib/demo-guard";
import { getGoogleAuthConfig } from "@/lib/secure-settings";

// Short-TTL cache so session reads do not hit the database on every request,
// while role/status changes still propagate within seconds.
const AUTH_USER_CACHE_TTL_MS = 30_000;
const authUserCache = new Map<
  string,
  { data: { role: string | null; status: string; image: string | null; sessionVersion: number }; expiresAt: number }
>();

async function getCachedAuthUser(id: string) {
  const cached = authUserCache.get(id);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  const user = await prisma.user.findUnique({
    where: { id },
    select: { role: true, status: true, image: true, sessionVersion: true },
  });
  if (!user) return null;
  const entry = { data: user, expiresAt: Date.now() + AUTH_USER_CACHE_TTL_MS };
  authUserCache.set(id, entry);
  return entry.data;
}

// Demo-mode convenience provider. Only registered when DEMO_MODE=true so
// production deployments have no way to sign in without real credentials.
// Resolves the seeded demo account for the requested role server-side; the
// credentials never reach the browser.
export const DEMO_ENABLED = DEMO_MODE_ENABLED;

const DEMO_PROVIDER = CredentialsProvider({
  id: "demo",
  name: "Demo Access",
  credentials: {
    role: { label: "Demo Role", type: "text" },
  },
  async authorize(credentials) {
    if (!DEMO_ENABLED) return null;

    const requested = credentials?.role === "admin" ? "admin" : "customer";
    const email =
      requested === "admin"
        ? process.env.DEMO_ADMIN_EMAIL?.trim() || "admin@maison-demo.com"
        : process.env.DEMO_CUSTOMER_EMAIL?.trim() || "customer@maison-demo.com";

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.status === "Suspended") return null;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      role: user.role || "user",
      status: user.status,
    };
  },
});

// Provider list shared by the static authOptions (session reads) and the
// dynamic auth route handler (getAuthOptions). The Google OAuth provider is
// only registered when both credentials are present, so an unconfigured
// deployment never exposes a broken "Continue with Google" flow. Google
// credentials resolved from the admin panel database take precedence over
// the environment variables (see lib/secure-settings.ts).
function buildProviders(google?: { clientId: string; clientSecret: string }) {
  const providers: NextAuthOptions["providers"] = [
    // Credentials provider for email/password login with strict validation.
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("MISSING_CREDENTIALS");
        }

        const cleanEmail = credentials.email.trim().toLowerCase();

        // Per-account throttle: the middleware already caps attempts per IP,
        // so an attacker rotating IPs cannot brute-force a single account.
        // Every authorize call consumes one token (10 per 15 minutes).
        const throttle = await rateLimitByIdentifier("loginEmail", cleanEmail);
        if (!throttle.success) {
          throw new Error("LOGIN_THROTTLED");
        }

        // Look up the user by email in the database.
        const user = await prisma.user.findUnique({
          where: { email: cleanEmail },
        });

        if (!user || !user.passwordHash) {
          throw new Error("INVALID_CREDENTIALS");
        }

        // Verify the provided password against the stored hash.
        const isValid = await verifyPassword(credentials.password, user.passwordHash);
        if (!isValid) {
          throw new Error("INVALID_CREDENTIALS");
        }

        // Block login attempts for suspended accounts.
        if (user.status === "Suspended") {
          throw new Error("ACCOUNT_SUSPENDED");
        }

        // Return the user object for session creation.
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role || "user",
          status: user.status,
        };
      },
    }),
  ];

  if (google?.clientId && google?.clientSecret) {
    providers.unshift(GoogleProvider({ clientId: google.clientId, clientSecret: google.clientSecret }));
  }

  if (DEMO_ENABLED) {
    providers.push(DEMO_PROVIDER);
  }

  return providers;
}

// Resolves the Google OAuth credentials from the admin panel database (with
// the environment variables as fallback) and returns the NextAuth options the
// auth route handler should use for this request.
export async function getAuthOptions(): Promise<NextAuthOptions> {
  const google = await getGoogleAuthConfig();
  return { ...authOptions, providers: buildProviders({ clientId: google.clientId, clientSecret: google.clientSecret }) };
}

export const authOptions: NextAuthOptions = {
  // Prisma adapter for storing users, sessions, and OAuth accounts. The
  // createUser override applies the same admin-configured welcome bonus the
  // email registration API grants — without it, OAuth sign-ups silently
  // fell back to the schema's unrelated `balance` default (150).
  adapter: {
    ...(PrismaAdapter(prisma) as NextAuthOptions["adapter"]),
    async createUser(data: AdapterUser) {
      const policy = await getWalletRegistrationPolicy();
      const user = await prisma.user.create({
        data: {
          ...data,
          balance: policy.walletEnabled ? policy.welcomeBonusAmount : 0,
          role: "user",
          status: "Active",
        },
      });
      return user as unknown as AdapterUser;
    },
  },

  providers: buildProviders({
    clientId: process.env.GOOGLE_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
  }),

  session: {
    strategy: "jwt", // Uses JWT tokens for session management.
  },

  callbacks: {
    // Validates that the user's account is not suspended before allowing sign-in.
    async signIn({ user }) {
      if (user.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email },
        });
        if (dbUser && dbUser.status === "Suspended") {
          return false;
        }
      }
      return true;
    },

    // Enhances the JWT token with user ID, role, and image from the user object.
    // Also handles token updates when the session is refreshed.
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = user.role || "user";
        token.picture = user.image;
        // Snapshot the account's session version at sign-in. A password
        // change bumps the stored version, and the mismatch below invalidates
        // every session issued before it.
        const signedIn = await prisma.user.findUnique({
          where: { id: user.id },
          select: { sessionVersion: true },
        });
        token.sessionVersion = signedIn?.sessionVersion ?? 0;
      }
      if (trigger === "update" && session?.image) {
        token.picture = session.image;
      }
      // Every session read re-runs this callback: a version mismatch means
      // the password changed after this session was issued — mark it revoked
      // so the session callback and the middleware both refuse it.
      if (typeof token.id === "string" && typeof token.sessionVersion === "number") {
        const live = await getCachedAuthUser(token.id);
        if (live && live.sessionVersion !== token.sessionVersion) {
          token.sessionRevoked = true;
        }
      }
      return token;
    },

    // Populates the session object with user data from the JWT token.
    // Role, status and image are refreshed from the database (through a short
    // TTL cache) so demoted or suspended accounts lose access without waiting
    // for the JWT to expire, while authenticated requests skip a DB round
    // trip on every session read.
    async session({ session, token }) {
      if (token.sessionRevoked) {
        // Empty session: API guards see no user id, and the storefront
        // client detects the shape and forces a clean sign-out.
        return {} as typeof session;
      }
      if (session.user) {
        session.user.id = token.id;

        const dbUser = await getCachedAuthUser(String(token.id));
        if (dbUser) {
          session.user.role = dbUser.role || "user";
          session.user.status = dbUser.status;
          session.user.image = dbUser.image || token.picture;
        } else {
          session.user.role = token.role;
          session.user.image = token.picture;
        }
      }
      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,

  // Branded error page for failed sign-ins (OAuth failures, unlinked
  // accounts) instead of NextAuth's unstyled default.
  pages: {
    error: "/auth/error",
  },
};
