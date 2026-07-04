"use client";

import React, { useState, useTransition } from "react";
import { Heart, MessageSquare, Send } from "lucide-react";
import { addCommentAction, toggleLikeAction } from "@/lib/actions/engagement";
import { Button } from "@/components/ui/button";

interface EngagementSectionProps {
  postId: string;
  postSlug: string;
  initialLikes: { userId: string }[];
  initialComments: {
    id: string;
    content: string;
    createdAt: Date;
    user: { name: string | null };
  }[];
  currentUserId: string | null;
}

export default function EngagementSection({
  postId,
  postSlug,
  initialLikes,
  initialComments,
  currentUserId,
}: EngagementSectionProps) {
  const [isPending, startTransition] = useTransition();
  const [commentContent, setCommentContent] = useState("");
  const [error, setError] = useState<string | null>(null);

  const hasLiked = currentUserId ? initialLikes.some((like) => like.userId === currentUserId) : false;

  const handleLike = () => {
    if (!currentUserId) {
      alert("Please log in to like this post.");
      return;
    }
    startTransition(async () => {
      await toggleLikeAction(postId, postSlug);
    });
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      alert("Please log in to comment.");
      return;
    }
    if (!commentContent.trim()) return;

    setError(null);
    startTransition(async () => {
      const res = await addCommentAction(postId, commentContent, postSlug);
      if (res.error) {
        setError(res.error);
      } else {
        setCommentContent("");
      }
    });
  };

  return (
    <div className="border-t border-zinc-200 pt-8 mt-12">
      {/* Action Bar */}
      <div className="flex items-center gap-6 mb-10">
        <button
          onClick={handleLike}
          disabled={isPending}
          className={`flex items-center gap-2 group transition-colors ${
            hasLiked ? "text-red-500" : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          <div
            className={`p-3 rounded-full transition-colors ${
              hasLiked ? "bg-red-50" : "bg-zinc-50 group-hover:bg-zinc-100"
            }`}
          >
            <Heart
              className={`w-5 h-5 transition-transform group-hover:scale-110 ${
                hasLiked ? "fill-red-500 text-red-500" : ""
              }`}
            />
          </div>
          <span className="font-medium">{initialLikes.length} Likes</span>
        </button>

        <div className="flex items-center gap-2 text-zinc-500">
          <div className="p-3 rounded-full bg-zinc-50">
            <MessageSquare className="w-5 h-5" />
          </div>
          <span className="font-medium">{initialComments.length} Comments</span>
        </div>
      </div>

      {/* Comments Section */}
      <div className="space-y-8">
        <h3 className="text-xl font-bold text-zinc-900">Comments</h3>

        {/* Comment Form */}
        <form onSubmit={handleCommentSubmit} className="relative">
          {error && <div className="mb-2 text-sm text-red-500">{error}</div>}
          <textarea
            value={commentContent}
            onChange={(e) => setCommentContent(e.target.value)}
            disabled={isPending || !currentUserId}
            placeholder={
              currentUserId
                ? "Write a thoughtful comment..."
                : "Please log in to leave a comment."
            }
            className="w-full min-h-[120px] p-5 pb-16 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 transition-all resize-none text-sm"
          />
          <div className="absolute bottom-4 right-4">
            <Button
              type="submit"
              disabled={isPending || !currentUserId || !commentContent.trim()}
              className="rounded-full px-5 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium shadow-none transition-all"
            >
              <Send className="w-3.5 h-3.5 mr-2" />
              {isPending ? "Posting..." : "Post"}
            </Button>
          </div>
        </form>

        {/* Comment List */}
        <div className="space-y-6 mt-8">
          {initialComments.length > 0 ? (
            initialComments.map((comment) => (
              <div
                key={comment.id}
                className="pb-6 border-b border-zinc-100 last:border-0"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600 font-medium border border-zinc-200 text-sm">
                    {comment.user.name ? comment.user.name[0].toUpperCase() : "A"}
                  </div>
                  <div>
                    <h4 className="font-medium text-zinc-900 text-sm">
                      {comment.user.name || "Anonymous"}
                    </h4>
                    <p className="text-[11px] text-zinc-400">
                      {new Date(comment.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                <p className="text-zinc-700 text-sm leading-relaxed whitespace-pre-wrap">{comment.content}</p>
              </div>
            ))
          ) : (
            <p className="text-zinc-500 italic text-sm">No comments yet. Be the first to share your thoughts!</p>
          )}
        </div>
      </div>
    </div>
  );
}
