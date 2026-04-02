import { isEmail } from "@/utils";

const envBase = import.meta.env.VITE_API_BASE_URL;
const API_BASE_URL =
  envBase && envBase !== "null" && envBase !== "undefined" && envBase.trim() !== ""
    ? envBase
    : "http://localhost:4001/api";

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

export const createHelpRequest = async (payload) => {
  console.log("=== createHelpRequest API ===");
  console.log("Payload:", payload);
  
  // If payload has user_email, check if it's actually a phone number
  // and convert it to the appropriate field
  const processedPayload = { ...payload };
  
  // Check if user_email is provided and if it's actually a phone
  if (processedPayload.user_email && !isEmail(processedPayload.user_email)) {
    // It's a phone number, move it to user_phone
    processedPayload.user_phone = processedPayload.user_email;
    delete processedPayload.user_email;
  }
  
  // If user_email is provided and is a valid email, keep it as is
  // If user_phone is provided, keep it as is
  
  console.log("Processed payload:", processedPayload);
  console.log("Stringified:", JSON.stringify(processedPayload));
  
  const res = await fetch(`${API_BASE_URL}/help-requests`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(processedPayload),
  });
  return handleResponse(res);
};

export const fetchHelpRequests = async ({
  user_email,
  user_phone,
  user_identifier, // New parameter: accepts email or phone, will determine which field to use
  helper_email,
  status,
  page,
  per_page,
} = {}) => {
  const searchParams = new URLSearchParams();
  
  // Handle user identifier - can be passed as user_identifier (email or phone)
  // or as separate user_email/user_phone for backward compatibility
  if (user_identifier) {
    if (isEmail(user_identifier)) {
      searchParams.append("user_email", user_identifier);
    } else {
      searchParams.append("user_phone", user_identifier);
    }
  } else {
    // Backward compatibility: use explicit user_email or user_phone if provided
    if (user_email) {
      // Check if it's actually a phone number
      if (isEmail(user_email)) {
        searchParams.append("user_email", user_email);
      } else {
        searchParams.append("user_phone", user_email);
      }
    }
    if (user_phone) {
      searchParams.append("user_phone", user_phone);
    }
  }
  
  if (helper_email) searchParams.append("helper_email", helper_email);
  if (status) searchParams.append("status", status);
  if (page != null) searchParams.append("page", String(page));
  if (per_page != null) searchParams.append("per_page", String(per_page));

  const res = await fetch(`${API_BASE_URL}/help-requests?${searchParams.toString()}`, {
    method: "GET",
  });
  return handleResponse(res);
};

export const fetchHelpRequest = async (id) => {
  const res = await fetch(`${API_BASE_URL}/help-requests/${id}`, {
    method: "GET",
  });
  return handleResponse(res);
};

export const updateHelpRequest = async (id, payload) => {
  const res = await fetch(`${API_BASE_URL}/help-requests/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const updateHelpRequestStatus = async (id, status) => {
  const res = await fetch(`${API_BASE_URL}/help-requests/${id}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });
  return handleResponse(res);
};

export const connectHelperToRequest = async (requestId, helperEmail) => {
  const res = await fetch(`${API_BASE_URL}/help-requests/${requestId}/connect`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ helper_email: helperEmail }),
  });
  return handleResponse(res);
};

export const disconnectHelperFromRequest = async (requestId, helperEmail) => {
  const res = await fetch(`${API_BASE_URL}/help-requests/${requestId}/disconnect`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ helper_email: helperEmail }),
  });
  return handleResponse(res);
};

export const closeHelpRequest = async (requestId, status = "cancelled") => {
  const res = await fetch(`${API_BASE_URL}/help-requests/${requestId}/status`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });
  return handleResponse(res);
};

// Mark custom requests as viewed by a helper
export const markRequestsAsViewed = async (requestIds) => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE_URL}/help-requests/mark-viewed`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      request_ids: requestIds,
    }),
  });
  return handleResponse(res);
};

// Get count of unviewed custom requests for a helper
export const getUnviewedCustomRequestsCount = async () => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE_URL}/help-requests/unviewed-count`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return handleResponse(res);
};

// Fetch video credentials for a help request (Agora or Jitsi)
export const fetchVideoCredentials = async (helpRequestId, role) => {
  const params = role ? `?role=${role}` : '';
  const res = await fetch(`${API_BASE_URL}/payments/video-credentials/${helpRequestId}${params}`, {
    method: "GET",
  });
  return handleResponse(res);
};

// Get meeting configuration (which provider is enabled)
export const getMeetingConfig = async () => {
  const res = await fetch(`${API_BASE_URL}/payments/meeting-config`, {
    method: "GET",
  });
  return handleResponse(res);
};