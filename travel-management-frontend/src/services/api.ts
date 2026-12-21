
const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5117/api"
).replace(/\/+$/, "");

// Centralized API response handler
async function handleApiResponse<T>(
  response: Response,
  fallbackMessage: string
): Promise<T> {
  const responseText = await response.text();

  let result: any = {};

  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch {
      result = responseText;
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Session expired. Please login again.");
    }

    if (response.status === 403) {
      throw new Error("You are not authorized to perform this action.");
    }

    let errorMessage = fallbackMessage;

    if (typeof result === "string" && result.trim()) {
      errorMessage = result;
    } else if (result && typeof result === "object") {
      errorMessage =
        result.message ||
        result.title ||
        fallbackMessage;
    }

    throw new Error(errorMessage);
  }

  return result as T;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  name: string;
  email: string;
  role: string;
}

export function saveAuthSession(auth: AuthResponse) {
  sessionStorage.setItem("token", auth.token);
  sessionStorage.setItem("refreshToken", auth.refreshToken);
  sessionStorage.setItem("name", auth.name);
  sessionStorage.setItem("role", auth.role);
  window.dispatchEvent(new Event("authChanged"));
}

let refreshInFlight: Promise<string | null> | null = null;

function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;

  const refreshToken = sessionStorage.getItem("refreshToken");
  if (!refreshToken) return Promise.resolve(null);

  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${API_URL}/Auth/refresh-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      const auth = await handleApiResponse<AuthResponse>(
        response,
        "Your session has expired. Please log in again."
      );
      saveAuthSession(auth);
      return auth.token;
    } catch {
      sessionStorage.removeItem("token");
      sessionStorage.removeItem("refreshToken");
      sessionStorage.removeItem("name");
      sessionStorage.removeItem("role");
      window.dispatchEvent(new Event("authChanged"));
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function authenticatedFetch(
  token: string,
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const currentToken = sessionStorage.getItem("token") || token;
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${currentToken}`);

  const response = await fetch(input, { ...init, headers });
  if (response.status !== 401) return response;

  const refreshedToken = await refreshAccessToken();
  if (!refreshedToken) return response;

  const retryHeaders = new Headers(init.headers);
  retryHeaders.set("Authorization", `Bearer ${refreshedToken}`);
  return fetch(input, { ...init, headers: retryHeaders });
}

// Models and interfaces

export interface TourPackage {
  id: number;
  packageName: string;
  price: number;
  durationDays: number;
  destinationId: number;
  destinationName: string;
  imageUrl: string | null;
}

export interface TourPackageResponse {
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  data: TourPackage[];
}

export interface TourPackageQuery {
  search?: string;
  destinationId?: number;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: "name" | "price" | "duration";
  sortOrder?: "asc" | "desc";
  pageNumber?: number;
  pageSize?: number;
}

export interface Booking {
  id: number;
  tourPackageId: number;
  packageName: string;
  destinationName: string;
  travelDate: string;
  numberOfPeople: number;
  totalAmount: number;
  bookingDate: string;
  status: string;
  customerName?: string;
  customerEmail?: string;
  hasReview: boolean;
  canReview: boolean;
}

export interface PackageReview {
  id: number;
  bookingId: number;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface PackageReviewSummary {
  averageRating: number;
  reviewCount: number;
  reviews: PackageReview[];
}

export interface ReviewSummary {
  overallVibe: string;
  topPros: string[];
  commonCons: string[];
  reviewCount: number;
}

export interface DashboardSummary {
  totalBookings: number;
  totalCustomers: number;
  totalTourPackages: number;
  pendingBookings: number;
  cancelledBookings: number;
  totalBookingValue: number;
  confirmedBookings: number;
  confirmedBookingValue: number;
  recentBookings: {
    bookingId: number;
    customerName: string;
    packageName: string;
    bookingDate: string;
    totalAmount: number;
    status: string;
  }[];
}

export interface CreateBookingRequest {
  tourPackageId: number;
  travelDate: string;
  numberOfPeople: number;
}

export interface Destination {
  id: number;
  name: string;
  country: string;
  description?: string;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
}
export interface ActivityLog {
  id: number;
  bookingId: number | null;
  adminUserId: number | null;
  adminName: string;
  action: string;
  details: string;
  createdAt: string;
}
export interface TourPackageInput {
  packageName: string;
  price: number;
  durationDays: number;
  destinationId: number;
  imageUrl?: string | null;
}

// Authentication

export async function loginUser(email: string, password: string) {
  const response = await fetch(`${API_URL}/Auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  return handleApiResponse<AuthResponse>(response, "Login failed. Please try again.");
}

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}/Auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });

  return handleApiResponse<AuthResponse>(response, "Registration failed. Please try again.");
}

