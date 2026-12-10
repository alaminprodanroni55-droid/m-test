// lib/orderId.ts
// Canonical order-ID generator shared by the client checkout, /api/orders
// and the Stripe settlement. The old `Date.now().slice(-5) + 3-digit random`
// scheme cycled its time slice every ~100 seconds with only 900 random
// values — two concurrent orders could collide on the primary key and fail
// the insert. Time is base36 and the random tail is 6 unambiguous
// alphanumeric characters drawn from crypto, so collisions are negligible.

const ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateOrderId(): string {
  const timePart = Date.now().toString(36).toUpperCase();

  let randomPart = "";
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    randomPart = Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join("");
  } else {
    randomPart = Array.from(
      { length: 6 },
      () => ID_ALPHABET[Math.floor(Math.random() * ID_ALPHABET.length)]
    ).join("");
  }

  return `MS-${timePart}-${randomPart}`;
}
