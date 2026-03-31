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
    const error = new Error(message);
    // Check if this is an unverified account error
    if (res.status === 403 && message.includes("Account not verified")) {
      error.isUnverified = true;
      // Extract identifier from error response body, or fallback to localStorage
      const identifier = isJson && body?.identifier 
        ? body.identifier
        : (typeof window !== 'undefined' 
          ? (localStorage.getItem('user_email') || localStorage.getItem('user_number') || localStorage.getItem('helper_email'))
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

export const createUserAccount = async (payload) => {
  const res = await fetch(`${API_BASE_URL}/auth/customer-register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const loginUserAccount = async ({ identifier, password }) => {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ identifier, password, role: "customer" }),
  });
  return handleResponse(res);
};

export const logoutAccount = async (token) => {
  const res = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  return handleResponse(res);
};

export const getUserProfile = async (emailOrUserId) => {
  // Return null early if the input is null, undefined, or empty string
  if (!emailOrUserId || emailOrUserId === 'null' || emailOrUserId === 'undefined') {
    return null;
  }

  // Convert to string and trim
  const identifier = String(emailOrUserId).trim();
  
  if (identifier === '') {
    return null;
  }

  const searchParams = new URLSearchParams();
  // Check if it's a number (user_id) or string (email/phone)
  if (typeof emailOrUserId === 'number' || /^\d+$/.test(identifier)) {
    searchParams.append('user_id', identifier);
  } else {
    // Pass as email parameter - backend will search both email and mobile fields
    searchParams.append('email', identifier);
  }
  const res = await fetch(`${API_BASE_URL}/users/profile?${searchParams.toString()}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  return handleResponse(res);
};

export const getCurrentUserProfile = async () => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (!token) {
    throw new Error('No authentication token found');
  }
  
  const res = await fetch(`${API_BASE_URL}/users/me`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return handleResponse(res);
};

export const updateUserProfile = async (payload) => {
  const res = await fetch(`${API_BASE_URL}/users/profile`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const uploadUserProfileImage = async (file) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (!token) {
    throw new Error('No authentication token found');
  }

  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE_URL}/users/profile/image`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  return handleResponse(res);
};

export const downloadUserData = async () => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (!token) {
    throw new Error('No authentication token found');
  }
  
  const res = await fetch(`${API_BASE_URL}/users/download-data`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  
  if (!res.ok) {
    const contentType = res.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const body = isJson ? await res.json() : await res.text();
    const message = isJson ? body?.message || body?.error || "Request failed" : "Request failed";
    throw new Error(message);
  }
  
  // Get the CSV data
  const csvData = await res.text();
  
  // Get filename from Content-Disposition header or generate one
  const contentDisposition = res.headers.get('Content-Disposition');
  let filename = `user-data-${Date.now()}.csv`;
  if (contentDisposition) {
    const filenameMatch = contentDisposition.match(/filename="?(.+)"?/i);
    if (filenameMatch) {
      filename = filenameMatch[1];
    }
  }
  
  // Create blob and trigger download
  const blob = new Blob([csvData], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
  
  return { success: true, filename };
};

export const deleteAccount = async () => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (!token) {
    throw new Error('No authentication token found');
  }
  
  const res = await fetch(`${API_BASE_URL}/users/account`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return handleResponse(res);
};

export const updateNotificationPreferences = async (preferences) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (!token) {
    throw new Error('No authentication token found');
  }
  
  const res = await fetch(`${API_BASE_URL}/users/notification-preferences`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(preferences),
  });
  return handleResponse(res);
};
