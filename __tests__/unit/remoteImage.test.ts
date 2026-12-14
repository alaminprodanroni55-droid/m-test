// __tests__/unit/remoteImage.test.ts
// Verifies lib/remote-image.ts (canUseNextImage) and that its host allowlist
// never drifts from next.config.js images.remotePatterns — the two must stay
// identical or an admin-pasted hero URL would render differently than the
// optimizer expects.

import fs from "fs";
import path from "path";
import { canUseNextImage, REMOTE_IMAGE_HOST_PATTERNS } from "@/lib/remote-image";

function nextConfigHostnames(): string[] {
  const source = fs.readFileSync(path.join(process.cwd(), "next.config.js"), "utf8");
  const block = source.slice(source.indexOf("remotePatterns"), source.indexOf("]", source.indexOf("remotePatterns")));
  return Array.from(block.matchAll(/hostname:\s*"([^"]+)"/g)).map((m) => m[1]);
}

describe("canUseNextImage", () => {
  it("allows root-relative local paths", () => {
    expect(canUseNextImage("/images/hero.webp")).toBe(true);
  });

  it("allows https URLs on allowlisted hosts, including wildcards", () => {
    expect(canUseNextImage("https://images.unsplash.com/photo-1?w=800")).toBe(true);
    expect(canUseNextImage("https://res.cloudinary.com/demo/image.jpg")).toBe(true);
    expect(canUseNextImage("https://xyz.supabase.co/storage/v1/object/public/hero.webp")).toBe(true);
  });

  it("rejects non-allowlisted hosts", () => {
    expect(canUseNextImage("https://cdn.example.com/hero.jpg")).toBe(false);
  });

  it("rejects non-https protocols and malformed URLs", () => {
    expect(canUseNextImage("http://images.unsplash.com/photo-1")).toBe(false);
    expect(canUseNextImage("javascript:alert(1)")).toBe(false);
    expect(canUseNextImage("data:image/png;base64,AAAA")).toBe(false);
    expect(canUseNextImage("not a url")).toBe(false);
  });

  it("rejects empty and missing values", () => {
    expect(canUseNextImage("")).toBe(false);
    expect(canUseNextImage(null)).toBe(false);
    expect(canUseNextImage(undefined)).toBe(false);
  });

  it("rejects subdomain spoofs of non-wildcard hosts", () => {
    expect(canUseNextImage("https://evil.images.unsplash.com.attacker.io/x.jpg")).toBe(false);
  });
});

describe("allowlist drift guard", () => {
  it("matches next.config.js images.remotePatterns exactly", () => {
    expect(REMOTE_IMAGE_HOST_PATTERNS.map((p) => p.hostname)).toEqual(nextConfigHostnames());
    expect(REMOTE_IMAGE_HOST_PATTERNS.every((p) => p.protocol === "https")).toBe(true);
  });
});
