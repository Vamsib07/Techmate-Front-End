import React, { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl, formatSessionsCount, getUserIdentifierFromStorage, getHelperIdentifierFromStorage, isEmail } from "@/utils";
import { fetchHelperProfile } from "@/api/helpersApi";
import { checkoutSession, fetchWallet, confirmSession as confirmSessionApi } from "@/api/paymentsApi";
import { fetchHelpRequest } from "@/api/helpRequestsApi";
import { createDeal, getCompletedDealsForHelper, hasActiveDeal } from "@/api/dealsApi";
import { sendMessage } from "@/api/messagesApi";
import { CreateDealModal } from "@/components/deals/DealModals";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Star,
  Monitor,
  ArrowLeft,
  Globe,
  Languages,
  Clock,
  CheckCircle2,
  Calendar as CalendarIcon,
  User,
  Shield,
  MessageSquare,
  Video,
  Award,
  ExternalLink,
  Image as ImageIcon,
  PlayCircle,
  Handshake,
} from "lucide-react";
import SeniorFriendlyBadge from "@/components/helper/SeniorFriendlyBadge";
import HelperBadges from "@/components/helper/HelperBadges";
import TestimonialsSection from "@/components/helper/TestimonialsSection";
import AvailabilityManager from "@/components/helper/AvailabilityManager";
import ReviewsList from "@/components/review/ReviewsList";
import ReviewSubmissionModal from "@/components/review/ReviewSubmissionModal";
import SkillEndorsements from "@/components/helper/SkillEndorsements";
import { getHelperReviews } from "@/api/reviewsApi";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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

const skillColors = {
  iphone: "bg-gray-100 text-gray-800",
  android: "bg-green-100 text-green-800",
  windows: "bg-blue-100 text-blue-800",
  mac: "bg-gray-100 text-gray-800",
  gmail: "bg-red-100 text-red-800",
  zoom: "bg-blue-100 text-blue-800",
  printer: "bg-purple-100 text-purple-800",
  wifi: "bg-emerald-100 text-emerald-800",
  other: "bg-orange-100 text-orange-800",
};

const timeSlots = [
  "9:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "1:00 PM",
  "2:00 PM",
  "3:00 PM",
  "4:00 PM",
  "5:00 PM",
  "6:00 PM",
  "7:00 PM",
  "8:00 PM",
];

