
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  createBooking,
  getPackageReviews,
  getTourPackageById,
} from "@/services/api";
import ReviewSummaryCard from "@/components/ReviewSummaryCard";
import type {
  Booking,
  PackageReviewSummary,
  TourPackage,
} from "@/services/api";

function formatTravelDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function PackageDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [pkg, setPkg] = useState<TourPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [travelDate, setTravelDate] = useState("");
  const [numberOfPeople, setNumberOfPeople] = useState("1");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [reviewSummary, setReviewSummary] = useState<PackageReviewSummary | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");

  const today = new Date();
  const minimumDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
  )
    .toISOString()
    .split("T")[0];

  useEffect(() => {
    async function loadPackage() {
      const token = sessionStorage.getItem("token");

      if (!token) {
        router.push("/login");
        return;
      }

      try {
        const result = await getTourPackageById(token, params.id);
        setPkg(result);
        try {
          const reviews = await getPackageReviews(token, result.id);
          setReviewSummary(reviews);
        } catch (reviewError) {
          setReviewsError(
            reviewError instanceof Error
              ? reviewError.message
              : "Could not load package reviews."
          );
        } finally {
          setReviewsLoading(false);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load package."
        );
      } finally {
        setLoading(false);
      }
    }

    loadPackage();
  }, [params.id, router]);

  async function handleBooking(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBookingError("");

    const token = sessionStorage.getItem("token");

    if (!token) {
      router.push("/login");
      return;
    }

    if (!pkg || !travelDate || Number(numberOfPeople) < 1) {
      setBookingError("Please enter valid booking details.");
      return;
    }

    setBookingLoading(true);

    try {
      const result = await createBooking(token, {
        tourPackageId: pkg.id,
        travelDate: `${travelDate}T00:00:00`,
        numberOfPeople: Number(numberOfPeople),
      });

      setBooking(result);
    } catch (err) {
      setBookingError(
        err instanceof Error ? err.message : "Booking failed."
      );
    } finally {
      setBookingLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#080e1d] px-6 py-12 text-white">
      <div className="mx-auto max-w-5xl">
        <button
          onClick={() => router.push("/")}
          className="mb-10 text-sm text-cyan-400 transition hover:text-white"
        >
          ← Back to all packages
        </button>

        {loading && (
          <p className="text-gray-400">Loading package details...</p>
        )}

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-300">
            {error}
          </div>
        )}

        {pkg && (
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] shadow-2xl">
            <div className="relative overflow-hidden bg-gradient-to-br from-cyan-500/20 via-blue-600/20 to-purple-600/30 px-8 py-20 sm:px-12">
              <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />

              <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-cyan-300">
                Explore your next destination
              </p>

              <h1 className="relative text-4xl font-bold sm:text-6xl">
                {pkg.destinationName}
              </h1>

              <p className="mt-4 text-lg text-gray-300">
                {pkg.packageName}
              </p>
            </div>

            <div className="grid gap-8 p-8 sm:grid-cols-3 sm:p-12">
              <div>
                <p className="text-sm text-gray-400">Package price</p>
                <p className="mt-2 text-3xl font-bold text-cyan-300">
                  ₹{pkg.price.toLocaleString("en-IN")}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-400">Duration</p>
                <p className="mt-2 text-3xl font-bold">
                  {pkg.durationDays} Days
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-400">Package ID</p>
                <p className="mt-2 text-3xl font-bold">#{pkg.id}</p>
              </div>
            </div>

            <div className="border-t border-white/10 p-8 sm:p-12">
              {booking ? (
                <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-6">
                  <p className="text-sm font-semibold uppercase tracking-widest text-emerald-300">
                    Booking successful
                  </p>

                  <h2 className="mt-3 text-3xl font-bold">
                    You're going to {booking.destinationName}!
                  </h2>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div>
                      <p className="text-sm text-gray-400">Booking ID</p>
                      <p className="mt-1 text-xl font-semibold">
                        #{booking.id}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-400">Package</p>
                      <p className="mt-1 font-semibold">
                        {booking.packageName}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-400">Travellers</p>
                      <p className="mt-1 font-semibold">
                        {booking.numberOfPeople}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-400">Total amount</p>
                      <p className="mt-1 text-xl font-bold text-cyan-300">
                        ₹{booking.totalAmount.toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-400">Travel date</p>
                      <p className="mt-1 font-semibold">
                        {formatTravelDate(booking.travelDate)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-400">Booking status</p>
                      <p className="mt-1 font-semibold text-amber-300">
                        {booking.status}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="text-2xl font-bold">Book this adventure</h2>
                  <p className="mt-2 text-gray-400">
                    Choose your travel date and number of travellers.
                  </p>

                  <form onSubmit={handleBooking} className="mt-8 space-y-6">
                    <div>
                      <label className="mb-2 block text-sm text-gray-300">
                        Travel date
                      </label>
                      <input
                        type="date"
                        required
                        min={minimumDate}
                        value={travelDate}
                        onChange={(e) => setTravelDate(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-[#111b30] px-4 py-3 text-white outline-none focus:border-cyan-400"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm text-gray-300">
                        Number of travellers
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        max="20"
                        value={numberOfPeople}
                        onChange={(e) => setNumberOfPeople(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-[#111b30] px-4 py-3 text-white outline-none focus:border-cyan-400"
                      />
                    </div>

                    <div className="rounded-xl bg-white/[0.04] p-5">
                      <p className="text-sm text-gray-400">
                        Estimated total
                      </p>
                      <p className="mt-1 text-2xl font-bold text-cyan-300">
                        ₹
                        {(
                          pkg.price * Math.max(0, Number(numberOfPeople) || 0)
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>

                    {bookingError && (
                      <p className="text-sm text-red-400">{bookingError}</p>
                    )}

                    <button
                      type="submit"
                      disabled={bookingLoading}
                      className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-4 font-semibold text-white shadow-lg transition hover:scale-[1.01] hover:shadow-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {bookingLoading ? "Creating booking..." : "Confirm Booking"}
                    </button>
                  </form>
                </>
              )}
            </div>

            <div className="px-8 sm:px-12">
              <ReviewSummaryCard packageId={pkg.id} />
            </div>

            <section className="border-t border-white/10 px-8 py-8 sm:px-12" aria-labelledby="package-reviews-title">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">Traveller feedback</p>
                  <h2 id="package-reviews-title" className="mt-2 text-2xl font-bold">Reviews</h2>
                </div>
                {reviewSummary && reviewSummary.reviewCount > 0 && (
                  <p className="text-lg font-semibold text-amber-300">
                    ★ {reviewSummary.averageRating.toFixed(1)}
                    <span className="ml-2 text-sm font-normal text-gray-400">
                      from {reviewSummary.reviewCount} {reviewSummary.reviewCount === 1 ? "review" : "reviews"}
                    </span>
                  </p>
                )}
              </div>

              {reviewsLoading ? (
                <p className="mt-5 text-sm text-gray-400">Loading reviews...</p>
              ) : reviewsError ? (
                <p role="alert" className="mt-5 text-sm text-red-300">{reviewsError}</p>
              ) : reviewSummary?.reviews.length ? (
                <div className="mt-6 space-y-5">
                  {reviewSummary.reviews.map((review) => (
                    <article key={review.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-white">{review.reviewerName}</p>
                        <p className="text-sm text-gray-400">{formatTravelDate(review.createdAt)}</p>
                      </div>
                      <p className="mt-2 text-amber-300" aria-label={`${review.rating} out of 5 stars`}>
                        {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                      </p>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-300">{review.comment}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-5 text-sm text-gray-400">No reviews yet. Be the first to share your experience after your trip.</p>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

export default function PackageDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#080e1d] p-12 text-white">
          Loading package page...
        </main>
      }
    >
      <PackageDetailsContent />
    </Suspense>
  );
}
