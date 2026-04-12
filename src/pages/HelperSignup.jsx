import React, { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl, validatePhoneNumber } from "@/utils";
import { createHelperProfile, fetchHelperProfile } from "@/api/helpersApi";
import { useRecoilState } from "recoil";
import { useGoogleIdentity } from "@/hooks/useGoogleIdentity";
import { loginOrRegisterWithGoogle } from "@/api/authApi";
import {
  helperSignupStepState,
  helperSignupFormState,
  helperSignupSubmittingState,
  helperSignupErrorState,
} from "@/state/helperSignupState";
import { Monitor, Eye, EyeOff, X, LogOut, Check, Plus, Upload, ChevronRight, ChevronLeft, Sparkles } from "lucide-react";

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

const languages = [
  "English",
  "Spanish",
  "French",
  "German",
  "Chinese",
  "Japanese",
  "Korean",
  "Portuguese",
  "Italian",
  "Russian",
  "Arabic",
  "Hindi",
  "Bengali",
  "Punjabi",
  "Tagalog",
  "Vietnamese",
  "Turkish",
  "Polish",
  "Dutch",
  "Greek",
  "Hebrew",
  "Thai",
  "Swedish",
  "Danish",
  "Norwegian",
  "Finnish",
  "Czech",
  "Romanian",
  "Hungarian",
  "Ukrainian",
  "Indonesian",
  "Malay",
  "Swahili",
  "Other",
];

const techCategories = [
  "iPhone/iOS",
  "Android",
  "Windows",
  "Mac",
  "Email",
  "Wi-Fi/Internet",
  "Printers",
  "Video Calls",
  "Social Media",
  "Cloud Storage",
  "Smart Devices",
  "Online Banking",
  "Shopping Apps",
  "Photo/Camera",
  "Device Setup",
];

const userTypes = [
  "Seniors (65+)",
  "Adults 50–64",
  "Beginners with technology",
  "Busy professionals",
  "Students / young adults",
  "Families / parents",
  "Anyone, I am flexible",
];

const communicationStyles = [
  "I speak slowly and explain step-by-step",
  "I am friendly and casual",
  "I am direct and efficient",
  "I am very detailed and thorough",
];

// Senior-friendly step configuration
const STEPS = [
  { id: 'welcome', title: 'Welcome', subtitle: 'Let\'s get started' },
  { id: 'photo', title: 'Your Photo', subtitle: 'Add a friendly photo' },
  { id: 'name', title: 'Your Name', subtitle: 'How should we call you?' },
  { id: 'contact', title: 'Contact Info', subtitle: 'How can we reach you?' },
  { id: 'location', title: 'Location', subtitle: 'Where are you from?' },
  { id: 'experience', title: 'Experience', subtitle: 'Your tech background' },
  { id: 'skills', title: 'Skills', subtitle: 'What can you help with?' },
  { id: 'about', title: 'About You', subtitle: 'Tell us about yourself' },
  { id: 'rates', title: 'Your Rates', subtitle: 'Set your pricing' },
  { id: 'personality', title: 'Personality', subtitle: 'Your style & preferences' },
  { id: 'review', title: 'Review', subtitle: 'Almost done!' },
];

