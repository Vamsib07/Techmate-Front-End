import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Clock, Calendar as CalendarIcon, Info } from "lucide-react";

const timeSlots = [
  "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
  "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM",
  "5:00 PM", "6:00 PM", "7:00 PM", "8:00 PM"
];

export default function CalendarAvailabilityStep({ formData, updateFormData }) {
  const [selectedDate, setSelectedDate] = useState(null);
  const availability = formData.availability || {};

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
    
    updateFormData('availability', newAvailability);
  };

  const availableDates = Object.keys(availability).filter(key => availability[key].length > 0);
  const currentSlots = getAvailableSlots(selectedDate);

  return (
    <>
      <h2 className="text-3xl font-bold text-gray-900 mb-2">Set Your Availability</h2>
      <p className="text-gray-600 mb-6">Choose specific dates and times when you're available for sessions</p>

      <div className="bg-blue-50 rounded-xl p-4 mb-8 flex items-start gap-3 border border-blue-100">
        <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
        <div>
          <p className="text-sm text-gray-700 leading-relaxed">
            <strong>Tip:</strong> Set at least a few available slots to start getting bookings. You can update your availability anytime from your dashboard.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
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
                {selectedDate ? `Time Slots` : "Select a Date First"}
              </h4>
            </div>
            
            {selectedDate ? (
              <>
                <p className="text-sm text-gray-600 mb-4">{selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
                <div className="grid grid-cols-2 gap-2 mb-4">
                  {timeSlots.map((time) => {
                    const isSelected = currentSlots.includes(time);
                    return (
                      <button
                        key={time}
                        type="button"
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
            <h4 className="font-semibold text-gray-900 mb-4">Your Availability ({availableDates.length} dates set)</h4>
            <div className="grid md:grid-cols-2 gap-3">
              {availableDates.slice(0, 6).map((dateKey) => {
                const date = new Date(dateKey);
                const slots = availability[dateKey];
                return (
                  <div key={dateKey} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                        <CalendarIcon className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                        <p className="text-xs text-gray-600">{slots.length} slot{slots.length !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {availableDates.length > 6 && (
              <p className="text-sm text-gray-500 mt-3 text-center">
                +{availableDates.length - 6} more dates
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {availableDates.length === 0 && (
        <div className="text-center py-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
          <CalendarIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-600">No availability set yet</p>
          <p className="text-sm text-gray-500 mt-1">Select dates and times above to get started</p>
        </div>
      )}
    </>
  );
}