import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";

export default function PaymentCancel() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <Card className="max-w-xl w-full shadow-md border border-gray-200">
        <CardContent className="p-8 space-y-6 text-center">
          <div className="flex justify-center">
            <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Payment cancelled</h1>
            <p className="text-gray-600 mt-2">
              Your payment was not completed. You can retry the booking or return home.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Link to="/" className="text-blue-600 hover:underline">Back to Home</Link>
            <Button asChild variant="outline">
              <Link to="/HelperDiscovery">Browse Helpers</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

