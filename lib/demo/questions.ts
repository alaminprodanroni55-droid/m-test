// lib/demo/questions.ts
//
// Demonstration product Q&A.

export const DEMO_QUESTIONS = [
  {
    productId: 20,
    author: "Arthur Pendelton",
    avatar: "https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/9b59cd8a10c92a56-photo-1500648767791-00dcc994a43e.webp",
    content: "Can this coat be customized with a bespoke silk lining or monograms on the interior pocket?",
    helpfulCount: 8,
    date: new Date("2026-08-10T09:00:00Z"),
    answers: [
      {
        author: "Atelier Support",
        avatar: "https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/ca05a7da3470931b-1790756686118.webp",
        role: "atelier",
        content: "Yes! When selecting 'Bespoke Made-to-Measure', you can request custom silk pocket linings and gold foil monograms through our concierge consultation.",
        helpfulCount: 12,
        date: new Date("2026-08-10T11:30:00Z"),
      }
    ]
  },
  {
    productId: 14,
    author: "David Kim",
    avatar: "https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/805d06e3a1ffb943-photo-1507003211169-0a1dd7228f2d.webp",
    content: "Are these sneakers true to size, or should I size up if I have wider feet?",
    helpfulCount: 5,
    date: new Date("2026-08-18T13:20:00Z"),
    answers: [
      {
        author: "Atelier Support",
        avatar: "https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/ca05a7da3470931b-1790756686118.webp",
        role: "atelier",
        content: "These run true to EU sizing. If you have a wider forefoot or are between sizes, we advise taking one size larger for a comfortable fit.",
        helpfulCount: 9,
        date: new Date("2026-08-18T15:00:00Z"),
      }
    ]
  },
  {
    productId: 8,
    author: "Harrison Brooks",
    avatar: null,
    content: "Is the leather strap interchangeable with a stainless steel bracelet?",
    helpfulCount: 6,
    date: new Date("2026-09-01T08:15:00Z"),
    answers: [
      {
        author: "Atelier Support",
        avatar: "https://kwdhwgrvhtyndplyqscx.supabase.co/storage/v1/object/public/media/images/2026/09/ca05a7da3470931b-1790756686118.webp",
        role: "atelier",
        content: "Yes, the watch features standard 20mm quick-release spring bars, allowing seamless interchangeability with our 316L steel mesh bracelets.",
        helpfulCount: 7,
        date: new Date("2026-09-01T10:00:00Z"),
      }
    ]
  }
];
