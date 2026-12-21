"use client";

import { useState } from "react";
import {
  getPackageReviewSummary,
  type ReviewSummary,
} from "@/services/api";

export default function ReviewSummaryCard({
  packageId,
}: {
  packageId: number;
}) {
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setLoading(true);
    setError(null);

    try {
      const result = await getPackageReviewSummary(packageId);
      if (!result) {
        setError("No reviews are available to summarize yet.");
      } else {
        setSummary(result);
      }
    } catch (summaryError) {
      setError(
        summaryError instanceof Error
          ? summaryError.message
          : "Could not create the summary right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="my-6 rounded-2xl border border-cyan-300/20 bg-[#102238] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
            AI powered
          </p>
          <h3 className="mt-1 text-lg font-semibold text-white">
            Review summary
          </h3>
        </div>
        {!summary && (
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="rounded-lg bg-cyan-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-cyan-600 disabled:cursor-wait disabled:opacity-50"
          >
            {loading ? "Summarizing..." : "Summarize reviews"}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-rose-300">
          {error}
        </p>
      )}

      {summary && (
        <div className="mt-5 space-y-4">
          <p className="leading-7 text-gray-200">{summary.overallVibe}</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <h4 className="text-sm font-semibold text-emerald-300">Top pros</h4>
              {summary.topPros.length > 0 ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-300">
                  {summary.topPros.map((pro, index) => (
                    <li key={`${index}-${pro}`}>{pro}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-gray-400">No common pros mentioned.</p>
              )}
            </div>
            <div>
              <h4 className="text-sm font-semibold text-amber-300">Common cons</h4>
              {summary.commonCons.length > 0 ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-300">
                  {summary.commonCons.map((con, index) => (
                    <li key={`${index}-${con}`}>{con}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-gray-400">No common cons mentioned.</p>
              )}
            </div>
          </div>
          <p className="text-xs text-gray-400">
            Based on {summary.reviewCount} traveler {summary.reviewCount === 1 ? "review" : "reviews"}.
          </p>
        </div>
      )}
    </section>
  );
}
