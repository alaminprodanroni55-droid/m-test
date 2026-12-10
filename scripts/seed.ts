// scripts/seed.ts
/**
 * Secure Database Seeder
 * Populates initial catalog, settings, size charts, blogs, and admin credentials.
 * Follows zero-plaintext terminal logging security guidelines.
 *
 * SECURITY (FIXED): The admin account is no longer seeded with a default
 * email/password (admin@maison.com / Admin123456!). ADMIN_EMAIL and
 * ADMIN_PASSWORD are now REQUIRED — the seeder throws and exits before
 * touching the database if they are missing or the password is too weak.
 * All other demo content (catalog, blogs, size charts, coupons, outlets)
 * still seeds normally, since none of that is a security-sensitive credential.
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import {
  DEMO_SIZE_CHARTS,
  DEMO_BLOGS,
  DEMO_PRODUCTS,
  DEMO_OUTLETS,
  DEMO_SHIPPING_ZONES,
  DEMO_REVIEWS,
  DEMO_QUESTIONS,
} from "../lib/demoData";

const prisma = new PrismaClient();

const MIN_PASSWORD_LENGTH = 8;

async function main() {
  console.log("\n============================================================");
  console.log("  STARTING DATABASE SEEDER");
  console.log("============================================================\n");

  const rawEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const rawPassword = process.env.ADMIN_PASSWORD?.trim();

  // Fail fast: no default admin credentials are provided anymore.
  if (!rawEmail) {
    throw new Error(
      "❌ ADMIN_EMAIL is not set. Add ADMIN_EMAIL to your .env file before running `npm run seed`."
    );
  }

  if (!rawPassword || rawPassword.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `❌ ADMIN_PASSWORD is missing or shorter than ${MIN_PASSWORD_LENGTH} characters. ` +
        "Add a strong ADMIN_PASSWORD to your .env file before running `npm run seed`."
    );
  }

  const adminEmail = rawEmail;
  const adminPassword = rawPassword;

  console.log("ℹ️ Custom administrator credentials loaded from environment.");

  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  // 1. Upsert Administrator Account
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      passwordHash: hashedPassword,
      role: "admin",
      status: "Active",
    },
    create: {
      email: adminEmail,
      name: "Atelier Administrator",
      passwordHash: hashedPassword,
      role: "admin",
      balance: 500.0,
      status: "Active",
    },
  });

  console.log(`✅ Administrator Account Prepared: ${adminUser.email}`);

  // 1b. Demo accounts exist only for public demo deployments. They are
  // created exclusively when DEMO_MODE=true, so a buyer production seed can
  // never ship a passwordless admin by accident. Passwords come from
  // DEMO_*_PASSWORD; when unset the seeder generates a random one (the
  // one-click demo login authenticates by role and never needs a password).
  const demoModeEnabled = process.env.DEMO_MODE === "true";

  if (!demoModeEnabled) {
    console.log("ℹ️ DEMO_MODE is not enabled — skipping demo account seeding.");
  } else {
    const demoAdminEmail = process.env.DEMO_ADMIN_EMAIL?.trim() || "admin@maison-demo.com";
    const demoCustomerEmail = process.env.DEMO_CUSTOMER_EMAIL?.trim() || "customer@maison-demo.com";

    if (demoAdminEmail.toLowerCase() === rawEmail) {
      throw new Error(
        "❌ DEMO_ADMIN_EMAIL must differ from ADMIN_EMAIL. The passwordless demo login must never resolve to the real administrator account."
      );
    }

    const randomPassword = () => randomBytes(16).toString("base64url");
    const demoAdminPassword = process.env.DEMO_ADMIN_PASSWORD?.trim() || randomPassword();
    const demoCustomerPassword = process.env.DEMO_CUSTOMER_PASSWORD?.trim() || randomPassword();

    if (demoAdminPassword.length < MIN_PASSWORD_LENGTH || demoCustomerPassword.length < MIN_PASSWORD_LENGTH) {
      throw new Error(
        `❌ DEMO_ADMIN_PASSWORD / DEMO_CUSTOMER_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters.`
      );
    }

    const demoAdmin = await prisma.user.upsert({
      where: { email: demoAdminEmail },
      update: {
        passwordHash: await bcrypt.hash(demoAdminPassword, 10),
        role: "admin",
        status: "Active",
      },
      create: {
        email: demoAdminEmail,
        name: "Demo Administrator",
        passwordHash: await bcrypt.hash(demoAdminPassword, 10),
        role: "admin",
        balance: 150.0,
        status: "Active",
      },
    });
    console.log(`✅ Demo Admin Account Prepared: ${demoAdmin.email}`);

    const demoCustomer = await prisma.user.upsert({
      where: { email: demoCustomerEmail },
      update: {
        passwordHash: await bcrypt.hash(demoCustomerPassword, 10),
        role: "user",
        status: "Active",
      },
      create: {
        email: demoCustomerEmail,
        name: "Demo Customer",
        passwordHash: await bcrypt.hash(demoCustomerPassword, 10),
        role: "user",
        balance: 150.0,
        status: "Active",
      },
    });
    console.log(`✅ Demo Customer Account Prepared: ${demoCustomer.email}`);
  }

  // 2. Upsert Store Default Settings
  await prisma.storeSetting.upsert({
    where: { id: "store-config-default" },
    update: {},
    create: {
      id: "store-config-default",
      storeName: "Maison",
      supportEmail: "support@maison.com",
      contactPhone: "+1 (555) 019-0000",
      whatsappNumber: "+880 1700-000000",
      storeAddress: "123 Luxury Ave, Suite 100, New York, NY 10001",
      currencySymbol: "$",
      newsletterCouponCode: "WELCOME10",
      bankName: "Maison Commercial Bank PLC",
      bankAccName: "Maison Luxury Holdings Ltd",
      bankAccNumber: "XXXX-XXXX-XXXX-0000",
      bankRoutingSwift: "SWIFTXXXX (Routing: 000000000)",
      bankInstructions: "Please initiate wire transfer to the account above and upload the deposit slip.",
    },
  });
  console.log("✅ Store settings seeded.");

  // 3. Size Charts
  for (const chart of DEMO_SIZE_CHARTS) {
    await prisma.sizeChartTemplate.upsert({
      where: { id: chart.id },
      update: chart,
      create: chart,
    });
  }
  console.log(`✅ Sizing templates seeded (${DEMO_SIZE_CHARTS.length} records).`);

  // 4. Blog Posts — demo dates are editorial display strings ("June 24, 2026");
  // BlogPost.date is a Prisma DateTime, so convert before upserting.
  for (const blog of DEMO_BLOGS) {
    const { date, ...blogData } = blog;
    const blogDate = new Date(date);
    await prisma.blogPost.upsert({
      where: { id: blog.id },
      update: { ...blogData, date: blogDate },
      create: { ...blogData, date: blogDate },
    });
  }
  console.log(`✅ Journal articles seeded (${DEMO_BLOGS.length} records).`);

  // 5. Products Catalog
  for (const prod of DEMO_PRODUCTS) {
    await prisma.product.upsert({
      where: { id: prod.id },
      update: prod as any,
      create: prod as any,
    });
  }
  console.log(`✅ Catalog products seeded (${DEMO_PRODUCTS.length} records).`);

  // 6. Promotional Coupons
  const defaultCoupons = [
    { code: "WELCOME10", discountType: "percentage", value: 10, minSubtotal: 0 },
    { code: "BLACKFRIDAY20", discountType: "percentage", value: 20, minSubtotal: 100 },
  ];

  for (const coupon of defaultCoupons) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      update: {},
      create: coupon,
    });
  }
  console.log("✅ Promotional coupons seeded.");

  // 7. Store Outlets
  for (const outlet of DEMO_OUTLETS) {
    const existing = await prisma.storeOutlet.findFirst({ where: { name: outlet.name } });
    if (!existing) {
      await prisma.storeOutlet.create({ data: outlet });
    }
  }
  // 8. Shipping Zones
  for (const zone of DEMO_SHIPPING_ZONES) {
    await prisma.shippingZone.upsert({
      where: { id: zone.id },
      update: zone,
      create: zone,
    });
  }
  console.log(`✅ Shipping zones seeded (${DEMO_SHIPPING_ZONES.length} records).`);
  console.log(`✅ Outlets seeded (${DEMO_OUTLETS.length} records).`);

  // 9. Clean up and Seed Customer Reviews
  await prisma.review.deleteMany({});
  for (const rev of DEMO_REVIEWS) {
    await prisma.review.create({
      data: {
        productId: rev.productId,
        author: rev.author,
        avatar: rev.avatar || null,
        rating: rev.rating,
        title: rev.title,
        content: rev.content,
        verified: rev.verified,
        helpfulCount: rev.helpfulCount,
        response: rev.response || null,
        date: rev.date,
      },
    });
  }
  console.log(`✅ Customer reviews seeded (${DEMO_REVIEWS.length} records).`);

  // 10. Clean up and Seed Q&A Discussions
  await prisma.answer.deleteMany({});
  await prisma.question.deleteMany({});
  for (const q of DEMO_QUESTIONS) {
    const createdQuestion = await prisma.question.create({
      data: {
        productId: q.productId,
        author: q.author,
        avatar: q.avatar || null,
        content: q.content,
        helpfulCount: q.helpfulCount,
        date: q.date,
      },
    });

    if (q.answers && q.answers.length > 0) {
      for (const ans of q.answers) {
        await prisma.answer.create({
          data: {
            questionId: createdQuestion.id,
            author: ans.author,
            avatar: ans.avatar || null,
            role: ans.role,
            content: ans.content,
            helpfulCount: ans.helpfulCount,
            date: ans.date,
          },
        });
      }
    }
  }
  console.log(`✅ Product Q&A discussions seeded (${DEMO_QUESTIONS.length} records).`);

  // [FIX] Advance PostgreSQL Product auto-increment sequence to prevent P2002 collision
  try {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"Product"', 'id'), coalesce((SELECT MAX(id) + 1 FROM "Product"), 1), false);`
    );
    console.log("✅ PostgreSQL Product primary key auto-increment sequence synchronized.");
  } catch (seqError) {
    console.warn("ℹ️ Sequence update notice (non-fatal):", seqError);
  }

  // 🔒 Zero-Plaintext Terminal Output (Phase 1.2 Compliance)
  console.log("\n============================================================");
  console.log("  DATABASE SEEDING COMPLETE");
  console.log("============================================================\n");
  console.log(`  Login Portal : http://localhost:3000/account`);
  console.log(`  Admin Email  : ${adminEmail}`);
  console.log(`  Password     : (as configured in your .env — never logged in plaintext)`);
  console.log("============================================================\n");
}

main()
  .catch((e) => {
    console.error("❌ Critical Seeding Error:", e.message || e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
