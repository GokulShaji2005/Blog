import React from "react";
import { db } from "@/db";
import { users } from "@/db/schema";
import { desc } from "drizzle-orm";
import BanUserButton from "./BanUserButton";

export default async function AdminUsersPage() {
  const allUsers = await db.query.users.findMany({
    orderBy: [desc(users.createdAt)],
  });

  return (
    <div>
      <div className="mb-8 border-b border-zinc-100 pb-6">
        <h1 className="text-3xl font-bold text-zinc-900 tracking-tight">Manage Users</h1>
        <p className="text-zinc-500 mt-2 font-light">View and manage all registered users.</p>
      </div>

      <div className="bg-white border border-zinc-200 shadow-sm rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-600">
            <thead className="text-xs uppercase bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-medium tracking-wider">
              <tr>
                <th scope="col" className="px-6 py-4 font-semibold">User</th>
                <th scope="col" className="px-6 py-4 font-semibold">Role</th>
                <th scope="col" className="px-6 py-4 font-semibold">Status</th>
                <th scope="col" className="px-6 py-4 font-semibold">Joined</th>
                <th scope="col" className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {allUsers.map((user) => (
                <tr key={user.id} className="hover:bg-zinc-50/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="font-semibold text-zinc-900">{user.name || "Unknown"}</span>
                      <span className="text-zinc-500 text-xs mt-0.5">@{user.username}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-widest ${
                        user.role === "admin"
                          ? "bg-zinc-900 text-white"
                          : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {user.banned ? (
                      <span className="inline-flex items-center gap-1.5 text-zinc-500 text-xs font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-zinc-400"></span>
                        Banned
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-zinc-900 text-xs font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-zinc-900"></span>
                        Active
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-zinc-500">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    {user.role !== "admin" && (
                      <BanUserButton userId={user.id} isBanned={user.banned} />
                    )}
                  </td>
                </tr>
              ))}
              {allUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-zinc-500">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
