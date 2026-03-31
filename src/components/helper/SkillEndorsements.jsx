import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Award, TrendingUp } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";

export default function SkillEndorsements({ helperEmail }) {
  const { data: reviews = [] } = useQuery({
    queryKey: ['helper-reviews-endorsements', helperEmail],
    queryFn: () => base44.entities.Review.filter({ helperEmail }),
  });

  // Aggregate skill endorsements
  const skillCounts = {};
  reviews.forEach(review => {
    if (review.skillsEndorsed && Array.isArray(review.skillsEndorsed)) {
      review.skillsEndorsed.forEach(skill => {
        skillCounts[skill] = (skillCounts[skill] || 0) + 1;
      });
    }
  });

  // Sort by count
  const sortedSkills = Object.entries(skillCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10);

  if (sortedSkills.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardContent className="p-8">
        <div className="flex items-center gap-2 mb-6">
          <Award className="w-5 h-5 text-blue-600" />
          <h2 className="text-xl font-bold text-gray-900">Skill Endorsements</h2>
        </div>
        
        <div className="space-y-3">
          {sortedSkills.map(([skill, count], index) => {
            const maxCount = sortedSkills[0][1];
            const percentage = (count / maxCount) * 100;
            
            return (
              <div key={skill} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-900">{skill}</span>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-blue-600" />
                    <Badge className="bg-blue-100 text-blue-800">
                      {count} {count === 1 ? 'endorsement' : 'endorsements'}
                    </Badge>
                  </div>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-sm text-gray-500 mt-6 text-center">
          Based on {reviews.length} customer {reviews.length === 1 ? 'review' : 'reviews'}
        </p>
      </CardContent>
    </Card>
  );
}