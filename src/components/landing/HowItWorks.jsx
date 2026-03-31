import React from 'react';
import { motion } from "framer-motion";
import { MessageSquare, Users, Video } from "lucide-react";

const steps = [
  {
    icon: MessageSquare,
    title: "Describe Your Problem",
    description: "Click on our Chatting Assistant and tell us what's troubling you—iPhone issues, Gmail confusion, printer problems. No tech jargon needed.",
    color: "bg-blue-500",
    lightColor: "bg-blue-50"
  },
  {
    icon: Users,
    title: "Get Matched Instantly",
    description: "We'll connect you with a friendly, patient helper who specializes in exactly what you need.",
    color: "bg-emerald-500",
    lightColor: "bg-emerald-50"
  },
  {
    icon: Video,
    title: "Fix It Together",
    description: "Join a live video session where your helper guides you step-by-step. Share your screen if needed.",
    color: "bg-purple-500",
    lightColor: "bg-purple-50"
  }
];

export default function HowItWorks() {
  return (
    <section className="py-24 bg-white">
      <div className="container mx-auto px-6 lg:px-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center max-w-3xl mx-auto mb-20"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight">
            How It Works
          </h2>
          <p className="mt-6 text-xl text-gray-600">
            Getting tech help has never been this simple
          </p>
        </motion.div>
        
        <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
          {steps.map((step, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.2 }}
              className="relative"
            >
              {index < 2 && (
                <div className="hidden md:block absolute top-16 left-[60%] w-[80%] border-t-2 border-dashed border-gray-200" />
              )}
              
              <div className={`${step.lightColor} rounded-3xl p-8 h-full transition-all hover:shadow-xl hover:-translate-y-1`}>
                <div className="flex items-center gap-4 mb-6">
                  <div className={`${step.color} w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg`}>
                    <step.icon className="w-7 h-7 text-white" />
                  </div>
                  <span className="text-5xl font-bold text-gray-200">{index + 1}</span>
                </div>
                
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  {step.title}
                </h3>
                <p className="text-gray-600 text-lg leading-relaxed">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}