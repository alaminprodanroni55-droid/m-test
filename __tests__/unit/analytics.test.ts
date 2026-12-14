// __tests__/unit/analytics.test.ts
// Verifies the admin-controlled `enableEcommerceEvents` master switch really
// gates the e-commerce dispatchers in lib/analytics.ts, and that page-level
// defaults keep firing when the switch is untouched.

import {
  isEcommerceEventsEnabled,
  setEcommerceEventsEnabled,
  trackAddToCart,
  trackBeginCheckout,
  trackPurchase,
  trackViewItem,
} from "@/lib/analytics";

const product = {
  id: 42,
  title: "Gold Atelier Cuff",
  category: "Jewelry",
  price: 1200,
  quantity: 1,
};

const items = [{ item_id: 42, item_name: "Gold Atelier Cuff", category: "Jewelry", price: 1200, quantity: 1 }];

describe("analytics ecommerce event gate", () => {
  let gtag: jest.Mock;
  let fbq: jest.Mock;
  let dataLayer: unknown[];

  beforeEach(() => {
    gtag = jest.fn();
    fbq = jest.fn();
    dataLayer = [];
    (window as unknown as { gtag?: jest.Mock }).gtag = gtag;
    (window as unknown as { fbq?: jest.Mock }).fbq = fbq;
    (window as unknown as { dataLayer?: unknown[] }).dataLayer = dataLayer;
    setEcommerceEventsEnabled(true);
  });

  afterEach(() => {
    delete (window as unknown as { gtag?: jest.Mock }).gtag;
    delete (window as unknown as { fbq?: jest.Mock }).fbq;
    delete (window as unknown as { dataLayer?: unknown[] }).dataLayer;
    setEcommerceEventsEnabled(true);
  });

  it("dispatches e-commerce events while the toggle is enabled", () => {
    expect(isEcommerceEventsEnabled()).toBe(true);

    trackViewItem(product);
    trackAddToCart(product);
    trackBeginCheckout(items, 1200);
    trackPurchase({ transaction_id: "ORD-1", value: 1200, items });

    expect(gtag).toHaveBeenCalledTimes(4);
    expect(fbq).toHaveBeenCalledTimes(4);
    expect(dataLayer).toHaveLength(4);
  });

  it("suppresses every e-commerce dispatcher when the toggle is disabled", () => {
    setEcommerceEventsEnabled(false);

    trackViewItem(product);
    trackAddToCart(product);
    trackBeginCheckout(items, 1200);
    trackPurchase({ transaction_id: "ORD-1", value: 1200, items });

    expect(gtag).not.toHaveBeenCalled();
    expect(fbq).not.toHaveBeenCalled();
    expect(dataLayer).toHaveLength(0);
  });

  it("resumes dispatching after the toggle is re-enabled", () => {
    setEcommerceEventsEnabled(false);
    trackAddToCart(product);
    expect(gtag).not.toHaveBeenCalled();

    setEcommerceEventsEnabled(true);
    trackAddToCart(product);
    expect(gtag).toHaveBeenCalledTimes(1);
    expect(fbq).toHaveBeenCalledTimes(1);
    expect(dataLayer).toHaveLength(1);
  });
});
