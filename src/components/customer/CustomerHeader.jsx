// @ts-nocheck
import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { createPageUrl, getUserIdentifierFromStorage } from '@/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useQuery } from '@tanstack/react-query';
import {
  Monitor,
  MessageSquare,
  Video,
  Settings,
  LogOut,
  User,
  Search,
} from 'lucide-react';
import { getUserProfile, logoutAccount } from '@/api/userApi';
import { getUnreadCount } from '@/api/messagesApi';
import { useAuth } from '@/lib/AuthContext';
import { useEffect } from 'react';
import { useSocket } from '@/lib/SocketContext';

export default function CustomerHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const userEmail = (typeof window !== 'undefined' && getUserIdentifierFromStorage()) || '';
  const { logout } = useAuth();

  // Helper function to check if a route is active
  const isActiveRoute = (pageName) => {
    const pathname = location.pathname.toLowerCase();
    const pageUrl = createPageUrl(pageName).toLowerCase();
    return pathname === pageUrl || pathname.startsWith(pageUrl + '/');
  };

  const { data: user } = useQuery({
    queryKey: ['user', userEmail],
    queryFn: () => getUserProfile(userEmail),
    enabled: !!userEmail,
  });

  const { data: unreadData, refetch: refetchUnreadCount } = useQuery({
    queryKey: ['unread-count'],
    queryFn: getUnreadCount,
    enabled: !!userEmail,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const unreadCount = unreadData?.data?.count || 0;
  const { socket, isConnected } = useSocket();

  // Listen for new messages via Socket.io to update badge in real-time
  useEffect(() => {
    if (!user || !socket) return;

    const handleNewMessage = () => {
      refetchUnreadCount();
    };

    const handleMessagesRead = () => {
      // When messages are marked as read, update the unread count
      refetchUnreadCount();
    };

    socket.on('new_message', handleNewMessage);
    socket.on('new_message_notification', handleNewMessage);
    socket.on('messages_read', handleMessagesRead);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('new_message_notification', handleNewMessage);
      socket.off('messages_read', handleMessagesRead);
    };
  }, [user, socket, refetchUnreadCount]);

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('token');
      await logoutAccount(token);
      await logout(false);
    } catch (err) {
      // ignore logout errors
    } finally {
      navigate(createPageUrl('UserLogin'));
    }
  };

  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="container mx-auto px-6 py-4 flex items-center justify-between">
        <Link
          to={createPageUrl("HelperDiscovery")}
          className="flex items-center gap-3"
        >
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center">
            <Monitor className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-gray-900">TechBuddy</span>
          <Badge
            variant={"secondary"}
            className="bg-blue-100 text-blue-700 ml-2"
          >
            Customer
          </Badge>
        </Link>

        <div className="flex items-center gap-3">
          <Link to={createPageUrl("UserDashboard")}>
            <Button
              variant="ghost"
              className={`gap-2 ${
                isActiveRoute("UserDashboard")
                  ? "bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700"
                  : ""
              }`}
            >
              <Settings className="w-4 h-4" />
              Dashboard
            </Button>
          </Link>

          <Link to={createPageUrl("HelperDiscovery")}>
            <Button
              variant="ghost"
              className={`gap-2 ${
                isActiveRoute("HelperDiscovery")
                  ? "bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700"
                  : ""
              }`}
            >
              <Search className="w-4 h-4" />
              Find Helpers
            </Button>
          </Link>

          <Link to={createPageUrl("CustomHelp")}>
            <Button
              variant="ghost"
              className={`gap-2 ${
                isActiveRoute("CustomHelp")
                  ? "bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700"
                  : ""
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Request Help
            </Button>
          </Link>

          {/* <Link to={createPageUrl("SessionRecordings")}>
            <Button
              variant="ghost"
              className={`gap-2 ${
                isActiveRoute("SessionRecordings")
                  ? "bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700"
                  : ""
              }`}
            >
              <Video className="w-4 h-4" />
              Recordings
            </Button>
          </Link> */}

          <Link to={createPageUrl("Inbox")}>
            <Button
              variant="ghost"
              className={`gap-2 relative ${
                isActiveRoute("Inbox")
                  ? "bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700"
                  : ""
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Messages
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Button>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-gray-300 transition-all">
                {user?.profile_picture_url ? (
                  <img
                    src={user.profile_picture_url}
                    alt={user?.name || 'Profile'}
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
                  {user?.display_name || user?.first_name || user?.name || "Customer"}
                </p>
                <p className="text-xs text-gray-500">
                  {user?.email || user?.mobile}
                </p>
              </div>
              <DropdownMenuItem asChild>
                <Link
                  to={createPageUrl("UserProfile")}
                  className={`cursor-pointer ${
                    isActiveRoute("UserProfile")
                      ? "bg-blue-50 text-blue-600 font-medium"
                      : ""
                  }`}
                >
                  <Settings className="w-4 h-4 mr-2" />
                  My Profile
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
      </div>
    </header>
  );
}

