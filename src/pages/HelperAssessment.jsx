import React, { useState, useEffect } from 'react';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Monitor, Heart } from "lucide-react";

export default function HelperAssessment() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isSaving, setIsSaving] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me()
  });

  const { data: helperProfile } = useQuery({
    queryKey: ['helper-profile'],
    queryFn: async () => {
      const user = await base44.auth.me();
      const profiles = await base44.entities.HelperProfile.filter({ user_email: user.email });
      return profiles[0];
    }
  });

  useEffect(() => {
    if (helperProfile?.assessment_completed) {
      navigate(createPageUrl("HelperDashboard"));
    }
  }, [helperProfile, navigate]);

  const [formData, setFormData] = useState({
    preferred_user_types: [],
    traits: {
      patience: 3,
      calmness: 3,
      friendliness: 3,
      clarity: 3,
      senior_comfort: 3
    },
    communication_style: '',
    reassurance_message: ''
  });

  useEffect(() => {
    if (helperProfile) {
      setFormData({
        preferred_user_types: helperProfile.preferred_user_types || [],
        traits: helperProfile.traits || {
          patience: 3,
          calmness: 3,
          friendliness: 3,
          clarity: 3,
          senior_comfort: 3
        },
        communication_style: helperProfile.communication_style || '',
        reassurance_message: helperProfile.reassurance_message || ''
      });
    }
  }, [helperProfile]);

  const handleSave = async () => {
    if (!helperProfile) {
      toast.error("Helper profile not found");
      return;
    }
    
    if (!canSave) {
      toast.error("Please fill in all required fields");
      return;
    }
    
    setIsSaving(true);
    
    try {
      const isSeniorFriendly = (
        (formData.preferred_user_types.includes("Seniors (65+)") || 
         formData.preferred_user_types.includes("Adults 50–64")) &&
        formData.traits.patience >= 4 &&
        formData.traits.senior_comfort >= 4 &&
        formData.traits.clarity >= 4
      );
      
      const updateData = {
        preferred_user_types: formData.preferred_user_types,
        traits: formData.traits,
        communication_style: formData.communication_style,
        reassurance_message: formData.reassurance_message || '',
        senior_friendly: isSeniorFriendly,
        assessment_completed: true,
        assessment_completed_at: new Date().toISOString()
      };
      
      const result = await base44.entities.HelperProfile.update(helperProfile.id, updateData);
      
      await queryClient.invalidateQueries(['helper-profile']);
      
      toast.success("Your assessment has been saved.");
      
      setTimeout(() => {
        navigate(createPageUrl("HelperDashboard"));
      }, 500);
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Something went wrong while saving. Please try again.");
      setIsSaving(false);
    }
  };

  const canSave = formData.preferred_user_types.length > 0 && formData.communication_style;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link to={createPageUrl("HelperDashboard")} className="flex items-center gap-3 text-gray-600 hover:text-gray-900">
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back to Dashboard</span>
          </Link>
          
          <Link to={createPageUrl("HelperDiscovery")} className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center">
              <Monitor className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">TechBuddy</span>
          </Link>
        </div>
      </header>

      <div className="container mx-auto px-6 py-12 max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card>
            <CardContent className="p-8">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-purple-100 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                  <Heart className="w-8 h-8 text-purple-600" />
                </div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Personality & Fit Assessment</h1>
                <p className="text-gray-600">Help us match you with the right customers</p>
              </div>

              <div className="space-y-8">
                {/* A. Preferred User Types */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Who do you enjoy helping the most?
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Seniors (65+)",
                      "Adults 50–64",
                      "Beginners with technology",
                      "Busy professionals",
                      "Students / young adults",
                      "Families / parents",
                      "Anyone, I am flexible"
                    ].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setFormData(prev => ({
                            ...prev,
                            preferred_user_types: prev.preferred_user_types.includes(type)
                              ? prev.preferred_user_types.filter(t => t !== type)
                              : [...prev.preferred_user_types, type]
                          }));
                        }}
                        className={`
                          px-4 py-2 rounded-full text-sm font-medium transition-all
                          ${formData.preferred_user_types.includes(type)
                            ? 'bg-gray-900 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }
                        `}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* B. Soft Skills Self-Rating */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-4">
                    How would you describe yourself in these areas?
                  </label>
                  <div className="space-y-6">
                    {[
                      { key: 'patience', label: 'Patience' },
                      { key: 'calmness', label: 'Calmness under stress' },
                      { key: 'friendliness', label: 'Friendliness' },
                      { key: 'clarity', label: 'Ability to explain slowly and clearly' },
                      { key: 'senior_comfort', label: 'Comfort working with seniors' }
                    ].map(({ key, label }) => (
                      <div key={key}>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm text-gray-700">{label}</span>
                          <span className="text-lg font-semibold text-gray-900">{formData.traits[key]}/5</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="5"
                          value={formData.traits[key]}
                          onChange={(e) => {
                            setFormData(prev => ({
                              ...prev,
                              traits: {
                                ...prev.traits,
                                [key]: parseInt(e.target.value)
                              }
                            }));
                          }}
                          className="w-full accent-gray-900"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>Low</span>
                          <span>High</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* C. Communication Style */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    What best describes your communication style?
                  </label>
                  <div className="space-y-2">
                    {[
                      "I speak slowly and explain step-by-step",
                      "I am friendly and casual",
                      "I am direct and efficient",
                      "I am very detailed and thorough"
                    ].map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, communication_style: style }))}
                        className={`
                          w-full px-4 py-3 rounded-xl text-left text-sm transition-all
                          ${formData.communication_style === style
                            ? 'bg-gray-900 text-white'
                            : 'bg-gray-50 hover:bg-gray-100 text-gray-700'
                          }
                        `}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>

                {/* D. Reassurance Message */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    How would you reassure someone who is frustrated or embarrassed about their tech skills?
                    <span className="text-gray-500 font-normal ml-1">(Optional)</span>
                  </label>
                  <Textarea
                    placeholder="Example: Everyone learns at their own pace, and there's no such thing as a silly question. I'm here to help you feel confident with technology."
                    value={formData.reassurance_message}
                    onChange={(e) => setFormData(prev => ({ ...prev, reassurance_message: e.target.value }))}
                    className="min-h-[100px] text-base rounded-xl"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-8 pt-6 border-t border-gray-200">
                <Button
                  variant="outline"
                  onClick={() => navigate(createPageUrl("HelperDashboard"))}
                  className="flex-1 py-6 text-lg rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={!canSave || isSaving}
                  className="flex-1 bg-gray-900 hover:bg-gray-800 py-6 text-lg rounded-xl disabled:opacity-50"
                >
                  {isSaving ? (
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Saving...
                    </div>
                  ) : (
                    'Save Assessment'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}