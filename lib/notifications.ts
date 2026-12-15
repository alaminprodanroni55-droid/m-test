import type { Product } from "@/types/ecommerce";
// lib/notifications.ts
// Provides a transactional email and real-time push notification engine.
// Handles customer order confirmation invoices, shipping status updates, back-in-stock alerts,
// and administrative Telegram alerts for new orders, inquiries, and customer questions.
// Fully white-labeled to dynamically resolve the store name and contact details from database settings.

import { Resend } from "resend";
import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";
import { parseOrderDetails } from "@/lib/orderParser";
import { getEmailDeliveryConfig, getTelegramConfig } from "@/lib/secure-settings";
import { createEmailStringResolver, type EmailStringResolver } from "@/lib/emailI18n";

interface DispatchEmailArgs {
  to: string;
  subject: string;
  html: string;
  fromName: string;
  fromAddress: string;
}

// Sends one transactional email through whichever delivery provider the
// admin configured (Resend API or generic SMTP), falling back to the
// environment variables when the database has no email settings yet.
export async function dispatchEmail({ to, subject, html, fromName, fromAddress }: DispatchEmailArgs): Promise<void> {
  const config = await getEmailDeliveryConfig();

  if (config.provider === "smtp" && config.smtpHost) {
    const transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpSecure,
      auth: config.smtpUser ? { user: config.smtpUser, pass: config.smtpPassword } : undefined,
    });
    await transporter.sendMail({
      from: fromAddress ? `${fromName} <${fromAddress}>` : fromName,
      to,
      subject,
      html,
    });
    return;
  }

  if (config.provider === "resend" && config.resendApiKey) {
    const resend = new Resend(config.resendApiKey);
    await resend.emails.send({
      from: fromAddress ? `${fromName} <${fromAddress}>` : `${fromName} <onboarding@resend.dev>`,
      to,
      subject,
      html,
    });
  }
}

interface OrderPayload {
  id: string;
  patronName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postcode: string;
  total: number;
  items: string;
  discountAmount?: number | null;
  shippingCost?: number | null;
  taxCost?: number | null;
  couponCode?: string | null;
}

// Retrieves store metadata dynamically from the database with safe, brand-neutral fallbacks.
// Also carries the admin-managed UI string overrides so email copy resolves
// through the "email" section of the UI Strings tab.
async function getStoreMeta(): Promise<{
  storeName: string;
  currency: string;
  storeLogoUrl: string;
  supportEmail: string;
  storeAddress: string;
  contactPhone: string;
  uiStringOverrides: unknown;
  es: EmailStringResolver;
}> {
  const fallbacks = {
    storeName: "Store",
    currency: "$",
    storeLogoUrl: "",
    supportEmail: "support@example.com",
    storeAddress: "123 Boutique Street",
    contactPhone: "+1 (555) 019-0000",
  };
  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { id: "store-config-default" },
    });
    const uiStringOverrides = setting?.uiStringOverrides ?? null;
    return {
      ...fallbacks,
      storeName: setting?.storeName || fallbacks.storeName,
      currency: setting?.currencySymbol || fallbacks.currency,
      storeLogoUrl: setting?.storeLogoUrl || fallbacks.storeLogoUrl,
      supportEmail: setting?.supportEmail || fallbacks.supportEmail,
      storeAddress: setting?.storeAddress || fallbacks.storeAddress,
      contactPhone: setting?.contactPhone || fallbacks.contactPhone,
      uiStringOverrides,
      es: createEmailStringResolver(uiStringOverrides),
    };
  } catch {
    return {
      ...fallbacks,
      uiStringOverrides: null,
      es: createEmailStringResolver(null),
    };
  }
}

/**
 * Sends a structured HTML order invoice email with a financial breakdown.
 */
