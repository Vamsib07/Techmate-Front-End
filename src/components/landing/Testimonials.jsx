import React from "react";
import { motion } from "framer-motion";
import { Star, Quote } from "lucide-react";

const testimonials = [
  {
    name: "Margaret Thompson",
    age: "72",
    location: "Florida, USA",
    image:
      "https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=200&h=200&fit=crop",
    text: "My grandson recommended TechBuddy. Sarah helped me set up FaceTime so I can video call my great-grandchildren. She was so patient!",
    category: "iPhone Help",
  },
  {
    name: "Robert Chen",
    age: "45",
    location: "Toronto, Canada",
    image:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop",
    text: "Couldn't figure out why my emails weren't syncing. David fixed it in 20 minutes and explained everything clearly. Worth every penny.",
    category: "Gmail Help",
  },
  {
    name: "Elena Rodriguez",
    age: "58",
    location: "Madrid, Spain",
    image:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop",
    text: "My printer was driving me crazy. The helper shared my screen and walked me through every step. It just works now!",
    category: "Printer Setup",
  },
];

export default function Testimonials() {
  return (
    <section className="py-24 bg-gradient-to-b from-white via-blue-50/20 to-white relative overflow-hidden">
      {/* Subtle background decoration */}
      <div className="absolute top-20 right-10 w-72 h-72 bg-blue-100 rounded-full blur-3xl opacity-20" />
      <div className="absolute bottom-20 left-10 w-96 h-96 bg-emerald-100 rounded-full blur-3xl opacity-20" />

      <div className="container mx-auto px-6 lg:px-12 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight">
            Real Stories, Real Solutions
          </h2>
          <p className="mt-6 text-xl text-gray-600">
            Join thousands who've found their tech confidence
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8 lg:gap-10">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                delay: index * 0.15,
                duration: 0.6,
                type: "spring",
                stiffness: 100,
              }}
              whileHover={{ y: -8 }}
              className="relative group"
            >
              {/* Enhanced card with better styling */}
              <div className="relative bg-white rounded-3xl p-8 lg:p-10 h-full border border-gray-100 shadow-lg shadow-gray-100/50 hover:shadow-2xl hover:shadow-blue-100/50 transition-all duration-500 overflow-hidden">
                {/* Subtle gradient overlay on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-blue-50/0 via-emerald-50/0 to-purple-50/0 group-hover:from-blue-50/40 group-hover:via-emerald-50/20 group-hover:to-purple-50/10 transition-all duration-500 rounded-3xl" />

                {/* Enhanced quote icon */}
                <div className="relative mb-6 z-10">
                  <div className="absolute -top-1 -left-1 w-14 h-14 bg-gradient-to-br from-blue-100 to-emerald-100 rounded-2xl opacity-60 blur-md" />
                  <div className="relative w-12 h-12 bg-gradient-to-br from-blue-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200/50 group-hover:shadow-xl group-hover:shadow-blue-300/50 transition-all duration-300">
                    <Quote className="w-6 h-6 text-white" />
                  </div>
                </div>

                {/* Testimonial text with better styling */}
                <p className="text-gray-700 text-lg leading-relaxed mb-8 relative z-10 font-medium">
                  "{testimonial.text}"
                </p>

                {/* Enhanced user info section */}
                <div className="relative z-10 flex items-center gap-4 mb-6 pb-6 border-b border-gray-100 group-hover:border-gray-200 transition-colors">
                  <div className="relative">
                    {/* Avatar glow effect */}
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-emerald-400 rounded-full blur-md opacity-60 group-hover:opacity-80 transition-opacity duration-300" />
                    <img
                      src={testimonial.image}
                      alt={testimonial.name}
                      className="relative w-16 h-16 rounded-full object-cover ring-4 ring-white shadow-lg group-hover:ring-blue-100 group-hover:scale-105 transition-all duration-300"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-gray-900 text-lg mb-1">
                      {testimonial.name}
                    </p>
                    <p className="text-sm text-gray-500 font-medium">
                      {testimonial.location}
                    </p>
                  </div>
                </div>

                {/* Enhanced rating and category section */}
                <div className="relative z-10 mt-6 flex items-center justify-between">
                  <div className="flex gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className="w-5 h-5 fill-yellow-400 text-yellow-400 drop-shadow-sm group-hover:scale-110 transition-transform duration-300"
                        style={{ transitionDelay: `${i * 50}ms` }}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-semibold text-blue-700 bg-gradient-to-r from-blue-50 to-emerald-50 px-4 py-1.5 rounded-full border border-blue-100 group-hover:border-blue-200 group-hover:shadow-md transition-all duration-300">
                    {testimonial.category}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
