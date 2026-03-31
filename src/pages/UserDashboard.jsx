import React, { useState } from 'react';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl, getUserIdentifierFromStorage, validatePhoneNumber } from "@/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getUserProfile, updateUserProfile, logoutAccount } from "@/api/userApi";
import { getPaymentMethods, addPaymentMethod, setDefaultPaymentMethod, deletePaymentMethod } from "@/api/paymentsApi";
import { useAuth } from "@/lib/AuthContext";
import {
  Phone,
  CreditCard,
  Mail,
  CheckCircle2,
  Grid3x3,
  List,
  User,
  Clock,
  MessageSquare,
  Calendar,
  Shield,
  Settings,
  AlertCircle,
  Trash2,
  Star,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getConversations } from "@/api/messagesApi";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";

const stripePromise = loadStripe(
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "pk_test_placeholder"
);

const categoryNames = {
  iphone: "iPhone / iPad",
  android: "Android",
  windows: "Windows PC",
  mac: "Mac / MacBook",
  gmail: "Gmail / Email",
  zoom: "Zoom / Video",
  printer: "Printer",
  wifi: "Wi-Fi / Internet",
  other: "Other",
};

// Payment Method Form Component
const PaymentMethodForm = ({ onSuccess, onCancel }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!stripe || !elements) {
      setError("Stripe not loaded. Please refresh the page.");
      return;
    }

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      setError("Card element not found");
      return;
    }

    setIsProcessing(true);

    try {
      // Create payment method
      const { error: createError, paymentMethod } =
        await stripe.createPaymentMethod({
          type: "card",
          card: cardElement,
        });

      if (createError) {
        setError(createError.message || "Failed to create payment method");
        setIsProcessing(false);
        return;
      }

      if (paymentMethod) {
        onSuccess(paymentMethod.id);
      }
    } catch (err) {
      setError(err.message || "An error occurred");
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Card Information
        </label>
        <div className="p-4 border-2 border-gray-200 rounded-lg bg-white">
          <CardElement
            options={{
              style: {
                base: {
                  fontSize: "16px",
                  color: "#424770",
                  "::placeholder": {
                    color: "#aab7c4",
                  },
                },
                invalid: {
                  color: "#9e2146",
                },
              },
            }}
          />
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1"
          disabled={isProcessing}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!stripe || isProcessing}
          className="flex-1 bg-gray-900 hover:bg-gray-800"
        >
          {isProcessing ? "Adding..." : "Add Payment Method"}
        </Button>
      </div>
    </form>
  );
};