export async function sendCustomerOrderEmail(order: OrderPayload): Promise<void> {
  if ((await getEmailDeliveryConfig()).provider === "none") return;

  try {
    const meta = await getStoreMeta();

    // Fetch catalog products and matching database order for precise calculation breakdown
    const [allDbProducts, dbOrder] = await Promise.all([
      prisma.product.findMany().catch(() => []),
      prisma.order.findUnique({ where: { id: order.id } }).catch(() => null),
    ]);

    const { parsedList, paymentMethodName, advancePaid, trxInfo } = parseOrderDetails(
      order.items,
      allDbProducts as unknown as Product[]
    );

    const orderDate = new Date().toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    // Generate responsive HTML line item rows
    const tableRowsHtml = parsedList.map((item, idx) => `
      <tr style="border-bottom: 1px solid #f1f5f9;">
        <td style="padding: 10px 4px; text-align: center; color: #94a3b8; font-size: 10px; font-family: monospace;">
          ${idx + 1}
        </td>
        <td style="padding: 10px 6px;">
          <div style="font-weight: bold; color: #1e293b; font-size: 11px; line-height: 1.3;">${item.title}</div>
          <div style="font-size: 9.5px; color: #64748b; margin-top: 2px; text-transform: uppercase;">
            ${item.variant} ${item.size && item.size !== "Standard" ? `&bull; ${item.size}` : ""}
            ${item.isFreeGift ? `<span style="background-color: #dcfce7; color: #15803d; font-size: 8.5px; padding: 1px 4px; border-radius: 4px; font-weight: bold;">${meta.es("email.order.giftBadge", "🎁 GIFT")}</span>` : ""}
          </div>
        </td>
        <td style="padding: 10px 4px; text-align: center; color: #475569; font-size: 11px; font-family: monospace; font-weight: bold;">
          ${item.quantity}
        </td>
        <td style="padding: 10px 6px; text-align: right; color: #475569; font-size: 11px; font-family: monospace;">
          ${item.isFreeGift ? `${meta.currency}0` : `${meta.currency}${item.price.toLocaleString()}`}
        </td>
        <td style="padding: 10px 6px; text-align: right; color: #0f172a; font-size: 11px; font-family: monospace; font-weight: bold;">
          ${item.isFreeGift ? meta.es("email.order.free", "FREE") : `${meta.currency}${(item.price * item.quantity).toLocaleString()}`}
        </td>
      </tr>
    `).join("");

    // Calculate subtotal and verified cost elements
    const grossSubtotal = parsedList.reduce((sum, it) => sum + it.price * it.quantity, 0);

    const shippingCost = typeof dbOrder?.shippingCost === "number"
      ? dbOrder.shippingCost
      : (typeof order.shippingCost === "number" ? order.shippingCost : (grossSubtotal >= 150 ? 0 : 0));

    const taxCost = typeof dbOrder?.taxCost === "number"
      ? dbOrder.taxCost
      : (typeof order.taxCost === "number" ? order.taxCost : 0);

    const discountAmount = typeof dbOrder?.discountAmount === "number"
      ? dbOrder.discountAmount
      : (typeof order.discountAmount === "number" ? order.discountAmount : 0);

    const couponCode = dbOrder?.couponCode || order.couponCode || null;
    const finalTotal = dbOrder?.total || order.total || (grossSubtotal - discountAmount + shippingCost + taxCost);

    const htmlInvoice = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${meta.es("email.order.invoiceTitle", "Invoice #{id}", { id: order.id })}</title>
        <style>
          @media only screen and (max-width: 480px) {
            .mobile-stack {
              display: block !important;
              width: 100% !important;
              box-sizing: border-box !important;
            }
            .mobile-header-right {
              text-align: left !important;
              margin-top: 14px !important;
              padding-top: 10px !important;
              border-top: 1px dashed rgba(255,255,255,0.15) !important;
            }
            .mobile-padding {
              padding: 16px 14px !important;
            }
            .mobile-shipped-box {
              border-left: none !important;
              border-top: 1px solid #e2e8f0 !important;
              padding-left: 0 !important;
              padding-top: 14px !important;
              margin-top: 14px !important;
            }
            .mobile-text-lg {
              font-size: 16px !important;
            }
          }
        </style>
      </head>
      <body style="background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 16px 6px;">
        <div style="max-width: 580px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 25px rgba(0,0,0,0.06);">
          
          <!-- Header Section -->
          <div class="mobile-padding" style="background-color: #0f172a; padding: 22px 26px; border-bottom: 3px solid #C5A880;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td class="mobile-stack" style="vertical-align: top; width: 55%;">
                  ${meta.storeLogoUrl 
                    ? `<img src="${meta.storeLogoUrl}" alt="${meta.storeName}" style="max-height: 34px; max-width: 140px; object-fit: contain; display: block;" />` 
                    : `<h1 style="color: #ffffff; font-size: 18px; margin: 0; text-transform: uppercase; letter-spacing: 2px; font-weight: bold;">${meta.storeName}</h1>`
                  }
                  <p style="color: #94a3b8; font-size: 10.5px; margin: 6px 0 0 0; line-height: 1.4;">${meta.storeAddress}</p>
                </td>
                
                <td class="mobile-stack mobile-header-right" style="vertical-align: top; width: 45%; text-align: right;">
                  <span style="background-color: rgba(197,168,128,0.2); color: #C5A880; font-size: 9px; font-weight: bold; text-transform: uppercase; letter-spacing: 1.5px; padding: 3px 8px; border-radius: 4px; border: 1px solid rgba(197,168,128,0.4); display: inline-block;">
                    ${meta.es("email.order.invoiceBadge", "ORDER INVOICE")}
                  </span>
                  <div style="color: #f8fafc; font-size: 12.5px; font-family: monospace; font-weight: bold; margin-top: 6px;">#${order.id}</div>
                  <div style="color: #94a3b8; font-size: 10px; margin-top: 2px;">${orderDate}</div>
                </td>
              </tr>
            </table>
          </div>

          <!-- Customer & Delivery Address -->
          <div class="mobile-padding" style="padding: 18px 26px; background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td class="mobile-stack" style="width: 50%; vertical-align: top; padding-right: 10px;">
                  <span style="font-size: 8.5px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; color: #64748b; display: block; margin-bottom: 4px;">${meta.es("email.order.billedTo", "BILLED TO:")}</span>
                  <div style="font-size: 12.5px; font-weight: bold; color: #0f172a;">${order.patronName}</div>
                  <div style="font-size: 11px; color: #475569; margin-top: 2px; word-break: break-all;">${order.email}</div>
                  <div style="font-size: 11px; color: #C5A880; font-family: monospace; font-weight: bold; margin-top: 2px;">📞 ${order.phone}</div>
                </td>
                
                <td class="mobile-stack mobile-shipped-box" style="width: 50%; vertical-align: top; padding-left: 10px; border-left: 1px solid #e2e8f0;">
                  <span style="font-size: 8.5px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; color: #64748b; display: block; margin-bottom: 4px;">${meta.es("email.order.shippedTo", "SHIPPED TO:")}</span>
                  <div style="font-size: 12.5px; font-weight: bold; color: #0f172a;">${order.patronName}</div>
                  <div style="font-size: 11px; color: #475569; line-height: 1.4; margin-top: 2px;">
                    ${order.address}, ${order.city} ${order.postcode ? `(${order.postcode})` : ""}
                  </div>
                </td>
              </tr>
            </table>
          </div>

          <!-- Itemized Table -->
          <div class="mobile-padding" style="padding: 16px 20px;">
            <table style="width: 100%; border-collapse: collapse; text-align: left;">
              <thead>
                <tr style="background-color: #f1f5f9; border-bottom: 2px solid #cbd5e1; font-size: 9px; text-transform: uppercase; color: #475569; letter-spacing: 0.5px;">
                  <th style="padding: 8px 4px; width: 20px; text-align: center;">#</th>
                  <th style="padding: 8px 6px;">${meta.es("email.order.itemDescription", "ITEM DESCRIPTION")}</th>
                  <th style="padding: 8px 4px; width: 30px; text-align: center;">${meta.es("email.order.qty", "QTY")}</th>
                  <th style="padding: 8px 6px; width: 65px; text-align: right;">${meta.es("email.order.price", "PRICE")}</th>
                  <th style="padding: 8px 6px; width: 75px; text-align: right;">${meta.es("email.order.total", "TOTAL")}</th>
                </tr>
              </thead>
              <tbody>
                ${tableRowsHtml}
              </tbody>
            </table>
          </div>

          <!-- Financial Breakdown -->
          <div class="mobile-padding" style="padding: 14px 24px; border-top: 1px solid #e2e8f0; background-color: #ffffff;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td class="mobile-stack" style="width: 48%; vertical-align: top; padding-right: 10px; margin-bottom: 12px;">
                  <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px; font-size: 10.5px;">
                    <span style="font-size: 8px; font-weight: bold; text-transform: uppercase; color: #64748b; display: block; margin-bottom: 2px; letter-spacing: 0.5px;">${meta.es("email.order.paymentMethod", "PAYMENT METHOD:")}</span>
                    <strong style="color: #0f172a; font-size: 11px;">${paymentMethodName}</strong>
                    ${trxInfo ? `<div style="color: #C5A880; font-family: monospace; font-size: 9.5px; margin-top: 2px; font-weight: bold;">${meta.es("email.order.trxId", "TrxID:")} ${trxInfo}</div>` : ""}
                  </div>
                </td>
                
                <td class="mobile-stack" style="width: 52%; vertical-align: top;">
                  <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
                    <tr>
                      <td style="padding: 3px 0; color: #64748b;">${meta.es("email.order.subtotal", "Subtotal:")}</td>
                      <td style="padding: 3px 0; text-align: right; font-family: monospace; color: #1e293b; font-weight: bold;">
                        ${meta.currency}${grossSubtotal.toLocaleString()}
                      </td>
                    </tr>

                    ${discountAmount > 0 ? `
                      <tr>
                        <td style="padding: 3px 0; color: #16a34a; font-weight: bold;">
                          ${meta.es("email.order.discount", "Discount")}${couponCode ? ` (${couponCode})` : ""}:
                        </td>
                        <td style="padding: 3px 0; text-align: right; font-family: monospace; color: #16a34a; font-weight: bold;">
                          -${meta.currency}${discountAmount.toLocaleString()}
                        </td>
                      </tr>
                    ` : ""}

                    <tr>
                      <td style="padding: 3px 0; color: #64748b;">${meta.es("email.order.deliveryCharge", "Delivery Charge:")}</td>
                      <td style="padding: 3px 0; text-align: right; font-family: monospace; color: #1e293b; font-weight: bold;">
                        ${shippingCost === 0 ? `<span style="color: #16a34a; font-weight: bold;">${meta.es("email.order.free", "FREE")}</span>` : `+${meta.currency}${shippingCost.toLocaleString()}`}
                      </td>
                    </tr>

                    ${taxCost > 0 ? `
                      <tr>
                        <td style="padding: 3px 0; color: #64748b;">${meta.es("email.order.vatTax", "VAT / Tax:")}</td>
                        <td style="padding: 3px 0; text-align: right; font-family: monospace; color: #1e293b; font-weight: bold;">
                          +${meta.currency}${taxCost.toLocaleString()}
                        </td>
                      </tr>
                    ` : ""}

                    ${advancePaid > 0 ? `
                      <tr>
                        <td style="padding: 3px 0; color: #15803d; font-weight: bold;">${meta.es("email.order.advancePaid", "Advance Paid:")}</td>
                        <td style="padding: 3px 0; text-align: right; font-family: monospace; color: #15803d; font-weight: bold;">
                          -${meta.currency}${advancePaid.toLocaleString()}
                        </td>
                      </tr>
                    ` : ""}

                    <tr style="border-top: 2px solid #0f172a;">
                      <td style="padding: 6px 0 0 0; font-size: 12px; font-weight: bold; color: #0f172a; text-transform: uppercase;">
                        ${meta.es("email.order.totalPayable", "Total Payable:")}
                      </td>
                      <td class="mobile-text-lg" style="padding: 6px 0 0 0; text-align: right; font-family: monospace; font-size: 16px; font-weight: bold; color: #C5A880;">
                        ${meta.currency}${finalTotal.toLocaleString()}
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </div>

          <!-- Footer Notice -->
          <div class="mobile-padding" style="background-color: #f8fafc; padding: 14px 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 10px; color: #64748b;">
            <p style="margin: 0 0 3px 0; font-weight: bold; color: #1e293b;">${meta.es("email.order.footerThanks", "Thank you for shopping with {store}!", { store: meta.storeName })}</p>
            <p style="margin: 0; font-size: 9.5px; line-height: 1.4;">
              ${meta.es("email.order.footerContact", "For inquiries, contact:")} <a href="mailto:${meta.supportEmail}" style="color: #C5A880; text-decoration: none; font-weight: bold;">${meta.supportEmail}</a> &bull; ${meta.contactPhone}
            </p>
          </div>

        </div>
      </body>
      </html>
    `;

    await dispatchEmail({
      to: order.email,
      subject: meta.es("email.order.subject", "Order Confirmed #{id} | {store}", { id: order.id, store: meta.storeName }),
      html: htmlInvoice,
      fromName: meta.storeName,
      fromAddress: (await getEmailDeliveryConfig()).fromAddress,
    });
  } catch (error) {
    console.error("Transactional email dispatch failed:", error);
  }
}

/**
 * Sends a real-time Telegram push notification to the administrator for new orders.
 */
export async function sendAdminTelegramAlert(order: OrderPayload): Promise<void> {
  const { botToken, chatId } = await getTelegramConfig();
  if (!botToken || !chatId) return;

  try {
    const meta = await getStoreMeta();

    const telegramMsg =
      `🛍️ *NEW ${meta.storeName.toUpperCase()} ORDER!*\n` +
      `-------------------------------------\n\n` +
      `📋 *Order ID:* #${order.id}\n` +
      `👤 *Customer:* ${order.patronName}\n` +
      `📞 *Phone:* ${order.phone}\n` +
      `📧 *Email:* ${order.email}\n` +
      `📍 *Destination:* ${order.address}, ${order.city} (${order.postcode})\n\n` +
      `📦 *Items Detail:*\n${order.items}\n\n` +
      `💵 *Total Amount:* *${meta.currency} ${order.total.toLocaleString()}*\n\n` +
      `👉 _Check admin dashboard to process shipment._`;

    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: telegramMsg,
        parse_mode: "Markdown",
      }),
    });
  } catch (error) {
    console.error("Telegram admin alert dispatch failed:", error);
  }
}

