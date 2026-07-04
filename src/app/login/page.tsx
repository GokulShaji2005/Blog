"use client";

import React, { useState, useTransition, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loginAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";

function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const searchParams = useSearchParams();

  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const username = formData.get("username") as string;
    const password = formData.get("password") as string;

    if (!username?.trim() || !password) {
      setError("Please fill in all fields.");
      return;
    }

    startTransition(async () => {
      formData.set("callbackUrl", callbackUrl);
      
      try {
        const response = await loginAction(formData);
        if (response?.error) {
          setError(response.error);
        }
      } catch (err: any) {
        if (err.message && !err.message.includes("NEXT_REDIRECT")) {
          setError(err.message);
        }
      }
    });
  };

  return (
    <div className="bg-white/80 backdrop-blur-xl border border-slate-200 rounded-2xl p-8 shadow-xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 text-sm">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="username" className="block text-sm font-semibold text-zinc-900 mb-2">
            Username
          </label>
          <input
            id="username"
            name="username"
            type="text"
            required
            disabled={isPending}
            placeholder="johndoe"
            className="w-full px-4 py-3 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="password" className="block text-sm font-semibold text-zinc-900">
              Password
            </label>
          </div>
          <input
            id="password"
            name="password"
            type="password"
            required
            disabled={isPending}
            placeholder="••••••••"
            className="w-full px-4 py-3 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          />
        </div>

        <Button
          type="submit"
          disabled={isPending}
          className="w-full py-6 rounded-full bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-sm shadow-none transition-all transform active:scale-[0.98]"
        >
          {isPending ? "Logging in..." : "Log In"}
        </Button>
      </form>

      <div className="mt-8 text-center border-t border-zinc-100 pt-6">
        <p className="text-sm text-zinc-500">
          New here?{" "}
          <Link
            href="/signup"
            className="font-semibold text-zinc-900 hover:underline transition-colors"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12 text-zinc-900 selection:bg-zinc-900 selection:text-white sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="w-full max-w-md space-y-8 z-10">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 group mb-6">
            <span className="text-2xl font-bold tracking-tight text-zinc-900">
              Gravity<span className="text-zinc-400">.</span>
            </span>
          </Link>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            Welcome back
          </h2>
          <p className="mt-2 text-sm text-zinc-500 font-light">
            Log in to manage your blog posts and comments
          </p>
        </div>

        <Suspense fallback={
          <div className="bg-white/80 backdrop-blur-xl border border-zinc-200 rounded-2xl p-8 shadow-xl text-center text-zinc-500">
            Loading...
          </div>
        }>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
