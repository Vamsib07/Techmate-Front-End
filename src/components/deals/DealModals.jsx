import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Handshake, Clock, DollarSign, FileText, Loader2, X, CheckCircle2, XCircle, MessageSquare, ArrowLeftRight } from "lucide-react";

export function CreateDealModal({ isOpen, onClose, onSubmit, isLoading, helperName }) {
  const [description, setDescription] = useState("");
  const [hours, setHours] = useState("");
  const [budget, setBudget] = useState("");

  const handleSubmit = () => {
    if (!description.trim() || !hours || !budget) return;
    onSubmit({
      description: description.trim(),
      estimated_hours: parseFloat(hours),
      budget_cents: Math.round(parseFloat(budget) * 100),
    });
  };

  const handleClose = () => {
    setDescription("");
    setHours("");
    setBudget("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Handshake className="w-5 h-5 text-blue-600" />
            Make a Deal{helperName ? ` with ${helperName}` : ""}
          </DialogTitle>
          <DialogDescription>
            Describe the work you need, estimate the hours, and set your budget. The helper will review your offer.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1.5 block">
              <FileText className="w-4 h-4 inline mr-1.5" />
              Description of work needed
            </label>
            <Textarea
              placeholder="Describe what you need help with in detail..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[120px] resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                <Clock className="w-4 h-4 inline mr-1.5" />
                Estimated hours
              </label>
              <Input
                type="number"
                placeholder="e.g. 5"
                min="0.5"
                step="0.5"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                <DollarSign className="w-4 h-4 inline mr-1.5" />
                Budget ($)
              </label>
              <Input
                type="number"
                placeholder="e.g. 100"
                min="1"
                step="1"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!description.trim() || !hours || !budget || isLoading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Handshake className="w-4 h-4 mr-2" />
                Send Deal Offer
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function NegotiateDealModal({ isOpen, onClose, onSubmit, isLoading, deal }) {
  const currentHours = deal?.negotiated_hours || deal?.estimated_hours || "";
  const currentBudget = deal?.negotiated_budget_cents
    ? (deal.negotiated_budget_cents / 100)
    : deal?.budget_cents
      ? (deal.budget_cents / 100)
      : "";

  const [hours, setHours] = useState(String(currentHours));
  const [budget, setBudget] = useState(String(currentBudget));

  React.useEffect(() => {
    if (isOpen && deal) {
      const h = deal.negotiated_hours || deal.estimated_hours || "";
      const b = deal.negotiated_budget_cents
        ? (deal.negotiated_budget_cents / 100)
        : deal.budget_cents
          ? (deal.budget_cents / 100)
          : "";
      setHours(String(h));
      setBudget(String(b));
    }
  }, [isOpen, deal]);

  const handleSubmit = () => {
    if (!hours || !budget) return;
    onSubmit({
      negotiated_hours: parseFloat(hours),
      negotiated_budget_cents: Math.round(parseFloat(budget) * 100),
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-amber-600" />
            Negotiate Deal
          </DialogTitle>
          <DialogDescription>
            Propose new terms for this deal. The other party will review your counter-offer.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {deal?.description && (
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-sm text-gray-700">
              <p className="font-medium text-gray-900 text-xs uppercase tracking-wider mb-1">Original request</p>
              <p className="line-clamp-3">{deal.description}</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                <Clock className="w-4 h-4 inline mr-1.5" />
                Hours
              </label>
              <Input
                type="number"
                min="0.5"
                step="0.5"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                <DollarSign className="w-4 h-4 inline mr-1.5" />
                Budget ($)
              </label>
              <Input
                type="number"
                min="1"
                step="1"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!hours || !budget || isLoading}
            className="bg-amber-600 hover:bg-amber-700"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <ArrowLeftRight className="w-4 h-4 mr-2" />
                Send Counter-Offer
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DealsListModal({ isOpen, onClose, deals, currentUserId, onComplete }) {
  const statusColors = {
    pending: "bg-yellow-100 text-yellow-800",
    negotiating: "bg-amber-100 text-amber-800",
    active: "bg-emerald-100 text-emerald-800",
    declined: "bg-red-100 text-red-800",
    customer_completed: "bg-blue-100 text-blue-800",
    helper_completed: "bg-blue-100 text-blue-800",
    closed: "bg-gray-100 text-gray-800",
  };

  const statusLabels = {
    pending: "Pending",
    negotiating: "Negotiating",
    active: "Active",
    declined: "Declined",
    customer_completed: "Customer Completed",
    helper_completed: "Helper Completed",
    closed: "Closed",
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Handshake className="w-5 h-5 text-blue-600" />
            All Deals
          </DialogTitle>
          <DialogDescription>
            View all deals between you and this user.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {(!deals || deals.length === 0) ? (
            <div className="text-center py-8">
              <Handshake className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500">No deals yet</p>
            </div>
          ) : (
            deals.map((deal) => {
              const isCustomer = deal.customer_id === currentUserId;
              const finalHours = deal.negotiated_hours || deal.estimated_hours;
              const finalBudget = deal.negotiated_budget_cents || deal.budget_cents;
              const canComplete = ['active', 'customer_completed', 'helper_completed'].includes(deal.status);
              const alreadyCompleted = isCustomer ? deal.customer_completed : deal.helper_completed;

              return (
                <div key={deal.id} className="p-4 border border-gray-200 rounded-xl bg-white hover:shadow-sm transition-shadow">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <p className="text-sm font-medium text-gray-900 line-clamp-2 flex-1">
                      {deal.description}
                    </p>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${statusColors[deal.status] || "bg-gray-100 text-gray-700"}`}>
                      {statusLabels[deal.status] || deal.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-500 mb-2">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {finalHours}h
                    </span>
                    <span className="flex items-center gap-1">
                      <DollarSign className="w-3 h-3" />
                      ${(finalBudget / 100).toFixed(2)}
                    </span>
                    <span>
                      {new Date(deal.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {deal.status === 'closed' && deal.completed_at && (
                    <p className="text-[10px] text-emerald-600 font-medium">
                      Completed on {new Date(deal.completed_at).toLocaleDateString()}
                    </p>
                  )}
                  {canComplete && !alreadyCompleted && onComplete && (
                    <Button
                      size="sm"
                      onClick={() => onComplete(deal.id)}
                      className="mt-2 h-7 text-xs bg-emerald-600 hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Mark Complete
                    </Button>
                  )}
                  {canComplete && alreadyCompleted && (
                    <p className="mt-2 text-[10px] text-blue-600 font-medium">
                      You marked this complete. Waiting for the other party.
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
