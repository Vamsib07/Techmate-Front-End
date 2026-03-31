import React, { useState } from 'react';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { createPageUrl, setUserIdentifierInStorage } from "@/utils";
import { loginUserAccount } from "@/api/userApi";
import { Monitor, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useGoogleIdentity } from "@/hooks/useGoogleIdentity";
import { toast } from "sonner";

export default function UserLogin() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState('');

  // Get return URL from query params
  const urlParams = new URLSearchParams(window.location.search);
  const returnUrl = urlParams.get('returnUrl');
  const GOOGLE_PREFILL_KEY = "customer_google_prefill";

  const handleExistingGoogleLogin = async (resp) => {
    sessionStorage.removeItem(GOOGLE_PREFILL_KEY);
    setError("");
    setGoogleError("");
    if (resp?.token) {
      localStorage.setItem("token", resp.token);
    }
    localStorage.setItem("role", "customer");
    localStorage.removeItem("helper_email");
    const userIdentifier = resp?.user?.email || resp?.user?.mobile;
    if (userIdentifier) {
      setUserIdentifierInStorage(userIdentifier);
    }
    window.location.href = returnUrl || createPageUrl("HelperDiscovery");
  };

  const {
    buttonRef: googleButtonRef,
    error: googleError,
    setError: setGoogleError,
    isLoading: isGoogleLoading,
  } = useGoogleIdentity({
    role: "customer",
    mode: "resolve",
    onSuccess: handleExistingGoogleLogin,
    onNewUser: ({ googleProfile, idToken }) => {
      try {
        sessionStorage.setItem(
          GOOGLE_PREFILL_KEY,
          JSON.stringify({
            ...(googleProfile || {}),
            idToken,
            role: "customer",
          })
        );
      } catch (storageErr) {
        console.warn("Unable to persist Google prefill data", storageErr);
      }

      const signupBase = createPageUrl("UserSignup");
      const params = new URLSearchParams();
      if (returnUrl) {
        params.set("returnUrl", returnUrl);
      }
      params.set("fromGoogle", "1");
      window.location.href = `${signupBase}?${params.toString()}`;
    },
  });

  const combinedError = error || googleError;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setGoogleError('');
    setIsLoggingIn(true);

    try {
      if (!identifier.trim() || !password.trim()) {
        setError("Email/mobile and password are required.");
        setIsLoggingIn(false);
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        setIsLoggingIn(false);
        return;
      }

      const resp = await loginUserAccount({ identifier, password });
      if (resp?.token) {
        localStorage.setItem("token", resp.token);
      }
      localStorage.setItem("role", "customer");
      localStorage.removeItem("helper_email");
      const userIdentifier = resp?.user?.email || resp?.user?.mobile || identifier;
      if (userIdentifier) {
        setUserIdentifierInStorage(userIdentifier);
      }
      // Redirect to return URL if present, otherwise to HelperDiscovery
      window.location.href = returnUrl || createPageUrl("HelperDiscovery");
    } catch (err) {
      // Check if this is a 2FA required error
      if (err?.requires2FA) {
        const verifyIdentifier = err?.identifier || identifier;
        toast.info("Two-factor authentication is enabled. An OTP has been sent to your email/phone.");
        setTimeout(() => {
          const verifyUrl = `${createPageUrl("VerifyAccount")}?identifier=${encodeURIComponent(verifyIdentifier)}&role=customer&purpose=two_factor`;
          window.location.href = verifyUrl;
        }, 1000);
        return;
      }
      // Check if this is an unverified account error
      if (err?.isUnverified) {
        const verifyIdentifier = err?.identifier || identifier; // Use error identifier or fallback to login identifier
        toast.info("An OTP has been sent to your email/phone. Please verify your account to continue.");
        setTimeout(() => {
          const verifyUrl = `${createPageUrl("VerifyAccount")}?identifier=${encodeURIComponent(verifyIdentifier)}&role=customer`;
          window.location.href = verifyUrl;
        }, 1000);
        return;
      }
      const msg = err?.message || 'Invalid credentials. Please try again.';
      setError(msg);
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-emerald-50/30 flex items-center justify-center p-6">
      {/* Back to Home */}
      <Link
        to={createPageUrl("HelperDiscovery")}
        className="absolute top-6 left-6 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        <span className="font-medium">Back to Home</span>
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <Link to={createPageUrl("HelperDiscovery")} className="flex justify-center mb-8">
          <div className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center">
              <Monitor className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900">TechBuddy</span>
          </div>
        </Link>

        {/* Login Card */}
        <div className="bg-white rounded-3xl shadow-xl p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Customer Login</h1>
            <p className="text-gray-600">
              Log in to find a helper
            </p>
          </div>

      {combinedError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
          {combinedError}
            </div>
          )}

      <div className="space-y-4 mb-6">
        <div className="w-full flex justify-center">
          <div ref={googleButtonRef} className="flex justify-center w-full" />
        </div>
        <div className="text-center text-sm text-gray-500">
          {isGoogleLoading ? "Signing you in with Google..." : "or use your account"}
        </div>
      </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address or Mobile Number
              </label>
              <Input
                type="text"
                placeholder="your.email@example.com or mobile number"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                className="text-lg py-6 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="text-lg py-6 rounded-xl pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <Link
                to={`${createPageUrl("ForgotPassword")}?role=customer`}
                className="text-sm text-gray-500 hover:text-gray-700 mt-2 inline-block"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              disabled={isLoggingIn}
              className="w-full bg-gray-900 hover:bg-gray-800 py-6 text-lg rounded-xl"
            >
              {isLoggingIn ? 'Logging in...' : 'Log in'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-600">
              New to TechBuddy?{' '}
              <Link
                to={returnUrl ? createPageUrl("UserSignup") + `?returnUrl=${encodeURIComponent(returnUrl)}` : createPageUrl("UserSignup")}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}