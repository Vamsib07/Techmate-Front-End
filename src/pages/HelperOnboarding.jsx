import React, { useState, useEffect } from 'react';
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { 
  Monitor, Upload, Check, ArrowRight
} from "lucide-react";
import { skillsByCategory } from "@/components/skillConfig";
import WelcomeStep from "@/components/onboarding/WelcomeStep";
import BestPracticesStep from "@/components/onboarding/BestPracticesStep";

const languages = [
  "English", "Spanish", "French", "German", "Portuguese", "Hindi", 
  "Chinese", "Japanese", "Korean", "Arabic", "Other"
];

export default function HelperOnboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    email: '',
    display_name: '',
    country: '',
    languages: [],
    skills: [],
    specialties: [],
    bio: '',
    rate_30_minutes: 15,
    rate_60_minutes: 25,
    hourly_rate: 25,
    profile_picture_url: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    const initOnboarding = async () => {
      // Get params from URL if coming from manual signup
      const urlParams = new URLSearchParams(window.location.search);
      const emailParam = urlParams.get('email');
      const nameParam = urlParams.get('name');
      const countryParam = urlParams.get('country');
      
      try {
        const authenticated = await base44.auth.isAuthenticated();
        if (!authenticated) {
          // Not authenticated - redirect to signup
          window.location.href = createPageUrl("HelperSignup");
          return;
        }
        
        const user = await base44.auth.me();
        
        // Check if profile already exists
        const existingProfiles = await base44.entities.HelperProfile.filter({ user_email: user.email });
        if (existingProfiles && existingProfiles.length > 0) {
          // Already has profile - redirect to dashboard
          window.location.href = createPageUrl("HelperDashboard");
          return;
        }
        
        // Autofill from user data and URL params
        const nameParts = (user.full_name || '').split(' ');
        setFormData(prev => ({
          ...prev,
          email: emailParam || user.email,
          display_name: nameParam || user.full_name || '',
          country: countryParam || ''
        }));
      } catch (err) {
        console.error('Onboarding init error:', err);
        window.location.href = createPageUrl("HelperSignup");
      }
    };
    
    initOnboarding();
  }, []);

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleSkill = (skillId) => {
    setFormData(prev => {
      // If already selected, allow removal
      if (prev.skills.includes(skillId)) {
        return {
          ...prev,
          skills: prev.skills.filter(s => s !== skillId)
        };
      }
      // If at limit, don't allow adding
      if (prev.skills.length >= 25) {
        return prev;
      }
      // Allow adding
      return {
        ...prev,
        skills: [...prev.skills, skillId]
      };
    });
  };

  const toggleAllSkills = () => {
    const allSkillIds = Object.values(skillsByCategory).flat().map(skill => skill.id);
    const allSelected = allSkillIds.every(id => formData.skills.includes(id));
    
    setFormData(prev => {
      if (allSelected) {
        // Deselect all
        return {
          ...prev,
          skills: []
        };
      } else {
        // Select all, but limit to 25
        const skillsToAdd = allSkillIds.slice(0, 25);
        return {
          ...prev,
          skills: skillsToAdd
        };
      }
    });
  };

  const areAllSkillsSelected = () => {
    const allSkillIds = Object.values(skillsByCategory).flat().map(skill => skill.id);
    return allSkillIds.length > 0 && allSkillIds.every(id => formData.skills.includes(id));
  };

  const toggleCategorySkills = (categorySkills) => {
    const categorySkillIds = categorySkills.map(skill => skill.id);
    const allCategorySelected = categorySkillIds.every(id => formData.skills.includes(id));
    
    setFormData(prev => {
      if (allCategorySelected) {
        // Deselect category skills
        return {
          ...prev,
          skills: prev.skills.filter(id => !categorySkillIds.includes(id))
        };
      } else {
        // Select category skills, but respect 25 limit
        const remainingSlots = 25 - prev.skills.length;
        if (remainingSlots <= 0) {
          return prev; // Already at limit
        }
        const skillsToAdd = categorySkillIds.slice(0, remainingSlots);
        return {
          ...prev,
          skills: [...new Set([...prev.skills, ...skillsToAdd])]
        };
      }
    });
  };

  const areCategorySkillsSelected = (categorySkills) => {
    const categorySkillIds = categorySkills.map(skill => skill.id);
    return categorySkillIds.length > 0 && categorySkillIds.every(id => formData.skills.includes(id));
  };

  const toggleLanguage = (lang) => {
    setFormData(prev => ({
      ...prev,
      languages: prev.languages.includes(lang)
        ? prev.languages.filter(l => l !== lang)
        : [...prev.languages, lang]
    }));
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploadingPhoto(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      updateFormData('profile_picture_url', result.file_url);
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const user = await base44.auth.me();

      // Check if profile already exists
      const existingProfiles = await base44.entities.HelperProfile.filter({ user_email: user.email });
      
      if (existingProfiles && existingProfiles.length > 0) {
        // Profile already exists - just redirect
        window.location.href = createPageUrl("HelperDashboard");
        return;
      }

      // Create new helper profile
      await base44.entities.HelperProfile.create({
        email: formData.email,
        display_name: formData.display_name,
        country: formData.country,
        languages: formData.languages,
        skills: formData.skills,
        specialties: formData.specialties,
        bio: formData.bio,
        hourly_rate: formData.rate_60_minutes,
        rate_30_minutes: formData.rate_30_minutes,
        rate_60_minutes: formData.rate_60_minutes,
        profile_picture_url: formData.profile_picture_url,
        user_email: user.email,
        status: 'approved'
      });
      
      window.location.href = createPageUrl("HelperDashboard");
    } catch (error) {
      console.error("Failed to create profile:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const canProceed = () => {
    if (step === 0) return true; // Welcome step
    if (step === 1) {
      return formData.display_name.trim() && formData.country && formData.languages.length > 0;
    }
    if (step === 2) {
      return formData.skills.length > 0 && formData.bio.trim();
    }
    if (step === 3) {
      return (
        formData.rate_30_minutes >= 5 &&
        formData.rate_60_minutes >= 10 &&
        formData.rate_30_minutes <= formData.rate_60_minutes
      );
    }
    if (step === 4) return true; // Best practices step
    return true;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-emerald-50/30">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-gray-100">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link to={createPageUrl("HelperDiscovery")} className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-emerald-400 rounded-xl flex items-center justify-center">
              <Monitor className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">TechBuddy</span>
          </Link>
        </div>
      </header>

      <div className="container mx-auto px-6 py-12 max-w-3xl">
        {/* Progress */}
        <div className="flex items-center gap-4 mb-12">
          {[0, 1, 2, 3, 4].map((s) => (
            <React.Fragment key={s}>
              <div className={`
                w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm
                ${step > s ? 'bg-emerald-500 text-white' : step === s ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-400'}
              `}>
                {step > s ? <Check className="w-5 h-5" /> : s === 0 ? '👋' : s}
              </div>
              {s < 5 && <div className={`flex-1 h-1 rounded ${step > s ? 'bg-emerald-500' : 'bg-gray-200'}`} />}
            </React.Fragment>
          ))}
        </div>

        <motion.div
          key={step}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl p-8 md:p-12"
        >
          {/* Step 0: Welcome */}
          {step === 0 && <WelcomeStep />}

          {/* Step 1: Basic Info */}
          {step === 1 && (
            <>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Tell us about yourself</h2>
              <p className="text-gray-600 mb-8">Let's start with the basics</p>

              {/* Photo upload */}
              <div className="flex items-center gap-6 mb-8">
                <div className="relative">
                  {formData.profile_picture_url ? (
                    <img 
                      src={formData.profile_picture_url}
                      alt="Profile"
                      className="w-24 h-24 rounded-2xl object-cover"
                    />
                  ) : (
                    <div className="w-24 h-24 bg-gray-100 rounded-2xl flex items-center justify-center">
                      <Upload className="w-8 h-8 text-gray-400" />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Profile Photo</p>
                  <p className="text-sm text-gray-500">A friendly photo helps build trust</p>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Display Name</label>
                  <Input
                    placeholder="How should we call you?"
                    value={formData.display_name}
                    onChange={(e) => updateFormData('display_name', e.target.value)}
                    className="text-lg py-6 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
                  <Input
                    value={formData.country}
                    onChange={(e) => updateFormData('country', e.target.value)}
                    placeholder="Your country"
                    className="text-lg py-6 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">Languages you speak</label>
                  <div className="flex flex-wrap gap-2">
                    {languages.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => toggleLanguage(lang)}
                        className={`
                          px-4 py-2 rounded-full text-sm font-medium transition-all
                          ${formData.languages.includes(lang)
                            ? 'bg-gray-900 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }
                        `}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Step 2: Skills */}
          {step === 2 && (
            <>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Skills</h2>
              <p className="text-gray-600 mb-8">Tell us what you can help with</p>

              {/* Skills */}
              <div className="mb-8">
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-gray-700">What can you help with?</label>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-500 font-medium">
                      {formData.skills.length}/25 selected
                    </span>
                  <button
                    type="button"
                    onClick={toggleAllSkills}
                    disabled={!areAllSkillsSelected() && formData.skills.length >= 25}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                      !areAllSkillsSelected() && formData.skills.length >= 25
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                    }`}
                  >
                    <Checkbox
                      checked={areAllSkillsSelected()}
                      className="pointer-events-none"
                    />
                    <span>{areAllSkillsSelected() ? 'Deselect All' : 'Select All Skills'}</span>
                  </button>
                  </div>
                </div>
                <div className="space-y-6 max-h-[500px] overflow-y-auto pr-2">
                  {Object.entries(skillsByCategory).map(([category, skills]) => (
                    <div key={category}>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-semibold text-gray-700">{category}</h4>
                        <button
                          type="button"
                          onClick={() => toggleCategorySkills(skills)}
                          disabled={!areCategorySkillsSelected(skills) && formData.skills.length >= 25}
                          className={`flex items-center gap-1.5 text-xs transition-colors ${
                            !areCategorySkillsSelected(skills) && formData.skills.length >= 25
                              ? 'text-gray-400 cursor-not-allowed'
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          <Checkbox
                            checked={areCategorySkillsSelected(skills)}
                            className="w-3.5 h-3.5 pointer-events-none"
                          />
                          <span className="font-medium">Select All</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {skills.map((skill) => {
                          const isSelected = formData.skills.includes(skill.id);
                          const isDisabled = !isSelected && formData.skills.length >= 25;
                          return (
                            <button
                              key={skill.id}
                              type="button"
                              onClick={() => toggleSkill(skill.id)}
                              disabled={isDisabled}
                              className={`
                                px-3 py-2 rounded-xl text-left text-sm transition-all
                                ${isSelected
                                  ? 'bg-gray-900 text-white'
                                  : isDisabled
                                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                  : 'bg-gray-50 hover:bg-gray-100 text-gray-700'
                                }
                              `}
                            >
                              {skill.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Specialties */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your Specialties (Optional)
                </label>
                <p className="text-xs text-gray-500 mb-3">
                  Add niche skills like "Mac troubleshooting", "Smart home setup", "iPhone 15 Pro setup", etc.
                </p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {formData.specialties.map((specialty, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1.5 rounded-full text-sm font-medium">
                      {specialty}
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({
                          ...prev,
                          specialties: prev.specialties.filter((_, i) => i !== idx)
                        }))}
                        className="hover:text-blue-900"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g., Mac troubleshooting"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const value = e.target.value.trim();
                        if (value && !formData.specialties.includes(value)) {
                          setFormData(prev => ({
                            ...prev,
                            specialties: [...prev.specialties, value]
                          }));
                          e.target.value = '';
                        }
                      }
                    }}
                    className="flex-1 rounded-xl"
                  />
                  <Button
                    type="button"
                    onClick={(e) => {
                      const input = e.target.previousElementSibling;
                      const value = input.value.trim();
                      if (value && !formData.specialties.includes(value)) {
                        setFormData(prev => ({
                          ...prev,
                          specialties: [...prev.specialties, value]
                        }));
                        input.value = '';
                      }
                    }}
                    className="bg-gray-900 hover:bg-gray-800 rounded-xl"
                  >
                    Add
                  </Button>
                </div>
              </div>

              {/* Bio */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">About you</label>
                <Textarea
                  placeholder="Tell potential customers about your experience and how you can help them..."
                  value={formData.bio}
                  onChange={(e) => updateFormData('bio', e.target.value)}
                  className="min-h-[120px] text-lg rounded-xl"
                />
              </div>
            </>
          )}

          {/* Step 3: Hourly Rate */}
          {step === 3 && (
            <>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Set Your Rates</h2>
            <p className="text-gray-600 mb-8">Customers will see these prices for 30 and 60 minute sessions.</p>

            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-gray-600">30-minute rate</span>
                  <span className="text-3xl font-bold text-gray-900">${formData.rate_30_minutes}</span>
                </div>
                <Input
                  type="number"
                  min="5"
                  value={formData.rate_30_minutes}
                  onChange={(e) => updateFormData('rate_30_minutes', Number(e.target.value))}
                  className="rounded-xl"
                />
              </div>

              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-gray-600">60-minute rate</span>
                  <span className="text-3xl font-bold text-gray-900">${formData.rate_60_minutes}</span>
                </div>
                <Input
                  type="number"
                  min="10"
                  value={formData.rate_60_minutes}
                  onChange={(e) => {
                    const value = Number(e.target.value);
                    setFormData(prev => ({
                      ...prev,
                      rate_60_minutes: value,
                      hourly_rate: value,
                    }));
                  }}
                  className="rounded-xl"
                />
                <p className="text-xs text-gray-500 mt-2">
                  We also use this as your hourly rate for longer sessions.
                </p>
              </div>
            </div>

            <div className="bg-blue-50 rounded-2xl p-6 border border-blue-100">
              <h3 className="font-semibold text-gray-900 mb-2">💡 Rate tips</h3>
              <ul className="text-sm text-gray-600 space-y-2">
                <li>• Most helpers charge between $20-40 for 60 minutes</li>
                <li>• You can adjust your rate anytime</li>
                <li>• TechBuddy takes a 15% service fee</li>
              </ul>
            </div>
            </>
          )}

          {/* Step 4: Best Practices */}
          {step === 4 && <BestPracticesStep />}

          {/* Navigation */}
          <div className="flex justify-between mt-10">
            <Button
              variant="ghost"
              onClick={() => setStep(s => s - 1)}
              disabled={step === 0}
              className="text-gray-600"
            >
              Back
            </Button>
            <Button
              onClick={() => step === 4 ? handleSubmit() : setStep(s => s + 1)}
              disabled={isSubmitting || !canProceed()}
              className="bg-gray-900 hover:bg-gray-800 px-8 py-6 text-lg rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Creating Your Profile...' : step === 4 ? 'Complete Setup' : step === 0 ? "Let's Get Started" : 'Continue'}
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}