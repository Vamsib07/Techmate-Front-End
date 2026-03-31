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

const getAuthToken = () => {
  return localStorage.getItem("token");
};

export const checkoutSession = async (payload) => {
  const res = await fetch(`${API_BASE_URL}/payments/checkout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const createWalletTopUp = async ({ helper_email, amount_cents }) => {
  const res = await fetch(`${API_BASE_URL}/payments/wallet/top-up`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ helper_email, amount_cents }),
  });
  return handleResponse(res);
};

export const confirmWalletTopUp = async (paymentIntentId) => {
  const res = await fetch(`${API_BASE_URL}/payments/wallet/confirm-top-up`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentIntentId }),
  });
  return handleResponse(res);
};

export const fetchWallet = async (user_email, helper_email) => {
  const url = new URL(`${API_BASE_URL}/payments/wallet/me`);
  if (user_email) url.searchParams.append("user_email", user_email);
  if (helper_email) url.searchParams.append("helper_email", helper_email);
  const res = await fetch(url.toString(), { method: "GET" });
  return handleResponse(res);
};

export const withdraw = async (payload) => {
  const res = await fetch(`${API_BASE_URL}/payments/withdraw`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

// New payout and wallet API functions
export const fetchPayoutSettings = async () => {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/payouts/settings`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  return handleResponse(res);
};

export const addBankAccount = async ({ schedule } = {}) => {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/payouts/bank`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ schedule }),
  });
  return handleResponse(res);
};

export const completeBankAccount = async ({ setupIntentId }) => {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/payouts/bank-complete`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ setupIntentId }),
  });
  return handleResponse(res);
};

export const updatePayoutSchedule = async ({ interval, weekly_anchor }) => {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/payouts/schedule`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ interval, weekly_anchor }),
  });
  return handleResponse(res);
};

export const withdrawFromWallet = async ({ amount }) => {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/wallet/withdraw`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ amount }),
  });
  return handleResponse(res);
};

export const createAddFundsCheckoutSession = async ({ amount }) => {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/wallet/add-funds`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ amount }),
  });
  return handleResponse(res);
};

// Legacy endpoint - kept for backward compatibility
export const createAddFundsIntent = async ({ amount }) => {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/wallet/add-funds/intent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ amount }),
  });
  return handleResponse(res);
};

export const fetchPayouts = async (user_email) => {
  const url = new URL(`${API_BASE_URL}/payments/payouts/me`);
  if (user_email) url.searchParams.append("user_email", user_email);
  const res = await fetch(url.toString(), { method: "GET" });
  return handleResponse(res);
};

export const createConnectLink = async (payload) => {
  const res = await fetch(`${API_BASE_URL}/payments/connect-link`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const confirmSession = async (sessionId) => {
  const res = await fetch(`${API_BASE_URL}/payments/confirm-session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId }),
  });
  return handleResponse(res);
};

export const confirmPaymentIntent = async (paymentIntentId, helpRequestId) => {
  const res = await fetch(`${API_BASE_URL}/payments/confirm-payment-intent`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentIntentId, helpRequestId }),
  });
  return handleResponse(res);
};

export const createCheckoutLink = async (payload) => {
  const res = await fetch(`${API_BASE_URL}/payments/create-checkout-link`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

export const sendTip = async (payload) => {
  const res = await fetch(`${API_BASE_URL}/payments/tip`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
};

// Payment Methods API functions
export const getPaymentMethods = async () => {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/payments/methods`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  return handleResponse(res);
};

export const addPaymentMethod = async (paymentMethodId, name = null) => {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/payments/methods`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ paymentMethodId, name }),
  });
  return handleResponse(res);
};

export const setDefaultPaymentMethod = async (id) => {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/payments/methods/${id}/set-default`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  return handleResponse(res);
};

export const deletePaymentMethod = async (id) => {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/payments/methods/${id}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  return handleResponse(res);
};

// Zoom Meeting API functions
export const createZoomMeeting = async ({ helpRequestId, helperName, duration } = {}) => {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/payments/zoom/create-meeting`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ helpRequestId, helperName, duration }),
  });
  return handleResponse(res);
};

export const getZoomStatus = async () => {
  const res = await fetch(`${API_BASE_URL}/payments/zoom/status`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  return handleResponse(res);
};
