const envBase = import.meta.env.VITE_API_BASE_URL;
// Default to the running backend port (4001). Env can override via VITE_API_BASE_URL.
const API_BASE_URL =
  envBase && envBase !== "null" && envBase !== "undefined" && envBase.trim() !== ""
    ? envBase
    : "http://localhost:4001/api";

const handleResponse = async (res) => {
  // Handle 413/414 (Payload/URI Too Large) errors specifically
  if (res.status === 413 || res.status === 414) {
    const errorMessage = "The request is too large. Please reduce your profile photo size or try a smaller image (under 3MB).";
    throw new Error(errorMessage);
  }

  const contentType = res.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  
  // For 413/414, the response might be HTML or plain text, so handle gracefully
  let body;
  try {
    body = isJson ? await res.json() : await res.text();
  } catch (parseError) {
    // If parsing fails (e.g., HTML error page), use the status-based message
    if (res.status === 413 || res.status === 414) {
      throw new Error("The request is too large. Please reduce your profile photo size or try a smaller image (under 3MB).");
    }
    throw new Error("Request failed. Please try again.");
  }

  if (!res.ok) {
    const message = isJson ? body?.message || body?.error || "Request failed" : "Request failed";
    const error = new Error(message);
    // Check if this is an unverified account error
    if (res.status === 403 && message.includes("Account not verified")) {
      error.isUnverified = true;
      // Extract identifier from error response body, or fallback to localStorage
      const identifier = isJson && body?.identifier 
        ? body.identifier
        : (typeof window !== 'undefined' 
          ? (localStorage.getItem('helper_email') || localStorage.getItem('user_email') || localStorage.getItem('user_number'))
          : null);
      error.identifier = identifier;
    }
    // Check if this is a 2FA required error
    if (res.status === 403 && isJson && body?.requires_2fa) {
      error.requires2FA = true;
      error.identifier = body?.identifier || null;
    }
    throw error;
  }
  return body?.data ?? body;
};

export const createHelperProfile = async (payload, token) => {
  const res = await fetch(`${API_BASE_URL}/helpers/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const fetchHelperProfile = async ({ id, user_id, email, mobile }, token) => {
  const searchParams = new URLSearchParams();
  if (id) searchParams.append("id", id);
  if (user_id) searchParams.append("user_id", user_id);
  if (email) searchParams.append("email", email);
  if (mobile) searchParams.append("mobile", mobile);
  const res = await fetch(`${API_BASE_URL}/helpers/profile?${searchParams.toString()}`, {
    method: "GET",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  // For signup/login flows it's normal that a helper profile may not exist yet.
  // Treat 404 from this endpoint as "no profile" instead of an exceptional error.
  if (res.status === 404) {
    return null;
  }

  return handleResponse(res);
};

export const searchHelpers = async ({
  search,
  skills,
  is_available,
  status,
  page,
  per_page,
  price_tier,
  rating_tier,
  badges,
} = {}) => {
  const searchParams = new URLSearchParams();
  if (search) searchParams.append("search", search);
  if (Array.isArray(skills)) {
    skills.forEach((skill) => searchParams.append("skills", skill));
  } else if (skills) {
    searchParams.append("skills", skills);
  }
  if (is_available !== undefined) {
    searchParams.append("is_available", is_available);
  }
  if (status) {
    searchParams.append("status", status);
  }
  if (page != null) {
    searchParams.append("page", String(page));
  }
  if (per_page != null) {
    searchParams.append("per_page", String(per_page));
  }
  if (price_tier) {
    searchParams.append("price_tier", price_tier);
  }
  if (rating_tier) {
    searchParams.append("rating_tier", rating_tier);
  }
  if (Array.isArray(badges)) {
    badges.forEach((badge) => searchParams.append("badges", badge));
  } else if (badges) {
    searchParams.append("badges", badges);
  }

  const res = await fetch(`${API_BASE_URL}/helpers?${searchParams.toString()}`, {
    method: "GET",
  });
  return handleResponse(res);
};

export const updateHelperProfile = async (payload) => {
  const res = await fetch(`${API_BASE_URL}/helpers/profile`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const purchaseBoost = async ({ user_id, email, mobile, hours }) => {
  const res = await fetch(`${API_BASE_URL}/helpers/boost`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ user_id, email, mobile, hours }),
  });
  return handleResponse(res);
};

export const updateHelperAvailability = async ({ user_id, email, is_available }) => {
  const res = await fetch(`${API_BASE_URL}/helpers/availability`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ user_id, email, is_available }),
  });
  return handleResponse(res);
};

export const loginHelper = async ({ identifier, password }) => {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ identifier, password, role: "helper" }),
  });
  return handleResponse(res);
};
