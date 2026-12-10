# API Reference — Checkout & Webhooks

Reference for the payment-critical endpoints. All routes are `force-dynamic`, rate-limited per bucket, and parse input with Zod (`lib/validations.ts`). Errors return a consistent JSON shape via `handleApiError` (`lib/error-handler.ts`).

## Types

```ts
type OrderItem = {
  id: number;              // Product id (Int)
  quantity: number;        // >= 1
  color?: string;          // default "Default"
  size?: string;           // default "Standard"
  customPrice?: number;    // optional per-item price override
  promoType?: "bundle" | "lookbook" | "standard";
  isFreeGift?: boolean;    // promotional free gift (carried through metadata)
};
```

---

## `POST /api/checkout/stripe`

Creates a Stripe Checkout session for the current cart.

- **Auth:** public (guest checkout by design), rate-limited bucket `checkout`
- **Body** (`StripeCheckoutSchema`):

```json
{
  "orderItems": [ { "id": 12, "quantity": 1, "color": "Default", "size": "Standard" } ],
  "email": "customer@example.com",
  "name": "Demo Patron",
  "phone": "+1 (555) 248-7710",
  "address": "88 Fifth Avenue, Apt 12B",
  "city": "New York",
  "postcode": "NY 10011",
  "currencySymbol": "$",
  "couponCode": "WELCOME10",
  "regionId": "north-america",
  "walletCreditsUsed": 0,
  "isEmi": false,
  "emiBank": "",
  "emiTenure": 6,
  "monthlyAmount": 0
}
```

- **Behaviour:** the server *never* trusts the client total — `validateAndCalculateOrder` (`lib/orderValidation.ts`) re-verifies prices, coupons, regional tax, shipping and wallet deduction; tampered carts are rejected `400`. Currency conversion uses the store `currencyCode` and (unless disabled in settings) a live FX rate. Session metadata packs verified items in chunks of 4 (with the free-gift flag) plus the monetary breakdown.
- **Response `200`:**

```json
{ "isDemo": false, "url": "https://checkout.stripe.com/c/pay/..." }
```

`isDemo: true` (with a message and no `url`) when `STRIPE_SECRET_KEY` is absent — keeps local development usable.
- **Errors:** `400` invalid cart / Zod failure, `429` rate-limited (shape from `rateLimitResponse`), `500` via `handleApiError`.

## `GET /api/checkout/stripe/success?session_id={CHECKOUT_SESSION_ID}`

Landing handler for Stripe's `success_url`. Retrieves the session from Stripe and only confirms the success state when `payment_status` is paid/settled; unsettled sessions are logged and surfaced as pending (the webhook remains the source of settlement). Redirects the customer back to the storefront flow.

- **Ownership binding:** settlement from the redirect is bound to the caller. Only the payer signed in with the checkout email (case-insensitive match against `customer_details.email` / `metadata.email`) or an admin triggers `settleStripeOrder` here. Anonymous visitors and any other signed-in user are redirected **without** settling — guest orders are settled by the webhook instead (`app/api/checkout/stripe/success/route.ts`).

## `POST /api/webhooks/stripe`

Stripe webhook receiver. This — not the browser callback — is the authoritative settlement path, so orders still record if the customer closes the tab after paying.

- **Auth:** signature-verified with `STRIPE_WEBHOOK_SECRET` (`stripe.webhooks.constructEvent`); missing signature header or bad signature is rejected `400`. If the Stripe client or the secret is unconfigured, the endpoint responds `500` with an explanatory error rather than guessing.
- **Handled events:**

| Event | Action |
| --- | --- |
| `checkout.session.completed` | `settleStripeOrder(session)` (`lib/stripeSettlement.ts`) — creates the `Order` from chunked session metadata, marks payments settled, returns `{ received: true }` |
| `checkout.session.async_payment_succeeded` | same settlement path |
| `checkout.session.async_payment_failed` | logged for admin follow-up |
| everything else | acknowledged with `{ received: true }` |

- **Setup:** create a Stripe webhook endpoint pointing at `POST {origin}/api/webhooks/stripe` with at least the `checkout.session.*` events above, and copy the signing secret into `STRIPE_WEBHOOK_SECRET`.

## `POST /api/orders`

Direct order creation — used by manual payment methods (mobile banking with transaction-ID proof, bank wire, cash on delivery) and guest checkout; Stripe card orders are created by the webhook instead.

- **Auth:** public (guest checkout by design); the response separates customer success from the admin-only listing
- **Body** (`OrderSchema` + optional extras):

```json
{
  "patronName": "Demo Patron",
  "email": "customer@example.com",
  "phone": "+1 (555) 248-7710",
  "address": "88 Fifth Avenue, Apt 12B",
  "city": "New York",
  "postcode": "NY 10011",
  "total": 220.0,
  "items": "\"Eau de Parfum — Atelier No. 5\" (Default) × 1, \"Cashmere-Blend Gloves\" (Default) × 1",
  "orderItems": [ { "id": 1, "quantity": 1 } ],
  "couponCode": "WELCOME10",
  "regionId": "north-america",
  "walletCreditsUsed": 0
}
```

- **Behaviour:** identical server-side re-validation as Stripe checkout (`validateAndCalculateOrder`); line items are normalized from `orderItems` or parsed from the `items` string; confirmation emails and Telegram admin alerts fire after the order row is committed.
- **Errors:** `400` validation/tampered cart, `429` rate-limited, `500` via `handleApiError`.

## Related (read paths)

- `GET /api/orders` — **admin only** (`session.user.role === "admin"`); customers never receive a full order listing.
- `GET /api/orders/[id]`, `PATCH /api/orders/[id]` — order detail and status transitions (admin); moving a status to `Delivered` credits the patron's wallet automatically.
- Customer order history reads are handled by the account page server-side, scoped strictly to the logged-in user's email.

## Error shape

`handleApiError` maps `ZodError` to `400` with per-field issues (response shape in `lib/api/schemas.ts`) and otherwise logs context and returns `500 { error }` — it never leaks stack traces or env values. Rate-limited requests are short-circuited by `rateLimitResponse` (`429`) before the handler body runs.
