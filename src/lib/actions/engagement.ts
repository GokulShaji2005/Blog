"use server";

import { db } from "@/db";
import { comments, likes } from "@/db/schema";
import { auth } from "@/auth";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function addCommentAction(postId: string, content: string, postSlug: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "You must be logged in to comment." };
  }

  if (!content.trim()) {
    return { error: "Comment cannot be empty." };
  }

  try {
    await db.insert(comments).values({
      postId,
      userId: session.user.id,
      content,
    });

    revalidatePath(`/posts/${postSlug}`);
    return { success: true };
  } catch (error: any) {
    console.error("Failed to add comment:", error);
    return { error: error.message || "Failed to add comment." };
  }
}

export async function toggleLikeAction(postId: string, postSlug: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "You must be logged in to like." };
  }

  try {
    const existingLike = await db.query.likes.findFirst({
      where: and(eq(likes.postId, postId), eq(likes.userId, session.user.id)),
    });

    if (existingLike) {
      await db.delete(likes).where(
        and(eq(likes.postId, postId), eq(likes.userId, session.user.id))
      );
    } else {
      await db.insert(likes).values({
        postId,
        userId: session.user.id,
      });
    }

    revalidatePath(`/posts/${postSlug}`);
    return { success: true };
  } catch (error: any) {
    console.error("Failed to toggle like:", error);
    return { error: error.message || "Failed to toggle like." };
  }
}
