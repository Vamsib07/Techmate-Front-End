import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Calendar, Save } from "lucide-react";
import { toast } from "sonner";
import CalendarAvailabilityStep from "@/components/onboarding/CalendarAvailabilityStep";

export default function HelperAvailability() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({ availability: {} });

  const { data: helperProfile, isLoading } = useQuery({
    queryKey: ['helper-profile'],
    queryFn: async () => {
      const user = await base44.auth.me();
      const profiles = await base44.entities.HelperProfile.filter({ user_email: user.email });
      return profiles[0];
    }
  });

  useEffect(() => {
    if (helperProfile) {
      setFormData({ availability: helperProfile.availability || {} });
    }
  }, [helperProfile]);

  const updateMutation = useMutation({
    mutationFn: async (updates) => {
      return await base44.entities.HelperProfile.update(helperProfile.id, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['helper-profile']);
      toast.success('Availability updated successfully');
      navigate(createPageUrl("HelperDashboard"));
    },
    onError: () => {
      toast.error('Failed to update availability');
    }
  });

  const handleSave = () => {
    if (Object.keys(formData.availability).length === 0) {
      toast.error('Please set at least one available date and time');
      return;
    }
    updateMutation.mutate({ availability: formData.availability });
  };

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link to={createPageUrl("HelperDashboard")}>
            <Button variant="ghost" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8 max-w-4xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Manage Your Availability</h1>
          <p className="text-gray-600">Set the dates and times when you're available for sessions</p>
        </div>

        <Card>
          <CardContent className="p-8">
            <CalendarAvailabilityStep 
              formData={formData} 
              updateFormData={updateFormData} 
            />

            <div className="flex justify-end gap-3 mt-8">
              <Link to={createPageUrl("HelperDashboard")}>
                <Button variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button 
                onClick={handleSave}
                disabled={updateMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700 gap-2"
              >
                <Save className="w-4 h-4" />
                {updateMutation.isPending ? 'Saving...' : 'Save Availability'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}