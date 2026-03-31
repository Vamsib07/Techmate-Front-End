// @ts-nocheck
import React, { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "react-router-dom";
import { createPageUrl, formatSessionsCount } from "@/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchHelperProfile, updateHelperProfile } from "@/api/helpersApi";
import {
  ArrowLeft,
  User,
  Globe,
  Languages,
  Star,
  Mail,
  Calendar,
  CheckCircle2,
  Edit,
  Heart,
  MessageCircle,
  X,
  UploadCloud,
  DollarSign,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import ReviewsList from "@/components/review/ReviewsList";

const skillLabels = {
  iphone: "iPhone",
  android: "Android",
  windows: "Windows",
  mac: "Mac",
  gmail: "Gmail",
  zoom: "Zoom",
  printer: "Printer",
  wifi: "Wi-Fi",
  other: "Other",
};

const experienceLevels = [
  {
    value: "beginner",
    label: "Beginner",
    desc: "I help family/friends occasionally",
  },
  {
    value: "intermediate",
    label: "Intermediate",
    desc: "I solve tech issues regularly",
  },
  {
    value: "advanced",
    label: "Advanced",
    desc: "I have professional IT experience",
  },
  {
    value: "expert",
    label: "Expert",
    desc: "I worked in tech support/IT for years",
  },
];

const suggestedCategories = [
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

const availableLanguages = [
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

const formatSkillLabel = (skill) => {
  if (!skill) return "Skill";

  // Support objects like { name, label } or primitive values
  const raw =
    typeof skill === "string"
      ? skill
      : skill.name || skill.label || skill.id || `${skill}`;

  if (typeof raw !== "string") return "Skill";

  const key = raw.toLowerCase();
  if (skillLabels[key]) {
    return skillLabels[key];
  }

  return raw
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

const normalizeSkill = (skill) => {
  if (!skill) return "";
  if (typeof skill === "string") return skill;
  return skill?.skill_name || skill?.name || skill?.label || skill?.id || "";
};

const normalizeSkillArray = (skills) =>
  (skills || []).map(normalizeSkill).filter(Boolean);

export default function HelperProfileView() {
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [previewImage, setPreviewImage] = useState("");
  const [previewBannerImage, setPreviewBannerImage] = useState("");
  const [categoryInput, setCategoryInput] = useState("");
  const bannerImageInputRef = useRef(null);
  const queryClient = useQueryClient();
  const helperEmail =
    (typeof window !== "undefined" && localStorage.getItem("helper_email")) ||
    "";

  const { data: helperProfile, isLoading } = useQuery({
    queryKey: ["helper-profile", helperEmail],
    queryFn: async () => fetchHelperProfile({ email: helperEmail }),
    enabled: !!helperEmail,
  });

  const rate30Display = Math.max(
    1,
    Math.round(
      (helperProfile?.rate_30_minutes ??
        (helperProfile?.rate_60_minutes || helperProfile?.hourly_rate || 0) /
          2) ||
        0
    )
  );
  const rate60Display = Math.max(
    1,
    Math.round(
      helperProfile?.rate_60_minutes ??
        helperProfile?.hourly_rate ??
        rate30Display * 2
    )
  );

  const updateMutation = useMutation({
    mutationFn: async (updates) =>
      updateHelperProfile({
        email: helperEmail,
        id: helperProfile?.id,
        ...updates,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["helper-profile", helperEmail],
      });
      setShowEditDialog(false);
      toast.success("Your profile has been updated");
    },
    onError: (error) => {
      toast.error("We couldn't save your changes. Please try again.");
      console.error("Update error:", error);
    },
  });

  const handleEditClick = () => {
    setEditForm({
      display_name: helperProfile.display_name || "",
      country: helperProfile.country || "",
      languages: helperProfile.languages || ["English"],
      bio: helperProfile.bio || "",
      rate_30_minutes:
        helperProfile.rate_30_minutes ??
        (helperProfile.rate_60_minutes || helperProfile.hourly_rate
          ? (helperProfile.rate_60_minutes || helperProfile.hourly_rate) / 2
          : 15),
      rate_60_minutes:
        helperProfile.rate_60_minutes ?? helperProfile.hourly_rate ?? 25,
      hourly_rate:
        helperProfile.rate_60_minutes ?? helperProfile.hourly_rate ?? 25,
      skills: normalizeSkillArray(
        helperProfile.skills || helperProfile.categories
      ),
      categories: normalizeSkillArray(
        helperProfile.categories || helperProfile.skills
      ),
      experience_level: helperProfile.experience_level || "",
      preferred_user_types: helperProfile.preferred_user_types || [],
      profile_picture_url: helperProfile.profile_picture_url || "",
      traits: helperProfile.traits || {
        patience: 3,
        calmness: 3,
        friendliness: 3,
        clarity: 3,
        senior_comfort: 3,
      },
      communication_style: helperProfile.communication_style || [],
      reassurance_message: helperProfile.reassurance_message || "",
      banner_image_url: helperProfile.banner_image_url || "",
    });
    setPreviewImage(helperProfile.profile_picture_url || "");
    setPreviewBannerImage(helperProfile.banner_image_url || "");
    setShowEditDialog(true);
  };

  const handleImageChange = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      setEditForm((prev) => ({ ...prev, profile_picture_url: result }));
      setPreviewImage(result);
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setEditForm((prev) => ({ ...prev, profile_picture_url: "" }));
    setPreviewImage("");
  };

  const handleBannerImageChange = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      setEditForm((prev) => ({ ...prev, banner_image_url: result }));
      setPreviewBannerImage(result);
    };
    reader.readAsDataURL(file);
  };

  const clearBannerImage = () => {
    setEditForm((prev) => ({ ...prev, banner_image_url: "" }));
    setPreviewBannerImage("");
    // Reset the file input so the same file can be selected again
    if (bannerImageInputRef.current) {
      bannerImageInputRef.current.value = "";
    }
  };

  const handleSaveEdit = () => {
    // Validate required fields
    if (!editForm.display_name?.trim()) {
      toast.error("Display name is required");
      return;
    }

    if (!editForm.country?.trim()) {
      toast.error("Country is required");
      return;
    }

    // Validate rate_30_minutes
    const rate30 = Number(editForm.rate_30_minutes);
    if (
      editForm.rate_30_minutes === "" ||
      editForm.rate_30_minutes === null ||
      editForm.rate_30_minutes === undefined ||
      isNaN(rate30) ||
      !isFinite(rate30) ||
      rate30 < 5
    ) {
      toast.error("30-minute rate must be at least $5");
      return;
    }

    // Validate rate_60_minutes
    const rate60 = Number(editForm.rate_60_minutes);
    if (
      editForm.rate_60_minutes === "" ||
      editForm.rate_60_minutes === null ||
      editForm.rate_60_minutes === undefined ||
      isNaN(rate60) ||
      !isFinite(rate60) ||
      rate60 < 10
    ) {
      toast.error("60-minute rate must be at least $10");
      return;
    }

    // Validate rate comparison
    if (rate30 > rate60) {
      toast.error("30-minute rate should not exceed your 60-minute rate");
      return;
    }

    if (
      !editForm.preferred_user_types ||
      editForm.preferred_user_types.length === 0
    ) {
      toast.error("Please select who you enjoy helping");
      return;
    }

    if (
      !editForm.communication_style ||
      editForm.communication_style.length === 0
    ) {
      toast.error("Please select at least one communication style");
      return;
    }

    if (!helperProfile?.id) {
      toast.error("Profile not found");
      return;
    }

    const isSeniorFriendly =
      editForm.traits?.patience >= 4 &&
      editForm.traits?.senior_comfort >= 4 &&
      editForm.traits?.clarity >= 4;

    // Ensure rate values are valid numbers before sending to API
    const validRate30 = Number(editForm.rate_30_minutes);
    const validRate60 = Number(editForm.rate_60_minutes);
    const validHourlyRate = validRate60; // hourly_rate should match rate_60_minutes

    updateMutation.mutate({
      display_name: editForm.display_name.trim(),
      country: editForm.country.trim(),
      languages: editForm.languages || ["English"],
      bio: editForm.bio?.trim() || "",
      rate_30_minutes: validRate30,
      rate_60_minutes: validRate60,
      hourly_rate: validHourlyRate,
      experience_level: editForm.experience_level,
      categories: normalizeSkillArray(editForm.categories),
      skills: normalizeSkillArray(editForm.categories),
      preferred_user_types: editForm.preferred_user_types,
      traits: editForm.traits,
      communication_style: editForm.communication_style,
      reassurance_message: editForm.reassurance_message?.trim() || "",
      senior_friendly: isSeniorFriendly,
      assessment_completed: true,
      assessment_completed_at:
        helperProfile.assessment_completed_at || new Date().toISOString(),
      profile_picture_url: editForm.profile_picture_url || null,
      banner_image_url: editForm.banner_image_url || null,
    });
  };

  if (!helperEmail) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-700 font-semibold text-lg">
            No helper session found.
          </p>
          <p className="text-gray-500 mt-2">
            Please log in as a helper to view your profile.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!helperProfile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-gray-800 font-semibold text-lg">
            We couldn’t load your helper profile.
          </p>
          <p className="text-gray-500">
            Try refreshing the page or completing your helper signup.
          </p>
          <Link to={createPageUrl("HelperDashboard")}>
            <Button variant="outline">Back to dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  const experienceLabel =
    experienceLevels.find((l) => l.value === helperProfile.experience_level)
      ?.label || "Not set";
  const rawSkills = helperProfile.categories?.length
    ? helperProfile.categories
    : helperProfile.skills || [];
  const skillsList = normalizeSkillArray(rawSkills);

  const addCategory = (category) => {
    const trimmed = normalizeSkill(category)?.trim();
    if (!trimmed) return;
    const existing = editForm.categories || [];
    if (existing.includes(trimmed)) {
      setCategoryInput("");
      return;
    }
    // Check 25 skill limit
    if (existing.length >= 25) {
      toast.error("You can select a maximum of 25 skills");
      return;
    }
    setEditForm({ ...editForm, categories: [...existing, trimmed] });
    setCategoryInput("");
  };

  const removeCategory = (category) => {
    setEditForm({
      ...editForm,
      categories: (editForm.categories || []).filter((c) => c !== category),
    });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center justify-between w-full">
            <Link to={createPageUrl("HelperDashboard")}>
              <Button variant="ghost" className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Dashboard
              </Button>
            </Link>
            {/* <Link to={createPageUrl("Home")} className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">TechBuddy</span>
            </Link> */}
          </div>
          <Button onClick={handleEditClick} className="gap-2">
            <Edit className="w-4 h-4" />
            Edit Profile
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-5 max-w-6xl">
        {/* Banner Image */}
        {helperProfile.banner_image_url && (
          <div className="mb-4 rounded-lg overflow-hidden border border-slate-200 shadow-md">
            <img
              src={helperProfile.banner_image_url}
              alt="Profile banner"
              className="w-full h-48 sm:h-64 object-cover"
            />
          </div>
        )}

        {/* Profile Header Card */}
        <Card className="mb-4 border-slate-200 shadow-md">
          <CardContent className="p-5">
            <div className="flex flex-col sm:flex-row gap-5">
              {/* Profile Picture */}
              <div className="flex-shrink-0 flex justify-center sm:justify-start">
                <div className="relative h-fit">
                  <div className="w-24 h-24 rounded-xl overflow-hidden border-2 border-slate-200 shadow-md bg-white">
                    {helperProfile.profile_picture_url ? (
                      <img
                        src={helperProfile.profile_picture_url}
                        alt={helperProfile.display_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-100">
                        <User className="w-12 h-12 text-slate-400" />
                      </div>
                    )}
                  </div>
                  {helperProfile.is_available && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-emerald-500 border-2 border-white rounded-full shadow-md"></div>
                  )}
                </div>
              </div>

              {/* Profile Info */}
              <div className="flex-1 min-w-0">
                {/* Name and Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                      {helperProfile.display_name}
                    </h1>
                    {helperProfile.senior_friendly && (
                      <Badge className="bg-purple-100 text-purple-700 border-purple-200 px-2 py-0.5">
                        <Heart className="w-3 h-3 mr-1" />
                        Senior Friendly
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Contact Info */}
                <div className="flex flex-wrap items-center gap-2 mb-4 text-sm">
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-100">
                    <Mail className="w-3.5 h-3.5 text-blue-600" />
                    <span className="font-medium text-slate-700">
                      {helperProfile.email}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-100">
                    <Globe className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-medium text-slate-700">
                      {helperProfile.country}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-purple-50 border border-purple-100">
                    <Languages className="w-3.5 h-3.5 text-purple-600" />
                    <span className="font-medium text-slate-700">
                      {helperProfile.languages?.join(", ")}
                    </span>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-200">
                  <div className="text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 mb-1">
                      <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center">
                        <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                      </div>
                      <p className="text-xl font-bold text-slate-900">
                        {helperProfile.average_rating?.toFixed(1) || "5.0"}
                      </p>
                    </div>
                    <p className="text-xs text-slate-500 font-medium">Rating</p>
                  </div>
                  <div className="text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 mb-1">
                      <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4 text-blue-600" />
                      </div>
                      <p className="text-xl font-bold text-slate-900">
                        {formatSessionsCount(helperProfile.total_sessions)}
                      </p>
                    </div>
                    <p className="text-xs text-slate-500 font-medium">
                      Sessions
                    </p>
                  </div>
                  <div className="text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 mb-1">
                      <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center">
                        <DollarSign className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-bold text-slate-900">
                          ${rate30Display} / 30m
                        </p>
                        <p className="text-sm font-bold text-slate-900">
                          ${rate60Display} / 60m
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 font-medium">
                      Session rates
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-4 mb-4">
          {/* Left Column - Main Info */}
          <div className="lg:col-span-2 space-y-4">
            {/* About Section */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100 py-3">
                <CardTitle className="text-lg font-semibold text-slate-900">
                  About
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 pb-4">
                <p className="text-slate-700 leading-relaxed mb-4">
                  {helperProfile.bio || (
                    <span className="text-slate-400 italic">
                      No bio provided yet.
                    </span>
                  )}
                </p>
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-0.5">
                      Experience Level
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {experienceLabel}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Skills Section */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100 py-3">
                <CardTitle className="text-lg font-semibold text-slate-900">
                  Skills & Expertise
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 pb-4">
                {skillsList?.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {skillsList.map((skill, idx) => {
                      const label = formatSkillLabel(skill);
                      const key =
                        typeof skill === "string" ? skill : `${label}-${idx}`;
                      return (
                        <Badge
                          key={key}
                          variant="secondary"
                          className="px-3 py-1.5 text-sm font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200"
                        >
                          {label}
                        </Badge>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400 italic">
                    No skills added yet.
                  </p>
                )}
                {helperProfile.specialties?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-200">
                    <p className="text-sm font-semibold text-slate-700 mb-2">
                      Specialties
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {helperProfile.specialties.map((specialty, idx) => (
                        <Badge
                          key={idx}
                          className="px-3 py-1.5 text-sm font-medium bg-blue-100 text-blue-700 border-blue-200"
                        >
                          {specialty}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Customer Reviews Section */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100 py-3">
                <CardTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
                  Customer Reviews
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 pb-4">
                <p className="text-sm text-slate-600 mb-4">
                  See what your customers are saying about you
                </p>
                <ReviewsList
                  helperId={helperProfile?.id || null}
                  helperEmail={helperEmail || null}
                />
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-4">
            {/* Account Status */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b border-slate-100 py-3">
                <CardTitle className="text-lg font-semibold text-slate-900">
                  Account Status
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 pb-4 space-y-3">
                {/* <div className="flex items-start gap-3">
                  <CheckCircle2
                    className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                      helperProfile.status === "approved"
                        ? "text-emerald-600"
                        : "text-slate-400"
                    }`}
                  />
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-0.5">
                      Status
                    </p>
                    <p
                      className={`text-sm font-semibold ${
                        helperProfile.status === "approved"
                          ? "text-emerald-600"
                          : "text-amber-600"
                      }`}
                    >
                      {helperProfile.status?.charAt(0).toUpperCase() +
                        helperProfile.status?.slice(1) || "Pending"}
                    </p>
                  </div>
                </div> */}
                <div className="flex items-start gap-3">
                  <div
                    className={`w-5 h-5 rounded-full mt-0.5 flex-shrink-0 ${
                      helperProfile.is_available
                        ? "bg-emerald-500"
                        : "bg-slate-400"
                    }`}
                  />
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-0.5">
                      Availability
                    </p>
                    <p className="text-sm font-semibold text-slate-900">
                      {helperProfile.is_available
                        ? "Available for sessions"
                        : "Not available"}
                    </p>
                  </div>
                </div>
                {helperProfile.created_date && (
                  <div className="flex items-start gap-3 pt-2 border-t border-slate-100">
                    <Calendar className="w-5 h-5 text-slate-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-0.5">
                        Member Since
                      </p>
                      <p className="text-sm font-semibold text-slate-900">
                        {new Date(
                          helperProfile.created_date
                        ).toLocaleDateString("en-US", {
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Personality & Communication Section */}
        {helperProfile.assessment_completed && (
          <div className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              {/* Preferred User Types */}
              {helperProfile.preferred_user_types?.length > 0 && (
                <Card className="border-slate-200 shadow-sm">
                  <CardHeader className="border-b border-slate-100 py-3">
                    <CardTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                      <Heart className="w-5 h-5 text-pink-600" />
                      Who I Enjoy Helping
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 pb-4">
                    <div className="flex flex-wrap gap-2">
                      {helperProfile.preferred_user_types.map((type, idx) => (
                        <Badge
                          key={idx}
                          className="px-3 py-1.5 text-sm font-medium bg-pink-50 text-pink-700 border-pink-200"
                        >
                          {type}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Communication Style */}
              {helperProfile.communication_style?.length > 0 && (
                <Card className="border-slate-200 shadow-sm">
                  <CardHeader className="border-b border-slate-100 py-3">
                    <CardTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                      <MessageCircle className="w-5 h-5 text-blue-600" />
                      Communication Style
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 pb-4">
                    <div className="space-y-2">
                      {helperProfile.communication_style.map((style, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 p-2.5 bg-slate-50 rounded-lg border border-slate-200"
                        >
                          <CheckCircle2 className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-slate-700 leading-relaxed">
                            {style}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Traits */}
            {helperProfile.traits && (
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="border-b border-slate-100 py-3">
                  <CardTitle className="text-lg font-semibold text-slate-900">
                    My Strengths
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 pb-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {[
                      { key: "patience", label: "Patience", color: "blue" },
                      { key: "calmness", label: "Calmness", color: "emerald" },
                      {
                        key: "friendliness",
                        label: "Friendliness",
                        color: "pink",
                      },
                      { key: "clarity", label: "Clarity", color: "purple" },
                      {
                        key: "senior_comfort",
                        label: "Senior Comfort",
                        color: "amber",
                      },
                    ].map(({ key, label, color }) => {
                      const value = helperProfile.traits[key];
                      const percentage = (value / 5) * 100;
                      const colorClasses = {
                        blue: "stroke-blue-600",
                        emerald: "stroke-emerald-600",
                        pink: "stroke-pink-600",
                        purple: "stroke-purple-600",
                        amber: "stroke-amber-600",
                      };
                      return (
                        <div key={key} className="text-center">
                          <div className="relative w-20 h-20 mx-auto mb-2">
                            <svg className="w-20 h-20 transform -rotate-90">
                              <circle
                                cx="40"
                                cy="40"
                                r="34"
                                stroke="#E2E8F0"
                                strokeWidth="5"
                                fill="none"
                              />
                              <circle
                                cx="40"
                                cy="40"
                                r="34"
                                strokeWidth="5"
                                fill="none"
                                strokeDasharray={`${
                                  (percentage / 100) * 214
                                } 214`}
                                strokeLinecap="round"
                                className={colorClasses[color]}
                              />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="text-lg font-bold text-slate-900">
                                {value}/5
                              </span>
                            </div>
                          </div>
                          <p className="text-xs font-medium text-slate-700">
                            {label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Reassurance Message */}
            {helperProfile.reassurance_message && (
              <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-sm">
                <CardHeader className="border-b border-blue-200/50 py-3">
                  <CardTitle className="text-lg font-semibold text-blue-900 flex items-center gap-2">
                    <MessageCircle className="w-5 h-5 text-blue-700" />
                    My Message to Frustrated Users
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 pb-4">
                  <div className="relative pl-5">
                    <div className="absolute left-0 top-0 text-3xl text-blue-300 font-serif leading-none">
                      "
                    </div>
                    <p className="text-slate-700 italic text-sm leading-relaxed relative z-10">
                      {helperProfile.reassurance_message}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Edit Profile Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Your Profile</DialogTitle>
            <DialogDescription>
              Update your information, skills, and personality preferences
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            {/* Basic Info */}
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Basic Information</h3>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center">
                  {previewImage ? (
                    <img
                      src={previewImage}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-8 h-8 text-gray-400" />
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-gray-700">
                    Profile photo (optional)
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 cursor-pointer hover:bg-gray-50 text-sm font-medium">
                      <UploadCloud className="w-4 h-4" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageChange(e.target.files?.[0])}
                      />
                    </label>
                    {previewImage && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={clearImage}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    We store the image URL you provide. Upload is optional.
                  </p>
                </div>
              </div>

              {/* Banner Image Upload */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Banner Image (optional)
                </label>
                <div className="space-y-3">
                  {previewBannerImage ? (
                    <div className="relative w-full h-32 rounded-lg overflow-hidden border-2 border-gray-200 bg-gray-50">
                      <img
                        src={previewBannerImage}
                        alt="Banner preview"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={clearBannerImage}
                        className="absolute top-2 right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center shadow-md transition-colors"
                        aria-label="Remove banner"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="w-full h-32 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 flex items-center justify-center">
                      <div className="text-center">
                        <UploadCloud className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-xs text-gray-500">No banner image</p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 cursor-pointer hover:bg-gray-50 text-sm font-medium">
                      <UploadCloud className="w-4 h-4" />
                      <span>
                        {previewBannerImage ? "Change Banner" : "Upload Banner"}
                      </span>
                      <input
                        ref={bannerImageInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleBannerImageChange(e.target.files?.[0])
                        }
                      />
                    </label>
                    {previewBannerImage && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={clearBannerImage}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    Add a banner image to make your profile stand out.
                    Recommended size: 1200x300px. Max 5MB.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Display Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={editForm.display_name || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, display_name: e.target.value })
                  }
                  placeholder="Your name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Country <span className="text-red-500">*</span>
                </label>
                <Input
                  value={editForm.country || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, country: e.target.value })
                  }
                  placeholder="Your country"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Languages <span className="text-red-500">*</span> (Select all
                  you can help in)
                </label>
                {editForm.languages?.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {editForm.languages.map((lang) => (
                      <Badge
                        key={lang}
                        className="bg-blue-600 text-white px-3 py-1.5 text-sm flex items-center gap-1"
                      >
                        {lang}
                        <button
                          type="button"
                          onClick={() =>
                            setEditForm({
                              ...editForm,
                              languages: editForm.languages.filter(
                                (l) => l !== lang
                              ),
                            })
                          }
                          className="ml-1 hover:bg-blue-700 rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {availableLanguages
                    .filter((lang) => !editForm.languages?.includes(lang))
                    .slice(0, 12)
                    .map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() =>
                          setEditForm({
                            ...editForm,
                            languages: [...(editForm.languages || []), lang],
                          })
                        }
                        className="px-3 py-1.5 rounded-lg border border-gray-300 hover:border-blue-600 hover:bg-blue-50 text-sm transition-all"
                      >
                        {lang}
                      </button>
                    ))}
                </div>
                {availableLanguages.filter(
                  (lang) => !editForm.languages?.includes(lang)
                ).length > 12 && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm text-blue-600 hover:text-blue-700 font-medium">
                      Show more languages...
                    </summary>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {availableLanguages
                        .filter((lang) => !editForm.languages?.includes(lang))
                        .slice(12)
                        .map((lang) => (
                          <button
                            key={lang}
                            type="button"
                            onClick={() =>
                              setEditForm({
                                ...editForm,
                                languages: [
                                  ...(editForm.languages || []),
                                  lang,
                                ],
                              })
                            }
                            className="px-3 py-1.5 rounded-lg border border-gray-300 hover:border-blue-600 hover:bg-blue-50 text-sm transition-all"
                          >
                            {lang}
                          </button>
                        ))}
                    </div>
                  </details>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bio
                </label>
                <Textarea
                  value={editForm.bio || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, bio: e.target.value })
                  }
                  placeholder="Tell us about yourself..."
                  rows={4}
                />
              </div>
              <div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      30-minute rate ($) <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="number"
                      min="5"
                      value={editForm.rate_30_minutes || ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === "" || value === null || value === undefined) {
                          setEditForm({
                            ...editForm,
                            rate_30_minutes: "",
                          });
                        } else {
                          const parsed = parseFloat(value);
                          if (!isNaN(parsed) && isFinite(parsed)) {
                            setEditForm({
                              ...editForm,
                              rate_30_minutes: parsed,
                            });
                          }
                        }
                      }}
                      placeholder="15"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      60-minute rate ($) <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="number"
                      min="10"
                      value={editForm.rate_60_minutes || ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === "" || value === null || value === undefined) {
                          setEditForm({
                            ...editForm,
                            rate_60_minutes: "",
                            hourly_rate: "",
                          });
                        } else {
                          const parsed = parseFloat(value);
                          if (!isNaN(parsed) && isFinite(parsed)) {
                            setEditForm({
                              ...editForm,
                              rate_60_minutes: parsed,
                              hourly_rate: parsed,
                            });
                          }
                        }
                      }}
                      placeholder="25"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      We use this as your hourly rate for longer sessions.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Tech experience level */}
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-900">
                Your tech experience level{" "}
                <span className="text-red-500">*</span>
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {experienceLevels.map((level) => (
                  <button
                    key={level.value}
                    type="button"
                    onClick={() =>
                      setEditForm({
                        ...editForm,
                        experience_level: level.value,
                      })
                    }
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      editForm.experience_level === level.value
                        ? "border-blue-600 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="font-medium text-gray-900">
                      {level.label}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      {level.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* What can you help with (skills) */}
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-900">
                What can you help with? <span className="text-red-500">*</span>
              </h3>
              {editForm.categories?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {normalizeSkillArray(editForm.categories).map((cat) => (
                    <Badge
                      key={cat}
                      className="bg-blue-600 text-white px-3 py-1.5 text-sm flex items-center gap-1"
                    >
                      {formatSkillLabel(cat)}
                      <button
                        type="button"
                        onClick={() => removeCategory(cat)}
                        className="ml-1 hover:bg-blue-700 rounded-full p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {suggestedCategories
                  .filter(
                    (cat) =>
                      !normalizeSkillArray(editForm.categories).includes(cat)
                  )
                  .slice(0, 8)
                  .map((cat) => {
                    const isDisabled = normalizeSkillArray(editForm.categories).length >= 25;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => addCategory(cat)}
                        disabled={isDisabled}
                        className={`px-3 py-1.5 rounded-lg border text-sm transition-all ${
                          isDisabled
                            ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'border-gray-300 hover:border-blue-600 hover:bg-blue-50'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  value={categoryInput}
                  onChange={(e) => setCategoryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCategory(categoryInput);
                    }
                  }}
                  placeholder={
                    normalizeSkillArray(editForm.categories).length >= 25
                      ? "Maximum 25 skills reached"
                      : "Add a custom skill and press Enter"
                  }
                  disabled={normalizeSkillArray(editForm.categories).length >= 25}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => addCategory(categoryInput)}
                  disabled={normalizeSkillArray(editForm.categories).length >= 25}
                >
                  Add
                </Button>
              </div>
            </div>

            {/* Preferred User Types */}
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-900">
                Who I Enjoy Helping <span className="text-red-500">*</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {[
                  "Seniors (65+)",
                  "Adults 50–64",
                  "Beginners with technology",
                  "Busy professionals",
                  "Students / young adults",
                  "Families / parents",
                  "Anyone, I am flexible",
                ].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      const current = editForm.preferred_user_types || [];
                      setEditForm({
                        ...editForm,
                        preferred_user_types: current.includes(type)
                          ? current.filter((t) => t !== type)
                          : [...current, type],
                      });
                    }}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      editForm.preferred_user_types?.includes(type)
                        ? "bg-purple-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Traits */}
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">My Strengths</h3>
              {[
                { key: "patience", label: "Patience" },
                { key: "calmness", label: "Calmness under stress" },
                { key: "friendliness", label: "Friendliness" },
                {
                  key: "clarity",
                  label: "Ability to explain slowly and clearly",
                },
                {
                  key: "senior_comfort",
                  label: "Comfort working with seniors",
                },
              ].map(({ key, label }) => (
                <div key={key}>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-700">{label}</span>
                    <span className="text-lg font-semibold text-gray-900">
                      {editForm.traits?.[key] || 3}/5
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={editForm.traits?.[key] || 3}
                    onChange={(e) => {
                      setEditForm({
                        ...editForm,
                        traits: {
                          ...editForm.traits,
                          [key]: parseInt(e.target.value),
                        },
                      });
                    }}
                    className="w-full accent-blue-600"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Low</span>
                    <span>High</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Communication Style */}
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-900">
                Communication Style <span className="text-red-500">*</span>
              </h3>
              <div className="space-y-2">
                {[
                  "I speak slowly and explain step-by-step",
                  "I am friendly and casual",
                  "I am direct and efficient",
                  "I am very detailed and thorough",
                ].map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => {
                      const current = editForm.communication_style || [];
                      setEditForm({
                        ...editForm,
                        communication_style: current.includes(style)
                          ? current.filter((s) => s !== style)
                          : [...current, style],
                      });
                    }}
                    className={`w-full px-4 py-3 rounded-xl text-left text-sm transition-all flex items-center gap-3 ${
                      editForm.communication_style?.includes(style)
                        ? "bg-blue-600 text-white"
                        : "bg-gray-50 hover:bg-gray-100 text-gray-700"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 ${
                        editForm.communication_style?.includes(style)
                          ? "border-white bg-white"
                          : "border-gray-400"
                      }`}
                    >
                      {editForm.communication_style?.includes(style) && (
                        <CheckCircle2 className="w-3 h-3 text-blue-600" />
                      )}
                    </div>
                    {style}
                  </button>
                ))}
              </div>
            </div>

            {/* Reassurance Message */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reassurance Message (Optional)
              </label>
              <Textarea
                value={editForm.reassurance_message || ""}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    reassurance_message: e.target.value,
                  })
                }
                placeholder="How would you reassure someone frustrated with tech?"
                rows={3}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowEditDialog(false)}
              disabled={updateMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                handleSaveEdit();
              }}
              disabled={updateMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
