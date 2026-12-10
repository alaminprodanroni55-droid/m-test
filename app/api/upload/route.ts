// app/api/upload/route.ts
//
// File upload endpoint backed by Supabase Storage.
//
// SECURITY MODEL
// - Admins: may upload images, SVG, video and 3D models (up to 50MB) into any folder.
// - Everyone else (guests, customers): may upload ONLY raster images (JPEG/PNG/WebP/GIF),
//   up to 5MB, rate-limited per IP, always stored under "public-uploads/".
//   The file is fully re-encoded to WebP with Sharp; if Sharp cannot decode it,
//   the upload is rejected (raw bytes are never stored for non-admins).
// - Extensions and folder names are whitelisted/sanitised, never trusted from the client.

import type { NextRequest} from "next/server";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { authOptions } from "@/lib/auth";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { handleApiError } from "@/lib/error-handler";

export const dynamic = "force-dynamic";

const BUCKET_NAME = "maison-uploads";

const ADMIN_MAX_BYTES = 50 * 1024 * 1024;
const PUBLIC_MAX_BYTES = 5 * 1024 * 1024;

const PUBLIC_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const PUBLIC_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif"];
const ADMIN_EXTRA_EXTENSIONS: Record<string, string> = {
  svg: "image/svg+xml",
  mp4: "video/mp4",
  webm: "video/webm",
  glb: "model/gltf-binary",
  gltf: "model/gltf+json",
  usdz: "model/vnd.usdz+zip",
};

const supabaseUrl =
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://placeholder-build-url.supabase.co";

const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "placeholder-key-for-build";

const supabase = createClient(supabaseUrl, supabaseKey);

function safeFolder(raw: string | null): string {
  const cleaned = (raw || "products").toLowerCase().replace(/[^a-z0-9_-]/g, "");
  return cleaned.slice(0, 40) || "products";
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const isAdmin = !!session && session.user.role === "admin";

    // Public uploaders are rate-limited per IP.
    if (!isAdmin) {
      const limited = rateLimitResponse(await rateLimit(request, "upload"));
      if (limited) return limited;
    }

    const formData = await request.formData();
    const entry = formData.get("file");

    // Duck-typed on purpose: `instanceof File` throws on Node 18 (no global File).
    if (!entry || typeof entry === "string") {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    const file = entry as File;

    const maxBytes = isAdmin ? ADMIN_MAX_BYTES : PUBLIC_MAX_BYTES;
    if (file.size === 0 || file.size > maxBytes) {
      return NextResponse.json(
        { error: `File must be between 1 byte and ${maxBytes / (1024 * 1024)}MB.` },
        { status: 400 }
      );
    }

    // Non-admins can never choose the folder.
    const folder = isAdmin ? safeFolder(formData.get("folder") as string | null) : "public-uploads";

    const rawBuffer = Buffer.from(await file.arrayBuffer());

    let finalBuffer: Buffer;
    let fileExtension = "webp";
    let contentType = "image/webp";

    const originalExt = (file.name?.split(".").pop() || "").toLowerCase();
    const isRasterImage =
      PUBLIC_IMAGE_TYPES.includes(file.type) || PUBLIC_IMAGE_EXTENSIONS.includes(originalExt);

    if (isRasterImage) {
      // Always re-encode. Rejecting on failure prevents disguised files
      // (HTML/JS/executables renamed as images) from ever being stored.
      try {
        finalBuffer = await sharp(rawBuffer)
          .rotate() // honour EXIF orientation, then strip metadata
          .webp({ quality: 82, effort: 4 })
          .toBuffer();
      } catch {
        return NextResponse.json({ error: "Invalid or corrupted image file." }, { status: 400 });
      }
    } else if (isAdmin) {
      const ext = (file.name.split(".").pop() || "").toLowerCase();
      const allowedType = ADMIN_EXTRA_EXTENSIONS[ext];
      if (!allowedType) {
        return NextResponse.json(
          { error: "Unsupported file type. Allowed: images, svg, mp4, webm, glb, gltf, usdz." },
          { status: 400 }
        );
      }
      finalBuffer = rawBuffer;
      fileExtension = ext;
      contentType = allowedType;
    } else {
      return NextResponse.json(
        { error: "Only JPEG, PNG, WebP or GIF images are allowed." },
        { status: 400 }
      );
    }

    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExtension}`;

    const { error } = await supabase.storage.from(BUCKET_NAME).upload(fileName, finalBuffer, {
      contentType,
      upsert: false, // never overwrite an existing file
      cacheControl: "31536000",
    });

    if (error) {
      console.error("Supabase Storage upload error:", error);
      return NextResponse.json(
        { error: isAdmin ? `Upload failed: ${error.message}` : "Upload failed. Please try again." },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(fileName);
    return NextResponse.json({ url: publicUrlData.publicUrl });
  } catch (error) {
    console.error("Upload route error:", error);
    return handleApiError(error, "Upload Asset to Supabase");
  }
}
