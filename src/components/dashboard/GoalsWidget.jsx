import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Target, Star, Award } from "lucide-react";

export default function GoalsWidget({ 
  weeklySessions = 0, 
  weeklyGoal = 10,
  totalEarnings = 0,
  badges = []
}) {
  const progress = Math.min((weeklySessions / weeklyGoal) * 100, 100);
  
  const achievementBadges = [
    { id: 'first_session', label: 'First Session', icon: Star, unlocked: totalEarnings > 0 },
    { id: 'ten_sessions', label: '10 Sessions', icon: Trophy, unlocked: weeklySessions >= 10 },
    { id: 'highly_rated', label: 'Highly Rated', icon: Award, unlocked: badges.includes('highly_rated') },
    { id: 'quick_responder', label: 'Quick Responder', icon: Target, unlocked: badges.includes('quick_responder') }
  ];

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-600" />
          Goals & Achievements
        </h3>

        <div className="mb-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-600">Weekly Sessions</span>
            <span className="font-semibold text-gray-900">{weeklySessions} / {weeklyGoal}</span>
          </div>
          <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-gray-700 mb-2">Achievements</p>
          <div className="grid grid-cols-2 gap-2">
            {achievementBadges.map((badge) => {
              const Icon = badge.icon;
              return (
                <div 
                  key={badge.id}
                  className={`flex items-center gap-2 p-2 rounded-lg ${
                    badge.unlocked 
                      ? 'bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200' 
                      : 'bg-gray-50 border border-gray-200 opacity-50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${badge.unlocked ? 'text-yellow-600' : 'text-gray-400'}`} />
                  <span className={`text-xs font-medium ${badge.unlocked ? 'text-gray-900' : 'text-gray-500'}`}>
                    {badge.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}