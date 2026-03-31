// @ts-nocheck
import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { createPageUrl, getUserIdentifierFromStorage } from "@/utils";
import { ArrowRight, Shield, Clock, Users } from "lucide-react";
import { motion } from "framer-motion";
import ReferralSignupModal from "@/components/referral/ReferralSignupModal";
import PublicHeader from "./PublicHeader";

export default function Hero() {
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [referralCode, setReferralCode] = useState(null);
  const hasHelperSession =
    typeof window !== "undefined" && localStorage.getItem("helper_email");
  const hasCustomerSession =
    typeof window !== "undefined" && getUserIdentifierFromStorage();
  const isHelperLoggedIn = Boolean(hasHelperSession);
  const isCustomerLoggedIn = Boolean(hasCustomerSession && !hasHelperSession);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const refCode = urlParams.get("ref");
    if (refCode) {
      setReferralCode(refCode);
      setShowReferralModal(true);
    }
  }, []);

  return (
    <>
      <PublicHeader />
      <section
        id="hero"
        className="relative min-h-[90vh] flex items-center overflow-hidden bg-gradient-to-b from-white via-blue-50/30 to-white"
      >
        {/* Decorative elements */}
        <div className="absolute top-20 right-10 w-72 h-72 bg-blue-100 rounded-full blur-3xl opacity-40" />
        <div className="absolute bottom-20 left-10 w-96 h-96 bg-emerald-100 rounded-full blur-3xl opacity-40" />

        <div className="container mx-auto px-6 lg:px-12 relative z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="max-w-2xl"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-200 rounded-full text-blue-700 text-sm font-medium mb-8">
                <Shield className="w-4 h-4" />
                Perfect for Seniors & Non-Tech-Savvy Users
              </div>

              <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-gray-900 leading-tight tracking-tight">
                Get Friendlyyy
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-emerald-500">
                  Tech Help
                </span>
                in minutes.
              </h1>

              <p className="mt-8 text-xl md:text-2xl text-gray-600 leading-relaxed font-light">
                Connect with real humans who help you fix iPhone, Gmail,
                computer, and Wi-Fi problems—patiently and clearly.
              </p>

              {!isHelperLoggedIn && (
                <>
                  <div className="mt-10 flex flex-col sm:flex-row gap-4">
                    <Link to={createPageUrl("HelperDiscovery")}>
                      <Button
                        size="lg"
                        className="w-full sm:w-auto bg-gray-900 hover:bg-gray-800 text-white px-8 py-7 text-lg rounded-2xl shadow-xl shadow-gray-900/20 transition-all hover:scale-105"
                      >
                        Get Help Now
                        <ArrowRight className="ml-2 w-5 h-5" />
                      </Button>
                    </Link>
                    {!isCustomerLoggedIn && (
                      <Link to={createPageUrl("HelperSignup")}>
                        <Button
                          size="lg"
                          variant="outline"
                          className="w-full sm:w-auto border-2 border-gray-300 hover:border-gray-400 px-8 py-7 text-lg rounded-2xl transition-all hover:bg-gray-50"
                        >
                          Become a Helper
                        </Button>
                      </Link>
                    )}
                  </div>

                  {/* AI Chat Section */}
                  {/* <div className="mt-8 p-5 bg-gradient-to-r from-emerald-50 to-blue-50 rounded-2xl border border-emerald-100">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center flex-shrink-0">
                        <MessageCircle className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 text-lg">Need help? Chat with our AI!</h3>
                        <p className="text-gray-600 mt-1">
                          Tell our AI assistant your issue and it will instantly find the best helper at the lowest price for you.
                        </p>
                        <Link to={createPageUrl("CustomHelp")}>
                          <button className="inline-flex items-center gap-2 mt-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors">
                            <MessageCircle className="w-4 h-4" />
                            Chat with AI
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </Link>
                      </div>
                    </div>
                  </div> */}
                </>
              )}

              <div className="mt-12 flex items-center gap-8 text-gray-600">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-500" />
                  <span>Avg. 8 min to connect</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-500" />
                  <span>500+ Helpers online</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="hidden lg:block"
            >
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-blue-500/20 to-emerald-500/20 rounded-3xl blur-2xl" />
                <img
                  src="https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=800&h=900&fit=crop"
                  alt="Friendly tech support"
                  className="relative rounded-3xl shadow-2xl w-full max-w-lg mx-auto"
                />
              </div>
            </motion.div>
          </div>
        </div>

        <ReferralSignupModal
          isOpen={showReferralModal}
          onClose={() => setShowReferralModal(false)}
          referralCode={referralCode}
        />
      </section>
    </>
  );
}
