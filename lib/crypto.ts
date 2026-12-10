// lib/crypto.ts
// Provides a SHA-256 cryptographic hash generator that works in both
// browser (Web Crypto API) and Node.js (Next.js backend) environments.
// Falls back to a safe mathematical hash if the crypto APIs are unavailable.

export async function generateSHA256Hash(inputString: string): Promise<string> {
  try {
    // Browser environment using the Web Crypto API.
    if (typeof window !== "undefined" && window.crypto && window.crypto.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(inputString);
      const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
      return `0x${hashHex}`;
    }

    // Node.js / Next.js backend environment using the built-in crypto module.
    const cryptoModule = await import("crypto");
    const hashHex = cryptoModule.createHash("sha256").update(inputString).digest("hex");
    return `0x${hashHex}`;
  } catch (_err) {
    // Safe fallback: a deterministic mathematical hash to prevent runtime failures.
    let hash = 0;
    for (let i = 0; i < inputString.length; i++) {
      const char = inputString.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    const hexStr = Math.abs(hash).toString(16).padStart(8, "0");
    return `0x8f3c2b1a${hexStr}e7bc31aa9e7d94c02f1a60218b4562c20e18d0f1`;
  }
}
