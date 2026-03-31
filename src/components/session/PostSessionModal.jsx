import React, { useState } from 'react';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Star, DollarSign, Heart, Flag } from "lucide-react";
import { base44 } from "@/api/base44Client";
import ProfileCreationModal from "@/components/auth/ProfileCreationModal";

export default function PostSessionModal({ isOpen, onClose, helperName, request, onSubmit }) {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [review, setReview] = useState('');
  const [selectedTip, setSelectedTip] = useState(null);
  const [customTip, setCustomTip] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFlagForm, setShowFlagForm] = useState(false);
  const [selectedTags, setSelectedTags] = useState([]);
  const [endorsedSkills, setEndorsedSkills] = useState([]);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [pendingReview, setPendingReview] = useState(null);

  const tipOptions = [1, 2, 3, 4, 5];
  const helperTags = ['Patient', 'Knowledgeable', 'Clear', 'Friendly', 'Professional', 'Helpful'];
  const skillsList = [
    'Troubleshooting',
    'Software Installation',
    'Network Configuration',
    'Email Setup',
    'Device Setup',
    'Data Recovery',
    'Security Setup',
    'Cloud Services',
    'Video Conferencing',
    'Operating Systems',
    'Hardware Setup',
    'Password Management'
  ];

  const handleSubmit = async () => {
    // Validation: rating is required
    if (rating === 0) {
      return;
    }

    // Check if user is authenticated
    try {
      const authenticated = await base44.auth.isAuthenticated();
      if (!authenticated) {
        // Save review data and show profile creation modal
        const tipAmount = selectedTip === 'custom' ? parseFloat(customTip) || 0 : selectedTip || 0;
        setPendingReview({ rating, review, selectedTags, endorsedSkills, tipAmount });
        setShowProfileModal(true);
        return;
      }
    } catch (err) {
      // Not authenticated, show profile modal
      const tipAmount = selectedTip === 'custom' ? parseFloat(customTip) || 0 : selectedTip || 0;
      setPendingReview({ rating, review, selectedTags, endorsedSkills, tipAmount });
      setShowProfileModal(true);
      return;
    }

    await submitReview();
  };

  const handleSkip = async () => {
    await onSubmit({
      rating: 0,
      review: '',
      tip: 0,
      createTestimonial: false
    });
  };

  const submitReview = async () => {
    setIsSubmitting(true);
    const tipAmount = pendingReview?.tipAmount || (selectedTip === 'custom' ? parseFloat(customTip) || 0 : selectedTip || 0);
    const reviewRating = pendingReview?.rating || rating;
    const reviewText = pendingReview?.review || review;
    const reviewTags = pendingReview?.selectedTags || selectedTags;
    const reviewSkills = pendingReview?.endorsedSkills || endorsedSkills;
    
    try {
      const user = await base44.auth.me();
      
      // Create new Review entity
      await base44.entities.Review.create({
        sessionId: request.id,
        reviewerEmail: user.email,
        helperEmail: request.helper_id,
        rating: reviewRating,
        reviewText: reviewText,
        reviewDate: new Date().toISOString(),
        skillsEndorsed: reviewSkills
      });

      // Update helper's average rating
      const helperReviews = await base44.entities.Review.filter({
        helperEmail: request.helper_id
      });
      const avgRating = (helperReviews.reduce((sum, r) => sum + r.rating, 0) / helperReviews.length).toFixed(1);
      
      const helperProfiles = await base44.entities.HelperProfile.filter({ user_email: request.helper_id });
      if (helperProfiles[0]) {
        await base44.entities.HelperProfile.update(helperProfiles[0].id, {
          average_rating: parseFloat(avgRating)
        });
      }

      await onSubmit({
        rating: reviewRating,
        review: reviewText,
        tip: tipAmount,
        createTestimonial: true
      });
      
      setPendingReview(null);
    } catch (error) {
      console.error('Failed to submit review:', error);
      alert('Failed to submit review. Please try again.');
      setIsSubmitting(false);
    }
  };

  const toggleTag = (tag) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const toggleSkill = (skill) => {
    setEndorsedSkills(prev =>
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    );
  };

  const canSubmit = rating > 0;

  if (showFlagForm) {
    return <FlagSessionForm isOpen={isOpen} onClose={onClose} request={request} onBack={() => setShowFlagForm(false)} />;
  }

  return (
    <>
      <ProfileCreationModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        reason="review"
        onSuccess={submitReview}
      />
      <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] p-0 gap-0 overflow-hidden flex flex-col">
        <div className="bg-gradient-to-br from-blue-50 to-emerald-50 p-6 text-center border-b border-gray-100 flex-shrink-0">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-full mx-auto mb-4 flex items-center justify-center">
            <Heart className="w-8 h-8 text-white fill-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Session Complete!</h2>
          <p className="text-gray-600">How was your experience with {helperName || 'your helper'}?</p>
        </div>

        <div className="overflow-y-auto flex-1">
          <div className="p-6 space-y-6">
          {/* Rating */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3 text-center">
              Rate your experience
            </label>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-10 h-10 ${
                      star <= (hoveredRating || rating)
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
            <label className="block text-sm font-medium text-gray-700 mb-2">
              What describes your helper best?
            </label>
            <div className="flex flex-wrap gap-2">
              {helperTags.map((tag) => (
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

          {/* Review */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Share your feedback (optional)
            </label>
            <Textarea
              placeholder="How was your experience? What did your helper do well?"
              value={review}
              onChange={(e) => setReview(e.target.value)}
              className="min-h-[100px] rounded-xl"
            />
          </div>

          {/* Skill Endorsements */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Endorse skills your helper excelled at
            </label>
            <div className="flex flex-wrap gap-2">
              {skillsList.map((skill) => (
                <button
                  key={skill}
                  onClick={() => toggleSkill(skill)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    endorsedSkills.includes(skill)
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {skill}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Select all skills that apply • Helps other customers find the right helper
            </p>
          </div>

          {/* Tip Section */}
          <div className="bg-gray-50 rounded-2xl p-4 border border-gray-200">
            <div className="flex items-center justify-center gap-2 mb-3">
              <DollarSign className="w-5 h-5 text-emerald-600" />
              <label className="text-sm font-medium text-gray-900">
                Show your appreciation with a tip
              </label>
            </div>
            
            <div className="flex gap-2 mb-3">
              {tipOptions.map((amount) => (
                <button
                  key={amount}
                  onClick={() => {
                    setSelectedTip(amount);
                    setCustomTip('');
                  }}
                  className={`
                    flex-1 py-2 px-3 rounded-xl font-semibold transition-all
                    ${selectedTip === amount
                      ? 'bg-emerald-600 text-white shadow-lg scale-105'
                      : 'bg-white border-2 border-gray-200 text-gray-700 hover:border-emerald-300'
                    }
                  `}
                >
                  ${amount}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedTip('custom')}
                className={`
                  px-3 py-2 rounded-xl font-medium transition-all
                  ${selectedTip === 'custom'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white border-2 border-gray-200 text-gray-700 hover:border-emerald-300'
                  }
                `}
              >
                Custom
              </button>
              <div className="relative flex-1">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                <Input
                  type="number"
                  placeholder="Enter amount"
                  value={customTip}
                  onChange={(e) => {
                    setCustomTip(e.target.value);
                    setSelectedTip('custom');
                  }}
                  disabled={selectedTip !== 'custom'}
                  className="pl-8 rounded-xl"
                  min="0"
                  step="0.01"
                />
              </div>
            </div>

            <p className="text-xs text-gray-500 text-center mt-3">
              Tips go directly to your helper • 100% of the tip amount
            </p>
          </div>

          </div>
        </div>

        {/* Fixed Bottom Buttons */}
        <div className="border-t border-gray-200 p-6 bg-white flex-shrink-0">
          {rating === 0 && (
            <p className="text-sm text-red-600 text-center mb-3">
              Please select a star rating to continue.
            </p>
          )}
          <div className="space-y-3">
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowFlagForm(true)}
                disabled={isSubmitting}
                className="text-red-600 border-red-200 hover:bg-red-50"
              >
                <Flag className="w-4 h-4 mr-2" />
                Report
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={rating === 0 || isSubmitting}
                className="flex-1 bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-700 hover:to-emerald-600 text-white rounded-xl py-6 text-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Review'}
              </Button>
            </div>
            
            <button 
              onClick={handleSkip}
              disabled={isSubmitting}
              className="text-sm text-gray-500 hover:text-gray-700 w-full py-2 disabled:opacity-50"
            >
              Skip for now
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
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
        flagger_type: 'user',
        flagged_email: request.helper_id,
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
        <div className="p-6 space-y-4">
          <h2 className="text-xl font-bold">Report an Issue</h2>
          
          <div>
            <label className="block text-sm font-medium mb-2">Reason</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="">Select a reason...</option>
              <option value="no_show">Helper didn't show up</option>
              <option value="inappropriate_behavior">Inappropriate behavior</option>
              <option value="harassment">Harassment or abuse</option>
              <option value="unprofessional">Unprofessional conduct</option>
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