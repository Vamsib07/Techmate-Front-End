import React, { useState, useEffect, useRef, useMemo } from "react";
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
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { createPageUrl, isEmail, getUserIdentifierFromStorage } from "@/utils";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Send,
  Search,
  Monitor,
  User,
  Video,
  MoreVertical,
  MessageSquare,
  Paperclip,
  Image,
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
import { createCheckoutLink, createZoomMeeting } from "@/api/paymentsApi";
import { getDealsBetweenUsers, respondToDeal, negotiateDeal, completeDeal, payForDeal, confirmDealPayment } from "@/api/dealsApi";
import GenerateCheckoutLinkModal from "@/components/GenerateCheckoutLinkModal";
import DealMessageBubble from "@/components/deals/DealMessageBubble";
import { NegotiateDealModal, DealsListModal } from "@/components/deals/DealModals";
import { toast } from "sonner";
import { Handshake, VideoIcon } from "lucide-react";

export default function HelperMessages() {
  const [searchParams] = useSearchParams();
  const customerEmailParam = searchParams.get("customerEmail");
  const navigate = useNavigate();

  const [selectedConversation, setSelectedConversation] = useState(null);
  const [message, setMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editMessageText, setEditMessageText] = useState("");
  const [showDeleteConversationConfirm, setShowDeleteConversationConfirm] =
    useState(false);
  const [messageToDelete, setMessageToDelete] = useState(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const { socket, isConnected } = useSocket();
  const [isSendingProposalDecision, setIsSendingProposalDecision] =
    useState(false);
  const [showNegotiateModal, setShowNegotiateModal] = useState(false);
  const [negotiatingDeal, setNegotiatingDeal] = useState(null);
  const [isNegotiating, setIsNegotiating] = useState(false);
  const [showDealsListModal, setShowDealsListModal] = useState(false);
  const [dealsBetween, setDealsBetween] = useState([]);
  const [expandedMessages, setExpandedMessages] = useState(new Set());
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showZoomLinkModal, setShowZoomLinkModal] = useState(false);
  const [zoomLinkInput, setZoomLinkInput] = useState("");
  const [isGeneratingZoom, setIsGeneratingZoom] = useState(false);

  const helperEmail = localStorage.getItem("helper_email");
  const queryClient = useQueryClient();
  const { data: currentUser } = useQuery({
    queryKey: ["helper-user", helperEmail],
    queryFn: () => getUserProfile(helperEmail),
    enabled: !!helperEmail,
  });

  // Fetch customer info if customerEmail parameter is provided
  const { data: customerToMessage } = useQuery({
    queryKey: ["customer-to-message", customerEmailParam],
    queryFn: () => getUserProfile(customerEmailParam),
    enabled: !!customerEmailParam,
  });

  // Get conversations
  const { data: conversationsData, refetch: refetchConversations } = useQuery({
    queryKey: ["helper-conversations"],
    queryFn: getConversations,
    enabled: !!currentUser,
  });

  const conversations = conversationsData?.data || [];

  // Auto-select conversation when customerEmail parameter is present
  useEffect(() => {
    if (customerToMessage && currentUser) {
      // Get help request ID from URL if available
      const helpRequestId = searchParams.get("helpRequestId");

      // Wait a bit for conversations to load, then check
      const checkConversation = () => {
        // Check if conversation with this customer already exists
        // Match by email, phone (mobile), or user_id
        const existingConv = conversations.find(
          (conv) =>
            conv.user.id === customerToMessage.id ||
            conv.user.email === customerToMessage.email ||
            (conv.user.mobile && customerToMessage.mobile && conv.user.mobile === customerToMessage.mobile),
        );

        if (existingConv) {
          // Auto-select existing conversation
          setSelectedConversation(existingConv);
        } else {
          // Create new conversation interface
          setSelectedConversation({
            user: customerToMessage,
            last_message: null,
            unread_count: 0,
            help_request: helpRequestId
              ? { id: parseInt(helpRequestId) }
              : null,
            isNew: true,
          });
          // Don't clear messages - they might be loading
        }
      };

      // Always check, but wait a bit if conversations haven't loaded yet
      if (conversations.length >= 0) {
        // Check immediately, then check again after a delay to catch new conversations
        checkConversation();
        const timeout = setTimeout(checkConversation, 1500);
        return () => clearTimeout(timeout);
      } else {
        // Otherwise wait a bit and check again
        const timeout = setTimeout(checkConversation, 1000);
        return () => clearTimeout(timeout);
      }
    }
  }, [customerToMessage, currentUser, conversations, searchParams]);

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

      // Always refetch conversations to ensure they're updated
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
      } else if (newMessage.sender) {
        toast.info(
          `New message from ${
            newMessage.sender.name || newMessage.sender.email
          }`,
        );
      }
    };

    // Listen for message sent confirmation
    const handleMessageSent = (sentMessage) => {
      // If this message is for the currently selected conversation, add it
      if (
        selectedConversation &&
        (sentMessage.receiver_id === selectedConversation.user.id ||
          sentMessage.sender_id === selectedConversation.user.id)
      ) {
        setMessages((prev) => {
          // Remove any temporary messages and check if this message already exists
          const filtered = prev.filter(
            (m) => !m.id.toString().startsWith("temp-"),
          );
          const exists = filtered.some((m) => m.id === sentMessage.id);
          if (exists) return filtered;
          return [...filtered, sentMessage];
        });

        // Auto-scroll to bottom when new message is added
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }

      // Always refetch conversations to update the list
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
    if (selectedConversation && currentUser) {
      const loadMessages = async () => {
        setIsLoadingMessages(true);
        try {
          // Always load full message history between helper and customer,
          // regardless of specific help_request/session, so earlier messages
          // are not hidden when a session/checkout/video link is created.
          const response = await getMessages(selectedConversation.user.id);
          const loadedMessages = response.data || [];
          setMessages(loadedMessages);

          // Mark messages as read when conversation is viewed
          // Only mark messages sent by the other user (not our own messages)
          if (selectedConversation.user.id && !selectedConversation.isNew) {
            try {
              await markMessagesAsRead(selectedConversation.user.id);
              // Refetch conversations to update unread counts
              refetchConversations();
            } catch (error) {
              console.error("Error marking messages as read:", error);
            }
          }

          // Refetch conversations to ensure they're up to date
          refetchConversations();
        } catch (error) {
          console.error("Error loading messages:", error);
        } finally {
          setIsLoadingMessages(false);
        }
      };

      // Load immediately, then refresh after a short delay to catch any new messages
      loadMessages();
      const timeout = setTimeout(() => {
        loadMessages();
      }, 1000);
      return () => clearTimeout(timeout);
    } else if (!selectedConversation) {
      // Clear messages when no conversation is selected
      setMessages([]);
      setIsLoadingMessages(false);
    }
  }, [selectedConversation, currentUser, refetchConversations]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = () => {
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

        toast.success("Zoom meeting created and sent!");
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

  const handleGenerateCheckoutLink = async (data) => {
    // Validate prerequisites with clear error messages
    if (!selectedConversation) {
      toast.error("Please select a conversation first");
      console.error("Generate checkout link failed: No conversation selected");
      return;
    }
    if (!currentUser) {
      toast.error("User information not available. Please refresh the page.");
      console.error("Generate checkout link failed: currentUser is null");
      return;
    }
    if (!socket) {
      toast.error("Connection not available. Please wait and try again.");
      console.error("Generate checkout link failed: socket is null");
      return;
    }

    setIsGeneratingLink(true);
    try {
      const amountDollars = (data.amount_cents / 100).toFixed(2);
      const durationMinutes = data.duration_minutes;

      const helperEmail = localStorage.getItem("helper_email");
      if (!helperEmail) {
        toast.error("Helper email not found. Please log in again.");
        setIsGeneratingLink(false);
        console.error("Generate checkout link failed: helper_email not in localStorage");
        return;
      }

      // Get customer identifier - try email or mobile from conversation user object
      let customerIdentifier = selectedConversation.user?.email || selectedConversation.user?.mobile;
      
      // If identifier is missing, try to fetch full user profile using user ID
      if (!customerIdentifier && selectedConversation.user?.id) {
        try {
          console.log("Customer identifier missing, fetching user profile for ID:", selectedConversation.user.id);
          const fullUserProfile = await getUserProfile(selectedConversation.user.id);
          customerIdentifier = fullUserProfile?.email || fullUserProfile?.mobile;
          
          if (!customerIdentifier) {
            toast.error("Unable to retrieve customer contact information. The customer must have an email or mobile number.");
            setIsGeneratingLink(false);
            console.error("Generate checkout link failed: customer identifier not found after fetching profile", fullUserProfile);
            return;
          }
          console.log("Successfully fetched customer identifier:", customerIdentifier);
        } catch (err) {
          console.error("Error fetching user profile:", err);
          toast.error("Unable to retrieve customer information. Please try again.");
          setIsGeneratingLink(false);
          return;
        }
      }
      
      if (!customerIdentifier) {
        toast.error("Customer email or mobile number is required");
        setIsGeneratingLink(false);
        console.error("Generate checkout link failed: customer identifier not found", selectedConversation.user);
        return;
      }

      const checkoutPayload = {
        helper_email: helperEmail,
        amount_cents: data.amount_cents,
        duration_minutes: data.duration_minutes,
        title: data.title,
        description: data.description,
        help_request_id: selectedConversation.help_request?.id,
      };

      // Add customer_email or customer_mobile based on identifier type
      if (isEmail(customerIdentifier)) {
        checkoutPayload.customer_email = customerIdentifier;
      } else {
        checkoutPayload.customer_mobile = customerIdentifier;
      }

      console.log("Calling createCheckoutLink API with payload:", checkoutPayload);
      const result = await createCheckoutLink(checkoutPayload);
      console.log("createCheckoutLink API response:", result);

      if (result.paid && result.video_link) {
        // If paid with wallet, send video link directly
        const sessionTitleLine = data.title ? `Session: ${data.title}\n\n` : "";
        const messageText = `Your session has been paid!\n\n${sessionTitleLine}Amount: $${amountDollars}\nDuration: ${durationMinutes} minutes\n\nHere's your video call link:\n\n${result.video_link}\n\nYou can join the call anytime.`;
        socket.emit("send_message", {
          receiver_id: selectedConversation.user.id,
          message: messageText,
          message_type: "text",
          help_request_id:
            result.help_request?.id || selectedConversation.help_request?.id,
        });
        toast.success("Payment completed! Video link sent.");
      } else if (result.checkout_url) {
        // Send checkout link as message (session title is required from modal)
        const sessionTitleLine = data.title ? `Session: ${data.title}\n\n` : "";
        const messageText = `Please complete your payment using this link:\n\n${result.checkout_url}\n\n${sessionTitleLine}Amount: $${amountDollars}\nDuration: ${durationMinutes} minutes\n\nClick the link to proceed with payment.`;
        socket.emit("send_message", {
          receiver_id: selectedConversation.user.id,
          message: messageText,
          message_type: "text",
          help_request_id:
            result.help_request_id || selectedConversation.help_request?.id,
        });
        toast.success("Payment link generated and sent!");
      } else {
        toast.error("Failed to generate payment link");
      }

      setShowCheckoutModal(false);
    } catch (error) {
      console.error("Error generating checkout link:", error);
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to generate payment link";
      toast.error(errorMessage);
    } finally {
      setIsGeneratingLink(false);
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

  const filteredConversations = conversations.filter(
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

  // Compute proposal state for the current conversation (latest proposal
  // and whether it has been continued or closed by the customer).
  const proposalState = useMemo(() => {
    let lastProposalId = null;
    let lastDecision = null;

    messages.forEach((m) => {
      const data = parseSystemMessage(m);
      if (!data) return;

      if (data.kind === "proposal") {
        lastProposalId = m.id;
        lastDecision = null;
      } else if (data.kind === "proposal_response" && lastProposalId) {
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

  // Render message with clickable links
  const renderMessageText = (text, isHelper = false) => {
    if (!text) return null;
    const urlRegex = /(https?:\/\/[^\s]+)/gi;
    return text.split(urlRegex).map((part, idx) => {
      if (part.match(urlRegex)) {
        // Check if it's a PaymentCheckout URL
        const isCheckoutLink = part.includes("/PaymentCheckout");
        // Use white/light color for links on blue background, blue for white background
        const linkClass = isHelper
          ? "text-white underline break-words hover:text-blue-100"
          : "text-blue-600 underline break-words hover:text-blue-700";
        return (
          <a
            key={`link-${idx}`}
            href={part}
            onClick={(e) => {
              if (isCheckoutLink) {
                e.preventDefault();
                window.location.href = part;
              }
            }}
            target={isCheckoutLink ? "_self" : "_blank"}
            rel="noopener noreferrer"
            className={linkClass}
          >
            {isCheckoutLink ? "Click here to complete payment" : part}
          </a>
        );
      }
      return <span key={`text-${idx}`}>{part}</span>;
    });
  };

  // Render truncated text with "see more" functionality
  const renderTruncatedText = (text, messageId, isHelper = false) => {
    if (!text) return null;
    
    const MAX_LENGTH = 100;
    const isExpanded = expandedMessages.has(messageId);
    const isLong = text.length > MAX_LENGTH;
    
    if (!isLong) {
      return renderMessageText(text, isHelper);
    }

    const toggleExpand = (e) => {
      e.preventDefault();
      setExpandedMessages((prev) => {
        const next = new Set(prev);
        if (next.has(messageId)) {
          next.delete(messageId);
        } else {
          next.add(messageId);
        }
        return next;
      });
    };

    const linkClass = isHelper
      ? "text-blue-200 underline hover:text-white cursor-pointer"
      : "text-blue-600 underline hover:text-blue-700 cursor-pointer";

    if (isExpanded) {
      // When expanded, show first 100 chars on first line, then wrap the rest
      const firstPart = text.substring(0, MAX_LENGTH);
      const restPart = text.substring(MAX_LENGTH);
      
      return (
        <>
          <span className="break-words">
            {renderMessageText(firstPart, isHelper)}
          </span>
          {restPart && (
            <>
              <br />
              <span className="break-words">
                {renderMessageText(restPart, isHelper)}
              </span>
            </>
          )}
          <br />
          <button
            onClick={toggleExpand}
            className={`${linkClass} text-xs mt-1`}
          >
            see less
          </button>
        </>
      );
    } else {
      // When collapsed, show first 100 chars + "... see more"
      const truncated = text.substring(0, MAX_LENGTH);
      return (
        <>
          <span className="break-words">
            {renderMessageText(truncated, isHelper)}
          </span>
          <span className="opacity-80">...</span>
          <button
            onClick={toggleExpand}
            className={`${linkClass} text-xs ml-1`}
          >
            see more
          </button>
        </>
      );
    }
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
      const result = await payForDeal(dealId);
      const payResult = result.data || result;

      if (payResult.paid) {
        const payload = { kind: "deal_response", deal_id: dealId, action: "accept" };
        socket.emit("send_message", {
          receiver_id: selectedConversation.user.id,
          message: JSON.stringify(payload),
          message_type: "system",
        });
        toast.success("Deal paid and accepted!");
        loadDealsBetween();
      } else if (payResult.checkout_url) {
        toast.info("Redirecting to payment checkout...");
        navigate(new URL(payResult.checkout_url).pathname + new URL(payResult.checkout_url).search);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to accept deal");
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
      // Earnings on the helper dashboard are computed from backend state
      // (queried via `helper-profile`), so invalidate immediately after a deal update.
      queryClient.invalidateQueries({ queryKey: ["helper-profile", helperEmail] });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to complete deal");
    }
  };

  const findDealForMessage = (dealData) => {
    if (!dealData?.deal_id) return null;
    return dealsBetween.find((d) => d.id === dealData.deal_id);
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

    socket.emit("typing_stop", { receiver_id: selectedConversation.user.id });

    setTimeout(() => {
      setIsSendingProposalDecision(false);
    }, 300);
  };

  return (
    <div className="h-[calc(100vh-75px)] flex flex-col bg-gradient-to-br from-slate-50 via-slate-50 to-slate-100">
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
                    <p className="text-sm text-gray-600 truncate mb-1">
                      {conv.help_request?.title || "Tech Help Session"}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-1 min-w-0">
                      <p className="text-sm text-gray-500 truncate min-w-0 flex-1 overflow-hidden">
                        {(() => {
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
                      {conv.unread_count > 0 && (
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
                  <Avatar className="w-10 h-10 ring-2 ring-offset-2 ring-gray-100 flex-shrink-0">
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
                    ) : (
                      <p className="text-sm text-gray-500">
                        {selectedConversation.help_request?.title ||
                          "Tech Help Session"}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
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
                    onClick={() => setShowCheckoutModal(true)}
                    className="hover:bg-emerald-50 px-3 rounded-full border border-emerald-200 bg-emerald-50/60 text-emerald-700 font-medium text-xs flex items-center gap-1"
                    title="Generate custom checkout link for this customer"
                  >
                    <DollarSign className="w-3.5 h-3.5" />
                    <span className="text-sm">Generate Custom Checkout</span>
                  </Button>
                  {selectedConversation.help_request &&
                    selectedConversation.help_request.status !==
                      "completed" && (
                      <Link
                        to={
                          createPageUrl("Session") +
                          `?id=${selectedConversation.help_request.id}`
                        }
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          className="hover:bg-gray-100"
                        >
                          <Video className="w-5 h-5 text-gray-600" />
                        </Button>
                      </Link>
                    )}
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

              {/* Proposal / chat status banner */}
              {isChatLocked && (
                <div className="bg-amber-50 border-b border-amber-200 px-4 md:px-6 py-2 text-sm text-amber-800 text-center">
                  {hasPendingProposal
                    ? "You’ve sent a proposal. Chat will be unlocked once the customer continues or closes the request."
                    : "This request has been closed. You can no longer send new messages for this help request."}
                </div>
              )}

              {/* Active deal banner */}
              {activeDeal && (
                <div className="bg-emerald-50 border-b border-emerald-200 px-4 md:px-6 py-2 text-sm text-emerald-800 text-center flex items-center justify-center gap-2">
                  <Handshake className="w-4 h-4" />
                  <span className="font-medium">Active Deal</span>
                  <span className="text-emerald-600">- Video calls are free during this deal</span>
                  {activeDeal.helper_completed && !activeDeal.customer_completed && (
                    <span className="text-xs text-blue-600 ml-2">(You marked complete, waiting for customer)</span>
                  )}
                  {!activeDeal.helper_completed && activeDeal.customer_completed && (
                    <span className="text-xs text-blue-600 ml-2">(Customer marked complete)</span>
                  )}
                  {!activeDeal.helper_completed && (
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
              <ScrollArea className="flex-1 bg-slate-100/80">
                <div className="min-h-full w-full bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.08),transparent_55%),radial-gradient(circle_at_bottom,_rgba(16,185,129,0.06),transparent_55%)]">
                  <div className="space-y-3 max-w-5xl mx-auto px-4 md:px-6 py-4 md:py-6">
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
                          Start the conversation!
                        </p>
                      </div>
                    ) : (
                      messages.map((msg, index) => {
                        const isHelper = msg.sender_id === currentUser?.id;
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
                              className={`flex ${isHelper ? "justify-end" : "justify-start"}`}
                            >
                              <div className={`max-w-[75%] md:max-w-[65%] rounded-2xl px-4 py-3 shadow-sm ${
                                isHelper
                                  ? "bg-blue-600 text-white rounded-br-md"
                                  : "bg-white text-slate-900 rounded-bl-md border border-slate-200"
                              }`}>
                                <DealMessageBubble
                                  dealData={systemData}
                                  isMe={isHelper}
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
                              isHelper ? "justify-end" : "justify-start"
                            } group`}
                          >
                            <div
                              className={`max-w-[75%] md:max-w-[65%] rounded-2xl px-4 py-2.5 shadow-sm relative group/message ${
                                isHelper
                                  ? "bg-blue-600 text-white rounded-br-md"
                                  : "bg-white text-slate-900 rounded-bl-md border border-slate-200"
                              }`}
                            >
                              {isEditing ? (
                                <div className="space-y-2">
                                  <textarea
                                    value={editMessageText}
                                    onChange={(e) =>
                                      setEditMessageText(e.target.value)
                                    }
                                    className={`w-full p-2 rounded-lg text-sm resize-none ${
                                      isHelper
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
                                        isHelper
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
                                  {/* Proposal message (sent from helper) */}
                                  {isProposal ? (
                                    <div className="space-y-2">
                                      <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                                        {renderTruncatedText(
                                          systemData.text,
                                          msg.id,
                                          isHelper,
                                        )}
                                      </div>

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
                                                isHelper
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
                                                isHelper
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
                                        msg.id && (
                                        <p
                                          className={`mt-1 text-xs font-medium ${
                                            isHelper
                                              ? "text-blue-100/80"
                                              : "text-slate-500"
                                          }`}
                                        >
                                          Waiting for the customer to continue
                                          or close this request.
                                        </p>
                                      )}
                                      {proposalState.lastDecision &&
                                        proposalState.pendingProposalId !==
                                          msg.id && (
                                          <p
                                            className={`mt-1 text-xs font-medium ${
                                              isHelper
                                                ? "text-blue-100/80"
                                                : "text-slate-500"
                                            }`}
                                          >
                                            {proposalState.lastDecision ===
                                            "continue"
                                              ? "Customer chose to continue this chat."
                                              : "Customer closed this request."}
                                          </p>
                                        )}
                                    </div>
                                  ) : isProposalResponse && systemData ? (
                                    <p className="text-xs font-medium opacity-90">
                                      {systemData.decision === "continue"
                                        ? isHelper
                                          ? "You confirmed continuing this chat."
                                          : "Customer chose to continue this chat."
                                        : isHelper
                                          ? "You confirmed closing this request."
                                          : "Customer closed this request."}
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
                                          isHelper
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
                                                isHelper
                                                  ? "text-blue-100/80"
                                                  : "text-slate-400"
                                              }`}
                                            >
                                              Edited
                                            </span>
                                          )}
                                        </div>
                                        {isHelper && (
                                          <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                              <Button
                                                variant="ghost"
                                                size="icon"
                                                className={`h-6 w-6 opacity-0 group-hover/message:opacity-100 transition-opacity ${
                                                  isHelper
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
                                            isHelper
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
                                                  isHelper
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
                                          isHelper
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
                                                isHelper
                                                  ? "text-blue-100/80"
                                                  : "text-slate-400"
                                              }`}
                                            >
                                              Edited
                                            </span>
                                          )}
                                        </div>
                                        {isHelper && (
                                          <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                              <Button
                                                variant="ghost"
                                                size="icon"
                                                className={`h-6 w-6 opacity-0 group-hover/message:opacity-100 transition-opacity ${
                                                  isHelper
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
                                      <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                                        {renderTruncatedText(
                                          msg.message,
                                          msg.id,
                                          isHelper,
                                        )}
                                      </div>
                                      <div
                                        className={`flex items-center justify-between gap-2 mt-1.5 ${
                                          isHelper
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
                                                isHelper
                                                  ? "text-blue-100/80"
                                                  : "text-slate-400"
                                              }`}
                                            >
                                              Edited
                                            </span>
                                          )}
                                        </div>
                                        {isHelper && (
                                          <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                              <Button
                                                variant="ghost"
                                                size="icon"
                                                className={`h-6 w-6 opacity-0 group-hover/message:opacity-100 transition-opacity ${
                                                  isHelper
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
                </div>
              </ScrollArea>

              {/* Input */}
              <div className="bg-white/95 backdrop-blur border-t border-slate-200 p-4 shadow-lg">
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
                          ? "This chat was closed by the customer. You can no longer send new messages."
                          : "Chat is locked until the customer continues or closes the proposal."
                        : "Type a message..."
                    }
                    value={message}
                    onChange={handleTyping}
                    onKeyPress={(e) =>
                      !isChatLocked && e.key === "Enter" && handleSendMessage()
                    }
                    className="flex-1 bg-slate-50 border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    disabled={isChatLocked}
                  />
                  <Button
                    onClick={handleSendMessage}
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

      {/* Generate Checkout Link Modal */}
      <GenerateCheckoutLinkModal
        isOpen={showCheckoutModal}
        onClose={() => setShowCheckoutModal(false)}
        onGenerate={handleGenerateCheckoutLink}
        isLoading={isGeneratingLink}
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
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <VideoIcon className="w-5 h-5 text-blue-600" />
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
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Zoom Meeting Link
                </label>
                <Input
                  placeholder="https://zoom.us/j/123456789"
                  value={zoomLinkInput}
                  onChange={(e) => setZoomLinkInput(e.target.value)}
                  className="w-full"
                  autoFocus
                />
                <p className="text-xs text-gray-500 mt-1">
                  Create a meeting in Zoom and paste the invite link here
                </p>
              </div>
              <div className="flex items-center gap-3 justify-end pt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowZoomLinkModal(false);
                    setZoomLinkInput("");
                  }}
                  className="rounded-lg"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmZoomLink}
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                  disabled={!zoomLinkInput.trim()}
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
