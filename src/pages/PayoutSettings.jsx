import React, { useState, useEffect } from "react";
// import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
// import { Link } from "react-router-dom";
// import { createPageUrl } from "@/utils";
import { getUserIdentifierFromStorage } from "@/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { loadStripe } from "@stripe/stripe-js";
import {
  fetchWallet,
  withdraw,
  fetchPayouts,
  createConnectLink,
  createWalletTopUp,
  fetchPayoutSettings,
  addBankAccount,
  completeBankAccount,
  updatePayoutSchedule,
  withdrawFromWallet,
  createAddFundsIntent,
  createAddFundsCheckoutSession,
} from "@/api/paymentsApi";
import { fetchHelperProfile } from "@/api/helpersApi";
import {
  ArrowLeft,
  CreditCard,
  DollarSign,
  Calendar,
  TrendingUp,
  Clock,
  Heart,
  AlertCircle,
} from "lucide-react";

export default function PayoutSettings() {
  const [formData, setFormData] = useState({
    payout_method: "bank_account",
    bank_account_holder: "",
    bank_account_number: "",
    bank_routing_number: "",
    bank_name: "",
    paypal_email: "",
    payout_schedule: "weekly",
  });
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [addFundsAmount, setAddFundsAmount] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isAddingFunds, setIsAddingFunds] = useState(false);
  const [payoutSettings, setPayoutSettings] = useState(null);
  const [isLoadingSettings, setIsLoadingSettings] = useState(false);
  const [messageModal, setMessageModal] = useState({
    open: false,
    title: "",
    message: "",
    variant: "info",
  });
  const [pendingRedirect, setPendingRedirect] = useState(null);
  const showMessage = (title, message, variant = "info", redirectUrl = null) => {
    setMessageModal({ open: true, title, message, variant });
    if (redirectUrl) setPendingRedirect(redirectUrl);
  };
  const closeMessageModal = () => {
    const url = pendingRedirect;
    setMessageModal((prev) => ({ ...prev, open: false }));
    setPendingRedirect(null);
    if (url) window.location.href = url;
  };
  const queryClient = useQueryClient();
  const userEmail =
    typeof window !== "undefined" ? getUserIdentifierFromStorage() : null;
  const helperEmail =
    typeof window !== "undefined" ? localStorage.getItem("helper_email") : null;
  const walletKeyEmail = userEmail || helperEmail;

  const { data: walletData } = useQuery({
    queryKey: ["wallet", walletKeyEmail],
    queryFn: () => fetchWallet(userEmail, helperEmail),
    enabled: !!walletKeyEmail,
  });

  const { data: payouts = [] } = useQuery({
    queryKey: ["payouts", walletKeyEmail],
    queryFn: () => fetchPayouts(walletKeyEmail),
    enabled: !!walletKeyEmail,
  });

  // Fetch helper profile to get onboarding status
  const { data: helperProfile } = useQuery({
    queryKey: ["helper-profile", helperEmail],
    queryFn: async () => {
      if (!helperEmail) return null;
      return await fetchHelperProfile({ email: helperEmail });
    },
    enabled: !!helperEmail,
  });

  // Determine if bank onboarding is complete
  const bankOnboardingComplete = Boolean(
    helperProfile?.bank_onboarding_complete || 
    helperProfile?.stripe_onboarding_status === 'complete'
  );

  const withdrawMutation = useMutation({
    mutationFn: async (amount) => {
      const amountNum = Number(amount || 0);
      if (amountNum < 1) {
        throw new Error("Amount must be at least $1.00");
      }
      const availableBalance = (walletData?.wallet?.balance_cents || 0) / 100;
      if (amountNum > availableBalance) {
        throw new Error("Insufficient balance");
      }
      return withdrawFromWallet({ amount: amountNum });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wallet", walletKeyEmail] });
      queryClient.invalidateQueries({ queryKey: ["payouts", walletKeyEmail] });
      setWithdrawAmount("");
      showMessage(
        "Withdrawal initiated",
        "Funds will arrive in 1–5 business days.",
        "success"
      );
    },
    onError: (err) => {
      showMessage(
        "Withdrawal failed",
        err.message || "Something went wrong. Please try again.",
        "error"
      );
    },
  });

  // Fetch payout settings on mount
  useEffect(() => {
    const loadPayoutSettings = async () => {
      setIsLoadingSettings(true);
      try {
        const settings = await fetchPayoutSettings();
        setPayoutSettings(settings);
        
        // Populate form with existing bank account info (masked)
        if (settings?.bank) {
          setFormData((prev) => ({
            ...prev,
            bank_account_holder: settings.bank.holderName || "",
            bank_name: settings.bank.bankName || "",
            bank_routing_number: settings.bank.routingLast4 ? `****${settings.bank.routingLast4}` : "",
            bank_account_number: settings.bank.accountLast4 ? `****${settings.bank.accountLast4}` : "",
          }));
        }
        
        // Set schedule dropdown
        if (settings?.schedule?.interval) {
          const scheduleValue = settings.schedule.interval === "weekly" ? "weekly" : 
                               settings.schedule.interval === "monthly" ? "biweekly" : "weekly";
          setFormData((prev) => ({
            ...prev,
            payout_schedule: scheduleValue,
          }));
        }
      } catch (err) {
        console.error("Failed to load payout settings:", err);
        // Don't show error alert on mount - settings might not be set up yet
      } finally {
        setIsLoadingSettings(false);
      }
    };

    if (helperEmail) {
      loadPayoutSettings();
    }
  }, [helperEmail]);

  // Handle return_url query params after Stripe onboarding redirect
  useEffect(() => {
    const handleReturnUrl = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const success = urlParams.get('success');
      const refresh = urlParams.get('refresh');
      
      if (success === 'true') {
        // Check if this is from wallet topup (has session_id) or payout onboarding
        const sessionId = urlParams.get('session_id');
        
        if (sessionId) {
          // This is from wallet topup checkout session
          showMessage(
            "Payment successful",
            "Funds have been added to your wallet.",
            "success"
          );
          // Refresh wallet data
          queryClient.invalidateQueries({ queryKey: ["wallet", walletKeyEmail] });
          setAddFundsAmount("");
        } else {
          // This is from payout onboarding
          showMessage(
            "Verification complete",
            "Your payout settings are being updated.",
            "success"
          );
          
          // Refresh payout settings to get updated bank details
          try {
            const settings = await fetchPayoutSettings();
            setPayoutSettings(settings);
            
            // Update form with schedule if available
            if (settings?.schedule?.interval) {
              const scheduleValue = settings.schedule.interval === "weekly" ? "weekly" : 
                                   settings.schedule.interval === "monthly" ? "biweekly" : "weekly";
              setFormData((prev) => ({
                ...prev,
                payout_schedule: scheduleValue,
              }));
            }
            
            // Invalidate queries to refresh wallet and payout data
            queryClient.invalidateQueries({ queryKey: ["payouts", walletKeyEmail] });
            queryClient.invalidateQueries({ queryKey: ["wallet", walletKeyEmail] });
          } catch (err) {
            console.error("Failed to refresh payout settings:", err);
          }
        }
        
        // Clean up URL params
        window.history.replaceState({}, '', window.location.pathname);
      } else if (refresh === 'true') {
        // Optionally re-call /api/payouts/bank to get a fresh link
        // For now, just refresh the settings
        try {
          const settings = await fetchPayoutSettings();
          setPayoutSettings(settings);
        } catch (err) {
          console.error("Failed to refresh payout settings:", err);
        }
        
        // Clean up URL params
        window.history.replaceState({}, '', window.location.pathname);
      }
    };
    
    handleReturnUrl();
  }, []); // Run once on mount

  const handleAddFunds = async (e) => {
    e?.preventDefault();
    if (!walletKeyEmail || !addFundsAmount) return;
    
    const amountNum = Number(addFundsAmount);
    if (amountNum < 1) {
      showMessage("Invalid amount", "Amount must be at least $1.00.", "error");
      return;
    }
    
    setIsAddingFunds(true);
    try {
      // Create checkout session for wallet topup
      const result = await createAddFundsCheckoutSession({ amount: amountNum });
      
      // Extract checkout session URL from response
      const checkoutUrl = result?.url || result?.data?.url;
      
      if (!checkoutUrl) {
        showMessage(
          "Checkout error",
          "Could not create checkout session. Please try again.",
          "error"
        );
        setIsAddingFunds(false);
        return;
      }
      
      // Redirect to Stripe Checkout hosted page
      // The webhook will handle the wallet credit when payment completes
      window.location.href = checkoutUrl;
      // Note: setIsAddingFunds(false) is not called here because we redirect
    } catch (err) {
      showMessage(
        "Add funds failed",
        err?.message || "Failed to add funds. Please try again.",
        "error"
      );
      setIsAddingFunds(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    
    setIsSaving(true);
    try {
      // Only handle bank account for now (other methods can be added later)
      if (formData.payout_method === "bank_account") {
        // Prepare schedule data from form
        let scheduleData = null;
        if (formData.payout_schedule) {
          const scheduleInterval = formData.payout_schedule === "weekly" ? "weekly" : 
                                  formData.payout_schedule === "biweekly" ? "monthly" : "manual";
          scheduleData = {
            interval: scheduleInterval,
            weekly_anchor: scheduleInterval === "weekly" ? "monday" : undefined,
          };
        }
        
        // POST to /api/payouts/bank with schedule data
        const result = await addBankAccount({ schedule: scheduleData });
        
        // Check if already onboarded
        const alreadyOnboarded = result?.alreadyOnboarded || result?.data?.alreadyOnboarded;
        
        if (alreadyOnboarded) {
          // Bank account already linked, just schedule was updated
          showMessage(
            "Schedule updated",
            "Payout schedule updated successfully!",
            "success"
          );
          setIsSaving(false);
          
          // Refresh payout settings
          try {
            const settings = await fetchPayoutSettings();
            setPayoutSettings(settings);
            queryClient.invalidateQueries({ queryKey: ["helper-profile", helperEmail] });
          } catch (err) {
            console.error("Failed to refresh payout settings:", err);
          }
          return;
        }
        
        // Extract accountLinkUrl from response
        const accountLinkUrl = result?.accountLinkUrl || result?.data?.accountLinkUrl;
        
        if (!accountLinkUrl) {
          showMessage(
            "Onboarding error",
            "Could not generate onboarding link. Please try again.",
            "error"
          );
          setIsSaving(false);
          return;
        }
        
        // Show message; redirect when user clicks OK
        showMessage(
          "Redirecting to Stripe",
          "You will complete verification and connect your bank account. Click OK to continue.",
          "info",
          accountLinkUrl
        );
      } else {
        // For other payment methods (PayPal, etc.), use legacy flow for now
        const link = await createConnectLink({ user_email: walletKeyEmail });
        if (link?.url) {
          window.location.href = link.url;
        } else {
          showMessage(
            "Stripe Connect",
            "Stripe connect link generated. Please check again.",
            "info"
          );
        }
      }
    } catch (error) {
      console.error("Failed to save:", error);
      showMessage(
        "Save failed",
        error.message || "Failed to save settings. Please try again.",
        "error"
      );
      setIsSaving(false);
    }
    // Note: setIsSaving(false) is not called here because we redirect on success
  };

  const pendingEarnings = (walletData?.wallet?.balance_cents || 0) / 100;
  const nextPayoutDate = new Date();
  nextPayoutDate.setDate(
    nextPayoutDate.getDate() + (formData.payout_schedule === "weekly" ? 7 : 14),
  );

  // Calculate tips from transactions
  const tipsReceived =
    walletData?.transactions
      ?.filter((t) => t.reason === "tip" && t.type === "credit")
      .reduce((sum, t) => sum + (t.amount_cents || 0), 0) / 100 || 0;

  const getTransactionLabel = (t) => {
    if (t.reason === "tip" && t.type === "credit") return "Tip Received";
    if (t.reason === "session_payment" && t.type === "credit")
      return "Session Earning";
    if (t.reason === "top_up" && t.type === "credit") return "Wallet Top-Up";
    if (t.reason === "boost" && t.type === "debit") return "Profile Boost";
    if (t.reason === "payout" && t.type === "debit") return "Withdrawal";
    if (t.reason === "session_payment" && t.type === "debit")
      return "Session Payment";
    return t.type === "credit" ? "Credit" : "Debit";
  };

  const getTransactionIcon = (t) => {
    if (t.reason === "tip" && t.type === "credit") return Heart;
    if (t.reason === "session_payment" && t.type === "credit")
      return DollarSign;
    if (t.reason === "top_up" && t.type === "credit") return CreditCard;
    if (t.reason === "boost" && t.type === "debit") return TrendingUp;
    if (t.reason === "payout" && t.type === "debit") return ArrowLeft;
    return t.type === "credit" ? DollarSign : ArrowLeft;
  };

  const getTransactionStyles = (t) => {
    if (t.reason === "tip" && t.type === "credit")
      return "bg-pink-50 border-pink-200";
    if (t.reason === "session_payment" && t.type === "credit")
      return "bg-emerald-50 border-emerald-200";
    if (t.reason === "top_up" && t.type === "credit")
      return "bg-blue-50 border-blue-200";
    if (t.reason === "boost" && t.type === "debit")
      return "bg-amber-50 border-amber-200";
    if (t.reason === "payout" && t.type === "debit")
      return "bg-gray-50 border-gray-200";
    return "border-gray-100";
  };

  const transactions = walletData?.transactions || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8 max-w-5xl">
        {/* Earnings Overview */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Pending Earnings</p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${pendingEarnings.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-pink-100 rounded-xl flex items-center justify-center">
                  <Heart className="w-6 h-6 text-pink-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Tips Received</p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${tipsReceived.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Next Payout</p>
                  <p className="text-lg font-bold text-gray-900">
                    {nextPayoutDate.toLocaleDateString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Paid Out</p>
                  <p className="text-2xl font-bold text-gray-900">
                    $
                    {payouts
                      .filter((p) => p.status === "paid")
                      .reduce((sum, p) => sum + (p.amount_cents || 0), 0) /
                      (100).toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-4 mb-8">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <Input
              placeholder="Amount to withdraw (USD)"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              className="md:w-64"
            />
            <Button
              onClick={() => withdrawMutation.mutate(withdrawAmount)}
              disabled={!withdrawAmount || withdrawMutation.isPending}
            >
              {withdrawMutation.isPending ? "Requesting..." : "Withdraw now"}
            </Button>
            <span className="text-sm text-gray-600">
              Available: ${((walletData?.wallet?.balance_cents || 0) / 100).toFixed(2)}
            </span>
          </div>
          {helperEmail && (
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <Input
                placeholder="Amount to add (USD)"
                value={addFundsAmount}
                onChange={(e) => setAddFundsAmount(e.target.value)}
                className="md:w-64"
              />
              <Button
                variant="outline"
                onClick={handleAddFunds}
                disabled={!addFundsAmount || isAddingFunds}
              >
                {isAddingFunds ? "Redirecting..." : "Add Funds to Wallet"}
              </Button>
              <span className="text-sm text-gray-500">
                Add funds for profile boosts and other services
              </span>
            </div>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-4 items-start">
          {/* Payout Settings Form */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Payout Details</CardTitle>
                  <p className="text-sm text-gray-500">
                    Configure how you'd like to receive your earnings
                  </p>
                </div>
                {bankOnboardingComplete && (
                  <Badge className="bg-emerald-100 text-emerald-700">
                    Bank account attached
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-6">
                {/* Payout Method */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payout Method
                  </label>
                  <Select
                    value={formData.payout_method}
                    onValueChange={(v) =>
                      setFormData((prev) => ({ ...prev, payout_method: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bank_account">
                        Bank Account (ACH)
                      </SelectItem>
                      {/* <SelectItem value="debit_card">Debit Card</SelectItem> */}
                      {/* <SelectItem value="paypal">PayPal</SelectItem> */}
                    </SelectContent>
                  </Select>
                </div>

                {/* Bank Account Details - Hidden: Bank account setup now handled via Stripe hosted onboarding */}
                {false && formData.payout_method === "bank_account" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Account Holder Name
                      </label>
                      <Input
                        placeholder="John Doe"
                        value={formData.bank_account_holder}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            bank_account_holder: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Bank Name
                      </label>
                      <Input
                        placeholder="Chase Bank"
                        value={formData.bank_name}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            bank_name: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Routing Number
                        </label>
                        <Input
                          placeholder="123456789"
                          value={formData.bank_routing_number}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              bank_routing_number: e.target.value,
                            }))
                          }
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Account Number
                        </label>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          value={formData.bank_account_number}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              bank_account_number: e.target.value,
                            }))
                          }
                          required
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* PayPal */}
                {formData.payout_method === "paypal" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      PayPal Email
                    </label>
                    <Input
                      type="email"
                      placeholder="your@email.com"
                      value={formData.paypal_email}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          paypal_email: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                )}

                {/* Payout Schedule */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payout Schedule
                  </label>
                  <Select
                    value={formData.payout_schedule}
                    onValueChange={(v) =>
                      setFormData((prev) => ({ ...prev, payout_schedule: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">
                        Weekly (Every Monday)
                      </SelectItem>
                      <SelectItem value="biweekly">
                        Bi-weekly (1st & 15th)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-gray-500 mt-2">
                    Payouts are processed automatically based on your schedule
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={isSaving}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {isSaving 
                    ? "Saving..." 
                    : bankOnboardingComplete 
                      ? "Save Payout Settings" 
                      : "Link Bank Account"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Wallet Transactions & Payout History */}
          <Card className="flex flex-col max-h-[75vh] sm:max-h-[100vh]">
            <CardHeader>
              <CardTitle>Wallet Transactions</CardTitle>
              <p className="text-sm text-gray-500">
                View your earnings, tips, and transactions
              </p>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden">
              {transactions.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <Clock className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-gray-500">No transactions yet</p>
                  <p className="text-sm text-gray-400 mt-2">
                    Your earnings and tips will appear here
                  </p>
                </div>
              ) : (
                // <div className="space-y-3 overflow-y-auto pr-2 max-h-[calc(100vh-190px)] scroll-smooth">
                <div className="space-y-3 overflow-y-auto pr-2 max-h-[calc(100vh-190px)] scroll-smooth scrollbar-thin scrollbar-thumb-gray-300">
                  {transactions.map((transaction) => {
                    const isCredit = transaction.type === "credit";
                    const amount = (transaction.amount_cents / 100).toFixed(2);
                    const Icon = getTransactionIcon(transaction);
                    const label = getTransactionLabel(transaction);
                    const styles = getTransactionStyles(transaction);

                    return (
                      <div
                        key={transaction.id}
                        className={`border rounded-xl p-4 ${styles}`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                isCredit ? "bg-emerald-100" : "bg-gray-100"
                              }`}
                            >
                              <Icon
                                className={`w-4 h-4 ${
                                  transaction.reason === "tip"
                                    ? "text-pink-600"
                                    : isCredit
                                      ? "text-emerald-600"
                                      : "text-gray-600"
                                }`}
                              />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">
                                {label}
                              </p>
                              <p className="text-xs text-gray-500">
                                {new Date(
                                  transaction.createdAt,
                                ).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p
                              className={`font-bold text-lg ${
                                isCredit ? "text-emerald-600" : "text-gray-600"
                              }`}
                            >
                              {isCredit ? "+" : "-"}${amount}
                            </p>
                            <Badge
                              variant={"secondary"}
                              className={`capitalize cursor-pointer ${
                                transaction.status === "available"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {transaction.status}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Info Banner */}
        <Card className="mt-8 bg-blue-50 border-blue-100">
          <CardContent className="p-6">
            <h3 className="font-semibold text-blue-900 mb-2">
              How Payouts Work
            </h3>
            <ul className="text-sm text-blue-800 space-y-2">
              <li>
                • Earnings from completed sessions are automatically included in
                your next payout
              </li>
              <li>
                • Payouts are processed based on your chosen schedule (weekly or
                bi-weekly)
              </li>
              <li>
                • Bank transfers typically arrive within 1-3 business days
              </li>
              <li>• TechBuddy takes a 5% service fee from each session</li>
              <li>
                • You'll receive a notification when each payout is processed
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Custom message modal (replaces browser alert) */}
      <AlertDialog
        open={messageModal.open}
        onOpenChange={(open) => {
          if (!open) closeMessageModal();
        }}
      >
        <AlertDialogContent
          className={
            messageModal.variant === "error"
              ? "border-amber-200 bg-amber-50/95 dark:border-amber-800 dark:bg-amber-950/95"
              : messageModal.variant === "success"
                ? "border-emerald-200 bg-emerald-50/95 dark:border-emerald-800 dark:bg-emerald-950/95"
                : "border-blue-200 bg-blue-50/95 dark:border-blue-800 dark:bg-blue-950/95"
          }
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {messageModal.variant === "error" && (
                <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              )}
              {messageModal.title}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-left text-gray-700 dark:text-gray-300">
              {messageModal.message}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={closeMessageModal}
              className={
                messageModal.variant === "error"
                  ? "bg-amber-600 hover:bg-amber-700"
                  : messageModal.variant === "success"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-blue-600 hover:bg-blue-700"
              }
            >
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
