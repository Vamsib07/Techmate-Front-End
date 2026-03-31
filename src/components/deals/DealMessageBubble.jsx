import React from "react";
import { Button } from "@/components/ui/button";
import { Handshake, CheckCircle2, XCircle, ArrowLeftRight, Clock, DollarSign, FileText } from "lucide-react";

const statusLabels = {
  pending: "Deal Offer",
  negotiating: "Counter-Offer",
  active: "Deal Accepted",
  declined: "Deal Declined",
  customer_completed: "Marked Complete",
  helper_completed: "Marked Complete",
  closed: "Deal Closed",
};

export default function DealMessageBubble({
  dealData,
  isMe,
  onAccept,
  onDecline,
  onNegotiate,
  canRespond,
}) {
  if (!dealData) return null;

  const { kind } = dealData;

  if (kind === "deal_offer") {
    return (
      <div className="space-y-2">
        <div className={`flex items-center gap-1.5 text-xs font-semibold ${isMe ? "text-blue-100" : "text-blue-700"}`}>
          <Handshake className="w-3.5 h-3.5" />
          Deal Offer
        </div>
        <p className={`text-sm leading-relaxed whitespace-pre-wrap break-words ${isMe ? "text-white" : "text-gray-900"}`}>
          {dealData.description}
        </p>
        <div className="flex flex-wrap gap-2 mt-1">
          <div className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
            isMe ? "bg-blue-500/20 border-blue-200 text-blue-50" : "bg-blue-50 border-blue-100 text-blue-800"
          }`}>
            <Clock className="w-3 h-3 inline mr-1" />
            {dealData.estimated_hours}h estimated
          </div>
          <div className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
            isMe ? "bg-emerald-500/20 border-emerald-200 text-emerald-50" : "bg-emerald-50 border-emerald-100 text-emerald-800"
          }`}>
            <DollarSign className="w-3 h-3 inline mr-1" />
            ${(dealData.budget_cents / 100).toFixed(2)} budget
          </div>
        </div>
        {canRespond && !isMe && (
          <div className="flex flex-col sm:flex-row gap-2 mt-2">
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1" onClick={onAccept}>
              <CheckCircle2 className="w-3 h-3 mr-1.5" /> Accept
            </Button>
            <Button size="sm" variant="outline" className="flex-1" onClick={onNegotiate}>
              <ArrowLeftRight className="w-3 h-3 mr-1.5" /> Negotiate
            </Button>
            <Button size="sm" variant="outline" className="flex-1 text-red-600 border-red-200 hover:bg-red-50" onClick={onDecline}>
              <XCircle className="w-3 h-3 mr-1.5" /> Decline
            </Button>
          </div>
        )}
        {isMe && canRespond && (
          <p className={`mt-1 text-xs font-medium ${isMe ? "text-blue-100/80" : "text-gray-500"}`}>
            Waiting for response...
          </p>
        )}
      </div>
    );
  }

  if (kind === "deal_negotiate") {
    return (
      <div className="space-y-2">
        <div className={`flex items-center gap-1.5 text-xs font-semibold ${isMe ? "text-amber-100" : "text-amber-700"}`}>
          <ArrowLeftRight className="w-3.5 h-3.5" />
          Counter-Offer
        </div>
        <p className={`text-sm ${isMe ? "text-white" : "text-gray-900"}`}>
          Proposed new terms for the deal:
        </p>
        <div className="flex flex-wrap gap-2 mt-1">
          <div className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
            isMe ? "bg-amber-500/20 border-amber-200 text-amber-50" : "bg-amber-50 border-amber-100 text-amber-800"
          }`}>
            <Clock className="w-3 h-3 inline mr-1" />
            {dealData.negotiated_hours}h
          </div>
          <div className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
            isMe ? "bg-emerald-500/20 border-emerald-200 text-emerald-50" : "bg-emerald-50 border-emerald-100 text-emerald-800"
          }`}>
            <DollarSign className="w-3 h-3 inline mr-1" />
            ${(dealData.negotiated_budget_cents / 100).toFixed(2)}
          </div>
        </div>
        {canRespond && !isMe && (
          <div className="flex flex-col sm:flex-row gap-2 mt-2">
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1" onClick={onAccept}>
              <CheckCircle2 className="w-3 h-3 mr-1.5" /> Accept
            </Button>
            <Button size="sm" variant="outline" className="flex-1" onClick={onNegotiate}>
              <ArrowLeftRight className="w-3 h-3 mr-1.5" /> Negotiate
            </Button>
            <Button size="sm" variant="outline" className="flex-1 text-red-600 border-red-200 hover:bg-red-50" onClick={onDecline}>
              <XCircle className="w-3 h-3 mr-1.5" /> Decline
            </Button>
          </div>
        )}
        {isMe && canRespond && (
          <p className={`mt-1 text-xs font-medium ${isMe ? "text-blue-100/80" : "text-gray-500"}`}>
            Waiting for response...
          </p>
        )}
      </div>
    );
  }

  if (kind === "deal_response") {
    const isAccepted = dealData.action === "accept";
    return (
      <div className={`flex items-center gap-2 text-xs font-medium ${
        isAccepted
          ? (isMe ? "text-emerald-100" : "text-emerald-700")
          : (isMe ? "text-red-100" : "text-red-700")
      }`}>
        {isAccepted ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
        {isAccepted
          ? (isMe ? "You accepted the deal. It is now active!" : "Deal accepted! It is now active.")
          : (isMe ? "You declined the deal." : "Deal was declined.")}
      </div>
    );
  }

  if (kind === "deal_complete") {
    return (
      <div className={`flex items-center gap-2 text-xs font-medium ${isMe ? "text-blue-100" : "text-blue-700"}`}>
        <CheckCircle2 className="w-4 h-4" />
        {isMe ? "You marked the deal as complete." : "The deal was marked as complete by the other party."}
        {dealData.both_done && (
          <span className={`ml-1 font-bold ${isMe ? "text-emerald-200" : "text-emerald-700"}`}>
            Deal is now closed!
          </span>
        )}
      </div>
    );
  }

  return null;
}
