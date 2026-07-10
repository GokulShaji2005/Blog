import React from "react";
import Link from "next/link";
import { logoutAction } from "@/lib/actions/auth";
import { ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchAndFilter, PaginationControls } from "./SearchAndFilter";
import { getMockPosts } from "@/lib/mock-posts";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const session = null;
  const isLoggedIn = false;

  const { q, page } = await searchParams;

  const mockPosts = await getMockPosts();

  const currentPage = parseInt(page || "1", 10);
  const perPage = 9;
  const offset = (currentPage - 1) * perPage;

  const filteredPosts = mockPosts.filter((post) => {
    if (!q) return true;
    const query = q.toLowerCase();
    return [post.title, post.posts, post.name].some((value) =>
      value.toLowerCase().includes(query)
    );
  });

  const paginatedPosts = filteredPosts.slice(offset, offset + perPage);

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getPostPreview = (content: string) => {
    return content.replace(/<[^>]*>?/gm, "").trim();
  };
  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / perPage));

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
          Dive deep into minimalist, distraction-free stories, research, and analysis on Science, Tech, Finance, and places like Laos.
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


        <SearchAndFilter categories={[]} />

        {paginatedPosts.length === 0 ? (
          <div className="text-center py-20 bg-zinc-50 border border-zinc-100 rounded-2xl">
            <p className="text-zinc-500 text-lg font-light">No mock posts matched your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {paginatedPosts.map((post) => (
              <article
                key={post.id}
                className="group flex flex-col justify-between bg-white overflow-hidden transition-all duration-300"
              >
                {/* Cover Image */}
                <div className="relative aspect-[4/3] bg-zinc-100 overflow-hidden rounded-xl mb-5">
                  {post.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.image}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-300">
                      <BookOpen className="w-8 h-8 opacity-50" />
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    {/* Meta */}
                    <div className="flex items-center gap-3 text-zinc-500 text-xs font-medium uppercase tracking-wider">
                      <span>{formatDate(new Date(post.createdAt))}</span>
                      <span>•</span>
                      <span className="text-zinc-900">{post.name}</span>
                    </div>

                    <h3 className="font-semibold text-2xl text-zinc-900 group-hover:text-zinc-600 transition-colors leading-snug line-clamp-2">
                      {post.title}
                    </h3>

                    <p className="text-sm text-zinc-500 leading-relaxed line-clamp-3">
                      {getPostPreview(post.posts)}
                    </p>
                  </div>

                  {/* Read More Link */}
                  <Link
                    href={`/posts/${post.id}`}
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
