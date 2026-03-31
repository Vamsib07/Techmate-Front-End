import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle2, Star } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

export default function WorkHistorySection({ helperEmail }) {
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['helper-work-history', helperEmail],
    queryFn: async () => {
      const requests = await base44.entities.HelpRequest.filter({ 
        helper_id: helperEmail,
        status: 'completed'
      });
      return requests.slice(0, 10); // Show last 10 sessions
    },
    enabled: !!helperEmail
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (sessions.length === 0) {
    return null;
  }

  const categoryLabels = {
    iphone_help: 'iPhone',
    android_help: 'Android',
    gmail: 'Email',
    windows_slow: 'Windows',
    mac_finder: 'Mac',
    wifi_not_connecting: 'Wi-Fi',
    printer_offline: 'Printer',
    zoom_camera: 'Zoom',
    other: 'Tech Support'
  };

  return (
    <Card>
      <CardContent className="p-8">
        <div className="flex items-center gap-2 mb-6">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <h2 className="text-xl font-bold text-gray-900">Recent Work History</h2>
        </div>
        
        <div className="space-y-3">
          {sessions.map((session, idx) => (
            <div 
              key={session.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-4 flex-1">
                <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-medium text-gray-900">
                      {session.title || categoryLabels[session.category] || 'Tech Support Session'}
                    </p>
                    {session.rating && (
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        <span className="text-sm font-semibold text-gray-700">{session.rating}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {session.session_duration} min
                    </span>
                    <span>•</span>
                    <span>{new Date(session.updated_date).toLocaleDateString()}</span>
                    {session.review && (
                      <>
                        <span>•</span>
                        <Badge className="bg-emerald-100 text-emerald-700 text-xs">
                          5-star review
                        </Badge>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 pt-4 border-t border-gray-200 text-center">
          <p className="text-sm text-gray-600">
            Showing {sessions.length} most recent session{sessions.length !== 1 ? 's' : ''}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}