import React from 'react';
import { motion } from "framer-motion";
import { Clock, Check, Star, Shield, Zap } from "lucide-react";

const plans = [
  {
    duration: 30,
    price: 29,
    popular: false,
    features: [
      "30-minute live session",
      "Video call with helper",
      "Screen sharing included",
      "Chat during session",
      "Session summary"
    ]
  },
  {
    duration: 60,
    price: 49,
    popular: true,
    features: [
      "60-minute live session",
      "Video call with helper",
      "Screen sharing included",
      "Chat during session",
      "Detailed session summary",
      "Follow-up support for 24hrs",
      "Priority matching"
    ]
  }
];

export default function PricingStep({ data, onChange }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <h2 className="text-3xl font-bold text-gray-900 mb-3">Choose your session</h2>
      <p className="text-gray-600 text-lg mb-8">Select the session length that fits your needs</p>
      
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {plans.map((plan, index) => (
          <motion.button
            key={plan.duration}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            onClick={() => onChange({ session_duration: plan.duration, price: plan.price })}
            className={`
              relative p-8 rounded-3xl text-left transition-all
              ${data.session_duration === plan.duration 
                ? 'bg-gray-900 text-white shadow-2xl ring-4 ring-blue-500/30 scale-[1.02]' 
                : 'bg-white border-2 border-gray-100 hover:border-gray-300 hover:shadow-lg'
              }
            `}
          >
            {plan.popular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span className="bg-gradient-to-r from-blue-500 to-emerald-500 text-white text-xs font-bold px-4 py-1.5 rounded-full">
                  MOST POPULAR
                </span>
              </div>
            )}
            
            <div className="flex items-center gap-3 mb-4">
              <div className={`
                w-12 h-12 rounded-xl flex items-center justify-center
                ${data.session_duration === plan.duration ? 'bg-white/20' : 'bg-gray-100'}
              `}>
                <Clock className={`w-6 h-6 ${data.session_duration === plan.duration ? 'text-white' : 'text-gray-600'}`} />
              </div>
              <div>
                <span className={`text-4xl font-bold ${data.session_duration === plan.duration ? 'text-white' : 'text-gray-900'}`}>
                  ${plan.price}
                </span>
              </div>
            </div>
            
            <h3 className={`font-bold text-xl mb-4 ${data.session_duration === plan.duration ? 'text-white' : 'text-gray-900'}`}>
              {plan.duration}-Minute Session
            </h3>
            
            <ul className="space-y-3">
              {plan.features.map((feature, i) => (
                <li key={i} className="flex items-center gap-3">
                  <div className={`
                    w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0
                    ${data.session_duration === plan.duration ? 'bg-emerald-500' : 'bg-emerald-100'}
                  `}>
                    <Check className={`w-3 h-3 ${data.session_duration === plan.duration ? 'text-white' : 'text-emerald-600'}`} />
                  </div>
                  <span className={`text-sm ${data.session_duration === plan.duration ? 'text-gray-200' : 'text-gray-600'}`}>
                    {feature}
                  </span>
                </li>
              ))}
            </ul>
            
            {data.session_duration === plan.duration && (
              <div className="absolute top-4 right-4 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                <Check className="w-4 h-4 text-white" />
              </div>
            )}
          </motion.button>
        ))}
      </div>
      
      {/* Trust badges */}
      <div className="flex flex-wrap items-center justify-center gap-8 pt-6 border-t border-gray-100">
        <div className="flex items-center gap-2 text-gray-500">
          <Shield className="w-5 h-5 text-emerald-500" />
          <span className="text-sm">Money-back guarantee</span>
        </div>
        <div className="flex items-center gap-2 text-gray-500">
          <Zap className="w-5 h-5 text-blue-500" />
          <span className="text-sm">Instant matching</span>
        </div>
        <div className="flex items-center gap-2 text-gray-500">
          <Star className="w-5 h-5 text-yellow-500" />
          <span className="text-sm">4.9/5 average rating</span>
        </div>
      </div>
    </motion.div>
  );
}