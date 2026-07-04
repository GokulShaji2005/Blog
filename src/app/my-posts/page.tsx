import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { eq } from "drizzle-orm";
import DashboardClient from "./DashboardClient";
import { Button } from "@/components/ui/button";
import { Plus, LogOut } from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";

export default async function MyPostsPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  // Query author posts with categories linked
  const userPosts = await db.query.posts.findMany({
    where: eq(posts.authorId, session.user.id),
    orderBy: (posts, { desc }) => [desc(posts.createdAt)],
    with: {
      categories: {
        with: {
          category: true,
        },
      },
    },
  });

  // Standardize types for the client component
  const formattedPosts = userPosts.map((post) => ({
    id: post.id,
    title: post.title,
    slug: post.slug,
    content: post.content,
    coverImage: post.coverImage,
    status: post.status,
    createdAt: post.createdAt,
    categories: post.categories.map((c) => ({
      category: {
        id: c.category.id,
        name: c.category.name,
        slug: c.category.slug,
      },
    })),
  }));

  return (
    <div className="min-h-screen bg-white text-zinc-900 selection:bg-zinc-900 selection:text-white pb-16">
      {/* Dashboard Header */}
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl font-bold tracking-tight text-zinc-900">
              Gravity<span className="text-zinc-400">.</span>
            </span>
          </div>

          <div className="flex items-center gap-6">
            <Link href="/">
              <span className="text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors">
                Public Feed
              </span>
            </Link>

            <form action={logoutAction}>
              <button
                type="submit"
                className="flex items-center gap-1.5 text-zinc-500 hover:text-zinc-900 text-sm font-medium transition-colors cursor-pointer"
              >
                Logout
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        {/* Title Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-12 border-b border-zinc-100 pb-8">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-zinc-900 mb-2">
              Welcome, {session.user.username || "Author"}
            </h1>
            <p className="text-zinc-500 font-light">
              Manage your blog posts, draft articles, or publish updates instantly.
            </p>
          </div>

          <Link href="/posts/create">
            <Button className="bg-zinc-900 hover:bg-zinc-800 rounded-full px-6 py-6 flex items-center gap-2 font-medium shadow-none text-white transition-transform text-sm">
              Write Article
            </Button>
          </Link>
        </div>

        <DashboardClient initialPosts={formattedPosts} />
      </main>
    </div>
  );
}
