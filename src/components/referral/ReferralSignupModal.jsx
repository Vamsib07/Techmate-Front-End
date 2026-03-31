import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Gift, CheckCircle2 } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function ReferralSignupModal({ isOpen, onClose, referralCode }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Check if authenticated
      const authenticated = await base44.auth.isAuthenticated();
      if (authenticated) {
        const user = await base44.auth.me();
        
        // Update user with referral code and grant 3 months membership
        const membershipExpires = new Date();
        membershipExpires.setMonth(membershipExpires.getMonth() + 3);
        
        await base44.auth.updateMe({
          referred_by_code: referralCode,
          is_premium: true,
          membership_expires: membershipExpires.toISOString().split('T')[0]
        });

        // Find referrer and create referral record
        const users = await base44.entities.User.filter({ referral_code: referralCode });
        if (users && users.length > 0) {
          const referrer = users[0];
          await base44.entities.Referral.create({
            referrer_email: referrer.email,
            referred_email: user.email,
            referral_code: referralCode,
            status: 'pending'
          });
        }

        onClose();
      } else {
        // Redirect to signup with referral code
        window.location.href = `/signup?ref=${referralCode}`;
      }
    } catch (error) {
      console.error('Referral signup error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!referralCode) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Gift className="w-8 h-8 text-white" />
          </div>
          <DialogTitle className="text-center text-2xl">You've Been Invited! 🎉</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-4 border-2 border-purple-200">
            <div className="flex items-center justify-center gap-2 mb-2">
              <CheckCircle2 className="w-5 h-5 text-purple-600" />
              <p className="font-bold text-purple-900">Get 3 Months Free Premium Membership!</p>
            </div>
            <p className="text-sm text-center text-gray-600">
              A friend invited you to TechBuddy. Sign up now to claim your free 3 months of premium membership.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 py-6 text-lg"
            >
              {isSubmitting ? 'Processing...' : 'Claim Free Membership'}
            </Button>
          </form>

          <p className="text-xs text-center text-gray-500">
            Premium membership will be activated immediately upon signup
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}