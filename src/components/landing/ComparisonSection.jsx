import React from "react";
import { Check, X, Clock, Users, Heart, Zap, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export default function ComparisonSection() {
  const comparisons = [
    {
      feature: "Response Time",
      techbuddy: "Under 5 minutes",
      generic: "2-3 days",
      techbuddyGood: true,
      icon: Clock,
      techbuddyColor: "from-blue-500 to-cyan-500",
      techbuddyBg: "from-blue-50 to-cyan-50",
    },
    {
      feature: "Real Human Helper",
      techbuddy: "Live video support",
      generic: "Automated bots",
      techbuddyGood: true,
      icon: Users,
      techbuddyColor: "from-emerald-500 to-teal-500",
      techbuddyBg: "from-emerald-50 to-teal-50",
    },
    {
      feature: "Senior-Friendly",
      techbuddy: "Patient, clear helpers",
      generic: "Generic support",
      techbuddyGood: true,
      icon: Heart,
      techbuddyColor: "from-pink-500 to-rose-500",
      techbuddyBg: "from-pink-50 to-rose-50",
    },
    {
      feature: "Availability",
      techbuddy: "24/7 on-demand",
      generic: "Business hours only",
      techbuddyGood: true,
      icon: Zap,
      techbuddyColor: "from-amber-500 to-orange-500",
      techbuddyBg: "from-amber-50 to-orange-50",
    },
  ];

  return (
    <section className="py-16 bg-gradient-to-b from-white via-gray-50/30 to-white relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-100 rounded-full blur-3xl opacity-20" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-100 rounded-full blur-3xl opacity-20" />

      <div className="container mx-auto px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-200/50 rounded-full text-blue-700 text-sm font-medium mb-4">
            <Sparkles className="w-4 h-4" />
            <span>Why Choose TechBuddy?</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            See the Difference
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Experience the future of tech support. Compare how we stack up
            against traditional solutions.
          </p>
        </motion.div>

        {/* Desktop: Side-by-side comparison cards */}
        <div className="hidden lg:grid lg:grid-cols-2 gap-6 max-w-6xl mx-auto mb-8">
          {/* TechBuddy Column */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative"
          >
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20">
              <div className="bg-gradient-to-r from-blue-500 to-emerald-500 text-white px-6 py-2 rounded-full text-sm font-bold shadow-lg flex items-center gap-2">
                <Check className="w-4 h-4" />
                TechBuddy
              </div>
            </div>
            <div className="bg-white rounded-3xl shadow-2xl border-2 border-blue-200/50 pt-10 pb-6 px-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-100/50 to-emerald-100/50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
              <div className="relative z-10 space-y-4">
                {comparisons.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.1 }}
                      className="group"
                    >
                      <div className="flex items-start gap-3 p-4 rounded-2xl bg-gradient-to-r from-gray-50 to-white border border-gray-100 hover:border-blue-200 hover:shadow-lg transition-all duration-300">
                        <div
                          className={`p-2.5 rounded-xl bg-gradient-to-br ${item.techbuddyColor} shadow-lg group-hover:scale-110 transition-transform duration-300 flex-shrink-0`}
                        >
                          <Icon className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-900 mb-1.5 text-base">
                            {item.feature}
                          </h3>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 flex-shrink-0">
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            </div>
                            <span className="text-gray-700 font-medium text-sm">
                              {item.techbuddy}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* Generic Support Column */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative"
          >
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20">
              <div className="bg-gray-400 text-white px-6 py-2 rounded-full text-sm font-bold shadow-lg flex items-center gap-2">
                <X className="w-4 h-4" />
                Generic Support
              </div>
            </div>
            <div className="bg-white rounded-3xl shadow-xl border-2 border-gray-200 pt-10 pb-6 px-6 relative overflow-hidden opacity-90">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gray-100 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
              <div className="relative z-10 space-y-4">
                {comparisons.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.1 }}
                      className="group"
                    >
                      <div className="flex items-start gap-3 p-4 rounded-2xl bg-gradient-to-r from-gray-50 to-white border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-300">
                        <div className="p-2.5 rounded-xl bg-gray-200 shadow-md group-hover:scale-110 transition-transform duration-300 flex-shrink-0">
                          <Icon className="w-5 h-5 text-gray-500" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-700 mb-1.5 text-base">
                            {item.feature}
                          </h3>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center justify-center w-5 h-5 rounded-full bg-gray-200 flex-shrink-0">
                              <X className="w-3.5 h-3.5 text-gray-500" />
                            </div>
                            <span className="text-gray-600 text-sm">
                              {item.generic}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Mobile: Stacked feature cards */}
        <div className="lg:hidden space-y-4 max-w-2xl mx-auto">
          {comparisons.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
                className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden"
              >
                <div
                  className={`p-4 bg-gradient-to-r ${item.techbuddyBg} border-b border-gray-200`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2.5 rounded-xl bg-gradient-to-br ${item.techbuddyColor} shadow-lg flex-shrink-0`}
                    >
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="font-bold text-gray-900 text-base flex-1">
                      {item.feature}
                    </h3>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  {/* TechBuddy */}
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200">
                    <div className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500 mt-0.5 flex-shrink-0">
                      <Check className="w-3.5 h-3.5 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-semibold text-emerald-700 mb-0.5">
                        TechBuddy
                      </div>
                      <div className="text-gray-800 font-medium text-sm">
                        {item.techbuddy}
                      </div>
                    </div>
                  </div>
                  {/* Generic Support */}
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 border border-gray-200">
                    <div className="flex items-center justify-center w-5 h-5 rounded-full bg-gray-400 mt-0.5 flex-shrink-0">
                      <X className="w-3.5 h-3.5 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-semibold text-gray-600 mb-0.5">
                        Generic Support
                      </div>
                      <div className="text-gray-600 text-sm">
                        {item.generic}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
