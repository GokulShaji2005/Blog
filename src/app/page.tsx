import React from "react";
import Link from "next/link";
import { auth } from "@/auth";
import { db } from "@/db";
import { posts, categories, postCategoriesLink } from "@/db/schema";
import { eq, and, or, ilike, inArray } from "drizzle-orm";
import { logoutAction } from "@/lib/actions/auth";
import { Calendar, User, ArrowRight, BookOpen, LogIn, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchAndFilter, PaginationControls } from "./SearchAndFilter";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const session = await auth();
  const isLoggedIn = !!session?.user;

  const { q, category, page } = await searchParams;

  const conditions = [eq(posts.status, "published")];

  if (q) {
    conditions.push(
      or(ilike(posts.title, `%${q}%`), ilike(posts.content, `%${q}%`)) as any
    );
  }

  if (category) {
    const cat = await db.query.categories.findFirst({
      where: eq(categories.slug, category),
    });
    if (cat) {
      const links = await db.query.postCategoriesLink.findMany({
        where: eq(postCategoriesLink.categoryId, cat.id),
      });
      const postIds = links.map((l) => l.postId);
      if (postIds.length > 0) {
        conditions.push(inArray(posts.id, postIds));
      } else {
        conditions.push(eq(posts.id, "00000000-0000-0000-0000-000000000000")); // No match
      }
    } else {
      conditions.push(eq(posts.id, "00000000-0000-0000-0000-000000000000")); // Category not found
    }
  }

  const currentPage = parseInt(page || "1", 10);
  const perPage = 9;
  const offset = (currentPage - 1) * perPage;

  // Fetch all categories for filter
  const allCategories = await db.query.categories.findMany();

  // Query published posts
  const publishedPosts = await db.query.posts.findMany({
    where: and(...conditions),
    limit: perPage,
    offset,
    orderBy: (posts, { desc }) => [desc(posts.createdAt)],
    with: {
      author: true,
      categories: {
        with: {
          category: true,
        },
      },
    },
  });

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Get total count for pagination
  const { sql } = await import("drizzle-orm");
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(posts)
    .where(and(...conditions));

  const totalPages = Math.ceil(count / perPage);

  return (
    <div className="min-h-screen bg-white text-zinc-900 selection:bg-zinc-900 selection:text-white pb-20 relative overflow-hidden">
      {/* Public Header */}
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <span className="text-2xl font-bold tracking-tight text-zinc-900">
              Gravity<span className="text-zinc-400">.</span>
            </span>
          </Link>

          <nav className="flex items-center gap-6">
            {isLoggedIn ? (
              <>
                <Link
                  href="/my-posts"
                  className="flex items-center gap-1.5 text-zinc-500 hover:text-zinc-900 text-sm font-medium transition-colors"
                >
                  Dashboard
                </Link>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="text-zinc-500 hover:text-zinc-900 text-sm font-medium transition-colors cursor-pointer"
                  >
                    Logout
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-zinc-600 hover:text-zinc-900 text-sm font-medium transition-colors"
                >
                  Sign In
                </Link>
                <Link href="/signup">
                  <Button className="bg-zinc-900 hover:bg-zinc-800 text-white rounded-full text-xs px-5 py-2 font-medium shadow-none">
                    Subscribe
                  </Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Banner Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32 text-center relative z-10 border-b border-zinc-100 mb-16">
        <h1 className="text-5xl sm:text-6xl md:text-7xl font-semibold tracking-tight text-zinc-900 mb-6 leading-[1.1] max-w-4xl mx-auto">
          Writing that defies gravity.
        </h1>
        <p className="text-zinc-500 text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed font-light">
          Dive deep into minimalist, distraction-free stories, research, and analysis on Science, Tech, and Finance.
        </p>
        {!isLoggedIn && (
          <Link href="/signup">
            <Button className="bg-zinc-900 hover:bg-zinc-800 text-white rounded-full text-base px-8 py-6 font-medium shadow-none transition-transform">
              Join the Community
            </Button>
          </Link>
        )}
      </section>

      {/* Post Grid Feed */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">


        <SearchAndFilter categories={allCategories} />

        {publishedPosts.length === 0 ? (
          <div className="text-center py-20 bg-zinc-50 border border-zinc-100 rounded-2xl">
            <p className="text-zinc-500 text-lg font-light">No articles have been published yet.</p>
            {isLoggedIn && (
              <Link href="/posts/create" className="mt-4 inline-block">
                <Button className="bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-900 font-medium px-6 py-2.5 rounded-full shadow-sm">
                  Write the First Post
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {publishedPosts.map((post) => (
              <article
                key={post.id}
                className="group flex flex-col justify-between bg-white overflow-hidden transition-all duration-300"
              >
                {/* Cover Image */}
                <div className="relative aspect-[4/3] bg-zinc-100 overflow-hidden rounded-xl mb-5">
                  {/* {post.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-300">
                      <BookOpen className="w-8 h-8 opacity-50" />
                    </div>
                  )} */}
                </div>

                {/* Content */}
                <div className="flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    {/* Meta */}
                    <div className="flex items-center gap-3 text-zinc-500 text-xs font-medium uppercase tracking-wider">
                      <span>{formatDate(post.createdAt)}</span>
                      {post.categories.length > 0 && (
                        <>
                          <span>•</span>
                          <span className="text-zinc-900">{post.categories[0].category.name}</span>
                        </>
                      )}
                    </div>

                    <h3 className="font-semibold text-2xl text-zinc-900 group-hover:text-zinc-600 transition-colors leading-snug line-clamp-2">
                      {post.title}
                    </h3>
                  </div>

                  {/* Read More Link (gates detail page behind login in middleware) */}
                  <Link
                    href={`/posts/${post.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-900 hover:text-zinc-500 mt-5 group/link transition-colors"
                  >
                    Read Article
                    <ArrowRight className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        <PaginationControls currentPage={currentPage} totalPages={totalPages} />
      </main>
    </div>
  );
}
