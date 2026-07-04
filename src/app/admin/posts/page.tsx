import React from "react";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { desc } from "drizzle-orm";
import DeletePostButton from "./DeletePostButton";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

export default async function AdminPostsPage() {
  const allPosts = await db.query.posts.findMany({
    orderBy: [desc(posts.createdAt)],
    with: {
      author: true,
    },
  });

  return (
    <div>
      <div className="mb-8 border-b border-zinc-100 pb-6">
        <h1 className="text-3xl font-bold text-zinc-900 tracking-tight">Manage Posts</h1>
        <p className="text-zinc-500 mt-2 font-light">View and manage all posts across the platform.</p>
      </div>

      <div className="bg-white border border-zinc-200 shadow-sm rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-600">
            <thead className="text-xs uppercase bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-medium tracking-wider">
              <tr>
                <th scope="col" className="px-6 py-4 font-semibold">Title</th>
                <th scope="col" className="px-6 py-4 font-semibold">Author</th>
                <th scope="col" className="px-6 py-4 font-semibold">Status</th>
                <th scope="col" className="px-6 py-4 font-semibold">Date</th>
                <th scope="col" className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {allPosts.map((post) => (
                <tr key={post.id} className="hover:bg-zinc-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex flex-col max-w-xs">
                      <span className="font-semibold text-zinc-900 truncate" title={post.title}>
                        {post.title}
                      </span>
                      <span className="text-zinc-500 text-xs mt-0.5 truncate">/{post.slug}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-zinc-700 font-medium">{post.author.name || "Unknown"}</span>
                      <span className="text-zinc-500 text-xs mt-0.5">@{post.author.username}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-widest ${
                        post.status === "published"
                          ? "bg-zinc-900 text-white"
                          : post.status === "draft"
                          ? "bg-zinc-100 text-zinc-600 border border-zinc-200"
                          : "bg-zinc-50 text-zinc-500 border border-zinc-200"
                      }`}
                    >
                      {post.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-zinc-500">
                    {new Date(post.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/posts/${post.slug}`}
                        target="_blank"
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
                        title="View Post"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                      <DeletePostButton postId={post.id} />
                    </div>
                  </td>
                </tr>
              ))}
              {allPosts.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-zinc-500">
                    No posts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
