import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useSearchParams } from "react-router-dom";
import { createPageUrl, getUserIdentifierFromStorage, getUserIdentifier, isEmail } from "@/utils";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Monitor,
  Search,
  Send,
  Paperclip,
  Image,
  Video as VideoIcon,
  MoreVertical,
  ArrowLeft,
  User,
  MessageSquare,
  DollarSign,
  Edit2,
  Trash2,
  X,
  Check,
  Loader2,
  Download,
} from "lucide-react";
import { format } from "date-fns";
import {
  getConversations,
  getMessages,
  markMessagesAsRead,
  deleteMessage,
  updateMessage,
  deleteConversation,
  uploadImageMessage,
  uploadFileMessage,
} from "@/api/messagesApi";
import { getUserProfile } from "@/api/userApi";
import { useSocket } from "@/lib/SocketContext";
import { toast } from "sonner";
import { sendTip, createZoomMeeting } from "@/api/paymentsApi";
import { getHelperReviews } from "@/api/reviewsApi";
import { getDealsBetweenUsers, respondToDeal, negotiateDeal, completeDeal } from "@/api/dealsApi";
import TipModal from "@/components/TipModal";
import ReviewSubmissionModal from "@/components/review/ReviewSubmissionModal";
import DealMessageBubble from "@/components/deals/DealMessageBubble";
import { NegotiateDealModal, DealsListModal } from "@/components/deals/DealModals";
import { useNavigate } from "react-router-dom";
import { Handshake } from "lucide-react";

