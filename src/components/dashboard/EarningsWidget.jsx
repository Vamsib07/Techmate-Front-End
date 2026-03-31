import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { DollarSign, TrendingUp, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function EarningsWidget({ 
  todayEarnings = 0, 
  weekEarnings = 0, 
  nextPayoutDate, 
  nextPayoutAmount = 0 
}) {
  const progress = Math.min((weekEarnings / 500) * 100, 100);

  return (
    <Card className="bg-gradient-to-br from-emerald-50 to-green-50 border-emerald-200">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            Earnings at a Glance
          </h3>
          <Link to={createPageUrl("PayoutSettings")}>
            <button className="text-sm text-emerald-600 hover:text-emerald-700 font-medium">
              View Details
            </button>
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-4">
          <div>
            <p className="text-sm text-gray-600 mb-1">Today</p>
            <p className="text-2xl font-bold text-gray-900">${todayEarnings.toFixed(0)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">This Week</p>
            <p className="text-2xl font-bold text-gray-900">${weekEarnings.toFixed(0)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Next Payout</p>
            <p className="text-2xl font-bold text-emerald-600">${nextPayoutAmount.toFixed(0)}</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Progress to payout</span>
            <span className="font-medium text-gray-900">${weekEarnings.toFixed(0)} / $500</span>
          </div>
          <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-emerald-500 to-green-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          {nextPayoutDate && (
            <div className="flex items-center gap-2 text-sm text-gray-600 mt-2">
              <Calendar className="w-4 h-4" />
              <span>Next payout: {new Date(nextPayoutDate).toLocaleDateString()}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}