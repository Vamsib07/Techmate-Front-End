import React from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Zap, MessageSquare, Video, Clock } from "lucide-react";

export default function QuickActionBar({ 
  isAvailable, 
  onToggleAvailable, 
  unreadMessages = 0,
  pendingRequests = 0 
}) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleAvailable}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all ${
              isAvailable 
                ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' 
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${isAvailable ? 'bg-emerald-500' : 'bg-gray-400'}`} />
            {isAvailable ? 'Available Now' : 'Offline'}
          </button>
          
          {isAvailable && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Clock className="w-4 h-4" />
              <span>Ready for sessions</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <Link to={createPageUrl("HelperMessages")}>
            <Button variant="outline" className="relative gap-2">
              <MessageSquare className="w-4 h-4" />
              Messages
              {unreadMessages > 0 && (
                <Badge className="ml-1 bg-blue-600 text-white px-2 py-0">
                  {unreadMessages}
                </Badge>
              )}
            </Button>
          </Link>

          {pendingRequests > 0 && (
            <Button className="bg-blue-600 hover:bg-blue-700 gap-2">
              <Zap className="w-4 h-4" />
              {pendingRequests} New Request{pendingRequests !== 1 ? 's' : ''}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}