/**
 * Sends an email notification when an order status changes.
 */
export async function sendOrderStatusUpdateEmail(
  email: string,
  patronName: string,
  orderId: string,
  newStatus: string
): Promise<void> {
  if ((await getEmailDeliveryConfig()).provider === "none") return;

  try {
    const meta = await getStoreMeta();

    const statusColors: Record<string, string> = {
      Processing: "#f59e0b",
      Shipped: "#3b82f6",
      Delivered: "#10b981",
      Ordered: "#c5a880",
    };

    const color = statusColors[newStatus] || "#c5a880";

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #ffffff; color: #1e293b; padding: 25px 15px; border-radius: 16px; max-width: 520px; margin: 0 auto; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0,0,0,0.04);">
        <h1 style="color: #0f172a; letter-spacing: 2px; text-transform: uppercase; font-size: 16px; text-align: center; margin-top: 0;">${meta.storeName}</h1>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 15px 0;" />
        
        <h2 style="font-size: 14px; color: #0f172a; font-weight: bold; text-align: center; margin-bottom: 6px;">${meta.es("email.status.heading", "Order #{id} Status Updated", { id: orderId })}</h2>
        <p style="font-size: 11.5px; color: #64748b; line-height: 1.5; text-align: center; margin-top: 0;">${meta.es("email.status.greeting", "Dear {name}, your shipment status has been updated in our system.", { name: patronName })}</p>

        <div style="background-color: #f8fafc; padding: 16px; border-radius: 12px; margin: 20px 0; text-align: center; border: 1px solid #e2e8f0;">
          <span style="font-size: 8.5px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; display: block; margin-bottom: 4px; font-weight: bold;">${meta.es("email.status.label", "SHIPMENT STATUS:")}</span>
          <span style="font-size: 16px; font-weight: bold; color: ${color}; text-transform: uppercase; letter-spacing: 1px;">${newStatus}</span>
        </div>

        <p style="font-size: 10.5px; color: #64748b; text-align: center; margin: 15px 0 0 0; line-height: 1.4;">
          ${meta.es("email.status.trackHint", "Track your live delivery status anytime by logging into your member account.")}
        </p>
      </div>
    `;

    await dispatchEmail({
      to: email,
      subject: meta.es("email.status.subject", "Order #{id} Status: {status} | {store}", { id: orderId, status: newStatus, store: meta.storeName }),
      html: htmlContent,
      fromName: meta.storeName,
      fromAddress: (await getEmailDeliveryConfig()).fromAddress,
    });
  } catch (error) {
    console.error("Status update email dispatch failed:", error);
  }
}

/**
 * Escapes a plain-text value for safe interpolation into an HTML email body.
 * Waitlist variant/size values are customer-supplied, so they must never be
 * interpolated raw.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Sends a back-in-stock alert email when a previously out-of-stock item is
 * restocked. Returns whether the email was actually dispatched, so callers can
 * only mark a waitlist entry "Notified" after a real send. Returns false when
 * email delivery is not configured or the dispatch fails.
 */
export async function sendBackInStockEmail(
  email: string,
  productTitle: string,
  productId: number,
  productImage: string,
  variant?: string,
  size?: string
): Promise<boolean> {
  if ((await getEmailDeliveryConfig()).provider === "none") return false;

  try {
    const meta = await getStoreMeta();
    const origin = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const productUrl = `${origin}/product/${productId}`;

    const safeTitle = escapeHtml(productTitle);
    const safeVariant = variant ? escapeHtml(variant) : "";
    const safeSize = size ? escapeHtml(size) : "";

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #ffffff; color: #1e293b; padding: 25px 15px; border-radius: 16px; max-width: 520px; margin: 0 auto; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0,0,0,0.04);">
        <h1 style="color: #0f172a; letter-spacing: 2px; text-transform: uppercase; font-size: 16px; text-align: center; margin-top: 0;">${meta.storeName}</h1>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 15px 0;" />

        <h2 style="font-size: 14px; color: #0f172a; text-align: center; font-weight: bold; margin-bottom: 6px;">${meta.es("email.backInStock.heading", "Back in Stock Notification")}</h2>
        <p style="font-size: 11.5px; color: #64748b; line-height: 1.5; text-align: center; margin-top: 0;">
          ${meta.es("email.backInStock.body", "The item you requested on our waitlist is now back in stock!")}
        </p>

        <div style="background-color: #f8fafc; padding: 16px; border-radius: 12px; margin: 20px 0; text-align: center; border: 1px solid #e2e8f0;">
          <img src="${productImage}" alt="${safeTitle}" style="width: 120px; height: 140px; object-fit: cover; border-radius: 8px; margin-bottom: 10px;" />
          <h3 style="color: #0f172a; font-size: 13px; margin: 4px 0;">${safeTitle}</h3>
          ${safeVariant || safeSize ? `<p style="color: #C5A880; font-size: 10.5px; margin: 3px 0; font-weight: bold;">${safeVariant} ${safeSize ? '· ' + meta.es("email.backInStock.sizePrefix", "Size") + ' ' + safeSize : ''}</p>` : ''}
        </div>

        <div style="text-align: center; margin-top: 20px;">
          <a href="${productUrl}" style="background-color: #C5A880; color: #000000; padding: 10px 24px; text-decoration: none; font-weight: bold; font-size: 10px; text-transform: uppercase; letter-spacing: 1.5px; border-radius: 8px; display: inline-block;">
            ${meta.es("email.backInStock.cta", "Order Now ➔")}
          </a>
        </div>
      </div>
    `;

    await dispatchEmail({
      to: email,
      subject: meta.es("email.backInStock.subject", "Back in Stock: {title} | {store}", { title: productTitle, store: meta.storeName }),
      html: htmlContent,
      fromName: meta.storeName,
      fromAddress: (await getEmailDeliveryConfig()).fromAddress,
    });
    return true;
  } catch (error) {
    console.error("Back in stock notification email error:", error);
    return false;
  }
}

