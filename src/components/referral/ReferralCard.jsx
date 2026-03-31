import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Gift, Copy, Share2, DollarSign, Users, Check } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";

export default function ReferralCard() {
  const [copied, setCopied] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me()
  });

  const { data: referrals = [] } = useQuery({
    queryKey: ['my-referrals'],
    queryFn: async () => {
      const user = await base44.auth.me();
      return base44.entities.Referral.filter({ referrer_email: user.email });
    },
    enabled: !!user
  });

  const referralCode = user?.referral_code || generateReferralCode(user?.email);
  const referralLink = `${window.location.origin}/?ref=${referralCode}`;
  const completedReferrals = referrals.filter(r => r.status === 'completed').length;
  const isPremium = user?.is_premium || false;
  const membershipExpires = user?.membership_expires ? new Date(user.membership_expires) : null;
  const daysRemaining = membershipExpires ? Math.ceil((membershipExpires - new Date()) / (1000 * 60 * 60 * 24)) : 0;

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success("Referral link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join TechBuddy',
          text: 'Get $10 off your first tech help session!',
          url: referralLink
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          handleCopy();
        }
      }
    } else {
      handleCopy();
    }
  };

  return (
    <Card className="bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 border-2 border-purple-200">
      <CardContent className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center">
            <Gift className="w-7 h-7 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">Refer & Earn</h3>
            <p className="text-sm text-gray-600">Get 3 months free membership for each friend</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-xl p-4 border border-purple-100">
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-purple-600" />
              <p className="text-sm text-gray-600">Referrals</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{completedReferrals}</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-purple-100">
            <div className="flex items-center gap-2 mb-1">
              <Gift className="w-4 h-4 text-purple-600" />
              <p className="text-sm text-gray-600">Membership</p>
            </div>
            <p className="text-lg font-bold text-gray-900">{isPremium ? 'Premium' : 'Free'}</p>
          </div>
        </div>

        {/* Referral Code */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Your Referral Link</label>
          <div className="flex gap-2">
            <Input
              value={referralLink}
              readOnly
              className="bg-white border-purple-200"
            />
            <Button
              onClick={handleCopy}
              variant="outline"
              className="border-purple-200 hover:bg-purple-50"
            >
              {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
            </Button>
            <Button
              onClick={handleShare}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              <Share2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* How it works */}
        <div className="bg-white rounded-xl p-4 border border-purple-100">
          <h4 className="font-semibold text-gray-900 mb-3 text-sm">How it works:</h4>
          <div className="space-y-2 text-sm text-gray-600">
            <div className="flex items-start gap-2">
              <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-purple-600">1</span>
              </div>
              <p>Share your referral link with friends</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-purple-600">2</span>
              </div>
              <p>They get 3 months free premium membership</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-bold text-purple-600">3</span>
              </div>
              <p>You get 3 months free membership after their first session</p>
            </div>
          </div>
        </div>

        {isPremium && membershipExpires && (
          <div className="mt-4 bg-gradient-to-r from-emerald-500 to-green-500 rounded-xl p-4 text-white">
            <div className="flex items-center gap-2 mb-1">
              <Gift className="w-5 h-5" />
              <p className="font-semibold">Premium Membership Active</p>
            </div>
            <p className="text-2xl font-bold">{daysRemaining} days</p>
            <p className="text-sm text-emerald-100 mt-1">Expires on {membershipExpires.toLocaleDateString()}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function generateReferralCode(email) {
  if (!email) return 'TECHBUDDY';
  const hash = email.split('').reduce((a, b) => {
    a = ((a << 5) - a) + b.charCodeAt(0);
    return a & a;
  }, 0);
  return `TB${Math.abs(hash).toString(36).toUpperCase().substring(0, 6)}`;
}