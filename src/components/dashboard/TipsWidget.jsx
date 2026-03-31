import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Lightbulb, ChevronRight } from "lucide-react";

export default function TipsWidget() {
  const tips = [
    {
      title: 'Complete your profile',
      description: 'Add a profile photo and bio to get 3x more bookings',
      link: '/helper-profile'
    },
    {
      title: 'Respond within 5 minutes',
      description: 'Quick responses lead to higher acceptance rates',
      link: null
    },
    {
      title: 'Ask for reviews',
      description: 'Politely request 5-star reviews after great sessions',
      link: null
    }
  ];

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-yellow-600" />
          Tips to Succeed
        </h3>
        <div className="space-y-3">
          {tips.map((tip, idx) => (
            <div 
              key={idx}
              className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <div className="flex-1">
                <p className="font-medium text-gray-900 text-sm">{tip.title}</p>
                <p className="text-xs text-gray-600 mt-1">{tip.description}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0 mt-1" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}