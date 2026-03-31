import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl, formatSessionsCount, getHelperIdentifierFromStorage } from "@/utils";
import { fetchHelperProfile, updateHelperAvailability } from "@/api/helpersApi";
import {
  fetchHelpRequests,
  connectHelperToRequest,
  getUnviewedCustomRequestsCount,
} from "@/api/helpRequestsApi";
import { getConversations, getUnreadCount, sendMessage } from "@/api/messagesApi";
import { getUserProfile } from "@/api/userApi";
import { getHelperReviews } from "@/api/reviewsApi";
import { fetchWallet } from "@/api/paymentsApi";
import { getMyDeals } from "@/api/dealsApi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSocket } from "@/lib/SocketContext";
import {
  Clock,
  CheckCircle2,
  DollarSign,
  Star,
  Video,
  MessageSquare,
  Monitor,
  Calendar,
  TrendingUp,
  Smartphone,
  Mail,
  Zap,
  Heart,
  Edit,
  Award,
  Inbox,
  ArrowRight,
  Wallet,
  ClipboardList,
  Activity,
  ChevronRight,
  Circle,
  Settings,
  UserCircle,
  Send,
  FileText,
  Loader2,
  Eye,
  Handshake,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import HelperBoostDialog from "@/components/helper/HelperBoostDialog";

const categoryIcons = {
  iphone: Smartphone,
  android: Smartphone,
  windows: Monitor,
  mac: Monitor,
  gmail: Mail,
  zoom: Video,
  printer: Monitor,
  wifi: Monitor,
  other: Monitor,
};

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

function getTimeAgo(dateStr) {
  if (!dateStr) return "";
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getInitials(name) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function getPrimaryCategory(request) {
  if (request.category) return request.category;
  if (Array.isArray(request.categories) && request.categories.length > 0)
    return request.categories[0];
  return "other";
}

function getRequestPrice(request) {
  if (request.price_cents) return (request.price_cents / 100).toFixed(0);
  if (request.price) return String(request.price);
  return "0";
}

function getRequestDuration(request) {
  return request.duration_minutes || request.session_duration || 0;
}

export default function HelperDashboard() {
  const [showBoostDialog, setShowBoostDialog] = useState(false);
  const [showAvailabilityConfirm, setShowAvailabilityConfirm] = useState(false);
  const [pendingAvailability, setPendingAvailability] = useState(null);
  const prevAvailabilityRef = useRef(true);

  const [showProposalDialog, setShowProposalDialog] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [proposalMessage, setProposalMessage] = useState("");
  const [isSendingProposal, setIsSendingProposal] = useState(null);

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const helperEmail = getHelperIdentifierFromStorage() || "";
  const { socket } = useSocket();

  // ─── Queries ──────────────────────────────────────────────

  const { data: helperProfile, isLoading: isProfileLoading } = useQuery({
    queryKey: ["helper-profile", helperEmail],
    queryFn: () =>
      fetchHelperProfile(
        helperEmail.includes("@")
          ? { email: helperEmail }
          : { mobile: helperEmail }
      ),
    enabled: !!helperEmail,
  });

  const { data: pendingRequests = [] } = useQuery({
    queryKey: ["pending-requests"],
    queryFn: async () => (await fetchHelpRequests({ status: "open" })) || [],
    enabled: !!helperEmail,
    refetchInterval: 30000,
  });

  const { data: myRequests = [] } = useQuery({
    queryKey: ["my-helper-requests", helperEmail],
    queryFn: async () =>
      (await fetchHelpRequests({ helper_email: helperEmail })) || [],
    enabled: !!helperEmail,
    refetchInterval: 30000,
  });

  const { data: conversationsData } = useQuery({
    queryKey: ["helper-conversations"],
    queryFn: getConversations,
    enabled: !!helperEmail,
    refetchInterval: 30000,
  });

  const { data: unreadData } = useQuery({
    queryKey: ["helper-unread-count"],
    queryFn: getUnreadCount,
    enabled: !!helperEmail,
    refetchInterval: 30000,
  });

  const { data: reviewsData } = useQuery({
    queryKey: ["helper-reviews", helperEmail],
    queryFn: () =>
      getHelperReviews({
        helper_id: helperProfile?.id,
        helper_email: helperEmail,
      }),
    enabled: !!helperEmail,
  });

  const { data: walletData } = useQuery({
    queryKey: ["wallet", helperEmail],
    queryFn: () => fetchWallet(null, helperEmail),
    enabled: !!helperEmail,
  });

  const { data: customRequestsCount = 0 } = useQuery({
    queryKey: ["custom-help-requests-count"],
    queryFn: async () => {
      const response = await getUnviewedCustomRequestsCount();
      return response?.count || 0;
    },
    enabled: !!helperEmail,
    refetchInterval: 30000,
  });

  const { data: currentHelperUser } = useQuery({
    queryKey: ["helper-user", helperEmail],
    queryFn: () => getUserProfile(helperEmail),
    enabled: !!helperEmail,
  });

  const { data: dealsData } = useQuery({
    queryKey: ["helper-deals"],
    queryFn: () => getMyDeals(),
    enabled: !!helperEmail,
    refetchInterval: 30000,
  });

  // ─── Proposal helpers ──────────────────────────────────────

  const hasHelperResponded = (requestId) => {
    return conversations.some((conv) => conv.help_request?.id === requestId);
  };

  const handleOpenProposal = (request) => {
    setSelectedRequest(request);
    setProposalMessage(
      `Hi! I saw your request about "${
        request.title || "your issue"
      }" and I'd like to help you. I have experience with this type of issue and can assist you. Let's discuss how I can help!`
    );
    setShowProposalDialog(true);
  };

  const handleSendProposal = async () => {
    if (!selectedRequest || !proposalMessage.trim()) {
      toast.error("Please enter a proposal message");
      return;
    }
    if (!currentHelperUser) {
      toast.error("Unable to send proposal. Please try again.");
      return;
    }
    setIsSendingProposal(selectedRequest.id);
    try {
      await connectHelperToRequest(selectedRequest.id, helperEmail);

      const customerUser = await getUserProfile(selectedRequest.user_email);
      if (!customerUser) {
        toast.error("Customer not found");
        setIsSendingProposal(null);
        setShowProposalDialog(false);
        return;
      }

      const proposalPayload = {
        kind: "proposal",
        text: proposalMessage.trim(),
        help_request_id: selectedRequest.id,
        budget_cents:
          typeof selectedRequest.price_cents === "number"
            ? selectedRequest.price_cents
            : undefined,
        duration_minutes:
          typeof selectedRequest.duration_minutes === "number"
            ? selectedRequest.duration_minutes
            : undefined,
      };

      await sendMessage({
        receiver_id: customerUser.id,
        message: JSON.stringify(proposalPayload),
        message_type: "system",
        help_request_id: selectedRequest.id,
      });

      queryClient.invalidateQueries({ queryKey: ["helper-conversations"] });
      queryClient.invalidateQueries({ queryKey: ["pending-requests"] });

      await new Promise((resolve) => setTimeout(resolve, 600));

      setShowProposalDialog(false);
      setProposalMessage("");
      setSelectedRequest(null);
      setIsSendingProposal(null);
      toast.success("Proposal sent! Redirecting to messages...");

      setTimeout(() => {
        navigate(
          createPageUrl("HelperMessages") +
            `?customerEmail=${selectedRequest.user_email}&helpRequestId=${selectedRequest.id}`
        );
      }, 300);
    } catch (error) {
      console.error("Error sending proposal:", error);
      toast.error(error.message || "Failed to send proposal. Please try again.");
      setIsSendingProposal(null);
    }
  };

  // ─── Mutations ────────────────────────────────────────────

  const availabilityMutation = useMutation({
    mutationFn: (next) =>
      updateHelperAvailability({
        user_id: helperProfile?.user_id,
        email: helperEmail.includes("@") ? helperEmail : undefined,
        is_available: next,
      }),
    onSuccess: (data) => {
      toast.success(
        `You are now ${data?.is_available ? "available" : "offline"}`
      );
      queryClient.invalidateQueries({ queryKey: ["helper-profile"] });
      setShowAvailabilityConfirm(false);
      setPendingAvailability(null);
    },
    onError: () => {
      toast.error("Failed to update availability");
      setShowAvailabilityConfirm(false);
      setPendingAvailability(null);
    },
  });

  // ─── Boost topup handling ─────────────────────────────────

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("topup") === "success") {
      toast.success("Funds added successfully!");
      queryClient.invalidateQueries({ queryKey: ["wallet"] });
      queryClient.invalidateQueries({ queryKey: ["helper-profile"] });
      const pending = sessionStorage.getItem("pending_boost_hours");
      if (pending) {
        sessionStorage.removeItem("pending_boost_hours");
        setShowBoostDialog(true);
      }
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [queryClient]);

  // ─── Socket real-time updates ─────────────────────────────

  useEffect(() => {
    if (!socket) return;

    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ["helper-conversations"] });
      queryClient.invalidateQueries({ queryKey: ["helper-unread-count"] });
    };
    const refreshRequests = () => {
      queryClient.invalidateQueries({ queryKey: ["pending-requests"] });
      queryClient.invalidateQueries({ queryKey: ["my-helper-requests"] });
      queryClient.invalidateQueries({
        queryKey: ["custom-help-requests-count"],
      });
    };

    socket.on("new_message", refresh);
    socket.on("new_message_notification", refresh);
    socket.on("messages_read", refresh);
    socket.on("new_custom_request", refreshRequests);
    socket.on("custom_request_closed", refreshRequests);
    socket.on("custom_request_reopened", refreshRequests);

    const refreshDeals = () => {
      queryClient.invalidateQueries({ queryKey: ["helper-deals"] });
      // `week_earnings` is computed in the backend from completed sessions/deals,
      // so we need to refresh the helper profile whenever deal state changes.
      queryClient.invalidateQueries({
        queryKey: ["helper-profile", helperEmail],
      });
    };
    socket.on("new_deal", refreshDeals);
    socket.on("deal_updated", refreshDeals);

    return () => {
      socket.off("new_message", refresh);
      socket.off("new_message_notification", refresh);
      socket.off("messages_read", refresh);
      socket.off("new_custom_request", refreshRequests);
      socket.off("custom_request_closed", refreshRequests);
      socket.off("custom_request_reopened", refreshRequests);
      socket.off("new_deal", refreshDeals);
      socket.off("deal_updated", refreshDeals);
    };
  }, [socket, queryClient, helperEmail]);

  // ─── Computed values ──────────────────────────────────────

  const isAvailable = helperProfile?.is_available ?? true;

  const activeSessions = useMemo(
    () =>
      myRequests.filter((r) => ["matched", "in_progress"].includes(r.status)),
    [myRequests]
  );
  const visiblePendingRequests = pendingRequests;

  const now = new Date();

  const thisWeekEarnings = helperProfile?.week_earnings ?? 0;
  const thisMonthSessions = helperProfile?.month_sessions ?? 0;
  const totalEarnings = helperProfile?.total_earnings ?? 0;
  const totalReviews = helperProfile?.total_reviews ?? 0;

  const walletBalance = walletData?.wallet?.balance_cents
    ? (walletData.wallet.balance_cents / 100).toFixed(2)
    : "0.00";

  const allDeals = Array.isArray(dealsData?.data) ? dealsData.data : [];
  const activeDeals = allDeals.filter((d) =>
    ["pending", "negotiating", "active", "customer_completed", "helper_completed"].includes(d.status)
  );
  const totalDealsCount = allDeals.length;
  const activeDealsCount = activeDeals.length;
  const pendingDealsCount = allDeals.filter((d) =>
    ["pending", "negotiating"].includes(d.status)
  ).length;
  const completedDealsCount = allDeals.filter((d) =>
    ["customer_completed", "helper_completed", "closed"].includes(d.status)
  ).length;
  const declinedDealsCount = allDeals.filter((d) => d.status === "declined").length;
  const recentDeals = allDeals.slice(0, 3);

  const conversations = Array.isArray(conversationsData?.data)
    ? conversationsData.data
    : [];
  const unreadCount = unreadData?.data?.count || 0;
  const reviews = Array.isArray(reviewsData) ? reviewsData : [];

  const isBoosted =
    helperProfile?.boosted_until &&
    new Date(helperProfile.boosted_until).getTime() > now.getTime();
  const boostTimeRemaining = isBoosted
    ? Math.ceil(
        (new Date(helperProfile.boosted_until).getTime() - now.getTime()) /
          (1000 * 60 * 60)
      )
    : 0;

  const profileStrength = useMemo(() => {
    if (!helperProfile) return { percentage: 0, items: [] };
    const items = [
      {
        label: "Assessment completed",
        done: !!helperProfile.assessment_completed,
      },
      {
        label: "Bio & skills",
        done: !!(helperProfile.bio && helperProfile.skills?.length),
      },
      { label: "Profile picture", done: !!helperProfile.profile_picture_url },
      {
        label: "Communication prefs",
        done: !!(
          helperProfile.communication_style?.length &&
          helperProfile.preferred_user_types?.length
        ),
      },
    ];
    const done = items.filter((i) => i.done).length;
    return { percentage: Math.round((done / items.length) * 100), items };
  }, [helperProfile]);

  const helperBadges = useMemo(() => {
    if (!helperProfile) return [];
    const b = [];
    const traits = helperProfile.traits || {};
    if (helperProfile.senior_friendly)
      b.push({
        label: "Senior-Friendly",
        color: "bg-blue-100 text-blue-700",
        icon: Heart,
      });
    if (traits.patience >= 4)
      b.push({
        label: "Patient Guide",
        color: "bg-purple-100 text-purple-700",
        icon: Heart,
      });
    if (traits.friendliness >= 4)
      b.push({
        label: "Friendly Helper",
        color: "bg-pink-100 text-pink-700",
        icon: Heart,
      });
    if (helperProfile.badges?.includes("top_rated_helper"))
      b.push({
        label: "Top Rated",
        color: "bg-amber-100 text-amber-700",
        icon: Award,
      });
    if (helperProfile.badges?.includes("pro_helper"))
      b.push({
        label: "Pro Helper",
        color: "bg-emerald-100 text-emerald-700",
        icon: Award,
      });
    return b;
  }, [helperProfile]);

  const firstName = helperProfile?.display_name?.split(" ")[0] || "Helper";
  
  // Check if helper is newly registered
  const [isNewHelper, setIsNewHelper] = React.useState(false);
  React.useEffect(() => {
    const newHelperFlag = sessionStorage.getItem("isNewHelper");
    if (newHelperFlag === "true") {
      setIsNewHelper(true);
      // Clear the flag after using it
      sessionStorage.removeItem("isNewHelper");
    }
  }, []);

  // ─── Render ───────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 space-y-6">
        {/* ── Section 1: Welcome + Status Bar ──────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-start justify-between gap-4"
        >
          <div className="space-y-2">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              {isNewHelper ? 'Welcome' : 'Welcome back'}, {firstName}
            </h1>
            <p className="text-gray-500 text-sm md:text-base">
              Here's your dashboard overview for today
            </p>
            {helperBadges.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {helperBadges.map((badge, idx) => {
                  const Icon = badge.icon;
                  return (
                    <Badge
                      key={idx}
                      className={`${badge.color} text-xs px-2 py-0.5`}
                    >
                      <Icon className="w-3 h-3 mr-1" />
                      {badge.label}
                    </Badge>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            {isBoosted && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-400 to-orange-500 rounded-full text-white text-xs font-semibold shadow-sm">
                <Zap className="w-3.5 h-3.5" />
                Boosted: {boostTimeRemaining}h left
              </div>
            )}
            <button
              onClick={() => {
                prevAvailabilityRef.current = isAvailable;
                setPendingAvailability(!isAvailable);
                setShowAvailabilityConfirm(true);
              }}
              disabled={availabilityMutation.isPending || isProfileLoading}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border-2 transition-all font-medium text-sm ${
                isAvailable
                  ? "bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100"
                  : "bg-gray-100 border-gray-300 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <div
                className={`w-2.5 h-2.5 rounded-full ${
                  isAvailable ? "bg-emerald-500 animate-pulse" : "bg-gray-400"
                }`}
              />
              {isAvailable ? "Available" : "Offline"}
              <Switch
                checked={isAvailable}
                disabled={availabilityMutation.isPending || isProfileLoading}
                className="pointer-events-none ml-1"
                tabIndex={-1}
              />
            </button>
          </div>
        </motion.div>

        {/* ── Section 2: Quick Stats ───────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Active Sessions",
              value: activeSessions.length,
              sub: `${visiblePendingRequests.length} pending`,
              icon: Activity,
              gradient: "from-blue-500 to-blue-600",
              accent: "blue",
              link: createPageUrl("HelperRequests"),
            },
            {
              label: "Total Sessions",
              value: formatSessionsCount(helperProfile?.total_sessions),
              sub: `${thisMonthSessions} this month`,
              icon: CheckCircle2,
              gradient: "from-emerald-500 to-emerald-600",
              accent: "emerald",
            },
            {
              label: "Rating",
              value: helperProfile?.average_rating?.toFixed(1) || "5.0",
              sub: `${totalReviews} reviews`,
              icon: Star,
              gradient: "from-amber-500 to-orange-500",
              accent: "amber",
              isRating: true,
            },
            {
              label: "Earnings",
              value: `$${totalEarnings.toFixed(0)}`,
              sub: `$${thisWeekEarnings.toFixed(0)} this week`,
              icon: DollarSign,
              gradient: "from-purple-500 to-pink-500",
              accent: "purple",
              link: createPageUrl("PayoutSettings"),
            },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08 }}
            >
              <MaybeLink to={stat.link}>
                <Card className="bg-white border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 group overflow-hidden h-full">
                  <CardContent className="p-4 md:p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div
                        className={`w-10 h-10 md:w-11 md:h-11 bg-gradient-to-br ${stat.gradient} rounded-xl flex items-center justify-center shadow group-hover:scale-105 transition-transform`}
                      >
                        <stat.icon className="w-5 h-5 md:w-5.5 md:h-5.5 text-white" />
                      </div>
                      {stat.isRating && (
                        <div className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                s <=
                                Math.round(helperProfile?.average_rating || 5)
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-gray-200"
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                      {stat.label}
                    </p>
                    <p className="text-2xl md:text-3xl font-bold text-gray-900">
                      {stat.value}
                    </p>
                    <p
                      className={`text-xs text-${stat.accent}-600 font-medium mt-1`}
                    >
                      {stat.sub}
                    </p>
                  </CardContent>
                </Card>
              </MaybeLink>
            </motion.div>
          ))}
        </div>

        {/* ── Section 4: Work Center (Requests + Messages) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left Column: Incoming Requests */}
          <div className="lg:col-span-3 space-y-6">
            {/* Open Help Requests */}
            <Card className="bg-white border border-gray-200 shadow-sm">
              <CardContent className="p-0">
                <div className="flex items-center justify-between p-4 md:p-5 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Inbox className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 text-sm">
                        Open Help Requests
                      </h3>
                      <p className="text-xs text-gray-500">
                        {visiblePendingRequests.length} available
                      </p>
                    </div>
                  </div>
                  <Link
                    to={createPageUrl("HelperRequests")}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                  >
                    View all <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                <div
                  className="divide-y divide-gray-50 max-h-[600px] overflow-y-auto overscroll-contain"
                  style={{ scrollbarGutter: "stable" }}
                >
                  {visiblePendingRequests.length === 0 ? (
                    <div className="p-8 text-center">
                      <div className="w-12 h-12 bg-gray-100 rounded-full mx-auto mb-3 flex items-center justify-center">
                        <Inbox className="w-6 h-6 text-gray-400" />
                      </div>
                      <p className="text-sm font-medium text-gray-700">
                        No open requests
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        New requests will appear here when customers need help
                      </p>
                    </div>
                  ) : (
                    visiblePendingRequests.map((request) => {
                      const cat = getPrimaryCategory(request);
                      const CatIcon = categoryIcons[cat] || Monitor;
                      const duration = getRequestDuration(request);
                      const price = getRequestPrice(request);
                      const responded = hasHelperResponded(request.id);
                      return (
                        <motion.div
                          key={request.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0, x: -20 }}
                          className="p-4 hover:bg-gray-50/50 transition-colors"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                              <CatIcon className="w-5 h-5 text-blue-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-medium text-gray-900 text-sm truncate">
                                    {request.title || categoryNames[cat] || "Help Request"}
                                  </p>
                                  <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">
                                    {request.description}
                                  </p>
                                </div>
                                <Badge className="bg-blue-50 text-blue-700 text-[10px] px-1.5 py-0 flex-shrink-0">
                                  {categoryNames[cat]?.split(" ")[0] || cat}
                                </Badge>
                              </div>
                              <div className="flex items-center justify-between mt-2">
                                <div className="flex items-center gap-3 text-xs text-gray-500">
                                  {duration > 0 && (
                                    <span className="flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      {duration} min
                                    </span>
                                  )}
                                  {Number(price) > 0 && (
                                    <span className="flex items-center gap-1">
                                      <DollarSign className="w-3 h-3" />${price}
                                    </span>
                                  )}
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {getTimeAgo(request.createdAt)}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {responded ? (
                                    <Button
                                      size="sm"
                                      className="h-7 px-3 text-xs bg-emerald-600 hover:bg-emerald-700"
                                      onClick={() =>
                                        navigate(
                                          createPageUrl("HelperMessages") +
                                            `?customerEmail=${request.user_email}&helpRequestId=${request.id}`
                                        )
                                      }
                                    >
                                      <MessageSquare className="w-3.5 h-3.5 mr-1" />
                                      View Chat
                                    </Button>
                                  ) : (
                                    <>
                                      <Link
                                        to={createPageUrl("HelperCustomRequests")}
                                        className="inline-flex items-center h-7 px-2.5 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
                                      >
                                        <Eye className="w-3.5 h-3.5 mr-1" />
                                        View
                                      </Link>
                                      <Button
                                        size="sm"
                                        className="h-7 px-3 text-xs bg-blue-600 hover:bg-blue-700"
                                        onClick={() => handleOpenProposal(request)}
                                        disabled={isSendingProposal === request.id}
                                      >
                                        {isSendingProposal === request.id ? (
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                          <>
                                            <Send className="w-3.5 h-3.5 mr-1" />
                                            Send Proposal
                                          </>
                                        )}
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Deals + Custom Help Requests: side-by-side to reduce whitespace */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Active Deals */}
            <Card className="bg-white border border-gray-200 shadow-sm flex flex-col min-h-0">
              <CardContent className="p-0 flex flex-col min-h-0">
                <div className="flex items-center justify-between p-3.5 border-b border-gray-100 flex-shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                      <Handshake className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 text-sm">
                        Deals
                      </h3>
                      <p className="text-[11px] text-gray-500">
                        Total {totalDealsCount} · Active {activeDealsCount} · Pending {pendingDealsCount} · Completed {completedDealsCount} · Declined {declinedDealsCount}
                      </p>
                    </div>
                  </div>
                  {totalDealsCount > 0 && (
                    <Link
                      to={createPageUrl("HelperMessages")}
                      className="text-xs text-emerald-600 hover:text-emerald-700 font-medium"
                    >
                      Messages
                    </Link>
                  )}
                </div>

                <div className={`divide-y divide-gray-50 overflow-y-auto flex-1 min-h-0 ${recentDeals.length > 0 ? "max-h-[280px]" : ""}`} style={{ scrollbarGutter: "stable" }}>
                  {recentDeals.length === 0 ? (
                    <div className="py-4 px-4 text-center">
                      <Handshake className="w-6 h-6 text-gray-300 mx-auto mb-1.5" />
                      <p className="text-xs text-gray-500">No deals yet</p>
                    </div>
                  ) : (
                    recentDeals.map((deal) => {
                      const otherUser = deal.customer_id === currentHelperUser?.id ? deal.helper : deal.customer;
                      const statusColors = {
                        pending: "bg-yellow-100 text-yellow-800",
                        negotiating: "bg-amber-100 text-amber-800",
                        active: "bg-emerald-100 text-emerald-800",
                        customer_completed: "bg-blue-100 text-blue-800",
                        helper_completed: "bg-blue-100 text-blue-800",
                      };
                      const statusLabels = {
                        pending: "Pending",
                        negotiating: "Negotiating",
                        active: "Active",
                        customer_completed: "Customer Done",
                        helper_completed: "You Done",
                      };
                      return (
                        <div key={deal.id} className="p-3.5 hover:bg-gray-50/80 transition-colors">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <p className="text-sm font-medium text-gray-900 line-clamp-1 flex-1">
                              {deal.description}
                            </p>
                            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full whitespace-nowrap ${statusColors[deal.status] || "bg-gray-100 text-gray-700"}`}>
                              {statusLabels[deal.status] || deal.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-gray-500">
                            <span>with {otherUser?.name || "Customer"}</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {deal.negotiated_hours || deal.estimated_hours}h
                            </span>
                            <span className="flex items-center gap-1">
                              <DollarSign className="w-3 h-3" />
                              ${((deal.negotiated_budget_cents || deal.budget_cents) / 100).toFixed(0)}
                            </span>
                          </div>
                          {["active", "customer_completed"].includes(deal.status) && !deal.helper_completed && (
                            <Link
                              to={`${createPageUrl("HelperMessages")}?customerEmail=${encodeURIComponent(otherUser?.email || "")}`}
                              className="inline-flex items-center mt-2 h-6 px-2.5 text-[10px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors border border-emerald-200"
                            >
                              <MessageSquare className="w-3 h-3 mr-1" />
                              Open Chat
                            </Link>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Custom Help Requests */}
            <Link to={createPageUrl("HelperCustomRequests")} className="block min-h-0">
              <Card className="bg-white border border-gray-200 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all group cursor-pointer h-full">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <ClipboardList className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-gray-900 text-sm">
                          Custom Help Requests
                        </h3>
                        <p className="text-xs text-gray-500 truncate">
                          Browse requests posted by customers
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {customRequestsCount > 0 && (
                        <Badge className="bg-indigo-600 text-white text-xs px-2 py-0.5">
                          {customRequestsCount} new
                        </Badge>
                      )}
                      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-indigo-600 transition-colors" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
            </div>
          </div>

          {/* Right Column: Messages + Reviews + Quick Links */}
          <div className="lg:col-span-2 space-y-6">
            {/* Recent Messages */}
            <Card className="bg-white border border-gray-200 shadow-sm">
              <CardContent className="p-0">
                <div className="flex items-center justify-between p-4 md:p-5 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 bg-violet-100 rounded-lg flex items-center justify-center">
                      <MessageSquare className="w-4 h-4 text-violet-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900 text-sm">
                      Messages
                    </h3>
                    {unreadCount > 0 && (
                      <Badge className="bg-red-500 text-white text-[10px] px-1.5 py-0">
                        {unreadCount}
                      </Badge>
                    )}
                  </div>
                  <Link
                    to={createPageUrl("HelperMessages")}
                    className="text-xs text-violet-600 hover:text-violet-700 font-medium flex items-center gap-1"
                  >
                    Open <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="divide-y divide-gray-50">
                  {conversations.length === 0 ? (
                    <div className="p-6 text-center">
                      <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-xs text-gray-500">
                        No conversations yet
                      </p>
                    </div>
                  ) : (
                    conversations.slice(0, 3).map((conv, idx) => {
                      const otherUser = conv.other_user || conv.user || {};
                      const lastMsg =
                        conv.last_message || conv.lastMessage || {};
                      const isUnread = conv.unread_count > 0;
                      let messagePreview = lastMsg.message || "No messages";
                      try {
                        const parsed = JSON.parse(messagePreview);
                        if (parsed?.kind === "proposal")
                          messagePreview = `Proposal: ${parsed.text}`;
                        else if (parsed?.kind === "proposal_response")
                          messagePreview =
                            parsed.decision === "continue"
                              ? "Accepted your proposal"
                              : "Declined your proposal";
                        else if (parsed?.kind === "deal_offer")
                          messagePreview = "New deal offer";
                        else if (parsed?.kind === "deal_response")
                          messagePreview = parsed.action === "accept" ? "Deal accepted" : "Deal declined";
                        else if (parsed?.kind === "deal_negotiate")
                          messagePreview = "Counter-offer sent";
                        else if (parsed?.kind === "deal_complete")
                          messagePreview = "Deal marked complete";
                        else if (parsed?.text) messagePreview = parsed.text;
                      } catch {
                        // plain text message, keep as-is
                      }
                      return (
                        <Link
                          key={conv.id || idx}
                          to={`${createPageUrl("HelperMessages")}?customerEmail=${encodeURIComponent(otherUser.email || "")}`}
                          className="flex items-center gap-3 p-3.5 hover:bg-gray-50/80 transition-colors"
                        >
                          <div className="w-9 h-9 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-semibold text-gray-600">
                            {getInitials(
                              otherUser.name || otherUser.first_name
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p
                                className={`text-sm truncate ${
                                  isUnread
                                    ? "font-semibold text-gray-900"
                                    : "font-medium text-gray-700"
                                }`}
                              >
                                {otherUser.name ||
                                  `${otherUser.first_name || ""} ${
                                    otherUser.last_name || ""
                                  }`.trim() ||
                                  otherUser.email ||
                                  "Customer"}
                              </p>
                              <span className="text-[10px] text-gray-400 flex-shrink-0">
                                {getTimeAgo(lastMsg.createdAt)}
                              </span>
                            </div>
                            <p
                              className={`text-xs mt-0.5 truncate ${
                                isUnread ? "text-gray-700" : "text-gray-500"
                              }`}
                            >
                              {messagePreview}
                            </p>
                          </div>
                          {isUnread && (
                            <div className="w-5 h-5 bg-violet-500 rounded-full flex items-center justify-center flex-shrink-0">
                              <span className="text-[10px] text-white font-bold">
                                {conv.unread_count > 9
                                  ? "9+"
                                  : conv.unread_count}
                              </span>
                            </div>
                          )}
                        </Link>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Recent Reviews */}
            <Card className="bg-white border border-gray-200 shadow-sm">
              <CardContent className="p-0">
                <div className="flex items-center justify-between p-4 md:p-5 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                      <Star className="w-4 h-4 text-amber-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900 text-sm">
                      Reviews
                    </h3>
                  </div>
                  <Link
                    to={createPageUrl("HelperProfileView")}
                    className="text-xs text-amber-600 hover:text-amber-700 font-medium flex items-center gap-1"
                  >
                    View all <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="divide-y divide-gray-50">
                  {reviews.length === 0 ? (
                    <div className="p-6 text-center">
                      <Star className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-xs text-gray-500">No reviews yet</p>
                    </div>
                  ) : (
                    reviews.slice(0, 3).map((review) => (
                      <div key={review.id} className="p-3.5">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3 h-3 ${
                                  s <= review.rating
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-gray-200"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] text-gray-400">
                            {getTimeAgo(review.createdAt)}
                          </span>
                        </div>
                        {review.review_text && (
                          <p className="text-xs text-gray-600 line-clamp-2 mt-1">
                            "{review.review_text}"
                          </p>
                        )}
                        <p className="text-[10px] text-gray-400 mt-1">
                          — {review.reviewer_email?.split("@")[0] || "Customer"}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Wallet Balance */}
            <Link to={createPageUrl("PayoutSettings")} className="block">
              <Card className="bg-gradient-to-br from-gray-900 to-gray-800 border-0 shadow-sm hover:shadow-md transition-all cursor-pointer group">
                <CardContent className="p-4 md:p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Wallet Balance
                      </p>
                      <p className="text-2xl font-bold text-white mt-1">
                        ${walletBalance}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Manage payouts & transactions
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Wallet className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>

            {/* Quick Links */}
            <Card className="bg-white border border-gray-200 shadow-sm">
              <CardContent className="p-4 md:p-5">
                <h3 className="font-semibold text-gray-900 text-sm mb-3">
                  Quick Actions
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    {
                      label: "Edit Profile",
                      icon: UserCircle,
                      to: createPageUrl("HelperProfileView"),
                    },
                    {
                      label: "Settings",
                      icon: Settings,
                      to: createPageUrl("HelperAccountSettings"),
                    },
                    {
                      label: isBoosted ? "Extend Boost" : "Boost Profile",
                      icon: Zap,
                      action: () => setShowBoostDialog(true),
                      highlight: true,
                    },
                  ].map((item) => {
                    const content = (
                      <div
                        className={`flex items-center gap-2 p-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                          item.highlight
                            ? "bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200"
                            : "bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-100"
                        }`}
                      >
                        <item.icon className="w-4 h-4 flex-shrink-0" />
                        <span className="text-xs truncate">{item.label}</span>
                      </div>
                    );
                    if (item.action) {
                      return (
                        <button
                          key={item.label}
                          onClick={item.action}
                          className="text-left"
                        >
                          {content}
                        </button>
                      );
                    }
                    return (
                      <Link key={item.label} to={item.to}>
                        {content}
                      </Link>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* ── Section 5: Profile Strength + Boost ──────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Profile Strength */}
          {profileStrength.percentage < 100 && (
            <Card className="bg-white border border-gray-200 shadow-sm">
              <CardContent className="p-4 md:p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-indigo-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 text-sm">
                        Profile Strength
                      </h3>
                      <p className="text-xs text-gray-500">
                        Complete your profile to get more matches
                      </p>
                    </div>
                  </div>
                  <span className="text-lg font-bold text-indigo-600">
                    {profileStrength.percentage}%
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${profileStrength.percentage}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {profileStrength.items.map((item, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center gap-2 p-2 rounded-lg text-xs ${
                        item.done
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-gray-50 text-gray-500"
                      }`}
                    >
                      {item.done ? (
                        <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 flex-shrink-0" />
                      )}
                      <span className="truncate">{item.label}</span>
                    </div>
                  ))}
                </div>
                <Link
                  to={createPageUrl("HelperProfileView")}
                  className="block mt-3"
                >
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs gap-1.5"
                  >
                    <Edit className="w-3 h-3" />
                    Complete Your Profile
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {/* Assessment Badge (only if completed) */}
          {helperProfile?.assessment_completed && (
            <Card className="bg-white border border-gray-200 shadow-sm md:col-span-2">
              <CardContent className="p-4 md:p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                      <Heart className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900 text-sm">
                          Personality Assessment
                        </h3>
                        <Badge className="bg-emerald-100 text-emerald-700 text-[10px] px-1.5 py-0">
                          Completed
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {helperProfile.communication_style
                          ?.slice(0, 2)
                          .join(" • ") || ""}
                      </p>
                    </div>
                  </div>
                  <Link to={createPageUrl("HelperAssessment")}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs gap-1.5 text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                    >
                      <Edit className="w-3 h-3" />
                      Update
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* ── Dialogs ──────────────────────────────────────── */}
      <Dialog
        open={showAvailabilityConfirm}
        onOpenChange={(open) => {
          setShowAvailabilityConfirm(open);
          if (!open) setPendingAvailability(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pendingAvailability ? "Go available?" : "Go offline?"}
            </DialogTitle>
            <DialogDescription>
              {pendingAvailability
                ? "Your profile will be visible to customers and they can reach out for help."
                : "Your profile will be hidden from available helpers. Customers won't be able to contact you until you're back online."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowAvailabilityConfirm(false);
                setPendingAvailability(null);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (pendingAvailability !== null) {
                  availabilityMutation.mutate(pendingAvailability);
                }
              }}
              disabled={availabilityMutation.isPending}
              className={
                pendingAvailability
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-gray-800 hover:bg-gray-900"
              }
            >
              {availabilityMutation.isPending
                ? "Updating..."
                : pendingAvailability
                ? "Go Available"
                : "Go Offline"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <HelperBoostDialog
        open={showBoostDialog}
        onOpenChange={setShowBoostDialog}
        helperEmail={helperEmail}
      />

      {/* ── Send Proposal Dialog ───────────────────────────── */}
      <Dialog
        open={showProposalDialog}
        onOpenChange={(open) => {
          if (!open && isSendingProposal === null) {
            setShowProposalDialog(false);
            setProposalMessage("");
            setSelectedRequest(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              Send Proposal
            </DialogTitle>
            <DialogDescription>
              Write a proposal to the customer. This starts a conversation and
              connects you to their request.
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-1 text-sm">
                  {selectedRequest.title || "Help Request"}
                </h4>
                <p className="text-xs text-gray-600 line-clamp-2">
                  {selectedRequest.description || "No description provided"}
                </p>
                <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                  {selectedRequest.price_cents > 0 && (
                    <span className="flex items-center gap-1">
                      <DollarSign className="w-3 h-3" />
                      Budget: ${(selectedRequest.price_cents / 100).toFixed(2)}
                    </span>
                  )}
                  {selectedRequest.duration_minutes > 0 && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {selectedRequest.duration_minutes} min
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Your Proposal Message
                </label>
                <Textarea
                  placeholder="Explain how you can help, your experience, and what you'll do..."
                  value={proposalMessage}
                  onChange={(e) => setProposalMessage(e.target.value)}
                  className="min-h-[160px] text-sm resize-none"
                  autoFocus
                />
                <p className="text-xs text-gray-400">
                  {proposalMessage.length} characters
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowProposalDialog(false);
                setProposalMessage("");
                setSelectedRequest(null);
              }}
              disabled={isSendingProposal !== null}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendProposal}
              disabled={
                !proposalMessage.trim() || isSendingProposal !== null
              }
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isSendingProposal !== null ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Send Proposal
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MaybeLink({ to, children }) {
  if (to) {
    return (
      <Link to={to} className="block h-full">
        {children}
      </Link>
    );
  }
  return children;
}
