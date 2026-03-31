import React from 'react';
import { Heart } from 'lucide-react';

export default function SeniorFriendlyBadge({ className = "" }) {
  return (
    <div className={`inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium ${className}`}>
      <Heart className="w-3.5 h-3.5 fill-current" />
      <span>Senior-Friendly Helper</span>
    </div>
  );
}