/**
 * Sends an administrative Telegram notification when a customer submits a contact message.
 */
export async function sendAdminTelegramContactAlert(data: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const { botToken, chatId } = await getTelegramConfig();
  if (!botToken || !chatId) return;

  try {
    const meta = await getStoreMeta();

    const isConsultation =
      data.subject.toLowerCase().includes("consultation") ||
      data.subject.toLowerCase().includes("private");

    const titleHeader = isConsultation
      ? `🎥 *NEW VIDEO CONSULTATION BOOKED (${meta.storeName.toUpperCase()})*`
      : `💬 *NEW CUSTOMER MESSAGE (${meta.storeName.toUpperCase()})*`;

    const telegramMsg =
      `${titleHeader}\n` +
      `-------------------------------------\n\n` +
      `👤 *Name:* ${data.name}\n` +
      `📧 *Email:* ${data.email}\n` +
      `📝 *Subject:* ${data.subject}\n\n` +
      `💬 *Message Body:*\n"${data.message}"\n\n` +
      `👉 _Check Admin Dashboard > Customer Messages to reply._`;

    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: telegramMsg,
        parse_mode: "Markdown",
      }),
    });
  } catch (error) {
    console.error("Telegram contact alert error:", error);
  }
}

/**
 * Sends an administrative Telegram notification when a product inquiry is asked.
 */
export async function sendAdminTelegramQuestionAlert(data: {
  productId: number;
  productTitle?: string;
  author: string;
  content: string;
}): Promise<void> {
  const { botToken, chatId } = await getTelegramConfig();
  if (!botToken || !chatId) return;

  try {
    const meta = await getStoreMeta();

    const telegramMsg =
      `❓ *NEW PRODUCT QUESTION (${meta.storeName.toUpperCase()})*\n` +
      `-------------------------------------\n\n` +
      `🛍️ *Product:* ${data.productTitle || `#${data.productId}`}\n` +
      `👤 *Asked By:* ${data.author}\n` +
      `💬 *Question:*\n"${data.content}"\n\n` +
      `👉 _Check Admin Dashboard > Q&A Directory to post an answer._`;

    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: telegramMsg,
        parse_mode: "Markdown",
      }),
    });
  } catch (error) {
    console.error("Telegram question alert error:", error);
  }
}
