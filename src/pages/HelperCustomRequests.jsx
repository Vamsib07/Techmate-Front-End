import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  fetchHelpRequests,
  connectHelperToRequest,
  markRequestsAsViewed,
} from "@/api/helpRequestsApi";
import { getConversations } from "@/api/messagesApi";
import { getUserProfile } from "@/api/userApi";
import { sendMessage } from "@/api/messagesApi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  MessageSquare,
  Clock,
  DollarSign,
  Tag,
  Loader2,
  AlertCircle,
  Calendar,
  User,
  CheckCircle2,
  Send,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { useSocket } from "@/lib/SocketContext";

const statusBadgeStyles = {
  open: "bg-blue-50 text-blue-700 border border-blue-200",
  matched: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  in_progress: "bg-amber-50 text-amber-700 border border-amber-200",
  completed: "bg-green-50 text-green-700 border border-green-200",
  cancelled: "bg-red-50 text-red-700 border border-red-200",
};

export default function HelperCustomRequests() {
  const [isStartingConversation, setIsStartingConversation] = useState(null);
  const [showProposalDialog, setShowProposalDialog] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [proposalMessage, setProposalMessage] = useState("");
  const [expandedDescriptions, setExpandedDescriptions] = useState(new Set());
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { socket } = useSocket();

  const helperEmail =
    (typeof window !== "undefined" && localStorage.getItem("helper_email")) ||
    "";

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  // Listen for socket events to refresh custom requests
  useEffect(() => {
    if (!socket) return;

    const handleNewCustomRequest = () => {
      queryClient.invalidateQueries(["custom-help-requests"]);
      queryClient.invalidateQueries(["custom-help-requests-count"]);
    };

    const handleCustomRequestHelperResponded = () => {
      queryClient.invalidateQueries(["custom-help-requests"]);
      queryClient.invalidateQueries(["helper-conversations", helperEmail]);
    };

    const handleCustomRequestClosed = () => {
      queryClient.invalidateQueries(["custom-help-requests"]);
      queryClient.invalidateQueries(["custom-help-requests-count"]);
    };

    const handleCustomRequestReopened = () => {
      queryClient.invalidateQueries(["custom-help-requests"]);
      queryClient.invalidateQueries(["custom-help-requests-count"]);
    };

    socket.on("new_custom_request", handleNewCustomRequest);
    socket.on(
      "custom_request_helper_responded",
      handleCustomRequestHelperResponded,
    );
    socket.on("custom_request_closed", handleCustomRequestClosed);
    socket.on("custom_request_reopened", handleCustomRequestReopened);

    return () => {
      socket.off("new_custom_request", handleNewCustomRequest);
      socket.off(
        "custom_request_helper_responded",
        handleCustomRequestHelperResponded,
      );
      socket.off("custom_request_closed", handleCustomRequestClosed);
      socket.off("custom_request_reopened", handleCustomRequestReopened);
    };
  }, [socket, queryClient, helperEmail]);

  // Fetch open help requests (custom requests - those with title/description)
  const {
    data: customRequests = [],
    isLoading: requestsLoading,
    refetch: refetchCustomRequests,
  } = useQuery({
    queryKey: ["custom-help-requests"],
    queryFn: async () => {
      const allRequests = await fetchHelpRequests({ status: "open" });
      // Filter for custom requests (those with title or description)
      // Allow multiple helpers to respond, so we don't filter by helper_email
      return allRequests.filter(
        (req) => (req.title || req.description) && req.status === "open",
      );
    },
    enabled: !!helperEmail,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Mark requests as viewed when page is viewed
  useEffect(() => {
    if (customRequests.length > 0) {
      // Mark all visible custom requests as viewed
      const requestIds = customRequests.map((req) => req.id);
      markRequestsAsViewed(requestIds).catch((error) => {
        console.error("Error marking requests as viewed:", error);
      });
    }
  }, [customRequests]);

  // Get conversations to check which requests the helper has already responded to
  const { data: conversations = [] } = useQuery({
    queryKey: ["helper-conversations", helperEmail],
    queryFn: async () => {
      try {
        const response = await getConversations();
        return response.data || [];
      } catch (error) {
        console.error("Error fetching conversations:", error);
        return [];
      }
    },
    enabled: !!helperEmail,
  });

  // Helper function to check if helper has already responded to a request
  const hasHelperResponded = (requestId) => {
    return conversations.some((conv) => conv.help_request?.id === requestId);
  };

  // Get current helper user
  const { data: currentHelper } = useQuery({
    queryKey: ["helper-user", helperEmail],
    queryFn: () => getUserProfile(helperEmail),
    enabled: !!helperEmail,
  });

  const connectMutation = useMutation({
    mutationFn: ({ requestId, helperEmail }) =>
      connectHelperToRequest(requestId, helperEmail),
    onSuccess: () => {
      queryClient.invalidateQueries(["custom-help-requests"]);
      queryClient.invalidateQueries(["custom-help-requests-count"]);
      queryClient.invalidateQueries(["helper-conversations", helperEmail]);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to connect to request");
      setIsStartingConversation(null);
    },
  });

  const handleOpenProposalDialog = (request) => {
    setSelectedRequest(request);
    // Set a default proposal message
    setProposalMessage(
      `Hi! I saw your request about "${
        request.title || "your issue"
      }" and I'd like to help you. I have experience with this type of issue and can assist you. Let's discuss how I can help!`,
    );
    setShowProposalDialog(true);
  };

  const handleSendProposal = async () => {
    if (!selectedRequest || !proposalMessage.trim()) {
      toast.error("Please enter a proposal message");
      return;
    }

    if (!currentHelper) {
      toast.error("Unable to send proposal. Please try again.");
      return;
    }

    setIsStartingConversation(selectedRequest.id);

    try {
      // Step 1: Connect helper to the request
      await connectMutation.mutateAsync({
        requestId: selectedRequest.id,
        helperEmail,
      });

      // Step 2: Get customer user by email or phone
      // Use user_email if available, otherwise use user_phone
      const customerIdentifier = selectedRequest.user_email || selectedRequest.user_phone;
      
      if (!customerIdentifier) {
        toast.error("Customer identifier not found");
        setIsStartingConversation(null);
        setShowProposalDialog(false);
        return;
      }

      const customerUser = await getUserProfile(customerIdentifier);

      if (!customerUser) {
        toast.error("Customer not found");
        setIsStartingConversation(null);
        setShowProposalDialog(false);
        return;
      }

      // Step 3: Send proposal message via REST API (more reliable than socket)
      // Use a "system" message with structured JSON so the chat UI can
      // render special actions (Continue / Close) and control when typing
      // is enabled for both helper and customer.
      const proposalPayload = {
        kind: "proposal",
        text: proposalMessage.trim(),
        help_request_id: selectedRequest.id,
        // Include structured fields so chat UIs can render budget/time nicely.
        // Kept optional for backward compatibility.
        budget_cents:
          typeof selectedRequest.price_cents === "number"
            ? selectedRequest.price_cents
            : undefined,
        duration_minutes:
          typeof selectedRequest.duration_minutes === "number"
            ? selectedRequest.duration_minutes
            : undefined,
      };

      const messageResponse = await sendMessage({
        receiver_id: customerUser.id,
        message: JSON.stringify(proposalPayload),
        message_type: "system",
        help_request_id: selectedRequest.id,
      });

      const sentMessage = messageResponse.data || messageResponse;

      // Note: We don't emit via socket here because REST API already creates the message
      // Socket will handle real-time updates through the normal message flow

      // Step 4: Invalidate conversations to refresh the list for both helper and customer
      await queryClient.invalidateQueries(["helper-conversations"]);
      await queryClient.invalidateQueries(["conversations"]);

      // Small delay to ensure message is saved and conversations are updated
      await new Promise((resolve) => setTimeout(resolve, 800));

      // Close dialog and reset state
      setShowProposalDialog(false);
      setProposalMessage("");
      setSelectedRequest(null);

      toast.success("Proposal sent! Redirecting to messages...");

      // Step 5: Navigate to messages page with customer identifier (email or phone) and help request ID
      setTimeout(() => {
        const customerIdentifier = selectedRequest.user_email || selectedRequest.user_phone;
        navigate(
          createPageUrl("HelperMessages") +
            `?customerEmail=${encodeURIComponent(customerIdentifier || '')}&helpRequestId=${selectedRequest.id}`,
        );
      }, 300);
    } catch (error) {
      console.error("Error sending proposal:", error);

      // Detect auth failures (token missing/expired) and send the user to log
      // back in. The backend returns 401 for missing tokens and 403 for
      // invalid/expired ones, so handle both.
      const status = error?.response?.status || error?.status;
      const backendMessage =
        error?.response?.data?.message || error?.message;

      if (status === 401 || status === 403) {
        toast.error("Your session has expired. Please log in again.");
        setIsStartingConversation(null);
        setShowProposalDialog(false);
        // Clear stale credentials and redirect to helper login
        localStorage.removeItem("token");
        localStorage.removeItem("helper_email");
        localStorage.removeItem("role");
        setTimeout(() => {
          navigate(createPageUrl("HelperLogin"));
        }, 800);
        return;
      }

      toast.error(backendMessage || "Failed to send proposal. Please try again.");
      setIsStartingConversation(null);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));

    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return date.toLocaleDateString();
  };

  // Render truncated description with "see more" functionality
  const renderTruncatedDescription = (description, requestId, maxLength = 100) => {
    if (!description) return "No description provided";
    
    const MAX_LENGTH = maxLength;
    const isExpanded = expandedDescriptions.has(requestId);
    const isLong = description.length > MAX_LENGTH;
    
    if (!isLong) {
      return description;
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
          <span className="break-words word-break break-all">{description}</span>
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
      const truncated = description.substring(0, MAX_LENGTH);
      return (
        <>
          <span className="break-words word-break break-all">{truncated}</span>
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

  if (!helperEmail) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-50 to-white p-6">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Login Required
            </h2>
            <p className="text-gray-600 mb-6">
              You need to be logged in as a helper to view custom help requests.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Custom Help Requests
          </h1>
          <p className="text-gray-600">
            Browse custom help requests from customers. Start a conversation to
            help them.
          </p>
        </div>

        {/* Requests List */}
        {requestsLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          </div>
        ) : customRequests.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                No Custom Requests Available
              </h3>
              <p className="text-gray-600">
                There are no open custom help requests at the moment. Check back
                later!
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {customRequests.map((request, index) => {
              const statusClass =
                statusBadgeStyles[request.status] || statusBadgeStyles.open;
              const isProcessing = isStartingConversation === request.id;
              const hasResponded = hasHelperResponded(request.id);

              return (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                >
                  <Card className="group bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden">
                    <CardContent className="p-6">
                      <div className="flex flex-col xl:flex-row gap-8">
                        {/* LEFT CONTENT */}
                        <div className="flex-1 space-y-5 min-w-0">
                          {/* Header */}
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <h3 className="text-xl font-semibold text-gray-900 mb-2 break-words overflow-hidden leading-relaxed">
                                {renderTruncatedDescription(
                                  request.title || "Help Request",
                                  `title-${request.id}`,
                                  80
                                )}
                              </h3>
                              <p className="text-gray-600 text-sm leading-relaxed break-words overflow-hidden">
                                {renderTruncatedDescription(
                                  request.description,
                                  `desc-${request.id}`
                                )}
                              </p>
                            </div>

                            <Badge
                              variant={"secondary"}
                              className={`cursor-pointer capitalize px-3 py-1 text-xs rounded-full ${statusClass}`}
                            >
                              {request.status?.replace("_", " ")}
                            </Badge>
                          </div>

                          {/* Categories */}
                          {request.categories &&
                            request.categories.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {request.categories.map((category, idx) => (
                                  <Badge
                                    key={idx}
                                    variant="outline"
                                    className="bg-gray-50 text-gray-700 border-gray-200 rounded-full px-3 py-1 text-xs"
                                  >
                                    <Tag className="w-3 h-3 mr-1" />
                                    {category}
                                  </Badge>
                                ))}
                              </div>
                            )}

                          {/* Budget & Time */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {request.price_cents && (
                              <div className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-br from-blue-50 to-blue-100/50 border border-blue-100">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                  <DollarSign className="w-5 h-5 text-blue-600" />
                                </div>
                                <div>
                                  <p className="text-xs text-gray-500 uppercase tracking-wide">
                                    Budget
                                  </p>
                                  <p className="text-lg font-semibold text-gray-900">
                                    ${(request.price_cents / 100).toFixed(2)}
                                  </p>
                                </div>
                              </div>
                            )}

                            {request.duration_minutes && (
                              <div className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-emerald-100/50 border border-emerald-100">
                                <div className="p-2 bg-emerald-100 rounded-lg">
                                  <Clock className="w-5 h-5 text-emerald-600" />
                                </div>
                                <div>
                                  <p className="text-xs text-gray-500 uppercase tracking-wide">
                                    Estimated Time
                                  </p>
                                  <p className="text-lg font-semibold text-gray-900">
                                    {request.duration_minutes >= 60
                                      ? `${(request.duration_minutes / 60).toFixed(1)} hours`
                                      : `${request.duration_minutes} minutes`}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Meta Info */}
                          <div className="flex flex-wrap items-center gap-6 text-sm text-gray-500 pt-2 border-t border-gray-100">
                            <div className="flex items-center gap-2">
                              <User className="w-4 h-4" />
                              <span className="font-medium text-gray-700">
                                {request.user_email || request.user_phone || "N/A"}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4" />
                              <span>
                                Posted {formatDate(request.createdAt)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* RIGHT ACTION SECTION */}
                        <div className="xl:w-64 flex flex-col justify-between bg-gray-50/60 rounded-xl p-5 border border-gray-100">
                          {hasResponded ? (
                            <>
                              <Button
                                onClick={() => {
                                  const customerIdentifier = request.user_email || request.user_phone;
                                  navigate(
                                    createPageUrl("HelperMessages") +
                                      `?customerEmail=${encodeURIComponent(customerIdentifier || '')}&helpRequestId=${request.id}`,
                                  );
                                }}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white w-full rounded-xl shadow-md"
                                size="lg"
                              >
                                <MessageSquare className="w-4 h-4 mr-2" />
                                View Conversation
                              </Button>

                              <p className="text-xs text-emerald-600 text-center mt-3 font-medium">
                                You've already responded
                              </p>
                            </>
                          ) : (
                            <>
                              <Button
                                onClick={() =>
                                  handleOpenProposalDialog(request)
                                }
                                disabled={
                                  isStartingConversation === request.id ||
                                  connectMutation.isPending
                                }
                                className="bg-blue-600 hover:bg-blue-700 text-white w-full rounded-xl shadow-md"
                                size="lg"
                              >
                                <FileText className="w-4 h-4 mr-2" />
                                Send Proposal
                              </Button>

                              <p className="text-xs text-gray-500 text-center mt-3">
                                Write a proposal message to the customer
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Send Proposal Dialog */}
      <Dialog open={showProposalDialog} onOpenChange={setShowProposalDialog}>
        <DialogContent className="sm:max-w-2xl max-w-[95vw] p-0 gap-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6 pb-4 flex-shrink-0">
            <DialogTitle className="flex items-center gap-2 break-words">
              <FileText className="w-5 h-5 text-blue-600 flex-shrink-0" />
              <span className="break-words">Send Proposal</span>
            </DialogTitle>
            <DialogDescription className="break-words">
              Write a proposal message to the customer. This will start a
              conversation and connect you to their help request.
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="px-6 pb-6 space-y-4 overflow-y-auto max-h-[calc(100vh-280px)] min-w-0">
              {/* Request Info Card */}
              <Card className="border border-gray-200 shadow-sm min-w-0 max-w-full overflow-hidden">
                <CardContent className="p-5 min-w-0">
                  <div className="space-y-3 min-w-0">
                    <div className="min-w-0">
                      <h4 className="font-semibold text-gray-900 mb-2 break-words overflow-hidden text-base min-w-0">
                        {renderTruncatedDescription(
                          selectedRequest.title || "Help Request",
                          `title-${selectedRequest.id}`,
                          80
                        )}
                      </h4>
                      <div className="text-sm text-gray-600 break-words overflow-hidden leading-relaxed min-w-0 word-break break-all">
                        {renderTruncatedDescription(
                          selectedRequest.description,
                          `desc-${selectedRequest.id}`
                        )}
                      </div>
                    </div>
                    {selectedRequest.price_cents && (
                      <div className="flex items-center gap-2 pt-2 border-t border-gray-100 flex-wrap">
                        <DollarSign className="w-4 h-4 text-gray-500 flex-shrink-0" />
                        <span className="text-sm text-gray-700 font-medium break-words">
                          Budget: ${(selectedRequest.price_cents / 100).toFixed(2)}
                        </span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Proposal Message Card */}
              <Card className="border border-gray-200 shadow-sm min-w-0 max-w-full overflow-hidden">
                <CardContent className="p-5 min-w-0">
                  <div className="space-y-3 min-w-0">
                    <label className="text-sm font-medium text-gray-700 block break-words">
                      Your Proposal Message
                    </label>
                    <Textarea
                      placeholder="Write your proposal message here. Explain how you can help, your experience, and what you'll do..."
                      value={proposalMessage}
                      onChange={(e) => setProposalMessage(e.target.value)}
                      className="min-h-[180px] text-base resize-none border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full max-w-full break-words"
                      autoFocus
                    />
                    <p className="text-xs text-gray-500 break-words">
                      {proposalMessage.length} characters
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <DialogFooter className="px-6 pb-6 pt-4 border-t border-gray-200 bg-gray-50 flex-shrink-0 flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowProposalDialog(false);
                setProposalMessage("");
                setSelectedRequest(null);
              }}
              disabled={isStartingConversation !== null}
              className="rounded-lg flex-shrink-0"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendProposal}
              disabled={
                !proposalMessage.trim() ||
                isStartingConversation !== null ||
                connectMutation.isPending
              }
              className="bg-blue-600 hover:bg-blue-700 rounded-lg flex-shrink-0"
            >
              {isStartingConversation !== null ? (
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
