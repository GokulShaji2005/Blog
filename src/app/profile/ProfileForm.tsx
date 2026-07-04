"use client";

import React, { useState, useTransition } from "react";
import { updateProfileAction } from "@/lib/actions/profile";
import { Button } from "@/components/ui/button";
import { User } from "lucide-react";

interface ProfileFormProps {
  user: {
    name: string | null;
    bio: string | null;
  };
}

export default function ProfileForm({ user }: ProfileFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData(event.currentTarget);
    
    startTransition(async () => {
      const response = await updateProfileAction(formData);
      if (response?.error) {
        setError(response.error);
      } else if (response?.success) {
        setSuccess(response.success);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 text-sm">
          {success}
        </div>
      )}

      <div>
        <label htmlFor="name" className="block text-sm font-semibold text-zinc-900 mb-2">
          Full Name
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <User className="h-4 w-4 text-zinc-400" />
          </div>
          <input
            id="name"
            name="name"
            type="text"
            required
            defaultValue={user.name || ""}
            disabled={isPending}
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 transition-all disabled:opacity-50 shadow-none text-sm"
            placeholder="Your name"
          />
        </div>
      </div>

      <div>
        <label htmlFor="bio" className="block text-sm font-semibold text-zinc-900 mb-2">
          Bio
        </label>
        <textarea
          id="bio"
          name="bio"
          rows={5}
          defaultValue={user.bio || ""}
          disabled={isPending}
          className="w-full px-4 py-3 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 transition-all disabled:opacity-50 resize-none shadow-none text-sm"
          placeholder="Tell us a little bit about yourself..."
        />
        <p className="mt-2 text-xs text-zinc-500">
          Brief description for your profile. URLs are hyperlinked.
        </p>
      </div>

      <div className="pt-6 border-t border-zinc-100">
        <Button
          type="submit"
          disabled={isPending}
          className="px-8 py-6 rounded-full bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-sm shadow-none transition-all transform active:scale-[0.98]"
        >
          {isPending ? "Saving Changes..." : "Save Profile"}
        </Button>
      </div>
    </form>
  );
}
