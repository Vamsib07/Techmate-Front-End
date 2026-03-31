import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, Clock, Star, CheckCircle2 } from "lucide-react";

export default function PerformanceCard({ 
  acceptanceRate = 0, 
  avgResponseTime = 0, 
  satisfaction = 0, 
  completionRate = 0 
}) {
  const metrics = [
    {
      label: 'Acceptance Rate',
      value: `${acceptanceRate}%`,
      icon: CheckCircle2,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    },
    {
      label: 'Avg Response',
      value: `${avgResponseTime} min`,
      icon: Clock,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100'
    },
    {
      label: 'Satisfaction',
      value: `${satisfaction}%`,
      icon: Star,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100'
    },
    {
      label: 'Completion',
      value: `${completionRate}%`,
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100'
    }
  ];

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-gray-700" />
          Performance Score
        </h3>
        <div className="grid grid-cols-2 gap-4">
          {metrics.map((metric, idx) => {
            const Icon = metric.icon;
            return (
              <div key={idx} className="text-center">
                <div className={`w-12 h-12 ${metric.bgColor} rounded-xl mx-auto mb-2 flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${metric.color}`} />
                </div>
                <p className="text-2xl font-bold text-gray-900">{metric.value}</p>
                <p className="text-xs text-gray-600 mt-1">{metric.label}</p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}