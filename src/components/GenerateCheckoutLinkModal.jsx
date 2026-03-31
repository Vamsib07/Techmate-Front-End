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
import { Loader2, DollarSign, AlertCircle } from "lucide-react";

const MAX_TITLE_LENGTH = 255; // Database VARCHAR(255) limit
const MAX_DESCRIPTION_LENGTH = 1000; // Description character limit

export default function GenerateCheckoutLinkModal({
  isOpen,
  onClose,
  onGenerate,
  isLoading = false,
}) {
  const [amount, setAmount] = useState("");
  const [duration, setDuration] = useState("60");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [titleError, setTitleError] = useState("");
  const [descriptionError, setDescriptionError] = useState("");

  const validateTitle = (value) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setTitleError("Session title is required");
      return false;
    }
    // Check the raw value length (what user is typing) for real-time feedback
    if (value.length > MAX_TITLE_LENGTH) {
      setTitleError(`Session title must be at most ${MAX_TITLE_LENGTH} characters (currently ${value.length})`);
      return false;
    }
    setTitleError("");
    return true;
  };

  const handleTitleChange = (e) => {
    const value = e.target.value;
    setTitle(value);
    // Clear error if within limit, otherwise show error
    if (value.length <= MAX_TITLE_LENGTH) {
      setTitleError("");
    } else {
      setTitleError(`Session title must be at most ${MAX_TITLE_LENGTH} characters (currently ${value.length})`);
    }
  };

  const validateDescription = (value) => {
    if (value.length > MAX_DESCRIPTION_LENGTH) {
      setDescriptionError(`Description must be at most ${MAX_DESCRIPTION_LENGTH} characters (currently ${value.length})`);
      return false;
    }
    setDescriptionError("");
    return true;
  };

  const handleDescriptionChange = (e) => {
    const value = e.target.value;
    setDescription(value);
    // Clear error if within limit, otherwise show error
    if (value.length <= MAX_DESCRIPTION_LENGTH) {
      setDescriptionError("");
    } else {
      setDescriptionError(`Description must be at most ${MAX_DESCRIPTION_LENGTH} characters (currently ${value.length})`);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validate amount
    const amountValue = parseFloat(amount);
    if (!amountValue || amountValue <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    // Validate title
    const trimmedTitle = title.trim();
    if (!validateTitle(trimmedTitle)) {
      return; // Stop submission if validation fails
    }

    // Validate description
    const trimmedDescription = description.trim();
    if (trimmedDescription && !validateDescription(trimmedDescription)) {
      return; // Stop submission if validation fails
    }

    // Clear errors before submitting
    setTitleError("");
    setDescriptionError("");

    onGenerate({
      amount_cents: Math.round(amountValue * 100),
      duration_minutes: parseInt(duration, 10),
      title: trimmedTitle,
      description: trimmedDescription || undefined,
    });
  };

  const handleClose = () => {
    setAmount("");
    setDuration("60");
    setTitle("");
    setDescription("");
    setTitleError("");
    setDescriptionError("");
    onClose();
  };

  const isFormValid = () => {
    const amountValue = parseFloat(amount);
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    return (
      amountValue &&
      amountValue > 0 &&
      trimmedTitle &&
      trimmedTitle.length <= MAX_TITLE_LENGTH &&
      trimmedDescription.length <= MAX_DESCRIPTION_LENGTH &&
      !titleError &&
      !descriptionError
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            Generate Payment Link
          </DialogTitle>
          <DialogDescription>
            Create a payment link for your customer. They can pay using this link.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (USD) *</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                $
              </span>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="pl-8"
                required
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="duration">Session Duration (minutes)</Label>
            <Input
              id="duration"
              type="number"
              min="15"
              step="15"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="60"
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="title">Session Title *</Label>
              <span className={`text-xs ${title.length > MAX_TITLE_LENGTH ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
                {title.length}/{MAX_TITLE_LENGTH}
              </span>
            </div>
            <Input
              id="title"
              type="text"
              value={title}
              onChange={handleTitleChange}
              onBlur={() => validateTitle(title)}
              placeholder="e.g., Tech Support Session"
              required
              disabled={isLoading}
              className={titleError ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}
            />
            {titleError && (
              <div className="flex items-start gap-2 text-sm text-red-600 mt-1 bg-red-50 p-2 rounded border border-red-200">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{titleError}</span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="description">Description (optional)</Label>
              <span className={`text-xs ${description.length > MAX_DESCRIPTION_LENGTH ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
                {description.length}/{MAX_DESCRIPTION_LENGTH}
              </span>
            </div>
            <textarea
              id="description"
              value={description}
              onChange={handleDescriptionChange}
              onBlur={() => validateDescription(description)}
              placeholder="Brief description of the session..."
              className={`w-full min-h-[80px] px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 resize-none ${
                descriptionError
                  ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                  : "border-gray-200 focus:ring-blue-500 focus:border-blue-500"
              }`}
              disabled={isLoading}
            />
            {descriptionError && (
              <div className="flex items-start gap-2 text-sm text-red-600 mt-1 bg-red-50 p-2 rounded border border-red-200">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{descriptionError}</span>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || !isFormValid()}>
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                "Generate Link"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

