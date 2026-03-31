import React, { useState } from 'react';
import { motion } from "framer-motion";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Upload, Image, X, Lightbulb } from "lucide-react";
import { base44 } from "@/api/base44Client";

const suggestions = {
  iphone: ["Can't transfer photos to computer", "Apps keep crashing", "Storage is full", "Can't connect to Wi-Fi"],
  android: ["Phone running slow", "Can't update apps", "Battery draining fast", "Can't access photos"],
  windows: ["Computer won't start", "Blue screen error", "Too many pop-ups", "Can't install software"],
  mac: ["Mac running slow", "Can't update macOS", "Finder not working", "Screen issues"],
  gmail: ["Can't log in", "Emails going to spam", "Can't sync on phone", "Storage full"],
  zoom: ["Can't join meetings", "Audio not working", "Camera not showing", "Screen share issues"],
  printer: ["Won't connect to Wi-Fi", "Paper jam", "Not printing", "Can't scan"],
  wifi: ["Internet keeps dropping", "Slow speeds", "Can't connect devices", "Router issues"],
  other: ["Need help with software", "Device setup", "Data transfer", "General questions"]
};

export default function DescribeStep({ category, data, onChange }) {
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploading(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      onChange({ screenshot_url: result.file_url });
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <h2 className="text-3xl font-bold text-gray-900 mb-3">Describe your problem</h2>
      <p className="text-gray-600 text-lg mb-8">The more details you share, the faster we can help</p>
      
      {/* Title */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          What's the issue? (in a few words)
        </label>
        <Input
          placeholder="e.g., Can't send emails from my iPhone"
          value={data.title || ''}
          onChange={(e) => onChange({ title: e.target.value })}
          className="text-lg py-6 rounded-xl"
        />
      </div>
      
      {/* Quick suggestions */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
          <Lightbulb className="w-4 h-4" />
          <span>Common issues:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(suggestions[category] || suggestions.other).map((suggestion, i) => (
            <button
              key={i}
              onClick={() => onChange({ title: suggestion })}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-full text-sm text-gray-700 transition-colors"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
      
      {/* Description */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Tell us more (optional but helpful)
        </label>
        <Textarea
          placeholder="What were you trying to do? What happened? Any error messages?"
          value={data.description || ''}
          onChange={(e) => onChange({ description: e.target.value })}
          className="min-h-[150px] text-lg rounded-xl resize-none"
        />
      </div>
      
      {/* Screenshot upload */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Add a screenshot (optional)
        </label>
        
        {data.screenshot_url ? (
          <div className="relative inline-block">
            <img 
              src={data.screenshot_url} 
              alt="Screenshot" 
              className="max-w-xs rounded-xl border border-gray-200"
            />
            <button
              onClick={() => onChange({ screenshot_url: null })}
              className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <label className="flex items-center justify-center gap-3 p-8 border-2 border-dashed border-gray-200 rounded-2xl cursor-pointer hover:border-gray-400 hover:bg-gray-50 transition-all">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            {uploading ? (
              <div className="flex items-center gap-3 text-gray-500">
                <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <span>Uploading...</span>
              </div>
            ) : (
              <>
                <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center">
                  <Image className="w-6 h-6 text-gray-500" />
                </div>
                <div className="text-left">
                  <p className="font-medium text-gray-700">Upload a screenshot</p>
                  <p className="text-sm text-gray-500">Take a photo of the error or problem</p>
                </div>
              </>
            )}
          </label>
        )}
      </div>
    </motion.div>
  );
}