export default function Inbox() {
  const [searchParams] = useSearchParams();
  const helperEmailParam = searchParams.get("helperEmail");
  const helperUserIdParam = searchParams.get("helperUserId");
  const navigate = useNavigate();

  const [selectedConversation, setSelectedConversation] = useState(null);
  const [message, setMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [newConversationHelper, setNewConversationHelper] = useState(null);
  const [showTipModal, setShowTipModal] = useState(false);
  const [isTipping, setIsTipping] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editMessageText, setEditMessageText] = useState("");
  const [showDeleteConversationConfirm, setShowDeleteConversationConfirm] =
    useState(false);
  const [messageToDelete, setMessageToDelete] = useState(null);
  const [showSessionEndedModal, setShowSessionEndedModal] = useState(false);
  const [showPostCallReviewModal, setShowPostCallReviewModal] = useState(false);
  const [postCallHelperEmail, setPostCallHelperEmail] = useState(null);
  const messagesEndRef = useRef(null);
  const queryClient = useQueryClient();
  const typingTimeoutRef = useRef(null);
  const videoCallPollRef = useRef(null);
  const { socket, isConnected } = useSocket();
  const [isSendingProposalDecision, setIsSendingProposalDecision] =
    useState(false);
  const [showNegotiateModal, setShowNegotiateModal] = useState(false);
  const [negotiatingDeal, setNegotiatingDeal] = useState(null);
  const [isNegotiating, setIsNegotiating] = useState(false);
  const [showDealsListModal, setShowDealsListModal] = useState(false);
  const [dealsBetween, setDealsBetween] = useState([]);
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showZoomLinkModal, setShowZoomLinkModal] = useState(false);
  const [zoomLinkInput, setZoomLinkInput] = useState("");
  const [isGeneratingZoom, setIsGeneratingZoom] = useState(false);

  // Get current user
  const userEmail = getUserIdentifierFromStorage();
  const { data: currentUser } = useQuery({
    queryKey: ["user", userEmail],
    queryFn: () => getUserProfile(userEmail),
    enabled: !!userEmail,
  });
  const userRole =
    currentUser?.role || localStorage.getItem("role") || "customer";
  const isCustomer = userRole === "customer";

  // Fetch helper info if helperEmail parameter is provided
  const { data: helperToMessage } = useQuery({
    queryKey: ["helper-to-message", helperEmailParam],
    queryFn: () => getUserProfile(helperEmailParam),
    enabled: !!helperEmailParam,
  });

  // Get conversations
  const { data: conversationsData, refetch: refetchConversations } = useQuery({
    queryKey: ["conversations"],
    queryFn: getConversations,
    enabled: !!currentUser,
  });

  const conversations = conversationsData?.data || [];

  // Auto-select conversation or create new one when helper parameter is present
  useEffect(() => {
    if (helperToMessage && currentUser && conversations.length >= 0) {
      const targetId = helperUserIdParam ? Number(helperUserIdParam) : null;
      const existingConv = conversations.find((conv) =>
        targetId
          ? conv.user.id === targetId
          : conv.user.email === helperToMessage.email
      );

      if (existingConv) {
        setSelectedConversation(existingConv);
        setNewConversationHelper(null);
      } else {
        setNewConversationHelper(helperToMessage);
        setSelectedConversation({
          user: helperToMessage,
          last_message: null,
          unread_count: 0,
          help_request: null,
          isNew: true,
        });
        setMessages([]);
      }
    }
  }, [helperToMessage, currentUser, conversations, helperUserIdParam]);

  // Initialize Socket.io listeners
  useEffect(() => {
    if (!currentUser || !socket) return;

    // Listen for new messages
    const handleNewMessage = (newMessage) => {
      // Only add if not already in messages (avoid duplicates)
      setMessages((prev) => {
        const exists = prev.some((m) => m.id === newMessage.id);
        if (exists) return prev;
        return [...prev, newMessage];
      });
      refetchConversations();

      // Show notification if message is from current conversation
      if (
        selectedConversation &&
        (newMessage.sender_id === selectedConversation.user.id ||
          newMessage.receiver_id === selectedConversation.user.id)
      ) {
        // Auto-scroll to bottom
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 100);
      } else {
        toast.info(`New message from ${newMessage.sender.name}`);
      }
    };

    // Listen for message sent confirmation
    const handleMessageSent = (sentMessage) => {
      // Replace optimistic message with real one from server
      setMessages((prev) => {
        const filtered = prev.filter(
          (m) => !m.id.toString().startsWith("temp-"),
        );
        return [...filtered, sentMessage];
      });
      refetchConversations();
    };

    // Listen for typing indicators
    const handleUserTyping = ({ user_id, is_typing }) => {
      setTypingUsers((prev) => {
        const newSet = new Set(prev);
        if (is_typing) {
          newSet.add(user_id);
        } else {
          newSet.delete(user_id);
        }
        return newSet;
      });
    };

    // Listen for messages read events to update conversations
    const handleMessagesRead = () => {
      refetchConversations();
    };

    // Listen for message updates
    const handleMessageUpdated = (updatedMessage) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === updatedMessage.id ? updatedMessage : msg,
        ),
      );
      refetchConversations();
    };

    // Listen for message deletions
    const handleMessageDeleted = ({ message_id }) => {
      setMessages((prev) => prev.filter((msg) => msg.id !== message_id));
      refetchConversations();
    };

    // Listen for conversation deletions
    const handleConversationDeleted = ({ other_user_id }) => {
      if (selectedConversation?.user.id === other_user_id) {
        setSelectedConversation(null);
        setMessages([]);
      }
      refetchConversations();
    };

    socket.on("new_message", handleNewMessage);
    socket.on("message_sent", handleMessageSent);
    socket.on("user_typing", handleUserTyping);
    socket.on("messages_read", handleMessagesRead);
    socket.on("message_updated", handleMessageUpdated);
    socket.on("message_deleted", handleMessageDeleted);
    socket.on("conversation_deleted", handleConversationDeleted);

    return () => {
      socket.off("new_message", handleNewMessage);
      socket.off("message_sent", handleMessageSent);
      socket.off("user_typing", handleUserTyping);
      socket.off("messages_read", handleMessagesRead);
      socket.off("message_updated", handleMessageUpdated);
      socket.off("message_deleted", handleMessageDeleted);
      socket.off("conversation_deleted", handleConversationDeleted);
    };
  }, [currentUser, socket, selectedConversation, refetchConversations]);

  // Load messages when conversation is selected
  useEffect(() => {
    if (selectedConversation && currentUser && !selectedConversation.isNew) {
      const loadMessages = async () => {
        setIsLoadingMessages(true);
        try {
          const response = await getMessages(selectedConversation.user.id);
          setMessages(response.data || []);

          // Mark messages as read when conversation is viewed
          // Only mark messages sent by the other user (not our own messages)
          if (selectedConversation.user.id) {
            try {
              await markMessagesAsRead(selectedConversation.user.id);
              // Refetch conversations to update unread counts
              refetchConversations();
            } catch (error) {
              console.error("Error marking messages as read:", error);
            }
          }

          refetchConversations();
        } catch (error) {
          console.error("Error loading messages:", error);
        } finally {
          setIsLoadingMessages(false);
        }
      };
      loadMessages();
    } else if (selectedConversation && selectedConversation.isNew) {
      // For new conversations, start with empty messages
      setMessages([]);
      setIsLoadingMessages(false);
    }
  }, [selectedConversation, currentUser, refetchConversations]);

  // Auto-scroll to bottom when messages change.
  // Use "instant" right after loading finishes so the user lands at the
  // latest message immediately; use "smooth" for new messages added later.
  const wasLoadingRef = useRef(false);
  useEffect(() => {
    if (isLoadingMessages) {
      wasLoadingRef.current = true;
      return;
    }
    if (wasLoadingRef.current) {
      wasLoadingRef.current = false;
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "instant" });
      }, 50);
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoadingMessages]);

  // Detect when user returns from a Jitsi video call tab
  useEffect(() => {
    const showModalIfCallEnded = () => {
      if (sessionStorage.getItem("techmate_video_call_active")) {
        sessionStorage.removeItem("techmate_video_call_active");
        if (videoCallPollRef.current) {
          clearInterval(videoCallPollRef.current);
          videoCallPollRef.current = null;
        }
        setShowSessionEndedModal(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        showModalIfCallEnded();
      }
    };

    const handleFocus = () => {
      showModalIfCallEnded();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      if (videoCallPollRef.current) {
        clearInterval(videoCallPollRef.current);
        videoCallPollRef.current = null;
      }
    };
  }, []);

  // When a video call ends: send "session ended" message, then show review modal if applicable
  useEffect(() => {
    if (!showSessionEndedModal) return;
    if (!socket || !currentUser || !selectedConversation) return;

    setShowSessionEndedModal(false);

    const payload = JSON.stringify({
      kind: "session_ended",
      text: "Video call session has ended",
    });

    const optimisticMessage = {
      id: `temp-session-ended-${Date.now()}`,
      sender_id: currentUser.id,
      receiver_id: selectedConversation.user.id,
      message: payload,
      message_type: "system",
      is_read: false,
      createdAt: new Date().toISOString(),
      sender: {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        profile_picture_url: currentUser.profile_picture_url,
      },
    };

    setMessages((prev) => [...prev, optimisticMessage]);

    socket.emit("send_message", {
      receiver_id: selectedConversation.user.id,
      message: payload,
      message_type: "system",
      help_request_id: selectedConversation.help_request?.id,
    });

    // Get helper identifier (email or mobile)
    const helperIdentifier = getUserIdentifier(selectedConversation.user);
    (async () => {
      try {
        const reviews = await getHelperReviews({
          helper_email: helperIdentifier,
        });
        const reviewsList = Array.isArray(reviews) ? reviews : [];
        const alreadyReviewed = reviewsList.some(
          (r) => r.reviewer?.id === currentUser.id,
        );
        if (!alreadyReviewed) {
          setPostCallHelperEmail(helperIdentifier);
          setShowPostCallReviewModal(true);
        }
      } catch (err) {
        console.error("Error checking reviews:", err);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showSessionEndedModal]);

  const handleSend = () => {
    if (!message.trim() || !selectedConversation || !currentUser || !socket)
      return;
    const messageToSend = message.trim();

    // Optimistically add message to UI immediately
    const optimisticMessage = {
      id: `temp-${Date.now()}`,
      sender_id: currentUser.id,
      receiver_id: selectedConversation.user.id,
      message: messageToSend,
      message_type: "text",
      is_read: false,
      createdAt: new Date().toISOString(),
      sender: {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        profile_picture_url: currentUser.profile_picture_url,
      },
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setMessage("");

    socket.emit("send_message", {
      receiver_id: selectedConversation.user.id,
      message: messageToSend,
      message_type: "text",
      help_request_id: selectedConversation.help_request?.id,
    });

    // If this was a new conversation, mark it as no longer new
    if (selectedConversation.isNew) {
      setSelectedConversation((prev) => ({ ...prev, isNew: false }));
      setNewConversationHelper(null);
      // Refetch conversations to show the new one in the list
      setTimeout(() => refetchConversations(), 1000);
    }

    // Stop typing indicator
    socket.emit("typing_stop", { receiver_id: selectedConversation.user.id });
  };

  const handleTyping = (e) => {
    setMessage(e.target.value);

    if (!selectedConversation || !currentUser || !socket) return;

    if (e.target.value.trim()) {
      socket.emit("typing_start", {
        receiver_id: selectedConversation.user.id,
      });

      // Clear previous timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Set timeout to stop typing indicator
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit("typing_stop", {
          receiver_id: selectedConversation.user.id,
        });
      }, 2000);
    }
  };

  const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

  const handleSelectImageClick = () => {
    if (!selectedConversation || isChatLocked) return;
    imageInputRef.current?.click();
  };

  const handleSelectFileClick = () => {
    if (!selectedConversation || isChatLocked) return;
    fileInputRef.current?.click();
  };

  const handleImageSelected = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !selectedConversation || !currentUser) return;

    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error("File is too large. Maximum size is 5MB.");
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file.");
      return;
    }

    setIsUploading(true);
    try {
      const optimisticId = `temp-image-${Date.now()}`;
      const objectUrl = URL.createObjectURL(file);
      const optimisticMessage = {
        id: optimisticId,
        sender_id: currentUser.id,
        receiver_id: selectedConversation.user.id,
        message: JSON.stringify({
          url: objectUrl,
          name: file.name,
          size: file.size,
          mimetype: file.type,
          isLocalPreview: true,
        }),
        message_type: "image",
        is_read: false,
        createdAt: new Date().toISOString(),
        sender: {
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          profile_picture_url: currentUser.profile_picture_url,
        },
      };

      setMessages((prev) => [...prev, optimisticMessage]);

      const response = await uploadImageMessage(
        selectedConversation.user.id,
        file,
        selectedConversation.help_request?.id,
      );

      const created = response.data || response;

      setMessages((prev) => {
        const withoutTemp = prev.filter((m) => m.id !== optimisticId);
        const exists = withoutTemp.some((m) => m.id === created.id);
        return exists ? withoutTemp : [...withoutTemp, created];
      });
    } catch (error) {
      console.error("Error uploading image message:", error);
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to upload image.";
      toast.error(errorMessage);
      setMessages((prev) => prev.filter((m) => !String(m.id).startsWith("temp-image-")));
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelected = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !selectedConversation || !currentUser) return;

    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error("File is too large. Maximum size is 5MB.");
      return;
    }

    setIsUploading(true);
    try {
      const optimisticId = `temp-file-${Date.now()}`;
      const optimisticMessage = {
        id: optimisticId,
        sender_id: currentUser.id,
        receiver_id: selectedConversation.user.id,
        message: JSON.stringify({
          url: "",
          name: file.name,
          size: file.size,
          mimetype: file.type,
          isUploading: true,
        }),
        message_type: "file",
        is_read: false,
        createdAt: new Date().toISOString(),
        sender: {
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          profile_picture_url: currentUser.profile_picture_url,
        },
      };

      setMessages((prev) => [...prev, optimisticMessage]);

      const response = await uploadFileMessage(
        selectedConversation.user.id,
        file,
        selectedConversation.help_request?.id,
      );

      const created = response.data || response;

      setMessages((prev) => {
        const withoutTemp = prev.filter((m) => m.id !== optimisticId);
        const exists = withoutTemp.some((m) => m.id === created.id);
        return exists ? withoutTemp : [...withoutTemp, created];
      });
    } catch (error) {
      console.error("Error uploading file message:", error);
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to upload file.";
      toast.error(errorMessage);
      setMessages((prev) => prev.filter((m) => !String(m.id).startsWith("temp-file-")));
    } finally {
      setIsUploading(false);
    }
  };

  // Handle sending Zoom meeting link as a message (auto-generate)
  const handleSendZoomLink = async (linkType) => {
    if (!selectedConversation || !currentUser || !socket) return;

    if (linkType === "auto") {
      // Auto-generate Zoom meeting link via API
      setIsGeneratingZoom(true);
      try {
        const result = await createZoomMeeting({
          helpRequestId: selectedConversation.help_request?.id,
          helperName: currentUser.name || currentUser.first_name,
          duration: 60,
        });

        // Use the pre-formatted share message from the API
        const messageText = result.shareMessage || `Join my Zoom meeting:\n${result.joinUrl}`;

        // Optimistically add message to UI immediately
        const optimisticMessage = {
          id: `temp-${Date.now()}`,
          sender_id: currentUser.id,
          receiver_id: selectedConversation.user.id,
          message: messageText,
          message_type: "text",
          is_read: false,
          createdAt: new Date().toISOString(),
          sender: {
            id: currentUser.id,
            name: currentUser.name,
            email: currentUser.email,
            profile_picture_url: currentUser.profile_picture_url,
          },
        };

        setMessages((prev) => [...prev, optimisticMessage]);

        socket.emit("send_message", {
          receiver_id: selectedConversation.user.id,
          message: messageText,
          message_type: "text",
          help_request_id: selectedConversation.help_request?.id,
        });

        // The creator joins as host via start_url; the other party joins
        // as participant via the join_url we just sent in chat.
        if (result.startUrl) {
          window.open(result.startUrl, "_blank", "noopener,noreferrer");
        }

        toast.success("Zoom meeting created! Opening as host...");
      } catch (error) {
        console.error("Error creating Zoom meeting:", error);
        // If Zoom API fails, fall back to manual paste modal
        toast.error(error.message || "Failed to create Zoom meeting. Please paste a link manually.");
        setShowZoomLinkModal(true);
      } finally {
        setIsGeneratingZoom(false);
      }
    } else if (linkType === "paste") {
      // Open modal to paste a Zoom link manually
      setShowZoomLinkModal(true);
    }
  };

  const handleConfirmZoomLink = () => {
    if (!zoomLinkInput.trim() || !selectedConversation || !socket) {
      toast.error("Please enter a valid Zoom meeting link");
      return;
    }

    // Validate it looks like a Zoom link
    const zoomUrlPattern = /zoom\.(us|com)/i;
    if (!zoomUrlPattern.test(zoomLinkInput)) {
      toast.error("Please enter a valid Zoom meeting link");
      return;
    }

    const messageText = `Join my Zoom meeting:\n${zoomLinkInput.trim()}\n\nClick the link above to join the video call.`;

    // Optimistically add message to UI immediately
    const optimisticMessage = {
      id: `temp-${Date.now()}`,
      sender_id: currentUser.id,
      receiver_id: selectedConversation.user.id,
      message: messageText,
      message_type: "text",
      is_read: false,
      createdAt: new Date().toISOString(),
      sender: {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        profile_picture_url: currentUser.profile_picture_url,
      },
    };

    setMessages((prev) => [...prev, optimisticMessage]);

    socket.emit("send_message", {
      receiver_id: selectedConversation.user.id,
      message: messageText,
      message_type: "text",
      help_request_id: selectedConversation.help_request?.id,
    });

    toast.success("Zoom meeting link sent!");
    setShowZoomLinkModal(false);
    setZoomLinkInput("");
  };

  const handleTip = async (tipData) => {
    if (!selectedConversation || !currentUser) return;

    setIsTipping(true);
    try {
      // Get customer identifier (email or mobile)
      const customerIdentifier = getUserIdentifier(currentUser);
      // Get helper identifier (email or mobile)
      const helperIdentifier = getUserIdentifier(selectedConversation.user);

      // Build payload with email or mobile fields based on identifier type
      const tipPayload = {
        amount_cents: tipData.amount_cents,
      };

      // Add customer email or mobile
      if (isEmail(customerIdentifier)) {
        tipPayload.customer_email = customerIdentifier;
      } else {
        tipPayload.customer_mobile = customerIdentifier;
      }

      // Add helper email or mobile
      if (isEmail(helperIdentifier)) {
        tipPayload.helper_email = helperIdentifier;
      } else {
        tipPayload.helper_mobile = helperIdentifier;
      }

      const result = await sendTip(tipPayload);

      if (result.paid) {
        // Tip paid successfully from wallet
        toast.success(
          `Tip of $${(tipData.amount_cents / 100).toFixed(
            2,
          )} sent successfully!`,
        );
        setShowTipModal(false);
      } else if (result.checkout_url) {
        // Need to redirect to checkout
        setShowTipModal(false);
        window.location.href = result.checkout_url;
      } else {
        toast.error("Failed to process tip. Please try again.");
      }
    } catch (error) {
      console.error("Error sending tip:", error);
      toast.error(error.message || "Failed to send tip. Please try again.");
    } finally {
      setIsTipping(false);
    }
  };

  const handleEditMessage = (msg) => {
    setEditingMessageId(msg.id);
    setEditMessageText(msg.message);
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditMessageText("");
  };

  const handleSaveEdit = async () => {
    if (!editMessageText.trim() || !editingMessageId) return;

    try {
      await updateMessage(editingMessageId, editMessageText.trim());
      setEditingMessageId(null);
      setEditMessageText("");
      toast.success("Message updated successfully");
    } catch (error) {
      console.error("Error updating message:", error);
      toast.error(
        error.message ||
          "Failed to update message. You can only edit messages within 5 minutes of sending.",
      );
    }
  };

  const handleDeleteMessage = (messageId) => {
    setMessageToDelete(messageId);
  };

  const confirmDeleteMessage = async () => {
    if (!messageToDelete) return;

    try {
      await deleteMessage(messageToDelete);
      toast.success("Message deleted successfully");
      setMessageToDelete(null);
    } catch (error) {
      console.error("Error deleting message:", error);
      toast.error(error.message || "Failed to delete message");
      setMessageToDelete(null);
    }
  };

  const handleDeleteConversation = async () => {
    if (!selectedConversation || !currentUser) return;

    try {
      await deleteConversation(selectedConversation.user.id);
      setSelectedConversation(null);
      setMessages([]);
      setShowDeleteConversationConfirm(false);
      toast.success("Conversation deleted successfully");
    } catch (error) {
      console.error("Error deleting conversation:", error);
      toast.error(error.message || "Failed to delete conversation");
    }
  };

  // Check if message can be edited (within 5 minutes)
  const canEditMessage = (msg) => {
    if (!msg.createdAt || msg.sender_id !== currentUser?.id) return false;
    const messageAge = Date.now() - new Date(msg.createdAt).getTime();
    const fiveMinutesInMs = 5 * 60 * 1000;
    return messageAge <= fiveMinutesInMs;
  };

  // Include new conversation helper in the list if present
  let allConversations = [...conversations];
  if (
    newConversationHelper &&
    !conversations.some((c) => c.user.email === newConversationHelper.email)
  ) {
    allConversations.unshift({
      user: newConversationHelper,
      last_message: null,
      unread_count: 0,
      help_request: null,
      isNew: true,
    });
  }

  const filteredConversations = allConversations.filter(
    (conv) =>
      conv.user?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.user?.email?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Safely parse a structured system message (used for proposals, etc.)
  const parseSystemMessage = (msg) => {
    if (!msg || msg.message_type !== "system" || !msg.message) return null;
    try {
      const parsed = JSON.parse(msg.message);
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  };

  // Compute proposal state for the current conversation.
  // - pendingProposalId: id of the latest proposal without a response
  // - lastDecision: "continue" | "close" | null (for the latest proposal)
  const proposalState = useMemo(() => {
    let lastProposalId = null;
    let lastDecision = null;

    messages.forEach((m) => {
      const data = parseSystemMessage(m);
      if (!data) return;

      if (data.kind === "proposal") {
        // New proposal replaces any previous one
        lastProposalId = m.id;
        lastDecision = null;
      } else if (data.kind === "proposal_response" && lastProposalId) {
        // Decision applies to the latest proposal
        lastDecision = data.decision || null;
      }
    });

    return {
      pendingProposalId:
        lastProposalId && !lastDecision ? lastProposalId : null,
      lastDecision,
    };
  }, [messages]);

  const hasPendingProposal = !!proposalState.pendingProposalId;
  const isProposalClosed = proposalState.lastDecision === "close";

  // While a proposal is pending OR explicitly closed, lock the chat input
  const isChatLocked = hasPendingProposal || isProposalClosed;

  const handleVideoCallLinkClick = (e, url) => {
    e.preventDefault();
    sessionStorage.setItem("techmate_video_call_active", "true");

    // Open the video call in a popup window so it has a fixed viewport
    // (controls stay visible, no app chrome/scroll), and so we can detect
    // when the user ends the call by watching for the window to close.
    const width = 1100;
    const height = 720;
    const left = window.screenX + Math.max(0, (window.outerWidth - width) / 2);
    const top = window.screenY + Math.max(0, (window.outerHeight - height) / 2);
    const features = `width=${width},height=${height},left=${left},top=${top},popup=yes,noopener=no,noreferrer=no,resizable=yes,scrollbars=no`;

    // Append popup=1 so VideoCall page can skip the landing screen and
    // behave as an embedded call experience.
    let popupUrl = url;
    try {
      const parsed = new URL(url, window.location.origin);
      parsed.searchParams.set("popup", "1");
      popupUrl = parsed.toString();
    } catch {
      // If URL parsing fails, fall back to appending manually
      popupUrl = url + (url.includes("?") ? "&" : "?") + "popup=1";
    }

    const callWindow = window.open(popupUrl, "techmate_video_call", features);

    if (callWindow) {
      if (videoCallPollRef.current) {
        clearInterval(videoCallPollRef.current);
      }
      videoCallPollRef.current = setInterval(() => {
        if (callWindow.closed) {
          clearInterval(videoCallPollRef.current);
          videoCallPollRef.current = null;
          if (sessionStorage.getItem("techmate_video_call_active")) {
            sessionStorage.removeItem("techmate_video_call_active");
            setShowSessionEndedModal(true);
          }
        }
      }, 1000);
    }
  };

  // Render message text with clickable links
  const renderMessageText = (text, isMe = false) => {
    if (!text) return null;
    const urlRegex = /(https?:\/\/[^\s]+)/gi;
    return text.split(urlRegex).map((part, idx) => {
      if (part.match(urlRegex)) {
        const isCheckoutLink = part.includes("/PaymentCheckout");
        const isJitsiLink = part.includes("jitsi.riot.im");
        // Agora calls (and any Jitsi fallback) go through our own /VideoCall page.
        // Treat that as a video-call link too so it opens in a popup and triggers
        // the post-call review flow when the user closes the window.
        const isVideoCallPageLink = /\/VideoCall(\?|$)/i.test(part);
        const isVideoCallLink = isJitsiLink || isVideoCallPageLink;
        const linkClass = isMe
          ? "text-white underline break-words hover:text-blue-100 font-medium"
          : "text-blue-600 underline break-words hover:text-blue-700 font-medium";
        return (
          <a
            key={`link-${idx}`}
            href={part}
            onClick={(e) => {
              if (isCheckoutLink) {
                e.preventDefault();
                window.location.href = part;
              } else if (isVideoCallLink) {
                handleVideoCallLinkClick(e, part);
              }
            }}
            target={isCheckoutLink ? "_self" : "_blank"}
            rel="noopener noreferrer"
            className={linkClass}
          >
            {isCheckoutLink ? "💳 Click here to complete payment" : part}
          </a>
        );
      }
      return <span key={`text-${idx}`}>{part}</span>;
    });
  };

  const handleSendProposalDecision = (decision) => {
    if (
      !socket ||
      !currentUser ||
      !selectedConversation ||
      !proposalState.pendingProposalId ||
      isSendingProposalDecision
    ) {
      return;
    }

    setIsSendingProposalDecision(true);

    const payload = {
      kind: "proposal_response",
      decision, // "continue" | "close"
    };

    // Optimistically add system message so UI updates immediately
    const optimisticMessage = {
      id: `temp-proposal-response-${Date.now()}`,
      sender_id: currentUser.id,
      receiver_id: selectedConversation.user.id,
      message: JSON.stringify(payload),
      message_type: "system",
      is_read: false,
      createdAt: new Date().toISOString(),
      sender: {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        profile_picture_url: currentUser.profile_picture_url,
      },
    };

    setMessages((prev) => [...prev, optimisticMessage]);

    socket.emit("send_message", {
      receiver_id: selectedConversation.user.id,
      message: JSON.stringify(payload),
      message_type: "system",
      help_request_id: selectedConversation.help_request?.id,
    });

    // Stop typing indicator if any
    socket.emit("typing_stop", { receiver_id: selectedConversation.user.id });

    // We'll rely on real "message_sent" event to replace optimistic message
    setTimeout(() => {
      setIsSendingProposalDecision(false);
    }, 300);
  };

  const loadDealsBetween = async () => {
    if (!selectedConversation?.user?.id) return;
    try {
      const res = await getDealsBetweenUsers(selectedConversation.user.id);
      setDealsBetween(res.data || []);
    } catch (err) {
      console.error("Failed to load deals:", err);
    }
  };

  useEffect(() => {
    if (selectedConversation?.user?.id && currentUser) {
      loadDealsBetween();
    }
  }, [selectedConversation?.user?.id, currentUser]);

  useEffect(() => {
    if (!socket) return;
    const handleDealUpdated = () => { loadDealsBetween(); };
    socket.on("deal_updated", handleDealUpdated);
    socket.on("new_deal", handleDealUpdated);
    return () => {
      socket.off("deal_updated", handleDealUpdated);
      socket.off("new_deal", handleDealUpdated);
    };
  }, [socket, selectedConversation?.user?.id]);

  const activeDeal = dealsBetween.find((d) =>
    ["active", "customer_completed", "helper_completed"].includes(d.status)
  );

  const handleDealAccept = async (dealId) => {
    try {
      await respondToDeal(dealId, "accept");
      const payload = { kind: "deal_response", deal_id: dealId, action: "accept" };
      socket.emit("send_message", {
        receiver_id: selectedConversation.user.id,
        message: JSON.stringify(payload),
        message_type: "system",
      });
      toast.success("Deal accepted!");
      loadDealsBetween();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to accept deal");
    }
  };

  const handleDealDecline = async (dealId) => {
    try {
      await respondToDeal(dealId, "decline");
      const payload = { kind: "deal_response", deal_id: dealId, action: "decline" };
      socket.emit("send_message", {
        receiver_id: selectedConversation.user.id,
        message: JSON.stringify(payload),
        message_type: "system",
      });
      toast.success("Deal declined");
      loadDealsBetween();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to decline deal");
    }
  };

  const handleDealNegotiate = (deal) => {
    setNegotiatingDeal(deal);
    setShowNegotiateModal(true);
  };

  const handleNegotiateSubmit = async (data) => {
    if (!negotiatingDeal) return;
    setIsNegotiating(true);
    try {
      await negotiateDeal(negotiatingDeal.id, data);
      const payload = {
        kind: "deal_negotiate",
        deal_id: negotiatingDeal.id,
        negotiated_hours: data.negotiated_hours,
        negotiated_budget_cents: data.negotiated_budget_cents,
      };
      socket.emit("send_message", {
        receiver_id: selectedConversation.user.id,
        message: JSON.stringify(payload),
        message_type: "system",
      });
      toast.success("Counter-offer sent!");
      setShowNegotiateModal(false);
      setNegotiatingDeal(null);
      loadDealsBetween();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to negotiate");
    } finally {
      setIsNegotiating(false);
    }
  };

  const handleDealComplete = async (dealId) => {
    try {
      const res = await completeDeal(dealId);
      const deal = res.data;
      const payload = {
        kind: "deal_complete",
        deal_id: dealId,
        both_done: deal.status === "closed",
      };
      socket.emit("send_message", {
        receiver_id: selectedConversation.user.id,
        message: JSON.stringify(payload),
        message_type: "system",
      });
      toast.success(deal.status === "closed" ? "Deal is now closed!" : "Marked as complete. Waiting for the other party.");
      loadDealsBetween();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to complete deal");
    }
  };

  const findDealForMessage = (dealData) => {
    if (!dealData?.deal_id) return null;
    return dealsBetween.find((d) => d.id === dealData.deal_id);
  };

  const handleHeaderAvatarClick = () => {
    if (!isCustomer || !selectedConversation?.user) return;
    const helperUser = selectedConversation.user;

    // Get helper identifier (email or mobile)
    const helperEmail = getUserIdentifier(helperUser);
    if (!helperEmail) return;

    const profileUrl =
      createPageUrl("HelperProfile") +
      `?email=${encodeURIComponent(helperEmail)}`;

    navigate(profileUrl);
  };

  return (
    <div className="h-[calc(100vh-75px)] flex flex-col bg-gray-50">
      {/* Top Navigation Bar */}
      {/* <header className="bg-white border-b border-gray-200 px-4 md:px-6 py-3 flex items-center justify-between flex-shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            to={createPageUrl("UserDashboard")}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
            <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-lg flex items-center justify-center">
              <Monitor className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-semibold text-gray-900 hidden sm:inline">
              TechBuddy
            </span>
          </Link>
          <div className="h-6 w-px bg-gray-200" />
          <span className="text-lg font-semibold text-gray-900">Messages</span>
        </div>
      </header> */}

      <div className="flex-1 flex overflow-hidden">
        {/* Conversation list */}
        <div
          className={`w-full md:w-96 bg-white border-r border-gray-200 flex flex-col ${
            selectedConversation ? "hidden md:flex" : ""
          }`}
        >
          {/* Search */}
          <div className="p-4 border-b border-gray-200">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-gray-50 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Conversations */}
          <div
            className="flex-1 overflow-y-auto scrollbar-thin"
            style={{
              scrollbarWidth: "thin",
              scrollbarColor: "#cbd5e1 transparent",
            }}
          >
            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <User className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-500">No conversations yet</p>
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <button
                  key={conv.user.id}
                  onClick={() => setSelectedConversation(conv)}
                  className={`w-full p-4 flex items-center gap-3 hover:bg-gray-50 active:bg-gray-100 transition-colors border-b border-gray-100 ${
                    selectedConversation?.user.id === conv.user.id
                      ? "bg-blue-50 border-l-4 border-l-blue-500"
                      : ""
                  }`}
                >
                  <Avatar className="w-12 h-12 ring-2 ring-offset-2 ring-gray-100 flex-shrink-0">
                    <AvatarImage src={conv.user.profile_picture_url} />
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-emerald-400 text-white font-semibold">
                      {conv.user.name?.[0]?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 text-left min-w-0 overflow-hidden">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <p className="font-semibold text-gray-900 truncate text-sm min-w-0 flex-1">
                        {conv.user.name || conv.user.email}
                      </p>
                      <span className="text-xs text-gray-500 flex-shrink-0 whitespace-nowrap">
                        {conv.last_message?.createdAt &&
                          format(
                            new Date(conv.last_message.createdAt),
                            "MMM d",
                          )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1 min-w-0">
                      <p className="text-sm text-gray-500 truncate min-w-0 flex-1 overflow-hidden">
                        {conv.isNew
                          ? "Start a new conversation"
                          : (() => {
                              const msg = conv.last_message;
                              if (!msg?.message) return "No messages yet";
                              if (msg.message_type === "system") {
                                try {
                                  const parsed = JSON.parse(msg.message);
                                  if (parsed?.kind === "session_ended")
                                    return parsed.text || "Session ended";
                                  if (parsed?.kind === "proposal")
                                    return parsed.text || "Sent a proposal";
                                  if (parsed?.kind === "proposal_response")
                                    return parsed.decision === "continue"
                                      ? "Chose to continue"
                                      : "Closed the request";
                                  if (parsed?.kind === "deal_offer")
                                    return "Sent a deal offer";
                                  if (parsed?.kind === "deal_response")
                                    return parsed.action === "accept"
                                      ? "Deal accepted"
                                      : "Deal declined";
                                  if (parsed?.kind === "deal_negotiate")
                                    return "Sent a counter-offer";
                                  if (parsed?.kind === "deal_complete")
                                    return "Marked deal as complete";
                                } catch {}
                              }
                              return msg.message;
                            })()}
                      </p>
                      {conv.isNew && (
                        <span className="bg-emerald-500 text-white text-xs font-medium rounded-full px-2 py-0.5 flex-shrink-0 whitespace-nowrap">
                          New
                        </span>
                      )}
                      {!conv.isNew && conv.unread_count > 0 && (
                        <span className="bg-blue-500 text-white text-xs font-medium rounded-full px-2 py-0.5 min-w-[20px] text-center flex-shrink-0 whitespace-nowrap">
                          {conv.unread_count > 99 ? "99+" : conv.unread_count}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat area */}
        <div
          className={`flex-1 flex flex-col ${
            !selectedConversation ? "hidden md:flex" : ""
          }`}
        >
          {selectedConversation ? (
            <>
              {/* Chat header */}
              <div className="bg-white border-b border-gray-200 px-4 md:px-6 py-4 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSelectedConversation(null)}
                    className="md:hidden flex-shrink-0"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </Button>
                  <Avatar
                    className={`w-10 h-10 ring-2 ring-offset-2 ring-gray-100 flex-shrink-0 ${
                      isCustomer ? "cursor-pointer hover:ring-blue-200" : ""
                    }`}
                    onClick={isCustomer ? handleHeaderAvatarClick : undefined}
                  >
                    <AvatarImage
                      src={selectedConversation.user.profile_picture_url}
                    />
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-emerald-400 text-white font-semibold">
                      {selectedConversation.user.name?.[0]?.toUpperCase() ||
                        "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-900 truncate">
                      {selectedConversation.user.name ||
                        selectedConversation.user.email}
                    </p>
                    {typingUsers.has(selectedConversation.user.id) ? (
                      <p className="text-sm text-emerald-600 font-medium flex items-center gap-1">
                        <span className="inline-block w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                        typing...
                      </p>
                    ) : selectedConversation.isNew ? (
                      <p className="text-sm text-blue-600">
                        Start a conversation
                      </p>
                    ) : (
                      <p className="text-sm text-gray-500 truncate">
                        {selectedConversation.help_request?.title ||
                          "Tech Support"}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { loadDealsBetween(); setShowDealsListModal(true); }}
                    className="hover:bg-emerald-50 px-3 rounded-full border border-emerald-200 bg-emerald-50/60 text-emerald-700 font-medium text-xs flex items-center gap-1"
                    title="View Deals"
                  >
                    <Handshake className="w-3.5 h-3.5" />
                    <span className="text-sm">Deals</span>
                    {dealsBetween.filter((d) => !["declined", "closed"].includes(d.status)).length > 0 && (
                      <span className="ml-1 bg-emerald-600 text-white text-[10px] rounded-full px-1.5 py-0 min-w-[16px] text-center">
                        {dealsBetween.filter((d) => !["declined", "closed"].includes(d.status)).length}
                      </span>
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowTipModal(true)}
                    className="hover:bg-pink-50 px-3 rounded-full border border-pink-200 bg-pink-50/60 text-pink-700 font-medium text-xs flex items-center gap-1"
                    title="Tip Helper"
                  >
                    <DollarSign className="w-3.5 h-3.5" />
                    <span className="text-sm">Tip</span>
                  </Button>
                  <div className="relative">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="hover:bg-gray-100"
                      onClick={() => setShowDeleteConversationConfirm(true)}
                    >
                      <MoreVertical className="w-5 h-5 text-gray-600" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Proposal / chat status banner */}
              {isChatLocked && (
                <div className="bg-amber-50 border-b border-amber-200 px-4 md:px-6 py-2 text-sm text-amber-800 text-center">
                  {hasPendingProposal
                    ? "Your helper has sent a proposal. Please choose to continue or close this request from the proposal message below to start chatting."
                    : "This request has been closed. You can no longer send new messages for this help request."}
                </div>
              )}

              {/* Active deal banner */}
              {activeDeal && (
                <div className="bg-emerald-50 border-b border-emerald-200 px-4 md:px-6 py-2 text-sm text-emerald-800 text-center flex items-center justify-center gap-2">
                  <Handshake className="w-4 h-4" />
                  <span className="font-medium">Active Deal</span>
                  <span className="text-emerald-600">- Video calls are free during this deal</span>
                  {activeDeal.customer_completed && !activeDeal.helper_completed && (
                    <span className="text-xs text-blue-600 ml-2">(You marked complete, waiting for helper)</span>
                  )}
                  {!activeDeal.customer_completed && activeDeal.helper_completed && (
                    <span className="text-xs text-blue-600 ml-2">(Helper marked complete)</span>
                  )}
                  {!activeDeal.customer_completed && (
                    <Button
                      size="sm"
                      onClick={() => handleDealComplete(activeDeal.id)}
                      className="ml-2 h-6 text-[10px] bg-emerald-600 hover:bg-emerald-700"
                    >
                      Mark Complete
                    </Button>
                  )}
                </div>
              )}

              {/* Messages */}
              <ScrollArea className="flex-1 p-4 md:p-6 bg-gradient-to-b from-gray-50 to-white">
                <div className="space-y-3 max-w-5xl mx-auto">
                  {isLoadingMessages ? (
                    <div className="text-center py-12">
                      <Loader2 className="w-8 h-8 text-blue-600 mx-auto animate-spin" />
                      <p className="text-gray-600 font-medium mt-4">
                        Loading messages...
                      </p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                        <MessageSquare className="w-8 h-8 text-blue-600" />
                      </div>
                      <p className="text-gray-600 font-medium">
                        No messages yet
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        {selectedConversation.isNew
                          ? "Start the conversation!"
                          : "Messages will appear here"}
                      </p>
                    </div>
                  ) : (
                    messages.map((msg, index) => {
                      const isMe = msg.sender_id === currentUser?.id;
                      const isEditing = editingMessageId === msg.id;
                      const canEdit = canEditMessage(msg);
                      const isEdited =
                        msg.updatedAt &&
                        msg.createdAt &&
                        new Date(msg.updatedAt).getTime() -
                          new Date(msg.createdAt).getTime() >
                          2000;

                      const systemData = parseSystemMessage(msg);
                      const isProposal = systemData?.kind === "proposal";
                      const isProposalResponse =
                        systemData?.kind === "proposal_response";
                      const isSessionEnded =
                        systemData?.kind === "session_ended";
                      const isDealMessage = systemData?.kind?.startsWith("deal_");

                      if (isDealMessage) {
                        const deal = findDealForMessage(systemData);
                        const canRespond = deal && ["pending", "negotiating"].includes(deal.status) && deal.last_negotiator_id !== currentUser?.id;

                        return (
                          <motion.div
                            key={msg.id || index}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                          >
                            <div className={`max-w-[75%] md:max-w-[65%] rounded-2xl px-4 py-3 shadow-sm ${
                              isMe
                                ? "bg-blue-600 text-white rounded-br-md"
                                : "bg-white text-slate-900 rounded-bl-md border border-slate-200"
                            }`}>
                              <DealMessageBubble
                                dealData={systemData}
                                isMe={isMe}
                                canRespond={canRespond && systemData.kind !== "deal_response" && systemData.kind !== "deal_complete"}
                                onAccept={() => handleDealAccept(systemData.deal_id)}
                                onDecline={() => handleDealDecline(systemData.deal_id)}
                                onNegotiate={() => handleDealNegotiate(deal)}
                              />
                            </div>
                          </motion.div>
                        );
                      }

                      if (isSessionEnded) {
                        return (
                          <motion.div
                            key={msg.id || index}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            className="flex justify-center my-2"
                          >
                            <div className="bg-gray-200/70 text-gray-500 text-xs font-medium px-4 py-1.5 rounded-full">
                              {systemData.text ||
                                "Video call session has ended"}
                            </div>
                          </motion.div>
                        );
                      }

                      const isImageMessage = msg.message_type === "image";
                      const isFileMessage = msg.message_type === "file";
                      let attachmentData = null;
                      if ((isImageMessage || isFileMessage) && msg.message) {
                        try {
                          const parsed = JSON.parse(msg.message);
                          if (parsed && typeof parsed === "object") {
                            attachmentData = parsed;
                          }
                        } catch {
                          attachmentData = null;
                        }
                      }

                      return (
                        <motion.div
                          key={msg.id || index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                          className={`flex ${
                            isMe ? "justify-end" : "justify-start"
                          } group`}
                        >
                          <div
                            className={`
                          max-w-[75%] md:max-w-[65%] rounded-2xl px-4 py-2.5 shadow-sm relative group/message
                          ${
                            isMe
                              ? "bg-blue-600 text-white rounded-br-md"
                              : "bg-white text-slate-900 rounded-bl-md border border-slate-200"
                          }
                        `}
                          >
                            {isEditing ? (
                              <div className="space-y-2">
                                <textarea
                                  value={editMessageText}
                                  onChange={(e) =>
                                    setEditMessageText(e.target.value)
                                  }
                                  className={`w-full p-2 rounded-lg text-sm resize-none ${
                                    isMe
                                      ? "bg-blue-500 text-white placeholder-blue-200"
                                      : "bg-gray-50 text-slate-900 border border-slate-200"
                                  }`}
                                  rows={3}
                                  autoFocus
                                />
                                <div className="flex items-center gap-2 justify-end">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleCancelEdit}
                                    className={`h-7 px-2 text-xs ${
                                      isMe
                                        ? "text-blue-100 hover:bg-blue-500 hover:text-white"
                                        : "text-slate-600 hover:bg-gray-100"
                                    }`}
                                  >
                                    <X className="w-3 h-3 mr-1" />
                                    Cancel
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={handleSaveEdit}
                                    className="h-7 px-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                  >
                                    <Check className="w-3 h-3 mr-1" />
                                    Save
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <>
                                {/* Proposal message with action buttons for the customer */}
                                {isProposal ? (
                                  <div className="space-y-2">
                                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                                      {renderMessageText(systemData.text, isMe)}
                                    </p>

                                    {/* Structured budget & time details, if present */}
                                    {(typeof systemData.budget_cents ===
                                      "number" ||
                                      typeof systemData.duration_minutes ===
                                        "number") && (
                                      <div className="mt-1 flex flex-wrap gap-2">
                                        {typeof systemData.budget_cents ===
                                          "number" && (
                                          <div
                                            className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                                              isMe
                                                ? "bg-blue-500/20 border-blue-200 text-blue-50"
                                                : "bg-blue-50 border-blue-100 text-blue-800"
                                            }`}
                                          >
                                            Budget: $
                                            {(
                                              systemData.budget_cents / 100
                                            ).toFixed(2)}
                                          </div>
                                        )}
                                        {typeof systemData.duration_minutes ===
                                          "number" && (
                                          <div
                                            className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                                              isMe
                                                ? "bg-emerald-500/20 border-emerald-200 text-emerald-50"
                                                : "bg-emerald-50 border-emerald-100 text-emerald-800"
                                            }`}
                                          >
                                            Estimated time:{" "}
                                            {systemData.duration_minutes >= 60
                                              ? `${(
                                                  systemData.duration_minutes /
                                                  60
                                                ).toFixed(1)} hours`
                                              : `${systemData.duration_minutes} minutes`}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                    {proposalState.pendingProposalId ===
                                      msg.id &&
                                      !isMe && (
                                        <div className="flex flex-col sm:flex-row gap-2 mt-1.5">
                                          <Button
                                            size="sm"
                                            className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1"
                                            disabled={isSendingProposalDecision}
                                            onClick={() =>
                                              handleSendProposalDecision(
                                                "continue",
                                              )
                                            }
                                          >
                                            <Check className="w-3 h-3 mr-2" />
                                            Continue Chat
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            className={`flex-1 ${
                                              isMe
                                                ? "border-blue-100 text-blue-100 bg-blue-500/10 hover:bg-blue-500/20"
                                                : ""
                                            }`}
                                            disabled={isSendingProposalDecision}
                                            onClick={() =>
                                              handleSendProposalDecision(
                                                "close",
                                              )
                                            }
                                          >
                                            <X className="w-3 h-3 mr-2" />
                                            Close Request
                                          </Button>
                                        </div>
                                      )}
                                    {proposalState.lastDecision &&
                                      proposalState.pendingProposalId !==
                                        msg.id && (
                                        <p
                                          className={`mt-1 text-xs font-medium ${
                                            isMe
                                              ? "text-blue-100/80"
                                              : "text-slate-500"
                                          }`}
                                        >
                                          {proposalState.lastDecision ===
                                          "continue"
                                            ? "You chose to continue this chat."
                                            : "This request was closed."}
                                        </p>
                                      )}
                                    {isMe &&
                                      proposalState.pendingProposalId ===
                                        msg.id && (
                                        <p
                                          className={`mt-1 text-xs font-medium ${
                                            isMe
                                              ? "text-blue-100/80"
                                              : "text-slate-500"
                                          }`}
                                        >
                                          Waiting for the customer to respond to
                                          your proposal.
                                        </p>
                                      )}
                                  </div>
                                ) : isProposalResponse && systemData ? (
                                  <p className="text-xs font-medium opacity-90">
                                    {systemData.decision === "continue"
                                      ? isMe
                                        ? "You chose to continue this chat."
                                        : "You accepted the helper's proposal and continued the chat."
                                      : isMe
                                        ? "You closed this request."
                                        : "This request was closed."}
                                  </p>
                                ) : isImageMessage && attachmentData ? (
                                  <>
                                    <a
                                      href={attachmentData.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="block"
                                    >
                                      <img
                                        src={attachmentData.url}
                                        alt={attachmentData.name || "Image"}
                                        className="rounded-xl max-h-64 w-auto object-cover border border-white/10"
                                      />
                                    </a>
                                    <div className="mt-1 text-[11px] opacity-80 break-words">
                                      {attachmentData.name}
                                    </div>
                                    <div
                                      className={`flex items-center justify-between gap-2 mt-1.5 ${
                                        isMe
                                          ? "text-blue-100/80"
                                          : "text-slate-500"
                                      }`}
                                    >
                                      <div className="flex items-center gap-1 text-xs">
                                        <span>
                                          {msg.createdAt &&
                                            format(
                                              new Date(msg.createdAt),
                                              "h:mm a",
                                            )}
                                        </span>
                                        {isEdited && (
                                          <span
                                            className={`text-[10px] uppercase tracking-wide ${
                                              isMe
                                                ? "text-blue-100/80"
                                                : "text-slate-400"
                                            }`}
                                          >
                                            Edited
                                          </span>
                                        )}
                                      </div>
                                      {isMe && (
                                        <DropdownMenu>
                                          <DropdownMenuTrigger asChild>
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              className={`h-6 w-6 opacity-0 group-hover/message:opacity-100 transition-opacity ${
                                                isMe
                                                  ? "text-blue-100 hover:text-white hover:bg-blue-500/50"
                                                  : "text-slate-500 hover:text-slate-700 hover:bg-gray-100"
                                              }`}
                                              onClick={(e) =>
                                                e.stopPropagation()
                                              }
                                            >
                                              <MoreVertical className="w-3.5 h-3.5" />
                                            </Button>
                                          </DropdownMenuTrigger>
                                          <DropdownMenuContent
                                            align="end"
                                            className="w-40"
                                          >
                                            {canEdit && (
                                              <DropdownMenuItem
                                                onClick={() =>
                                                  handleEditMessage(msg)
                                                }
                                                className="cursor-pointer"
                                              >
                                                <Edit2 className="w-4 h-4 mr-2" />
                                                Edit
                                              </DropdownMenuItem>
                                            )}
                                            <DropdownMenuItem
                                              onClick={() =>
                                                handleDeleteMessage(msg.id)
                                              }
                                              className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
                                            >
                                              <Trash2 className="w-4 h-4 mr-2" />
                                              Delete
                                            </DropdownMenuItem>
                                          </DropdownMenuContent>
                                        </DropdownMenu>
                                      )}
                                    </div>
                                  </>
                                ) : isFileMessage && attachmentData ? (
                                  <>
                                    <div className="flex items-start gap-3">
                                      <div
                                        className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold ${
                                          isMe
                                            ? "border-blue-200 bg-blue-500/30 text-blue-50"
                                            : "border-slate-200 bg-slate-100 text-slate-700"
                                        }`}
                                      >
                                        <Paperclip className="w-4 h-4" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="text-sm font-medium break-words">
                                          {attachmentData.name || "File"}
                                        </div>
                                        <div className="text-xs opacity-75 mt-0.5">
                                          {attachmentData.size
                                            ? `${(attachmentData.size / 1024 / 1024).toFixed(2)} MB`
                                            : attachmentData.mimetype}
                                        </div>
                                        <div className="mt-2">
                                          {attachmentData.isUploading || !attachmentData.url ? (
                                            <div className="inline-flex items-center gap-2 text-xs opacity-80">
                                              <Loader2 className="w-3 h-3 animate-spin" />
                                              <span>Uploading...</span>
                                            </div>
                                          ) : (
                                            <a
                                              href={attachmentData.url}
                                              download
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${
                                                isMe
                                                  ? "bg-white/10 text-blue-50 hover:bg-white/20"
                                                  : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                                              }`}
                                            >
                                              <Download className="w-3 h-3" />
                                              Download
                                            </a>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                    <div
                                      className={`flex items-center justify-between gap-2 mt-1.5 ${
                                        isMe
                                          ? "text-blue-100/80"
                                          : "text-slate-500"
                                      }`}
                                    >
                                      <div className="flex items-center gap-1 text-xs">
                                        <span>
                                          {msg.createdAt &&
                                            format(
                                              new Date(msg.createdAt),
                                              "h:mm a",
                                            )}
                                        </span>
                                        {isEdited && (
                                          <span
                                            className={`text-[10px] uppercase tracking-wide ${
                                              isMe
                                                ? "text-blue-100/80"
                                                : "text-slate-400"
                                            }`}
                                          >
                                            Edited
                                          </span>
                                        )}
                                      </div>
                                      {isMe && (
                                        <DropdownMenu>
                                          <DropdownMenuTrigger asChild>
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              className={`h-6 w-6 opacity-0 group-hover/message:opacity-100 transition-opacity ${
                                                isMe
                                                  ? "text-blue-100 hover:text-white hover:bg-blue-500/50"
                                                  : "text-slate-500 hover:text-slate-700 hover:bg-gray-100"
                                              }`}
                                              onClick={(e) =>
                                                e.stopPropagation()
                                              }
                                            >
                                              <MoreVertical className="w-3.5 h-3.5" />
                                            </Button>
                                          </DropdownMenuTrigger>
                                          <DropdownMenuContent
                                            align="end"
                                            className="w-40"
                                          >
                                            {canEdit && (
                                              <DropdownMenuItem
                                                onClick={() =>
                                                  handleEditMessage(msg)
                                                }
                                                className="cursor-pointer"
                                              >
                                                <Edit2 className="w-4 h-4 mr-2" />
                                                Edit
                                              </DropdownMenuItem>
                                            )}
                                            <DropdownMenuItem
                                              onClick={() =>
                                                handleDeleteMessage(msg.id)
                                              }
                                              className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
                                            >
                                              <Trash2 className="w-4 h-4 mr-2" />
                                              Delete
                                            </DropdownMenuItem>
                                          </DropdownMenuContent>
                                        </DropdownMenu>
                                      )}
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                                      {renderMessageText(msg.message, isMe)}
                                    </p>
                                    <div
                                      className={`flex items-center justify-between gap-2 mt-1.5 ${
                                        isMe
                                          ? "text-blue-100/80"
                                          : "text-slate-500"
                                      }`}
                                    >
                                      <div className="flex items-center gap-1 text-xs">
                                        <span>
                                          {msg.createdAt &&
                                            format(
                                              new Date(msg.createdAt),
                                              "h:mm a",
                                            )}
                                        </span>
                                        {isEdited && (
                                          <span
                                            className={`text-[10px] uppercase tracking-wide ${
                                              isMe
                                                ? "text-blue-100/80"
                                                : "text-slate-400"
                                            }`}
                                          >
                                            Edited
                                          </span>
                                        )}
                                      </div>
                                      {isMe && (
                                        <DropdownMenu>
                                          <DropdownMenuTrigger asChild>
                                            <Button
                                              variant="ghost"
                                              size="icon"
                                              className={`h-6 w-6 opacity-0 group-hover/message:opacity-100 transition-opacity ${
                                                isMe
                                                  ? "text-blue-100 hover:text-white hover:bg-blue-500/50"
                                                  : "text-slate-500 hover:text-slate-700 hover:bg-gray-100"
                                              }`}
                                              onClick={(e) =>
                                                e.stopPropagation()
                                              }
                                            >
                                              <MoreVertical className="w-3.5 h-3.5" />
                                            </Button>
                                          </DropdownMenuTrigger>
                                          <DropdownMenuContent
                                            align="end"
                                            className="w-40"
                                          >
                                            {canEdit && (
                                              <DropdownMenuItem
                                                onClick={() =>
                                                  handleEditMessage(msg)
                                                }
                                                className="cursor-pointer"
                                              >
                                                <Edit2 className="w-4 h-4 mr-2" />
                                                Edit
                                              </DropdownMenuItem>
                                            )}
                                            <DropdownMenuItem
                                              onClick={() =>
                                                handleDeleteMessage(msg.id)
                                              }
                                              className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
                                            >
                                              <Trash2 className="w-4 h-4 mr-2" />
                                              Delete
                                            </DropdownMenuItem>
                                          </DropdownMenuContent>
                                        </DropdownMenu>
                                      )}
                                    </div>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              {/* Input */}
              <div className="bg-white border-t border-gray-200 p-4 shadow-lg">
                <div className="flex items-center gap-2 max-w-5xl mx-auto">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                    onClick={handleSelectFileClick}
                    disabled={isChatLocked || isUploading}
                  >
                    <Paperclip className="w-5 h-5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                    onClick={handleSelectImageClick}
                    disabled={isChatLocked || isUploading}
                  >
                    <Image className="w-5 h-5" />
                  </Button>
                  {/* Zoom Meeting Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                        disabled={isChatLocked || isUploading || isGeneratingZoom}
                      >
                        {isGeneratingZoom ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <VideoIcon className="w-5 h-5" />
                        )}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-64">
                      <DropdownMenuItem
                        onClick={() => handleSendZoomLink("auto")}
                        className="cursor-pointer flex items-center gap-3 py-3"
                        disabled={isGeneratingZoom}
                      >
                        <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center">
                          <VideoIcon className="w-4 h-4 text-white" />
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">Create Zoom Meeting</div>
                          <div className="text-xs text-gray-500">Auto-generate and send link</div>
                        </div>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleSendZoomLink("paste")}
                        className="cursor-pointer flex items-center gap-3 py-3"
                      >
                        <div className="w-8 h-8 rounded-lg bg-gray-200 flex items-center justify-center">
                          <Paperclip className="w-4 h-4 text-gray-600" />
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">Paste Zoom Link</div>
                          <div className="text-xs text-gray-500">Use your own meeting link</div>
                        </div>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Input
                    placeholder={
                      isChatLocked
                        ? isProposalClosed
                          ? "This chat was closed. You can no longer send new messages."
                          : "Chat is locked until you respond to the proposal."
                        : "Type a message..."
                    }
                    value={message}
                    onChange={handleTyping}
                    onKeyPress={(e) =>
                      !isChatLocked && e.key === "Enter" && handleSend()
                    }
                    className="flex-1 bg-gray-50 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    disabled={isChatLocked}
                  />
                  <Button
                    onClick={handleSend}
                    disabled={!message.trim() || isChatLocked}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl px-5 h-10 shadow-md"
                  >
                    <Send className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gradient-to-b from-gray-50 to-white">
              <div className="text-center px-4">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-emerald-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <MessageSquare className="w-10 h-10 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Select a conversation
                </h3>
                <p className="text-gray-500">
                  Choose a conversation from the list to start messaging
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tip Modal */}
      <TipModal
        isOpen={showTipModal}
        onClose={() => setShowTipModal(false)}
        onTip={handleTip}
        isLoading={isTipping}
        helperName={
          selectedConversation?.user?.name ||
          selectedConversation?.user?.email ||
          "Helper"
        }
      />

      {/* Delete Message Confirmation Dialog */}
      <AlertDialog
        open={messageToDelete !== null}
        onOpenChange={(open) => !open && setMessageToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-600" />
              Delete Message
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this message? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteMessage}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Conversation Confirmation Dialog */}
      {showDeleteConversationConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Delete Conversation
            </h3>
            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to delete this entire conversation? This
              action cannot be undone and will delete all messages between you
              and{" "}
              <span className="font-medium">
                {selectedConversation?.user?.name ||
                  selectedConversation?.user?.email}
              </span>
              .
            </p>
            <div className="flex items-center gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowDeleteConversationConfirm(false)}
                className="rounded-lg"
              >
                Cancel
              </Button>
              <Button
                onClick={handleDeleteConversation}
                className="bg-red-600 hover:bg-red-700 text-white rounded-lg"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Conversation
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Post-Call Review Modal */}
      <ReviewSubmissionModal
        isOpen={showPostCallReviewModal}
        onClose={() => setShowPostCallReviewModal(false)}
        helperId={null}
        helperEmail={postCallHelperEmail}
      />

      {/* Deal Negotiate Modal */}
      <NegotiateDealModal
        isOpen={showNegotiateModal}
        onClose={() => { setShowNegotiateModal(false); setNegotiatingDeal(null); }}
        onSubmit={handleNegotiateSubmit}
        isLoading={isNegotiating}
        deal={negotiatingDeal}
      />

      {/* Deals List Modal */}
      <DealsListModal
        isOpen={showDealsListModal}
        onClose={() => setShowDealsListModal(false)}
        deals={dealsBetween}
        currentUserId={currentUser?.id}
        onComplete={handleDealComplete}
      />

      {/* Zoom Link Modal */}
      {showZoomLinkModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <VideoIcon className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Share Zoom Meeting
                </h3>
                <p className="text-sm text-gray-500">
                  Paste your Zoom meeting link below
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Zoom Meeting Link
                </label>
                <Input
                  placeholder="https://zoom.us/j/123456789"
                  value={zoomLinkInput}
                  onChange={(e) => setZoomLinkInput(e.target.value)}
                  className="w-full"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Create a meeting in Zoom and paste the invite link here
                </p>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowZoomLinkModal(false);
                    setZoomLinkInput("");
                  }}
                  className="flex-1 rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmZoomLink}
                  disabled={!zoomLinkInput.trim()}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Send Link
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden file inputs for attachments */}
      <input
        type="file"
        accept="image/*"
        ref={imageInputRef}
        className="hidden"
        onChange={handleImageSelected}
      />
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        onChange={handleFileSelected}
      />
    </div>
  );
}
