"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { users, posts, sessions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

// Ensure the caller is an admin
async function ensureAdmin() {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    throw new Error("Unauthorized: Admin access required.");
  }
}

export async function toggleUserBanAction(userId: string, isBanned: boolean) {
  try {
    await ensureAdmin();

    // Update the user's ban status
    await db
      .update(users)
      .set({ banned: isBanned })
      .where(eq(users.id, userId));

    // If we are banning the user, immediately revoke all their active sessions
    if (isBanned) {
      await db.delete(sessions).where(eq(sessions.userId, userId));
    }

    revalidatePath("/admin/users");
    return { success: `User has been successfully ${isBanned ? "banned" : "unbanned"}.` };
  } catch (error: any) {
    console.error("Failed to toggle ban status:", error);
    return { error: error.message || "Failed to update user status." };
  }
}

export async function deletePostAdminAction(postId: string) {
  try {
    await ensureAdmin();

    await db.delete(posts).where(eq(posts.id, postId));

    revalidatePath("/admin/posts");
    return { success: "Post deleted successfully." };
  } catch (error: any) {
    console.error("Failed to delete post:", error);
    return { error: error.message || "Failed to delete post." };
  }
}