export default function HelperSignup() {
  const navigate = useNavigate();
  const [step, setStep] = useRecoilState(helperSignupStepState);
  const [formData, setFormData] = useRecoilState(helperSignupFormState);
  const [isSubmitting, setIsSubmitting] = useRecoilState(helperSignupSubmittingState);
  const [error, setError] = useRecoilState(helperSignupErrorState);
  const [categoryInput, setCategoryInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [hasCheckedSession, setHasCheckedSession] = useState(false);
  const [existingSessionEmail, setExistingSessionEmail] = useState(null);
  const [hasInitializedDefaults, setHasInitializedDefaults] = useState(false);
  const [googleLinked, setGoogleLinked] = useState(false);
  const [googleToken, setGoogleToken] = useState("");
  const [googleProfile, setGoogleProfile] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef(null);
  const GOOGLE_PREFILL_KEY = "helper_google_prefill";

  // Current step index (0-based)
  const currentStepIndex = step - 1;
  const currentStep = STEPS[currentStepIndex] || STEPS[0];
  const totalSteps = STEPS.length;
  const progress = ((currentStepIndex + 1) / totalSteps) * 100;

  useEffect(() => {
    const rawPrefill = sessionStorage.getItem(GOOGLE_PREFILL_KEY);
    if (!rawPrefill) return;
    try {
      const parsed = JSON.parse(rawPrefill);
      setGoogleLinked(true);
      setGoogleToken(parsed?.idToken || "");
      setGoogleProfile(parsed || null);
      setFormData((prev) => ({
        ...prev,
        first_name: parsed?.first_name || prev.first_name,
        last_name: parsed?.last_name || prev.last_name,
        email: parsed?.email || prev.email,
      }));
    } catch (err) {
      console.warn("Failed to hydrate helper Google prefill", err);
    }
  }, []);

  const {
    buttonRef: googleButtonRef,
    error: googleError,
    setError: setGoogleError,
    isLoading: isGoogleLoading,
  } = useGoogleIdentity({
    role: "helper",
    mode: "resolve",
    onSuccess: async (resp) => {
      setError("");
      setGoogleError("");
      setGoogleLinked(true);
      setGoogleToken("");
      const helperIdentifier = resp?.user?.email || resp?.user?.mobile;
      const nameParts = (resp?.user?.name || "").split(" ");
      const firstName = resp?.user?.first_name || nameParts[0] || formData.first_name;
      const lastName = resp?.user?.last_name || nameParts.slice(1).join(" ") || formData.last_name;

      setFormData((prev) => ({
        ...prev,
        user_id: resp?.user?.id || prev.user_id,
        first_name: firstName,
        last_name: lastName,
        email: helperIdentifier && helperIdentifier.includes("@") ? helperIdentifier : prev.email,
        mobile: helperIdentifier && !helperIdentifier.includes("@") ? helperIdentifier : prev.mobile,
      }));

      if (resp?.token) {
        localStorage.setItem("token", resp.token);
      }
      if (helperIdentifier) {
        localStorage.setItem("helper_email", helperIdentifier);
      }
      localStorage.setItem("role", "helper");
      localStorage.removeItem("user_email");

      // Auto-advance to photo step after Google signup
      setStep(2);
    },
    onNewUser: ({ googleProfile: profile, idToken }) => {
      setError("");
      setGoogleError("");
      setGoogleLinked(true);
      setGoogleToken(idToken || "");
      setGoogleProfile(profile || null);

      const helperIdentifier = profile?.email;
      setFormData((prev) => ({
        ...prev,
        first_name: profile?.first_name || prev.first_name,
        last_name: profile?.last_name || prev.last_name,
        email: helperIdentifier || prev.email,
      }));

      try {
        sessionStorage.setItem(
          GOOGLE_PREFILL_KEY,
          JSON.stringify({
            ...(profile || {}),
            idToken,
            role: "helper",
          })
        );
      } catch (storageErr) {
        console.warn("Failed to store helper Google prefill", storageErr);
      }

      // Auto-advance to photo step after Google signup
      setStep(2);
    },
  });

  const combinedError = error || googleError;

  // Check session on mount
  useEffect(() => {
    const checkExistingSession = async () => {
      if (hasCheckedSession) return;
      setHasCheckedSession(true);

      const existingHelperEmail = localStorage.getItem("helper_email");
      const existingRole = localStorage.getItem("role");

      if (existingHelperEmail && existingRole === "helper") {
        try {
          const profile = await fetchHelperProfile({ email: existingHelperEmail });
          if (profile) {
            setExistingSessionEmail(existingHelperEmail);
            setError(`You're already logged in as ${existingHelperEmail}. Please log out first to create a new account.`);
            return;
          }
        } catch (err) {
          localStorage.removeItem("helper_email");
          localStorage.removeItem("role");
          localStorage.removeItem("token");
        }
      }
    };
    checkExistingSession();
  }, [hasCheckedSession]);

  // Initialize defaults
  useEffect(() => {
    if (!hasInitializedDefaults && formData.preferred_user_types.length === 0) {
      setFormData((prev) => ({
        ...prev,
        preferred_user_types: [...userTypes],
      }));
      setHasInitializedDefaults(true);
    }
  }, [hasInitializedDefaults, formData.preferred_user_types.length, setFormData]);

  const handleLogout = () => {
    localStorage.removeItem("helper_email");
    localStorage.removeItem("user_email");
    localStorage.removeItem("role");
    localStorage.removeItem("token");
    setExistingSessionEmail(null);
    setError("");
    window.location.reload();
  };

  const addCategory = (category) => {
    if (formData.categories.length >= 25) {
      setError("You can select a maximum of 25 skills");
      return;
    }
    if (!formData.categories.includes(category)) {
      setFormData((prev) => ({
        ...prev,
        categories: [...prev.categories, category],
      }));
      setError("");
    }
    setCategoryInput("");
  };

  const removeCategory = (category) => {
    setFormData((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c !== category),
    }));
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file");
      return;
    }

    const MAX_FILE_SIZE_MB = 3;
    const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(`Image size must be less than ${MAX_FILE_SIZE_MB}MB. Please use a smaller image.`);
      return;
    }

    setUploadingPhoto(true);
    setError("");

    try {
      const compressedImage = await compressImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result;
        if (typeof result !== "string") {
          setError("Failed to read image file");
          setUploadingPhoto(false);
          return;
        }
        setFormData((prev) => ({
          ...prev,
          profile_picture_url: result,
        }));
        setUploadingPhoto(false);
      };
      reader.onerror = () => {
        setError("Failed to read image file");
        setUploadingPhoto(false);
      };
      reader.readAsDataURL(compressedImage);
    } catch (error) {
      console.error("Image compression error:", error);
      setError("Failed to process image. Please try a different image.");
      setUploadingPhoto(false);
    }
  };

  const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          const MAX_DIMENSION = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_DIMENSION) {
              height = (height * MAX_DIMENSION) / width;
              width = MAX_DIMENSION;
            }
          } else {
            if (height > MAX_DIMENSION) {
              width = (width * MAX_DIMENSION) / height;
              height = MAX_DIMENSION;
            }
          }

          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error("Failed to compress image"));
              }
            },
            file.type || "image/jpeg",
            0.8
          );
        };
        img.onerror = () => reject(new Error("Failed to load image"));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });
  };

  const clearPhoto = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setFormData((prev) => ({
      ...prev,
      profile_picture_url: "",
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const validateCurrentStep = () => {
    setError("");
    setGoogleError("");

    switch (currentStep.id) {
      case 'welcome':
        return true;
      case 'photo':
        if (!formData.profile_picture_url) {
          setError("Please upload your photo");
          return false;
        }
        return true;
      case 'name':
        if (!formData.first_name.trim() || !formData.last_name.trim()) {
          setError("Please enter your first and last name");
          return false;
        }
        return true;
      case 'contact':
        if (!formData.email.trim() && !formData.mobile.trim()) {
          setError("Please enter your email or phone number");
          return false;
        }
        if (formData.email && !formData.email.includes("@")) {
          setError("Please enter a valid email address");
          return false;
        }
        if (formData.mobile && formData.mobile.trim()) {
          const phoneValidation = validatePhoneNumber(formData.mobile);
          if (!phoneValidation.valid) {
            setError(phoneValidation.message || "Please enter a valid phone number");
            return false;
          }
        }
        if (!googleLinked && (!formData.password.trim() || formData.password.length < 6)) {
          setError("Password must be at least 6 characters");
          return false;
        }
        return true;
      case 'location':
        if (!formData.country.trim()) {
          setError("Please select your country");
          return false;
        }
        if (!formData.languages || formData.languages.length === 0) {
          setError("Please select at least one language");
          return false;
        }
        return true;
      case 'experience':
        if (!formData.experience_level) {
          setError("Please select your experience level");
          return false;
        }
        return true;
      case 'skills':
        if (formData.categories.length === 0) {
          setError("Please select at least one skill");
          return false;
        }
        return true;
      case 'about':
        if (!formData.bio.trim() || formData.bio.trim().length < 10) {
          setError("Please write a short bio (at least 10 characters)");
          return false;
        }
        return true;
      case 'rates':
        if (!formData.rate_30_minutes || formData.rate_30_minutes <= 0) {
          setError("Please set your 30-minute rate");
          return false;
        }
        if (!formData.rate_60_minutes || formData.rate_60_minutes <= 0) {
          setError("Please set your 60-minute rate");
          return false;
        }
        return true;
      case 'personality':
        if (!formData.preferred_user_types || formData.preferred_user_types.length === 0) {
          setError("Please select at least one type of user you'd like to help");
          return false;
        }
        if (!formData.communication_style || formData.communication_style.length === 0) {
          setError("Please select at least one communication style");
          return false;
        }
        return true;
      case 'review':
        return true;
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (!validateCurrentStep()) {
      // Scroll to top so the validation error message is visible
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      handleCreateAccount();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
      setError("");
    }
  };

  const handleCreateAccount = async () => {
    setIsSubmitting(true);
    setError("");
    setGoogleError("");

    const normalizeUserId = (value) => {
      const num = Number(value);
      return Number.isFinite(num) ? num : undefined;
    };

    let userId = formData.user_id;
    let email = formData.email;
    let mobile = formData.mobile;

    try {
      if (googleLinked) {
        if (!googleToken) {
          setError("Google sign-in data is missing. Please sign in with Google again.");
          setIsSubmitting(false);
          return;
        }
        const authResp = await loginOrRegisterWithGoogle({
          idToken: googleToken,
          role: "helper",
        });
        if (authResp?.token) {
          localStorage.setItem("token", authResp.token);
        }
        const helperIdentifier = authResp?.user?.email || authResp?.user?.mobile;
        userId = authResp?.user?.id || userId;
        if (helperIdentifier) {
          localStorage.setItem("helper_email", helperIdentifier);
          if (helperIdentifier.includes("@")) {
            email = helperIdentifier;
            mobile = "";
          } else {
            mobile = helperIdentifier;
            email = "";
          }
        }
        localStorage.setItem("role", "helper");

        setFormData((prev) => ({
          ...prev,
          user_id: authResp?.user?.id || prev.user_id,
          email: email || prev.email,
          mobile: mobile || prev.mobile,
        }));
      }

      const normalizedUserId = normalizeUserId(userId);
      const payload = {
        ...formData,
        ...(normalizedUserId !== undefined ? { user_id: normalizedUserId } : {}),
        email: email || formData.email || undefined,
        mobile: mobile || formData.mobile || undefined,
        hourly_rate: formData.hourly_rate ?? formData.rate_60_minutes ?? (formData.rate_30_minutes ? formData.rate_30_minutes * 2 : undefined),
        rate_30_minutes: formData.rate_30_minutes !== undefined ? Number(formData.rate_30_minutes) : undefined,
        rate_60_minutes: formData.rate_60_minutes !== undefined ? Number(formData.rate_60_minutes) : undefined,
        ...(googleLinked ? { password: undefined } : {}),
        assessment_completed: true,
        assessment_completed_at: new Date().toISOString(),
        status: "pending",
        is_available: true,
        preferred_user_types: formData.preferred_user_types.length > 0 ? formData.preferred_user_types : userTypes,
        communication_style: formData.communication_style.length > 0 ? formData.communication_style : communicationStyles,
      };

      if (googleLinked) {
        delete payload.password;
      }

      ["user_id", "email", "mobile"].forEach((key) => {
        if (payload[key] === undefined || payload[key] === null || payload[key] === "") {
          delete payload[key];
        }
      });

      const payloadString = JSON.stringify(payload);
      const payloadSizeBytes = new Blob([payloadString]).size;
      const payloadSizeMB = payloadSizeBytes / (1024 * 1024);
      const MAX_PAYLOAD_SIZE_MB = 9;

      if (payloadSizeMB > MAX_PAYLOAD_SIZE_MB) {
        setError(`The request is too large. Please reduce your profile photo size.`);
        setIsSubmitting(false);
        return;
      }

      const token = localStorage.getItem("token");
      const res = await createHelperProfile(payload, token);

      if (res?.requires_verification) {
        const identifier = res?.identifier || formData.email || formData.mobile;
        const verifyUrl = `${createPageUrl("VerifyAccount")}?identifier=${encodeURIComponent(identifier)}&role=helper`;
        window.location.href = verifyUrl;
        return;
      }

      if (res?.token) {
        localStorage.setItem("token", res.token);
      }

      const helperIdentifier = res?.profile?.email || formData.email || formData.mobile;
      if (helperIdentifier) {
        localStorage.setItem("helper_email", helperIdentifier);
      }
      localStorage.setItem("role", "helper");
      localStorage.removeItem("user_email");
      sessionStorage.removeItem(GOOGLE_PREFILL_KEY);
      sessionStorage.setItem("isNewHelper", "true");

      window.location.href = createPageUrl("HelperDashboard");
    } catch (err) {
      console.error("Signup error:", err);
      const errorMessage = err?.message || "An error occurred during signup. Please try again.";

      if (errorMessage.includes("too large") || errorMessage.includes("413") || errorMessage.includes("Payload Too Large")) {
        setError("The request is too large. Please reduce your profile photo size.");
        setStep(2);
      } else if (errorMessage.includes("already exists") || errorMessage.includes("duplicate")) {
        setError("An account with this email already exists. Please log in instead.");
        setStep(4);
      } else {
        setError(errorMessage);
      }
      setIsSubmitting(false);
      // Scroll to top so the error message is visible
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-emerald-50">
      {/* Simple Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-gray-200 shadow-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            to={createPageUrl("HelperDiscovery")}
            className="flex items-center gap-3"
          >
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center shadow-lg">
              <Monitor className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900">TechBuddy</span>
          </Link>
          <Link
            to={createPageUrl("HelperLogin")}
            className="text-lg text-gray-600 hover:text-blue-600 font-medium"
          >
            Already have an account? <span className="text-blue-600 font-semibold">Log in</span>
          </Link>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-2xl">
        {/* Progress Bar */}
        {step > 1 && (
          <div className="mb-8">
            <div className="flex justify-between items-center mb-3">
              <span className="text-lg font-semibold text-gray-700">
                Step {currentStepIndex + 1} of {totalSteps}
              </span>
              <span className="text-lg font-medium text-blue-600">
                {currentStep.title}
              </span>
            </div>
            <div className="h-4 bg-gray-200 rounded-full overflow-hidden shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Error Message */}
        {combinedError && (
          <div className="mb-6 p-5 bg-red-50 border-2 border-red-200 rounded-2xl text-red-700 text-lg shadow-sm">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <span>{combinedError}</span>
            </div>
          </div>
        )}

        {/* Existing Session Warning */}
        {existingSessionEmail && (
          <div className="mb-6 p-5 bg-blue-50 border-2 border-blue-200 rounded-2xl shadow-sm">
            <p className="text-lg font-semibold text-blue-900 mb-2">Already logged in</p>
            <p className="text-lg text-blue-700 mb-4">
              You're logged in as <strong>{existingSessionEmail}</strong>
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={() => navigate(createPageUrl("HelperDashboard"))}
                className="flex-1 py-4 text-lg bg-blue-600 hover:bg-blue-700 text-white rounded-xl"
              >
                Go to Dashboard
              </Button>
              <Button
                onClick={handleLogout}
                variant="outline"
                className="flex-1 py-4 text-lg border-2 border-red-300 text-red-700 hover:bg-red-50 rounded-xl"
              >
                <LogOut className="w-5 h-5 mr-2" />
                Log Out
              </Button>
            </div>
          </div>
        )}

        {/* Main Card */}
        <div
          className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-8 md:p-10"
          style={{ opacity: existingSessionEmail ? 0.5 : 1, pointerEvents: existingSessionEmail ? "none" : "auto" }}
        >
          {/* Step 1: Welcome */}
          {currentStep.id === 'welcome' && (
            <div className="text-center space-y-8">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-full mx-auto flex items-center justify-center shadow-xl">
                <Sparkles className="w-12 h-12 text-white" />
              </div>
              <div>
                <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                  Become a Helper
                </h1>
                <p className="text-xl md:text-2xl text-gray-600 leading-relaxed">
                  Help people with technology and earn money from home
                </p>
              </div>

              {/* Google Sign Up - Primary Option */}
              <div className="space-y-4">
                <div
                  ref={googleButtonRef}
                  className="flex justify-center w-full"
                  style={{ minHeight: '50px' }}
                />
                {isGoogleLoading && (
                  <p className="text-lg text-gray-500">Connecting to Google...</p>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="flex-1 h-px bg-gray-300" />
                <span className="text-lg text-gray-500 font-medium">or</span>
                <div className="flex-1 h-px bg-gray-300" />
              </div>

              <Button
                onClick={() => setStep(2)}
                className="w-full py-6 text-xl font-semibold bg-gray-900 hover:bg-gray-800 text-white rounded-2xl shadow-lg"
              >
                Sign up with Email
                <ChevronRight className="w-6 h-6 ml-2" />
              </Button>

              <p className="text-base text-gray-500">
                It only takes a few minutes to get started
              </p>
            </div>
          )}

          {/* Step 2: Photo */}
          {currentStep.id === 'photo' && (
            <div className="space-y-8">
              <div className="text-center">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                  Add Your Photo
                </h2>
                <p className="text-xl text-gray-600">
                  A friendly photo helps people trust you
                </p>
              </div>

              <div className="flex flex-col items-center gap-6">
                <div className="relative">
                  {formData.profile_picture_url ? (
                    <div className="relative w-48 h-48 rounded-full overflow-hidden border-4 border-blue-200 shadow-xl">
                      <img
                        src={formData.profile_picture_url}
                        alt="Your photo"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={clearPhoto}
                        className="absolute top-2 right-2 w-10 h-10 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow-lg"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer">
                      <div className="w-48 h-48 bg-gray-100 rounded-full flex flex-col items-center justify-center border-4 border-dashed border-gray-300 hover:border-blue-400 transition-colors">
                        {uploadingPhoto ? (
                          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <Upload className="w-16 h-16 text-gray-400 mb-2" />
                            <span className="text-lg text-gray-500 font-medium">Click to upload</span>
                          </>
                        )}
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                        disabled={uploadingPhoto}
                      />
                    </label>
                  )}
                </div>

                {formData.profile_picture_url && (
                  <label className="cursor-pointer">
                    <Button variant="outline" className="text-lg py-3 px-6 rounded-xl" asChild>
                      <span>Change Photo</span>
                    </Button>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                      disabled={uploadingPhoto}
                    />
                  </label>
                )}
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={handleBack}
                  variant="outline"
                  className="flex-1 py-5 text-xl font-medium rounded-2xl border-2"
                >
                  <ChevronLeft className="w-6 h-6 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  className="flex-1 py-5 text-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg"
                >
                  Continue
                  <ChevronRight className="w-6 h-6 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Name */}
          {currentStep.id === 'name' && (
            <div className="space-y-8">
              <div className="text-center">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                  What's Your Name?
                </h2>
                <p className="text-xl text-gray-600">
                  This will be shown to customers
                </p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-xl font-medium text-gray-700 mb-3">
                    First Name
                  </label>
                  <Input
                    type="text"
                    placeholder="John"
                    value={formData.first_name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, first_name: e.target.value }))}
                    className="w-full py-5 px-6 text-xl rounded-2xl border-2 border-gray-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-xl font-medium text-gray-700 mb-3">
                    Last Name
                  </label>
                  <Input
                    type="text"
                    placeholder="Smith"
                    value={formData.last_name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, last_name: e.target.value }))}
                    className="w-full py-5 px-6 text-xl rounded-2xl border-2 border-gray-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={handleBack}
                  variant="outline"
                  className="flex-1 py-5 text-xl font-medium rounded-2xl border-2"
                >
                  <ChevronLeft className="w-6 h-6 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  className="flex-1 py-5 text-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg"
                >
                  Continue
                  <ChevronRight className="w-6 h-6 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 4: Contact */}
          {currentStep.id === 'contact' && (
            <div className="space-y-8">
              <div className="text-center">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                  Contact Information
                </h2>
                <p className="text-xl text-gray-600">
                  How can we reach you?
                </p>
              </div>

              <div className="space-y-6">
                {googleLinked && (
                  <div className="p-4 bg-emerald-50 border-2 border-emerald-200 rounded-xl text-lg text-emerald-700">
                    <Check className="w-6 h-6 inline mr-2" />
                    Signed in with Google - no password needed!
                  </div>
                )}

                <div>
                  <label className="block text-xl font-medium text-gray-700 mb-3">
                    Email or Phone Number
                  </label>
                  <Input
                    type="text"
                    placeholder="email@example.com or +1 555 123 4567"
                    value={formData.email || formData.mobile || ""}
                    onChange={(e) => {
                      const value = e.target.value;
                      const isEmail = value.includes("@");
                      setFormData((prev) => ({
                        ...prev,
                        email: isEmail ? value : "",
                        mobile: isEmail ? "" : value,
                      }));
                    }}
                    className="w-full py-5 px-6 text-xl rounded-2xl border-2 border-gray-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                {!googleLinked && (
                  <div>
                    <label className="block text-xl font-medium text-gray-700 mb-3">
                      Create a Password
                    </label>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="At least 6 characters"
                        value={formData.password}
                        onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                        className="w-full py-5 px-6 pr-16 text-xl rounded-2xl border-2 border-gray-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-2"
                      >
                        {showPassword ? <EyeOff className="w-7 h-7" /> : <Eye className="w-7 h-7" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={handleBack}
                  variant="outline"
                  className="flex-1 py-5 text-xl font-medium rounded-2xl border-2"
                >
                  <ChevronLeft className="w-6 h-6 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  className="flex-1 py-5 text-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg"
                >
                  Continue
                  <ChevronRight className="w-6 h-6 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 5: Location */}
          {currentStep.id === 'location' && (
            <div className="space-y-8">
              <div className="text-center">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                  Where Are You From?
                </h2>
                <p className="text-xl text-gray-600">
                  Tell us about your location and languages
                </p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-xl font-medium text-gray-700 mb-3">
                    Country
                  </label>
                  <Select
                    value={formData.country}
                    onValueChange={(v) => setFormData((prev) => ({ ...prev, country: v }))}
                  >
                    <SelectTrigger className="w-full py-5 px-6 text-xl rounded-2xl border-2 border-gray-300">
                      <SelectValue placeholder="Select your country" />
                    </SelectTrigger>
                    <SelectContent>
                      {countries.map((c) => (
                        <SelectItem key={c} value={c} className="text-lg py-3">
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-xl font-medium text-gray-700">
                      Languages * (Select all you can help in)
                    </label>
                    {formData.languages && formData.languages.length > 0 && (
                      <span className="text-base text-gray-500 font-medium">
                        {formData.languages.length} selected
                      </span>
                    )}
                  </div>

                  {formData.languages && formData.languages.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4 p-4 bg-blue-50/50 rounded-2xl border-2 border-blue-100">
                      {formData.languages.map((lang) => (
                        <Badge
                          key={lang}
                          className="bg-blue-600 text-white px-4 py-2 text-base rounded-full flex items-center gap-2"
                        >
                          <Check className="w-4 h-4" />
                          {lang}
                          <button
                            type="button"
                            onClick={() => setFormData((prev) => ({
                              ...prev,
                              languages: prev.languages.filter((l) => l !== lang),
                            }))}
                            className="ml-1 hover:bg-blue-700 rounded-full p-0.5"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3">
                    {languages
                      .filter((lang) => !formData.languages?.includes(lang))
                      .slice(0, 12)
                      .map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => setFormData((prev) => ({
                            ...prev,
                            languages: [...(prev.languages || []), lang],
                          }))}
                          className="px-5 py-3 rounded-xl border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 text-lg font-medium text-gray-700 hover:text-blue-700 transition-all"
                        >
                          {lang}
                        </button>
                      ))}
                  </div>

                  {languages.filter((lang) => !formData.languages?.includes(lang)).length > 12 && (
                    <details className="mt-4">
                      <summary className="cursor-pointer text-lg text-blue-600 hover:text-blue-700 font-medium">
                        Show more languages...
                      </summary>
                      <div className="flex flex-wrap gap-3 mt-4">
                        {languages
                          .filter((lang) => !formData.languages?.includes(lang))
                          .slice(12)
                          .map((lang) => (
                            <button
                              key={lang}
                              type="button"
                              onClick={() => setFormData((prev) => ({
                                ...prev,
                                languages: [...(prev.languages || []), lang],
                              }))}
                              className="px-5 py-3 rounded-xl border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 text-lg font-medium text-gray-700 hover:text-blue-700 transition-all"
                            >
                              {lang}
                            </button>
                          ))}
                      </div>
                    </details>
                  )}
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={handleBack}
                  variant="outline"
                  className="flex-1 py-5 text-xl font-medium rounded-2xl border-2"
                >
                  <ChevronLeft className="w-6 h-6 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  className="flex-1 py-5 text-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg"
                >
                  Continue
                  <ChevronRight className="w-6 h-6 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 6: Experience */}
          {currentStep.id === 'experience' && (
            <div className="space-y-8">
              <div className="text-center">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                  Your Tech Experience
                </h2>
                <p className="text-xl text-gray-600">
                  How much tech experience do you have?
                </p>
              </div>

              <div className="space-y-4">
                {[
                  { value: "beginner", label: "Beginner", desc: "I help family/friends occasionally" },
                  { value: "intermediate", label: "Intermediate", desc: "I solve tech issues regularly" },
                  { value: "advanced", label: "Advanced", desc: "I have professional IT experience" },
                  { value: "expert", label: "Expert", desc: "I worked in tech support for years" },
                ].map((level) => (
                  <button
                    key={level.value}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, experience_level: level.value }))}
                    className={`w-full p-6 rounded-2xl border-2 text-left transition-all duration-200 ${
                      formData.experience_level === level.value
                        ? "border-blue-600 bg-gradient-to-r from-blue-50 to-blue-100 shadow-lg ring-4 ring-blue-100 scale-[1.02]"
                        : "border-gray-200 hover:border-blue-400 hover:bg-blue-50/50 hover:shadow-md hover:scale-[1.01]"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-200 ${
                        formData.experience_level === level.value
                          ? "border-blue-600 bg-blue-600"
                          : "border-gray-300 group-hover:border-blue-400"
                      }`}>
                        {formData.experience_level === level.value && (
                          <Check className="w-5 h-5 text-white" />
                        )}
                      </div>
                      <div>
                        <div className="text-xl font-semibold text-gray-900">{level.label}</div>
                        <div className="text-lg text-gray-600">{level.desc}</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={handleBack}
                  variant="outline"
                  className="flex-1 py-5 text-xl font-medium rounded-2xl border-2"
                >
                  <ChevronLeft className="w-6 h-6 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  className="flex-1 py-5 text-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg"
                >
                  Continue
                  <ChevronRight className="w-6 h-6 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 7: Skills */}
          {currentStep.id === 'skills' && (
            <div className="space-y-8">
              <div className="text-center">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                  What Can You Help With?
                </h2>
                <p className="text-xl text-gray-600">
                  Select all the areas you're comfortable helping with
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-xl font-medium text-gray-700">
                    Your Skills
                  </label>
                  <span className="text-base text-gray-500 font-medium">
                    {formData.categories.length}/25 selected
                  </span>
                </div>

                {formData.categories.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4 p-4 bg-blue-50/50 rounded-2xl border-2 border-blue-100">
                    {formData.categories.map((cat) => (
                      <Badge
                        key={cat}
                        className="bg-blue-600 text-white px-4 py-2 text-base rounded-full flex items-center gap-2"
                      >
                        <Check className="w-4 h-4" />
                        {cat}
                        <button
                          type="button"
                          onClick={() => removeCategory(cat)}
                          className="ml-1 hover:bg-blue-700 rounded-full p-0.5"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-3 mb-6">
                  {techCategories
                    .filter((cat) => !formData.categories.includes(cat))
                    .map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => addCategory(cat)}
                        disabled={formData.categories.length >= 25}
                        className="px-5 py-3 rounded-xl border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 text-lg font-medium text-gray-700 hover:text-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {cat}
                      </button>
                    ))}
                </div>

                {/* Add your own skill section */}
                <div className="relative bg-white border-2 border-dashed border-gray-300 hover:border-blue-400 rounded-2xl p-6 transition-all duration-200 hover:shadow-md">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-sm">
                      <Plus className="w-5 h-5 text-white" strokeWidth={2.5} />
                    </div>
                    <label className="text-lg font-semibold text-gray-800">
                      Add your own skill
                    </label>
                  </div>
                  <div className="relative">
                    <Input
                      type="text"
                      placeholder={
                        formData.categories.length >= 25
                          ? "Maximum 25 skills reached"
                          : "Type a skill and press Enter..."
                      }
                      value={categoryInput}
                      onChange={(e) => setCategoryInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && categoryInput.trim()) {
                          e.preventDefault();
                          addCategory(categoryInput.trim());
                        }
                      }}
                      disabled={formData.categories.length >= 25}
                      className={`w-full py-4 px-5 pr-14 text-lg rounded-xl border-2 transition-all ${
                        formData.categories.length >= 25
                          ? 'bg-gray-100 border-gray-200 cursor-not-allowed'
                          : 'bg-gray-50 border-gray-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100'
                      }`}
                    />
                    {categoryInput.trim() && formData.categories.length < 25 && (
                      <button
                        type="button"
                        onClick={() => addCategory(categoryInput.trim())}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 text-white flex items-center justify-center shadow-md hover:shadow-lg transition-all"
                        aria-label="Add skill"
                      >
                        <Plus className="w-5 h-5" strokeWidth={2.5} />
                      </button>
                    )}
                  </div>
                  <p className="text-base text-gray-500 mt-3 flex items-center gap-2">
                    <span>Press</span>
                    <kbd className="px-2 py-1 text-sm font-semibold text-gray-600 bg-gray-100 border border-gray-300 rounded-lg">
                      Enter
                    </kbd>
                    <span>to add</span>
                  </p>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={handleBack}
                  variant="outline"
                  className="flex-1 py-5 text-xl font-medium rounded-2xl border-2"
                >
                  <ChevronLeft className="w-6 h-6 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  className="flex-1 py-5 text-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg"
                >
                  Continue
                  <ChevronRight className="w-6 h-6 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 8: About */}
          {currentStep.id === 'about' && (
            <div className="space-y-8">
              <div className="text-center">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                  Tell Us About Yourself
                </h2>
                <p className="text-xl text-gray-600">
                  Write a short introduction for customers
                </p>
              </div>

              <div>
                <label className="block text-xl font-medium text-gray-700 mb-3">
                  Your Bio
                </label>
                <textarea
                  placeholder="Example: I love helping people with technology. I'm patient, friendly, and I explain things in simple terms!"
                  value={formData.bio}
                  onChange={(e) => setFormData((prev) => ({ ...prev, bio: e.target.value }))}
                  className="w-full min-h-[200px] p-5 text-xl rounded-2xl border-2 border-gray-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 resize-none"
                />
                <p className="text-base text-gray-500 mt-2">
                  At least 10 characters • {formData.bio.length} characters written
                </p>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={handleBack}
                  variant="outline"
                  className="flex-1 py-5 text-xl font-medium rounded-2xl border-2"
                >
                  <ChevronLeft className="w-6 h-6 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  className="flex-1 py-5 text-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg"
                >
                  Continue
                  <ChevronRight className="w-6 h-6 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 9: Rates */}
          {currentStep.id === 'rates' && (
            <div className="space-y-8">
              <div className="text-center">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                  Set Your Rates
                </h2>
                <p className="text-xl text-gray-600">
                  How much would you like to charge?
                </p>
              </div>

              <div className="space-y-6">
                <div className="p-6 bg-gray-50 rounded-2xl border-2 border-gray-200">
                  <label className="block text-xl font-medium text-gray-700 mb-3">
                    30-Minute Session (USD)
                  </label>
                  <div className="flex items-center gap-3">
                    <span className="text-3xl font-bold text-gray-600">$</span>
                    <Input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={formData.rate_30_minutes ? String(formData.rate_30_minutes) : ""}
                      onChange={(e) => {
                        const digitsOnly = e.target.value.replace(/\D/g, "");
                        const stripped = digitsOnly.replace(/^0+/, "");
                        setFormData((prev) => ({ ...prev, rate_30_minutes: stripped === "" ? 0 : Number(stripped) }));
                      }}
                      placeholder="15"
                      className="flex-1 py-5 px-6 text-2xl rounded-2xl border-2 border-gray-300 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="p-6 bg-gray-50 rounded-2xl border-2 border-gray-200">
                  <label className="block text-xl font-medium text-gray-700 mb-3">
                    60-Minute Session (USD)
                  </label>
                  <div className="flex items-center gap-3">
                    <span className="text-3xl font-bold text-gray-600">$</span>
                    <Input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={formData.rate_60_minutes ? String(formData.rate_60_minutes) : ""}
                      onChange={(e) => {
                        const digitsOnly = e.target.value.replace(/\D/g, "");
                        const stripped = digitsOnly.replace(/^0+/, "");
                        const num = stripped === "" ? 0 : Number(stripped);
                        setFormData((prev) => ({
                          ...prev,
                          rate_60_minutes: num,
                          hourly_rate: prev.hourly_rate ?? num,
                        }));
                      }}
                      placeholder="25"
                      className="flex-1 py-5 px-6 text-2xl rounded-2xl border-2 border-gray-300 focus:border-blue-500"
                    />
                  </div>
                </div>

                <p className="text-lg text-gray-600 text-center">
                  💡 Tip: Most helpers charge $15-25 for 30 minutes
                </p>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={handleBack}
                  variant="outline"
                  className="flex-1 py-5 text-xl font-medium rounded-2xl border-2"
                >
                  <ChevronLeft className="w-6 h-6 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  className="flex-1 py-5 text-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg"
                >
                  Continue
                  <ChevronRight className="w-6 h-6 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 10: Personality & Fit */}
          {currentStep.id === 'personality' && (
            <div className="space-y-8">
              <div className="text-center">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                  Personality & Fit
                </h2>
                <p className="text-xl text-gray-600">
                  Tell us about your helping style
                </p>
              </div>

              {/* Who do you enjoy helping? */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-xl font-medium text-gray-700">
                    Who do you enjoy helping the most?
                  </label>
                  {formData.preferred_user_types && formData.preferred_user_types.length > 0 && (
                    <span className="text-base text-gray-500 font-medium">
                      {formData.preferred_user_types.length} selected
                    </span>
                  )}
                </div>
                <p className="text-base text-gray-500 mb-4">
                  Select all that apply - this helps us match you with the right customers
                </p>

                {formData.preferred_user_types && formData.preferred_user_types.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4 p-4 bg-blue-50/50 rounded-2xl border-2 border-blue-100">
                    {formData.preferred_user_types.map((userType) => (
                      <Badge
                        key={userType}
                        className="bg-blue-600 text-white px-4 py-2 text-base rounded-full flex items-center gap-2"
                      >
                        <Check className="w-4 h-4" />
                        {userType}
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({
                            ...prev,
                            preferred_user_types: prev.preferred_user_types.filter((t) => t !== userType),
                          }))}
                          className="ml-1 hover:bg-blue-700 rounded-full p-0.5"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  {userTypes
                    .filter((type) => !formData.preferred_user_types?.includes(type))
                    .map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setFormData((prev) => ({
                          ...prev,
                          preferred_user_types: [...(prev.preferred_user_types || []), type],
                        }))}
                        className="px-5 py-3 rounded-xl border-2 border-gray-300 hover:border-blue-400 bg-white hover:bg-blue-50 text-lg font-medium text-gray-700 hover:text-blue-700 transition-all"
                      >
                        {type}
                      </button>
                    ))}
                </div>
              </div>

              {/* Trait Ratings */}
              <div>
                <label className="block text-xl font-medium text-gray-700 mb-2">
                  Rate yourself on these traits
                </label>
                <p className="text-base text-gray-500 mb-6">
                  Be honest - this helps set expectations (1 = Low, 5 = High)
                </p>

                <div className="space-y-6">
                  {[
                    { key: 'patience', label: 'Patience', desc: 'Can take time to explain things repeatedly' },
                    { key: 'calmness', label: 'Calmness', desc: 'Stay relaxed when things get frustrating' },
                    { key: 'friendliness', label: 'Friendliness', desc: 'Warm and approachable personality' },
                    { key: 'clarity', label: 'Clarity', desc: 'Explain technical things in simple terms' },
                    { key: 'senior_comfort', label: 'Senior Comfort', desc: 'Comfortable working with older adults' },
                  ].map((trait) => (
                    <div key={trait.key} className="p-5 bg-gray-50 rounded-2xl border-2 border-gray-200">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <div className="text-lg font-semibold text-gray-900">{trait.label}</div>
                          <div className="text-base text-gray-600">{trait.desc}</div>
                        </div>
                        <span className="text-2xl font-bold text-blue-600 bg-blue-100 px-4 py-1 rounded-xl">
                          {formData.traits?.[trait.key] || 3}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((value) => (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setFormData((prev) => ({
                              ...prev,
                              traits: { ...prev.traits, [trait.key]: value },
                            }))}
                            className={`flex-1 py-4 rounded-xl font-bold text-xl transition-all duration-200 ${
                              formData.traits?.[trait.key] === value
                                ? "bg-blue-600 text-white shadow-lg scale-105"
                                : "bg-white border-2 border-gray-300 text-gray-700 hover:border-blue-400 hover:bg-blue-50"
                            }`}
                          >
                            {value}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Communication Style */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-xl font-medium text-gray-700">
                    Your Communication Style
                  </label>
                  {formData.communication_style && formData.communication_style.length > 0 && (
                    <span className="text-base text-gray-500 font-medium">
                      {formData.communication_style.length} selected
                    </span>
                  )}
                </div>
                <p className="text-base text-gray-500 mb-4">
                  How do you prefer to communicate? (Select all that apply)
                </p>

                <div className="space-y-3">
                  {communicationStyles.map((style) => {
                    const isSelected = formData.communication_style?.includes(style);
                    return (
                      <button
                        key={style}
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({
                            ...prev,
                            communication_style: isSelected
                              ? prev.communication_style.filter((s) => s !== style)
                              : [...(prev.communication_style || []), style],
                          }));
                        }}
                        className={`w-full p-5 rounded-2xl border-2 text-left transition-all duration-200 ${
                          isSelected
                            ? "border-blue-600 bg-gradient-to-r from-blue-50 to-blue-100 shadow-lg ring-2 ring-blue-100"
                            : "border-gray-200 hover:border-blue-400 hover:bg-blue-50/50 hover:shadow-md"
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all duration-200 ${
                            isSelected
                              ? "border-blue-600 bg-blue-600"
                              : "border-gray-300"
                          }`}>
                            {isSelected && (
                              <Check className="w-5 h-5 text-white" />
                            )}
                          </div>
                          <span className="text-lg font-medium text-gray-900">{style}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reassurance Message (Optional) */}
              <div>
                <label className="block text-xl font-medium text-gray-700 mb-2">
                  Your Reassurance Message <span className="text-base text-gray-400 font-normal">(Optional)</span>
                </label>
                <p className="text-base text-gray-500 mb-4">
                  A short message to make customers feel comfortable before their session
                </p>
                <textarea
                  placeholder="Example: Don't worry if you're not tech-savvy - I'll guide you through everything step by step at your own pace!"
                  value={formData.reassurance_message || ""}
                  onChange={(e) => setFormData((prev) => ({ ...prev, reassurance_message: e.target.value }))}
                  className="w-full min-h-[120px] p-5 text-lg rounded-2xl border-2 border-gray-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 resize-none"
                />
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={handleBack}
                  variant="outline"
                  className="flex-1 py-5 text-xl font-medium rounded-2xl border-2"
                >
                  <ChevronLeft className="w-6 h-6 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={handleNext}
                  className="flex-1 py-5 text-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg"
                >
                  Continue
                  <ChevronRight className="w-6 h-6 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 11: Review */}
          {currentStep.id === 'review' && (
            <div className="space-y-8">
              <div className="text-center">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                  You're All Set! 🎉
                </h2>
                <p className="text-xl text-gray-600">
                  Review your profile and create your account
                </p>
              </div>

              {/* Profile Summary */}
              <div className="space-y-6 p-6 bg-gray-50 rounded-2xl border-2 border-gray-200">
                <div className="flex items-center gap-4">
                  {formData.profile_picture_url && (
                    <img
                      src={formData.profile_picture_url}
                      alt="Your photo"
                      className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-lg"
                    />
                  )}
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900">
                      {formData.first_name} {formData.last_name}
                    </h3>
                    <p className="text-lg text-gray-600">{formData.email || formData.mobile}</p>
                  </div>
                </div>

                <div className="grid gap-4 text-lg">
                  <div className="flex justify-between py-3 border-b border-gray-200">
                    <span className="text-gray-600">Location:</span>
                    <span className="font-medium text-gray-900">{formData.country}</span>
                  </div>
                  <div className="flex justify-between py-3 border-b border-gray-200">
                    <span className="text-gray-600">Experience:</span>
                    <span className="font-medium text-gray-900 capitalize">{formData.experience_level}</span>
                  </div>
                  <div className="flex justify-between py-3 border-b border-gray-200">
                    <span className="text-gray-600">30-min rate:</span>
                    <span className="font-bold text-emerald-600">${formData.rate_30_minutes}</span>
                  </div>
                  <div className="flex justify-between py-3">
                    <span className="text-gray-600">60-min rate:</span>
                    <span className="font-bold text-emerald-600">${formData.rate_60_minutes}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  onClick={handleBack}
                  variant="outline"
                  className="flex-1 py-5 text-xl font-medium rounded-2xl border-2"
                >
                  <ChevronLeft className="w-6 h-6 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={handleCreateAccount}
                  disabled={isSubmitting}
                  className="flex-1 py-5 text-xl font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl shadow-lg disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin mr-3" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      Create My Account
                      <Check className="w-6 h-6 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-lg text-gray-500 mt-8">
          By signing up, you agree to our{" "}
          <a href="#" className="text-blue-600 hover:underline font-medium">Terms of Service</a>
          {" "}and{" "}
          <a href="#" className="text-blue-600 hover:underline font-medium">Privacy Policy</a>
        </p>
      </div>
    </div>
  );
}
