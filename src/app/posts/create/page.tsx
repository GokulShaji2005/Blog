import React from "react";
import Link from "next/link";
import { db } from "@/db";
import { categories } from "@/db/schema";
import CreatePostForm from "./CreatePostForm";
import { ArrowLeft } from "lucide-react";

export default async function CreatePostPage() {
  // Query all available categories from DB
  const allCategories = await db.select().from(categories);

  return (
    <div className="min-h-screen bg-white text-zinc-900 selection:bg-zinc-900 selection:text-white pb-16">
      {/* Navigation Header */}
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link
            href="/my-posts"
            className="flex items-center gap-2 text-zinc-500 hover:text-zinc-900 transition-colors group font-medium text-sm"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight text-zinc-900">
              Antigravity<span className="text-zinc-400">.</span>
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 mt-16">
        <div className="mb-12 border-b border-zinc-100 pb-8">
          <h1 className="text-4xl font-bold tracking-tight text-zinc-900 mb-2">
            Write a New Post
          </h1>
          <p className="text-zinc-500 font-light">
            Draft your article here. You can edit, categorize, and publish it later.
          </p>
        </div>

        <CreatePostForm categories={allCategories} />
      </main>
    </div>
  );
}
