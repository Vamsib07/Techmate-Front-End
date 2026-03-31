import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Lock, Shield, CheckCircle2, ArrowLeft, AlertCircle } from "lucide-react";
import { confirmPaymentIntent, confirmWalletTopUp } from "@/api/paymentsApi";
import { confirmDealPayment } from "@/api/dealsApi";
import { createPageUrl, getUserIdentifierFromStorage, isEmail } from "@/utils";
import { useAuth } from "@/lib/AuthContext";
import { fetchHelpRequest } from "@/api/helpRequestsApi";

// Initialize Stripe - you'll need to set VITE_STRIPE_PUBLISHABLE_KEY in your .env
const stripePromise = loadStripe(
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "pk_test_placeholder"
);

const PaymentForm = ({ 
  clientSecret, 
  amountCents, 
  helperName, 
  sessionTitle, 
  sessionDescription,
  helpRequestId,
  isTip = false,
  isWalletTopUp = false,
  isDealPayment = false,
  dealId = null,
  helperEmail = null,
  redirectTo = null,
  isHelperBlocked = false,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [isTitleExpanded, setIsTitleExpanded] = useState(false);
  const [isDealExpanded, setIsDealExpanded] = useState(false);
  
  // Truncate title after 50 characters
  const TITLE_TRUNCATE_LIMIT = 70;
  const dealText = sessionDescription || sessionTitle || "";
  const shouldTruncateTitle = sessionTitle && sessionTitle.length > TITLE_TRUNCATE_LIMIT;
  const shouldTruncateDeal = dealText && dealText.length > TITLE_TRUNCATE_LIMIT;
  
  const displayedTitle = shouldTruncateTitle && !isTitleExpanded
    ? `${sessionTitle.substring(0, TITLE_TRUNCATE_LIMIT)}...`
    : sessionTitle;
  
  const displayedDeal = shouldTruncateDeal && !isDealExpanded
    ? `${dealText.substring(0, TITLE_TRUNCATE_LIMIT)}...`
    : dealText;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setError(null);

    const cardElement = elements.getElement(CardElement);

    try {
      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(
        clientSecret,
        {
          payment_method: {
            card: cardElement,
          },
        }
      );

      if (stripeError) {
        setError(stripeError.message || "Payment failed. Please try again.");
        setIsProcessing(false);
        return;
      }

      if (paymentIntent.status === "succeeded") {
        try {
          if (isWalletTopUp) {
            await confirmWalletTopUp(paymentIntent.id);
            setPaymentSuccess(true);
            setTimeout(() => {
              const base = redirectTo || "/HelperDashboard";
              navigate(`${base}${base.includes("?") ? "&" : "?"}topup=success`);
            }, 1500);
          } else if (isDealPayment && dealId) {
            await confirmDealPayment(dealId, paymentIntent.id);
            setPaymentSuccess(true);
            setTimeout(() => {
              navigate(createPageUrl("HelperMessages") + "?dealPaid=1");
            }, 1500);
          } else {
            const result = await confirmPaymentIntent(paymentIntent.id, helpRequestId);
            setPaymentSuccess(true);
            setTimeout(() => {
              const emailToUse = result?.helper_email || helperEmail;
              if (emailToUse) {
                navigate(`/Inbox?helperEmail=${encodeURIComponent(emailToUse)}`);
              } else {
                navigate("/Inbox");
              }
            }, 1500);
          }
        } catch (confirmError) {
          console.error("Payment confirmation failed:", confirmError);
          setError("Payment succeeded but confirmation failed. Please contact support.");
          setIsProcessing(false);
        }
      } else {
        setError("Payment was not completed. Please try again.");
        setIsProcessing(false);
      }
    } catch (err) {
      console.error("Payment error:", err);
      setError(err.message || "An error occurred during payment. Please try again.");
      setIsProcessing(false);
    }
  };

  if (paymentSuccess) {
    return (
      <div className="text-center py-8">
        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-10 h-10 text-emerald-600" />
        </div>
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h3>
        <p className="text-gray-600 mb-4">
          {isWalletTopUp
            ? "Funds added to your wallet successfully!"
            : isDealPayment
            ? "Deal payment complete! The deal is now active."
            : isTip
            ? "Your tip has been sent successfully!"
            : "Your session has been booked successfully."}
        </p>
        <p className="text-sm text-gray-500">Redirecting you...</p>
      </div>
    );
  }

  const amount = (amountCents / 100).toFixed(2);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-900 mb-2">
            Card Information
          </label>
          <div className="p-4 border-2 border-gray-200 rounded-lg bg-white">
            <CardElement
              options={{
                style: {
                  base: {
                    fontSize: "16px",
                    color: "#424770",
                    "::placeholder": {
                      color: "#aab7c4",
                    },
                  },
                  invalid: {
                    color: "#9e2146",
                  },
                },
              }}
            />
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        <div className="bg-gray-50 rounded-lg p-4 space-y-2">
          {isWalletTopUp ? (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Type:</span>
              <span className="font-semibold text-gray-900">Wallet Top-Up</span>
            </div>
          ) : isDealPayment ? (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Type:</span>
                <span className="font-semibold text-gray-900">Deal Payment</span>
              </div>
              <div className="flex justify-between text-sm gap-2">
                <span className="text-gray-600 flex-shrink-0">Deal:</span>
                <div className="flex-1 text-right">
                  <span className="font-semibold text-gray-900 break-words">{displayedDeal}</span>
                  {shouldTruncateDeal && (
                    <button
                      type="button"
                      onClick={() => setIsDealExpanded(!isDealExpanded)}
                      className="ml-2 text-gray-600 hover:text-gray-700 text-xs font-medium underline"
                    >
                      {isDealExpanded ? "See Less" : "See More"}
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : isTip ? (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Type:</span>
                <span className="font-semibold text-gray-900">Tip</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Recipient:</span>
                <span className="font-semibold text-gray-900">{helperName}</span>
              </div>
            </>
          ) : (
            <>
              <div className="flex justify-between text-sm gap-2">
                <span className="text-gray-600 flex-shrink-0">Session:</span>
                <div className="flex-1 text-right">
                  <span className="font-semibold text-gray-900 break-words">{displayedTitle}</span>
                  {shouldTruncateTitle && (
                    <button
                      type="button"
                      onClick={() => setIsTitleExpanded(!isTitleExpanded)}
                      className="ml-2 text-gray-600 hover:text-gray-700 text-xs font-medium underline"
                    >
                      {isTitleExpanded ? "See Less" : "See More"}
                    </button>
                  )}
                </div>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Helper:</span>
                <span className="font-semibold text-gray-900">{helperName}</span>
              </div>
            </>
          )}
          <div className="border-t border-gray-200 pt-2 mt-2">
            <div className="flex justify-between items-center">
              <span className="text-lg font-bold text-gray-900">
                {isWalletTopUp ? "Amount:" : isTip ? "Tip Amount:" : "Total:"}
              </span>
              <span className="text-2xl font-bold text-blue-600">${amount}</span>
            </div>
          </div>
        </div>
      </div>

      {isHelperBlocked && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800">
            You are a helper. This payment can only be completed by the customer.
          </p>
        </div>
      )}

      <Button
        type="submit"
        disabled={!stripe || isProcessing || isHelperBlocked}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-6 text-base font-semibold rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isProcessing ? (
          <div className="flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            Processing Payment...
          </div>
        ) : (
          <>
            <Lock className="w-5 h-5 mr-2" />
            Pay ${amount}
          </>
        )}
      </Button>

      <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
        <Shield className="w-4 h-4" />
        <span>Your payment is secure and encrypted</span>
      </div>
    </form>
  );
};

