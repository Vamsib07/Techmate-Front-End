const envBase = import.meta.env.VITE_API_BASE_URL;
const API_BASE_URL =
  envBase && envBase !== "null" && envBase !== "undefined" && envBase.trim() !== ""
    ? envBase
    : "http://localhost:4001/api";

const getAuthToken = () => {
  return localStorage.getItem("token") || localStorage.getItem("auth_token");
};

const handleResponse = async (res) => {
  const contentType = res.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const body = isJson ? await res.json() : await res.text();
  if (!res.ok) {
    const message = isJson ? body?.message || body?.error || "Request failed" : "Request failed";
    throw new Error(message);
  }
  return body?.data ?? body;
};

// Create a review
export const createReview = async (payload) => {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${API_BASE_URL}/reviews`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

// Get reviews for a helper - Public endpoint (no authentication required)
export const getHelperReviews = async ({ helper_id, helper_email }) => {
  const searchParams = new URLSearchParams();
  if (helper_id) searchParams.append("helper_id", helper_id);
  if (helper_email) searchParams.append("helper_email", helper_email);

  // No authentication token needed for fetching reviews
  const res = await fetch(`${API_BASE_URL}/reviews/helper?${searchParams.toString()}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  return handleResponse(res);
};

// Get a single review
export const getReview = async (id) => {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}/reviews/${id}`, {
    method: "GET",
    headers,
  });
  return handleResponse(res);
};

// Update a review
export const updateReview = async (id, payload) => {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${API_BASE_URL}/reviews/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

// Delete a review
export const deleteReview = async (id) => {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Authentication required");
  }

  const res = await fetch(`${API_BASE_URL}/reviews/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return handleResponse(res);
};

