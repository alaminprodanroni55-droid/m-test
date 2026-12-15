// app/blog/[id]/page.tsx
// Server-rendered detail page component for individual blog/journal articles.
// Dynamically resolves store branding from cached database settings to deliver a
// white-label experience across custom domains. Includes dynamic Open Graph metadata,
// Twitter cards, JSON-LD structured data for SEO, and a rich block rendering engine.

export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Clock, User, Quote, CheckCircle2 } from "lucide-react";
import { BLOG_POSTS } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { localizeText, formatLocalizedDate } from "@/lib/i18n-content";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { stringifyJsonLd } from "@/lib/json-ld";
import { getSiteBaseUrl } from "@/lib/siteUrl";
import BlogShareButton from "./BlogShareButton";
import { getServerTranslation } from "@/lib/server-i18n";
import { canUseNextImage } from "@/lib/remote-image";
import type { RichDetailBlock } from "@/types/ecommerce";

interface BlogPostEntity {
  id: string;
  image: string;
  category: string;
  title: string;
  excerpt: string;
  date: string;
  rawDate?: string | Date;
  content?: string | null;
}

// Generates dynamic metadata for SEO and social sharing based on the article and store settings.
export async function generateMetadata(
  props: {
    params: Promise<{ id: string }>;
  }
): Promise<Metadata> {
  const params = await props.params;
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";

  let post: BlogPostEntity | null = null;

  // Query database for article details.
  try {
    const cookieLang = (await cookies()).get("maison_language")?.value;
    const dbPost = await prisma.blogPost.findUnique({
      where: { id: params.id },
    });
    // Draft articles are hidden from public metadata until published.
    if (dbPost && dbPost.status !== "Draft") {
      post = {
        ...dbPost,
        title: localizeText(dbPost, cookieLang, "title", dbPost.title),
        excerpt: localizeText(dbPost, cookieLang, "excerpt", dbPost.excerpt),
        date: formatLocalizedDate(dbPost.date, cookieLang),
      };
    }
  } catch {}

  // Fallback to static data if database is unreachable.
  if (!post) {
    post = BLOG_POSTS.find((p) => p.id === params.id) || null;
  }

  if (!post) {
    return {
      title: `Article Not Found | ${brandName} Journal`,
    };
  }

  const baseUrl = await getSiteBaseUrl();
  const title = `${post.title} — ${brandName} Journal`;
  const description = post.excerpt;
  const image = post.image;

  return {
    title,
    description,
    alternates: {
      canonical: `${baseUrl}/blog/${post.id}`,
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/blog/${post.id}`,
      siteName: `${brandName} Journal`,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function BlogPostPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";
  const t = await getServerTranslation();

  let post: BlogPostEntity | null = null;

  // Retrieve article from database.
  try {
    const cookieLang = (await cookies()).get("maison_language")?.value;
    const dbPost = await prisma.blogPost.findUnique({
      where: { id: params.id },
    });

    // Draft articles are hidden from the public site until published.
    if (dbPost && dbPost.status !== "Draft") {
      post = {
        ...dbPost,
        title: localizeText(dbPost, cookieLang, "title", dbPost.title),
        excerpt: localizeText(dbPost, cookieLang, "excerpt", dbPost.excerpt),
        // The content override may be a translated plain body or a fully
        // translated serialized block array — both render identically below.
        content: localizeText(dbPost, cookieLang, "content", dbPost.content || "") || null,
        rawDate: dbPost.date,
        date: formatLocalizedDate(dbPost.date, cookieLang),
      };
    }
  } catch (error) {
    console.error("Database fetch failed for details page:", error);
  }

  // Static fallback if database query returns null.
  if (!post) {
    post = BLOG_POSTS.find((p) => p.id === params.id) || null;
  }

  if (!post) notFound();

  const baseUrl = await getSiteBaseUrl();

  // Resolve an honest publication date: DB posts carry their raw date, while
  // static fallback posts only have a formatted English string. When neither
  // parses, the date fields are omitted entirely instead of fabricating
  // "published today" on every request.
  const rawPublished = post.rawDate ?? post.date;
  const publishedTime = rawPublished ? new Date(rawPublished).getTime() : NaN;
  const publishedIso = Number.isNaN(publishedTime) ? null : new Date(publishedTime).toISOString();

  // JSON-LD schema markup dynamically referencing the store brand.
  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    image: [post.image],
    ...(publishedIso ? { datePublished: publishedIso, dateModified: publishedIso } : {}),
    author: {
      "@type": "Organization",
      name: `${brandName} Ateliers`,
    },
    publisher: {
      "@type": "Organization",
      name: brandName,
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}/icon.png`,
      },
    },
    description: post.excerpt,
  };

  // Parse rich layout content blocks if structured as a JSON array.
  let parsedBlocks: RichDetailBlock[] | null = null;
  if (post.content) {
    try {
      if (post.content.trim().startsWith("[")) {
        parsedBlocks = JSON.parse(post.content) as RichDetailBlock[];
      }
    } catch {
      parsedBlocks = null;
    }
  }

  return (
    <main className="min-h-screen bg-[var(--bg)] pt-24 pb-16 font-sans select-none">
      {/* Search engine JSON-LD structured data injection */}
      <script
        type="application/ld+json"

        dangerouslySetInnerHTML={{ __html: stringifyJsonLd(blogJsonLd) }}
      />
      <div className="max-w-3xl mx-auto px-6 md:px-10">

        {/* Navigation link */}
        <div className="mb-8 text-left">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[var(--gold)] hover:opacity-80 transition-opacity font-bold"
          >
            <ArrowLeft size={12} /> {t("blog.detail.backToJournal", "Back to Journal")}
          </Link>
        </div>

        {/* Article header */}
        <header className="mb-8 text-left">
          <span className="text-[10px] tracking-[0.25em] text-[var(--gold)] uppercase font-semibold block mb-3">
            {brandName} Journal &bull; {post.category}
          </span>
          <h1 className="font-serif text-3xl md:text-5xl font-normal text-[var(--text)] leading-tight tracking-wide">
            {post.title}
          </h1>

          <div className="flex flex-wrap items-center gap-6 mt-6 text-[10px] text-[var(--muted)] uppercase tracking-wider font-semibold border-b border-[var(--border)]/40 pb-6 select-none">
            <span className="flex items-center gap-1.5">
              <Clock size={12} /> {post.date}
            </span>
            <span className="flex items-center gap-1.5">
              <User size={12} /> {t("blog.detail.writtenBy", "Written by {store} Ateliers").replace("{store}", brandName)}
            </span>
            <BlogShareButton />
          </div>
        </header>

        {/* Featured cover image — falls back to a plain <img> for hosts
            outside the next/image allowlist so a pasted URL cannot crash
            the page at render time. */}
        <div className="relative aspect-[21/9] w-full border border-[var(--border)] rounded-2xl overflow-hidden bg-[var(--card-bg)] mb-10 select-none shadow-sm">
          {canUseNextImage(post.image) ? (
            <Image src={post.image} alt={post.title} fill className="object-cover" priority />
          ) : (
            <img
              src={post.image}
              alt={post.title}
              className="absolute inset-0 h-full w-full object-cover"
              loading="eager"
              decoding="async"
            />
          )}
        </div>

        {/* Dynamic block article rendering */}
        <article className="max-w-none text-sm text-[var(--muted)] leading-relaxed flex flex-col gap-6 font-light text-left font-sans">
          {parsedBlocks && Array.isArray(parsedBlocks) ? (
            parsedBlocks.map((block: RichDetailBlock, idx: number) => {
              // Section titles
              if (block.type === "title") {
                return (
                  <h3 key={idx} className="font-serif text-2xl font-semibold text-[var(--text)] mt-4 mb-1 border-b border-[var(--border)]/40 pb-2">
                    {block.content}
                  </h3>
                );
              }
              // Standard text paragraphs
              if (block.type === "paragraph") {
                return (
                  <p key={idx} className="text-sm md:text-base text-[var(--text)]/90 leading-relaxed font-light">
                    {block.content}
                  </p>
                );
              }
              // Key bullet highlights
              if (block.type === "bullet") {
                return (
                  <div key={idx} className="my-2 p-4 bg-[var(--card-bg)] rounded-xl border border-[var(--border)]/60 shadow-xs">
                    <ul className="space-y-2.5 text-xs md:text-sm text-[var(--text)] font-sans">
                      {block.bullets?.map((bulletText: string, bIdx: number) => (
                        <li key={bIdx} className="flex items-start gap-2.5">
                          <CheckCircle2 size={15} className="text-[var(--gold)] shrink-0 mt-0.5" />
                          <span>{bulletText}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              }
              // Quotes & Callouts — the editor saves `"quote"`, while
              // legacy seeded content uses `"warning"`; render both.
              if (block.type === "quote" || block.type === "warning") {
                return (
                  <div key={idx} className="p-6 bg-[var(--gold)]/5 border-l-4 border-[var(--gold)] rounded-r-2xl my-4 relative">
                    <Quote size={24} className="text-[var(--gold)] opacity-20 absolute top-4 right-4" />
                    <p className="font-serif text-base md:text-lg italic text-[var(--text)] font-normal leading-relaxed">
                      &ldquo;{block.content}&rdquo;
                    </p>
                  </div>
                );
              }
              // Embedded editorial imagery
              if (block.type === "image") {
                return (
                  <div key={idx} className="relative aspect-[16/9] w-full border border-[var(--border)] rounded-2xl overflow-hidden my-4 bg-[var(--card-bg)] shadow-sm">
                    <Image src={block.content} alt={t("blog.detail.imageAlt", "Editorial detail")} fill className="object-cover" />
                  </div>
                );
              }
              return null;
            })
          ) : post.content ? (
            // Plain text body fallback
            <p className="font-serif text-lg text-[var(--text)] leading-relaxed font-normal whitespace-pre-line">
              {post.content}
            </p>
          ) : (
            // Default editorial philosophy placeholder
            <p className="font-serif text-lg text-[var(--text)] leading-relaxed font-normal">
              {t("blog.detail.defaultContent", "True design is an enduring dialogue between craftsmanship and authentic raw materials.")}
            </p>
          )}
        </article>
      </div>
    </main>
  );
}
