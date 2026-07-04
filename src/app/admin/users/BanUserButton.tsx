"use client";

import React, { useTransition } from "react";
import { toggleUserBanAction } from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";

interface BanUserButtonProps {
  userId: string;
  isBanned: boolean;
}

export default function BanUserButton({ userId, isBanned }: BanUserButtonProps) {
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    startTransition(async () => {
      const result = await toggleUserBanAction(userId, !isBanned);
      if (result.error) {
        alert(result.error);
      }
    });
  };

  return (
    <Button
      onClick={handleToggle}
      disabled={isPending}
      variant="outline"
      className={`text-xs px-3 py-1 h-auto rounded-lg ${
        isBanned
          ? "border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10"
          : "border-red-500/50 text-red-400 hover:bg-red-500/10"
      }`}
    >
      {isPending ? "Updating..." : isBanned ? "Unban User" : "Ban User"}
    </Button>
  );
}