export async function logoutUser(refreshToken: string): Promise<void> {
  const response = await fetch(`${API_URL}/Auth/logout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });

  if (!response.ok && response.status !== 401) {
    await handleApiResponse<unknown>(response, "Could not log out on the server.");
  }
}

// Tour Packages

export async function getTourPackages(
  token: string,
  query: TourPackageQuery = {}
): Promise<TourPackageResponse> {
  const params = new URLSearchParams();

  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.destinationId) params.set("destinationId", query.destinationId.toString());
  if (query.minPrice !== undefined) params.set("minPrice", query.minPrice.toString());
  if (query.maxPrice !== undefined) params.set("maxPrice", query.maxPrice.toString());
  if (query.sortBy) params.set("sortBy", query.sortBy);
  if (query.sortOrder) params.set("sortOrder", query.sortOrder);
  params.set("pageNumber", (query.pageNumber ?? 1).toString());
  params.set("pageSize", (query.pageSize ?? 10).toString());

  const response = await authenticatedFetch(token, `${API_URL}/TourPackage?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  return handleApiResponse<TourPackageResponse>(
    response,
    "Failed to load packages."
  );
}

export async function getTourPackageById(
  token: string,
  id: string
): Promise<TourPackage> {
  const response = await authenticatedFetch(token, `${API_URL}/TourPackage/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  return handleApiResponse<TourPackage>(
    response,
    "Tour package could not be found."
  );
}
export async function uploadPackageImage(
  token: string,
  file: File
): Promise<{ imageUrl: string }> {
  const formData = new FormData();

  formData.append("file", file);

  const response = await authenticatedFetch(token, `${API_URL}/ImageUpload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  return handleApiResponse<{ imageUrl: string }>(
    response,
    "Could not upload package image."
  );
}

export async function deletePackageImage(
  token: string,
  imageUrl: string
): Promise<void> {
  const response = await authenticatedFetch(token, `${API_URL}/ImageUpload`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ imageUrl }),
  });

  await handleApiResponse<unknown>(
    response,
    "The old package image could not be removed."
  );
}

export async function createTourPackage(
  token: string,
  packageData: TourPackageInput
): Promise<TourPackage> {
  const response = await authenticatedFetch(token, `${API_URL}/TourPackage`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(packageData),
  });

  return handleApiResponse<TourPackage>(
    response,
    "Could not create package."
  );
}

export async function updateTourPackage(
  token: string,
  id: number,
  packageData: TourPackageInput
): Promise<TourPackage> {
  const response = await authenticatedFetch(token, `${API_URL}/TourPackage/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(packageData),
  });

  return handleApiResponse<TourPackage>(
    response,
    "Could not update package."
  );
}

export async function deleteTourPackage(
  token: string,
  id: number
): Promise<boolean> {
  const response = await authenticatedFetch(token, `${API_URL}/TourPackage/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  await handleApiResponse<unknown>(
    response,
    "Could not delete package."
  );

  return true;
}

// Destinations

export async function getDestinations(
  token: string
): Promise<Destination[]> {
  const response = await authenticatedFetch(token, `${API_URL}/Destination`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  return handleApiResponse<Destination[]>(
    response,
    "Could not load destinations."
  );
}

export async function createDestination(
  token: string,
  destinationData: {
    name: string;
    country: string;
    description: string;
  }
) {
  const response = await authenticatedFetch(token, `${API_URL}/Destination`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(destinationData),
  });

  return handleApiResponse<Destination>(
    response,
    "Failed to create destination."
  );
}

export async function updateDestination(
  token: string,
  id: number,
  destinationData: {
    name: string;
    country: string;
    description: string;
  }
) {
  const response = await authenticatedFetch(token, `${API_URL}/Destination/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(destinationData),
  });

  return handleApiResponse<Destination>(
    response,
    "Failed to update destination."
  );
}

export async function deleteDestination(
  token: string,
  id: number
): Promise<void> {
  const response = await authenticatedFetch(token, `${API_URL}/Destination/${id}`, {
    method: "DELETE",
  });

  await handleApiResponse<unknown>(response, "Failed to delete destination.");
}

// Admin User Management

export async function getAllUsers(
  token: string
): Promise<AdminUser[]> {
  const response = await authenticatedFetch(token, `${API_URL}/AdminUser`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  return handleApiResponse<AdminUser[]>(
    response,
    "Failed to fetch users."
  );
}

export async function updateUserRole(
  token: string,
  userId: number,
  role: "User" | "Admin"
) {
  const response = await authenticatedFetch(token,
    `${API_URL}/AdminUser/${userId}/role`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ role }),
    }
  );

  return handleApiResponse<{ message: string }>(
    response,
    "Failed to update user role."
  );
}

// Bookings

export async function getDashboardSummary(
  token: string
): Promise<DashboardSummary> {
  const response = await authenticatedFetch(token, `${API_URL}/Dashboard`, {
    cache: "no-store",
  });

  return handleApiResponse<DashboardSummary>(
    response,
    "Could not load dashboard statistics."
  );
}

export async function createBooking(
  token: string,
  booking: CreateBookingRequest
): Promise<Booking> {
  const response = await authenticatedFetch(token, `${API_URL}/Booking`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(booking),
  });

  return handleApiResponse<Booking>(
    response,
    "Booking failed."
  );
}

export async function getMyBookings(
  token: string
): Promise<Booking[]> {
  const response = await authenticatedFetch(token, `${API_URL}/Booking/my-bookings`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  const result = await handleApiResponse<any>(
    response,
    "Could not load your bookings."
  );

  return Array.isArray(result) ? result : result.data ?? [];
}

export async function getMyBookingHistory(
  token: string
): Promise<ActivityLog[]> {
  const response = await authenticatedFetch(
    token,
    `${API_URL}/Booking/my-bookings/history`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }
  );

  return handleApiResponse<ActivityLog[]>(response, "Could not load booking history.");
}

export async function getPackageReviews(
  token: string,
  packageId: number
): Promise<PackageReviewSummary> {
  const response = await authenticatedFetch(
    token,
    `${API_URL}/PackageReview/package/${packageId}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }
  );

  return handleApiResponse<PackageReviewSummary>(
    response,
    "Could not load package reviews."
  );
}

