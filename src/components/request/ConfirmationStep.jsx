import React from 'react';
import { motion } from "framer-motion";
import { Check, Clock, Calendar, Tag, User, Video, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const categoryNames = {
  iphone: "iPhone / iPad",
  android: "Android",
  windows: "Windows PC",
  mac: "Mac / MacBook",
  gmail: "Gmail / Email",
  zoom: "Zoom / Video",
  printer: "Printer",
  wifi: "Wi-Fi / Internet",
  other: "Other"
};

export default function ConfirmationStep({ request }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="text-center"
    >
      {/* Success animation */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", duration: 0.6 }}
        className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full mx-auto mb-8 flex items-center justify-center shadow-xl shadow-emerald-500/30"
      >
        <Check className="w-12 h-12 text-white" strokeWidth={3} />
      </motion.div>
      
      <h2 className="text-3xl font-bold text-gray-900 mb-3">You're All Set!</h2>
      <p className="text-gray-600 text-lg mb-8">
        {request.urgency === 'now' 
          ? "We're finding you a helper right now..." 
          : "Your session has been scheduled"
        }
      </p>
      
      {/* Request summary card */}
      <div className="bg-white rounded-3xl border border-gray-200 shadow-lg max-w-lg mx-auto overflow-hidden">
        <div className="bg-gradient-to-r from-gray-900 to-gray-800 p-6 text-white">
          <p className="text-sm text-gray-400 mb-1">Session Confirmation</p>
          <p className="text-xl font-bold">{request.title || 'Tech Support Session'}</p>
        </div>
        
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-gray-100">
            <div className="flex items-center gap-3 text-gray-600">
              <Tag className="w-5 h-5" />
              <span>Category</span>
            </div>
            <span className="font-semibold text-gray-900">{categoryNames[request.category]}</span>
          </div>
          
          <div className="flex items-center justify-between py-3 border-b border-gray-100">
            <div className="flex items-center gap-3 text-gray-600">
              <Clock className="w-5 h-5" />
              <span>Duration</span>
            </div>
            <span className="font-semibold text-gray-900">{request.session_duration} minutes</span>
          </div>
          
          <div className="flex items-center justify-between py-3 border-b border-gray-100">
            <div className="flex items-center gap-3 text-gray-600">
              <Calendar className="w-5 h-5" />
              <span>When</span>
            </div>
            <span className="font-semibold text-gray-900">
              {request.urgency === 'now' ? 'Now' : `${request.scheduled_date} at ${request.scheduled_time}`}
            </span>
          </div>
          
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3 text-gray-600">
              <span className="text-lg">💳</span>
              <span>Total</span>
            </div>
            <span className="text-2xl font-bold text-gray-900">${request.price}</span>
          </div>
        </div>
        
        {/* Helper matching status */}
        <div className="bg-blue-50 p-6 border-t border-blue-100">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center">
                <User className="w-7 h-7 text-blue-600" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-white">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
              </div>
            </div>
            <div className="text-left">
              <p className="font-semibold text-gray-900">Finding your helper...</p>
              <p className="text-sm text-gray-600">Usually takes less than 2 minutes</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Action buttons */}
      <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
        <Link to={createPageUrl("Session") + `?id=${request.id}`}>
          <Button size="lg" className="bg-gray-900 hover:bg-gray-800 px-8 py-6 text-lg rounded-2xl">
            <Video className="w-5 h-5 mr-2" />
            Go to Session
          </Button>
        </Link>
        <Link to={createPageUrl("UserDashboard")}>
          <Button size="lg" variant="outline" className="px-8 py-6 text-lg rounded-2xl">
            <MessageSquare className="w-5 h-5 mr-2" />
            View Dashboard
          </Button>
        </Link>
      </div>
    </motion.div>
  );
}