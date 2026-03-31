import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Star } from "lucide-react";
import { createReview } from "@/api/reviewsApi";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { isEmail, getUserIdentifierFromStorage } from "@/utils";

export default function ReviewSubmissionModal({ isOpen, onClose, helperId, helperEmail }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const queryClient = useQueryClient();

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    setIsSubmitting(true);
    try {
      // Get reviewer identifier (email or phone) using common service
      const reviewerIdentifier = getUserIdentifierFromStorage();
      if (!reviewerIdentifier) {
        toast.error('Please log in to submit a review');
        setIsSubmitting(false);
        return;
      }

      // Build review payload with appropriate identifier fields
      const reviewPayload = {
        ...(helperId ? { helper_id: helperId } : {}),
        rating: rating,
        review_text: reviewText || null,
      };

      // Add helper_email or helper_phone based on identifier type
      if (helperEmail) {
        if (isEmail(helperEmail)) {
          reviewPayload.helper_email = helperEmail;
        } else {
          reviewPayload.helper_phone = helperEmail;
        }
      }

      // Add reviewer_email or reviewer_phone based on reviewer identifier type
      // Note: Backend gets reviewer from auth token, but we include this for consistency
      if (isEmail(reviewerIdentifier)) {
        reviewPayload.reviewer_email = reviewerIdentifier;
      } else {
        reviewPayload.reviewer_phone = reviewerIdentifier;
      }

      await createReview(reviewPayload);

      toast.success('Review submitted successfully!');
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries(['reviews', helperEmail]);
      queryClient.invalidateQueries(['helper', helperId, helperEmail]);
      queryClient.invalidateQueries(['helper-profile', helperEmail]);
      
      // Reset form
      setRating(0);
      setReviewText('');
      onClose();
    } catch (error) {
      console.error('Review submission error:', error);
      const errorMessage = error.message || 'Failed to submit review. Please try again.';
      
      // Check if user already reviewed
      if (errorMessage.includes('already reviewed') || errorMessage.includes('already reviewed this helper')) {
        toast.error('You have already reviewed this helper. You can only submit one review per helper.');
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setRating(0);
      setReviewText('');
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rate This Helper</DialogTitle>
          <DialogDescription>
            Share your experience and help others make informed decisions
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Star Rating */}
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700 mb-3">How was your experience?</p>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="transition-transform hover:scale-110 focus:outline-none"
                  disabled={isSubmitting}
                >
                  <Star
                    className={`w-10 h-10 transition-colors ${
                      star <= (hoverRating || rating)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <p className="text-sm text-gray-600 mt-2 font-medium">
                {rating === 5 ? 'Excellent!' :
                 rating === 4 ? 'Great!' :
                 rating === 3 ? 'Good' :
                 rating === 2 ? 'Fair' : 'Poor'}
              </p>
            )}
          </div>

          {/* Review Text */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Write your review (optional)
            </label>
            <Textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Share details about your experience with this helper..."
              rows={4}
              className="resize-none"
              disabled={isSubmitting}
              maxLength={5000}
            />
            <p className="text-xs text-gray-500 mt-1 text-right">
              {reviewText.length}/5000
            </p>
          </div>

          {/* Submit Button */}
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || rating === 0}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

