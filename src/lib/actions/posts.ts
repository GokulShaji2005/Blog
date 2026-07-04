"use server";

import { db } from "@/db";
import { posts, postCategoriesLink, categories, users } from "@/db/schema";
import { eq, and, ne } from "drizzle-orm";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { getSignedUploadParams, SignedUploadParams } from "../cloudinary";

// Helper to generate a URL-friendly slug
function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/[^\w\-]+/g, "") // Remove all non-word chars
    .replace(/\-\-+/g, "-") // Replace multiple - with single -
    .replace(/^-+/, "") // Trim - from start
    .replace(/-+$/, ""); // Trim - from end
}

/**
 * Generates a unique slug for a post.
 */
async function generateUniqueSlug(title: string, currentPostId?: string): Promise<string> {
  const baseSlug = slugify(title) || "untitled-post";
  let slug = baseSlug;
  let isUnique = false;
  let counter = 0;

  while (!isUnique) {
    const existing = await db.query.posts.findFirst({
      where: currentPostId
        ? and(eq(posts.slug, slug), ne(posts.id, currentPostId))
        : eq(posts.slug, slug),
    });

    if (!existing) {
      isUnique = true;
    } else {
      counter++;
      const randomSuffix = Math.random().toString(36).substring(2, 6);
      slug = `${baseSlug}-${randomSuffix}`;
    }

    // Safeguard to prevent infinite loops
    if (counter > 10) {
      slug = `${baseSlug}-${Date.now()}`;
      break;
    }
  }

  return slug;
}

/**
 * Server Action wrapper to get signed Cloudinary upload params.
 */
export async function getCloudinaryUploadParamsAction(): Promise<SignedUploadParams> {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }
  return getSignedUploadParams();
}

/**
 * Creates a new blog post.
 */
export async function createPostAction(
  title: string,
  content: string,
  coverImage: string | null,
  categoryIds: string[]
) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "You must be logged in to create a post." };
  }

  if (!title.trim()) {
    return { error: "Title is required." };
  }

  try {
    const slug = await generateUniqueSlug(title);

    const [inserted] = await db
      .insert(posts)
      .values({
        title,
        slug,
        content,
        coverImage,
        status: "draft",
        authorId: session.user.id,
      })
      .returning();

    if (categoryIds.length > 0) {
      const links = categoryIds.map((catId) => ({
        postId: inserted.id,
        categoryId: catId,
      }));
      await db.insert(postCategoriesLink).values(links);
    }
    const newPost = inserted;

    revalidatePath("/my-posts");
    revalidatePath("/");

    return { success: true, post: newPost };
  } catch (error: any) {
    console.error("Failed to create post:", error);
    return { error: error.message || "An error occurred while creating the post." };
  }
}

/**
 * Updates an existing blog post.
 */
export async function updatePostAction(
  postId: string,
  title: string,
  content: string,
  coverImage: string | null,
  categoryIds: string[],
  status: "draft" | "published" | "archived"
) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "You must be logged in to update a post." };
  }

  if (!title.trim()) {
    return { error: "Title is required." };
  }

  try {
    // Check ownership or admin status
    const existingPost = await db.query.posts.findFirst({
      where: eq(posts.id, postId),
    });

    if (!existingPost) {
      return { error: "Post not found." };
    }

    const isAdmin = session.user.role === "admin";
    if (existingPost.authorId !== session.user.id && !isAdmin) {
      return { error: "You do not have permission to update this post." };
    }

    const newSlug = await generateUniqueSlug(title, postId);

    await db
      .update(posts)
      .set({
        title,
        slug: newSlug,
        content,
        coverImage,
        status,
        updatedAt: new Date(),
      })
      .where(eq(posts.id, postId));

    // Remove existing category connections
    await db.delete(postCategoriesLink).where(eq(postCategoriesLink.postId, postId));

    // Re-add new category connections
    if (categoryIds.length > 0) {
      const links = categoryIds.map((catId) => ({
        postId,
        categoryId: catId,
      }));
      await db.insert(postCategoriesLink).values(links);
    }

    revalidatePath(`/posts/${newSlug}`);
    revalidatePath("/my-posts");
    revalidatePath("/");

    return { success: true, slug: newSlug };
  } catch (error: any) {
    console.error("Failed to update post:", error);
    return { error: error.message || "An error occurred while updating the post." };
  }
}

/**
 * Deletes a blog post.
 */
export async function deletePostAction(postId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "You must be logged in to delete a post." };
  }

  try {
    const existingPost = await db.query.posts.findFirst({
      where: eq(posts.id, postId),
    });

    if (!existingPost) {
      return { error: "Post not found." };
    }

    const isAdmin = session.user.role === "admin";
    if (existingPost.authorId !== session.user.id && !isAdmin) {
      return { error: "You do not have permission to delete this post." };
    }

    await db.delete(posts).where(eq(posts.id, postId));

    revalidatePath("/my-posts");
    revalidatePath("/");

    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete post:", error);
    return { error: error.message || "An error occurred while deleting the post." };
  }
}

/**
 * Increments the view count for a post.
 */
export async function incrementViewCountAction(postId: string) {
  try {
    // using raw sql increment could be better, but we can just use Drizzle's sql
    const { sql } = await import("drizzle-orm");
    await db
      .update(posts)
      .set({ views: sql`${posts.views} + 1` })
      .where(eq(posts.id, postId));
  } catch (error) {
    // Silently fail view count increment, not critical
    console.error("Failed to increment views:", error);
  }
}
