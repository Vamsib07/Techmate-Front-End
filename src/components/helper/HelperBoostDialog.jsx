import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Zap, DollarSign, Check } from "lucide-react";
import { toast } from "sonner";
import { purchaseBoost } from "@/api/helpersApi";
import { createWalletTopUp, fetchWallet } from "@/api/paymentsApi";
import { createPageUrl } from "@/utils";
import { Link } from "react-router-dom";

const BOOST_MIN_HOURS = 1;
const BOOST_MAX_HOURS = 24;
const BOOST_PRICE_PER_HOUR = 1;

export default function HelperBoostDialog({ open, onOpenChange, helperEmail }) {
  const [boostHours, setBoostHours] = useState(1);
  const [isBoostLoading, setIsBoostLoading] = useState(false);
  const [showAddFundsModal, setShowAddFundsModal] = useState(false);
  const [addFundsAmountCents, setAddFundsAmountCents] = useState(0);
  const [isAddFundsLoading, setIsAddFundsLoading] = useState(false);

  const queryClient = useQueryClient();

  const { data: walletData } = useQuery({
    queryKey: ["wallet", helperEmail],
    queryFn: () => fetchWallet(null, helperEmail),
    enabled: !!helperEmail && (open || showAddFundsModal),
  });

  useEffect(() => {
    if (!open) {
      setBoostHours(1);
    }
  }, [open]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const topupSuccess = params.get("topup") === "success";

    if (topupSuccess) {
      toast.success("Funds added successfully! You can now boost your profile.");
      queryClient.invalidateQueries(["wallet"]);
      queryClient.invalidateQueries(["helper-profile"]);
      const pending = sessionStorage.getItem("pending_boost_hours");
      if (pending) {
        sessionStorage.removeItem("pending_boost_hours");
        setBoostHours(parseInt(pending, 10) || 1);
        onOpenChange?.(true);
      }
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [queryClient, onOpenChange]);

  const handleBoost = async () => {
    if (!helperEmail || boostHours < 1) return;
    setIsBoostLoading(true);
    try {
      const isEmail = helperEmail.includes("@");
      const payload = {
        [isEmail ? "email" : "mobile"]: helperEmail,
        hours: boostHours,
      };
      const result = await purchaseBoost(payload);

      if (result?.insufficient) {
        setAddFundsAmountCents(result.amount_needed_cents ?? result.required_cents ?? 0);
        onOpenChange?.(false);
        setShowAddFundsModal(true);
        toast.error("Insufficient wallet balance. Add funds to continue.");
      } else {
        toast.success(
          `Profile boosted for ${boostHours} hour${boostHours > 1 ? "s" : ""}!`
        );
        queryClient.invalidateQueries(["helper-profile"]);
        queryClient.invalidateQueries(["wallet"]);
        onOpenChange?.(false);
        setBoostHours(1);
      }
    } catch (err) {
      toast.error(err?.message || "Failed to boost profile");
    } finally {
      setIsBoostLoading(false);
    }
  };

  const handleAddFundsAndBoost = async () => {
    if (!helperEmail || addFundsAmountCents < 100) return;
    setIsAddFundsLoading(true);
    try {
      const result = await createWalletTopUp({
        helper_email: helperEmail,
        amount_cents: Math.max(100, addFundsAmountCents),
      });
      if (result?.checkout_url) {
        sessionStorage.setItem("pending_boost_hours", String(boostHours));
        window.location.href = result.checkout_url;
      } else {
        toast.error("Could not create checkout. Please try again.");
      }
    } catch (err) {
      toast.error(err?.message || "Failed to add funds");
    } finally {
      setIsAddFundsLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              Boost Your Profile
            </DialogTitle>
            <DialogDescription>
              Drag to select hours. $1 per hour — appear at the top of search
              results
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 mt-6">
            {walletData?.wallet && (
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">Wallet balance</span>
                <span className="font-semibold text-gray-900">
                  ${((walletData.wallet.balance_cents || 0) / 100).toFixed(2)}
                </span>
              </div>
            )}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-700">
                  Boost duration
                </span>
                <span className="text-lg font-bold text-amber-600">
                  {boostHours} hour{boostHours !== 1 ? "s" : ""}
                </span>
              </div>
              <Slider
                value={[boostHours]}
                onValueChange={([v]) =>
                  setBoostHours(
                    Math.max(BOOST_MIN_HOURS, Math.min(BOOST_MAX_HOURS, v))
                  )
                }
                min={BOOST_MIN_HOURS}
                max={BOOST_MAX_HOURS}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>{BOOST_MIN_HOURS}h</span>
                <span>{BOOST_MAX_HOURS}h</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-amber-50 rounded-xl border border-amber-200">
              <span className="font-medium text-gray-900">Total amount</span>
              <span className="text-2xl font-bold text-amber-600">
                ${boostHours * BOOST_PRICE_PER_HOUR}
              </span>
            </div>

            <div className="bg-gray-50 rounded-xl p-4">
              <h4 className="font-semibold text-gray-900 mb-2">
                What you get:
              </h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  Appear at the top of search results
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  &quot;Boosted&quot; badge on your profile
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  Higher visibility to new clients
                </li>
              </ul>
            </div>

            <Button
              onClick={handleBoost}
              disabled={isBoostLoading}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 py-6 text-lg"
            >
              {isBoostLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Processing...
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5 mr-2" />
                  Pay ${boostHours * BOOST_PRICE_PER_HOUR} &amp; Boost
                </>
              )}
            </Button>
            <Link
              to={createPageUrl("PayoutSettings")}
              className="block text-center text-sm text-gray-500 hover:text-gray-700 mt-2"
              onClick={() => onOpenChange?.(false)}
            >
              View wallet &amp; transactions →
            </Link>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddFundsModal} onOpenChange={setShowAddFundsModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-600" />
              Add Funds to Wallet
            </DialogTitle>
            <DialogDescription>
              Your wallet balance is insufficient for this boost. Add funds via
              secure checkout to continue.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
              <p className="text-sm text-gray-700 mb-1">
                Amount needed for boost:
              </p>
              <p className="text-2xl font-bold text-amber-700">
                ${((addFundsAmountCents || 0) / 100).toFixed(2)}
              </p>
              <p className="text-xs text-gray-500 mt-2">
                Minimum top-up is $1. You can add more for future boosts.
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowAddFundsModal(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddFundsAndBoost}
                disabled={isAddFundsLoading || addFundsAmountCents < 100}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700"
              >
                {isAddFundsLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Redirecting...
                  </>
                ) : (
                  <>
                    <DollarSign className="w-4 h-4 mr-2" />
                    Add ${((addFundsAmountCents || 0) / 100).toFixed(2)} &amp;
                    Continue
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

