import React from 'react';
import { motion } from "framer-motion";
import { Clock, Calendar, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";

const timeSlots = [
  "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
  "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM",
  "5:00 PM", "6:00 PM", "7:00 PM", "8:00 PM"
];

export default function ScheduleStep({ data, onChange }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <h2 className="text-3xl font-bold text-gray-900 mb-3">When do you need help?</h2>
      <p className="text-gray-600 text-lg mb-8">Choose what works best for you</p>
      
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {/* Help me now */}
        <button
          onClick={() => onChange({ urgency: 'now', scheduled_time: null })}
          className={`
            relative p-8 rounded-2xl text-left transition-all
            ${data.urgency === 'now' 
              ? 'bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-xl ring-4 ring-blue-500/30' 
              : 'bg-white border-2 border-gray-100 hover:border-gray-300'
            }
          `}
        >
          <div className={`
            w-16 h-16 rounded-2xl flex items-center justify-center mb-6
            ${data.urgency === 'now' ? 'bg-white/20' : 'bg-blue-100'}
          `}>
            <Zap className={`w-8 h-8 ${data.urgency === 'now' ? 'text-white' : 'text-blue-600'}`} />
          </div>
          
          <h3 className={`font-bold text-2xl mb-2 ${data.urgency === 'now' ? 'text-white' : 'text-gray-900'}`}>
            Help Me Now
          </h3>
          <p className={`text-lg ${data.urgency === 'now' ? 'text-blue-100' : 'text-gray-500'}`}>
            Connect with the first available helper
          </p>
          
          <div className={`mt-4 inline-flex items-center gap-2 text-sm font-medium ${data.urgency === 'now' ? 'text-blue-200' : 'text-emerald-600'}`}>
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            23 helpers online now
          </div>
          
          {data.urgency === 'now' && (
            <div className="absolute top-4 right-4 w-6 h-6 bg-white rounded-full flex items-center justify-center">
              <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          )}
        </button>
        
        {/* Schedule for later */}
        <button
          onClick={() => onChange({ urgency: 'scheduled' })}
          className={`
            relative p-8 rounded-2xl text-left transition-all
            ${data.urgency === 'scheduled' 
              ? 'bg-gradient-to-br from-gray-800 to-gray-900 text-white shadow-xl ring-4 ring-gray-500/30' 
              : 'bg-white border-2 border-gray-100 hover:border-gray-300'
            }
          `}
        >
          <div className={`
            w-16 h-16 rounded-2xl flex items-center justify-center mb-6
            ${data.urgency === 'scheduled' ? 'bg-white/20' : 'bg-gray-100'}
          `}>
            <Calendar className={`w-8 h-8 ${data.urgency === 'scheduled' ? 'text-white' : 'text-gray-600'}`} />
          </div>
          
          <h3 className={`font-bold text-2xl mb-2 ${data.urgency === 'scheduled' ? 'text-white' : 'text-gray-900'}`}>
            Schedule for Later
          </h3>
          <p className={`text-lg ${data.urgency === 'scheduled' ? 'text-gray-300' : 'text-gray-500'}`}>
            Pick a date and time that works for you
          </p>
          
          {data.urgency === 'scheduled' && (
            <div className="absolute top-4 right-4 w-6 h-6 bg-white rounded-full flex items-center justify-center">
              <svg className="w-4 h-4 text-gray-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          )}
        </button>
      </div>
      
      {/* Date/Time picker for scheduled */}
      {data.urgency === 'scheduled' && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="bg-gray-50 rounded-2xl p-6"
        >
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">Select a date</label>
              <div className="bg-white rounded-xl p-4 border border-gray-200">
                <CalendarComponent
                  mode="single"
                  selected={data.scheduled_date ? new Date(data.scheduled_date) : undefined}
                  onSelect={(date) => onChange({ scheduled_date: date?.toISOString() })}
                  disabled={(date) => date < new Date()}
                  className="rounded-lg"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">Select a time</label>
              <div className="grid grid-cols-3 gap-2">
                {timeSlots.map((time) => (
                  <button
                    key={time}
                    onClick={() => onChange({ scheduled_time: time })}
                    className={`
                      py-3 px-4 rounded-xl text-sm font-medium transition-all
                      ${data.scheduled_time === time 
                        ? 'bg-gray-900 text-white' 
                        : 'bg-white border border-gray-200 hover:border-gray-400 text-gray-700'
                      }
                    `}
                  >
                    {time}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}