// app/blog/page.tsx 
// Server-rendered page component for the store's blog/journal index.
// Dynamically resolves store branding from cached database settings for complete
// white-label flexibility. Fetches the latest editorial articles with fallback support.

export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { BLOG_POSTS } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { localizeText, formatLocalizedDate } from "@/lib/i18n-content";
import { PAGE_CONTAINER } from "@/components/ui/PageContainer";
import { getCachedStoreSettings } from "@/lib/cachedData";
import { getServerTranslation } from "@/lib/server-i18n";
import { getSiteBaseUrl } from "@/lib/siteUrl";

// Number of articles shown per index page — older posts stay reachable
// through ?page=N instead of silently disappearing past the first batch.
const PAGE_SIZE = 24;

interface BlogPageProps {
  searchParams: Promise<{ page?: string }>;
}

// Dynamic metadata generator resolving store name from cached database settings
export async function generateMetadata(
  props: BlogPageProps
): Promise<Metadata> {
  const searchParams = await props.searchParams;
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";
  const baseUrl = await getSiteBaseUrl();
  const page = Math.max(1, Number.parseInt(searchParams?.page ?? "1", 10) || 1);

  return {
    title: `${brandName} Journal | Styling & Heritage Editorial`,
    description: `Styling & Heritage Editorial — curated stories and craftsmanship insights from ${brandName}.`,
    alternates: {
      canonical: page > 1 ? `${baseUrl}/blog?page=${page}` : `${baseUrl}/blog`,
    },
  };
}

export default async function BlogPage(props: BlogPageProps) {
  const searchParams = await props.searchParams;
  const settings = await getCachedStoreSettings();
  const brandName = settings?.storeName || "Atelier";
  const t = await getServerTranslation();

  const page = Math.max(1, Number.parseInt(searchParams?.page ?? "1", 10) || 1);
  const skip = (page - 1) * PAGE_SIZE;

  let posts = BLOG_POSTS.slice(skip, skip + PAGE_SIZE);
  let activePage = page;
  let hasNextPage = BLOG_POSTS.length > skip + PAGE_SIZE;

  try {
    // Fetch one extra row so a next page is only offered when one truly
    // exists. Out-of-range pages (e.g. ?page=99) clamp to the last real
    // page instead of showing the empty-journal state. The static fallback
    // is only used when the database is unreachable — an intentionally
    // emptied journal must render an empty state, not resurrect demo posts.
    const cookieLang = (await cookies()).get("maison_language")?.value;
    // Drafts stay hidden from the public journal until published.
    const total = await prisma.blogPost.count({ where: { status: "Published" } });
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);

    const dbPosts = await prisma.blogPost.findMany({
      where: { status: "Published" },
      orderBy: { date: "desc" },
      take: PAGE_SIZE + 1,
      skip: (safePage - 1) * PAGE_SIZE,
    });

    activePage = safePage;
    hasNextPage = safePage < totalPages;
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
          <div className="luxe-hairline w-12 mt-4 mx-auto" aria-hidden="true" />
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

        {/* Journal pagination — keeps every published article reachable */}
        {posts.length > 0 && (activePage > 1 || hasNextPage) && (
          <nav
            aria-label="Journal pages"
            className="mt-14 flex items-center justify-center gap-6"
          >
            {activePage > 1 ? (
              <Link
                href={`/blog?page=${activePage - 1}`}
                className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text)]/80 hover:text-[var(--gold)] transition-colors"
              >
                <ChevronLeft size={14} /> {t("blog.index.prevPage", "Previous")}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--muted)]/40 cursor-not-allowed">
                <ChevronLeft size={14} /> {t("blog.index.prevPage", "Previous")}
              </span>
            )}

            <span className="text-[10px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold">
              {t("blog.index.pageIndicator", "Page {page}").replace("{page}", String(activePage))}
            </span>

            {hasNextPage ? (
              <Link
                href={`/blog?page=${activePage + 1}`}
                className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--text)]/80 hover:text-[var(--gold)] transition-colors"
              >
                {t("blog.index.nextPage", "Next")} <ChevronRight size={14} />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] font-bold text-[var(--muted)]/40 cursor-not-allowed">
                {t("blog.index.nextPage", "Next")} <ChevronRight size={14} />
              </span>
            )}
          </nav>
        )}

      </div>
    </main>
  );
}
