import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Bell,
  DollarSign,
  Inbox,
  LogOut,
  Menu,
  Monitor,
  Settings,
  User,
  UserCircle,
  Video,
  LayoutDashboard,
  ClipboardList,
  Zap,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchHelperProfile, updateHelperAvailability } from "@/api/helpersApi";
import { logoutAccount } from "@/api/userApi";
import { getUnreadCount } from "@/api/messagesApi";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { useSocket } from "@/lib/SocketContext";
import HelperBoostDialog from "@/components/helper/HelperBoostDialog";

export default function HelperHeader() {
  const [isAvailable, setIsAvailable] = useState(true);
  const [pendingAvailability, setPendingAvailability] = useState(null);
  const [showAvailabilityConfirm, setShowAvailabilityConfirm] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(3);
  const [showBoostDialog, setShowBoostDialog] = useState(false);
  const prevAvailabilityRef = useRef(isAvailable);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const helperEmail =
    (typeof window !== "undefined" && localStorage.getItem("helper_email")) ||
    "";
  const { logout } = useAuth();

  // Helper function to check if a route is active
  const isActiveRoute = (pageName) => {
    const pathname = location.pathname.toLowerCase();
    const pageUrl = createPageUrl(pageName).toLowerCase();
    return pathname === pageUrl || pathname.startsWith(pageUrl + "/");
  };

  const { data: helperProfile, isLoading: isProfileLoading } = useQuery({
    queryKey: ["helper-profile", helperEmail],
    queryFn: async () => {
      const isEmail = helperEmail.includes("@");
      return fetchHelperProfile({
        [isEmail ? "email" : "mobile"]: helperEmail,
      });
    },
    enabled: !!helperEmail,
  });

  const { data: unreadData, refetch: refetchUnreadCount } = useQuery({
    queryKey: ["helper-unread-count"],
    queryFn: getUnreadCount,
    enabled: !!helperEmail,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const unreadMessagesCount = unreadData?.data?.count || 0;

  // Fetch count of unviewed custom requests
  const { data: customRequestsData, refetch: refetchCustomRequestsCount } = useQuery({
    queryKey: ["custom-help-requests-count"],
    queryFn: async () => {
      const { getUnviewedCustomRequestsCount } = await import("@/api/helpRequestsApi");
      const response = await getUnviewedCustomRequestsCount();
      return response?.count || 0;
    },
    enabled: !!helperEmail,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const customRequestsCount = customRequestsData || 0;

  const isBoosted =
    helperProfile?.boosted_until &&
    new Date(helperProfile.boosted_until) > new Date();
  const boostTimeRemaining = isBoosted
    ? Math.ceil(
        (new Date(helperProfile.boosted_until) - new Date()) / (1000 * 60 * 60)
      )
    : 0;

  const { socket, isConnected } = useSocket();

  // Listen for new messages via Socket.io to update badge in real-time
  useEffect(() => {
    if (!helperProfile || !socket) return;

    const handleNewMessage = () => {
      refetchUnreadCount();
    };

    const handleMessagesRead = () => {
      // When messages are marked as read, update the unread count
      refetchUnreadCount();
    };

    socket.on("new_message", handleNewMessage);
    socket.on("new_message_notification", handleNewMessage);
    socket.on("messages_read", handleMessagesRead);

    return () => {
      socket.off("new_message", handleNewMessage);
      socket.off("new_message_notification", handleNewMessage);
      socket.off("messages_read", handleMessagesRead);
    };
  }, [helperProfile, socket, refetchUnreadCount]);

  // Listen for new custom requests via Socket.io to update badge in real-time
  useEffect(() => {
    if (!helperProfile || !socket) return;

    const handleNewCustomRequest = () => {
      refetchCustomRequestsCount();
    };

    const handleCustomRequestHelperResponded = () => {
      // When a helper responds, the request count doesn't change (request stays open)
      // But we might want to refresh to show updated status
      refetchCustomRequestsCount();
    };

    const handleCustomRequestClosed = () => {
      refetchCustomRequestsCount();
    };

    const handleCustomRequestReopened = () => {
      refetchCustomRequestsCount();
    };

    const handleCustomRequestsViewed = (data) => {
      // Only refetch if it's for the current helper
      if (data.helper_email === helperEmail) {
        refetchCustomRequestsCount();
      }
    };

    socket.on("new_custom_request", handleNewCustomRequest);
    socket.on("custom_request_helper_responded", handleCustomRequestHelperResponded);
    socket.on("custom_request_closed", handleCustomRequestClosed);
    socket.on("custom_request_reopened", handleCustomRequestReopened);
    socket.on("custom_requests_viewed", handleCustomRequestsViewed);

    return () => {
      socket.off("new_custom_request", handleNewCustomRequest);
      socket.off("custom_request_helper_responded", handleCustomRequestHelperResponded);
      socket.off("custom_request_closed", handleCustomRequestClosed);
      socket.off("custom_request_reopened", handleCustomRequestReopened);
      socket.off("custom_requests_viewed", handleCustomRequestsViewed);
    };
  }, [helperProfile, socket, refetchCustomRequestsCount, helperEmail]);

  const availabilityMutation = useMutation({
    mutationFn: async (next) => {
      // Prefer id if we have a loaded profile to avoid stale localStorage
      const isEmail = helperEmail.includes("@");
      const payload = helperProfile?.id
        ? { user_id: helperProfile.id, is_available: next }
        : { [isEmail ? "email" : "mobile"]: helperEmail, is_available: next };
      return updateHelperAvailability(payload);
    },
    onSuccess: (data) => {
      setIsAvailable(data?.is_available ?? true);
      toast.success(
        `Availability set to ${
          data?.is_available ? "Available" : "Unavailable"
        }`
      );
      queryClient.invalidateQueries(["helper-profile"]);
      setShowAvailabilityConfirm(false);
      setPendingAvailability(null);
    },
    onError: () => {
      toast.error("Failed to update availability");
      queryClient.invalidateQueries(["helper-profile"]);
      setShowAvailabilityConfirm(false);
      setIsAvailable(prevAvailabilityRef.current);
      setPendingAvailability(null);
    },
  });

  useEffect(() => {
    if (helperProfile) {
      if (helperProfile.is_available !== undefined) {
        setIsAvailable(helperProfile.is_available);
      } else {
        setIsAvailable(true);
      }
    } else {
      setIsAvailable(true);
    }
  }, [helperProfile]);

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("token");
      await logoutAccount(token);
      await logout(false);
    } catch (err) {
      // ignore logout errors
    } finally {
      navigate(createPageUrl("HelperLogin"));
    }
  };

  const mockNotifications = [
    {
      id: 1,
      type: "new_request",
      title: "New Session Request",
      description: "Someone needs help with iPhone setup",
      time: "5 min ago",
      unread: true,
      link: "#pending",
    },
    {
      id: 2,
      type: "session_reminder",
      title: "Upcoming Session",
      description: "Session with John starts in 30 minutes",
      time: "25 min ago",
      unread: true,
      link: "#upcoming",
    },
    {
      id: 3,
      type: "payment",
      title: "Payment Received",
      description: "You earned $45 from your last session",
      time: "2 hours ago",
      unread: true,
      link: "#completed",
    },
    {
      id: 4,
      type: "review",
      title: "New Review",
      description: "Sarah left you a 5-star review!",
      time: "5 hours ago",
      unread: false,
      link: "#completed",
    },
  ];

  const handleMarkAllRead = () => {
    setUnreadCount(0);
  };

  return (
    <>
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="container mx-auto px-3 sm:px-4 md:px-6 py-3 md:py-4 flex items-center justify-between">
          {/* Logo - Compact on mobile */}
          <Link
            to={createPageUrl("HelperDashboard")}
            className="flex items-center gap-2 md:gap-3 flex-shrink-0"
          >
            <div className="w-8 h-8 md:w-10 md:h-10 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center flex-shrink-0">
              <Monitor className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
            <span className="text-lg md:text-xl font-bold text-gray-900 hidden sm:inline">
              TechBuddy
            </span>
            <Badge
              variant={"secondary"}
              className="bg-emerald-100 text-emerald-700 ml-2 hidden md:inline-flex"
            >
              Helper
            </Badge>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-4">
            {isBoosted && (
              <Link to={createPageUrl("HelperDashboard")}>
                <div className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-amber-400 to-orange-500 rounded-full text-white text-sm font-medium shadow-md hover:shadow-lg transition-shadow">
                  <Zap className="w-4 h-4" />
                  <span>Boosted: {boostTimeRemaining}h left</span>
                </div>
              </Link>
            )}
            <div className="flex items-center gap-3 bg-gray-100 rounded-full px-4 py-2">
              <span className="text-sm text-gray-600">Available</span>
              <Switch
                checked={isAvailable}
                disabled={
                  availabilityMutation.isPending ||
                  isProfileLoading ||
                  !helperEmail
                }
                onCheckedChange={(val) => {
                  prevAvailabilityRef.current = isAvailable;
                  setPendingAvailability(val);
                  setShowAvailabilityConfirm(true);
                }}
              />
            </div>

            <Link to={createPageUrl("HelperDashboard")}>
              <Button
                variant="ghost"
                className={`gap-2 ${
                  isActiveRoute("HelperDashboard")
                    ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700"
                    : ""
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Button>
            </Link>

            <Link to={createPageUrl("HelperMessages")}>
              <Button
                variant="ghost"
                className={`gap-2 relative ${
                  isActiveRoute("HelperMessages")
                    ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700"
                    : ""
                }`}
              >
                <Inbox className="w-4 h-4" />
                Messages
                {unreadMessagesCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadMessagesCount > 99 ? "99+" : unreadMessagesCount}
                  </span>
                )}
              </Button>
            </Link>

            <Link to={createPageUrl("HelperCustomRequests")}>
              <Button
                variant="ghost"
                className={`gap-2 relative ${
                  isActiveRoute("HelperCustomRequests")
                    ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700"
                    : ""
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                Custom Requests
                {customRequestsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 text-white text-xs rounded-full flex items-center justify-center">
                    {customRequestsCount > 99 ? "99+" : customRequestsCount}
                  </span>
                )}
              </Button>
            </Link>

            <Popover
              open={showNotifications}
              onOpenChange={setShowNotifications}
            >
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  <Bell className="w-5 h-5 text-gray-600" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0" align="end">
                <div className="border-b border-gray-100 p-4 flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900">Notifications</h3>
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Mark all as read
                  </button>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {mockNotifications.map((notification) => (
                    <button
                      key={notification.id}
                      onClick={() => {
                        setShowNotifications(false);
                      }}
                      className="w-full p-4 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 last:border-0"
                    >
                      <div className="flex gap-3">
                        <div
                          className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                            notification.unread
                              ? "bg-blue-500"
                              : "bg-transparent"
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm font-medium text-gray-900 ${
                              notification.unread ? "font-semibold" : ""
                            }`}
                          >
                            {notification.title}
                          </p>
                          <p className="text-sm text-gray-600 mt-0.5 line-clamp-2">
                            {notification.description}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {notification.time}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <Button
              variant="ghost"
              size="icon"
              className={`relative ${
                isBoosted
                  ? "text-amber-600 hover:text-amber-700"
                  : "text-gray-600 hover:text-gray-800"
              }`}
              onClick={() => setShowBoostDialog(true)}
            >
              <Zap className="w-5 h-5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-gray-300 transition-all">
                  {helperProfile?.profile_picture_url ? (
                    <img
                      src={helperProfile.profile_picture_url}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-5 h-5 text-gray-600" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-3 border-b border-gray-100">
                  <p className="text-sm font-medium text-gray-900">
                    {helperProfile?.display_name || "Helper"}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {helperProfile?.email || helperEmail}
                  </p>
                </div>
                <DropdownMenuItem asChild>
                  <Link
                    to={createPageUrl("HelperProfileView")}
                    className={`cursor-pointer ${
                      isActiveRoute("HelperProfileView")
                        ? "bg-emerald-50 text-emerald-600 font-medium"
                        : ""
                    }`}
                  >
                    <UserCircle className="w-4 h-4 mr-2" />
                    View Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to={createPageUrl("HelperRequests")}
                    className={`cursor-pointer ${
                      isActiveRoute("HelperRequests")
                        ? "bg-emerald-50 text-emerald-600 font-medium"
                        : ""
                    }`}
                  >
                    <ClipboardList className="w-4 h-4 mr-2" />
                    Help Requests
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to={createPageUrl("SessionRecordings")}
                    className={`cursor-pointer ${
                      isActiveRoute("SessionRecordings")
                        ? "bg-emerald-50 text-emerald-600 font-medium"
                        : ""
                    }`}
                  >
                    <Video className="w-4 h-4 mr-2" />
                    Session Recordings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to={createPageUrl("PayoutSettings")}
                    className={`cursor-pointer ${
                      isActiveRoute("PayoutSettings")
                        ? "bg-emerald-50 text-emerald-600 font-medium"
                        : ""
                    }`}
                  >
                    <DollarSign className="w-4 h-4 mr-2" />
                    Payout Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to={createPageUrl("HelperAccountSettings")}
                    className={`cursor-pointer ${
                      isActiveRoute("HelperAccountSettings")
                        ? "bg-emerald-50 text-emerald-600 font-medium"
                        : ""
                    }`}
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    Account Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-red-600 cursor-pointer"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Mobile Navigation */}
          <div className="flex md:hidden items-center gap-2">
            {isBoosted && (
              <Link
                to={createPageUrl("HelperDashboard")}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gradient-to-r from-amber-400 to-orange-500 rounded-full text-white text-xs font-medium"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{boostTimeRemaining}h</span>
              </Link>
            )}
            <div className="flex items-center gap-2 bg-gray-100 rounded-full px-3 py-1.5">
              <Switch
                checked={isAvailable}
                disabled={
                  availabilityMutation.isPending ||
                  isProfileLoading ||
                  !helperEmail
                }
                onCheckedChange={(val) => {
                  prevAvailabilityRef.current = isAvailable;
                  setPendingAvailability(val);
                  setShowAvailabilityConfirm(true);
                }}
              />
            </div>

            <Button
              variant="ghost"
              size="icon"
              className={`relative ${
                isBoosted
                  ? "text-amber-600 hover:text-amber-700"
                  : "text-gray-600 hover:text-gray-800"
              }`}
              onClick={() => setShowBoostDialog(true)}
            >
              <Zap className="w-5 h-5" />
            </Button>

            <Sheet open={showMobileMenu} onOpenChange={setShowMobileMenu}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-[300px] sm:w-[400px] p-0 flex flex-col"
              >
                {/* User Profile Section - Top */}
                <div className="px-5 pt-6 pb-3 border-b border-gray-200 flex-shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
                      {helperProfile?.profile_picture_url ? (
                        <img
                          src={helperProfile.profile_picture_url}
                          alt="Profile"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-8 h-8 text-gray-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-base font-semibold text-gray-900 truncate">
                        {helperProfile?.display_name || "Helper"}
                      </p>
                      <p className="text-sm text-gray-500 truncate mt-0.5">
                        {helperProfile?.email || helperEmail}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Navigation Menu Items - Scrollable */}
                <div className="flex-1 overflow-y-auto">
                  <div className="flex flex-col gap-1 py-4">
                    <Link
                      to={createPageUrl("HelperDashboard")}
                      onClick={() => setShowMobileMenu(false)}
                      className={`flex items-center gap-3 px-6 py-3 transition-colors ${
                        isActiveRoute("HelperDashboard")
                          ? "bg-emerald-50 text-emerald-600 font-medium border-r-2 border-emerald-600"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <LayoutDashboard className="w-5 h-5" />
                      <span>Dashboard</span>
                    </Link>

                    <Link
                      to={createPageUrl("HelperMessages")}
                      onClick={() => setShowMobileMenu(false)}
                      className={`flex items-center gap-3 px-6 py-3 transition-colors relative ${
                        isActiveRoute("HelperMessages")
                          ? "bg-emerald-50 text-emerald-600 font-medium border-r-2 border-emerald-600"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <Inbox className="w-5 h-5" />
                      <span>Messages</span>
                      {unreadMessagesCount > 0 && (
                        <span className="ml-auto w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                          {unreadMessagesCount > 99
                            ? "99+"
                            : unreadMessagesCount}
                        </span>
                      )}
                    </Link>

                    <Link
                      to={createPageUrl("HelperProfileView")}
                      onClick={() => setShowMobileMenu(false)}
                      className={`flex items-center gap-3 px-6 py-3 transition-colors ${
                        isActiveRoute("HelperProfileView")
                          ? "bg-emerald-50 text-emerald-600 font-medium border-r-2 border-emerald-600"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <UserCircle className="w-5 h-5" />
                      <span>View Profile</span>
                    </Link>

                    <Link
                      to={createPageUrl("HelperRequests")}
                      onClick={() => setShowMobileMenu(false)}
                      className={`flex items-center gap-3 px-6 py-3 transition-colors ${
                        isActiveRoute("HelperRequests")
                          ? "bg-emerald-50 text-emerald-600 font-medium border-r-2 border-emerald-600"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <ClipboardList className="w-5 h-5" />
                      <span>Help Requests</span>
                    </Link>

                    <Link
                      to={createPageUrl("HelperCustomRequests")}
                      onClick={() => setShowMobileMenu(false)}
                      className={`flex items-center gap-3 px-6 py-3 transition-colors relative ${
                        isActiveRoute("HelperCustomRequests")
                          ? "bg-emerald-50 text-emerald-600 font-medium border-r-2 border-emerald-600"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <ClipboardList className="w-5 h-5" />
                      <span>Custom Requests</span>
                      {customRequestsCount > 0 && (
                        <span className="ml-auto w-5 h-5 bg-blue-500 text-white text-xs rounded-full flex items-center justify-center">
                          {customRequestsCount > 99
                            ? "99+"
                            : customRequestsCount}
                        </span>
                      )}
                    </Link>

                    <Link
                      to={createPageUrl("SessionRecordings")}
                      onClick={() => setShowMobileMenu(false)}
                      className={`flex items-center gap-3 px-6 py-3 transition-colors ${
                        isActiveRoute("SessionRecordings")
                          ? "bg-emerald-50 text-emerald-600 font-medium border-r-2 border-emerald-600"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <Video className="w-5 h-5" />
                      <span>Session Recordings</span>
                    </Link>

                    <Link
                      to={createPageUrl("PayoutSettings")}
                      onClick={() => setShowMobileMenu(false)}
                      className={`flex items-center gap-3 px-6 py-3 transition-colors ${
                        isActiveRoute("PayoutSettings")
                          ? "bg-emerald-50 text-emerald-600 font-medium border-r-2 border-emerald-600"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <DollarSign className="w-5 h-5" />
                      <span>Payout Settings</span>
                    </Link>

                    <Link
                      to={createPageUrl("HelperAccountSettings")}
                      onClick={() => setShowMobileMenu(false)}
                      className={`flex items-center gap-3 px-6 py-3 transition-colors ${
                        isActiveRoute("HelperAccountSettings")
                          ? "bg-emerald-50 text-emerald-600 font-medium border-r-2 border-emerald-600"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <Settings className="w-5 h-5" />
                      <span>Account Settings</span>
                    </Link>
                  </div>
                </div>

                {/* Logout Section - Bottom */}
                <div className="border-t border-gray-200 pt-4 pb-4 flex-shrink-0">
                  <button
                    onClick={() => {
                      setShowMobileMenu(false);
                      handleLogout();
                    }}
                    className="flex items-center gap-3 px-6 py-3 transition-colors hover:bg-red-50 text-red-600 w-full text-left"
                  >
                    <LogOut className="w-5 h-5" />
                    <span className="font-medium">Log out</span>
                  </button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <Dialog
        open={showAvailabilityConfirm}
        onOpenChange={(open) => {
          setShowAvailabilityConfirm(open);
          if (!open) setPendingAvailability(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Confirm availability</DialogTitle>
            <DialogDescription>
              {pendingAvailability
                ? "Turning availability on will make your profile visible as available to customers, and they can reach out for help immediately."
                : "Turning availability off will hide you from available helpers, and customers will not be able to contact you until you turn it back on."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowAvailabilityConfirm(false);
                setPendingAvailability(null);
                setIsAvailable((prev) => prev);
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
            >
              {availabilityMutation.isPending ? "Updating..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <HelperBoostDialog
        open={showBoostDialog}
        onOpenChange={setShowBoostDialog}
        helperEmail={helperEmail}
      />
    </>
  );
}