export async function getPackageReviewSummary(
  packageId: number
): Promise<ReviewSummary | null> {
  const response = await fetch(
    `${API_URL}/PackageReview/package/${packageId}/summary`,
    { cache: "no-store" }
  );

  if (response.status === 404) return null;

  return handleApiResponse<ReviewSummary>(
    response,
    "Failed to load AI review summary."
  );
}

export async function submitPackageReview(
  token: string,
  bookingId: number,
  rating: number,
  comment: string
): Promise<PackageReview> {
  const response = await authenticatedFetch(
    token,
    `${API_URL}/PackageReview/booking/${bookingId}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ rating, comment }),
    }
  );

  return handleApiResponse<PackageReview>(
    response,
    "Could not submit your review."
  );
}

export async function cancelBooking(
  token: string,
  bookingId: number,
  cancellationReason: string
) {
  const response = await authenticatedFetch(token,
    `${API_URL}/Booking/${bookingId}/cancel`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        cancellationReason: cancellationReason,
      }),
    }
  );

  await handleApiResponse<unknown>(
    response,
    "Failed to cancel booking."
  );

  return true;
}

export async function getAllBookings(
  token: string
): Promise<Booking[]> {
  const response = await authenticatedFetch(token, `${API_URL}/Booking`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  const result = await handleApiResponse<any>(
    response,
    "Could not load all bookings."
  );

  return Array.isArray(result) ? result : result.data ?? [];
}

export async function getPagedBookings(
  token: string,
  query: BookingQuery
): Promise<BookingPagedResponse> {
  const params = new URLSearchParams();

  if (query.status) params.append("status", query.status);
  if (query.search) params.append("search", query.search);
  if (query.travelDate) params.append("travelDate", query.travelDate);

  params.append("pageNumber", query.pageNumber.toString());
  params.append("pageSize", query.pageSize.toString());

  const response = await authenticatedFetch(token,
    `${API_URL}/Booking?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }
  );

  return handleApiResponse<BookingPagedResponse>(
    response,
    "Could not load bookings."
  );
}


export async function getPendingBookings(
  token: string
): Promise<Booking[]> {
  const response = await authenticatedFetch(token, `${API_URL}/Booking/pending`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  const result = await handleApiResponse<any>(
    response,
    "Could not load pending bookings."
  );

  return Array.isArray(result) ? result : result.data ?? [];
}

export async function approveBooking(
  token: string,
  bookingId: number
) {
  const response = await authenticatedFetch(token,
    `${API_URL}/Booking/${bookingId}/approve`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return handleApiResponse<unknown>(
    response,
    "Could not approve booking."
  );
}

export async function rejectBooking(
  token: string,
  bookingId: number
) {
  const response = await authenticatedFetch(token,
    `${API_URL}/Booking/${bookingId}/reject`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return handleApiResponse<unknown>(
    response,
    "Could not reject booking."
  );
}

export interface BookingQuery {
  status?: string;
  search?: string;
  travelDate?: string;
  pageNumber: number;
  pageSize: number;
}

export interface BookingPagedResponse {
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  data: Booking[];
}

export async function getActivityLogs(
  token: string,
  count: number = 50
): Promise<ActivityLog[]> {
  const response = await authenticatedFetch(token,
    `${API_URL}/ActivityLog?count=${count}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }
  );

  return handleApiResponse<ActivityLog[]>(
    response,
    "Failed to fetch activity logs"
  );
  
}
export async function getBookingActivityLogs(
  token: string,
  bookingId: number
): Promise<ActivityLog[]> {
  const response = await authenticatedFetch(token,
    `${API_URL}/ActivityLog/booking/${bookingId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }
  );

  return handleApiResponse<ActivityLog[]>(
    response,
    "Could not load booking history."
  );
}