const formatSkillLabel = (skill) => {
  return skill
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

export default function HelperProfile() {
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [selectedDuration, setSelectedDuration] = useState(30);
  const [isBooking, setIsBooking] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [generatedLink, setGeneratedLink] = useState("");
  const [generatedRoomName, setGeneratedRoomName] = useState("");
  const [generatedRequestId, setGeneratedRequestId] = useState(null);
  const [linkLoading, setLinkLoading] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [showDealModal, setShowDealModal] = useState(false);
  const [isDealLoading, setIsDealLoading] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();

  const urlParams = new URLSearchParams(window.location.search);
  const helperId = urlParams.get("id");
  const helperEmailParam =
    urlParams.get("email") || urlParams.get("helper_email");
  const fromPayment = urlParams.get("fromPayment") === "1";
  const paidHelpRequestId = urlParams.get("helpRequestId");
  const paidVideoLinkParam = urlParams.get("videoLink");
  const checkoutSessionId = urlParams.get("sessionId");
  const fromChatbot = urlParams.get("from") === "chatbot";

  // Check if user is logged in as customer
  const customerEmail = getUserIdentifierFromStorage();
  const isCustomerLoggedIn =
    !!customerEmail || (isAuthenticated && role === "customer");

  const { data: currentUser } = useQuery({
    queryKey: ["current-user"],
    queryFn: async () => {
      const identifier = getUserIdentifierFromStorage();
      if (identifier) {
        return { email: identifier, role: "customer" };
      }
      return null;
    },
  });

  const { data: walletData } = useQuery({
    queryKey: ["wallet", currentUser?.email],
    queryFn: async () => {
      if (!currentUser?.email) return null;
      return fetchWallet(currentUser.email);
    },
    enabled: !!currentUser?.email,
  });

  const { data: helper, isLoading } = useQuery({
    queryKey: ["helper", helperId, helperEmailParam],
    queryFn: async () =>
      fetchHelperProfile({ id: helperId, email: helperEmailParam }),
    enabled: !!helperId || !!helperEmailParam,
  });

  const isOwnProfile =
    currentUser?.email === (helper?.email || helper?.user_email);

  // Check if current user has already reviewed this helper
  // Ensure enabled is always a boolean
  const hasHelperIdentifier = Boolean(
    helperId || helper?.user_email || helper?.email
  );
  const shouldFetchReviews = Boolean(
    hasHelperIdentifier && isCustomerLoggedIn && !isOwnProfile
  );

  const { data: reviews } = useQuery({
    queryKey: ["reviews", helperId, helper?.user_email || helper?.email],
    queryFn: () =>
      getHelperReviews({
        helper_id: helperId,
        helper_email: helper?.user_email || helper?.email,
      }),
    enabled: shouldFetchReviews,
    retry: 2,
    retryDelay: 1000,
  });

  const hasUserReviewed = reviews?.some(
    (review) =>
      review.reviewer_email === customerEmail ||
      review.reviewer?.email === customerEmail
  );

  const { data: completedDeals } = useQuery({
    queryKey: ["completed-deals", helper?.user_id],
    queryFn: () => getCompletedDealsForHelper(helper?.user_id),
    enabled: Boolean(!!helper?.user_id && isCustomerLoggedIn),
  });

  const { data: activeDealData } = useQuery({
    queryKey: ["active-deal-check", helper?.user_id],
    queryFn: () => hasActiveDeal(helper?.user_id),
    enabled: Boolean(!!helper?.user_id && isCustomerLoggedIn),
  });

  const hasExistingActiveDeal = activeDealData?.data?.has_active_deal ?? false;

  const checkoutMutation = useMutation({
    mutationFn: async (payload) => checkoutSession(payload),
  });

  const handleBookNow = async () => {
    // Check if user is logged in
    if (!isCustomerLoggedIn) {
      // Redirect to signup with return URL
      const currentUrl = window.location.pathname + window.location.search;
      navigate(
        createPageUrl("UserSignup") +
          `?returnUrl=${encodeURIComponent(currentUrl)}`
      );
      return;
    }

    setIsBooking(true);
    try {
      const userIdentifier = getUserIdentifierFromStorage();
      if (!userIdentifier) {
        throw new Error("User identifier is missing. Please log in.");
      }

      const helperEmail = helper.email || helper.user_email;
      if (!helperEmail) {
        throw new Error("Helper email is missing");
      }

      // Build checkout payload with appropriate identifier field
      const checkoutPayload = {
        helper_email: helperEmail,
        duration_minutes: selectedDuration,
        title: `Instant session with ${helper.display_name}`,
        description: `Instant help session with ${helper.display_name}`,
      };

      // Add user_email or user_mobile based on identifier type
      if (isEmail(userIdentifier)) {
        checkoutPayload.user_email = userIdentifier;
      } else {
        checkoutPayload.user_mobile = userIdentifier;
      }

      const result = await checkoutMutation.mutateAsync(checkoutPayload);

      if (result.paid && result.video_link) {
        setGeneratedLink(result.video_link);
        setGeneratedRoomName(result.help_request?.video_room || "");
        setGeneratedRequestId(result.help_request?.id);
        setShowLinkModal(true);
        queryClient.invalidateQueries(["help-requests"]);
      } else if (result.payment_intent_client_secret) {
        // Navigate to custom payment page
        const params = new URLSearchParams();
        params.set("clientSecret", result.payment_intent_client_secret);
        params.set("helpRequestId", result.help_request_id);
        params.set("amountCents", result.amount_cents);
        params.set("helperName", encodeURIComponent(result.helper_name || ""));
        params.set(
          "sessionTitle",
          encodeURIComponent(result.session_title || "")
        );
        params.set(
          "sessionDescription",
          encodeURIComponent(result.session_description || "")
        );
        navigate(`/PaymentCheckout?${params.toString()}`);
      } else {
        alert("Unable to start checkout. Please try again.");
      }
    } catch (error) {
      console.error("Booking failed:", error);
      alert(`Booking failed: ${error.message}`);
    } finally {
      setIsBooking(false);
    }
  };

  // When redirected from payment success, auto-open the call modal using the provided request/video link
  React.useEffect(() => {
    const maybeOpenLink = async () => {
      if (!fromPayment) return;

      // Prefer video link from params - show immediately if available
      if (paidVideoLinkParam) {
        const decoded = decodeURIComponent(paidVideoLinkParam);
        setGeneratedLink(decoded);
        setGeneratedRequestId(paidHelpRequestId);
        setShowLinkModal(true);
        setLinkLoading(false);
        return;
      }

      // If we have the Stripe session id, try confirming once on the server to finalize payment + link
      if (checkoutSessionId) {
        try {
          await confirmSessionApi(checkoutSessionId);
        } catch (err) {
          console.error("confirmSession failed:", err);
        }
      }

      // Show modal and start loading
      setShowLinkModal(true);
      setLinkLoading(true);

      // Try to fetch the video link
      const tryFetch = async (attempt = 1) => {
        if (!paidHelpRequestId) {
          setLinkLoading(false);
          return;
        }
        try {
          const request = await fetchHelpRequest(paidHelpRequestId);
          if (request?.video_link) {
            setGeneratedLink(request.video_link);
            setGeneratedRequestId(request.id);
            setLinkLoading(false);
            return;
          }
          if (attempt < 10) {
            setTimeout(() => tryFetch(attempt + 1), 1000);
          } else {
            setLinkLoading(false);
          }
        } catch (err) {
          console.error("Failed to fetch request after payment:", err);
          if (attempt < 10) {
            setTimeout(() => tryFetch(attempt + 1), 1000);
          } else {
            setLinkLoading(false);
          }
        }
      };
      tryFetch();
    };
    maybeOpenLink();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromPayment, paidHelpRequestId, paidVideoLinkParam, checkoutSessionId]);

  const handleSchedule = async () => {
    // Check if user is logged in
    if (!isCustomerLoggedIn) {
      // Redirect to signup with return URL
      const currentUrl = window.location.pathname + window.location.search;
      navigate(
        createPageUrl("UserSignup") +
          `?returnUrl=${encodeURIComponent(currentUrl)}`
      );
      return;
    }

    if (!selectedDate || !selectedTime) {
      alert("Please select date and time");
      return;
    }
    setIsBooking(true);
    try {
      const userIdentifier = getUserIdentifierFromStorage();
      if (!userIdentifier) {
        throw new Error("User identifier is missing. Please log in.");
      }
      const helperEmail = helper.email || helper.user_email;
      const dateLabel = selectedDate?.toLocaleDateString();
      const description = `Scheduled session with ${helper.display_name} on ${dateLabel} at ${selectedTime}`;

      // Build checkout payload with appropriate identifier field
      const checkoutPayload = {
        helper_email: helperEmail,
        duration_minutes: selectedDuration,
        title: `Session with ${helper.display_name}`,
        description,
      };

      // Add user_email or user_mobile based on identifier type
      if (isEmail(userIdentifier)) {
        checkoutPayload.user_email = userIdentifier;
      } else {
        checkoutPayload.user_mobile = userIdentifier;
      }

      const result = await checkoutMutation.mutateAsync(checkoutPayload);

      if (result.paid && result.video_link) {
        setGeneratedLink(result.video_link);
        setGeneratedRoomName(result.help_request?.video_room || "");
        setGeneratedRequestId(result.help_request?.id);
        setShowLinkModal(true);
        queryClient.invalidateQueries(["help-requests"]);
      } else if (result.payment_intent_client_secret) {
        // Navigate to custom payment page
        const params = new URLSearchParams();
        params.set("clientSecret", result.payment_intent_client_secret);
        params.set("helpRequestId", result.help_request_id);
        params.set("amountCents", result.amount_cents);
        params.set("helperName", encodeURIComponent(result.helper_name || ""));
        params.set(
          "sessionTitle",
          encodeURIComponent(result.session_title || "")
        );
        params.set(
          "sessionDescription",
          encodeURIComponent(result.session_description || "")
        );
        navigate(`/PaymentCheckout?${params.toString()}`);
      } else {
        alert("Unable to start checkout. Please try again.");
      }
    } catch (error) {
      console.error("Scheduling failed:", error);
      alert(`Scheduling failed: ${error.message}`);
    } finally {
      setIsBooking(false);
    }
  };

  const handleCopyLink = async () => {
    if (!generatedLink) return;
    try {
      await navigator.clipboard.writeText(generatedLink);
      // alert("Call link copied to clipboard");
    } catch (err) {
      console.error("Failed to copy link:", err);
      // alert("Unable to copy link. Please copy it manually.");
    }
  };

  // Show loading only if we don't have payment redirect params and helper is loading
  // If we have fromPayment, show the page anyway so the modal can appear
  if (isLoading && !helper && !fromPayment) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // If helper is still null after loading, show error (but only if not from payment)
  // If fromPayment, we still want to show the page so the modal can appear
  if (!isLoading && !helper && !fromPayment) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Helper profile not found</p>
        </div>
      </div>
    );
  }

  // If from payment and helper is loading or missing, show minimal UI but allow modal to render
  if (fromPayment && (!helper || isLoading)) {
    return (
      <>
        <div className="min-h-screen bg-gray-50">
          <div className="container mx-auto px-6 py-8">
            <div className="text-center py-8">
              {isLoading ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-gray-600">Loading...</p>
                </div>
              ) : (
                <p className="text-gray-600">Preparing your session...</p>
              )}
            </div>
          </div>
        </div>
        {/* Render modal even when helper is loading */}
        {showLinkModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center px-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-4 border border-gray-100">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-blue-600">
                    Video call link ready
                  </p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    Share this link with your helper
                  </h3>
                  <p className="text-sm text-gray-600 mt-2">
                    Request ID: {generatedRequestId ?? "—"}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    We generate a link after payment. Copy and share it with
                    your helper, or open it directly below.
                  </p>
                </div>
                <button
                  onClick={() => setShowLinkModal(false)}
                  className="text-gray-500 hover:text-gray-700 transition-colors"
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-800">
                  Jitsi video call link
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    readOnly
                    value={generatedLink}
                    placeholder={
                      linkLoading ? "Generating link..." : "No link yet"
                    }
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-3 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <Button
                    onClick={handleCopyLink}
                    disabled={!generatedLink}
                    className="whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
                  >
                    Copy link
                  </Button>
                </div>
                <p className="text-xs text-gray-500">
                  {linkLoading && !generatedLink
                    ? "Waiting for payment confirmation…"
                    : "Helper can also join from their dashboard; this link matches the same room."}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setShowLinkModal(false)}
                  className="w-full sm:w-auto"
                >
                  Close
                </Button>
                <Button
                  onClick={() => window.open(generatedLink, "_blank")}
                  disabled={!generatedLink}
                  className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60"
                >
                  {linkLoading && !generatedLink
                    ? "Waiting..."
                    : "Open call now"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  const rawRate60 =
    helper?.rate_60_minutes !== undefined && helper?.rate_60_minutes !== null
      ? helper.rate_60_minutes
      : helper?.hourly_rate ?? 25;
  const rate60 = Number(rawRate60 || 0);
  const rate30Base =
    helper?.rate_30_minutes ??
    (Number.isFinite(rate60) && rate60 > 0 ? rate60 / 2 : null) ??
    (helper?.hourly_rate ? helper.hourly_rate / 2 : 0);
  const price30 = Math.max(1, Math.round(Number(rate30Base || 0)));
  const price60 = Math.max(1, Math.round(Number(rate60 || 0)));
  const walletBalanceCents = walletData?.wallet?.balance_cents ?? null;

  const getDateKey = (date) => {
    return date?.toISOString().split("T")[0];
  };

  const getAvailableTimesForDate = (date) => {
    if (!date || !helper?.availability) return [];
    const key = getDateKey(date);
    return helper.availability[key] || [];
  };

  const availableTimesForSelectedDate = getAvailableTimesForDate(selectedDate);

  const handleUpdateAvailability = async (newAvailability) => {
    // This would need custom API implementation
    console.log("Update availability:", newAvailability);
    queryClient.invalidateQueries(["helper", helperId]);
  };

  const handleMakeDeal = async (dealData) => {
    if (!isCustomerLoggedIn) {
      const currentUrl = window.location.pathname + window.location.search;
      navigate(
        createPageUrl("UserSignup") +
          `?returnUrl=${encodeURIComponent(currentUrl)}`
      );
      return;
    }

    setIsDealLoading(true);
    try {
      const helperUserId = helper.user_id;
      if (!helperUserId) throw new Error("Helper user ID not found");

      const result = await createDeal({
        helper_id: helperUserId,
        description: dealData.description,
        estimated_hours: dealData.estimated_hours,
        budget_cents: dealData.budget_cents,
      });

      const deal = result.data;

      const dealPayload = {
        kind: "deal_offer",
        deal_id: deal.id,
        description: dealData.description,
        estimated_hours: dealData.estimated_hours,
        budget_cents: dealData.budget_cents,
      };

      await sendMessage({
        receiver_id: helperUserId,
        message: JSON.stringify(dealPayload),
        message_type: "system",
      });

      setShowDealModal(false);
      navigate(
        createPageUrl("Inbox") +
          `?helperEmail=${encodeURIComponent(helper.email || helper.user_email)}&helperUserId=${helperUserId}`
      );
    } catch (error) {
      console.error("Deal creation failed:", error);
      alert(`Failed to create deal: ${error.message}`);
    } finally {
      setIsDealLoading(false);
    }
  };

  const handleSendMessage = () => {
    if (!isCustomerLoggedIn) {
      // Redirect to signup with return URL
      const currentUrl = window.location.pathname + window.location.search;
      navigate(
        createPageUrl("UserSignup") +
          `?returnUrl=${encodeURIComponent(currentUrl)}`
      );
    } else {
      navigate(
        createPageUrl("Inbox") +
          `?helperEmail=${encodeURIComponent(
            helper.email || helper.user_email
          )}&helperUserId=${helper.user_id}`
      );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/30">
      {/* Enhanced Header */}
      <header className="bg-white/90 backdrop-blur-md border-b border-gray-200/60 sticky top-0 z-50 shadow-sm">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link
            to={
              fromChatbot
                ? createPageUrl("CustomHelp")
                : createPageUrl("HelperDiscovery")
            }
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors group"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span className="font-medium">
              {fromChatbot ? "Back to Your Matches" : "Back to Helpers"}
            </span>
          </Link>

          {/* <Link
            to={(() => {
              // Determine redirect based on user role
              const helperEmail = getHelperIdentifierFromStorage();
              const userEmail = getUserIdentifierFromStorage();
              const userRole = localStorage.getItem("role");

              // If helper is logged in, go to dashboard
              if (helperEmail || userRole === "helper") {
                return createPageUrl("HelperDashboard");
              }
              // Otherwise (customer or not logged in), go to HelperDiscovery
              return createPageUrl("HelperDiscovery");
            })()}
            className="flex items-center gap-2.5 hover:opacity-90 transition-opacity"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 via-blue-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25">
              <Monitor className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">TechBuddy</span>
          </Link> */}
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        {/* Banner Image */}
        {helper.banner_image_url && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-6 rounded-lg overflow-hidden border border-gray-200 shadow-lg cursor-pointer group"
            onClick={() => setShowBannerModal(true)}
          >
            <img
              src={helper.banner_image_url}
              alt={`${helper.display_name}'s banner`}
              className="w-full h-48 sm:h-64 object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </motion.div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Profile Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Professional Profile Header */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="border border-gray-200 shadow-lg hover:shadow-xl transition-shadow duration-300 bg-white">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row items-start gap-6">
                    {/* Profile Picture */}
                    <div className="relative flex-shrink-0">
                      <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-gray-200 shadow-md bg-gray-50">
                        {helper.profile_picture_url ? (
                          <img
                            src={helper.profile_picture_url}
                            alt={helper.display_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <User className="w-14 h-14 text-gray-400" />
                          </div>
                        )}
                      </div>
                      {helper.is_available && (
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 border-2 border-white rounded-full shadow-md"></div>
                      )}
                    </div>

                    {/* Profile Info */}
                    <div className="flex-1 min-w-0 w-full">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <h1 className="text-3xl font-bold text-gray-900">
                              {helper.display_name}
                            </h1>
                            {helper.senior_friendly && (
                              <SeniorFriendlyBadge className="text-sm" />
                            )}
                          </div>
                          {helper.badges?.length > 0 && (
                            <HelperBadges
                              badges={helper.badges}
                              size="sm"
                              className="mb-4"
                            />
                          )}

                          <div className="flex items-center gap-4 mb-4 text-sm text-gray-600 flex-wrap">
                            <div className="flex items-center gap-1.5">
                              <Globe className="w-4 h-4 text-gray-500" />
                              <span>{helper.country}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Languages className="w-4 h-4 text-gray-500" />
                              <span>{helper.languages?.join(", ")}</span>
                            </div>
                          </div>

                          {/* Rating and Sessions */}
                          <div className="flex items-center gap-6">
                            <div className="flex items-center gap-2">
                              <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                              <span className="text-xl font-bold text-gray-900">
                                {helper.average_rating?.toFixed(1) || "5.0"}
                              </span>
                            </div>
                            <div className="text-sm text-gray-600">
                              <span className="font-semibold">
                                {formatSessionsCount(helper.total_sessions)}
                              </span>{" "}
                              sessions completed
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Enhanced About */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.6 }}
            >
              <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-7">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md">
                      <User className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      About Me
                    </h2>
                  </div>
                  <p className="text-gray-700 text-base leading-relaxed mb-6">
                    {helper.bio}
                  </p>
                  {helper.reassurance_message && (
                    <div className="mt-6 p-5 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 rounded-2xl border-2 border-blue-200/50 shadow-sm">
                      <p className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-2 flex items-center gap-2">
                        <MessageSquare className="w-3.5 h-3.5" />
                        Message to customers
                      </p>
                      <p className="text-gray-800 italic leading-relaxed text-sm">
                        "{helper.reassurance_message}"
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Enhanced Skills */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
            >
              <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-7">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md">
                      <Monitor className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      I Can Help With
                    </h2>
                  </div>
                  {helper.skills && helper.skills.length > 0 ? (
                    <div className="flex flex-wrap gap-2.5">
                      {helper.skills.map((skill) => (
                        <Badge
                          key={skill}
                          className={`${
                            skillColors[skill] || "bg-gray-100 text-gray-800"
                          } text-sm px-4 py-2 rounded-xl font-semibold hover:bg-gray-200 hover:scale-[1.02] transition-all duration-200 cursor-default shadow-sm`}
                        >
                          {skillLabels[skill] || formatSkillLabel(skill)}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600">No skills added yet.</p>
                  )}

                  {/* Enhanced Specialties */}
                  {helper.specialties?.length > 0 && (
                    <div className="mt-7 pt-6 border-t border-gray-200">
                      <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center shadow-md">
                          <Star className="w-4 h-4 text-white fill-white" />
                        </div>
                        Specialties
                      </h3>
                      <div className="flex flex-wrap gap-2.5">
                        {helper.specialties.map((specialty, idx) => (
                          <span
                            key={idx}
                            className="px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-800 border-2 border-blue-200/50 hover:border-blue-300 hover:shadow-md transition-all duration-200"
                          >
                            {specialty}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Enhanced Portfolio */}
            {helper.portfolio_items && helper.portfolio_items.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.6 }}
              >
                <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300 bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-7">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-md">
                        <ImageIcon className="w-6 h-6 text-white" />
                      </div>
                      <h2 className="text-2xl font-bold text-gray-900">
                        Portfolio / Examples of Work
                      </h2>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {helper.portfolio_items.map((item, idx) => (
                        <div
                          key={idx}
                          className="group relative aspect-video rounded-2xl overflow-hidden bg-gray-100 border-2 border-gray-200 hover:border-blue-400 transition-all duration-300 hover:shadow-xl hover:scale-[1.02] cursor-pointer"
                        >
                          {item.type === "image" ? (
                            <img
                              src={item.url}
                              alt={item.caption || `Portfolio item ${idx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                          ) : (
                            <div className="relative w-full h-full">
                              <video
                                src={item.url}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                controls={false}
                              />
                              <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/20 transition-colors">
                                <div className="w-14 h-14 bg-white/95 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                  <PlayCircle className="w-8 h-8 text-gray-900" />
                                </div>
                              </div>
                            </div>
                          )}
                          {item.caption && (
                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/85 via-black/60 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                              <p className="text-white text-sm font-semibold">
                                {item.caption}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Enhanced Certifications */}
            {helper.certifications && helper.certifications.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
              >
                <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300 bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-7">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-md">
                        <Award className="w-6 h-6 text-white" />
                      </div>
                      <h2 className="text-2xl font-bold text-gray-900">
                        Certifications
                      </h2>
                    </div>
                    <div className="space-y-4">
                      {helper.certifications.map((cert, idx) => (
                        <div
                          key={idx}
                          className="group flex items-start justify-between p-5 bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 rounded-2xl border-2 border-purple-200/50 hover:border-purple-300 hover:shadow-lg transition-all duration-300"
                        >
                          <div className="flex items-start gap-4 flex-1">
                            <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md group-hover:scale-110 transition-transform">
                              <Award className="w-7 h-7 text-white" />
                            </div>
                            <div className="flex-1">
                              <h3 className="font-bold text-gray-900 text-lg mb-1">
                                {cert.name}
                              </h3>
                              <p className="text-sm text-gray-700 font-medium">
                                {cert.issuer}
                              </p>
                              {cert.year && (
                                <p className="text-xs text-gray-600 mt-2 flex items-center gap-1.5">
                                  <CalendarIcon className="w-3.5 h-3.5" />
                                  Obtained: {cert.year}
                                </p>
                              )}
                            </div>
                          </div>
                          {cert.credential_url && (
                            <a
                              href={cert.credential_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-semibold px-4 py-2 rounded-lg hover:bg-white/50 transition-colors ml-2"
                            >
                              Verify
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Skill Endorsements */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <SkillEndorsements helperEmail={helper?.user_email} />
            </motion.div>

            {/* Enhanced Reviews */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.6 }}
            >
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center shadow-md">
                      <Star className="w-6 h-6 text-white fill-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">
                        Customer Reviews
                      </h2>
                      <p className="text-gray-600 text-sm mt-1">
                        See what customers are saying about this helper
                      </p>
                    </div>
                  </div>
                  {isCustomerLoggedIn && !isOwnProfile && (
                    <>
                      {hasUserReviewed ? (
                        <Button
                          disabled
                          className="bg-gray-400 text-white cursor-not-allowed"
                          title="You have already reviewed this helper"
                        >
                          <Star className="w-4 h-4 mr-2" />
                          Review Submitted
                        </Button>
                      ) : (
                        <Button
                          onClick={() => setShowReviewModal(true)}
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          <Star className="w-4 h-4 mr-2" />
                          Write a Review
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
              <ReviewsList
                helperId={helperId || null}
                helperEmail={helper?.user_email || helper?.email || null}
              />
            </motion.div>

            {/* Completed Deals */}
            {completedDeals?.data?.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45, duration: 0.6 }}
              >
                <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300 bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-7">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-md">
                        <Handshake className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-gray-900">
                          Completed Deals
                        </h2>
                        <p className="text-sm text-gray-500">
                          {completedDeals.data.length} deal{completedDeals.data.length !== 1 ? "s" : ""} successfully completed
                        </p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {completedDeals.data.slice(0, 5).map((deal) => (
                        <div
                          key={deal.id}
                          className="p-4 bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl border border-emerald-200/50"
                        >
                          <p className="text-sm font-medium text-gray-900 line-clamp-2 mb-2">
                            {deal.description}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-gray-600">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {deal.negotiated_hours || deal.estimated_hours}h
                            </span>
                            <span className="flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              Completed {deal.completed_at && new Date(deal.completed_at).toLocaleDateString()}
                            </span>
                            {deal.customer?.name && (
                              <span className="text-gray-500">
                                by {deal.customer.name}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Testimonials */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <TestimonialsSection helperId={helperId} />
            </motion.div>

            {/* Enhanced Trust Signals */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-0 shadow-md hover:shadow-lg transition-all duration-300 hover:scale-[1.02] bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                      <Shield className="w-7 h-7 text-white" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-lg">
                        Verified Helper
                      </p>
                      <p className="text-sm text-gray-600 font-medium">
                        Background checked
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-0 shadow-md hover:shadow-lg transition-all duration-300 hover:scale-[1.02] bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                      <CheckCircle2 className="w-7 h-7 text-white" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-lg">
                        {(() => {
                          const formatted = formatSessionsCount(
                            helper.total_sessions
                          );
                          const count = helper.total_sessions || 0;
                          // For 0-9: no "+", for 10+: add "+" (or it's already in formatted value)
                          if (count <= 9) {
                            return `${formatted} Sessions`;
                          }
                          // For 10+, formatted value already has "+" or we add it
                          return formatted.includes("+")
                            ? `${formatted} Sessions`
                            : `${formatted}+ Sessions`;
                        })()}
                      </p>
                      <p className="text-sm text-gray-600 font-medium">
                        Completed successfully
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-0 shadow-md hover:shadow-lg transition-all duration-300 hover:scale-[1.02] bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center shadow-lg shadow-yellow-500/20">
                      <Star className="w-7 h-7 text-white fill-white" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-lg">
                        Top Rated
                      </p>
                      <p className="text-sm text-gray-600 font-medium">
                        {helper.average_rating?.toFixed(1) || "5.0"} average
                        rating
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          </div>

          {/* Enhanced Booking Sidebar */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25, duration: 0.6 }}
              className="sticky top-24"
            >
              {isOwnProfile ? (
                <AvailabilityManager
                  helper={helper}
                  onUpdate={handleUpdateAvailability}
                />
              ) : (
                <Card className="shadow-lg border border-gray-200 bg-white">
                  <CardContent className="p-6">
                    {/* Pricing Section */}
                    <div className="mb-6">
                      <div className="flex items-baseline justify-between mb-3">
                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-3xl font-bold text-gray-900">
                              ${price60}
                            </span>
                            <span className="text-sm text-gray-500">
                              / 60 min
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">
                            30 min: ${price30}
                          </p>
                        </div>
                        {helper.is_available && (
                          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-md text-xs font-semibold border border-emerald-200">
                            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
                            Available
                          </div>
                        )}
                      </div>
                    </div>

                    {walletBalanceCents !== null && (
                      <div className="mb-4 p-3 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-sm font-semibold">
                        Wallet balance: ${(walletBalanceCents / 100).toFixed(2)}
                      </div>
                    )}

                    {/* Session Duration */}
                    <div className="mb-6">
                      <label className="block text-sm font-semibold text-gray-900 mb-3">
                        Session Length
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => setSelectedDuration(30)}
                          className={`p-4 rounded-xl border-2 transition-all ${
                            selectedDuration === 30
                              ? "border-blue-600 bg-blue-600 text-white shadow-md"
                              : "border-gray-200 hover:border-gray-300 bg-white text-gray-900"
                          }`}
                        >
                          <p className="font-bold text-lg mb-1">30 min</p>
                          <p
                            className={`text-sm font-medium ${
                              selectedDuration === 30
                                ? "text-blue-100"
                                : "text-gray-600"
                            }`}
                          >
                            ${price30}
                          </p>
                        </button>
                        <button
                          onClick={() => setSelectedDuration(60)}
                          className={`p-4 rounded-xl border-2 transition-all ${
                            selectedDuration === 60
                              ? "border-blue-600 bg-blue-600 text-white shadow-md"
                              : "border-gray-200 hover:border-gray-300 bg-white text-gray-900"
                          }`}
                        >
                          <p className="font-bold text-lg mb-1">60 min</p>
                          <p
                            className={`text-sm font-medium ${
                              selectedDuration === 60
                                ? "text-blue-100"
                                : "text-gray-600"
                            }`}
                          >
                            ${price60}
                          </p>
                        </button>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-3 mb-4">
                      <Button
                        onClick={handleBookNow}
                        disabled={isBooking}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-6 text-base font-semibold rounded-xl shadow-md hover:shadow-lg transition-all"
                      >
                        {isBooking ? (
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Booking...
                          </div>
                        ) : (
                          <>
                            <Video className="w-5 h-5 mr-2" />
                            Book Now - $
                            {selectedDuration === 30 ? price30 : price60}
                          </>
                        )}
                      </Button>

                      <Button
                        onClick={handleSendMessage}
                        variant="outline"
                        className="w-full border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 py-6 text-base font-semibold rounded-xl transition-all"
                      >
                        <MessageSquare className="w-5 h-5 mr-2" />
                        Send Message
                      </Button>

                      <Button
                        onClick={() => {
                          if (!isCustomerLoggedIn) {
                            const currentUrl = window.location.pathname + window.location.search;
                            navigate(
                              createPageUrl("UserSignup") +
                                `?returnUrl=${encodeURIComponent(currentUrl)}`
                            );
                          } else {
                            setShowDealModal(true);
                          }
                        }}
                        variant="outline"
                        disabled={hasExistingActiveDeal}
                        className={`w-full border-2 py-6 text-base font-semibold rounded-xl transition-all ${
                          hasExistingActiveDeal
                            ? "border-gray-200 text-gray-400 cursor-not-allowed"
                            : "border-emerald-300 hover:border-emerald-400 hover:bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        <Handshake className="w-5 h-5 mr-2" />
                        {hasExistingActiveDeal ? "Deal Already Active" : "Make A Deal"}
                      </Button>
                    </div>

                    <div className="mb-5 p-3 bg-gray-50 rounded-lg border border-gray-200">
                      <p className="text-center text-xs text-gray-600 flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Secure checkout with wallet balance or card
                      </p>
                    </div>

                    {/* Schedule for Later */}
                    {/* <div className="pt-5 border-t border-gray-200">
                      <div className="flex items-center justify-center gap-2 mb-4">
                        <Clock className="w-4 h-4 text-gray-500" />
                        <p className="text-sm font-semibold text-gray-700">
                          Schedule for later
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                        <Calendar
                          mode="single"
                          selected={selectedDate}
                          onSelect={setSelectedDate}
                          disabled={(date) => date < new Date()}
                          className="rounded-lg mx-auto"
                        />
                      </div>

                      {selectedDate && (
                        <div className="mt-4">
                          <label className="block text-sm font-semibold text-gray-900 mb-3">
                            {availableTimesForSelectedDate.length > 0
                              ? "Available times"
                              : "Select a time"}
                          </label>
                          {availableTimesForSelectedDate.length > 0 ? (
                            <div className="grid grid-cols-3 gap-2">
                              {availableTimesForSelectedDate.map((time) => (
                                <button
                                  key={time}
                                  onClick={() => setSelectedTime(time)}
                                  className={`py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                                    selectedTime === time
                                      ? "bg-blue-600 text-white shadow-md"
                                      : "bg-gray-100 border border-gray-200 hover:bg-gray-200 text-gray-700"
                                  }`}
                                >
                                  {time}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-4 bg-gray-50 rounded-lg border border-gray-200">
                              <p className="text-sm text-gray-600">
                                No available times for this date
                              </p>
                            </div>
                          )}

                          {selectedTime && (
                            <Button
                              onClick={handleSchedule}
                              disabled={isBooking || checkoutMutation.isPending}
                              className="w-full mt-4 bg-gray-900 hover:bg-gray-800 text-white py-5 rounded-xl font-semibold shadow-md transition-all"
                            >
                              {isBooking || checkoutMutation.isPending ? (
                                <div className="flex items-center justify-center gap-2">
                                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                  Scheduling...
                                </div>
                              ) : (
                                <>
                                  <CalendarIcon className="w-5 h-5 mr-2" />
                                  Schedule Session
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      )}
                    </div> */}
                  </CardContent>
                </Card>
              )}
            </motion.div>
          </div>
        </div>
        {showLinkModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center px-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-4 border border-gray-100">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-blue-600">
                    Video call link ready
                  </p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    Share this link with your helper
                  </h3>
                  <p className="text-sm text-gray-600 mt-2">
                    Request ID: {generatedRequestId ?? "—"}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    We generate a link after payment. Copy and share it with
                    your helper, or open it directly below.
                  </p>
                </div>
                <button
                  onClick={() => setShowLinkModal(false)}
                  className="text-gray-500 hover:text-gray-700 transition-colors"
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-800">
                  Jitsi video call link
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    readOnly
                    value={generatedLink}
                    placeholder={
                      linkLoading ? "Generating link..." : "No link yet"
                    }
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-3 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <Button
                    onClick={handleCopyLink}
                    disabled={!generatedLink}
                    className="whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
                  >
                    Copy link
                  </Button>
                </div>
                <p className="text-xs text-gray-500">
                  {linkLoading && !generatedLink
                    ? "Waiting for payment confirmation…"
                    : "Helper can also join from their dashboard; this link matches the same room."}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setShowLinkModal(false)}
                  className="w-full sm:w-auto"
                >
                  Close
                </Button>
                <Button
                  onClick={() => window.open(generatedLink, "_blank")}
                  disabled={!generatedLink}
                  className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60"
                >
                  {linkLoading && !generatedLink
                    ? "Waiting..."
                    : "Open call now"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Review Submission Modal */}
        {isCustomerLoggedIn && !isOwnProfile && (
          <ReviewSubmissionModal
            isOpen={showReviewModal}
            onClose={() => setShowReviewModal(false)}
            helperId={helperId}
            helperEmail={helper?.user_email || helper?.email}
          />
        )}
      </div>

      {/* Create Deal Modal */}
      {isCustomerLoggedIn && !isOwnProfile && (
        <CreateDealModal
          isOpen={showDealModal}
          onClose={() => setShowDealModal(false)}
          onSubmit={handleMakeDeal}
          isLoading={isDealLoading}
          helperName={helper?.display_name}
        />
      )}

      {/* Banner full-screen preview */}
      {helper.banner_image_url && (
        <Dialog open={showBannerModal} onOpenChange={setShowBannerModal}>
          <DialogContent className="max-w-4xl w-full p-0 overflow-hidden rounded-2xl">
            <DialogHeader className="px-4 pt-4 pb-2">
              <DialogTitle className="text-base sm:text-lg">
                {helper.display_name}&apos;s banner
              </DialogTitle>
            </DialogHeader>
            <div className="px-4 pb-4">
              <div className="rounded-xl overflow-hidden border border-gray-200 bg-black">
                <img
                  src={helper.banner_image_url}
                  alt={`${helper.display_name}'s banner (full size)`}
                  className="w-full max-h-[70vh] object-contain bg-black"
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
