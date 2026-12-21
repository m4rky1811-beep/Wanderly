
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getMyBookings,
  getMyBookingHistory,
  cancelBooking,
  submitPackageReview,
} from "@/services/api";
import type { ActivityLog, Booking } from "@/services/api";

function groupBookingHistory(logs: ActivityLog[]) {
  return logs.reduce<Record<number, ActivityLog[]>>((grouped, log) => {
    if (log.bookingId !== null) {
      (grouped[log.bookingId] ??= []).push(log);
    }
    return grouped;
  }, {});
}

function bookingEventTitle(action: string) {
  switch (action) {
    case "Booking Created":
      return "Booking requested";
    case "Booking Approved":
      return "Booking approved";
    case "Booking Rejected":
      return "Booking rejected";
    case "Booking Cancelled":
      return "Booking cancelled";
    default:
      return action;
  }
}

function formatBookingDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function MyBookingsPage() {
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingHistory, setBookingHistory] = useState<Record<number, ActivityLog[]>>({});
  const [historyLoading, setHistoryLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionFeedback, setActionFeedback] = useState<{
    bookingId: number;
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [cancellationReasons, setCancellationReasons] = useState<Record<number, string>>({});
  const [reviewingBookingId, setReviewingBookingId] = useState<number | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmittingId, setReviewSubmittingId] = useState<number | null>(null);
  const [reviewFeedback, setReviewFeedback] = useState<{
    bookingId: number;
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    async function loadBookings() {
      const token = sessionStorage.getItem("token");

      if (!token) {
        router.push("/login");
        return;
      }

      try {
        const result = await getMyBookings(token);
        setBookings(result);
        try {
          const history = await getMyBookingHistory(token);
          setBookingHistory(groupBookingHistory(history));
        } catch {
          setBookingHistory({});
        } finally {
          setHistoryLoading(false);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load bookings."
        );
      } finally {
        setLoading(false);
      }
    }

    loadBookings();
  }, [router]);

  async function handleSubmitReview(bookingId: number) {
    if (reviewComment.trim().length < 3) {
      setReviewFeedback({
        bookingId,
        type: "error",
        message: "Please write at least 3 characters in your review.",
      });
      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    try {
      setReviewSubmittingId(bookingId);
      setReviewFeedback(null);
      await submitPackageReview(token, bookingId, reviewRating, reviewComment.trim());
      setBookings((current) => current.map((booking) =>
        booking.id === bookingId
          ? { ...booking, hasReview: true, canReview: false }
          : booking
      ));
      setReviewingBookingId(null);
      setReviewComment("");
      setReviewFeedback({
        bookingId,
        type: "success",
        message: "Thanks! Your review has been added.",
      });
    } catch (err) {
      setReviewFeedback({
        bookingId,
        type: "error",
        message: err instanceof Error ? err.message : "Could not submit your review.",
      });
    } finally {
      setReviewSubmittingId(null);
    }
  }

 async function handleCancelBooking(bookingId: number) {
  const cancellationReason = cancellationReasons[bookingId] ?? "";

  if (!cancellationReason.trim()) {
    setActionFeedback({ bookingId, type: "error", message: "Please enter a cancellation reason." });
    return;
  }

  if (cancellationReason.trim().length > 500) {
    setActionFeedback({ bookingId, type: "error", message: "Cancellation reason cannot exceed 500 characters." });
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to cancel booking #${bookingId}?`
  );

  if (!confirmed) return;

  const token = sessionStorage.getItem("token");

  if (!token) {
    router.push("/login");
    return;
  }

  try {
    setCancellingId(bookingId);
    setActionFeedback(null);

    await cancelBooking(token, bookingId, cancellationReason.trim());
    setCancellationReasons((current) => ({ ...current, [bookingId]: "" }));
    setBookings((current) => current.map((booking) =>
      booking.id === bookingId ? { ...booking, status: "Cancelled" } : booking
    ));
    setActionFeedback({ bookingId, type: "success", message: "Booking cancelled successfully." });

    try {
      const updatedBookings = await getMyBookings(token);
      setBookings(updatedBookings);
    } catch {
      setActionFeedback({
        bookingId,
        type: "success",
        message: "Booking cancelled successfully, but the booking list could not be refreshed.",
      });
    }
    try {
      const history = await getMyBookingHistory(token);
      setBookingHistory(groupBookingHistory(history));
    } catch {
      // Keep the history already shown if it cannot be refreshed.
    }
  } catch (err) {
    setActionFeedback({
      bookingId,
      type: "error",
      message: err instanceof Error ? err.message : "Unable to cancel booking.",
    });
  } finally {
    setCancellingId(null);
  }
}

  return (
    <main className="min-h-screen bg-[#080e1d] px-6 py-12 text-white">
      <div className="mx-auto max-w-6xl">

        <button
          onClick={() => router.push("/")}
          className="mb-10 text-sm text-cyan-400 hover:text-white"
        >
          ← Back to Home
        </button>

        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-400">
            Your travel dashboard
          </p>

          <h1 className="mt-3 text-4xl font-bold sm:text-5xl">
            My Bookings
          </h1>

          <p className="mt-3 text-gray-400">
            Manage and keep track of your travel adventures.
          </p>
        </div>

        {loading && (
          <p className="py-12 text-center text-gray-400">
            Loading your bookings...
          </p>
        )}

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-300">
            {error}
          </div>
        )}

        {!loading && !error && bookings.length === 0 && (
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-12 text-center">
            <div className="text-5xl">✈️</div>

            <h2 className="mt-5 text-2xl font-bold">
              No bookings yet
            </h2>

            <p className="mt-3 text-gray-400">
              Your next adventure is waiting for you.
            </p>

            <button
              onClick={() => router.push("/")}
              className="mt-7 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-7 py-3 font-semibold"
            >
              Explore Packages
            </button>
          </div>
        )}

        {!loading && !error && bookings.length > 0 && (
          <>
            <div className="mb-7 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <p className="text-sm text-gray-400">Total Bookings</p>
                <p className="mt-2 text-3xl font-bold text-cyan-300">
                  {bookings.length}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <p className="text-sm text-gray-400">Total Booking Value</p>
                <p className="mt-2 text-3xl font-bold text-cyan-300">
                  ₹
                  {bookings
                    .reduce((total, item) => total + item.totalAmount, 0)
                    .toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            <div className="space-y-5">
              {bookings.map((booking) => {
                const isCancelled =
                  booking.status.toLowerCase() === "cancelled";
                const bookingFeedback = actionFeedback?.bookingId === booking.id
                  ? actionFeedback
                  : null;
                const currentReviewFeedback = reviewFeedback?.bookingId === booking.id
                  ? reviewFeedback
                  : null;

                return (
                  <div
                    key={booking.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-cyan-400/40"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs uppercase tracking-widest text-cyan-400">
                          Booking #{booking.id}
                        </p>

                        <h2 className="mt-2 text-2xl font-bold">
                          {booking.packageName}
                        </h2>

                        <p className="mt-1 text-gray-400">
                          📍 {booking.destinationName}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-4 py-2 text-xs font-semibold ${
                          booking.status.toLowerCase() === "confirmed"
                            ? "bg-emerald-400/10 text-emerald-300"
                            : isCancelled
                            ? "bg-red-400/10 text-red-300"
                            : "bg-amber-400/10 text-amber-300"
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>

                    <div className="mt-7 grid gap-5 border-t border-white/10 pt-6 sm:grid-cols-3">
                      <div>
                        <p className="text-sm text-gray-400">Travel Date</p>
                        <p className="mt-1 font-semibold">
                          {formatBookingDate(booking.travelDate)}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-gray-400">Travellers</p>
                        <p className="mt-1 font-semibold">
                          {booking.numberOfPeople} People
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-gray-400">Total Amount</p>
                        <p className="mt-1 text-xl font-bold text-cyan-300">
                          ₹{booking.totalAmount.toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>

                    <section className="mt-6 border-t border-white/10 pt-5" aria-label={`Booking ${booking.id} history`}>
                      <h3 className="text-sm font-semibold text-gray-200">Booking progress</h3>
                      {historyLoading ? (
                        <p className="mt-3 text-sm text-gray-400">Loading updates...</p>
                      ) : (bookingHistory[booking.id]?.length ?? 0) > 0 ? (
                        <ol className="mt-4 space-y-4">
                          {bookingHistory[booking.id].map((event) => (
                            <li key={event.id} className="relative border-l border-cyan-400/40 pl-4">
                              <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-cyan-400" />
                              <p className="font-medium text-white">
                                {bookingEventTitle(event.action)}
                              </p>
                              <p className="mt-1 text-sm text-gray-400">
                                {formatBookingDate(event.createdAt)}, {new Date(event.createdAt).toLocaleTimeString("en-GB", {
                                  hour: "numeric",
                                  minute: "2-digit",
                                })}
                              </p>
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className="mt-3 text-sm text-gray-400">
                          No status updates are available yet.
                        </p>
                      )}
                    </section>

                    {(booking.canReview || booking.hasReview || currentReviewFeedback) && (
                      <section className="mt-6 border-t border-white/10 pt-5">
                        {booking.hasReview ? (
                          <p role="status" className="text-sm text-emerald-300">
                            ✓ You have reviewed this trip.
                          </p>
                        ) : booking.canReview ? (
                          reviewingBookingId === booking.id ? (
                            <form
                              className="space-y-4"
                              onSubmit={(event) => {
                                event.preventDefault();
                                void handleSubmitReview(booking.id);
                              }}
                            >
                              <h3 className="font-semibold text-white">Rate your trip</h3>
                              <div className="flex gap-1" role="group" aria-label="Choose a rating from 1 to 5 stars">
                                {[1, 2, 3, 4, 5].map((rating) => (
                                  <button
                                    key={rating}
                                    type="button"
                                    aria-label={`${rating} star${rating === 1 ? "" : "s"}`}
                                    aria-pressed={reviewRating === rating}
                                    onClick={() => setReviewRating(rating)}
                                    className={`text-3xl ${rating <= reviewRating ? "text-amber-300" : "text-gray-600"}`}
                                  >
                                    ★
                                  </button>
                                ))}
                              </div>
                              <textarea
                                required
                                minLength={3}
                                maxLength={1000}
                                rows={4}
                                value={reviewComment}
                                onChange={(event) => setReviewComment(event.target.value)}
                                placeholder="How was your trip? Share a few details..."
                                className="w-full rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-cyan-400"
                              />
                              <p className="text-right text-xs text-gray-500">{reviewComment.length}/1000</p>
                              <div className="flex justify-end gap-3">
                                <button
                                  type="button"
                                  onClick={() => setReviewingBookingId(null)}
                                  disabled={reviewSubmittingId !== null}
                                  className="rounded-lg border border-white/15 px-4 py-2 text-sm text-gray-300 disabled:opacity-50"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  disabled={reviewSubmittingId !== null}
                                  className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                                >
                                  {reviewSubmittingId === booking.id ? "Submitting..." : "Submit review"}
                                </button>
                              </div>
                            </form>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewingBookingId(booking.id);
                                setReviewRating(5);
                                setReviewComment("");
                              }}
                              className="rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-500"
                            >
                              Write a review
                            </button>
                          )
                        ) : null}
                        {currentReviewFeedback && (
                          <p
                            role={currentReviewFeedback.type === "error" ? "alert" : "status"}
                            className={`mt-3 rounded-lg px-4 py-3 text-sm ${currentReviewFeedback.type === "error" ? "bg-red-500/10 text-red-300" : "bg-emerald-500/10 text-emerald-300"}`}
                          >
                            {currentReviewFeedback.message}
                          </p>
                        )}
                      </section>
                    )}

                   {!isCancelled && (
  <div className="mt-6 border-t border-white/10 pt-5">
    <label className="mb-2 block text-sm font-medium text-gray-300">
      Reason for cancellation
    </label>

    <textarea
      value={cancellationReasons[booking.id] ?? ""}
      onChange={(event) => {
        setCancellationReasons((current) => ({ ...current, [booking.id]: event.target.value }));
        if (actionFeedback?.bookingId === booking.id) setActionFeedback(null);
      }}
      maxLength={500}
      rows={3}
      placeholder="Please tell us why you want to cancel this booking..."
      disabled={cancellingId !== null}
      className="w-full rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-cyan-400"
    />

    <p className="mt-1 text-right text-xs text-gray-500">
      {(cancellationReasons[booking.id] ?? "").length}/500 characters
    </p>

    <div className="mt-4 flex justify-end">
      <button
        onClick={() => handleCancelBooking(booking.id)}
        disabled={cancellingId !== null}
        className="rounded-xl border border-red-400/30 bg-red-500/10 px-5 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {cancellingId === booking.id
          ? "Cancelling..."
          : "Cancel Booking"}
      </button>
    </div>

    {bookingFeedback && (
      <p
        role={bookingFeedback.type === "error" ? "alert" : "status"}
        className={`mt-3 rounded-lg px-4 py-3 text-sm ${
          bookingFeedback.type === "error"
            ? "border border-red-500/30 bg-red-500/10 text-red-300"
            : "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
        }`}
      >
        {bookingFeedback.message}
      </p>
    )}
  </div>
)}
                    {isCancelled && bookingFeedback && (
                      <p
                        role={bookingFeedback.type === "error" ? "alert" : "status"}
                        className="mt-5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
                      >
                        {bookingFeedback.message}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