export default function UserDashboard() {
  const { logout } = useAuth();
  const [viewMode, setViewMode] = useState("grid");
  const [activeFilter, setActiveFilter] = useState("upcoming");
  const [showPhoneDialog, setShowPhoneDialog] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [conversationFilter, setConversationFilter] = useState("all");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isProfileSubmitting, setIsProfileSubmitting] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userEmail =
    (typeof window !== "undefined" && getUserIdentifierFromStorage()) || "";

  const { data: user } = useQuery({
    queryKey: ["user", userEmail],
    queryFn: () => getUserProfile(userEmail),
    enabled: !!userEmail,
  });

  const { data: myRequests = [] } = useQuery({
    queryKey: ["my-requests"],
    queryFn: async () => [],
  });

  const phoneVerified = false;
  const emailVerified = true;
  const hasPaymentMethod = user?.hasPaymentMethod || false;

  const upcomingSessions = myRequests.filter((r) =>
    ["matched", "in_progress"].includes(r.status)
  );
  const pastSessions = myRequests.filter((r) => r.status === "completed");
  const openRequests = myRequests.filter((r) => r.status === "pending");

  const firstName = user?.first_name || user?.name?.split(" ")[0] || "there";

  // Check if user is newly registered
  const [isNewUser, setIsNewUser] = React.useState(false);
  React.useEffect(() => {
    const newUserFlag = sessionStorage.getItem("isNewUser");
    if (newUserFlag === "true") {
      setIsNewUser(true);
      // Clear the flag after using it
      sessionStorage.removeItem("isNewUser");
    }
  }, []);

  const verifyPhoneMutation = useMutation({
    mutationFn: async (phone) => {
      // Validate phone number before updating
      const phoneValidation = validatePhoneNumber(phone);
      if (!phoneValidation.valid) {
        throw new Error(
          phoneValidation.message || "Invalid phone number format"
        );
      }
      await updateUserProfile({ email: userEmail, mobile: phone });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["user", userEmail]);
      setShowPhoneDialog(false);
      setPhoneNumber("");
      setPhoneError("");
      toast.success("Phone number updated successfully!");
    },
    onError: (error) => {
      setPhoneError(
        error.message || "Failed to update phone number. Please try again."
      );
    },
  });

  // Payment methods query
  const { data: paymentMethods = [], refetch: refetchPaymentMethods } =
    useQuery({
      queryKey: ["payment-methods"],
      queryFn: getPaymentMethods,
      enabled: showPaymentDialog,
    });

  const addPaymentMutation = useMutation({
    mutationFn: async (paymentMethodId) => {
      return await addPaymentMethod(paymentMethodId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["payment-methods"]);
      queryClient.invalidateQueries(["user", userEmail]);
      setShowPaymentDialog(false);
      toast.success("Payment method added successfully!");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to add payment method");
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: async (id) => {
      return await setDefaultPaymentMethod(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["payment-methods"]);
      queryClient.invalidateQueries(["user", userEmail]);
      toast.success("Default payment method updated");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to set default payment method");
    },
  });

  const deletePaymentMutation = useMutation({
    mutationFn: async (id) => {
      return await deletePaymentMethod(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["payment-methods"]);
      queryClient.invalidateQueries(["user", userEmail]);
      toast.success("Payment method deleted");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete payment method");
    },
  });

  const resendEmailMutation = useMutation({
    mutationFn: async () => {
      // Placeholder for resend email logic
      await new Promise((resolve) => setTimeout(resolve, 500));
    },
    onSuccess: () => {
      toast.success("Verification email sent!");
    },
  });

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("token");
      await logoutAccount(token);
      await logout(false);
    } catch (err) {
      // ignore logout errors
    } finally {
      navigate(createPageUrl("UserLogin"));
    }
  };

  const handleProfileUpdate = async () => {
    setIsProfileSubmitting(true);
    try {
      await updateUserProfile({
        email: userEmail,
        name: displayName,
      });
      queryClient.invalidateQueries(["user", userEmail]);
      setShowProfileDialog(false);
      toast.success("Profile updated");
    } catch (error) {
      toast.error("Failed to update profile");
    } finally {
      setIsProfileSubmitting(false);
    }
  };

  // Initialize displayName from user data
  React.useEffect(() => {
    if (user) {
      // Set displayName from existing or extract from full_name or email
      const name =
        user.name ||
        (user.first_name
          ? `${user.first_name} ${user.last_name || ""}`.trim()
          : "") ||
        (user.email ? user.email.split("@")[0] : "");
      setDisplayName(name);
    }
  }, [user]);

  const handlePhoneVerify = () => {
    // Clear previous error
    setPhoneError("");

    // Validate phone number
    const phoneValidation = validatePhoneNumber(phoneNumber);
    if (!phoneValidation.valid) {
      setPhoneError(
        phoneValidation.message || "Please enter a valid phone number"
      );
      return;
    }

    // If validation passes, proceed with mutation
    verifyPhoneMutation.mutate(phoneNumber);
  };

  const handlePhoneNumberChange = (e) => {
    const value = e.target.value;
    setPhoneNumber(value);
    // Clear error when user starts typing
    if (phoneError) {
      setPhoneError("");
    }
  };

  const handlePhoneDialogClose = (open) => {
    setShowPhoneDialog(open);
    if (!open) {
      // Reset form when dialog closes
      setPhoneNumber("");
      setPhoneError("");
    }
  };

  const displayedSessions =
    activeFilter === "upcoming"
      ? upcomingSessions
      : activeFilter === "past"
      ? pastSessions
      : activeFilter === "open"
      ? openRequests
      : upcomingSessions;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8 max-w-6xl">
        {/* Welcome Section */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-gray-900">
            {isNewUser ? "Welcome" : "Welcome back"},{" "}
            {user?.displayName || firstName}
          </h1>
          {/* <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => setShowProfileDialog(true)}
              className="gap-2"
            >
              <Settings className="w-4 h-4" />
              Profile Settings
            </Button>
            <Link to={createPageUrl("CustomHelp")}>
              <Button className="bg-gray-900 hover:bg-gray-800 text-white px-8 py-6 text-lg rounded-xl">
                Request Tech Help
              </Button>
            </Link>
          </div> */}
        </div>

        {/* Onboarding Checklist */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Last steps before you can hire
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Phone Verification Card */}
            <Card
              className={`${
                phoneVerified
                  ? "bg-gray-50 cursor-default"
                  : "bg-white hover:shadow-lg cursor-pointer"
              } transition-all`}
              onClick={() => !phoneVerified && setShowPhoneDialog(true)}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <p className="text-xs text-gray-500 mb-2">
                      Required to request a session
                    </p>
                    {phoneVerified ? (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                        <h3 className="font-semibold text-gray-500">
                          Phone number verified
                        </h3>
                      </div>
                    ) : (
                      <h3 className="font-semibold text-gray-900 hover:text-blue-600 transition-colors">
                        Verify your phone number
                      </h3>
                    )}
                  </div>
                  <Phone
                    className={`w-6 h-6 ${
                      phoneVerified ? "text-gray-400" : "text-blue-600"
                    }`}
                  />
                </div>
                {!phoneVerified && (
                  <p className="text-sm text-gray-600">
                    Confirm it's you, so we can reach you quickly if needed.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Billing Method Card */}
            <Card
              className={`${
                hasPaymentMethod
                  ? "bg-gray-50 cursor-default"
                  : "bg-white hover:shadow-lg cursor-pointer"
              } transition-all`}
              onClick={() => !hasPaymentMethod && setShowPaymentDialog(true)}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <p className="text-xs text-gray-500 mb-2">
                      Required to hire
                    </p>
                    {hasPaymentMethod ? (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                        <h3 className="font-semibold text-gray-500">
                          Billing method added
                        </h3>
                      </div>
                    ) : (
                      <h3 className="font-semibold text-gray-900 hover:text-blue-600 transition-colors">
                        Add a billing method
                      </h3>
                    )}
                  </div>
                  <Shield
                    className={`w-6 h-6 ${
                      hasPaymentMethod ? "text-gray-400" : "text-blue-600"
                    }`}
                  />
                </div>
                {!hasPaymentMethod && (
                  <p className="text-sm text-gray-600">
                    Securely save a card so you can start sessions quickly. No
                    charge until your session ends.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Email Verification Card */}
            <Card
              className={`${
                emailVerified
                  ? "bg-gray-50 cursor-default"
                  : "bg-white hover:shadow-lg cursor-pointer"
              } transition-all`}
              onClick={() => !emailVerified && resendEmailMutation.mutate()}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <p className="text-xs text-gray-500 mb-2">
                      Required to hire
                    </p>
                    {emailVerified ? (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                        <h3 className="font-semibold text-gray-500">
                          Email address verified
                        </h3>
                      </div>
                    ) : (
                      <h3 className="font-semibold text-gray-900 hover:text-blue-600 transition-colors">
                        Verify your email
                      </h3>
                    )}
                  </div>
                  <Mail
                    className={`w-6 h-6 ${
                      emailVerified ? "text-gray-400" : "text-blue-600"
                    }`}
                  />
                </div>
                {!emailVerified && (
                  <p className="text-sm text-gray-600">
                    Click to resend verification email
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Overview Section */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Overview</h2>

            {/* View Toggle */}
            {/* <div className="flex items-center bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-md transition-all ${
                  viewMode === "grid"
                    ? "bg-gray-900 text-white"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Grid3x3 className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-md transition-all ${
                  viewMode === "list"
                    ? "bg-gray-900 text-white"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <List className="w-5 h-5" />
              </button>
            </div> */}
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <Card
              className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 cursor-pointer hover:shadow-lg transition-all"
              onClick={() => setActiveFilter("upcoming")}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">
                      Upcoming Sessions
                    </p>
                    <p className="text-3xl font-bold text-gray-900">
                      {upcomingSessions.length}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card
              className="bg-gradient-to-br from-emerald-50 to-green-50 border-2 border-emerald-200 cursor-pointer hover:shadow-lg transition-all"
              onClick={() => setActiveFilter("past")}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Past Sessions</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {pastSessions.length}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-emerald-600 rounded-xl flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card
              className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200 cursor-pointer hover:shadow-lg transition-all"
              onClick={() => setActiveFilter("open")}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Open Requests</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {openRequests.length}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-amber-600 rounded-xl flex items-center justify-center">
                    <Clock className="w-6 h-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Conversations */}
          <Card className="mb-8 bg-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    Conversations
                  </h3>
                  <p className="text-sm text-gray-600">
                    Keep track of your chats with helpers.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant={
                      conversationFilter === "all" ? "default" : "outline"
                    }
                    size="sm"
                    onClick={() => setConversationFilter("all")}
                  >
                    All
                  </Button>
                  <Button
                    variant={
                      conversationFilter === "unread" ? "default" : "outline"
                    }
                    size="sm"
                    onClick={() => setConversationFilter("unread")}
                  >
                    Unread
                  </Button>
                </div>
              </div>

              {user ? (
                <DynamicConversations
                  filter={conversationFilter}
                  onViewAll={() => navigate(createPageUrl("Inbox"))}
                />
              ) : (
                <p className="text-sm text-gray-500">
                  Loading conversations...
                </p>
              )}
            </CardContent>
          </Card>

          {/* Sessions List/Grid */}
          {displayedSessions.length > 0 && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {activeFilter === "upcoming"
                  ? "Upcoming Sessions"
                  : activeFilter === "past"
                  ? "Past Sessions"
                  : "Open Requests"}
              </h3>

              {viewMode === "grid" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {displayedSessions.map((session) => (
                    <motion.div
                      key={session.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <Link
                        to={
                          createPageUrl("SessionDetail") + `?id=${session.id}`
                        }
                      >
                        <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                                  <User className="w-6 h-6 text-blue-600" />
                                </div>
                                <div>
                                  <h4 className="font-semibold text-gray-900">
                                    {session.helper_id?.split("@")[0] ||
                                      "Helper"}
                                  </h4>
                                  <p className="text-sm text-gray-500">
                                    {categoryNames[session.category] ||
                                      session.category}
                                  </p>
                                </div>
                              </div>
                              <Badge
                                className={
                                  session.status === "in_progress"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-blue-100 text-blue-700"
                                }
                              >
                                {session.status === "in_progress"
                                  ? "In Progress"
                                  : "Scheduled"}
                              </Badge>
                            </div>

                            <p className="text-sm text-gray-600 mb-4">
                              {session.title || session.description}
                            </p>

                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="flex-1"
                              >
                                <MessageSquare className="w-4 h-4 mr-2" />
                                Message
                              </Button>
                              <Button
                                size="sm"
                                className="bg-gray-900 hover:bg-gray-800 flex-1"
                              >
                                <Video className="w-4 h-4 mr-2" />
                                {session.status === "in_progress"
                                  ? "Continue"
                                  : "Start"}
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedSessions.map((session) => (
                    <Link
                      key={session.id}
                      to={createPageUrl("SessionDetail") + `?id=${session.id}`}
                    >
                      <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4 flex-1">
                              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                <User className="w-5 h-5 text-blue-600" />
                              </div>
                              <div className="flex-1">
                                <h4 className="font-semibold text-gray-900">
                                  {session.helper_id?.split("@")[0] || "Helper"}
                                </h4>
                                <p className="text-sm text-gray-500">
                                  {categoryNames[session.category] ||
                                    session.category}
                                </p>
                              </div>
                              <Badge
                                className={
                                  session.status === "in_progress"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-blue-100 text-blue-700"
                                }
                              >
                                {session.status === "in_progress"
                                  ? "In Progress"
                                  : "Scheduled"}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2 ml-4">
                              <Button variant="outline" size="sm">
                                <MessageSquare className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                className="bg-gray-900 hover:bg-gray-800"
                              >
                                <Video className="w-4 h-4 mr-2" />
                                {session.status === "in_progress"
                                  ? "Continue"
                                  : "Start"}
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Empty State */}
          {displayedSessions.length === 0 && (
            <Card className="p-12 text-center">
              <div className="w-20 h-20 bg-gray-100 rounded-full mx-auto mb-6 flex items-center justify-center">
                <Calendar className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {activeFilter === "upcoming"
                  ? "No upcoming sessions"
                  : activeFilter === "past"
                  ? "No past sessions"
                  : "No open requests"}
              </h3>
              <p className="text-gray-600 mb-6">
                {activeFilter === "upcoming" || activeFilter === "open"
                  ? "Get started by requesting help from a tech expert."
                  : "Your completed sessions will appear here."}
              </p>
              <Link to={createPageUrl("CustomHelp")}>
                <Button className="bg-gray-900 hover:bg-gray-800">
                  Request Tech Help
                </Button>
              </Link>
            </Card>
          )}
        </div>
      </div>

      {/* Phone Verification Dialog */}
      <Dialog open={showPhoneDialog} onOpenChange={handlePhoneDialogClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verify your phone number</DialogTitle>
            <DialogDescription>
              Enter your phone number to verify your account
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <input
                type="tel"
                placeholder="+1 (555) 123-4567 or (555) 123-4567"
                value={phoneNumber}
                onChange={handlePhoneNumberChange}
                className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 ${
                  phoneError
                    ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                    : "border-gray-300 focus:ring-blue-500"
                }`}
              />
              {phoneError && (
                <div className="flex items-start gap-2 text-sm text-red-600 mt-1 bg-red-50 p-2 rounded border border-red-200">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{phoneError}</span>
                </div>
              )}
              <p className="text-xs text-gray-500">
                Phone number must be between 10 and 15 digits. International
                format (starting with +) is accepted.
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => handlePhoneDialogClose(false)}
                className="flex-1"
                disabled={verifyPhoneMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={handlePhoneVerify}
                disabled={verifyPhoneMutation.isPending || !phoneNumber.trim()}
                className="flex-1 bg-gray-900 hover:bg-gray-800"
              >
                {verifyPhoneMutation.isPending ? "Verifying..." : "Verify"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment Method Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Payment Methods</DialogTitle>
            <DialogDescription>
              Manage your payment methods for future payments
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 mt-4">
            {/* Existing Payment Methods */}
            {paymentMethods.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">
                  Saved Payment Methods
                </h3>
                <div className="space-y-3">
                  {paymentMethods.map((method) => (
                    <div
                      key={method.id}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <CreditCard className="w-5 h-5 text-gray-600" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900">
                              {method.card_brand
                                ? method.card_brand.charAt(0).toUpperCase() +
                                  method.card_brand.slice(1)
                                : "Card"}{" "}
                              •••• {method.card_last4}
                            </span>
                            {method.is_default && (
                              <Badge className="bg-blue-100 text-blue-700 text-xs">
                                <Star className="w-3 h-3 mr-1" />
                                Default
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-gray-500">
                            Expires{" "}
                            {String(method.card_exp_month || "").padStart(
                              2,
                              "0"
                            )}
                            /{method.card_exp_year}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {!method.is_default && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDefaultMutation.mutate(method.id)}
                            disabled={setDefaultMutation.isPending}
                          >
                            Set Default
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (
                              confirm(
                                "Are you sure you want to delete this payment method?"
                              )
                            ) {
                              deletePaymentMutation.mutate(method.id);
                            }
                          }}
                          disabled={deletePaymentMutation.isPending}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add New Payment Method */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                {paymentMethods.length > 0
                  ? "Add New Payment Method"
                  : "Add Payment Method"}
              </h3>
              <Elements stripe={stripePromise}>
                <PaymentMethodForm
                  onSuccess={(paymentMethodId) => {
                    addPaymentMutation.mutate(paymentMethodId);
                  }}
                  onCancel={() => setShowPaymentDialog(false)}
                />
              </Elements>
            </div>

            <div className="p-3 bg-blue-50 rounded-lg flex items-start gap-2">
              <Shield className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-blue-800">
                Your payment information is secure and encrypted. We use Stripe
                to process payments securely.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Profile Settings Dialog */}
      <Dialog open={showProfileDialog} onOpenChange={setShowProfileDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Profile Settings</DialogTitle>
            <DialogDescription>
              Update your display name and preferences
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your first name or nickname"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-2">
                For your privacy, we only show your display name (for example,
                your first name or a nickname) to helpers.
              </p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-700">
                <strong>Account Email:</strong> {user?.email}
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowProfileDialog(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleProfileUpdate}
                disabled={isProfileSubmitting || !displayName.trim()}
                className="flex-1 bg-gray-900 hover:bg-gray-800"
              >
                {isProfileSubmitting ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Separate component to keep dashboard lean and memoised
function DynamicConversations({ filter, onViewAll }) {
  const navigate = useNavigate();
  const { data: conversationsData, isLoading } = useQuery({
    queryKey: ["dashboard-conversations"],
    queryFn: getConversations,
  });

  const conversations = conversationsData?.data || [];

  const filtered = conversations.filter((conv) =>
    filter === "unread" ? conv.unread_count > 0 : true
  );

  const topThree = filtered.slice(0, 3);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-6">
        <span className="text-sm text-gray-500">Loading conversations...</span>
      </div>
    );
  }

  if (!conversations.length) {
    return (
      <div className="py-6 text-center text-sm text-gray-500">
        No conversations yet. Start by messaging a helper.
      </div>
    );
  }

  // Format a human-friendly preview for the last message, handling both
  // plain text and structured system messages.
  const formatLastMessage = (conv) => {
    const msg = conv.last_message;
    if (!msg) {
      return conv.help_request?.title || "No messages yet";
    }

    // System messages may contain JSON with a "kind" field
    if (msg.message_type === "system" && msg.message) {
      try {
        const data = JSON.parse(msg.message);
        if (data?.kind === "session_ended") {
          return data.text || "Session ended";
        }
        if (data?.kind === "proposal") {
          return data.text || "Sent a proposal";
        }
        if (data?.kind === "proposal_response") {
          if (data.decision === "continue") {
            return "Chose to continue this chat";
          }
          if (data.decision === "close") {
            return "Closed this request";
          }
          return "Responded to proposal";
        }
        if (data?.kind === "deal_offer") {
          return "Sent a deal offer";
        }
        if (data?.kind === "deal_response") {
          if (data.action === "accept") return "Deal accepted";
          if (data.action === "decline") return "Deal declined";
          return "Responded to deal";
        }
        if (data?.kind === "deal_negotiate") {
          return "Sent a counter‑offer";
        }
        if (data?.kind === "deal_complete") {
          return "Marked deal as complete";
        }
      } catch {
        // fall through to raw text
      }
    }

    // Fallback to raw message text or help request title
    if (msg.message) return msg.message;
    if (conv.help_request?.title) return conv.help_request.title;
    return "No messages yet";
  };

  return (
    <>
      <div className="space-y-3">
        {topThree.map((conv) => (
          <button
            key={conv.user.id}
            onClick={() => {
              navigate(
                createPageUrl("Inbox") +
                  `?helperEmail=${encodeURIComponent(
                    conv.user.email || ""
                  )}&helperUserId=${conv.user.id}`
              );
            }}
            className="w-full flex items-center justify-between p-4 rounded-xl border border-gray-200 hover:border-blue-200 hover:bg-blue-50/40 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="w-10 h-10">
                <AvatarImage src={conv.user.profile_picture_url} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-emerald-400 text-white font-semibold">
                  {(conv.user.name || conv.user.email || "U")
                    .charAt(0)
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-gray-900 truncate">
                    {conv.user.name || conv.user.email}
                  </p>
                  {conv.unread_count > 0 && (
                    <Badge className="bg-blue-100 text-blue-700">
                      {conv.unread_count > 99 ? "99+" : conv.unread_count}{" "}
                      unread
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-gray-600 truncate">
                  {formatLastMessage(conv)}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-blue-200 hover:bg-blue-50"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              Open chat
            </Button>
          </button>
        ))}
      </div>
      {filtered.length > 3 && (
        <div className="flex justify-end mt-4">
          <Button
            variant="link"
            className="text-blue-600 px-0"
            onClick={onViewAll}
          >
            View all messages
          </Button>
        </div>
      )}
    </>
  );
}