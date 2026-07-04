import React from "react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserCircle2 } from "lucide-react";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  // Session user should have name and bio as extended in auth.ts
  const user = {
    name: session.user.username || null,
    bio: session.user.bio || null,
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 selection:bg-zinc-900 selection:text-white py-12 relative overflow-hidden">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-zinc-500 hover:text-zinc-900 mb-8 transition-colors group font-medium"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Home
        </Link>

        <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-8 sm:p-12">
            <div className="flex items-center gap-6 mb-8 pb-8 border-b border-zinc-100">
              <div className="w-20 h-20 rounded-full bg-zinc-100 flex items-center justify-center border border-zinc-200 text-zinc-400">
                <UserCircle2 className="w-10 h-10" />
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
                  Your Profile
                </h1>
                <p className="text-zinc-500 mt-1 font-light">
                  Manage your public profile information
                </p>
              </div>
            </div>

            <div className="max-w-xl">
              <ProfileForm user={user} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
