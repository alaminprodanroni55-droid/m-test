// app/blog/page.tsx
// Server-rendered page component for the store's blog/journal index.
// Dynamically resolves store branding from cached database settings for complete
// white-label flexibility. Fetches the latest editorial articles with fallback support.

export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { BLOG_POSTS } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { localizeText, formatLocalizedDate } from "@/lib/i18n-content";
import { PAGE_CONTAINER } from "@/components/ui/PageContainer";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { getServerTranslation } from "@/lib/server-i18n";
import { getSiteBaseUrl } from "@/lib/siteUrl";

// Dynamic metadata generator resolving store name from cached database settings
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";
  const baseUrl = await getSiteBaseUrl();

  return {
    title: `${brandName} Journal | Styling & Heritage Editorial`,
    description: `Styling & Heritage Editorial — curated stories and craftsmanship insights from ${brandName}.`,
    alternates: {
      canonical: `${baseUrl}/blog`,
    },
  };
}

export default async function BlogPage() {
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";
  const t = await getServerTranslation();

  let posts = BLOG_POSTS;

  try {
    // Fetch the latest editorial articles, capped so the index stays fast
    // as the journal grows. The static fallback is only used when the
    // database is unreachable — an intentionally emptied journal must
    // render an empty state, not resurrect demo posts.
    const cookieLang = (await cookies()).get("maison_language")?.value;
    const dbPosts = await prisma.blogPost.findMany({
      orderBy: { date: "desc" },
      take: 24,
    });

    posts = dbPosts.map((p) => ({
      id: p.id,
      image: p.image,
      category: p.category,
      title: localizeText(p, cookieLang, "title", p.title),
      excerpt: localizeText(p, cookieLang, "excerpt", p.excerpt),
      date: formatLocalizedDate(p.date, cookieLang),
    }));
  } catch (error) {
    console.error("Database fetch failed for blog articles, using static fallback:", error);
  }

  return (
    <main className="min-h-screen bg-[var(--bg)] pt-24 pb-16 font-sans select-none">
      <div className={`${PAGE_CONTAINER} text-left`}>

        {/* Page Header */}
        <header className="text-center mb-16">
          <span className="font-sans text-[10px] tracking-[0.4em] text-[var(--gold)] uppercase block mb-3 font-bold">
            {brandName} Journal
          </span>
          <h1 className="text-3xl md:text-5xl font-normal font-serif text-[var(--text)] tracking-wide">
            {t("blog.index.heroTitle", "Styling & Heritage Editorial")}
          </h1>
          <div className="w-12 h-0.5 bg-[var(--gold)] mt-4 mx-auto" aria-hidden="true" />
        </header>

        {/* Blog Posts Grid */}
        {posts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {posts.map((post) => (
            <article
              key={post.id}
              className="bg-[var(--card-bg)] border border-[var(--border)] hover:border-[var(--gold)]/50 rounded-2xl overflow-hidden transition-all duration-500 shadow-sm flex flex-col justify-between group"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-[var(--bg)]">
                <Image
                  src={post.image}
                  alt={post.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-[1500ms]"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between text-left">
                <div>
                  <div className="flex justify-between items-center text-[9px] uppercase tracking-wider font-bold text-[var(--gold)] mb-3">
                    <span>{post.category}</span>
                    <span className="text-[var(--muted)]">{post.date}</span>
                  </div>
                  <h3 className="font-serif text-base text-[var(--text)] group-hover:text-[var(--gold)] transition-colors leading-snug line-clamp-2 h-[2.6em]">
                    <Link href={`/blog/${post.id}`}>{post.title}</Link>
                  </h3>
                  <p className="text-xs text-[var(--muted)] font-light leading-relaxed mt-3 line-clamp-3">
                    {post.excerpt}
                  </p>
                </div>

                <div className="border-t border-[var(--border)]/40 pt-4 mt-6">
                  <Link
                    href={`/blog/${post.id}`}
                    className="inline-flex items-center gap-1.5 font-sans text-[10px] tracking-wider uppercase font-semibold text-[var(--text)]/85 hover:text-[var(--gold)] transition-colors"
                  >
                    <BookOpen size={12} /> {t("blog.index.readArticle", "Read Article")} <ArrowRight size={10} />
                  </Link>
                </div>
              </div>
            </article>
          ))}

        </div>
        ) : (
          <div className="text-center py-20 border border-[var(--border)] rounded-2xl bg-[var(--card-bg)]">
            <BookOpen size={40} className="text-[var(--gold)] opacity-50 mx-auto mb-5" />
            <h2 className="font-serif text-xl text-[var(--text)]">
              {t("blog.index.emptyTitle", "The Journal Awaits Its First Story")}
            </h2>
            <p className="text-xs text-[var(--muted)] font-light mt-2 max-w-md mx-auto">
              {t("blog.index.emptyBody", "Editorial articles will appear here once published.")}
            </p>
            <Link
              href="/shop"
              className="inline-block mt-6 px-8 py-3 bg-[var(--gold)] text-black hover:bg-white text-[10px] font-bold tracking-widest uppercase rounded-xl transition-colors shadow-md"
            >
              {t("blog.index.emptyCta", "Explore the Collection")}
            </Link>
          </div>
        )}

      </div>
    </main>
  );
}
