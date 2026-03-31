import React from 'react';
import { motion } from "framer-motion";
import { 
  Smartphone, Monitor, Mail, Wifi, Printer, Video, HelpCircle, 
  Globe, Camera, Settings, HardDrive, Cloud, Lock, Users, FileText,
  Tv, Headphones, Database, Share2
} from "lucide-react";
import { skillsByCategory } from "@/components/skillConfig";

// Main category groups for the initial selection
const categoryGroups = [
  { id: "iPhone", icon: Smartphone, name: "iPhone Help", description: "iCloud, apps, photos, navigation", color: "from-gray-700 to-gray-900" },
  { id: "Android", icon: Smartphone, name: "Android Help", description: "Apps, settings, performance", color: "from-green-500 to-green-600" },
  { id: "Email", icon: Mail, name: "Email Help", description: "Gmail, Outlook, passwords", color: "from-red-500 to-red-600" },
  { id: "Windows", icon: Monitor, name: "Windows Computer", description: "Slow PC, programs, browser", color: "from-blue-500 to-blue-600" },
  { id: "Mac", icon: Monitor, name: "Mac Computer", description: "Updates, apps, iCloud sync", color: "from-gray-600 to-gray-800" },
  { id: "Wi-Fi & Internet", icon: Wifi, name: "Wi-Fi & Internet", description: "Connection, router, speed", color: "from-emerald-500 to-emerald-600" },
  { id: "Printer", icon: Printer, name: "Printer Help", description: "Setup, wireless, offline", color: "from-purple-500 to-purple-600" },
  { id: "Video Calls", icon: Video, name: "Zoom / Teams / Meet", description: "Camera, mic, screen share", color: "from-blue-400 to-blue-500" },
  { id: "Social Media", icon: Users, name: "Social Media", description: "Facebook, Instagram, WhatsApp", color: "from-pink-500 to-pink-600" },
  { id: "Online Accounts", icon: Globe, name: "Online Accounts", description: "Bank apps, PayPal, Amazon", color: "from-indigo-500 to-indigo-600" },
  { id: "Device Setup", icon: Settings, name: "Device Setup", description: "New phone, TV, Bluetooth", color: "from-cyan-500 to-cyan-600" },
  { id: "Cloud Storage", icon: Cloud, name: "Cloud Storage", description: "iCloud, Google Drive, backups", color: "from-violet-500 to-violet-600" }
];

const categories = categoryGroups;

export default function CategoryStep({ selected, onSelect }) {
  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-900 mb-3">What do you need help with?</h2>
      <p className="text-gray-600 text-lg mb-8">Select the category that best matches your problem</p>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((category, index) => (
          <motion.button
            key={category.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => onSelect(category.id)}
            className={`
              relative p-6 rounded-2xl text-left transition-all
              ${selected === category.id 
                ? 'bg-gray-900 text-white shadow-xl ring-4 ring-blue-500/30 scale-[1.02]' 
                : 'bg-white border-2 border-gray-100 hover:border-gray-300 hover:shadow-lg'
              }
            `}
          >
            <div className={`
              w-14 h-14 rounded-xl flex items-center justify-center mb-4
              ${selected === category.id 
                ? 'bg-white/20' 
                : `bg-gradient-to-br ${category.color}`
              }
            `}>
              <category.icon className={`w-7 h-7 ${selected === category.id ? 'text-white' : 'text-white'}`} />
            </div>
            
            <h3 className={`font-semibold text-lg mb-1 ${selected === category.id ? 'text-white' : 'text-gray-900'}`}>
              {category.name}
            </h3>
            <p className={`text-sm ${selected === category.id ? 'text-gray-300' : 'text-gray-500'}`}>
              {category.description}
            </p>
            
            {selected === category.id && (
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute top-4 right-4 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center"
              >
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </motion.div>
            )}
          </motion.button>
        ))}
      </div>
    </div>
  );
}