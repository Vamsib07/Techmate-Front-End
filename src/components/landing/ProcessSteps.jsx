import React from "react";
import { motion } from "framer-motion";
import {
  MessageCircle,
  Users,
  Video,
  CheckCircle2,
  Clock,
  ArrowRight,
} from "lucide-react";

const steps = [
  {
    number: 1,
    title: "Describe Your Issue",
    subtitle: "Tell us what tech problem you're facing",
    time: "30 seconds",
    icon: MessageCircle,
    gradient: "from-blue-500 to-blue-600",
    bgGradient: "from-blue-50 to-blue-100/50",
  },
  {
    number: 2,
    title: "Get Matched",
    subtitle: "AI matches you with the perfect helper",
    time: "2 minutes",
    icon: Users,
    gradient: "from-purple-500 to-purple-600",
    bgGradient: "from-purple-50 to-purple-100/50",
  },
  {
    number: 3,
    title: "Start Video Session",
    subtitle: "Connect via video call with your helper",
    time: "Instant",
    icon: Video,
    gradient: "from-emerald-500 to-emerald-600",
    bgGradient: "from-emerald-50 to-emerald-100/50",
  },
  {
    number: 4,
    title: "Problem Solved",
    subtitle: "Get your issue resolved step-by-step",
    time: "15–30 minutes",
    icon: CheckCircle2,
    gradient: "from-green-500 to-green-600",
    bgGradient: "from-green-50 to-green-100/50",
  },
];

export default function ProcessSteps() {
  return (
    <section className="py-24 bg-gradient-to-b from-white via-gray-50/50 to-white relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-100 rounded-full blur-3xl opacity-20" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-emerald-100 rounded-full blur-3xl opacity-20" />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-20"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            How It Works
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Get help in four simple steps—from problem to solution in minutes
          </p>
        </motion.div>

        {/* Steps Container */}
        <div className="relative max-w-7xl mx-auto">
          {/* Connecting Line - Desktop Only */}
          <div className="hidden lg:block absolute top-32 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-200 via-purple-200 via-emerald-200 to-green-200">
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.5, delay: 0.3 }}
              className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 via-purple-500 via-emerald-500 to-green-500 origin-left"
              style={{ transformOrigin: "left" }}
            />
          </div>

          {/* Arrow Indicators - Desktop Only */}
          <div className="hidden lg:flex absolute top-32 left-0 right-0 justify-between px-16">
            {steps.slice(0, -1).map((_, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.5 + index * 0.2 }}
                className="relative"
              >
                <ArrowRight className="w-6 h-6 text-gray-300" />
              </motion.div>
            ))}
          </div>

          {/* Steps Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{
                    delay: index * 0.15,
                    duration: 0.6,
                    type: "spring",
                    stiffness: 100,
                  }}
                  className="relative group"
                >
                  {/* Card */}
                  <div
                    className={`
                    relative bg-white rounded-3xl p-8 
                    border-2 border-gray-100 
                    shadow-lg shadow-gray-200/50
                    hover:shadow-2xl hover:shadow-gray-300/50
                    transition-all duration-500
                    hover:-translate-y-2
                    h-full
                    overflow-hidden
                  `}
                  >
                    {/* Background Gradient Overlay */}
                    <div
                      className={`
                      absolute inset-0 bg-gradient-to-br ${step.bgGradient}
                      opacity-0 group-hover:opacity-100
                      transition-opacity duration-500
                    `}
                    />

                    {/* Content */}
                    <div className="relative z-10">
                      {/* Step Number Badge */}
                      <div className="flex items-center justify-between mb-6">
                        <motion.div
                          initial={{ scale: 0 }}
                          whileInView={{ scale: 1 }}
                          viewport={{ once: true }}
                          transition={{
                            delay: index * 0.15 + 0.2,
                            type: "spring",
                            stiffness: 200,
                          }}
                          className={`
                            w-20 h-20 rounded-2xl
                            bg-gradient-to-br ${step.gradient}
                            flex items-center justify-center
                            shadow-lg shadow-gray-400/30
                            group-hover:scale-110
                            transition-transform duration-500
                          `}
                        >
                          <Icon className="w-10 h-10 text-white" />
                        </motion.div>

                        <motion.div
                          initial={{ opacity: 0, x: -10 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          viewport={{ once: true }}
                          transition={{ delay: index * 0.15 + 0.3 }}
                          className="flex items-center justify-center w-12 h-12 rounded-full bg-gray-100 group-hover:bg-gray-200 transition-colors"
                        >
                          <span className="text-2xl font-bold text-gray-400 group-hover:text-gray-600">
                            {step.number}
                          </span>
                        </motion.div>
                      </div>

                      {/* Step Label */}
                      <motion.div
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.15 + 0.4 }}
                        className="mb-4"
                      >
                        <span className="text-xs font-bold tracking-wider text-gray-400 uppercase">
                          Step {step.number}
                        </span>
                      </motion.div>

                      {/* Title */}
                      <motion.h3
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.15 + 0.5 }}
                        className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-gray-800 transition-colors"
                      >
                        {step.title}
                      </motion.h3>

                      {/* Subtitle */}
                      <motion.p
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.15 + 0.6 }}
                        className="text-gray-600 mb-6 leading-relaxed text-base"
                      >
                        {step.subtitle}
                      </motion.p>

                      {/* Time Badge */}
                      <motion.div
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.15 + 0.7 }}
                        className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 rounded-xl border border-gray-200 group-hover:bg-white group-hover:border-gray-300 transition-all"
                      >
                        <Clock className="w-4 h-4 text-gray-500" />
                        <span className="text-sm font-semibold text-gray-700">
                          {step.time}
                        </span>
                      </motion.div>
                    </div>

                    {/* Decorative Corner Element */}
                    <div
                      className={`
                      absolute top-0 right-0 w-32 h-32
                      bg-gradient-to-br ${step.gradient}
                      opacity-0 group-hover:opacity-5
                      transition-opacity duration-500
                      rounded-bl-full
                    `}
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Bottom CTA Section */}
        {/* <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.8, duration: 0.6 }}
          className="mt-20 text-center"
        >
          <div className="inline-flex items-center gap-3 px-6 py-4 bg-gradient-to-r from-blue-50 to-emerald-50 rounded-2xl border border-blue-100">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span className="text-gray-700 font-medium">
              Average resolution time:{" "}
              <strong className="text-gray-900">15-30 minutes</strong>
            </span>
          </div>
        </motion.div> */}
      </div>
    </section>
  );
}
