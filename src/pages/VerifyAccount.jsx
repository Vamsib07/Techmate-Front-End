import React, { useState, useEffect } from 'react';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { verifySignupOTP, resendVerificationOTP } from "@/api/authApi";
import { Monitor, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function VerifyAccount() {
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const identifier = searchParams.get('identifier') || '';
  const role = searchParams.get('role') || 'customer';
  const purpose = searchParams.get('purpose') || 'verification';

  useEffect(() => {
    if (!identifier) {
      toast.error("Missing identifier. Please sign up again.");
      navigate(createPageUrl(role === 'helper' ? 'HelperSignup' : 'UserSignup'));
    }
  }, [identifier, navigate, role]);

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (!otp.trim() || otp.length !== 4) {
        setError("Please enter a valid 4-digit OTP.");
        setIsLoading(false);
        return;
      }

      const response = await verifySignupOTP(identifier.trim(), otp.trim(), purpose);
      
      if (response?.token) {
        localStorage.setItem("token", response.token);
        if (response.user?.email) {
          localStorage.setItem("user_email", response.user.email);
          localStorage.removeItem("user_number");
        } else if (response.user?.mobile) {
          localStorage.setItem("user_number", response.user.mobile);
          localStorage.removeItem("user_email");
        }
        localStorage.setItem("role", response.user?.role || role);
        
        setVerified(true);
        const successMessage = purpose === 'two_factor' 
          ? "Two-factor authentication verified! Redirecting..."
          : "Account verified successfully! Redirecting...";
        toast.success(successMessage);
        
        // Redirect to appropriate dashboard after 1.5 seconds
        setTimeout(() => {
          const redirectPath = role === 'helper' 
            ? createPageUrl("HelperDashboard")
            : createPageUrl("UserDashboard");
          window.location.href = redirectPath;
        }, 1500);
      }
    } catch (err) {
      const msg = err?.message || 'Invalid or expired OTP. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setError('');
    setIsResending(true);

    try {
      await resendVerificationOTP(identifier.trim());
      toast.success("OTP resent successfully! Please check your email or phone.");
      setOtp('');
    } catch (err) {
      const msg = err?.message || 'Failed to resend OTP. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsResending(false);
    }
  };

  const handleOtpChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setOtp(value);
    setError('');
  };

  if (verified) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50/40 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 text-center"
        >
          <div className="w-16 h-16 bg-green-100 rounded-full mx-auto mb-4 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Account Verified!</h2>
          <p className="text-gray-600 mb-6">Your account has been successfully verified. Redirecting...</p>
          <Loader2 className="w-6 h-6 text-blue-600 mx-auto animate-spin" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50/40 flex items-center justify-center p-6">
      <Link
        to={createPageUrl(role === 'helper' ? 'HelperSignup' : 'UserSignup')}
        className="absolute top-6 left-6 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        <span className="font-medium">Back to Sign Up</span>
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center">
            <Monitor className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {purpose === 'two_factor' ? 'Two-Factor Authentication' : 'Verify Your Account'}
          </h1>
          <p className="text-gray-600">
            {purpose === 'two_factor' 
              ? 'Enter the 4-digit code sent to your email/phone to complete login'
              : "We've sent a 4-digit verification code to"}
          </p>
          <p className="text-gray-900 font-medium mt-1">
            {identifier}
          </p>
        </div>

        <form onSubmit={handleVerifyOTP} className="space-y-6">
          <div>
            <label htmlFor="otp" className="block text-sm font-medium text-gray-700 mb-2">
              Enter Verification Code
            </label>
            <Input
              id="otp"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={otp}
              onChange={handleOtpChange}
              placeholder="0000"
              maxLength={4}
              className="text-center text-2xl tracking-widest font-semibold"
              disabled={isLoading}
              autoFocus
            />
            {error && (
              <p className="mt-2 text-sm text-red-600">{error}</p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            disabled={isLoading || otp.length !== 4}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Verifying...
              </>
            ) : (
              'Verify Account'
            )}
          </Button>

          <div className="text-center">
            <p className="text-sm text-gray-600 mb-2">
              Didn't receive the code?
            </p>
            <Button
              type="button"
              variant="ghost"
              onClick={handleResendOTP}
              disabled={isResending}
              className="text-blue-600 hover:text-blue-700"
            >
              {isResending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                'Resend OTP'
              )}
            </Button>
          </div>
        </form>

        <div className="mt-6 text-center">
          <Link
            to={createPageUrl(role === 'helper' ? 'HelperLogin' : 'UserLogin')}
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            Already have an account? Sign in
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
