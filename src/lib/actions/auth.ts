"use server";

import { db } from "@/db";
import { users, sessions } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { signIn, signOut } from "@/auth";
import argon2 from "argon2";
import { AuthError } from "next-auth";

/**
 * Signs up a user by creating an account.
 */
export async function signUpAction(formData: FormData) {
  const name = formData.get("name") as string;
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;

  if (!name || !username || !password) {
    return { error: "Name, username, and password are required" };
  }

  try {
    // Check if user already exists
    const existingUser = await db.query.users.findFirst({
      where: eq(users.username, username),
    });

    if (existingUser) {
      return { error: "An account with this username already exists" };
    }

    const passwordHash = await argon2.hash(password);

    await db.insert(users).values({
      name,
      username,
      passwordHash,
      role: "user",
      banned: false,
    });

    return { success: "Account created successfully. Please login." };
  } catch (error: any) {
    console.error("Signup error:", error);
    return { error: error.message || "An error occurred during signup" };
  }
}

/**
 * Logs in a user.
 */
export async function loginAction(formData: FormData) {
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;

  if (!username || !password) {
    return { error: "Username and password are required" };
  }

  try {
    await signIn("credentials", {
      username,
      password,
      redirectTo: "/",
    });
    return { success: true };
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { error: "Invalid username or password" };
        default:
          return { error: error.cause?.err?.message || "Authentication failed" };
      }
    }
    // Next.js redirect throws an error, which is caught here. We should rethrow it.
    throw error;
  }
}

/**
 * Logs out the current user.
 */
export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}
