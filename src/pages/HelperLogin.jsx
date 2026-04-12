import React, { useState } from 'react';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { loginHelper, fetchHelperProfile } from "@/api/helpersApi";
import { Monitor, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useGoogleIdentity } from "@/hooks/useGoogleIdentity";
import { toast } from "sonner";

export default function HelperLogin() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState('');
  const [unverifiedIdentifier, setUnverifiedIdentifier] = useState(null);
  const HELPER_GOOGLE_PREFILL = "helper_google_prefill";
  const handleExistingHelperLogin = async (resp) => {
    sessionStorage.removeItem(HELPER_GOOGLE_PREFILL);
    setError("");
    setGoogleError("");
    if (resp?.token) {
      localStorage.setItem("token", resp.token);
    }
    localStorage.setItem("role", "helper");
    localStorage.removeItem("user_email");
    const helperIdentifier = resp?.user?.email || resp?.user?.mobile || identifier;
    if (helperIdentifier) {
      localStorage.setItem("helper_email", helperIdentifier);
    }
    try {
      if (helperIdentifier) {
        const isEmail = helperIdentifier.includes('@');
        const profile = await fetchHelperProfile(
          { [isEmail ? 'email' : 'mobile']: helperIdentifier },
          resp?.token
        );
        if (profile) {
          window.location.href = createPageUrl("HelperDashboard");
          return;
        }
      }
    } catch (errProfile) {
      console.log("No helper profile yet after Google login.", errProfile);
    }
    window.location.href = createPageUrl("HelperSignup");
  };

  const {
    buttonRef: googleButtonRef,
    error: googleError,
    setError: setGoogleError,
    isLoading: isGoogleLoading,
  } = useGoogleIdentity({
    role: "helper",
    mode: "resolve",
    onSuccess: handleExistingHelperLogin,
    onNewUser: ({ googleProfile, idToken }) => {
      try {
        sessionStorage.setItem(
          HELPER_GOOGLE_PREFILL,
          JSON.stringify({
            ...(googleProfile || {}),
            idToken,
            role: "helper",
          })
        );
      } catch (storageErr) {
        console.warn("Unable to persist helper Google prefill data", storageErr);
      }

      const signupBase = createPageUrl("HelperSignup");
      const params = new URLSearchParams();
      params.set("fromGoogle", "1");
      window.location.href = `${signupBase}?${params.toString()}`;
    },
  });

  const combinedError = error || googleError;

  // Check if already logged in
  React.useEffect(() => {
    const checkExistingSession = async () => {
      const existingHelperIdentifier = localStorage.getItem("helper_email");
      const existingRole = localStorage.getItem("role");
      
      if (existingHelperIdentifier && existingRole === "helper") {
        try {
          // Verify the session is still valid
          const isEmail = existingHelperIdentifier.includes('@');
          const profile = await fetchHelperProfile({ 
            [isEmail ? 'email' : 'mobile']: existingHelperIdentifier 
          });
          if (profile) {
            // Valid session exists, redirect to dashboard
            window.location.href = createPageUrl("HelperDashboard");
            return;
          }
        } catch (err) {
          // Session invalid, clear it
          localStorage.removeItem("helper_email");
          localStorage.removeItem("role");
          localStorage.removeItem("token");
        }
      }
    };
    checkExistingSession();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setGoogleError('');
    setUnverifiedIdentifier(null);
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
      
      // Clear any existing sessions before logging in
      localStorage.removeItem("helper_email");
      localStorage.removeItem("user_email");
      localStorage.removeItem("role");
      localStorage.removeItem("token");
      
      const resp = await loginHelper({ identifier, password });
      if (resp?.token) {
        localStorage.setItem("token", resp.token);
      }
      localStorage.setItem("role", "helper");
      const helperIdentifier = resp?.user?.email || resp?.user?.mobile || identifier;
      if (helperIdentifier) {
        localStorage.setItem("helper_email", helperIdentifier);
      }
      // Check if helper profile exists to decide redirect
      try {
        const isEmail = helperIdentifier.includes('@');
        const profile = await fetchHelperProfile({ 
          [isEmail ? 'email' : 'mobile']: helperIdentifier 
        }, resp?.token);
        if (profile) {
          window.location.href = createPageUrl("HelperDashboard");
          return;
        }
      } catch (errProfile) {
        // profile not found -> go to signup/onboarding
        console.log("No helper profile yet, redirecting to signup.", errProfile);
      }
      window.location.href = createPageUrl("HelperSignup");
    } catch (err) {
      // Check if this is a 2FA required error
      if (err?.requires2FA) {
        const helperIdentifier = err?.identifier || identifier;
        toast.info("Two-factor authentication is enabled. An OTP has been sent to your email/phone.");
        setTimeout(() => {
          const verifyUrl = `${createPageUrl("VerifyAccount")}?identifier=${encodeURIComponent(helperIdentifier)}&role=helper&purpose=two_factor`;
          window.location.href = verifyUrl;
        }, 1000);
        return;
      }
      // Check if this is an unverified account error
      if (err?.isUnverified) {
        const helperIdentifier = err?.identifier || identifier;
        setError(
          "Your account is not verified yet. Please check your email/phone for the verification code and verify your account before logging in."
        );
        setUnverifiedIdentifier(helperIdentifier);
        setIsLoggingIn(false);
        return;
      }
      const msg = err?.message || "Invalid credentials. Please try again.";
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
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Helper Login</h1>
            <p className="text-gray-600">
              Welcome back, Helper. Please log in to manage your sessions and profile.
            </p>
          </div>

          {combinedError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
              <p>{combinedError}</p>
              {unverifiedIdentifier && (
                <Link
                  to={`${createPageUrl("VerifyAccount")}?identifier=${encodeURIComponent(unverifiedIdentifier)}&role=helper`}
                  className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  Verify Account
                </Link>
              )}
            </div>
          )}

          <div className="space-y-4 mb-6">
            <div className="w-full flex justify-center">
              <div ref={googleButtonRef} className="flex justify-center w-full" />
            </div>
            <div className="text-center text-sm text-gray-500">
              {isGoogleLoading ? "Connecting your Google account..." : "or log in with your credentials"}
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
                to={`${createPageUrl("ForgotPassword")}?role=helper`}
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
              {isLoggingIn ? 'Logging in...' : 'Log in as Helper'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-600">
              Don't have a helper account?{' '}
              <Link
                to={createPageUrl("HelperSignup")}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Become a Helper
              </Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}