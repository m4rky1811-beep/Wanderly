"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Booking,
  BookingPagedResponse,
  ActivityLog,
  DashboardSummary,
  getDashboardSummary,
  getPagedBookings,
  getPendingBookings,
  getBookingActivityLogs,
  approveBooking,
  rejectBooking,
} from "@/services/api";

type BookingWithDetails = Booking & {
  cancellationReason?: string | null;
};

export default function AdminDashboard() {
  const router = useRouter();

  // Dashboard data
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [pendingBookings, setPendingBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    bookingId: number;
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [error, setError] = useState("");

  // All Bookings filters and pagination
  const [filter, setFilter] = useState("All");
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 10;
  const [pagedBookings, setPagedBookings] =
    useState<BookingPagedResponse | null>(null);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [selectedBooking, setSelectedBooking] =
    useState<BookingWithDetails | null>(null);
    const [bookingHistory, setBookingHistory] = useState<ActivityLog[]>([]);
const [historyLoading, setHistoryLoading] = useState(false);
const [historyError, setHistoryError] = useState("");

  // Load aggregate statistics, recent bookings, and pending approvals.
  const loadDashboard = useCallback(async (token: string) => {
    try {
      setError("");

      const [summary, pending] = await Promise.all([
        getDashboardSummary(token),
        getPendingBookings(token),
      ]);
      setDashboard(summary);
      setPendingBookings(pending);
    } catch (err) {
      console.error(err);
      setError("Unable to load dashboard data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Load the current page of All Bookings from the backend.
  const loadPagedBookings = useCallback(async (token: string) => {
    try {
      setBookingsLoading(true);
      setError("");

      const result = await getPagedBookings(token, {
        status: filter === "All" ? undefined : filter,
        search: appliedSearch.trim() || undefined,
        travelDate: travelDate || undefined,
        pageNumber,
        pageSize,
      });

      setPagedBookings(result);
    } catch (err) {
      console.error(err);
      setError("Unable to load bookings. Please try again.");
    } finally {
      setBookingsLoading(false);
    }
  }, [filter, appliedSearch, travelDate, pageNumber]);

  // Check admin access and load the dashboard once.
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

    void loadDashboard(token);
  }, [router, loadDashboard]);

  // Reload the bookings table when its filters or page change.
  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const role = sessionStorage.getItem("role");

    if (!token || role?.toLowerCase() !== "admin") {
      return;
    }

    void loadPagedBookings(token);
  }, [loadPagedBookings]);

  const refreshDashboard = async () => {
    const token = sessionStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    await loadDashboard(token);
    await loadPagedBookings(token);
  };

  const handleBookingAction = async (
    bookingId: number,
    action: "approve" | "reject"
  ) => {
    const token = sessionStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this booking?`
    );

    if (!confirmed) return;

    try {
      setActionLoading(bookingId);
      setActionFeedback(null);

      if (action === "approve") {
        await approveBooking(token, bookingId);
      } else {
        await rejectBooking(token, bookingId);
      }

      setActionFeedback({
        bookingId,
        type: "success",
        message: `Booking #${bookingId} ${action === "approve" ? "approved" : "rejected"} successfully.`,
      });
      setPendingBookings((current) => current.filter((booking) => booking.id !== bookingId));
      await loadDashboard(token);
      await loadPagedBookings(token);
    } catch (err) {
      console.error(err);
      setActionFeedback({
        bookingId,
        type: "error",
        message: err instanceof Error
          ? err.message
          : `Could not ${action} this booking. Please try again.`,
      });
    } finally {
      setActionLoading(null);
    }
  };
  const handleViewBookingDetails = async (booking: BookingWithDetails) => {
  setSelectedBooking(booking);
  setBookingHistory([]);
  setHistoryError("");

  const token = sessionStorage.getItem("token");

  if (!token) {
    router.replace("/login");
    return;
  }

  try {
    setHistoryLoading(true);

    const history = await getBookingActivityLogs(token, booking.id);

    setBookingHistory(history);
  } catch (err) {
    console.error(err);
    setHistoryError("Unable to load booking history.");
  } finally {
    setHistoryLoading(false);
  }
};

  const applySearch = () => {
    setPageNumber(1);
    setAppliedSearch(searchInput.trim());
  };

  const totalBookings = dashboard?.totalBookings ?? 0;
  const confirmedBookings = dashboard?.confirmedBookings ?? 0;
  const confirmedRevenue = dashboard?.confirmedBookingValue ?? 0;

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  const statusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case "confirmed":
        return "bg-green-100 text-green-700";
      case "pending":
        return "bg-amber-100 text-amber-700";
      case "rejected":
        return "bg-red-100 text-red-700";
      case "cancelled":
        return "bg-gray-100 text-gray-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f3f6f6]">
        <p className="text-gray-600">Loading admin dashboard...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f6f6] px-5 py-10 md:px-10">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-[#0f777b]">
              Wanderly Management
            </p>
            <h1 className="text-3xl font-bold text-[#12262b] md:text-4xl">
              Admin Dashboard
            </h1>
            <p className="mt-2 text-gray-500">
              Manage bookings and monitor your travel business.
            </p>
          </div>

          {/* Dashboard Navigation */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => router.push("/admin/packages")}
              className="rounded-xl bg-[#0f777b] px-5 py-3 font-semibold text-white hover:bg-[#0c6266]"
            >
              Manage Packages
            </button>
            <button
              onClick={() => router.push("/admin/destinations")}
              className="rounded-xl bg-[#2563eb] px-5 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Manage Destinations
            </button>
            <button
              onClick={() => router.push("/admin/users")}
              className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white hover:bg-purple-700"
            >
              Manage Users
            </button>
            <button
              onClick={() => router.push("/admin/activity-logs")}
              className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white hover:bg-purple-700"
            >
              Activity Logs
            </button>
            <button
              onClick={refreshDashboard}
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 font-semibold text-[#12262b] hover:bg-gray-50"
            >
              Refresh Data
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {/* Statistics */}
        <div className="mb-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Total Bookings</p>
            <h2 className="mt-3 text-3xl font-bold text-[#12262b]">
              {totalBookings}
            </h2>
            <p className="mt-2 text-sm text-gray-400">All booking records</p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Pending Bookings</p>
            <h2 className="mt-3 text-3xl font-bold text-amber-600">
              {dashboard?.pendingBookings ?? 0}
            </h2>
            <p className="mt-2 text-sm text-gray-400">Awaiting approval</p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Confirmed Bookings</p>
            <h2 className="mt-3 text-3xl font-bold text-green-600">
              {confirmedBookings}
            </h2>
            <p className="mt-2 text-sm text-gray-400">Successfully approved</p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Confirmed Revenue</p>
            <h2 className="mt-3 text-2xl font-bold text-[#0f777b]">
              {formatPrice(confirmedRevenue)}
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              Value of confirmed bookings
            </p>
          </div>
        </div>

        <section className="mb-10 rounded-2xl bg-white p-6 shadow-sm md:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-[#12262b]">Recent Bookings</h2>
            <p className="mt-1 text-sm text-gray-500">
              The five most recently created booking requests.
            </p>
          </div>

          {!dashboard || dashboard.recentBookings.length === 0 ? (
            <div className="rounded-xl bg-gray-50 p-8 text-center text-gray-500">
              No recent bookings to show.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead>
                  <tr className="border-b text-sm text-gray-500">
                    <th className="pb-4">Booking</th>
                    <th className="pb-4">Customer</th>
                    <th className="pb-4">Package</th>
                    <th className="pb-4">Booked on</th>
                    <th className="pb-4">Amount</th>
                    <th className="pb-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.recentBookings.map((booking) => (
                    <tr key={booking.bookingId} className="border-b last:border-0">
                      <td className="py-4 font-semibold text-[#12262b]">#{booking.bookingId}</td>
                      <td className="py-4 text-gray-600">{booking.customerName}</td>
                      <td className="py-4 text-gray-600">{booking.packageName}</td>
                      <td className="py-4 text-gray-600">{formatDate(booking.bookingDate)}</td>
                      <td className="py-4 font-medium text-[#12262b]">{formatPrice(booking.totalAmount)}</td>
                      <td className="py-4">
                        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(booking.status)}`}>
                          {booking.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Pending Bookings */}
        <section className="mb-10 rounded-2xl bg-white p-6 shadow-sm md:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#12262b]">
                Pending Approvals
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Review customer booking requests.
              </p>
            </div>
            <span className="rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-700">
              {pendingBookings.length} Pending
            </span>
          </div>

          {actionFeedback?.type === "success" && (
            <p
              role="status"
              className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
            >
              {actionFeedback.message}
            </p>
          )}

          {pendingBookings.length === 0 ? (
            <div className="rounded-xl bg-gray-50 p-8 text-center">
              <p className="font-semibold text-gray-700">All caught up!</p>
              <p className="mt-1 text-sm text-gray-500">
                There are no pending bookings right now.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">
                <thead>
                  <tr className="border-b text-sm text-gray-500">
                    <th className="pb-4">Customer</th>
                    <th className="pb-4">Package</th>
                    <th className="pb-4">Travel Date</th>
                    <th className="pb-4">Amount</th>
                    <th className="pb-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingBookings.map((booking) => {
                    const bookingActionError = actionFeedback?.type === "error" && actionFeedback.bookingId === booking.id
                      ? actionFeedback.message
                      : "";
                    return (
                    <tr key={booking.id} className="border-b last:border-0">
                      <td className="py-5 font-medium text-[#12262b]">
                        {booking.customerName || "Customer"}
                        <p className="mt-1 text-xs text-gray-400">
                          {booking.customerEmail || ""}
                        </p>
                      </td>
                      <td className="py-5 text-gray-600">
                        {booking.packageName}
                        <p className="mt-1 text-xs text-gray-400">
                          {booking.destinationName}
                        </p>
                      </td>
                      <td className="py-5 text-gray-600">
                        {formatDate(booking.travelDate)}
                      </td>
                      <td className="py-5 font-semibold text-[#12262b]">
                        {formatPrice(booking.totalAmount)}
                      </td>
                      <td className="py-5">
                        <div className="flex gap-2">
                          <button
                            disabled={actionLoading === booking.id}
                            onClick={() =>
                              handleBookingAction(booking.id, "approve")
                            }
                            className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                          >
                            {actionLoading === booking.id ? "..." : "Approve"}
                          </button>
                          <button
                            disabled={actionLoading === booking.id}
                            onClick={() =>
                              handleBookingAction(booking.id, "reject")
                            }
                            className="rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-200 disabled:opacity-50"
                          >
                            {actionLoading === booking.id ? "..." : "Reject"}
                          </button>
                        </div>
                        {bookingActionError && (
                          <p role="alert" className="mt-3 max-w-xs text-sm text-red-700">
                            {bookingActionError}
                          </p>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* All Bookings */}
        <section className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-[#12262b]">All Bookings</h2>
            <p className="mt-1 text-sm text-gray-500">
              Search, filter, and browse customer bookings.
            </p>
          </div>

          {/* Search and filters */}
          <div className="mb-6 grid gap-3 md:grid-cols-4">
            <div className="md:col-span-2">
              <label
                htmlFor="booking-search"
                className="mb-1 block text-sm font-medium text-gray-600"
              >
                Customer name or email
              </label>
              <div className="flex gap-2">
                <input
                  id="booking-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") applySearch();
                  }}
                  placeholder="Search customer..."
                  className="min-w-0 flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#0f777b]"
                />
                <button
                  type="button"
                  onClick={applySearch}
                  className="rounded-xl bg-[#0f777b] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0c6266]"
                >
                  Search
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-status"
                className="mb-1 block text-sm font-medium text-gray-600"
              >
                Booking status
              </label>
              <select
                id="booking-status"
                value={filter}
                onChange={(event) => {
                  setFilter(event.target.value);
                  setPageNumber(1);
                }}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#0f777b]"
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Rejected">Rejected</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="booking-travel-date"
                className="mb-1 block text-sm font-medium text-gray-600"
              >
                Travel date
              </label>
              <input
                id="booking-travel-date"
                type="date"
                value={travelDate}
                onChange={(event) => {
                  setTravelDate(event.target.value);
                  setPageNumber(1);
                }}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#0f777b]"
              />
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-500">
            <p>
              {pagedBookings
                ? `${pagedBookings.totalCount} booking(s) found`
                : "Loading booking results..."}
            </p>
            <p>Page size: {pageSize}</p>
          </div>

          {bookingsLoading ? (
            <div className="rounded-xl bg-gray-50 p-8 text-center text-gray-500">
              Loading bookings...
            </div>
          ) : !pagedBookings || pagedBookings.data.length === 0 ? (
            <div className="rounded-xl bg-gray-50 p-8 text-center text-gray-500">
              No bookings found. Try changing your search or filters.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left">
                  <thead>
                    <tr className="border-b text-sm text-gray-500">
                      <th className="pb-4">Booking ID</th>
                      <th className="pb-4">Customer</th>
                      <th className="pb-4">Package</th>
                      <th className="pb-4">Travel Date</th>
                      <th className="pb-4">People</th>
                      <th className="pb-4">Amount</th>
                      <th className="pb-4">Status</th>
                      <th className="pb-4">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedBookings.data.map((booking) => (
                      <tr key={booking.id} className="border-b last:border-0">
                        <td className="py-5 font-semibold text-[#12262b]">
                          #{booking.id}
                        </td>
                        <td className="py-5 text-gray-600">
                          {booking.customerName || "Customer"}
                          <p className="mt-1 text-xs text-gray-400">
                            {booking.customerEmail || ""}
                          </p>
                        </td>
                        <td className="py-5 text-gray-600">
                          {booking.packageName}
                          <p className="mt-1 text-xs text-gray-400">
                            {booking.destinationName}
                          </p>
                        </td>
                        <td className="py-5 text-gray-600">
                          {formatDate(booking.travelDate)}
                        </td>
                        <td className="py-5 text-gray-600">
                          {booking.numberOfPeople}
                        </td>
                        <td className="py-5 font-medium text-[#12262b]">
                          {formatPrice(booking.totalAmount)}
                        </td>
                        <td className="py-5">
                          <span
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(
                              booking.status
                            )}`}
                          >
                            {booking.status}
                          </span>
                        </td>
                        <td className="py-5">
                          <button
                            type="button"
                            onClick={() => handleViewBookingDetails(booking)}
                            className="rounded-lg border border-[#0f777b] px-3 py-2 text-sm font-semibold text-[#0f777b] hover:bg-[#0f777b] hover:text-white"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-gray-500">
                  Page {pagedBookings.pageNumber} of {pagedBookings.totalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pageNumber <= 1 || bookingsLoading}
                    onClick={() =>
                      setPageNumber((currentPage) => currentPage - 1)
                    }
                    className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={
                      pageNumber >= pagedBookings.totalPages || bookingsLoading
                    }
                    onClick={() =>
                      setPageNumber((currentPage) => currentPage + 1)
                    }
                    className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Booking Details Modal */}
        {selectedBooking && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setSelectedBooking(null);
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="booking-details-title"
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl md:p-8"
            >
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide text-[#0f777b]">
                    Booking #{selectedBooking.id}
                  </p>
                  <h2
                    id="booking-details-title"
                    className="mt-1 text-2xl font-bold text-[#12262b]"
                  >
                    Booking Details
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  aria-label="Close booking details"
                  className="rounded-lg px-3 py-2 text-xl text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                >
                  ×
                </button>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-gray-500">Customer name</p>
                  <p className="mt-1 font-semibold text-[#12262b]">
                    {selectedBooking.customerName || "Not available"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Customer email</p>
                  <p className="mt-1 break-all font-semibold text-[#12262b]">
                    {selectedBooking.customerEmail || "Not available"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Package</p>
                  <p className="mt-1 font-semibold text-[#12262b]">
                    {selectedBooking.packageName || "Not available"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Destination</p>
                  <p className="mt-1 font-semibold text-[#12262b]">
                    {selectedBooking.destinationName || "Not available"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Travel date</p>
                  <p className="mt-1 font-semibold text-[#12262b]">
                    {formatDate(selectedBooking.travelDate)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Booking date</p>
                  <p className="mt-1 font-semibold text-[#12262b]">
                    {formatDate(selectedBooking.bookingDate)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Number of people</p>
                  <p className="mt-1 font-semibold text-[#12262b]">
                    {selectedBooking.numberOfPeople}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total amount</p>
                  <p className="mt-1 font-semibold text-[#12262b]">
                    {formatPrice(selectedBooking.totalAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Booking status</p>
                  <span
                    className={`mt-2 inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(
                      selectedBooking.status
                    )}`}
                  >
                    {selectedBooking.status}
                  </span>
                </div>
              </div>

              {selectedBooking.status.toLowerCase() === "cancelled" && (
                <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-semibold text-amber-800">
                    Cancellation reason
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-amber-900">
                    {selectedBooking.cancellationReason?.trim() ||
                      "No cancellation reason was provided."}
                  </p>
                </div>
              )}
              {/* Booking History Timeline */}
<div className="mt-8">
  <h3 className="mb-5 text-lg font-bold text-[#12262b]">
    Booking History
  </h3>

  {historyLoading ? (
    <p className="text-sm text-gray-500">
      Loading booking history...
    </p>
  ) : historyError ? (
    <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
      {historyError}
    </p>
  ) : bookingHistory.length === 0 ? (
    <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
      No booking history available yet.
    </p>
  ) : (
    <div className="relative ml-2 border-l-2 border-gray-200 pl-6">
      {bookingHistory.map((log) => (
        <div key={log.id} className="relative mb-6 last:mb-0">
          <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full bg-[#0f777b] ring-4 ring-white" />

          <p className="font-semibold text-[#12262b]">
            {log.action}
          </p>

          <p className="mt-1 text-sm text-gray-600">
            {log.details}
          </p>

          <p className="mt-2 text-xs text-gray-400">
            {log.adminName} ·{" "}
            {new Date(log.createdAt).toLocaleString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
      ))}
    </div>
  )}
</div>
              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  className="rounded-xl bg-[#0f777b] px-5 py-3 font-semibold text-white hover:bg-[#0c6266]"
                >
                  Close
                </button>
              </div>
            </section>
          </div>
        )}

      </div>
    </main>
  );
}
