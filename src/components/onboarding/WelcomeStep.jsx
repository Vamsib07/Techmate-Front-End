import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, DollarSign, Calendar, Users, Shield, Zap } from "lucide-react";

export default function WelcomeStep() {
  return (
    <>
      <div className="text-center mb-8">
        <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-3xl mx-auto mb-6 flex items-center justify-center">
          <Zap className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-4xl font-bold text-gray-900 mb-3">Welcome to TechBuddy! 👋</h2>
        <p className="text-xl text-gray-600">Let's get you set up to start helping people and earning money</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center mb-4">
              <DollarSign className="w-6 h-6 text-emerald-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Set Your Own Rate</h3>
            <p className="text-sm text-gray-600">You control your hourly rate. Most helpers earn $20-40/hour.</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-4">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Flexible Schedule</h3>
            <p className="text-sm text-gray-600">Work when you want. Accept sessions that fit your schedule.</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mb-4">
              <Users className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Help Real People</h3>
            <p className="text-sm text-gray-600">Make a difference by helping people solve their tech problems.</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center mb-4">
              <Shield className="w-6 h-6 text-yellow-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Safe & Secure</h3>
            <p className="text-sm text-gray-600">All payments are processed securely. Get paid weekly or bi-weekly.</p>
          </CardContent>
        </Card>
      </div>

      <div className="bg-gradient-to-r from-blue-50 to-emerald-50 rounded-2xl p-8 border border-blue-100">
        <h3 className="font-bold text-gray-900 mb-4 text-lg">What to expect in this setup:</h3>
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-gray-900">Step 1: Basic Info</p>
              <p className="text-sm text-gray-600">Tell us about yourself - name, location, languages</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-gray-900">Step 2: Skills</p>
              <p className="text-sm text-gray-600">Choose what tech problems you can solve</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-gray-900">Step 3: Set Your Rate</p>
              <p className="text-sm text-gray-600">Decide how much you want to charge per hour</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-gray-900">Step 4: Best Practices</p>
              <p className="text-sm text-gray-600">Learn quick tips to deliver great sessions</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}