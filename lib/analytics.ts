// lib/analytics.ts
// Centralized analytics tracking engine that dispatches e-commerce events
// simultaneously to Google Analytics 4 (GA4), Facebook Pixel, and Google Tag Manager (GTM).
// Provides standardized event functions for view_item, add_to_cart, begin_checkout, and purchase.

export interface AnalyticsItem {
  item_id: string | number;
  item_name: string;
  category?: string;
  price: number;
  quantity?: number;
}

// Master switch mirrored from the admin `enableEcommerceEvents` setting.
// AnalyticsScripts seeds it from the store settings payload; while unset it
// defaults to true so existing deployments keep dispatching as before.
let ecommerceEventsEnabled = true;

export function setEcommerceEventsEnabled(enabled: boolean) {
  ecommerceEventsEnabled = enabled;
}

export function isEcommerceEventsEnabled(): boolean {
  return ecommerceEventsEnabled;
}

/**
 * Tracks a product detail page view.
 * Dispatches view_item events to GA4, Facebook Pixel, and GTM.
 */
export function trackViewItem(product: {
  id: number | string;
  title: string;
  category: string;
  price: number;
  currency?: string;
}) {
  if (typeof window === "undefined" || !ecommerceEventsEnabled) return;

  const currency = product.currency || "USD";

  if (window.gtag) {
    window.gtag("event", "view_item", {
      currency,
      value: product.price,
      items: [
        {
          item_id: String(product.id),
          item_name: product.title,
          item_category: product.category,
          price: product.price,
        },
      ],
    });
  }

  if (window.fbq) {
    window.fbq("track", "ViewContent", {
      content_ids: [String(product.id)],
      content_name: product.title,
      content_category: product.category,
      value: product.price,
      currency,
    });
  }

  if (window.dataLayer) {
    window.dataLayer.push({
      event: "view_item",
      ecommerce: {
        currency,
        value: product.price,
        items: [
          {
            item_id: String(product.id),
            item_name: product.title,
            item_category: product.category,
            price: product.price,
          },
        ],
      },
    });
  }
}

/**
 * Tracks a product being added to the shopping cart.
 * Dispatches add_to_cart events to all integrated analytics platforms.
 */
export function trackAddToCart(item: {
  id: number | string;
  title: string;
  category?: string;
  price: number;
  quantity: number;
  currency?: string;
}) {
  if (typeof window === "undefined" || !ecommerceEventsEnabled) return;

  const currency = item.currency || "USD";
  const value = item.price * item.quantity;

  if (window.gtag) {
    window.gtag("event", "add_to_cart", {
      currency,
      value,
      items: [
        {
          item_id: String(item.id),
          item_name: item.title,
          item_category: item.category,
          price: item.price,
          quantity: item.quantity,
        },
      ],
    });
  }

  if (window.fbq) {
    window.fbq("track", "AddToCart", {
      content_ids: [String(item.id)],
      content_name: item.title,
      content_type: "product",
      value,
      currency,
    });
  }

  if (window.dataLayer) {
    window.dataLayer.push({
      event: "add_to_cart",
      ecommerce: {
        currency,
        value,
        items: [
          {
            item_id: String(item.id),
            item_name: item.title,
            item_category: item.category,
            price: item.price,
            quantity: item.quantity,
          },
        ],
      },
    });
  }
}

/**
 * Tracks the initiation of the checkout process.
 * Dispatches begin_checkout events with the current cart contents and total value.
 */
export function trackBeginCheckout(
  items: AnalyticsItem[],
  totalValue: number,
  currency: string = "USD"
) {
  if (typeof window === "undefined" || !ecommerceEventsEnabled) return;

  if (window.gtag) {
    window.gtag("event", "begin_checkout", {
      currency,
      value: totalValue,
      items,
    });
  }

  if (window.fbq) {
    window.fbq("track", "InitiateCheckout", {
      content_ids: items.map((i) => String(i.item_id)),
      num_items: items.reduce((sum, i) => sum + (i.quantity || 1), 0),
      value: totalValue,
      currency,
    });
  }

  if (window.dataLayer) {
    window.dataLayer.push({
      event: "begin_checkout",
      ecommerce: {
        currency,
        value: totalValue,
        items,
      },
    });
  }
}

/**
 * Tracks a completed purchase (order confirmation).
 * Dispatches purchase events with transaction details and item list.
 */
export function trackPurchase(order: {
  transaction_id: string;
  value: number;
  tax?: number;
  shipping?: number;
  currency?: string;
  items: AnalyticsItem[];
}) {
  if (typeof window === "undefined" || !ecommerceEventsEnabled) return;

  const currency = order.currency || "USD";

  if (window.gtag) {
    window.gtag("event", "purchase", {
      transaction_id: order.transaction_id,
      value: order.value,
      tax: order.tax || 0,
      shipping: order.shipping || 0,
      currency,
      items: order.items,
    });
  }

  if (window.fbq) {
    window.fbq("track", "Purchase", {
      content_type: "product",
      content_ids: order.items.map((i) => String(i.item_id)),
      value: order.value,
      currency,
    });
  }

  if (window.dataLayer) {
    window.dataLayer.push({
      event: "purchase",
      ecommerce: {
        transaction_id: order.transaction_id,
        value: order.value,
        tax: order.tax || 0,
        shipping: order.shipping || 0,
        currency,
        items: order.items,
      },
    });
  }
}
