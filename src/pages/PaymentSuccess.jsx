import React from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { fetchHelpRequest } from "@/api/helpRequestsApi";
import { confirmSession } from "@/api/paymentsApi";
import { Loader2 } from "lucide-react";

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const helpRequestId = searchParams.get("helpRequestId");
  const sessionId = searchParams.get("sessionId");
  const navigate = useNavigate();
  const [state, setState] = React.useState({
    loading: true,
    error: null,
  });

  React.useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!helpRequestId) {
        setState({ loading: false, error: "Missing help request id." });
        return;
      }
      try {
        if (sessionId) {
          await confirmSession(sessionId);
        }
        const data = await fetchHelpRequest(helpRequestId);
        if (!mounted) return;
        const helperEmail = data?.helper_email;
        const videoLink = data?.video_link || "";
        const params = new URLSearchParams();
        if (helperEmail) params.set("email", helperEmail);
        // Also pass helper_email for wallet fetch on helper side
        if (helperEmail) params.set("helper_email", helperEmail);
        params.set("helpRequestId", helpRequestId);
        params.set("fromPayment", "1");
        if (sessionId) params.set("sessionId", sessionId);
        if (videoLink) params.set("videoLink", encodeURIComponent(videoLink));
        // Redirect straight back to helper profile to show the original modal
        navigate(`/HelperProfile?${params.toString()}`, { replace: true });
      } catch (err) {
        if (!mounted) return;
        setState({ loading: false, error: err.message || "Unable to load session." });
      }
    };
    load();
    return () => { mounted = false; };
  }, [helpRequestId, navigate, sessionId]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="flex items-center gap-2 text-gray-700">
        <Loader2 className="w-5 h-5 animate-spin" />
        Finalizing your session...
        {state.error && <span className="text-red-600 text-sm ml-2">{state.error}</span>}
      </div>
    </div>
  );
}

