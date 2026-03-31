import React from 'react';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft, Monitor, MessageSquare, Video, Calendar, Clock, DollarSign,
  User, Smartphone, Mail
} from "lucide-react";

const categoryNames = {
  iphone_help: "iPhone / iPad",
  android_help: "Android",
  windows_slow: "Windows PC",
  mac_finder: "Mac / MacBook",
  gmail: "Gmail / Email",
  zoom_camera: "Zoom / Video",
  printer_offline: "Printer",
  wifi_not_connecting: "Wi-Fi / Internet"
};

export default function SessionDetail() {
  const urlParams = new URLSearchParams(window.location.search);
  const requestId = urlParams.get('id');

  const { data: request, isLoading } = useQuery({
    queryKey: ['request-detail', requestId],
    queryFn: async () => {
      const requests = await base44.entities.HelpRequest.filter({ id: requestId });
      return requests[0];
    },
    enabled: !!requestId
  });

  const { data: customer } = useQuery({
    queryKey: ['customer', request?.user_email],
    queryFn: async () => {
      const users = await base44.entities.User.filter({ email: request.user_email });
      return users[0];
    },
    enabled: !!request?.user_email
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading session details...</p>
        </div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Session not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to={createPageUrl("HelperDashboard")} className="text-gray-600 hover:text-gray-900">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <Link to={createPageUrl("HelperDiscovery")} className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center">
                <Monitor className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">TechBuddy</span>
            </Link>
          </div>
          <Badge className="bg-blue-100 text-blue-800">
            {request.status === 'matched' ? 'Accepted' : request.status}
          </Badge>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Customer Info Card */}
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Customer Information</h2>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <User className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Customer</p>
                    <p className="text-gray-900 font-medium">
                      {customer?.displayName || customer?.full_name?.split(' ')[0] || request.user_email?.split('@')[0] || 'Customer'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">
                      {request.user_email?.includes('@') ? 'Email' : 'Mobile'}
                    </p>
                    <p className="text-gray-900">{request.user_email}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Session Info Card */}
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Session Information</h2>
              
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Smartphone className="w-5 h-5 text-blue-600" />
                    <span className="text-sm text-gray-500">Device Type</span>
                  </div>
                  <Badge className="bg-blue-100 text-blue-800">
                    {categoryNames[request.category] || request.category}
                  </Badge>
                </div>

                <div>
                  <p className="text-sm text-gray-500 mb-2">Problem Description</p>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{request.title}</h3>
                  <p className="text-gray-700">{request.description}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Date</p>
                      <p className="text-sm font-medium text-gray-900">
                        {request.scheduled_time 
                          ? new Date(request.scheduled_time).toLocaleDateString()
                          : 'Immediate'
                        }
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Duration</p>
                      <p className="text-sm font-medium text-gray-900">{request.session_duration} min</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Price</p>
                      <p className="text-sm font-medium text-gray-900">${request.price}</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Link to={createPageUrl("HelperMessages")} className="flex-1">
              <Button className="w-full bg-white hover:bg-gray-50 text-gray-900 border border-gray-200 py-6">
                <MessageSquare className="w-5 h-5 mr-2" />
                Open Chat
              </Button>
            </Link>
            <Link to={createPageUrl("Session") + `?id=${request.id}`} className="flex-1">
              <Button className="w-full bg-gray-900 hover:bg-gray-800 py-6">
                <Video className="w-5 h-5 mr-2" />
                Start Session
              </Button>
            </Link>
          </div>

          {/* Tips Card */}
          <Card className="bg-blue-50 border-blue-100">
            <CardContent className="p-6">
              <h3 className="font-semibold text-gray-900 mb-3">Session Tips</h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li>• Test your camera and microphone before starting</li>
                <li>• Be patient and speak clearly</li>
                <li>• Use screen sharing to guide the customer</li>
                <li>• Take notes during the session for the summary</li>
              </ul>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}