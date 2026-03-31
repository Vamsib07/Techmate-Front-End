import React, { useState, useEffect } from 'react';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { X } from "lucide-react";

export default function PersonalityAssessment({ initialData, onSave, onClose }) {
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
    if (initialData) {
      setFormData({
        preferred_user_types: initialData.preferred_user_types || [],
        traits: initialData.traits || {
          patience: 3,
          calmness: 3,
          friendliness: 3,
          clarity: 3,
          senior_comfort: 3
        },
        communication_style: initialData.communication_style || '',
        reassurance_message: initialData.reassurance_message || ''
      });
    }
  }, [initialData]);

  const handleSave = async () => {
    await onSave(formData);
  };

  const canSave = formData.preferred_user_types.length > 0 && formData.communication_style;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="sticky top-0 bg-white border-b border-gray-100 p-6 flex items-center justify-between rounded-t-3xl">
          <h2 className="text-2xl font-bold text-gray-900">Personality & Fit Assessment</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-8">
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

        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-100 p-6 flex gap-3 rounded-b-3xl">
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1 py-6 text-lg rounded-xl"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!canSave}
            className="flex-1 bg-gray-900 hover:bg-gray-800 py-6 text-lg rounded-xl disabled:opacity-50"
          >
            Save Assessment
          </Button>
        </div>
      </motion.div>
    </div>
  );
}