import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Star, User } from "lucide-react";
import { getHelperReviews } from "@/api/reviewsApi";
import { useQuery } from "@tanstack/react-query";

export default function ReviewsList({ helperId, helperEmail }) {
  // Ensure enabled is always a boolean - handle null, undefined, and empty strings
  const hasValidId = helperId != null && helperId !== "";
  const hasValidEmail = helperEmail != null && helperEmail !== "";
  const isEnabled = Boolean(hasValidId || hasValidEmail);

  const {
    data: reviews = [],
    isLoading,
    error,
    isError,
  } = useQuery({
    queryKey: ["reviews", helperId, helperEmail],
    queryFn: () =>
      getHelperReviews({
        helper_id: helperId,
        helper_email: helperEmail,
      }),
    enabled: isEnabled,
    retry: 2,
    retryDelay: 1000,
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-500 mt-4">Loading reviews...</p>
        </CardContent>
      </Card>
    );
  }

  if (isError || error) {
    return (
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-8 text-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Star className="w-8 h-8 text-red-400" />
          </div>
          <p className="text-red-600 font-medium mb-2">
            Failed to load reviews
          </p>
          <p className="text-sm text-gray-500">
            {error?.message || "Please try refreshing the page"}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!isEnabled) {
    return (
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-8 text-center">
          <p className="text-gray-500 text-sm">
            Review information not available
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!reviews || reviews.length === 0) {
    return (
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-8 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Star className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-600 font-medium">No reviews yet</p>
          <p className="text-sm text-gray-500 mt-1">
            Be the first to review this helper!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-h-[600px] overflow-y-auto space-y-4 pr-2 scrollbar-thin">
      {reviews.map((review) => (
        <Card
          key={review.id}
          className="border-slate-200 shadow-sm hover:shadow-md transition-shadow"
        >
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center flex-shrink-0 border-2 border-blue-200">
                {review.reviewer?.profile_picture_url ? (
                  <img
                    src={review.reviewer.profile_picture_url}
                    alt={review.reviewer.name || "Reviewer"}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <User className="w-6 h-6 text-blue-600" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2 flex-wrap">
                  <span className="font-semibold text-gray-900">
                    {review.reviewer?.name ||
                      review.reviewer_email?.split("@")[0] ||
                      "Anonymous"}
                  </span>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < review.rating
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-gray-300"
                        }`}
                      />
                    ))}
                    <span className="ml-1 text-sm font-medium text-gray-700">
                      {review.rating}.0
                    </span>
                  </div>
                  <span className="text-sm text-gray-500">
                    {new Date(
                      review.createdAt || review.created_date
                    ).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>
                {review.review_text && (
                  <p className="text-gray-700 leading-relaxed mt-2">
                    {review.review_text}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}