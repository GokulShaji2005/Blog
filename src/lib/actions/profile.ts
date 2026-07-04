"use server";

import { auth } from "@/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function updateProfileAction(formData: FormData) {
  const session = await auth();
  
  if (!session?.user?.id) {
    return { error: "You must be logged in to update your profile" };
  }

  const name = formData.get("name") as string;
  const bio = formData.get("bio") as string;

  if (!name || name.trim() === "") {
    return { error: "Name cannot be empty" };
  }

  try {
    await db
      .update(users)
      .set({
        name: name.trim(),
        bio: bio ? bio.trim() : null,
      })
      .where(eq(users.id, session.user.id));

    revalidatePath("/profile");
    
    return { success: "Profile updated successfully!" };
  } catch (error: any) {
    console.error("Failed to update profile:", error);
    return { error: "An unexpected error occurred while updating your profile." };
  }
}
