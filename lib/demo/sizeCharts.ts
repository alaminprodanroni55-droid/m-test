// lib/demo/sizeCharts.ts
//
// Demonstration size chart datasets.

export const DEMO_SIZE_CHARTS = [
  {
    id: "preset-fashion",
    name: "Standard Apparel Sizing Chart",
    headers: ["Size", "Chest", "Waist", "Length"],
    rows: [
      { Size: "S", Chest: "34 - 36 in", Waist: "28 - 30 in", Length: "26.5 in" },
      { Size: "M", Chest: "38 - 40 in", Waist: "32 - 34 in", Length: "27.5 in" },
      { Size: "L", Chest: "42 - 44 in", Waist: "36 - 38 in", Length: "28.5 in" },
      { Size: "XL", Chest: "46 - 48 in", Waist: "40 - 42 in", Length: "29.5 in" }
    ],
    guideImage: "https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/4cbba37a4cc14c35-1790608128488.webp",
    instructions: "Chest: Measure around the fullest part of chest.\nWaist: Measure around your natural waistline.\nLength: Measure from collar seam down to bottom hem."
  },
  {
    id: "preset-sneakers",
    name: "Standard Footwear Sizing Chart",
    headers: ["Size", "US Sizing", "UK Sizing", "EU Sizing"],
    rows: [
      { Size: "S", "US Sizing": "7 - 8", "UK Sizing": "6 - 7", "EU Sizing": "40 - 41" },
      { Size: "M", "US Sizing": "8.5 - 9.5", "UK Sizing": "7.5 - 8.5", "EU Sizing": "42 - 43" },
      { Size: "L", "US Sizing": "10 - 11", "UK Sizing": "9 - 10", "EU Sizing": "44 - 45" },
      { Size: "XL", "US Sizing": "11.5 - 12.5", "UK Sizing": "10.5 - 11.5", "EU Sizing": "46 - 47" }
    ],
    guideImage: "https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/6920b1e4b84e66cc-photo-1549298916-b41d501d3772.webp",
    instructions: "Heel to Toe: Stand upright on a hard surface with your heel against the wall and measure foot length."
  }
];
