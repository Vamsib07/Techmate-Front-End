import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, User, Bot } from 'lucide-react';

export default function LiveChatDemo() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const chatSequence = [
    { role: 'user', text: "Hi! My iPhone won't connect to WiFi", delay: 0 },
    { role: 'bot', text: "I can help with that! Let me find you a helper right away...", delay: 1500 },
    { role: 'bot', text: "Found 3 available helpers! Sarah is senior-friendly and available now.", delay: 3000 },
    { role: 'user', text: "Great! Can we start now?", delay: 4500 },
    { role: 'bot', text: "Starting video session with Sarah in 3... 2... 1...", delay: 6000 }
  ];

  useEffect(() => {
    if (!isPlaying) return;

    if (currentStep < chatSequence.length) {
      const timer = setTimeout(() => {
        setCurrentStep(currentStep + 1);
      }, chatSequence[currentStep]?.delay || 1500);
      return () => clearTimeout(timer);
    } else {
      // Reset after completion
      const resetTimer = setTimeout(() => {
        setCurrentStep(0);
      }, 3000);
      return () => clearTimeout(resetTimer);
    }
  }, [currentStep, isPlaying]);

  return (
    <section className="py-20 bg-gradient-to-br from-gray-50 to-blue-50">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            See How Easy It Is
          </h2>
          <p className="text-xl text-gray-600">
            Watch how quickly you can get help in real-time
          </p>
        </motion.div>

        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Chat Header */}
            <div className="bg-gradient-to-r from-blue-600 to-emerald-500 p-4 flex items-center gap-3">
              <MessageSquare className="w-6 h-6 text-white" />
              <div>
                <h3 className="text-white font-semibold">TechBuddy Chat</h3>
                <p className="text-blue-100 text-sm">Get instant help</p>
              </div>
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="ml-auto px-3 py-1 bg-white/20 hover:bg-white/30 rounded-full text-white text-sm transition-colors"
              >
                {isPlaying ? 'Pause' : 'Play'}
              </button>
            </div>

            {/* Chat Messages */}
            <div className="p-6 space-y-4 min-h-[400px] bg-gray-50">
              <AnimatePresence>
                {chatSequence.slice(0, currentStep).map((message, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`flex items-start gap-3 max-w-[80%] ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        message.role === 'user' ? 'bg-blue-600' : 'bg-emerald-500'
                      }`}>
                        {message.role === 'user' ? (
                          <User className="w-5 h-5 text-white" />
                        ) : (
                          <Bot className="w-5 h-5 text-white" />
                        )}
                      </div>
                      <div className={`px-4 py-3 rounded-2xl ${
                        message.role === 'user'
                          ? 'bg-blue-600 text-white rounded-br-md'
                          : 'bg-white text-gray-900 shadow-sm rounded-bl-md'
                      }`}>
                        <p className="text-sm leading-relaxed">{message.text}</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {currentStep === chatSequence.length && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-8"
                >
                  <div className="w-16 h-16 bg-emerald-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <MessageSquare className="w-8 h-8 text-emerald-600" />
                  </div>
                  <p className="text-gray-600 font-medium">Connection successful! 🎉</p>
                  <p className="text-sm text-gray-500 mt-1">Session starting now...</p>
                </motion.div>
              )}
            </div>

            {/* Progress Indicator */}
            <div className="bg-white border-t border-gray-200 p-4">
              <div className="flex gap-2 justify-center">
                {chatSequence.map((_, index) => (
                  <div
                    key={index}
                    className={`h-1 rounded-full transition-all ${
                      index < currentStep ? 'w-8 bg-emerald-500' : 'w-4 bg-gray-300'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}