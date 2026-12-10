// lib/demo/shippingZones.ts
//
// Demonstration shipping zones with tax and delivery rates.

export const DEMO_SHIPPING_ZONES = [
  {
    id: "zone-default",
    regionName: "United States (Domestic Standard)",
    taxRate: 5.0,
    shippingCharge: 12.0,
    deliveryDaysMin: 2,
    deliveryDaysMax: 3,
  },
  {
    id: "zone-ny",
    regionName: "New York & Tri-State Area",
    taxRate: 8.875,
    shippingCharge: 10.0,
    deliveryDaysMin: 1,
    deliveryDaysMax: 2,
  },
  {
    id: "zone-ca",
    regionName: "California & West Coast",
    taxRate: 7.25,
    shippingCharge: 15.0,
    deliveryDaysMin: 2,
    deliveryDaysMax: 4,
  },
  {
    id: "zone-express",
    regionName: "Priority Overnight Express (USA)",
    taxRate: 6.0,
    shippingCharge: 25.0,
    deliveryDaysMin: 1,
    deliveryDaysMax: 1,
  },
  {
    id: "zone-international",
    regionName: "Worldwide Insured Express (International)",
    taxRate: 0.0,
    shippingCharge: 35.0,
    deliveryDaysMin: 4,
    deliveryDaysMax: 7,
  },
];
