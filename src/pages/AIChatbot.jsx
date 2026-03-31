import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { searchHelpers } from "@/api/helpersApi";
import {
  createHelpRequest,
  fetchHelpRequests,
  closeHelpRequest,
  updateHelpRequestStatus,
  updateHelpRequest,
} from "@/api/helpRequestsApi";
import {
  useMutation,
  useQuery,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl, getUserIdentifierFromStorage } from "@/utils";
import {
  Monitor,
  Send,
  Bot,
  Loader2,
  X,
  Volume2,
  VolumeX,
  RotateCcw,
  CheckCircle2,
  XCircle,
  CheckCircle,
  X as XIcon,
  RotateCw,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import HelperCard from "@/components/chatbot/HelperCard";
import HelperMessaging from "@/components/chatbot/HelperMessaging";
import PaymentModal from "@/components/chatbot/PaymentModal";

const requestCategoryOptions = [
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

const statusBadgeStyles = {
  open: "bg-blue-50 text-blue-700 border border-blue-100",
  matched: "bg-emerald-50 text-emerald-700 border border-emerald-100",
  in_progress: "bg-amber-50 text-amber-700 border border-amber-100",
  completed: "bg-green-50 text-green-700 border border-green-100",
  cancelled: "bg-red-50 text-red-700 border border-red-100",
};

export default function AIChatbot() {
  const [userIssue, setUserIssue] = useState("");
  const [showHelpers, setShowHelpers] = useState(false);
  const [matchedHelpers, setMatchedHelpers] = useState([]);
  const [selectedHelper, setSelectedHelper] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [pendingRequestId, setPendingRequestId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [progressMessage, setProgressMessage] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [requestTitle, setRequestTitle] = useState("");
  const [requestDescription, setRequestDescription] = useState("");
  const [requestCategories, setRequestCategories] = useState([]);
  const [newCategory, setNewCategory] = useState("");
  const [requestError, setRequestError] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [requestBudget, setRequestBudget] = useState("");
  const [requestEstimatedHours, setRequestEstimatedHours] = useState("");
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [requestToClose, setRequestToClose] = useState(null);
  const [closeReason, setCloseReason] = useState(null); // "completed" or "cancelled"
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [requestToEdit, setRequestToEdit] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategories, setEditCategories] = useState([]);
  const [editNewCategory, setEditNewCategory] = useState("");
  const [editBudget, setEditBudget] = useState("");
  const [editEstimatedHours, setEditEstimatedHours] = useState("");
  const [expandedDescriptions, setExpandedDescriptions] = useState(new Set());
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Auto-reset on unmount (when user leaves the page)
  React.useEffect(() => {
    return () => {
      sessionStorage.removeItem("chatbotState");
    };
  }, []);

  useEffect(() => {
    try {
      const storedEmail = getUserIdentifierFromStorage();
      if (storedEmail) {
        setUserEmail(storedEmail);
      }
    } catch (err) {
      console.warn("Unable to read stored user email", err);
    }
  }, []);

  const { data: allHelpers = [], isLoading: helpersLoading } = useQuery({
    queryKey: ["approved-helpers", "available"],
    queryFn: () => searchHelpers({ is_available: true }),
  });

  const {
    data: helpRequestsPages,
    isLoading: helpRequestsLoading,
    fetchNextPage: fetchNextHelpRequestsPage,
    hasNextPage: hasMoreHelpRequests,
    isFetchingNextPage: isFetchingMoreHelpRequests,
  } = useInfiniteQuery({
    queryKey: ["help-requests", userEmail],
    enabled: !!userEmail,
    initialPageParam: 1,
    queryFn: ({ pageParam = 1 }) =>
      fetchHelpRequests({
        user_identifier: userEmail, // Pass identifier - API will determine if email or phone
        page: pageParam,
        per_page: 10,
      }),
    getNextPageParam: (lastPage) => {
      if (!lastPage || Array.isArray(lastPage)) {
        return undefined;
      }
      const meta = lastPage.meta || {};
      if (!meta.total_pages || meta.page >= meta.total_pages) return undefined;
      return meta.page + 1;
    },
  });

  const helpRequests =
    helpRequestsPages?.pages?.flatMap((page) =>
      Array.isArray(page) ? page : (page.items ?? []),
    ) ?? [];

  const firstPage = helpRequestsPages?.pages?.[0];
  const helpRequestsMeta =
    firstPage && !Array.isArray(firstPage)
      ? firstPage.meta || {}
      : {
          page: 1,
          per_page: helpRequests.length || 1,
          total: helpRequests.length,
          total_pages: 1,
        };
  const totalRequests = helpRequestsMeta.total ?? helpRequests.length;

  const createHelpRequestMutation = useMutation({
    mutationFn: async () => {
      if (!userEmail) {
        throw new Error("Please log in as a customer to submit a request.");
      }

      // Convert budget from dollars to cents, and hours to minutes
      const budgetCents = requestBudget
        ? Math.round(parseFloat(requestBudget) * 100)
        : null;
      const estimatedMinutes = requestEstimatedHours
        ? Math.round(parseFloat(requestEstimatedHours) * 60)
        : null;

      // Pass user_email - the API will automatically detect if it's a phone and convert to user_phone
      return createHelpRequest({
        user_email: userEmail,
        title: requestTitle.trim(),
        description: requestDescription.trim(),
        categories: requestCategories,
        budget_cents: budgetCents,
        estimated_hours_minutes: estimatedMinutes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["help-requests", userEmail]);
      queryClient.invalidateQueries(["custom-help-requests-count"]);
      setRequestTitle("");
      setRequestDescription("");
      setRequestCategories([]);
      setNewCategory("");
      setRequestError("");
      setRequestBudget("");
      setRequestEstimatedHours("");

      setShowAddDialog(false);
    },
    onError: (error) => {
      const message =
        error?.message || "Failed to submit request. Please try again.";
      setRequestError(message);
    },
  });

  const closeRequestMutation = useMutation({
    mutationFn: async ({ requestId, status }) => {
      return closeHelpRequest(requestId, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["help-requests", userEmail]);
      queryClient.invalidateQueries(["custom-help-requests-count"]);
    },
    onError: (error) => {
      console.error("Error closing request:", error);
    },
  });

  const reopenRequestMutation = useMutation({
    mutationFn: async (requestId) => {
      return updateHelpRequestStatus(requestId, "open");
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["help-requests", userEmail]);
      queryClient.invalidateQueries(["custom-help-requests-count"]);
    },
    onError: (error) => {
      console.error("Error reopening request:", error);
    },
  });

  const updateHelpRequestMutation = useMutation({
    mutationFn: async () => {
      if (!requestToEdit) return;

      const budgetCents =
        editBudget && !isNaN(editBudget)
          ? Math.round(parseFloat(editBudget) * 100)
          : null;
      const estimatedMinutes =
        editEstimatedHours && !isNaN(editEstimatedHours)
          ? Math.round(parseFloat(editEstimatedHours) * 60)
          : null;

      return updateHelpRequest(requestToEdit.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        categories: editCategories,
        budget_cents: budgetCents,
        estimated_hours_minutes: estimatedMinutes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["help-requests", userEmail]);
      queryClient.invalidateQueries(["custom-help-requests-count"]);
      setShowEditDialog(false);
      setRequestToEdit(null);
    },
    onError: (error) => {
      console.error("Error updating request:", error);
      setRequestError(
        error?.message || "Failed to update request. Please try again.",
      );
    },
  });

  const toggleCategorySelection = (category) => {
    setRequestCategories((prev) =>
      prev.includes(category)
        ? prev.filter((cat) => cat !== category)
        : [...prev, category],
    );
  };

  const handleAddCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (!requestCategories.includes(trimmed)) {
      setRequestCategories((prev) => [...prev, trimmed]);
    }
    setNewCategory("");
  };

  const toggleEditCategorySelection = (category) => {
    setEditCategories((prev) =>
      prev.includes(category)
        ? prev.filter((cat) => cat !== category)
        : [...prev, category],
    );
  };

  const handleAddEditCategory = () => {
    const trimmed = editNewCategory.trim();
    if (!trimmed) return;
    if (!editCategories.includes(trimmed)) {
      setEditCategories((prev) => [...prev, trimmed]);
    }
    setEditNewCategory("");
  };

  const canSubmitRequest =
    userEmail && (requestTitle.trim() || requestDescription.trim());

  const playSuccessSound = () => {
    if (!soundEnabled) return;
    const audioContext = new (
      window.AudioContext || window.webkitAudioContext
    )();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = "sine";
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.01,
      audioContext.currentTime + 0.3,
    );

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
  };

  const triggerConfetti = () => {
    const count = 50;
    const defaults = {
      origin: { y: 0.3 },
      spread: 60,
      ticks: 100,
      gravity: 0.8,
      decay: 0.94,
      startVelocity: 20,
      colors: ["#3B82F6", "#10B981", "#6366F1", "#8B5CF6"],
    };

    confetti({
      ...defaults,
      particleCount: count * 0.25,
      angle: 60,
    });

    confetti({
      ...defaults,
      particleCount: count * 0.25,
      angle: 120,
    });
  };

  const handleSearchIssue = async () => {
    if (!userIssue.trim() || helpersLoading) return;

    setIsLoading(true);
    setProgressMessage("Analyzing your issue...");

    // Progress sequence
    await new Promise((resolve) => setTimeout(resolve, 600));
    setProgressMessage("Finding helpers...");

    await new Promise((resolve) => setTimeout(resolve, 900));

    // Match helpers based on the issue
    const issueKeywords = userIssue.toLowerCase();
    const helpers = allHelpers
      .filter((helper) => {
        return helper.skills?.some(
          (skill) =>
            issueKeywords.includes(skill.toLowerCase()) ||
            (skill.toLowerCase().includes("iphone") &&
              issueKeywords.includes("iphone")) ||
            (skill.toLowerCase().includes("android") &&
              issueKeywords.includes("android")) ||
            (skill.toLowerCase().includes("gmail") &&
              issueKeywords.includes("gmail")) ||
            (skill.toLowerCase().includes("wifi") &&
              issueKeywords.includes("wifi")),
        );
      })
      .slice(0, 6);

    // If no matches, show top helpers
    const displayHelpers =
      helpers.length > 0 ? helpers : allHelpers.slice(0, 6);

    setProgressMessage(`Found ${displayHelpers.length} helpers for you!`);
    await new Promise((resolve) => setTimeout(resolve, 800));

    setMatchedHelpers(displayHelpers);
    setShowHelpers(true);
    setIsLoading(false);
    setProgressMessage("");

    // Celebration effects
    triggerConfetti();
    playSuccessSound();

    // Save state to sessionStorage
    sessionStorage.setItem(
      "chatbotState",
      JSON.stringify({
        issue: userIssue,
        helpers: displayHelpers,
      }),
    );
  };

  const handleConnectHelper = (helper) => {
    setSelectedHelper(helper);
  };

  const handleStartVideo = (requestId) => {
    setPendingRequestId(requestId);
    setShowPayment(true);
  };

  const handlePaymentSuccess = () => {
    setShowPayment(false);
    // Navigate to video session
    navigate(createPageUrl("Session") + `?id=${pendingRequestId}`);
  };

  const handleBack = () => {
    setSelectedHelper(null);
  };

  const handleOpenAddRequest = () => {
    if (!userEmail) {
      const currentUrl = window.location.pathname + window.location.search;
      navigate(
        createPageUrl("UserSignup") +
          `?returnUrl=${encodeURIComponent(currentUrl)}`
      );
      return;
    }
    setShowAddDialog(true);
  };

  const resetAiChatbotState = () => {
    setUserIssue("");
    setShowHelpers(false);
    setMatchedHelpers([]);
    setSelectedHelper(null);
    setProgressMessage("");
    setIsLoading(false);
    sessionStorage.removeItem("chatbotState");
  };

  return (
    // <div className="h-screen flex flex-col bg-gradient-to-b from-gray-50 to-white">
    <div className="flex flex-col bg-gradient-to-b from-gray-50 to-white">
      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        {selectedHelper ? (
          <HelperMessaging
            helper={selectedHelper}
            userIssue={userIssue}
            onBack={handleBack}
            onStartVideo={handleStartVideo}
          />
        ) : (
          // <div className="h-full overflow-y-auto px-6 py-8">
          <div className="h-full px-6 py-8">
            <div className="max-w-5xl mx-auto">
              {/* Progress Messages */}
              {isLoading && progressMessage && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-2xl p-8 shadow-sm border border-gray-200 mb-6 text-center"
                >
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                    <Loader2 className="w-8 h-8 text-white animate-spin" />
                  </div>
                  <p className="text-xl font-semibold text-gray-900">
                    {progressMessage}
                  </p>
                </motion.div>
              )}

              {/* AI Response + Helpers */}
              {showHelpers && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {/* User's issue */}
                  <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 mb-2">
                    <p className="text-gray-600 mb-2">Your issue:</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {userIssue}
                    </p>
                  </div>

                  {/* Start over button */}
                  <Button
                    onClick={resetAiChatbotState}
                    className="mb-6 bg-gray-900 hover:bg-gray-800 rounded-xl"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Start over
                  </Button>

                  {/* AI Reassurance */}
                  <div className="flex gap-4 mb-8">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-400 flex items-center justify-center flex-shrink-0">
                      <Bot className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
                      <p className="text-gray-900 leading-relaxed">
                        Don't worry, we'll match you with the best helper so you
                        can get support right away. Here are the top helpers
                        available for your issue:
                      </p>
                    </div>
                  </div>

                  {/* Helper Cards */}
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-4">
                      Available Helpers
                    </h3>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {matchedHelpers.map((helper, index) => (
                        <motion.div
                          key={helper.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                        >
                          <HelperCard
                            helper={helper}
                            onConnect={handleConnectHelper}
                          />
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Request Help manually */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                // className="mt-8 space-y-6"
              >
                {/* <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">
                        Open a detailed request
                      </h3>
                      <p className="text-gray-600">
                        Share your issue, add tags, and we&apos;ll route it even
                        if no helper matched yet.
                      </p>
                    </div>
                    {!userEmail && (
                      <Link
                        to={createPageUrl("UserLogin")}
                        className="text-blue-600 hover:text-blue-700 font-medium"
                      >
                        Log in to submit
                      </Link>
                    )}
                  </div>

                  <div className="space-y-4">
                    <Input
                      placeholder="Problem title (e.g., Wi-Fi keeps dropping on my laptop)"
                      value={requestTitle}
                      onChange={(e) => setRequestTitle(e.target.value)}
                      className="text-base py-6 rounded-xl"
                    />
                    <Textarea
                      placeholder="Describe what's happening, what you've tried, and any error messages."
                      value={requestDescription}
                      onChange={(e) => setRequestDescription(e.target.value)}
                      className="min-h-[140px] text-base rounded-xl"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Budget (USD)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                            $
                          </span>
                          <Input
                            type="number"
                            placeholder="0.00"
                            value={requestBudget}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (
                                value === "" ||
                                (!isNaN(value) && parseFloat(value) >= 0)
                              ) {
                                setRequestBudget(value);
                              }
                            }}
                            min="0"
                            step="0.01"
                            className="text-base py-6 rounded-xl pl-8"
                          />
                        </div>
                        <p className="text-xs text-gray-500">
                          Maximum amount you're willing to pay
                        </p>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Estimated Hours
                        </label>
                        <Input
                          type="number"
                          placeholder="1.5"
                          value={requestEstimatedHours}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (
                              value === "" ||
                              (!isNaN(value) && parseFloat(value) >= 0)
                            ) {
                              setRequestEstimatedHours(value);
                            }
                          }}
                          min="0"
                          step="0.5"
                          className="text-base py-6 rounded-xl"
                        />
                        <p className="text-xs text-gray-500">
                          Approximate time needed to complete
                        </p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-sm font-medium text-gray-700">
                          Categories / tags
                        </label>
                        <span className="text-xs text-gray-500">
                          Tap to toggle
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {requestCategoryOptions.map((category) => {
                          const isSelected =
                            requestCategories.includes(category);
                          return (
                            <button
                              key={category}
                              type="button"
                              onClick={() => toggleCategorySelection(category)}
                              className={`px-4 py-2 rounded-full text-sm border transition-all ${
                                isSelected
                                  ? "bg-gray-900 text-white border-gray-900"
                                  : "bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-300"
                              }`}
                            >
                              {category}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3">
                        <Input
                          placeholder="Add your own tag and press Enter"
                          value={newCategory}
                          onChange={(e) => setNewCategory(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddCategory();
                            }
                          }}
                          className="flex-1 rounded-xl"
                        />
                        <Button
                          variant="outline"
                          onClick={handleAddCategory}
                          className="rounded-xl"
                        >
                          Add tag
                        </Button>
                      </div>

                      {requestCategories.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {requestCategories.map((category) => (
                            <Badge
                              key={category}
                              className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full flex items-center gap-2"
                            >
                              {category}
                              <button
                                type="button"
                                onClick={() =>
                                  toggleCategorySelection(category)
                                }
                                className="text-gray-500 hover:text-gray-700"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    {requestError && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                        {requestError}
                      </div>
                    )}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <p className="text-sm text-gray-500">
                        We&apos;ll notify helpers and track the status of your
                        request.
                      </p>
                      <Button
                        onClick={() => createHelpRequestMutation.mutate()}
                        disabled={
                          !canSubmitRequest ||
                          createHelpRequestMutation.isLoading ||
                          !userEmail
                        }
                        className="bg-gray-900 hover:bg-gray-800 rounded-xl px-6"
                      >
                        {createHelpRequestMutation.isLoading ? (
                          <div className="flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Submitting...</span>
                          </div>
                        ) : (
                          "Request Help"
                        )}
                      </Button>
                    </div>
                  </div>
                </div> */}

                {/* Existing Requests Panel */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                    <div>
                      <h4 className="text-xl font-semibold text-gray-900">
                        Your help requests
                      </h4>
                      <p className="text-sm text-gray-500">
                        Track and manage everything you&apos;ve already
                        submitted.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      {userEmail && totalRequests > 0 && (
                        <span>
                          {totalRequests}{" "}
                          {totalRequests === 1 ? "request" : "requests"}
                        </span>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-3 text-xs border-blue-300 text-blue-700 hover:bg-blue-50 rounded-full"
                        onClick={handleOpenAddRequest}
                      >
                        Add New Request
                      </Button>
                      {helpRequestsLoading && (
                        <Loader2 className="w-4 h-4 text-gray-500 animate-spin" />
                      )}
                    </div>
                  </div>

                  {!userEmail ? (
                    <div className="text-sm text-gray-600">
                      Log in to see your previous help requests.
                    </div>
                  ) : helpRequestsLoading ? (
                    <div className="text-sm text-gray-600">
                      Loading requests...
                    </div>
                  ) : totalRequests === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center text-sm text-gray-600 gap-3">
                      <p>No requests yet. Start by creating your first one.</p>
                      <Button
                        size="sm"
                        className="rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs px-4"
                        onClick={handleOpenAddRequest}
                      >
                        Add New Request
                      </Button>
                    </div>
                  ) : (
                    <div
                      // className="space-y-3 max-h-[460px] overflow-y-auto pr-1"
                      className="space-y-3 max-h-[300px] sm:max-h-[380px] md:max-h-[460px] lg:max-h-[440px] overflow-y-auto pr-1"
                      onScroll={(e) => {
                        const el = e.currentTarget;
                        if (
                          hasMoreHelpRequests &&
                          !isFetchingMoreHelpRequests &&
                          el.scrollTop + el.clientHeight >= el.scrollHeight - 40
                        ) {
                          fetchNextHelpRequestsPage();
                        }
                      }}
                    >
                      {helpRequests.map((request) => {
                        const statusClass =
                          statusBadgeStyles[request.status] ||
                          "bg-gray-100 text-gray-700 border border-gray-200";
                        const isCustomRequest =
                          request.title || request.description;
                        const isOpenCustomRequest =
                          isCustomRequest && request.status === "open";
                        const isClosedCustomRequest =
                          isCustomRequest &&
                          (request.status === "completed" ||
                            request.status === "cancelled");
                        // Render truncated text helper
                        const renderTruncatedText = (text, requestId, maxLength = 100) => {
                          if (!text) return "No description provided.";
                          
                          const isExpanded = expandedDescriptions.has(requestId);
                          const isLong = text.length > maxLength;
                          
                          if (!isLong) {
                            return text;
                          }

                          const toggleExpand = (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setExpandedDescriptions((prev) => {
                              const next = new Set(prev);
                              if (next.has(requestId)) {
                                next.delete(requestId);
                              } else {
                                next.add(requestId);
                              }
                              return next;
                            });
                          };

                          if (isExpanded) {
                            return (
                              <>
                                <span className="break-words">{text}</span>
                                <br />
                                <button
                                  onClick={toggleExpand}
                                  className="text-gray-500 hover:text-gray-700 underline text-xs mt-1 cursor-pointer inline-block"
                                >
                                  see less
                                </button>
                              </>
                            );
                          } else {
                            const truncated = text.substring(0, maxLength);
                            return (
                              <>
                                <span className="break-words">{truncated}</span>
                                <span className="text-gray-500">...</span>
                                <button
                                  onClick={toggleExpand}
                                  className="text-gray-500 hover:text-gray-700 underline text-xs ml-1 cursor-pointer inline"
                                >
                                  see more
                                </button>
                              </>
                            );
                          }
                        };

                        return (
                          <div
                            key={request.id}
                            className="p-4 rounded-xl border border-gray-100 hover:border-blue-100 hover:bg-blue-50/10 transition-colors overflow-hidden"
                          >
                            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-base font-semibold text-gray-900 mb-0.5 break-words overflow-hidden">
                                  {renderTruncatedText(
                                    request.title || "Untitled request",
                                    `title-${request.id}`,
                                    80
                                  )}
                                </p>
                                <div className="text-sm text-gray-600 break-words overflow-hidden leading-relaxed">
                                  {renderTruncatedText(
                                    request.description,
                                    `desc-${request.id}`
                                  )}
                                </div>
                                {request.helper_email && (
                                  <div className="mt-2 flex items-center gap-2 text-sm flex-wrap">
                                    <div className="flex items-center gap-1 text-emerald-600 flex-shrink-0">
                                      <CheckCircle2 className="w-4 h-4" />
                                      <span className="font-medium">
                                        Helper Connected:
                                      </span>
                                    </div>
                                    <span className="text-gray-700 break-words">
                                      {request.helper_email}
                                    </span>
                                  </div>
                                )}
                                {(request.price_cents ||
                                  request.duration_minutes) && (
                                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                                    {request.price_cents && (
                                      <div className="flex items-center gap-1 text-gray-700">
                                        <span className="font-medium">
                                          Budget:
                                        </span>
                                        <span className="text-gray-600">
                                          $
                                          {(request.price_cents / 100).toFixed(
                                            2,
                                          )}
                                        </span>
                                      </div>
                                    )}
                                    {request.duration_minutes && (
                                      <div className="flex items-center gap-1 text-gray-700">
                                        <span className="font-medium">
                                          Estimated:
                                        </span>
                                        <span className="text-gray-600">
                                          {request.duration_minutes >= 60
                                            ? `${(
                                                request.duration_minutes / 60
                                              ).toFixed(1)} hours`
                                            : `${request.duration_minutes} minutes`}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                              <div className="flex flex-col items-end gap-2 flex-shrink-0">
                                <div className="flex items-center gap-2 flex-wrap justify-end">
                                  <span
                                    className={`text-xs font-semibold px-3 py-1 rounded-full ${statusClass}`}
                                  >
                                    {request.status?.replace("_", " ") ||
                                      "open"}
                                  </span>
                                  {isOpenCustomRequest && (
                                    <Button
                                      onClick={() => {
                                        setRequestToEdit(request);
                                        setEditTitle(request.title || "");
                                        setEditDescription(
                                          request.description || "",
                                        );
                                        setEditCategories(
                                          request.categories || [],
                                        );
                                        setEditNewCategory("");
                                        setEditBudget(
                                          request.price_cents
                                            ? (
                                                request.price_cents / 100
                                              ).toFixed(2)
                                            : "",
                                        );
                                        setEditEstimatedHours(
                                          request.duration_minutes
                                            ? (
                                                request.duration_minutes / 60
                                              ).toFixed(1)
                                            : "",
                                        );
                                        setShowEditDialog(true);
                                      }}
                                      variant="outline"
                                      size="sm"
                                      className="h-7 px-3 text-xs border-blue-300 text-blue-700 hover:bg-blue-50 rounded-full"
                                    >
                                      Edit
                                    </Button>
                                  )}
                                  {isOpenCustomRequest && (
                                    <Button
                                      onClick={() => {
                                        setRequestToClose(request);
                                        setShowCloseConfirm(true);
                                      }}
                                      disabled={closeRequestMutation.isPending}
                                      variant="outline"
                                      size="sm"
                                      className="h-7 px-3 text-xs rounded-full"
                                    >
                                      <XCircle className="w-3 h-3 mr-1" />
                                      Close
                                    </Button>
                                  )}
                                  {isClosedCustomRequest && (
                                    <Button
                                      onClick={() => {
                                        reopenRequestMutation.mutate(
                                          request.id,
                                        );
                                      }}
                                      disabled={reopenRequestMutation.isPending}
                                      variant="outline"
                                      size="sm"
                                      className="h-7 px-3 text-xs border-blue-300 text-blue-700 hover:bg-blue-50 rounded-full"
                                    >
                                      {reopenRequestMutation.isPending ? (
                                        <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                      ) : (
                                        <RotateCw className="w-3 h-3 mr-1" />
                                      )}
                                      Reopen
                                    </Button>
                                  )}
                                </div>
                                {request.createdAt && (
                                  <div className="flex flex-col items-end text-xs">
                                    <span className="font-medium text-gray-700">
                                      Created:
                                    </span>
                                    <span className="text-gray-600">
                                      {new Date(
                                        request.createdAt,
                                      ).toLocaleDateString()}
                                    </span>
                                  </div>
                                )}
                                {request.connected_at && (
                                  <div className="flex flex-col items-end text-xs">
                                    <span className="font-medium text-emerald-700">
                                      Connected:
                                    </span>
                                    <span className="text-emerald-600">
                                      {new Date(
                                        request.connected_at,
                                      ).toLocaleDateString()}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                              {request.categories?.map((cat) => (
                                <span
                                  key={`${request.id}-${cat}`}
                                  className="px-2 py-1 rounded-full bg-gray-50 border border-gray-200 text-gray-700"
                                >
                                  {cat}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                      {isFetchingMoreHelpRequests && (
                        <div className="py-3 text-center text-xs text-gray-500">
                          Loading more requests...
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Scroll-based pagination; no manual page buttons needed */}
              </motion.div>
            </div>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      <PaymentModal
        isOpen={showPayment}
        onClose={() => setShowPayment(false)}
        sessionPrice={
          selectedHelper?.rate_60_minutes ?? selectedHelper?.hourly_rate ?? 50
        }
        helperName={selectedHelper?.display_name}
        onPaymentSuccess={handlePaymentSuccess}
      />

      <AddHelpRequestDialog
        showAddDialog={showAddDialog}
        setShowAddDialog={setShowAddDialog}
        requestTitle={requestTitle}
        setRequestTitle={setRequestTitle}
        requestDescription={requestDescription}
        setRequestDescription={setRequestDescription}
        requestBudget={requestBudget}
        setRequestBudget={setRequestBudget}
        requestEstimatedHours={requestEstimatedHours}
        setRequestEstimatedHours={setRequestEstimatedHours}
        requestCategories={requestCategories}
        // setRequestCategories={setRequestCategories}
        toggleCategorySelection={toggleCategorySelection}
        handleAddCategory={handleAddCategory}
        newCategory={newCategory}
        setNewCategory={setNewCategory}
        requestError={requestError}
        canSubmitRequest={canSubmitRequest}
        createHelpRequestMutation={createHelpRequestMutation}
        userEmail={userEmail}
      />

      {/* Close Request Confirmation Dialog */}
      <Dialog
        open={showCloseConfirm}
        onOpenChange={(open) => {
          setShowCloseConfirm(open);
          if (!open) {
            setRequestToClose(null);
            setCloseReason(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-amber-600" />
              Close Help Request
            </DialogTitle>
            <DialogDescription className="pt-2">
              Please select why you want to close this request:
            </DialogDescription>
          </DialogHeader>
          {requestToClose && (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 mb-4">
              <p className="text-sm font-semibold text-gray-900 mb-1">
                {requestToClose.title || "Untitled request"}
              </p>
              <p className="text-xs text-gray-600 line-clamp-2">
                {requestToClose.description || "No description provided."}
              </p>
            </div>
          )}

          {/* Close Reason Options */}
          <div className="space-y-3 mb-4">
            <button
              type="button"
              onClick={() => setCloseReason("completed")}
              disabled={closeRequestMutation.isPending}
              className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                closeReason === "completed"
                  ? "border-emerald-500 bg-emerald-50"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex-shrink-0 ${
                    closeReason === "completed"
                      ? "text-emerald-600"
                      : "text-gray-400"
                  }`}
                >
                  {closeReason === "completed" ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-gray-300" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 mb-1">
                    I got the help I needed
                  </p>
                  <p className="text-sm text-gray-600">
                    Mark this request as completed. Helpers will see that you
                    received assistance.
                  </p>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setCloseReason("cancelled")}
              disabled={closeRequestMutation.isPending}
              className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                closeReason === "cancelled"
                  ? "border-red-500 bg-red-50"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex-shrink-0 ${
                    closeReason === "cancelled"
                      ? "text-red-600"
                      : "text-gray-400"
                  }`}
                >
                  {closeReason === "cancelled" ? (
                    <XIcon className="w-5 h-5" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-gray-300" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 mb-1">
                    I no longer need help
                  </p>
                  <p className="text-sm text-gray-600">
                    Cancel this request. Helpers will see that you no longer
                    need assistance.
                  </p>
                </div>
              </div>
            </button>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setShowCloseConfirm(false);
                setRequestToClose(null);
                setCloseReason(null);
              }}
              disabled={closeRequestMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (requestToClose && closeReason) {
                  closeRequestMutation.mutate(
                    { requestId: requestToClose.id, status: closeReason },
                    {
                      onSuccess: () => {
                        setShowCloseConfirm(false);
                        setRequestToClose(null);
                        setCloseReason(null);
                      },
                    },
                  );
                }
              }}
              disabled={closeRequestMutation.isPending || !closeReason}
              className={
                closeReason === "completed"
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-red-600 hover:bg-red-700 text-white"
              }
            >
              {closeRequestMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Closing...
                </>
              ) : (
                <>
                  {closeReason === "completed" ? (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Mark as Completed
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 mr-2" />
                      Cancel Request
                    </>
                  )}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Help Request Dialog */}
      <Dialog
        open={showEditDialog}
        onOpenChange={(open) => {
          setShowEditDialog(open);
          if (!open) {
            setRequestToEdit(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-2xl max-h-[80vh] flex flex-col rounded-3xl p-0 overflow-hidden">
          <div className="px-6 pt-5 pb-3 border-b border-gray-100">
            <DialogHeader className="space-y-1">
              <DialogTitle className="text-xl font-semibold text-gray-900">
                Edit Help Request
              </DialogTitle>
              <DialogDescription className="text-sm text-gray-500">
                Update the details of your custom help request while it is still
                open.
              </DialogDescription>
            </DialogHeader>
          </div>

          {requestToEdit && (
            <div className="space-y-4 overflow-y-auto px-6 pb-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Problem title
                </label>
                <Input
                  placeholder="Example: Can't sign into my email account"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="text-base py-3.5 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Describe what&apos;s happening
                </label>
                <Textarea
                  placeholder="Share any new details or clarifications that will help your helper."
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="min-h-[120px] text-sm rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Budget (USD)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                      $
                    </span>
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={editBudget}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (
                          value === "" ||
                          (!isNaN(value) && parseFloat(value) >= 0)
                        ) {
                          setEditBudget(value);
                        }
                      }}
                      min="0"
                      step="0.01"
                      className="text-base py-3.5 rounded-xl pl-8"
                    />
                  </div>
                  <p className="text-xs text-gray-500">
                    Maximum amount you&apos;re comfortable paying for this help.
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Estimated Hours
                  </label>
                  <Input
                    type="number"
                    placeholder="1.5"
                    value={editEstimatedHours}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (
                        value === "" ||
                        (!isNaN(value) && parseFloat(value) >= 0)
                      ) {
                        setEditEstimatedHours(value);
                      }
                    }}
                    min="0"
                    step="0.5"
                    className="text-base py-3.5 rounded-xl"
                  />
                  <p className="text-xs text-gray-500">
                    Rough estimate so helpers know how long to reserve.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">
                    Categories / tags
                  </label>
                  <span className="text-xs text-gray-500">
                    Choose what best fits your issue
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {requestCategoryOptions.map((category) => {
                    const isSelected = editCategories.includes(category);
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => toggleEditCategorySelection(category)}
                        className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm border transition-all ${
                          isSelected
                            ? "bg-gray-900 text-white border-gray-900"
                            : "bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Input
                    placeholder="Add your own tag and press Enter"
                    value={editNewCategory}
                    onChange={(e) => setEditNewCategory(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddEditCategory();
                      }
                    }}
                    className="flex-1 rounded-xl"
                  />
                  <Button
                    variant="outline"
                    onClick={handleAddEditCategory}
                    className="rounded-xl"
                  >
                    Add tag
                  </Button>
                </div>

                {editCategories.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {editCategories.map((category) => (
                      <Badge
                        key={category}
                        className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full flex items-center gap-1.5 text-xs"
                      >
                        {category}
                        <button
                          type="button"
                          onClick={() => toggleEditCategorySelection(category)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="mt-2 px-6 pb-5 pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
            <p className="hidden sm:block text-xs text-gray-500">
              Your helper will see these updates immediately.
            </p>
            <div className="flex items-center gap-2 ml-auto">
              <Button
                variant="outline"
                onClick={() => {
                  setShowEditDialog(false);
                  setRequestToEdit(null);
                }}
                disabled={updateHelpRequestMutation.isPending}
                className="rounded-xl px-4"
              >
                Cancel
              </Button>
              <Button
                onClick={() => updateHelpRequestMutation.mutate()}
                disabled={updateHelpRequestMutation.isPending || !requestToEdit}
                className="bg-gray-900 hover:bg-gray-800 rounded-xl px-5"
              >
                {updateHelpRequestMutation.isPending ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </div>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const AddHelpRequestDialog = ({
  showAddDialog,
  setShowAddDialog,
  requestTitle,
  setRequestTitle,
  requestDescription,
  setRequestDescription,
  requestBudget,
  setRequestBudget,
  requestEstimatedHours,
  setRequestEstimatedHours,
  requestCategories,
  // setRequestCategories,

  toggleCategorySelection,
  handleAddCategory,
  newCategory,
  setNewCategory,
  requestError,
  canSubmitRequest,
  createHelpRequestMutation,
  userEmail,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset submitting state when dialog closes
  useEffect(() => {
    if (!showAddDialog) {
      setIsSubmitting(false);
    }
  }, [showAddDialog]);

  const handleSubmit = () => {
    if (isSubmitting || createHelpRequestMutation.isPending || createHelpRequestMutation.isLoading) {
      return; // Prevent multiple submissions
    }
    setIsSubmitting(true);
    createHelpRequestMutation.mutate(undefined, {
      onSettled: () => {
        setIsSubmitting(false);
      },
    });
  };
  return (
    <Dialog
      open={showAddDialog}
      onOpenChange={(open) => {
        setShowAddDialog(open);
        // if (!open) {
        //   setRequestToEdit(null);
        // }
      }}
    >
      <DialogContent className="sm:max-w-2xl max-h-[80vh] flex flex-col rounded-3xl p-0 overflow-hidden">
        <div className="px-6 pt-5 pb-3 border-b border-gray-100">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl font-semibold text-gray-900">
              Add Help Request
            </DialogTitle>
            <DialogDescription className="text-sm text-gray-500">
              Describe your tech issue and we&apos;ll notify the best helpers
              for you.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Main form body */}
        <div className="space-y-4 overflow-y-auto px-6 pb-4 pt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Problem title
            </label>
            <Input
              placeholder="Example: Can't sign into my email account"
              value={requestTitle}
              onChange={(e) => setRequestTitle(e.target.value)}
              className="text-base py-3.5 rounded-xl"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Describe what&apos;s happening
            </label>
            <Textarea
              placeholder="Share a bit more detail so helpers understand your situation and can prepare ahead of time..."
              value={requestDescription}
              onChange={(e) => setRequestDescription(e.target.value)}
              className="min-h-[120px] text-sm rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Budget (USD)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                  $
                </span>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={requestBudget}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (
                      value === "" ||
                      (!isNaN(value) && parseFloat(value) >= 0)
                    ) {
                      setRequestBudget(value);
                    }
                  }}
                  min="0"
                  step="0.01"
                  className="text-base py-6 rounded-xl pl-8"
                />
              </div>
              <p className="text-xs text-gray-500">
                Maximum amount you&apos;re comfortable paying for this help.
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Estimated Hours
              </label>
              <Input
                type="number"
                placeholder="1.5"
                value={requestEstimatedHours}
                onChange={(e) => {
                  const value = e.target.value;
                  if (
                    value === "" ||
                    (!isNaN(value) && parseFloat(value) >= 0)
                  ) {
                    setRequestEstimatedHours(value);
                  }
                }}
                min="0"
                step="0.5"
                className="text-base py-3.5 rounded-xl"
              />
              <p className="text-xs text-gray-500">
                Rough estimate so helpers know how long to reserve.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">
                Categories / tags
              </label>
              <span className="text-xs text-gray-500">
                Choose what best fits your issue
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {requestCategoryOptions.map((category) => {
                const isSelected = requestCategories.includes(category);
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => toggleCategorySelection(category)}
                    className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm border transition-all ${
                      isSelected
                        ? "bg-gray-900 text-white border-gray-900"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                placeholder="Add your own tag and press Enter"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCategory();
                  }
                }}
                className="flex-1 rounded-xl"
              />
              <Button
                variant="outline"
                onClick={handleAddCategory}
                className="rounded-xl"
              >
                Add tag
              </Button>
            </div>

            {requestCategories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {requestCategories.map((category) => (
                  <Badge
                    key={category}
                    className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full flex items-center gap-1.5 text-xs"
                  >
                    {category}
                    <button
                      type="button"
                      onClick={() => toggleCategorySelection(category)}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}

            {requestError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {requestError}
              </div>
            )}
            {/* <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-sm text-gray-500">
                We&apos;ll notify helpers and track the status of your request.
              </p>
              <Button
                onClick={() => createHelpRequestMutation.mutate()}
                disabled={
                  !canSubmitRequest ||
                  createHelpRequestMutation.isLoading ||
                  !userEmail
                }
                className="bg-gray-900 hover:bg-gray-800 rounded-xl px-6"
              >
                {createHelpRequestMutation.isLoading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting...</span>
                  </div>
                ) : (
                  "Request Help"
                )}
              </Button>
            </div> */}
          </div>
        </div>

        <DialogFooter className="mt-2 px-6 pb-5 pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
          <p className="hidden sm:block text-xs text-gray-500">
            We&apos;ll notify helpers and keep you updated as they respond.
          </p>
          <div className="flex items-center gap-2 ml-auto">
            <Button
              variant="outline"
              onClick={() => {
                setShowAddDialog(false);
              }}
              className="rounded-xl px-4"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              className="bg-gray-900 hover:bg-gray-800 rounded-xl px-5"
              disabled={
                !canSubmitRequest ||
                isSubmitting ||
                createHelpRequestMutation.isPending ||
                createHelpRequestMutation.isLoading ||
                !userEmail
              }
            >
              {isSubmitting || createHelpRequestMutation.isPending || createHelpRequestMutation.isLoading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting...</span>
                </div>
              ) : (
                "Request Help"
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