export default function PaymentCheckout() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paymentData, setPaymentData] = useState(null);
  const [isHelperBlocked, setIsHelperBlocked] = useState(false);
  const { role } = useAuth();
  const currentUserIdentifier = getUserIdentifierFromStorage();

  const clientSecret = searchParams.get("clientSecret");
  const helpRequestId = searchParams.get("helpRequestId");
  const amountCents = searchParams.get("amountCents");
  const helperName = searchParams.get("helperName");
  const sessionTitle = searchParams.get("sessionTitle");
  const sessionDescription = searchParams.get("sessionDescription");
  const isTip = searchParams.get("tip") === "true";
  const isWalletTopUp = searchParams.get("purpose") === "wallet_top_up";
  const isDealPayment = searchParams.get("purpose") === "deal_payment";
  const dealId = searchParams.get("dealId");
  const helperEmail = searchParams.get("helperEmail");
  const customerEmail = searchParams.get("customerEmail");
  const redirectTo = searchParams.get("redirect") ? `/${searchParams.get("redirect")}` : null;

  useEffect(() => {
    const initializePayment = async () => {
      if (!clientSecret) {
        setError("Missing payment information. Please try again.");
        setLoading(false);
        return;
      }

      if (!isTip && !isWalletTopUp && !isDealPayment && !helpRequestId) {
        setError("Missing payment information. Please try again.");
        setLoading(false);
        return;
      }

      // Helper-specific validation: prevent helpers from completing payment for their own checkout links
      const currentHelperEmail = typeof window !== "undefined" ? localStorage.getItem("helper_email") : null;
      const isCurrentUserHelper = role === "helper" || !!currentHelperEmail;
      
      if (isCurrentUserHelper) {
        const helperEmailFromUrl = helperEmail ? decodeURIComponent(helperEmail) : null;
        let checkoutHelperIdentifier = helperEmailFromUrl;

        // If helperEmail not in URL, try to fetch from help request
        if (!checkoutHelperIdentifier && helpRequestId) {
          try {
            const helpRequest = await fetchHelpRequest(helpRequestId);
            checkoutHelperIdentifier = helpRequest?.helper_email || helpRequest?.helper_phone;
          } catch (err) {
            console.error("Failed to fetch help request for helper validation:", err);
            // Continue without specific helper validation if fetch fails
          }
        }

        // Check if current helper matches the helper associated with this checkout
        // Compare both email and phone number formats
        const currentHelperIdentifier = currentHelperEmail || currentUserIdentifier;
        if (checkoutHelperIdentifier && currentHelperIdentifier) {
          // Normalize both identifiers for comparison (handle URL encoding and case)
          const normalizedCurrent = currentHelperIdentifier.toLowerCase().trim();
          const normalizedCheckout = checkoutHelperIdentifier.toLowerCase().trim();
          
          if (normalizedCurrent === normalizedCheckout) {
            setIsHelperBlocked(true);
          }
        }
      }

      setPaymentData({
        clientSecret,
        helpRequestId: helpRequestId || null,
        amountCents: parseInt(amountCents || "0", 10),
        helperName: decodeURIComponent(helperName || ""),
        sessionTitle: decodeURIComponent(sessionTitle || "Tip"),
        sessionDescription: decodeURIComponent(sessionDescription || ""),
        isTip,
        isWalletTopUp,
        isDealPayment,
        dealId: dealId || null,
        redirectTo,
        helperEmail: helperEmail ? decodeURIComponent(helperEmail) : null,
        customerEmail: customerEmail ? decodeURIComponent(customerEmail) : null,
      });
      setLoading(false);
    };

    initializePayment();
  }, [clientSecret, helpRequestId, amountCents, helperName, sessionTitle, sessionDescription, isTip, isWalletTopUp, isDealPayment, dealId, helperEmail, customerEmail, role, currentUserIdentifier, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center gap-2 text-gray-700">
          <Loader2 className="w-5 h-5 animate-spin" />
          Loading payment form...
        </div>
      </div>
    );
  }

  if (error || !paymentData) {
    const isHelperBlockedError = error === "This payment link is for customers only. Helpers cannot complete payment for their own checkout links.";
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-6">
            <div className="text-center">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                {isHelperBlockedError ? "Access Restricted" : "Payment Error"}
              </h2>
              <p className="text-gray-600 mb-6">{error || "Invalid payment information"}</p>
              <Button
                onClick={() => navigate(isHelperBlockedError ? createPageUrl("HelperMessages") : createPageUrl("HelperDiscovery"))}
                className="w-full"
              >
                {isHelperBlockedError ? "Go to Messages" : "Go Back"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const amount = (paymentData.amountCents / 100).toFixed(2);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/30">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <Card className="shadow-xl border border-gray-200">
          <CardHeader className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-t-lg">
            <CardTitle className="text-2xl flex items-center gap-2">
              <Lock className="w-6 h-6" />
              Secure Payment
            </CardTitle>
            <p className="text-blue-100 mt-2">
              {paymentData?.isDealPayment
                ? "Complete your payment to activate this deal"
                : "Complete your payment to book your session"}
            </p>
          </CardHeader>
          <CardContent className="p-6">
            <Elements stripe={stripePromise}>
              <PaymentForm
                clientSecret={paymentData.clientSecret}
                amountCents={paymentData.amountCents}
                helperName={paymentData.helperName}
                sessionTitle={paymentData.sessionTitle}
                sessionDescription={paymentData.sessionDescription}
                helpRequestId={paymentData.helpRequestId}
                isTip={paymentData.isTip}
                isWalletTopUp={paymentData.isWalletTopUp}
                isDealPayment={paymentData.isDealPayment}
                dealId={paymentData.dealId}
                redirectTo={paymentData.redirectTo}
                helperEmail={paymentData.helperEmail}
                isHelperBlocked={isHelperBlocked}
              />
            </Elements>
          </CardContent>
        </Card>

        <div className="mt-6 text-center text-sm text-gray-600">
          <p className="flex items-center justify-center gap-2">
            <Shield className="w-4 h-4" />
            Powered by Stripe - Your payment information is secure
          </p>
        </div>
      </div>
    </div>
  );
}

