import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Check, Monitor } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";

import CategoryStep from "@/components/request/CategoryStep";
import DescribeStep from "@/components/request/DescribeStep";
import ScheduleStep from "@/components/request/ScheduleStep";
import PricingStep from "@/components/request/PricingStep";
import ConfirmationStep from "@/components/request/ConfirmationStep";

const steps = [
  { id: 1, name: "Category", short: "Category" },
  { id: 2, name: "Describe", short: "Details" },
  { id: 3, name: "Schedule", short: "When" },
  { id: 4, name: "Pricing", short: "Session" },
  { id: 5, name: "Confirm", short: "Done" }
];

export default function RequestHelp() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    category: null,
    title: '',
    description: '',
    screenshot_url: null,
    urgency: 'now',
    scheduled_date: null,
    scheduled_time: null,
    session_duration: 30,
    price: 29
  });
  const [createdRequest, setCreatedRequest] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check for category in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const category = params.get('category');
    if (category) {
      setFormData(prev => ({ ...prev, category }));
    }
  }, []);

  const updateFormData = (data) => {
    setFormData(prev => ({ ...prev, ...data }));
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1: return formData.category;
      case 2: return formData.title || formData.description;
      case 3: return formData.urgency === 'now' || (formData.scheduled_date && formData.scheduled_time);
      case 4: return formData.session_duration;
      default: return true;
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const user = await base44.auth.me();
      const request = await base44.entities.HelpRequest.create({
        ...formData,
        user_email: user.email,
        status: 'pending'
      });
      setCreatedRequest(request);
      setCurrentStep(5);
    } catch (error) {
      console.error("Failed to create request:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = () => {
    if (currentStep === 4) {
      handleSubmit();
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50/30">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-gray-100 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link to={createPageUrl("HelperDiscovery")} className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center">
              <Monitor className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">TechBuddy</span>
          </Link>
          
          <Link to={createPageUrl("Home")}>
            <Button variant="ghost" className="text-gray-600">
              Cancel
            </Button>
          </Link>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8 max-w-4xl">
        {/* Progress steps */}
        {currentStep < 5 && (
          <div className="mb-12">
            <div className="flex items-center justify-between mb-4">
              {steps.slice(0, 4).map((step, index) => (
                <React.Fragment key={step.id}>
                  <div className="flex flex-col items-center">
                    <div className={`
                      w-12 h-12 rounded-full flex items-center justify-center font-semibold transition-all
                      ${currentStep > step.id 
                        ? 'bg-emerald-500 text-white' 
                        : currentStep === step.id 
                          ? 'bg-gray-900 text-white' 
                          : 'bg-gray-100 text-gray-400'
                      }
                    `}>
                      {currentStep > step.id ? <Check className="w-5 h-5" /> : step.id}
                    </div>
                    <span className={`mt-2 text-sm font-medium hidden sm:block ${currentStep >= step.id ? 'text-gray-900' : 'text-gray-400'}`}>
                      {step.short}
                    </span>
                  </div>
                  {index < 3 && (
                    <div className={`flex-1 h-1 mx-4 rounded-full transition-colors ${currentStep > step.id ? 'bg-emerald-500' : 'bg-gray-200'}`} />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        {/* Step content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {currentStep === 1 && (
              <CategoryStep 
                selected={formData.category}
                onSelect={(category) => updateFormData({ category })}
              />
            )}
            {currentStep === 2 && (
              <DescribeStep 
                category={formData.category}
                data={formData}
                onChange={updateFormData}
              />
            )}
            {currentStep === 3 && (
              <ScheduleStep 
                data={formData}
                onChange={updateFormData}
              />
            )}
            {currentStep === 4 && (
              <PricingStep 
                data={formData}
                onChange={updateFormData}
              />
            )}
            {currentStep === 5 && (
              <ConfirmationStep request={{ ...formData, id: createdRequest?.id }} />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation buttons */}
        {currentStep < 5 && (
          <div className="mt-12 flex justify-between">
            <Button
              variant="ghost"
              onClick={() => setCurrentStep(prev => prev - 1)}
              disabled={currentStep === 1}
              className="text-gray-600 px-6 py-6 text-lg"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back
            </Button>
            
            <Button
              onClick={handleNext}
              disabled={!canProceed() || isSubmitting}
              className="bg-gray-900 hover:bg-gray-800 px-8 py-6 text-lg rounded-xl"
            >
              {isSubmitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Submitting...
                </>
              ) : currentStep === 4 ? (
                <>
                  Confirm & Pay ${formData.price}
                  <ArrowRight className="w-5 h-5 ml-2" />
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="w-5 h-5 ml-2" />
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}