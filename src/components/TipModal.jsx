import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Heart, DollarSign } from "lucide-react";

export default function TipModal({
  isOpen,
  onClose,
  onTip,
  isLoading = false,
  helperName = "Helper",
}) {
  const [selectedAmount, setSelectedAmount] = useState(null);
  const [customAmount, setCustomAmount] = useState("");
  const defaultAmounts = [3, 5, 10];

  const handleAmountSelect = (amount) => {
    setSelectedAmount(amount);
    setCustomAmount("");
  };

  const handleCustomAmountChange = (e) => {
    const value = e.target.value;
    setCustomAmount(value);
    setSelectedAmount(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const amountValue = selectedAmount
      ? selectedAmount
      : parseFloat(customAmount);
    
    if (!amountValue || amountValue <= 0) {
      alert("Please select or enter a valid tip amount");
      return;
    }

    onTip({
      amount_cents: Math.round(amountValue * 100),
    });
  };

  const handleClose = () => {
    setSelectedAmount(null);
    setCustomAmount("");
    onClose();
  };

  const getDisplayAmount = () => {
    if (selectedAmount) return selectedAmount;
    if (customAmount) return parseFloat(customAmount) || 0;
    return 0;
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-pink-500" />
            Tip {helperName}
          </DialogTitle>
          <DialogDescription>
            Show your appreciation with a tip. Your tip will go directly to the helper.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
            <Label>Quick Select</Label>
            <div className="grid grid-cols-3 gap-3">
              {defaultAmounts.map((amount) => (
                <Button
                  key={amount}
                  type="button"
                  variant={selectedAmount === amount ? "default" : "outline"}
                  onClick={() => handleAmountSelect(amount)}
                  disabled={isLoading}
                  className={`${
                    selectedAmount === amount
                      ? "bg-blue-600 hover:bg-blue-700 text-white"
                      : ""
                  }`}
                >
                  ${amount}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="customAmount">Custom Amount (USD)</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                $
              </span>
              <Input
                id="customAmount"
                type="number"
                step="0.01"
                min="0.01"
                value={customAmount}
                onChange={handleCustomAmountChange}
                placeholder="Enter amount"
                className="pl-8"
                disabled={isLoading}
              />
            </div>
          </div>

          {getDisplayAmount() > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">
                  Tip Amount:
                </span>
                <span className="text-lg font-bold text-blue-600">
                  ${getDisplayAmount().toFixed(2)}
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading || getDisplayAmount() <= 0}
              className="bg-pink-500 hover:bg-pink-600 text-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Heart className="w-4 h-4 mr-2" />
                  Send Tip
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

