import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "react-router-dom";
import { createPageUrl, setUserIdentifierInStorage, validatePhoneNumber, isEmail } from "@/utils";
import { Monitor, Eye, EyeOff, ArrowLeft, ArrowRight, Check, Phone, Mail, Loader2 } from "lucide-react";
import { createUserAccount } from "@/api/userApi";
import { loginOrRegisterWithGoogle } from "@/api/authApi";

const GOOGLE_SCRIPT_ID = "google-identity-service";
const GOOGLE_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

const countries = [
  "United States",
  "Canada",
  "United Kingdom",
  "Australia",
  "Germany",
  "France",
  "Spain",
  "India",
  "Philippines",
  "Mexico",
  "Brazil",
  "Other",
];

const STEPS = ['welcome', 'name', 'contact', 'password', 'country'];

export default function UserSignup() {
  const [currentStep, setCurrentStep] = useState(0);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    identifier: "",
    password: "",
    country: "United States",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const googleButtonRef = useRef(null);
  const googleInitializedRef = useRef(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const urlParams = new URLSearchParams(window.location.search);
  const returnUrl = urlParams.get('returnUrl');

  const handleGoogleCredential = useCallback(async (credential) => {
    if (!credential) return;
    setIsGoogleLoading(true);
    setError("");

    try {
      const data = await loginOrRegisterWithGoogle({ idToken: credential, role: "customer" });

      if (data?.token) {
        localStorage.setItem("token", data.token);
      }

      const userIdentifier = data?.user?.email || data?.user?.mobile;
      if (userIdentifier) {
        setUserIdentifierInStorage(userIdentifier);
      }

      localStorage.setItem("role", "customer");
      sessionStorage.setItem("isNewUser", "true");

      setSuccess("Account created! Taking you to find a helper...");

      setTimeout(() => {
        window.location.href = returnUrl || createPageUrl("HelperDiscovery");
      }, 1000);
    } catch (err) {
      setError(err?.message || "Google sign-in failed. Please try again or use email/phone.");
      setIsGoogleLoading(false);
    }
  }, [returnUrl]);

  const renderGoogleButton = useCallback(() => {
    if (googleInitializedRef.current || !googleButtonRef.current) return;
    if (!window.google?.accounts?.id) return;

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => handleGoogleCredential(response?.credential),
      ux_mode: "popup",
      auto_select: false,
    });

    window.google.accounts.id.renderButton(googleButtonRef.current, {
      theme: "outline",
      size: "large",
      shape: "rectangular",
      width: 380,
      text: "signup_with",
      logo_alignment: "center",
    });
    googleInitializedRef.current = true;
  }, [clientId, handleGoogleCredential]);

  useEffect(() => {
    if (!clientId) return;

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      return;
    }

    let script = document.getElementById(GOOGLE_SCRIPT_ID);
    if (!script) {
      script = document.createElement("script");
      script.src = GOOGLE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.id = GOOGLE_SCRIPT_ID;
      script.onload = renderGoogleButton;
      document.head.appendChild(script);
    } else {
      script.onload = renderGoogleButton;
    }
  }, [clientId, renderGoogleButton]);

  const validateCurrentStep = () => {
    const stepId = STEPS[currentStep];
    switch (stepId) {
      case 'name':
        if (!form.first_name.trim()) {
          setError("Please enter your first name");
          return false;
        }
        if (!form.last_name.trim()) {
          setError("Please enter your last name");
          return false;
        }
        break;
      case 'contact':
        if (!form.identifier.trim()) {
          setError("Please enter your email or phone number");
          return false;
        }
        const identifierIsEmail = isEmail(form.identifier);
        if (identifierIsEmail) {
          if (!form.identifier.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
            setError("Please check your email address");
            return false;
          }
        } else {
          const phoneValidation = validatePhoneNumber(form.identifier);
          if (!phoneValidation.valid) {
            setError(phoneValidation.message || "Please check your phone number");
            return false;
          }
        }
        break;
      case 'password':
        if (!form.password.trim() || form.password.length < 8) {
          setError("Password needs at least 8 characters");
          return false;
        }
        break;
      case 'country':
        if (!form.country.trim()) {
          setError("Please select your country");
          return false;
        }
        break;
    }
    return true;
  };

  const nextStep = () => {
    if (validateCurrentStep()) {
      setError("");
      setCurrentStep((prev) => Math.min(prev + 1, STEPS.length - 1));
    }
  };

  const prevStep = () => {
    setError("");
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const handleSubmit = async () => {
    if (!validateCurrentStep()) return;

    setError("");
    setSuccess("");
    setIsSubmitting(true);

    try {
      const identifierIsEmail = isEmail(form.identifier);
      const payload = {
        first_name: form.first_name,
        last_name: form.last_name,
        [identifierIsEmail ? 'email' : 'mobile']: form.identifier,
        country: form.country,
        password: form.password,
      };

      const resp = await createUserAccount(payload);

      if (resp?.requires_verification) {
        const identifier = resp?.identifier || form.identifier;
        setSuccess("Account created! Please check your email/phone for a verification code.");
        setTimeout(() => {
          const verifyUrl = `${createPageUrl("VerifyAccount")}?identifier=${encodeURIComponent(identifier)}&role=customer`;
          window.location.href = verifyUrl;
        }, 2000);
        return;
      }

      if (resp?.token) {
        localStorage.setItem("token", resp.token);
      }

      const userIdentifier = resp?.user?.email || resp?.user?.mobile || form.identifier;
      if (userIdentifier) {
        setUserIdentifierInStorage(userIdentifier);
      }

      localStorage.setItem("role", "customer");
      sessionStorage.setItem("isNewUser", "true");

      setSuccess("Account created! Taking you to find a helper...");
      setTimeout(() => {
        window.location.href = returnUrl || createPageUrl("HelperDiscovery");
      }, 1500);
    } catch (err) {
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepId = STEPS[currentStep];
  const isLastStep = currentStep === STEPS.length - 1;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-emerald-50 flex flex-col">
      {/* Header */}
      <header className="p-4 sm:p-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link
            to={currentStep > 0 ? "#" : createPageUrl("HelperDiscovery")}
            onClick={(e) => {
              if (currentStep > 0) {
                e.preventDefault();
                prevStep();
              }
            }}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors py-2 px-3 -ml-3 rounded-xl hover:bg-gray-100"
          >
            <ArrowLeft className="w-6 h-6" />
            <span className="text-lg font-medium">
              {currentStep > 0 ? "Back" : "Home"}
            </span>
          </Link>

          <Link to={createPageUrl("HelperDiscovery")} className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center">
              <Monitor className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900 hidden sm:block">TechBuddy</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-2xl">
          {/* Progress bar */}
          {currentStep > 0 && (
            <div className="w-full max-w-md mx-auto mb-8">
              <div className="flex justify-between mb-2">
                {['Your Name', 'Contact', 'Password', 'Location'].map((title, index) => (
                  <div
                    key={title}
                    className={`flex flex-col items-center ${index + 1 <= currentStep ? 'text-blue-600' : 'text-gray-300'}`}
                  >
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold border-2 transition-all duration-300 ${
                      index + 1 < currentStep
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : index + 1 === currentStep
                          ? 'border-blue-600 text-blue-600 bg-blue-50'
                          : 'border-gray-200 text-gray-300'
                    }`}>
                      {index + 1 < currentStep ? <Check className="w-5 h-5" /> : index + 1}
                    </div>
                    <span className="text-xs mt-1 font-medium hidden sm:block">{title}</span>
                  </div>
                ))}
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-500 ease-out rounded-full"
                  style={{ width: `${Math.max(0, (currentStep / (STEPS.length - 1)) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Error message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-5 bg-red-50 border-2 border-red-200 rounded-2xl text-red-700 text-lg text-center max-w-md mx-auto"
            >
              {error}
            </motion.div>
          )}

          {/* Success message */}
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-5 bg-emerald-50 border-2 border-emerald-200 rounded-2xl text-emerald-700 text-lg text-center max-w-md mx-auto flex items-center justify-center gap-3"
            >
              <Loader2 className="w-6 h-6 animate-spin" />
              {success}
            </motion.div>
          )}

          {/* Step content */}
          <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-10">

            {/* Welcome Step */}
            {stepId === 'welcome' && (
              <div className="text-center space-y-8">
                <div>
                  <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
                    Welcome to TechBuddy!
                  </h1>
                  <p className="text-xl text-gray-600 max-w-md mx-auto">
                    Get help with your technology from friendly experts.
                  </p>
                </div>

                <div className="space-y-4">
                  <p className="text-lg font-medium text-gray-700">
                    Easiest way to sign up:
                  </p>

                  <div className="flex justify-center">
                    {isGoogleLoading ? (
                      <div className="flex items-center gap-3 px-8 py-4 bg-gray-50 rounded-xl">
                        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                        <span className="text-lg text-gray-700">Creating your account...</span>
                      </div>
                    ) : (
                      <div ref={googleButtonRef} className="flex justify-center" />
                    )}
                  </div>

                  <p className="text-base text-gray-500">
                    One click and you're done!
                  </p>
                </div>

                <div className="relative py-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t-2 border-gray-200"></div>
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-white px-6 text-lg text-gray-500">or</span>
                  </div>
                </div>

                <div>
                  <Button
                    onClick={nextStep}
                    className="w-full max-w-sm bg-gray-900 hover:bg-gray-800 text-white py-6 rounded-2xl text-xl font-medium"
                  >
                    Sign up with Email or Phone
                    <ArrowRight className="w-6 h-6 ml-2" />
                  </Button>
                  <p className="text-base text-gray-500 mt-3">
                    Takes about 2 minutes
                  </p>
                </div>
              </div>
            )}

            {/* Name Step */}
            {stepId === 'name' && (
              <div className="space-y-8">
                <div className="text-center">
                  <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
                    What's your name?
                  </h2>
                  <p className="text-lg text-gray-600">
                    So we know what to call you
                  </p>
                </div>

                <div className="space-y-6 max-w-md mx-auto">
                  <div>
                    <label className="block text-lg font-medium text-gray-700 mb-3">
                      First Name
                    </label>
                    <Input
                      type="text"
                      placeholder="Enter your first name"
                      value={form.first_name}
                      onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                      className="w-full py-5 px-5 text-xl rounded-2xl border-2 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-lg font-medium text-gray-700 mb-3">
                      Last Name
                    </label>
                    <Input
                      type="text"
                      placeholder="Enter your last name"
                      value={form.last_name}
                      onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                      className="w-full py-5 px-5 text-xl rounded-2xl border-2 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Contact Step */}
            {stepId === 'contact' && (
              <div className="space-y-8">
                <div className="text-center">
                  <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
                    How can we reach you?
                  </h2>
                  <p className="text-lg text-gray-600">
                    Enter your email address or phone number
                  </p>
                </div>

                <div className="space-y-6 max-w-md mx-auto">
                  <div>
                    <label className="block text-lg font-medium text-gray-700 mb-3">
                      Email or Phone Number
                    </label>
                    <Input
                      type="text"
                      placeholder="you@email.com or (555) 123-4567"
                      value={form.identifier}
                      onChange={(e) => setForm(prev => ({ ...prev, identifier: e.target.value }))}
                      className="w-full py-5 px-5 text-xl rounded-2xl border-2 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                    />
                    <p className="text-base text-gray-500 mt-3">
                      We'll send you a code to verify this
                    </p>
                  </div>

                  <div className="bg-blue-50 rounded-2xl p-5 space-y-3">
                    <div className="flex items-start gap-3">
                      <Mail className="w-6 h-6 text-blue-600 mt-0.5 flex-shrink-0" />
                      <p className="text-base text-gray-700">
                        <strong>Email example:</strong> yourname@gmail.com
                      </p>
                    </div>
                    <div className="flex items-start gap-3">
                      <Phone className="w-6 h-6 text-blue-600 mt-0.5 flex-shrink-0" />
                      <p className="text-base text-gray-700">
                        <strong>Phone example:</strong> +1 555 123 4567
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Password Step */}
            {stepId === 'password' && (
              <div className="space-y-8">
                <div className="text-center">
                  <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
                    Create a password
                  </h2>
                  <p className="text-lg text-gray-600">
                    This keeps your account safe
                  </p>
                </div>

                <div className="space-y-6 max-w-md mx-auto">
                  <div>
                    <label className="block text-lg font-medium text-gray-700 mb-3">
                      Password
                    </label>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="Type your password"
                        value={form.password}
                        onChange={(e) => setForm(prev => ({ ...prev, password: e.target.value }))}
                        className="w-full py-5 px-5 pr-16 text-xl rounded-2xl border-2 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-2"
                      >
                        {showPassword ? <EyeOff className="w-7 h-7" /> : <Eye className="w-7 h-7" />}
                      </button>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-2xl p-5">
                    <p className="text-base font-medium text-gray-700 mb-3">
                      Your password should have:
                    </p>
                    <div className="space-y-2">
                      <div className={`flex items-center gap-3 ${form.password.length >= 8 ? 'text-green-600' : 'text-gray-400'}`}>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center ${form.password.length >= 8 ? 'bg-green-100' : 'bg-gray-100'}`}>
                          {form.password.length >= 8 ? <Check className="w-4 h-4" /> : <span className="text-sm">-</span>}
                        </div>
                        <span className="text-base">At least 8 characters</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="w-full py-3 text-lg text-blue-600 hover:text-blue-700 font-medium"
                  >
                    {showPassword ? "Hide password" : "Show password"}
                  </button>
                </div>
              </div>
            )}

            {/* Country Step */}
            {stepId === 'country' && (
              <div className="space-y-8">
                <div className="text-center">
                  <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
                    Where are you located?
                  </h2>
                  <p className="text-lg text-gray-600">
                    Almost done! Just one more step.
                  </p>
                </div>

                <div className="space-y-6 max-w-md mx-auto">
                  <div>
                    <label className="block text-lg font-medium text-gray-700 mb-3">
                      Country
                    </label>
                    <Select
                      value={form.country}
                      onValueChange={(v) => setForm((prev) => ({ ...prev, country: v }))}
                    >
                      <SelectTrigger className="w-full py-5 px-5 text-xl rounded-2xl border-2 border-gray-200 focus:border-blue-500 focus:ring-blue-500 h-auto">
                        <SelectValue placeholder="Select your country" />
                      </SelectTrigger>
                      <SelectContent className="text-lg">
                        {countries.map((c) => (
                          <SelectItem key={c} value={c} className="py-3 text-lg">
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="bg-emerald-50 rounded-2xl p-5 space-y-3">
                    <p className="text-lg font-medium text-emerald-800">
                      Your account summary:
                    </p>
                    <div className="space-y-2 text-base text-gray-700">
                      <p><strong>Name:</strong> {form.first_name} {form.last_name}</p>
                      <p><strong>Contact:</strong> {form.identifier}</p>
                      <p><strong>Country:</strong> {form.country}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation buttons */}
            {currentStep > 0 && (
              <div className="mt-10 flex gap-4 max-w-md mx-auto">
                <Button
                  type="button"
                  onClick={prevStep}
                  variant="outline"
                  className="flex-1 py-5 text-lg rounded-2xl border-2"
                >
                  <ArrowLeft className="w-5 h-5 mr-2" />
                  Back
                </Button>

                {isLastStep ? (
                  <Button
                    type="button"
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="flex-1 bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-700 hover:to-emerald-600 text-white py-5 text-lg rounded-2xl font-medium disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        Create Account
                        <Check className="w-5 h-5 ml-2" />
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={nextStep}
                    className="flex-1 bg-gray-900 hover:bg-gray-800 text-white py-5 text-lg rounded-2xl"
                  >
                    Continue
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Login link */}
          <div className="mt-8 text-center">
            <p className="text-lg text-gray-600">
              Already have an account?{" "}
              <Link
                to={returnUrl ? createPageUrl("UserLogin") + `?returnUrl=${encodeURIComponent(returnUrl)}` : createPageUrl("UserLogin")}
                className="text-blue-600 hover:text-blue-700 font-semibold underline underline-offset-2"
              >
                Log in here
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
