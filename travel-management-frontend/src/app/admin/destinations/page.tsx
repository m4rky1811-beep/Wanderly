
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Destination,
  getDestinations,
  createDestination,
  updateDestination,
  deleteDestination,
} from "@/services/api";

export default function AdminDestinationsPage() {
  const router = useRouter();

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deleteNotice, setDeleteNotice] = useState("");
  const [deleteFeedback, setDeleteFeedback] = useState<{
    destinationId: number;
    message: string;
  } | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);

  const [form, setForm] = useState({
    name: "",
    country: "",
    description: "",
  });

  const loadDestinations = useCallback(async (token: string) => {
    try {
      setError("");
      const data = await getDestinations(token);
      setDestinations(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load destinations"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const role = sessionStorage.getItem("role");

    if (!token || role !== "Admin") {
      router.replace(role ? "/" : "/login");
      return;
    }

    loadDestinations(token);
  }, [router, loadDestinations]);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  function resetForm() {
    setForm({ name: "", country: "", description: "" });
    setEditingId(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const token = sessionStorage.getItem("token");
    if (!token) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");

      if (editingId !== null) {
        await updateDestination(token, editingId, form);
        setMessage("Destination updated successfully!");
      } else {
        await createDestination(token, form);
        setMessage("Destination created successfully!");
      }

      resetForm();
      await loadDestinations(token);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(destination: Destination) {
    setEditingId(destination.id);
    setForm({
      name: destination.name,
      country: destination.country,
      description: destination.description || "",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this destination? Destinations with assigned tour packages cannot be deleted."
    );

    if (!confirmed) return;

    const token = sessionStorage.getItem("token");
    if (!token) return;

    try {
      setDeleteFeedback(null);
      setDeleteNotice("");
      setDeletingId(id);

      await deleteDestination(token, id);

      setDestinations((current) =>
        current.filter((destination) => destination.id !== id)
      );
      setDeleteNotice("Destination deleted successfully.");
    } catch (err) {
      setDeleteFeedback({
        destinationId: id,
        message: err instanceof Error ? err.message : "Could not delete this destination.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f3f6f6] p-10">
        Loading destinations...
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
            Manage Destinations
          </h1>
          <p className="mt-2 text-gray-600">
            Add, update and manage travel destinations.
          </p>
        </div>

        <section className="mb-10 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="mb-6 text-xl font-bold text-[#12262b]">
            {editingId !== null ? "Edit Destination" : "Add New Destination"}
          </h2>

          {error && (
            <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {message && (
            <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {message}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block font-semibold text-[#12262b]">
                  Destination Name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="e.g. Goa"
                  className="w-full rounded-xl border border-gray-200 p-3 text-[#12262b] outline-none focus:border-[#0f777b]"
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold text-[#12262b]">
                  Country
                </label>
                <input
                  name="country"
                  value={form.country}
                  onChange={handleChange}
                  required
                  maxLength={100}
                  placeholder="e.g. India"
                  className="w-full rounded-xl border border-gray-200 p-3 text-[#12262b] outline-none focus:border-[#0f777b]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block font-semibold text-[#12262b]">
                Description
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                maxLength={500}
                rows={4}
                placeholder="Describe this destination..."
                className="w-full rounded-xl border border-gray-200 p-3 text-[#12262b] outline-none focus:border-[#0f777b]"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#0f777b] px-6 py-3 font-semibold text-white hover:bg-[#0c6266] disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Destination"
                    : "Add Destination"}
              </button>

              {editingId !== null && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-gray-200 px-6 py-3 font-semibold text-[#12262b]"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="mb-6 text-xl font-bold text-[#12262b]">
            All Destinations ({destinations.length})
          </h2>

          {deleteNotice && (
            <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {deleteNotice}
            </p>
          )}

          {destinations.length === 0 ? (
            <p className="text-gray-500">No destinations found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b text-sm text-gray-500">
                    <th className="p-4">Name</th>
                    <th className="p-4">Country</th>
                    <th className="p-4">Description</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {destinations.map((destination) => (
                    <tr
                      key={destination.id}
                      className="border-b last:border-0"
                    >
                      <td className="p-4 font-semibold text-[#12262b]">
                        {destination.name}
                      </td>
                      <td className="p-4 text-gray-600">
                        {destination.country}
                      </td>
                      <td className="max-w-xs p-4 text-gray-600">
                        {destination.description || "—"}
                      </td>
                      <td className="p-4">
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleEdit(destination)}
                            className="font-semibold text-[#0f777b]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === destination.id}
                            onClick={() => handleDelete(destination.id)}
                            className="font-semibold text-red-600 disabled:opacity-50"
                          >
                            {deletingId === destination.id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                        {deleteFeedback?.destinationId === destination.id && (
                          <p role="alert" className="mt-2 max-w-xs rounded-lg bg-red-50 p-2 text-sm text-red-700">
                            Destination was not deleted. {deleteFeedback.message}
                          </p>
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
