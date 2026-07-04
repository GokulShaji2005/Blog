"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { updatePostAction, deletePostAction } from "@/lib/actions/posts";
import { Button } from "@/components/ui/button";
import { Edit2, Eye, Globe, Archive, Trash2, Calendar, FileText, ArrowRight } from "lucide-react";

interface PostCategory {
  category: {
    name: string;
    slug: string;
  };
}

interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  coverImage: string | null;
  status: string;
  createdAt: Date;
  categories: PostCategory[];
}

interface DashboardClientProps {
  initialPosts: Post[];
}

export default function DashboardClient({ initialPosts }: DashboardClientProps) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [activeTab, setActiveTab] = useState<"draft" | "published" | "archived">("draft");
  const [isPending, startTransition] = useTransition();

  // Filter posts based on active tab
  const filteredPosts = posts.filter((post) => post.status === activeTab);

  const handleUpdateStatus = (postId: string, title: string, content: string, coverImage: string | null, categoryIds: string[], status: "draft" | "published" | "archived") => {
    startTransition(async () => {
      const response = await updatePostAction(postId, title, content, coverImage, categoryIds, status);
      if (response.success) {
        // Update local state
        setPosts((prev) =>
          prev.map((post) => (post.id === postId ? { ...post, status } : post))
        );
      }
    });
  };

  const handleDelete = (postId: string) => {
    if (!confirm("Are you sure you want to delete this post? This cannot be undone.")) return;

    startTransition(async () => {
      const response = await deletePostAction(postId);
      if (response.success) {
        setPosts((prev) => prev.filter((post) => post.id !== postId));
      }
    });
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const TabButton = ({ value, label }: { value: typeof activeTab; label: string }) => {
    const isActive = activeTab === value;
    const count = posts.filter((post) => post.status === value).length;
    return (
      <button
        onClick={() => setActiveTab(value)}
        className={`px-6 py-2.5 text-sm font-medium rounded-full transition-all cursor-pointer flex items-center gap-2 ${
          isActive
            ? "bg-zinc-900 text-white shadow-sm"
            : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50 bg-white border border-zinc-200"
        }`}
      >
        {label}
        <span className={`text-xs px-2 py-0.5 rounded-full ${isActive ? "bg-zinc-700 text-zinc-200" : "bg-zinc-100 text-zinc-500"}`}>
          {count}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-8">
      {/* Custom Tabs Navigation */}
      <div className="flex flex-wrap gap-3 pb-4">
        <TabButton value="draft" label="Drafts" />
        <TabButton value="published" label="Published" />
        <TabButton value="archived" label="Archived" />
      </div>

      {/* Posts Grid */}
      {filteredPosts.length === 0 ? (
        <div className="text-center py-20 bg-zinc-50 border border-zinc-100 rounded-2xl flex flex-col items-center justify-center space-y-4">
          <FileText className="w-10 h-10 text-zinc-300" />
          <div>
            <h3 className="text-lg font-semibold text-zinc-700">No {activeTab} posts</h3>
            <p className="text-zinc-500 text-sm mt-1">Start writing your next big article!</p>
          </div>
          <Link href="/posts/create">
            <Button className="bg-white border border-zinc-200 text-zinc-900 hover:bg-zinc-50 rounded-full px-6 mt-2 shadow-none font-medium">
              Create a Post
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPosts.map((post) => (
            <div
              key={post.id}
              className="group flex flex-col justify-between bg-white overflow-hidden transition-all duration-300"
            >
              {/* Cover Image & Category Overlays */}
              <div className="relative aspect-[4/3] bg-zinc-100 overflow-hidden rounded-xl mb-4 border border-zinc-100">
                {post.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-300">
                    <FileText className="w-8 h-8 opacity-50" />
                  </div>
                )}
                {/* Categories */}
                <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5 z-10">
                  {post.categories.map(({ category }) => (
                    <span
                      key={category.slug}
                      className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest bg-white/90 backdrop-blur-md text-zinc-700 rounded-sm"
                    >
                      {category.name}
                    </span>
                  ))}
                </div>
              </div>

              {/* Title & Metadata */}
              <div className="flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center text-zinc-500 text-xs gap-2 uppercase tracking-wider font-medium">
                    <span>{formatDate(post.createdAt)}</span>
                  </div>
                  <h3 className="font-semibold text-xl text-zinc-900 leading-snug line-clamp-2 group-hover:text-zinc-600 transition-colors">
                    {post.title}
                  </h3>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 mt-6 pt-5 border-t border-zinc-100">
                  {/* View Post Detail Link */}
                  {post.status === "published" && (
                    <Link
                      href={`/posts/${post.slug}`}
                      className="p-2 rounded-lg bg-zinc-50 border border-zinc-200 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-all"
                      title="View Post"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>
                  )}

                  {/* Actions depending on status */}
                  {post.status === "draft" && (
                    <button
                      disabled={isPending}
                      onClick={() =>
                        handleUpdateStatus(
                          post.id,
                          post.title,
                          post.content,
                          post.coverImage,
                          post.categories.map((c) => (c.category as any).id),
                          "published"
                        )
                      }
                      className="p-2 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 transition-all cursor-pointer"
                      title="Publish"
                    >
                      <Globe className="w-4 h-4" />
                    </button>
                  )}

                  {post.status === "published" && (
                    <button
                      disabled={isPending}
                      onClick={() =>
                        handleUpdateStatus(
                          post.id,
                          post.title,
                          post.content,
                          post.coverImage,
                          post.categories.map((c) => (c.category as any).id),
                          "archived"
                        )
                      }
                      className="p-2 rounded-lg bg-zinc-50 border border-zinc-200 text-zinc-600 hover:bg-zinc-100 transition-all cursor-pointer"
                      title="Archive"
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                  )}

                  {post.status === "archived" && (
                    <button
                      disabled={isPending}
                      onClick={() =>
                        handleUpdateStatus(
                          post.id,
                          post.title,
                          post.content,
                          post.coverImage,
                          post.categories.map((c) => (c.category as any).id),
                          "draft"
                        )
                      }
                      className="p-2 rounded-lg bg-zinc-50 border border-zinc-200 text-zinc-600 hover:bg-zinc-100 transition-all cursor-pointer"
                      title="Convert to Draft"
                    >
                      <FileText className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    disabled={isPending}
                    onClick={() => handleDelete(post.id)}
                    className="p-2 rounded-lg bg-red-50 border border-red-100 text-red-600 hover:bg-red-500 hover:text-white transition-all ml-auto cursor-pointer"
                    title="Delete Post"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
