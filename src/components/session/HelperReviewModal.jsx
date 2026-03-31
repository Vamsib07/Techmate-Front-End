import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, ThumbsUp, Flag } from "lucide-react";
import { base44 } from "@/api/base44Client";

const POSITIVE_TAGS = [
  'Respectful', 'Patient', 'Clear', 'Prepared', 'Responsive', 'Friendly'
];

export default function HelperReviewModal({ isOpen, onClose, request }) {
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [wouldRecommend, setWouldRecommend] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFlagForm, setShowFlagForm] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      alert('Please select a rating');
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await base44.auth.me();
      
      await base44.entities.Review.create({
        request_id: request.id,
        reviewer_email: user.email,
        reviewee_email: request.user_email,
        reviewer_type: 'helper',
        rating,
        review_text: reviewText,
        tags: selectedTags,
        would_recommend: wouldRecommend
      });

      alert('Thank you for your feedback!');
      onClose();
    } catch (error) {
      console.error('Failed to submit review:', error);
      alert('Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleTag = (tag) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  if (showFlagForm) {
    return (
      <FlagSessionForm 
        isOpen={isOpen}
        onClose={onClose}
        request={request}
        onBack={() => setShowFlagForm(false)}
      />
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Rate Your Customer</DialogTitle>
          <DialogDescription>
            How was your experience with this customer?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Star Rating */}
          <div>
            <label className="block text-sm font-medium mb-2">Overall Rating</label>
            <div className="flex gap-2 justify-center">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-10 h-10 ${
                      star <= rating
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium mb-2">What describes them best?</label>
            <div className="flex flex-wrap gap-2">
              {POSITIVE_TAGS.map((tag) => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${
                    selectedTags.includes(tag)
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Review Text */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Share your experience (optional)
            </label>
            <Textarea
              placeholder="What went well? Any feedback?"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              rows={4}
            />
          </div>

          {/* Would Recommend */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-2">
              <ThumbsUp className="w-5 h-5 text-gray-600" />
              <span className="text-sm font-medium">Would work with them again?</span>
            </div>
            <Button
              variant={wouldRecommend ? 'default' : 'outline'}
              size="sm"
              onClick={() => setWouldRecommend(!wouldRecommend)}
            >
              {wouldRecommend ? 'Yes' : 'No'}
            </Button>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setShowFlagForm(true)}
              className="flex-1 text-red-600 border-red-200 hover:bg-red-50"
            >
              <Flag className="w-4 h-4 mr-2" />
              Report Issue
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || rating === 0}
              className="flex-1"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </Button>
          </div>

          <button
            onClick={onClose}
            className="text-sm text-gray-500 hover:text-gray-700 w-full"
          >
            Skip for now
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function FlagSessionForm({ isOpen, onClose, request, onBack }) {
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!reason || !description.trim()) {
      alert('Please select a reason and provide details');
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await base44.auth.me();
      
      await base44.entities.SessionFlag.create({
        request_id: request.id,
        flagger_email: user.email,
        flagger_type: 'helper',
        flagged_email: request.user_email,
        reason,
        description,
        severity: reason === 'harassment' ? 'critical' : 'medium'
      });

      alert('Report submitted. Our team will review this shortly.');
      onClose();
    } catch (error) {
      console.error('Failed to submit flag:', error);
      alert('Failed to submit report');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Report an Issue</DialogTitle>
          <DialogDescription>
            Help us maintain a safe and professional community
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div>
            <label className="block text-sm font-medium mb-2">Reason</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="">Select a reason...</option>
              <option value="no_show">Customer didn't show up</option>
              <option value="inappropriate_behavior">Inappropriate behavior</option>
              <option value="harassment">Harassment or abuse</option>
              <option value="payment_dispute">Payment issue</option>
              <option value="technical_issues">Technical problems</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Description</label>
            <Textarea
              placeholder="Please provide details about what happened..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
            />
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={onBack} className="flex-1">
              Back
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 bg-red-600 hover:bg-red-700"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Report'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}