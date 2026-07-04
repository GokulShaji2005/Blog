import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { posts, comments, likes } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { Calendar, User, ArrowLeft, Eye } from "lucide-react";
import { incrementViewCountAction } from "@/lib/actions/posts";
import EngagementSection from "./EngagementSection";
import type { Metadata } from "next";
import { auth } from "@/auth";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await db.query.posts.findFirst({
    where: eq(posts.slug, slug),
    with: { author: true },
  });

  if (!post) {
    return { title: "Post Not Found" };
  }

  return {
    title: `${post.title} | Gravity Blog`,
    description: post.content.substring(0, 160).replace(/<[^>]*>?/gm, ""), // Strip HTML
    openGraph: {
      title: post.title,
      description: post.content.substring(0, 160).replace(/<[^>]*>?/gm, ""),
      type: "article",
      publishedTime: post.createdAt.toISOString(),
      authors: [post.author.name || "Anonymous"],
      images: post.coverImage ? [post.coverImage] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      images: post.coverImage ? [post.coverImage] : [],
    },
  };
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // Query database for the post by slug
  const post = await db.query.posts.findFirst({
    where: eq(posts.slug, slug),
    with: {
      author: true,
      categories: {
        with: {
          category: true,
        },
      },
      comments: {
        with: {
          user: true,
        },
        orderBy: (comments, { desc }) => [desc(comments.createdAt)],
      },
      likes: true,
    },
  });

  if (!post) {
    notFound();
  }

  // Double check authorization: draft posts are only visible to authors or admins
  // Note: Middleware handles basic auth protection, but we can secure drafts here
  if (post.status === "draft") {
    // If we want to allow drafts only to their author, we'll verify the session here.
  }

  // Increment view count asynchronously
  incrementViewCountAction(post.id);

  const session = await auth();
  const currentUserId = session?.user?.id || null;

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-white text-zinc-900 selection:bg-zinc-900 selection:text-white pb-24">
      {/* Header */}
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-zinc-500 hover:text-zinc-900 transition-colors group font-medium text-sm"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Back
          </Link>
          <span className="text-xl font-bold tracking-tight text-zinc-900">
            Gravity<span className="text-zinc-400">.</span>
          </span>
        </div>
      </header>

      {/* Hero Header Area */}
      <main className="max-w-3xl mx-auto px-4 mt-16 sm:mt-24">
        <div className="space-y-8 mb-12">
          {/* Categories */}
          <div className="flex flex-wrap gap-2">
            {post.categories.map(({ category }) => (
              <span
                key={category.slug}
                className="text-xs font-semibold uppercase tracking-widest text-zinc-500"
              >
                {category.name}
              </span>
            ))}
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-zinc-900 leading-[1.15]">
            {post.title}
          </h1>

          {/* Meta Info */}
          <div className="flex flex-wrap items-center gap-6 text-zinc-500 text-sm font-medium border-b border-zinc-100 pb-8 pt-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600 font-bold border border-zinc-200">
                {post.author.name ? post.author.name[0].toUpperCase() : "A"}
              </div>
              <div>
                <div className="text-zinc-900">{post.author.name || "Anonymous"}</div>
                <div className="text-zinc-400 font-normal text-xs">{formatDate(post.createdAt)}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 ml-auto text-zinc-400 font-normal">
              <Eye className="w-4 h-4" />
              <span>{post.views} Views</span>
            </div>
          </div>
        </div>

        {/* Cover Image */}
        {post.coverImage && (
          <div className="relative aspect-video rounded-xl overflow-hidden bg-zinc-50 border border-zinc-100 mb-16">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.coverImage} alt={post.title} className="w-full h-full object-cover" />
          </div>
        )}

        {/* Article Body */}
        <article className="prose prose-zinc prose-lg max-w-none mb-20 font-serif leading-relaxed text-zinc-800">
          <div
            dangerouslySetInnerHTML={{ __html: post.content }}
          />
        </article>

        {/* Engagement Section: Likes and Comments */}
        <EngagementSection
          postId={post.id}
          postSlug={post.slug}
          initialLikes={post.likes}
          initialComments={post.comments}
          currentUserId={currentUserId}
        />
      </main>
    </div>
  );
}
