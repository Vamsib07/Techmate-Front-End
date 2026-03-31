import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Clock, TrendingUp, Award, Zap } from "lucide-react";
import { formatSessionsCount } from "@/utils";

export default function HelperStatsCard({ helper }) {
  const stats = [
    {
      icon: Clock,
      label: 'Response Time',
      value: '< 5 min',
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    },
    {
      icon: TrendingUp,
      label: 'Success Rate',
      value: '98%',
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100'
    },
    {
      icon: Award,
      label: 'Completed',
      value: formatSessionsCount(helper?.total_sessions),
      color: 'text-purple-600',
      bgColor: 'bg-purple-100'
    },
    {
      icon: Zap,
      label: 'Member Since',
      value: new Date(helper?.created_date).getFullYear() || '2024',
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100'
    }
  ];

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Helper Stats</h3>
        <div className="grid grid-cols-2 gap-4">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div key={idx} className="text-center">
                <div className={`w-12 h-12 ${stat.bgColor} rounded-xl mx-auto mb-2 flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <p className="text-lg font-bold text-gray-900">{stat.value}</p>
                <p className="text-xs text-gray-600">{stat.label}</p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}