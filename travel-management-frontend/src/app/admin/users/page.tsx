
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AdminUser,
  getAllUsers,
  updateUserRole,
} from "@/services/api";

export default function AdminUsersPage() {
  const router = useRouter();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);

  const [currentAdminId, setCurrentAdminId] = useState<number | null>(null);

  const loadUsers = useCallback(async (token: string) => {
    try {
      setError("");
      const data = await getAllUsers(token);
      setUsers(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load users"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const role = sessionStorage.getItem("role");
    const userId = sessionStorage.getItem("userId");

    if (!token || role !== "Admin") {
      router.replace(role ? "/" : "/login");
      return;
    }

    if (userId) {
      setCurrentAdminId(Number(userId));
    }

    loadUsers(token);
  }, [router, loadUsers]);

  const handleRoleChange = async (user: AdminUser) => {
    const token = sessionStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    const newRole = user.role === "Admin" ? "User" : "Admin";

    const confirmed = window.confirm(
      `Are you sure you want to change ${user.name}'s role from ${user.role} to ${newRole}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingUserId(user.id);
      setError("");
      setSuccess("");

      await updateUserRole(token, user.id, newRole);

      setSuccess(`${user.name}'s role has been changed to ${newRole}.`);

      await loadUsers(token);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update user role."
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  const filteredUsers = users.filter((user) => {
    const searchText = search.toLowerCase();

    return (
      user.name.toLowerCase().includes(searchText) ||
      user.email.toLowerCase().includes(searchText) ||
      user.role.toLowerCase().includes(searchText)
    );
  });

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f3f6f6] p-10">
        Loading users...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f6f6] px-6 py-12">
      <div className="mx-auto max-w-6xl">

        <button
          onClick={() => router.push("/admin")}
          className="mb-6 font-semibold text-[#0f777b]"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#12262b]">
            Manage Users
          </h1>

          <p className="mt-2 text-gray-600">
            View customers and manage administrator roles.
          </p>
        </div>

        {/* User Statistics */}
        <div className="mb-8 grid gap-5 md:grid-cols-3">

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Total Users</p>
            <h2 className="mt-2 text-3xl font-bold text-[#12262b]">
              {users.length}
            </h2>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Customers</p>
            <h2 className="mt-2 text-3xl font-bold text-[#12262b]">
              {users.filter((user) => user.role === "User").length}
            </h2>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Admins</p>
            <h2 className="mt-2 text-3xl font-bold text-[#12262b]">
              {users.filter((user) => user.role === "Admin").length}
            </h2>
          </div>

        </div>

        {/* Users Table */}
        <section className="rounded-2xl bg-white p-6 shadow-sm">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-[#12262b]">
              Registered Users
            </h2>

            <input
              type="text"
              placeholder="Search name, email or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-gray-200 p-3 text-[#12262b] outline-none focus:border-[#0f777b] md:w-80"
            />
          </div>

          {error && (
            <p className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">
              {error}
            </p>
          )}

          {success && (
            <p className="mb-4 rounded-lg bg-teal-50 p-3 text-teal-700">
              {success}
            </p>
          )}

          {filteredUsers.length === 0 ? (
            <p className="py-8 text-center text-gray-500">
              No users found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">

                <thead>
                  <tr className="border-b text-sm text-gray-500">
                    <th className="p-4">ID</th>
                    <th className="p-4">Name</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b last:border-0"
                    >
                      <td className="p-4 text-gray-500">
                        #{user.id}
                      </td>

                      <td className="p-4 font-semibold text-[#12262b]">
                        {user.name}
                        {user.id === currentAdminId && (
                          <span className="ml-2 text-xs text-gray-400">
                            (You)
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-gray-600">
                        {user.email}
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            user.role === "Admin"
                              ? "bg-purple-100 text-purple-700"
                              : "bg-teal-100 text-teal-700"
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>

                      <td className="p-4">
                        {user.id === currentAdminId ? (
                          <span className="text-sm text-gray-400">
                            Your account
                          </span>
                        ) : (
                          <button
                            onClick={() => handleRoleChange(user)}
                            disabled={updatingUserId !== null}
                            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              user.role === "Admin"
                                ? "bg-orange-500 hover:bg-orange-600"
                                : "bg-[#0f777b] hover:bg-[#0c6266]"
                            }`}
                          >
                            {updatingUserId === user.id
                              ? "Updating..."
                              : user.role === "Admin"
                                ? "Demote to User"
                                : "Promote to Admin"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

        </section>

      </div>
    </main>
  );
}
