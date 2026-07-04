"use client";

import React, { useTransition } from "react";
import { deletePostAdminAction } from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

interface DeletePostButtonProps {
  postId: string;
}

export default function DeletePostButton({ postId }: DeletePostButtonProps) {
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!window.confirm("Are you sure you want to delete this post permanently?")) {
      return;
    }

    startTransition(async () => {
      const result = await deletePostAdminAction(postId);
      if (result.error) {
        alert(result.error);
      }
    });
  };

  return (
    <Button
      onClick={handleDelete}
      disabled={isPending}
      variant="outline"
      className="text-xs px-2 py-1 h-auto rounded-lg border-red-500/50 text-red-400 hover:bg-red-500/10"
      title="Delete Post"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </Button>
  );
}
