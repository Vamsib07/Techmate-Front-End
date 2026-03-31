import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchHelpRequests, connectHelperToRequest, disconnectHelperFromRequest, updateHelpRequestStatus } from "@/api/helpRequestsApi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Inbox, 
  Clock, 
  CheckCircle2, 
  UserCheck, 
  Loader2, 
  AlertCircle,
  MessageSquare,
  Calendar,
  Tag,
  X,
  Phone,
  Video
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

const statusBadgeStyles = {
  open: "bg-blue-50 text-blue-700 border border-blue-200",
  matched: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  in_progress: "bg-amber-50 text-amber-700 border border-amber-200",
  completed: "bg-green-50 text-green-700 border border-green-200",
  cancelled: "bg-red-50 text-red-700 border border-red-200",
};

export default function HelperRequests() {
  const [activeTab, setActiveTab] = useState("available");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showConnectDialog, setShowConnectDialog] = useState(false);
  const [showDisconnectDialog, setShowDisconnectDialog] = useState(false);
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const queryClient = useQueryClient();

  const helperEmail = (typeof window !== "undefined" && localStorage.getItem("helper_email")) || "";

  // Fetch all available help requests (open status, no helper assigned)
  const { data: availableRequests = [], isLoading: availableLoading } = useQuery({
    queryKey: ['available-help-requests'],
    queryFn: () => fetchHelpRequests({ status: 'open' }),
    enabled: !!helperEmail,
  });

  // Fetch help requests connected to this helper
  const { data: myRequests = [], isLoading: myRequestsLoading } = useQuery({
    queryKey: ['my-help-requests', helperEmail],
    queryFn: async () => {
      const allRequests = await fetchHelpRequests({});
      return allRequests.filter(req => req.helper_email === helperEmail);
    },
    enabled: !!helperEmail,
  });

  const connectMutation = useMutation({
    mutationFn: ({ requestId, helperEmail }) => connectHelperToRequest(requestId, helperEmail),
    onSuccess: () => {
      toast.success("Successfully connected to help request!");
      queryClient.invalidateQueries(['available-help-requests']);
      queryClient.invalidateQueries(['my-help-requests']);
      setShowConnectDialog(false);
      setSelectedRequest(null);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to connect to request");
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: ({ requestId, helperEmail }) => disconnectHelperFromRequest(requestId, helperEmail),
    onSuccess: () => {
      toast.success("Successfully disconnected from help request");
      queryClient.invalidateQueries(['available-help-requests']);
      queryClient.invalidateQueries(['my-help-requests']);
      setShowDisconnectDialog(false);
      setSelectedRequest(null);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to disconnect from request");
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ requestId, status }) => updateHelpRequestStatus(requestId, status),
    onSuccess: () => {
      toast.success("Request status updated!");
      queryClient.invalidateQueries(['available-help-requests']);
      queryClient.invalidateQueries(['my-help-requests']);
      setShowStatusDialog(false);
      setSelectedRequest(null);
      setNewStatus("");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update status");
    },
  });

  const handleConnect = (request) => {
    setSelectedRequest(request);
    setShowConnectDialog(true);
  };

  const handleDisconnect = (request) => {
    setSelectedRequest(request);
    setShowDisconnectDialog(true);
  };

  const handleStatusChange = (request, status) => {
    setSelectedRequest(request);
    setNewStatus(status);
    setShowStatusDialog(true);
  };

  const confirmConnect = () => {
    if (selectedRequest) {
      connectMutation.mutate({
        requestId: selectedRequest.id,
        helperEmail,
      });
    }
  };

  const confirmDisconnect = () => {
    if (selectedRequest) {
      disconnectMutation.mutate({
        requestId: selectedRequest.id,
        helperEmail,
      });
    }
  };

  const confirmStatusChange = () => {
    if (selectedRequest && newStatus) {
      updateStatusMutation.mutate({
        requestId: selectedRequest.id,
        status: newStatus,
      });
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

  const RequestCard = ({ request, isConnected = false }) => {
    const statusClass = statusBadgeStyles[request.status] || statusBadgeStyles.open;
    
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
      >
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {request.title || "Help Request"}
                    </h3>
                    <p className="text-sm text-gray-600 line-clamp-3">
                      {request.description || "No description provided"}
                    </p>
                  </div>
                  <Badge className={`ml-2 ${statusClass}`}>
                    {request.status?.replace("_", " ")}
                  </Badge>
                </div>

                {request.categories && request.categories.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {request.categories.map((category, idx) => (
                      <Badge 
                        key={idx} 
                        variant="outline" 
                        className="bg-gray-50 text-gray-700 border-gray-200"
                      >
                        <Tag className="w-3 h-3 mr-1" />
                        {category}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-gray-500">
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    <span>Posted {formatDate(request.createdAt)}</span>
                  </div>
                  {request.connected_at && (
                    <div className="flex items-center gap-1">
                      <UserCheck className="w-4 h-4" />
                      <span>Connected {formatDate(request.connected_at)}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span className="font-medium">{request.user_email}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 min-w-[180px]">
                {!isConnected ? (
                  <Button
                    onClick={() => handleConnect(request)}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    disabled={connectMutation.isLoading}
                  >
                    {connectMutation.isLoading ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <UserCheck className="w-4 h-4 mr-2" />
                    )}
                    Connect with Customer
                  </Button>
                ) : (
                  <>
                    {request.status === "matched" && (
                      <Button
                        onClick={() => handleStatusChange(request, "in_progress")}
                        className="bg-amber-600 hover:bg-amber-700 text-white"
                      >
                        <Video className="w-4 h-4 mr-2" />
                        Start Session
                      </Button>
                    )}
                    {request.status === "in_progress" && (
                      <Button
                        onClick={() => handleStatusChange(request, "completed")}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Mark Complete
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => handleDisconnect(request)}
                      className="border-red-200 text-red-600 hover:bg-red-50"
                      disabled={disconnectMutation.isLoading}
                    >
                      {disconnectMutation.isLoading ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <X className="w-4 h-4 mr-2" />
                      )}
                      Disconnect
                    </Button>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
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
              You need to be logged in as a helper to view help requests.
            </p>
            <Link to={createPageUrl("HelperLogin")}>
              <Button className="w-full">
                Go to Helper Login
              </Button>
            </Link>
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
            Help Requests
          </h1>
          <p className="text-gray-600">
            View and manage customer help requests
          </p>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
            <TabsTrigger value="available" className="flex items-center gap-2">
              <Inbox className="w-4 h-4" />
              Available Requests
              {availableRequests.length > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {availableRequests.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="my-requests" className="flex items-center gap-2">
              <UserCheck className="w-4 h-4" />
              My Connections
              {myRequests.length > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {myRequests.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="available" className="space-y-4">
            {availableLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              </div>
            ) : availableRequests.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Inbox className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No Available Requests
                  </h3>
                  <p className="text-gray-600">
                    There are no open help requests at the moment. Check back later!
                  </p>
                </CardContent>
              </Card>
            ) : (
              <AnimatePresence mode="popLayout">
                {availableRequests.map((request) => (
                  <RequestCard key={request.id} request={request} isConnected={false} />
                ))}
              </AnimatePresence>
            )}
          </TabsContent>

          <TabsContent value="my-requests" className="space-y-4">
            {myRequestsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              </div>
            ) : myRequests.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <UserCheck className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No Connected Requests
                  </h3>
                  <p className="text-gray-600 mb-4">
                    You haven&apos;t connected to any help requests yet.
                  </p>
                  <Button 
                    onClick={() => setActiveTab("available")}
                    variant="outline"
                  >
                    Browse Available Requests
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <AnimatePresence mode="popLayout">
                {myRequests.map((request) => (
                  <RequestCard key={request.id} request={request} isConnected={true} />
                ))}
              </AnimatePresence>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Connect Dialog */}
      <Dialog open={showConnectDialog} onOpenChange={setShowConnectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connect to Help Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to connect with this customer? They will be notified
              and you&apos;ll be able to start helping them.
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="py-4">
              <h4 className="font-semibold text-gray-900 mb-2">
                {selectedRequest.title || "Help Request"}
              </h4>
              <p className="text-sm text-gray-600">
                {selectedRequest.description || "No description"}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConnectDialog(false)}
              disabled={connectMutation.isLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmConnect}
              disabled={connectMutation.isLoading}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {connectMutation.isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4 mr-2" />
                  Connect
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Disconnect Dialog */}
      <Dialog open={showDisconnectDialog} onOpenChange={setShowDisconnectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect from Help Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to disconnect from this request? The request will
              become available for other helpers.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDisconnectDialog(false)}
              disabled={disconnectMutation.isLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmDisconnect}
              disabled={disconnectMutation.isLoading}
              className="bg-red-600 hover:bg-red-700"
            >
              {disconnectMutation.isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Disconnecting...
                </>
              ) : (
                "Disconnect"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status Change Dialog */}
      <Dialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Request Status</DialogTitle>
            <DialogDescription>
              {newStatus === "in_progress" 
                ? "Mark this request as in progress? This indicates you've started helping the customer."
                : "Mark this request as completed? This will close the request and notify the customer."
              }
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowStatusDialog(false);
                setNewStatus("");
              }}
              disabled={updateStatusMutation.isLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmStatusChange}
              disabled={updateStatusMutation.isLoading}
              className={newStatus === "completed" ? "bg-green-600 hover:bg-green-700" : "bg-amber-600 hover:bg-amber-700"}
            >
              {updateStatusMutation.isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                "Confirm"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

