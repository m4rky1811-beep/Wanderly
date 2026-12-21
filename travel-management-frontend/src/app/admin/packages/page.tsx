
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  TourPackage,
  TourPackageInput,
  Destination,
  TourPackageResponse,
  getTourPackages,
  getDestinations,
  createTourPackage,
  updateTourPackage,
  deleteTourPackage,
  uploadPackageImage,
  deletePackageImage,
} from "@/services/api";

const emptyForm: TourPackageInput = {
  packageName: "",
  price: 1,
  durationDays: 1,
  destinationId: 0,
  imageUrl: null,
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function AdminPackagesPage() {
  const router = useRouter();
  const formSectionRef = useRef<HTMLElement>(null);

  const [packages, setPackages] = useState<TourPackage[]>([]);
  const [packagePage, setPackagePage] = useState<TourPackageResponse | null>(null);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [filterDestinationId, setFilterDestinationId] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "price" | "duration">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [pageNumber, setPageNumber] = useState(1);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<TourPackageInput>(emptyForm);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  useEffect(() => {
  if (formOpen && editingId !== null) {
    formSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }
}, [formOpen, editingId]);

  // Create a temporary preview URL for the selected image.
  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(selectedImage);
    setImagePreview(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [selectedImage]);

  const loadPackages = useCallback(async (token: string) => {
    try {
      setError("");

      const [packageResult, destinationResult] = await Promise.all([
        getTourPackages(token, {
          search: appliedSearch,
          destinationId: filterDestinationId ? Number(filterDestinationId) : undefined,
          sortBy,
          sortOrder,
          pageNumber,
          pageSize: 10,
        }),
        getDestinations(token),
      ]);

      setPackages(packageResult.data);
      setPackagePage(packageResult);
      setDestinations(destinationResult);
    } catch (err) {
      console.error(err);
      setError("Unable to load packages. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, filterDestinationId, sortBy, sortOrder, pageNumber]);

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

    loadPackages(token);
  }, [router, loadPackages]);

  const openAddForm = () => {
    setEditingId(null);
    setFormData({
      ...emptyForm,
      destinationId: destinations[0]?.id ?? 0,
    });
    setSelectedImage(null);
    setError("");
    setSuccess("");
    setFormOpen(true);
  };

  const openEditForm = (pkg: TourPackage) => {
    setEditingId(pkg.id);

    setFormData({
      packageName: pkg.packageName,
      price: pkg.price,
      durationDays: pkg.durationDays,
      destinationId: pkg.destinationId,
      imageUrl: pkg.imageUrl ?? null,
    });

    setSelectedImage(null);
    setError("");
    setSuccess("");
    setFormOpen(true);
  };
 

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setFormData(emptyForm);
    setSelectedImage(null);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Only JPG, PNG and WebP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image size cannot exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setSelectedImage(file);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const token = sessionStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    if (formData.destinationId <= 0) {
      setError("Please select a destination.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      // Keep the existing image unless a new one is selected.
      let imageUrl = formData.imageUrl ?? null;
      const previousImageUrl = editingId !== null ? formData.imageUrl : null;

      // Upload the selected image to Cloudinary first.
      if (selectedImage) {
        const uploadResult = await uploadPackageImage(
          token,
          selectedImage
        );

        imageUrl = uploadResult.imageUrl;
      }

      const packageData: TourPackageInput = {
        ...formData,
        imageUrl,
      };

      if (editingId !== null) {
        await updateTourPackage(token, editingId, packageData);
      } else {
        await createTourPackage(token, packageData);
      }
      let cleanupWarning = false;
      if (selectedImage && previousImageUrl && previousImageUrl !== imageUrl) {
        try {
          await deletePackageImage(token, previousImageUrl);
        } catch (cleanupError) {
          console.warn("Could not remove the previous package image.", cleanupError);
          cleanupWarning = true;
        }
      }

      setSuccess(
        editingId !== null
          ? cleanupWarning
            ? "Package updated, but the previous image could not be removed."
            : "Package updated successfully!"
          : "Package created successfully!"
      );

      closeForm();
      await loadPackages(token);
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${name}"?`
    );

    if (!confirmed) return;

    const token = sessionStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      setDeletingId(id);
      setError("");
      setSuccess("");

      await deleteTourPackage(token, id);

      setSuccess("Package deleted successfully!");
      await loadPackages(token);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Could not delete this package."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f3f6f6] flex items-center justify-center">
        <p className="text-gray-600">Loading packages...</p>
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
              Manage Tour Packages
            </h1>

            <p className="mt-2 text-gray-500">
              Add, update and manage the travel packages available to customers.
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
              onClick={openAddForm}
              className="rounded-xl bg-[#0f777b] px-5 py-3 font-semibold text-white hover:bg-[#0c6266]"
            >
              + Add Package
            </button>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700">
            {success}
          </div>
        )}

        {/* Add / Edit Form */}
        {formOpen && (
  <section
    ref={formSectionRef}
    className="mb-10 rounded-2xl bg-white p-6 shadow-sm md:p-8 scroll-mt-6"
  >
            <div className="mb-6">
              <h2 className="text-xl font-bold text-[#12262b]">
                {editingId !== null ? "Edit Package" : "Add New Package"}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Enter the package details below.
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="grid gap-5 md:grid-cols-2">

                {/* Package Name */}
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-[#12262b]">
                    Package Name
                  </label>

                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={100}
                    value={formData.packageName}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        packageName: e.target.value,
                      })
                    }
                    placeholder="e.g. Manali Adventure Trip"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-gray-800 outline-none focus:border-[#0f777b]"
                  />
                </div>

                {/* Price */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#12262b]">
                    Price (₹)
                  </label>

                  <input
                    type="number"
                    required
                    min={1}
                    max={1000000}
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        price: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-gray-800 outline-none focus:border-[#0f777b]"
                  />
                </div>

                {/* Duration */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#12262b]">
                    Duration (Days)
                  </label>

                  <input
                    type="number"
                    required
                    min={1}
                    max={60}
                    value={formData.durationDays}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        durationDays: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-gray-800 outline-none focus:border-[#0f777b]"
                  />
                </div>

                {/* Destination */}
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-[#12262b]">
                    Destination
                  </label>

                  <select
                    required
                    value={formData.destinationId}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        destinationId: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-800 outline-none focus:border-[#0f777b]"
                  >
                    <option value={0} disabled>
                      Select a destination
                    </option>

                    {destinations.map((destination) => (
                      <option key={destination.id} value={destination.id}>
                        {destination.name}, {destination.country}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Package Image */}
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-[#12262b]">
                    Package Image
                  </label>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-700 file:mr-4 file:rounded-lg file:border-0 file:bg-[#e5f3f2] file:px-4 file:py-2 file:font-semibold file:text-[#0f777b]"
                  />

                  <p className="mt-2 text-xs text-gray-500">
                    JPG, PNG or WebP. Maximum file size: 5 MB.
                    {editingId !== null &&
                      " Leave empty to keep the current image."}
                  </p>

                  {/* Image Preview */}
                  {(imagePreview || formData.imageUrl) && (
                    <div className="mt-4">
                      <p className="mb-2 text-sm font-medium text-gray-600">
                        Image Preview
                      </p>

                      <img
                        src={imagePreview || formData.imageUrl || ""}
                        alt="Package preview"
                        className="h-48 w-full max-w-md rounded-xl border border-gray-200 object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Form Buttons */}
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving || destinations.length === 0}
                  className="rounded-xl bg-[#0f777b] px-6 py-3 font-semibold text-white hover:bg-[#0c6266] disabled:opacity-50"
                >
                  {saving
                    ? selectedImage
                      ? "Uploading & Saving..."
                      : "Saving..."
                    : editingId !== null
                    ? "Update Package"
                    : "Create Package"}
                </button>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-6 py-3 font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>

              {destinations.length === 0 && (
                <p className="mt-3 text-sm text-amber-700">
                  No destinations available. Add a destination before creating a package.
                </p>
              )}
            </form>
          </section>
        )}

        {/* Package List */}
        <section className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#12262b]">
                All Tour Packages
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Manage the packages displayed to your customers.
              </p>
            </div>

            <span className="rounded-full bg-[#e5f3f2] px-4 py-2 text-sm font-semibold text-[#0f777b]">
              {packagePage?.totalCount ?? packages.length} Packages
            </span>
          </div>

          <div className="mb-6 grid gap-3 rounded-xl bg-gray-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <form className="flex gap-2 lg:col-span-2" onSubmit={(event) => { event.preventDefault(); setPageNumber(1); setAppliedSearch(searchInput.trim()); }}>
              <input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search package name" className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800" />
              <button type="submit" className="rounded-lg bg-[#0f777b] px-4 py-2.5 text-sm font-semibold text-white">Search</button>
            </form>
            <select aria-label="Filter by destination" value={filterDestinationId} onChange={(event) => { setFilterDestinationId(event.target.value); setPageNumber(1); }} className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800">
              <option value="">All destinations</option>
              {destinations.map((destination) => <option key={destination.id} value={destination.id}>{destination.name}</option>)}
            </select>
            <div className="flex gap-2">
              <select aria-label="Sort packages by" value={sortBy} onChange={(event) => { setSortBy(event.target.value as "name" | "price" | "duration"); setPageNumber(1); }} className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800">
                <option value="name">Name</option><option value="price">Price</option><option value="duration">Duration</option>
              </select>
              <button type="button" onClick={() => { setSortOrder(sortOrder === "asc" ? "desc" : "asc"); setPageNumber(1); }} className="rounded-lg border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-700">{sortOrder === "asc" ? "↑" : "↓"}</button>
              <button type="button" onClick={() => { setSearchInput(""); setAppliedSearch(""); setFilterDestinationId(""); setSortBy("name"); setSortOrder("asc"); setPageNumber(1); }} className="rounded-lg px-2 text-sm font-semibold text-[#0f777b]">Reset</button>
            </div>
          </div>

          {packages.length === 0 ? (
            <div className="rounded-xl bg-gray-50 p-10 text-center">
              <p className="font-semibold text-gray-700">
                No packages found.
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Add your first tour package to get started.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead>
                  <tr className="border-b text-sm text-gray-500">
                    <th className="pb-4">Image</th>
                    <th className="pb-4">Package</th>
                    <th className="pb-4">Destination</th>
                    <th className="pb-4">Duration</th>
                    <th className="pb-4">Price</th>
                    <th className="pb-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {packages.map((pkg) => (
                    <tr key={pkg.id} className="border-b last:border-0">
                      <td className="py-4">
                        {pkg.imageUrl ? (
                          <img
                            src={pkg.imageUrl}
                            alt={pkg.packageName}
                            className="h-14 w-20 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-20 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">
                            No Image
                          </div>
                        )}
                      </td>

                      <td className="py-5 font-semibold text-[#12262b]">
                        {pkg.packageName}
                        <p className="mt-1 text-xs text-gray-400">
                          Package #{pkg.id}
                        </p>
                      </td>

                      <td className="py-5 text-gray-600">
                        {pkg.destinationName}
                      </td>

                      <td className="py-5 text-gray-600">
                        {pkg.durationDays} Days
                      </td>

                      <td className="py-5 font-semibold text-[#12262b]">
                        {formatPrice(pkg.price)}
                      </td>

                      <td className="py-5">
                        <div className="flex gap-2">
                          <button
                            onClick={() => openEditForm(pkg)}
                            className="rounded-lg bg-[#e5f3f2] px-3 py-2 text-sm font-semibold text-[#0f777b] hover:bg-[#d5eae8]"
                          >
                            Edit
                          </button>

                          <button
                            disabled={deletingId === pkg.id}
                            onClick={() =>
                              handleDelete(pkg.id, pkg.packageName)
                            }
                            className="rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-200 disabled:opacity-50"
                          >
                            {deletingId === pkg.id ? "..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {packagePage && packagePage.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-5">
              <p className="text-sm text-gray-500">Page {packagePage.pageNumber} of {packagePage.totalPages}</p>
              <div className="flex gap-2">
                <button type="button" disabled={pageNumber <= 1 || loading} onClick={() => setPageNumber((current) => current - 1)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-40">Previous</button>
                <button type="button" disabled={pageNumber >= packagePage.totalPages || loading} onClick={() => setPageNumber((current) => current + 1)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
