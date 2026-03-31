import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, Clock } from "lucide-react";

export default function AvailabilityDisplay({ availability }) {
  if (!availability || Object.keys(availability).length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Availability
          </h3>
          <p className="text-gray-600 text-sm">Schedule directly with helper</p>
        </CardContent>
      </Card>
    );
  }

  const upcomingDates = Object.entries(availability)
    .filter(([date]) => new Date(date) >= new Date())
    .sort(([a], [b]) => new Date(a) - new Date(b))
    .slice(0, 5);

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-600" />
          Upcoming Availability
        </h3>
        
        {upcomingDates.length > 0 ? (
          <div className="space-y-3">
            {upcomingDates.map(([date, slots]) => (
              <div key={date} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex flex-col items-center justify-center flex-shrink-0">
                  <span className="text-xs text-blue-600 font-medium">
                    {new Date(date).toLocaleDateString('en-US', { month: 'short' })}
                  </span>
                  <span className="text-lg font-bold text-blue-800">
                    {new Date(date).getDate()}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 mb-1">
                    {new Date(date).toLocaleDateString('en-US', { weekday: 'long' })}
                  </p>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock className="w-3 h-3" />
                    <span>{slots.length} time slot{slots.length !== 1 ? 's' : ''} available</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-600 text-sm">No upcoming availability set</p>
        )}
      </CardContent>
    </Card>
  );
}