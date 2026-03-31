import React from 'react';
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Star, User, MessageSquare } from "lucide-react";
import { motion } from "framer-motion";

export default function TestimonialsSection({ helperId }) {
  const { data: testimonials = [], isLoading } = useQuery({
    queryKey: ['testimonials', helperId],
    queryFn: async () => {
      const allTestimonials = await base44.entities.Review.filter({
        reviewee_email: helperId,
        reviewer_type: 'user'
      });
      return allTestimonials.sort((a, b) => 
        new Date(b.created_date) - new Date(a.created_date)
      );
    }
  });

  if (isLoading) {
    return (
      <div className="mb-8">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Client Reviews</h3>
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
                <div className="h-16 bg-gray-200 rounded mb-3"></div>
                <div className="h-3 bg-gray-200 rounded w-1/4"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (testimonials.length === 0) {
    return null;
  }

  return (
    <div className="mb-8">
      <div className="flex items-center gap-3 mb-6">
        <MessageSquare className="w-6 h-6 text-blue-600" />
        <h3 className="text-2xl font-bold text-gray-900">
          Client Reviews
        </h3>
        <span className="text-gray-500 text-lg">({testimonials.length})</span>
      </div>

      <div className="space-y-4">
        {testimonials.map((testimonial, index) => (
          <motion.div
            key={testimonial.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="hover:shadow-lg transition-shadow border-l-4 border-l-blue-500">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="w-6 h-6 text-gray-400" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="font-semibold text-gray-900">{testimonial.reviewer_email?.split('@')[0]}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(testimonial.created_date).toLocaleDateString('en-US', {
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-5 h-5 ${
                              i < testimonial.rating
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {testimonial.tags?.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {testimonial.tags.map((tag, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-gray-700 leading-relaxed">{testimonial.review_text}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}