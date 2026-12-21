
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PackageCard from "@/components/PackageCard";
import { getDestinations, getTourPackages } from "@/services/api";
import type { Destination, TourPackage, TourPackageResponse } from "@/services/api";

const packageVisuals = [
  {
    image:
      "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85",
    label: "Mountain escape",
  },
  {
    image:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=85",
    label: "Coastal getaway",
  },
  {
    image:
      "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=85",
    label: "Nature retreat",
  },
];

const heroImage =
  "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2200&q=90";

export default function Home() {
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [userName, setUserName] = useState<string | null>(null);
  const [packages, setPackages] = useState<TourPackage[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [destinationId, setDestinationId] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "price" | "duration">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [pageNumber, setPageNumber] = useState(1);
  const [pageData, setPageData] = useState<TourPackageResponse | null>(null);
  const [authVersion, setAuthVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


useEffect(() => {
  const reloadForAuth = () => setAuthVersion((version) => version + 1);
  window.addEventListener("authChanged", reloadForAuth);
  return () => window.removeEventListener("authChanged", reloadForAuth);
}, []);

useEffect(() => {
  let isMounted = true;

  async function loadPackages() {
    const name = sessionStorage.getItem("name");
    const token = sessionStorage.getItem("token");

    if (!isMounted) return;

    setUserName(name);
    setError("");
    setLoading(true);

    if (!token) {
      setPackages([]);
      setError("Please log in to explore our available packages.");
      setLoading(false);
      return;
    }

    try {
      const [result, destinationResult] = await Promise.all([
        getTourPackages(token, {
          search: appliedSearch,
          destinationId: destinationId ? Number(destinationId) : undefined,
          minPrice: minPrice ? Number(minPrice) : undefined,
          maxPrice: maxPrice ? Number(maxPrice) : undefined,
          sortBy,
          sortOrder,
          pageNumber,
          pageSize: 9,
        }),
        getDestinations(token),
      ]);

      if (isMounted) {
        setPackages(result.data);
        setPageData(result);
        setDestinations(destinationResult);
      }
    } catch (err) {
      if (isMounted) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      }
    } finally {
      if (isMounted) {
        setLoading(false);
      }
    }
  }

  loadPackages();

  return () => {
    isMounted = false;
    
  };
}, [appliedSearch, destinationId, minPrice, maxPrice, sortBy, sortOrder, pageNumber, authVersion]);

  function applySearch() {
    setPageNumber(1);
    setAppliedSearch(search.trim());
    document.getElementById("packages")?.scrollIntoView({ behavior: "smooth" });
  }

  function resetFilters() {
    setSearch("");
    setAppliedSearch("");
    setDestinationId("");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("name");
    setSortOrder("asc");
    setPageNumber(1);
  }

  return (
    <main className="flex-1 bg-[#faf9f6] text-[#172b2b]">

      {/* PREMIUM HERO */}
      <section className="relative min-h-[680px] bg-[#173b39] sm:min-h-[740px]">

        {/* Background image and overlays */}
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${heroImage}')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#102c2b]/90 via-[#102c2b]/55 to-[#102c2b]/10" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#102c2b]/60 via-transparent to-black/10" />
        </div>

        {/* Hero content */}
        <div className="relative mx-auto flex min-h-[680px] max-w-7xl flex-col justify-center px-5 pb-36 pt-24 sm:min-h-[740px] sm:px-8 sm:pb-40">

          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.28em] text-[#e7d5ae]">
              <span className="h-px w-9 bg-[#e7d5ae]" />
              The art of travelling
            </div>

            <h1 className="mt-8 max-w-3xl font-display text-5xl font-semibold leading-[1.08] tracking-tight text-white sm:text-6xl md:text-7xl lg:text-[82px]">
              Discover places
              <span className="block font-normal italic text-[#e7d5ae]">
                worth remembering.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-white/80 sm:text-lg">
              Beautiful destinations. Thoughtfully chosen journeys.
              Find your next escape and make every moment count.
            </p>

            {userName && (
              <p className="mt-5 text-sm font-medium text-[#e7d5ae]">
                Welcome back, {userName}.
              </p>
            )}

            <div className="mt-10 flex flex-wrap items-center gap-5">
              <a
                href="#packages"
                className="rounded-full bg-[#e7d5ae] px-8 py-4 text-sm font-bold text-[#173b39] transition hover:bg-white"
              >
                Explore journeys
                <span className="ml-3">↗</span>
              </a>

              <a
                href="#about"
                className="text-sm font-semibold text-white transition hover:text-[#e7d5ae]"
              >
                Discover Wanderly →
              </a>
            </div>
          </div>

          {/* Hero bottom caption */}
          <div className="absolute bottom-24 left-5 right-5 flex items-end justify-between border-t border-white/25 pt-5 sm:bottom-28 sm:left-8 sm:right-8">
            <p className="text-xs uppercase tracking-[0.2em] text-white/75">
              Explore beyond the ordinary
            </p>

            <p className="hidden text-xs text-white/70 sm:block">
              Find your own way through the world.
            </p>
          </div>
        </div>

        {/* Floating search panel */}
        <div className="absolute bottom-0 left-1/2 z-20 w-[calc(100%-2.5rem)] max-w-5xl -translate-x-1/2 translate-y-1/2 sm:w-[calc(100%-4rem)]">
          <div className="grid gap-4 rounded-2xl bg-white p-5 shadow-2xl shadow-black/15 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8 sm:px-8 sm:py-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0f5c63]">
                Find your next destination
              </p>

              <div className="mt-3 flex items-center gap-3">
                <span className="text-2xl text-[#0f5c63]">⌕</span>

                <input
                  type="search"
                  placeholder="Where would you like to go?"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      applySearch();
                    }
                  }}
                  className="w-full bg-transparent text-base text-[#172b2b] outline-none placeholder:text-gray-400"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={applySearch}
              className="flex items-center justify-center gap-3 rounded-full bg-[#0f5c63] px-8 py-4 text-sm font-bold text-white transition hover:bg-[#0a4349]"
            >
              Search journeys <span>→</span>
            </button>
          </div>
        </div>
      </section>

      {/* PACKAGES SECTION */}
      <section
        id="packages"
        className="scroll-mt-24 px-5 pb-24 pt-36 sm:px-8 sm:pt-40 lg:pb-28"
      >
        <div className="mx-auto max-w-7xl">

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#0f5c63]">
                Carefully selected for you
              </p>

              <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight text-[#172b2b] sm:text-5xl">
                Journeys to inspire.
              </h2>

              <p className="mt-4 max-w-xl text-base leading-8 text-[#687875]">
                From peaceful escapes to unforgettable adventures,
                discover a journey that speaks to you.
              </p>
            </div>

            <div className="flex items-center gap-3 text-sm text-[#687875]">
              <span className="h-px w-10 bg-[#0f5c63]" />
              Explore our collection
            </div>
          </div>

          {!loading && !error && (
            <div className="mt-8 grid gap-3 rounded-2xl border border-[#e8e7e1] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
              <label className="text-xs font-semibold text-[#687875]">
                Destination
                <select value={destinationId} onChange={(event) => { setDestinationId(event.target.value); setPageNumber(1); }} className="mt-2 w-full rounded-lg border border-[#e8e7e1] bg-white px-3 py-2.5 text-sm text-[#172b2b]">
                  <option value="">All destinations</option>
                  {destinations.map((destination) => <option key={destination.id} value={destination.id}>{destination.name}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-[#687875]">
                Minimum price
                <input type="number" min="0" value={minPrice} onChange={(event) => { setMinPrice(event.target.value); setPageNumber(1); }} className="mt-2 w-full rounded-lg border border-[#e8e7e1] px-3 py-2.5 text-sm text-[#172b2b]" placeholder="Any" />
              </label>
              <label className="text-xs font-semibold text-[#687875]">
                Maximum price
                <input type="number" min="0" value={maxPrice} onChange={(event) => { setMaxPrice(event.target.value); setPageNumber(1); }} className="mt-2 w-full rounded-lg border border-[#e8e7e1] px-3 py-2.5 text-sm text-[#172b2b]" placeholder="Any" />
              </label>
              <label className="text-xs font-semibold text-[#687875]">
                Sort by
                <select value={sortBy} onChange={(event) => { setSortBy(event.target.value as "name" | "price" | "duration"); setPageNumber(1); }} className="mt-2 w-full rounded-lg border border-[#e8e7e1] bg-white px-3 py-2.5 text-sm text-[#172b2b]">
                  <option value="name">Name</option><option value="price">Price</option><option value="duration">Duration</option>
                </select>
              </label>
              <div className="flex items-end gap-2">
                <button type="button" onClick={() => { setSortOrder(sortOrder === "asc" ? "desc" : "asc"); setPageNumber(1); }} className="flex-1 rounded-lg border border-[#e8e7e1] px-3 py-2.5 text-sm font-semibold text-[#172b2b]">{sortOrder === "asc" ? "Ascending" : "Descending"}</button>
                <button type="button" onClick={resetFilters} className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#0f5c63] hover:bg-[#f2f7f5]">Reset</button>
              </div>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="animate-pulse overflow-hidden rounded-3xl bg-white"
                >
                  <div className="h-[310px] bg-gray-200" />
                  <div className="space-y-4 p-7">
                    <div className="h-3 w-1/3 rounded bg-gray-200" />
                    <div className="h-6 w-3/4 rounded bg-gray-200" />
                    <div className="h-10 rounded bg-gray-100" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="mt-12 rounded-3xl border border-[#e8e1d2] bg-white px-6 py-16 text-center">
              <p className="font-display text-2xl font-semibold">
                Your next journey awaits.
              </p>

              <p className="mt-3 text-sm text-[#687875]">
                {error}
              </p>

              <Link
                href="/login"
                className="mt-7 inline-flex rounded-full bg-[#0f5c63] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#0a4349]"
              >
                Log in to continue
              </Link>
            </div>
          )}

          {/* Packages */}
          {!loading && !error && (
            <>
              <div className="mt-10 flex items-center justify-between border-b border-[#e8e7e1] pb-4">
                <p className="text-sm text-[#687875]">
                  <span className="font-bold text-[#172b2b]">
                    {pageData?.totalCount ?? packages.length}
                  </span>{" "}
                  {(pageData?.totalCount ?? packages.length) === 1 ? "journey found" : "journeys found"}
                </p>

                {(appliedSearch || destinationId || minPrice || maxPrice) && (
                  <button
                    onClick={resetFilters}
                    className="text-sm font-semibold text-[#0f5c63] hover:text-[#0a4349]"
                  >
                    Clear search ×
                  </button>
                )}
              </div>

              <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {packages.map((pkg, index) => {
                  const visual =
                    packageVisuals[index % packageVisuals.length];

                  return (
                    <PackageCard
                      key={pkg.id}
                      id={pkg.id}
                      name={pkg.packageName}
                      location={pkg.destinationName}
                      days={pkg.durationDays}
                      price={pkg.price}
                      image={pkg.imageUrl || visual.image}
                      label={visual.label}
                    />
                  );
                })}
              </div>

              {packages.length === 0 && (
                <div className="mt-10 rounded-3xl bg-white px-6 py-20 text-center">
                  <p className="font-display text-2xl font-semibold">
                    No journeys found.
                  </p>

                  <p className="mt-3 text-sm text-[#687875]">
                    Try another destination or package name.
                  </p>

                  <button
                    onClick={resetFilters}
                    className="mt-6 text-sm font-bold text-[#0f5c63]"
                  >
                    Clear search
                  </button>
                </div>
              )}
              {pageData && pageData.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-between border-t border-[#e8e7e1] pt-6">
                  <p className="text-sm text-[#687875]">Page {pageData.pageNumber} of {pageData.totalPages}</p>
                  <div className="flex gap-2">
                    <button type="button" disabled={pageNumber <= 1 || loading} onClick={() => setPageNumber((current) => current - 1)} className="rounded-full border border-[#d8dfda] px-5 py-2.5 text-sm font-semibold text-[#172b2b] disabled:opacity-40">Previous</button>
                    <button type="button" disabled={pageNumber >= pageData.totalPages || loading} onClick={() => setPageNumber((current) => current + 1)} className="rounded-full bg-[#0f5c63] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Next</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section
        id="about"
        className="scroll-mt-24 bg-[#173b39] px-5 py-24 text-white sm:px-8 lg:py-32"
      >
        <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-2 md:items-center">

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#e7d5ae]">
              The Wanderly philosophy
            </p>

            <h2 className="mt-6 max-w-xl font-display text-4xl font-semibold leading-tight sm:text-5xl">
              The best journeys stay with you.
            </h2>
          </div>

          <div>
            <p className="text-base leading-9 text-white/75">
              Travel is more than reaching a destination. It is about
              discovering new perspectives, finding beautiful places
              and creating memories along the way.
              Wanderly brings available journeys and bookings together
              in one simple place.
            </p>

            <a
              href="#packages"
              className="mt-8 inline-flex items-center gap-3 text-sm font-bold text-[#e7d5ae] transition hover:gap-5"
            >
              Find your next journey <span>→</span>
            </a>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="bg-[#faf9f6] px-5 py-20 text-center sm:px-8">
        <div className="mx-auto max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#0f5c63]">
            Your next chapter
          </p>

          <h2 className="mt-5 font-display text-3xl font-semibold sm:text-4xl">
            Somewhere beautiful is waiting.
          </h2>

          <a
            href="#packages"
            className="mt-8 inline-flex rounded-full bg-[#0f5c63] px-8 py-4 text-sm font-bold text-white transition hover:bg-[#0a4349]"
          >
            Explore all journeys →
          </a>
        </div>
      </section>
    </main>
  );
}
