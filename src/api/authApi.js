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
    throw error;
  }
  return body?.data ?? body;
};

export const loginOrRegisterWithGoogle = async ({ idToken, role }) => {
  const res = await fetch(`${API_BASE_URL}/auth/google`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ idToken, role }),
  });
  return handleResponse(res);
};

export const resolveGoogleAccount = async ({ idToken, role }) => {
  const res = await fetch(`${API_BASE_URL}/auth/google/resolve`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ idToken, role }),
  });
  return handleResponse(res);
};

export const requestPasswordReset = async (identifier) => {
  const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ identifier }),
  });
  return handleResponse(res);
};

export const verifyPasswordResetOTP = async (identifier, otp) => {
  const res = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ identifier, otp }),
  });
  return handleResponse(res);
};

export const resetPassword = async (identifier, otp, newPassword, confirmPassword) => {
  const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ identifier, otp, new_password: newPassword, confirm_password: confirmPassword }),
  });
  return handleResponse(res);
};

export const verifySignupOTP = async (identifier, otp, purpose = 'verification') => {
  const res = await fetch(`${API_BASE_URL}/auth/verify-signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ identifier, otp, purpose }),
  });
  return handleResponse(res);
};

export const resendVerificationOTP = async (identifier) => {
  const res = await fetch(`${API_BASE_URL}/auth/resend-verification`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ identifier }),
  });
  return handleResponse(res);
};

export const changePassword = async (currentPassword, newPassword, confirmPassword) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const res = await fetch(`${API_BASE_URL}/auth/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    }),
  });
  return handleResponse(res);
};

export const updateTwoFactor = async (enabled) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const res = await fetch(`${API_BASE_URL}/auth/two-factor`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ enabled }),
  });
  return handleResponse(res);
};