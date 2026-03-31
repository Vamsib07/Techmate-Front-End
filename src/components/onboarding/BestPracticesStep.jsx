import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Lightbulb, Heart, Clock, MessageSquare, ThumbsUp, Star } from "lucide-react";

export default function BestPracticesStep() {
  return (
    <>
      <div className="text-center mb-8">
        <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-orange-400 rounded-3xl mx-auto mb-6 flex items-center justify-center">
          <Lightbulb className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-3">Tips for Success</h2>
        <p className="text-gray-600 text-lg">Follow these best practices to get great reviews and more bookings</p>
      </div>

      <div className="space-y-4 mb-8">
        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <Heart className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Be Patient & Friendly</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Remember, many customers are frustrated or anxious about tech. Speak calmly, use simple language, and reassure them that you'll solve the problem together.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <Clock className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Show Up On Time</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Punctuality builds trust. Join sessions a minute early if possible. If you're running late, message the customer immediately.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <MessageSquare className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Communicate Clearly</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Avoid jargon. Explain steps simply: "Let's click the Settings icon in the top right." Check frequently: "Does that make sense?"
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-yellow-500">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <ThumbsUp className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Go the Extra Mile</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  After solving the issue, ask "Is there anything else I can help with?" Share a quick tip to prevent the problem from happening again.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <Star className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Build Your Reputation</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Great reviews = more bookings. Complete sessions professionally, follow up if needed, and always leave customers feeling helped and valued.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-8 text-white">
        <h3 className="font-bold text-xl mb-4">Remember: You're Making a Difference 💙</h3>
        <p className="text-gray-300 leading-relaxed">
          Every time you help someone fix their phone, connect to Wi-Fi, or video call their family, you're reducing their stress and improving their life. That's what makes TechBuddy special.
        </p>
      </div>
    </>
  );
}