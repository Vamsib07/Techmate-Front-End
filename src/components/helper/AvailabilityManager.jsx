import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Clock, Plus, X, Calendar as CalendarIcon } from "lucide-react";
import { toast } from "sonner";

const timeSlots = [
  "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
  "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM",
  "5:00 PM", "6:00 PM", "7:00 PM", "8:00 PM"
];

export default function AvailabilityManager({ helper, onUpdate }) {
  const [selectedDate, setSelectedDate] = useState(null);
  const [availability, setAvailability] = useState(helper?.availability || {});
  const [isSaving, setIsSaving] = useState(false);

  const getDateKey = (date) => {
    return date?.toISOString().split('T')[0];
  };

  const getAvailableSlots = (date) => {
    if (!date) return [];
    const key = getDateKey(date);
    return availability[key] || [];
  };

  const toggleTimeSlot = (time) => {
    if (!selectedDate) return;
    
    const key = getDateKey(selectedDate);
    const currentSlots = availability[key] || [];
    
    const newAvailability = { ...availability };
    if (currentSlots.includes(time)) {
      newAvailability[key] = currentSlots.filter(t => t !== time);
      if (newAvailability[key].length === 0) {
        delete newAvailability[key];
      }
    } else {
      newAvailability[key] = [...currentSlots, time].sort();
    }
    
    setAvailability(newAvailability);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onUpdate(availability);
      toast.success("Availability updated successfully!");
    } catch (error) {
      toast.error("Failed to update availability");
    } finally {
      setIsSaving(false);
    }
  };

  const availableDates = Object.keys(availability).filter(key => availability[key].length > 0);
  const currentSlots = getAvailableSlots(selectedDate);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Manage Availability</h3>
          <p className="text-sm text-gray-600">Set your available dates and time slots</p>
        </div>
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          {isSaving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Calendar */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <CalendarIcon className="w-5 h-5 text-gray-600" />
              <h4 className="font-semibold text-gray-900">Select Dates</h4>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                disabled={(date) => date < new Date()}
                className="rounded-lg mx-auto"
                modifiers={{
                  available: (date) => {
                    const key = getDateKey(date);
                    return availability[key]?.length > 0;
                  }
                }}
                modifiersClassNames={{
                  available: "bg-emerald-100 text-emerald-900 font-bold"
                }}
              />
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-emerald-100 rounded" />
                <span className="text-gray-600">Available dates</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Time Slots */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-gray-600" />
              <h4 className="font-semibold text-gray-900">
                {selectedDate ? `Time Slots for ${selectedDate.toLocaleDateString()}` : "Select a Date First"}
              </h4>
            </div>
            
            {selectedDate ? (
              <>
                <div className="grid grid-cols-2 gap-2 mb-4">
                  {timeSlots.map((time) => {
                    const isSelected = currentSlots.includes(time);
                    return (
                      <button
                        key={time}
                        onClick={() => toggleTimeSlot(time)}
                        className={`py-3 px-4 rounded-lg text-sm font-medium transition-all ${
                          isSelected
                            ? 'bg-emerald-600 text-white shadow-lg'
                            : 'bg-white border border-gray-200 hover:border-emerald-400 text-gray-700'
                        }`}
                      >
                        {time}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-gray-500 text-center">
                  Click time slots to toggle availability
                </p>
              </>
            ) : (
              <div className="text-center py-12">
                <CalendarIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">Select a date to set time slots</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Availability Summary */}
      {availableDates.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <h4 className="font-semibold text-gray-900 mb-3">Your Availability Summary</h4>
            <div className="space-y-2">
              {availableDates.slice(0, 10).map((dateKey) => {
                const date = new Date(dateKey);
                const slots = availability[dateKey];
                return (
                  <div key={dateKey} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                        <CalendarIcon className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</p>
                        <p className="text-sm text-gray-600">{slots.length} time slot{slots.length !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {slots.slice(0, 3).map((time) => (
                        <Badge key={time} variant="outline" className="text-xs">
                          {time}
                        </Badge>
                      ))}
                      {slots.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{slots.length - 3}
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {availableDates.length > 10 && (
              <p className="text-sm text-gray-500 mt-3 text-center">
                +{availableDates.length - 10} more dates
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}