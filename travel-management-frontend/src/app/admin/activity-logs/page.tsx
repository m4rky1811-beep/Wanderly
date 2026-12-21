
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ActivityLog, getActivityLogs } from "@/services/api";

export default function ActivityLogsPage() {
  const router = useRouter();

  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadLogs = async (token: string, isRefresh = false) => {
    try {
      setError("");

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const data = await getActivityLogs(token, 50);
      setLogs(data);
    } catch (err) {
      console.error("Activity Logs Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load activity logs."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const role = sessionStorage.getItem("role");

    if (!token) {
      router.replace("/login");
      return;
    }

    if (role?.toLowerCase() !== "admin") {
      router.replace("/");
      return;
    }

    loadLogs(token);
  }, [router]);

  const handleRefresh = () => {
    const token = sessionStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    loadLogs(token, true);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f3f6f6] flex items-center justify-center">
        <p className="text-gray-600 font-medium">
          Loading activity logs...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f6f6] px-5 py-10 md:px-10">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-[#0f777b]">
              Wanderly Management
            </p>

            <h1 className="text-3xl font-bold text-[#12262b] md:text-4xl">
              Activity Logs
            </h1>

            <p className="mt-2 text-gray-500">
              Monitor administrative activities across your platform.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => router.push("/admin")}
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 font-semibold text-[#12262b] hover:bg-gray-50"
            >
              Back to Dashboard
            </button>

            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="rounded-xl bg-[#0f777b] px-5 py-3 font-semibold text-white hover:bg-[#0c6266] disabled:opacity-50"
            >
              {refreshing ? "Refreshing..." : "Refresh Logs"}
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
            <button
              onClick={handleRefresh}
              className="ml-3 font-semibold underline"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Activity Summary */}
        <div className="mb-8 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">
              Total Activities Loaded
            </p>
            <h2 className="mt-3 text-3xl font-bold text-[#0f777b]">
              {logs.length}
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              Latest 50 activity records
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">
              Latest Activity
            </p>
            <h2 className="mt-3 text-lg font-bold text-[#12262b]">
              {logs.length > 0
                ? logs[0].action
                : "No activities yet"}
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              {logs.length > 0
                ? formatDate(logs[0].createdAt)
                : "Activity records will appear here"}
            </p>
          </div>
        </div>

        {/* Activity Logs Table */}
        <section className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-[#12262b]">
              Recent Activities
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Showing the latest administrative actions.
            </p>
          </div>

          {logs.length === 0 ? (
            <div className="rounded-xl bg-gray-50 p-10 text-center">
              <h3 className="font-semibold text-gray-700">
                No activity logs found
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Administrative activities will appear here when recorded.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead>
                  <tr className="border-b text-sm text-gray-500">
                    <th className="pb-4 pr-4">Admin Name</th>
                    <th className="pb-4 pr-4">Action</th>
                    <th className="pb-4 pr-4">Details</th>
                    <th className="pb-4">Date & Time (IST)</th>
                  </tr>
                </thead>

                <tbody>
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      className="border-b last:border-0 hover:bg-gray-50"
                    >
                      <td className="py-5 pr-4 font-semibold text-[#12262b]">
                        {log.adminName || "Unknown Admin"}
                      </td>

                      <td className="py-5 pr-4">
                        <span className="inline-block rounded-full bg-[#e6f3f3] px-3 py-1.5 text-xs font-semibold text-[#0f777b]">
                          {log.action}
                        </span>
                      </td>

                      <td className="max-w-md py-5 pr-4 text-sm text-gray-600">
                        {log.details || "-"}
                      </td>

                      <td className="py-5 text-sm text-gray-500">
                        {formatDate(log.createdAt)}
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
