import React from "react";
import Link from "next/link";
import { Users, FileText, LayoutDashboard, ArrowLeft } from "lucide-react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-white flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-200 bg-white/80 backdrop-blur-md hidden md:flex flex-col z-20">
        <div className="p-6">
          <Link href="/" className="flex items-center gap-2 group mb-8">
            <span className="text-xl font-bold tracking-tight text-zinc-900">
              Antigravity<span className="text-zinc-400">.</span>
            </span>
          </Link>
          <div className="text-xs font-semibold tracking-widest uppercase text-zinc-400 mb-4 px-3">
            Admin Controls
          </div>
          <nav className="space-y-1">
            <Link
              href="/admin"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 transition-colors"
            >
              <LayoutDashboard className="w-4 h-4" />
              Overview
            </Link>
            <Link
              href="/admin/users"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 transition-colors"
            >
              <Users className="w-4 h-4" />
              Users
            </Link>
            <Link
              href="/admin/posts"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 transition-colors"
            >
              <FileText className="w-4 h-4" />
              Posts
            </Link>
          </nav>
        </div>
        <div className="mt-auto p-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-900 transition-colors font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to App
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-zinc-50 selection:bg-zinc-900 selection:text-white">
        <div className="p-8 md:p-12 max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
