import React from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, User, Languages } from "lucide-react";
import { skillLabels } from "@/components/skillConfig";
import SeniorFriendlyBadge from "@/components/helper/SeniorFriendlyBadge";
import { useNavigate } from "react-router-dom";
import { createPageUrl, formatSessionsCount } from "@/utils";

export default function HelperCard({ helper, onConnect }) {
  const navigate = useNavigate();

  const handleViewProfile = () => {
    navigate(createPageUrl("HelperProfile") + `?id=${helper.id}&from=chatbot`);
  };

  const base60 = helper?.rate_60_minutes ?? helper?.hourly_rate ?? 0;
  const rate60 = Math.max(1, Math.round(Number(base60 || 0)));
  const rate30 = Math.max(
    1,
    Math.round(
      helper?.rate_30_minutes ??
        (Number(base60) ? Number(base60) / 2 : 0)
    )
  );
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 hover:shadow-lg transition-all flex flex-col h-full">
      <div className="flex-1 flex flex-col">
        <div className="flex items-start gap-4 mb-4">
          <div 
            onClick={handleViewProfile}
            className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
          >
            {helper.profile_picture_url ? (
              <img
                src={helper.profile_picture_url}
                alt={helper.display_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <User className="w-8 h-8 text-gray-400" />
              </div>
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 
                onClick={handleViewProfile}
                className="font-semibold text-gray-900 truncate cursor-pointer hover:underline"
              >
                {helper.display_name}
              </h4>
              {helper.senior_friendly && <SeniorFriendlyBadge />}
            </div>
            <div className="flex items-center gap-1 mb-2">
              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
              <span className="text-sm font-medium text-gray-900">
                {helper.average_rating?.toFixed(1) || '5.0'}
              </span>
              <span className="text-sm text-gray-500">
                ({formatSessionsCount(helper.total_sessions)})
              </span>
            </div>
            {helper.rate_30_minutes ||
            helper.rate_60_minutes ||
            helper.hourly_rate ? (
              <p className="text-sm text-gray-600">
                ${rate30}/30m • ${rate60}/60m
              </p>
            ) : (
              <p className="text-sm text-gray-500">Rate not set</p>
            )}
            {helper.languages && helper.languages.length > 0 && (
              <div className="flex items-center gap-1 mt-1 text-gray-500">
                <Languages className="w-3 h-3" />
                <span className="text-xs truncate">
                  {helper.languages.slice(0, 2).join(', ')}
                  {helper.languages.length > 2 && ` +${helper.languages.length - 2}`}
                </span>
              </div>
            )}
          </div>
        </div>

        <p 
          className="text-sm text-gray-600 mb-4"
          style={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden'
          }}
        >
          {helper.bio}
        </p>

        <div className="flex flex-wrap gap-1.5 mb-4" style={{ minHeight: '28px' }}>
          {helper.skills?.slice(0, 3).map((skill) => (
            <Badge
              key={skill}
              className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5"
            >
              {skillLabels[skill] || skill}
            </Badge>
          ))}
          {helper.skills?.length > 3 && (
            <Badge className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5">
              +{helper.skills.length - 3}
            </Badge>
          )}
        </div>
      </div>

      <div className="mt-auto">
        <Button
          onClick={() => onConnect(helper)}
          className="w-full bg-gray-900 hover:bg-gray-800 rounded-xl"
        >
          Connect & Chat
        </Button>
      </div>
    </div>
  );
}