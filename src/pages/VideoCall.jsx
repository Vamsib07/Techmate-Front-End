import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl, getUserIdentifierFromStorage } from "@/utils";
import JitsiVideoCall from "@/components/video/JitsiVideoCall";
import AgoraVideoCall from "@/components/video/AgoraVideoCall";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Video, Loader2, AlertCircle } from "lucide-react";
import { fetchHelpRequest, fetchVideoCredentials } from "@/api/helpRequestsApi";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

/**
 * Video Call Page - Supports Agora and Jitsi
 *
 * Handles both customer and helper joining the same video room.
 * Provider is determined by backend configuration (MEETING_MODULE env var).
 *
 * URL Parameters:
 * - id: Help request ID (required)
 * - provider: Video provider override (optional, 'agora' or 'jitsi')
 * - channel: Agora channel name (optional, for direct links)
 */
export default function VideoCall() {
  const navigate = useNavigate();
  const [userType, setUserType] = useState(null);
  const [displayName, setDisplayName] = useState("User");
  // If opened in a popup, skip the landing screen and go straight into the call.
  const [useEmbedded, setUseEmbedded] = useState(
    new URLSearchParams(window.location.search).get("popup") === "1"
  );
  const [videoCredentials, setVideoCredentials] = useState(null);
  const [credentialsError, setCredentialsError] = useState(null);

  // Get parameters from URL
  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get("id") || urlParams.get("session");
  const providerOverride = urlParams.get("provider");
  const channelOverride = urlParams.get("channel");
  // When opened in a popup from Inbox/HelperMessages, skip the landing screen
  // and close the window on call end so the parent can show the review modal.
  const isPopup = urlParams.get("popup") === "1";

  // Fetch session details
  const { data: session, isLoading: sessionLoading } = useQuery({
    queryKey: ["session", sessionId],
    queryFn: async () => {
      if (!sessionId) return null;
      return await fetchHelpRequest(sessionId);
    },
    enabled: !!sessionId,
  });

  // Determine user type early (before query runs)
  const helperEmail = localStorage.getItem("helper_email");
  const detectedRole = helperEmail ? "helper" : "customer";

  // Fetch video credentials from backend
  const { data: credentials, isLoading: credentialsLoading, error: credsFetchError } = useQuery({
    queryKey: ["videoCredentials", sessionId, detectedRole],
    queryFn: async () => {
      if (!sessionId) return null;
      return await fetchVideoCredentials(sessionId, detectedRole);
    },
    enabled: !!sessionId,
    retry: 1,
    onError: (err) => {
      console.error("Failed to fetch video credentials:", err);
      setCredentialsError(err.message);
    },
  });

  // Process credentials when they arrive
  useEffect(() => {
    if (credentials) {
      setVideoCredentials(credentials);
      setCredentialsError(null);
    } else if (credsFetchError) {
      setCredentialsError(credsFetchError.message || "Failed to load video credentials");
    }
  }, [credentials, credsFetchError]);

  useEffect(() => {
    if (!sessionId) {
      navigate(createPageUrl("Home"));
      return;
    }

    // Determine user type and display name
    const helperEmail = localStorage.getItem("helper_email");
    const customerEmail = getUserIdentifierFromStorage();

    if (helperEmail) {
      setUserType("helper");
      setDisplayName("Helper");
    } else if (customerEmail) {
      setUserType("customer");
      setDisplayName("Customer");
    } else {
      setUserType("customer");
      setDisplayName("Guest");
    }
  }, [sessionId, navigate]);

  const handleCallEnd = () => {
    // If the call was opened in a popup window, close it so the parent
    // (Inbox/HelperMessages) can detect the close and show the review modal.
    if (isPopup) {
      try {
        window.close();
      } catch (err) {
        console.warn("Failed to close popup window:", err);
      }
      return;
    }

    if (userType === "helper") {
      navigate(createPageUrl("HelperDashboard"));
    } else {
      navigate(createPageUrl("UserDashboard"));
    }
  };

  // Generate consistent room name for Jitsi (fallback)
  const generateRoomName = (id) => {
    const normalizedId = String(id || "").replace(/[^a-zA-Z0-9]/g, "");
    const hash = btoa(normalizedId || "techmate")
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, 8)
      .toLowerCase();
    return `techmate-${normalizedId || "session"}-${hash}`;
  };

  // Join Jitsi meeting directly (external link)
  const joinJitsiDirectly = () => {
    const roomName = videoCredentials?.jitsi?.roomName || generateRoomName(sessionId);
    const domain = videoCredentials?.jitsi?.domain || "jitsi.riot.im";
    const jitsiUrl = `https://${domain}/${roomName}`;
    window.location.href = jitsiUrl;
    toast.success("Joining video call...");
  };

  // Determine which provider to use
  const getProvider = () => {
    // URL override takes priority
    if (providerOverride === "agora" || providerOverride === "jitsi") {
      return providerOverride;
    }
    // Then use credentials from backend
    if (videoCredentials?.provider) {
      return videoCredentials.provider;
    }
    // Default to jitsi
    return "jitsi";
  };

  const provider = getProvider();
  const isLoading = sessionLoading || credentialsLoading || !userType;

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-white text-center">
          <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" />
          <p className="text-lg">Loading video call...</p>
        </div>
      </div>
    );
  }

  // Session not found
  if (!sessionId || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-white text-center max-w-md p-8">
          <h2 className="text-2xl font-bold mb-4">Session Not Found</h2>
          <p className="text-gray-300 mb-6">
            The video call session could not be loaded.
          </p>
          <Button
            onClick={() => navigate(createPageUrl("Home"))}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Home
          </Button>
        </div>
      </div>
    );
  }

  // Error fetching credentials - show fallback option
  if (credentialsError && provider === "agora") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-white text-center max-w-md p-8">
          <AlertCircle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-4">Connection Issue</h2>
          <p className="text-gray-300 mb-6">
            Could not connect to Agora video service. You can try the backup video option.
          </p>
          <div className="space-y-3">
            <Button
              onClick={joinJitsiDirectly}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              <Video className="w-4 h-4 mr-2" />
              Join with Backup Video (Jitsi)
            </Button>
            <Button
              onClick={handleCallEnd}
              variant="outline"
              className="w-full border-white/20 text-white hover:bg-white/10"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // AGORA: Direct embedded experience
  if (provider === "agora" && videoCredentials?.agora) {
    const agoraData = videoCredentials.agora;
    // Backend returns simplified token/uid based on role, or use role-specific fields if available
    const uid = agoraData.uid ?? (userType === "helper" ? agoraData.helperUid : agoraData.customerUid);
    const token = agoraData.token ?? (userType === "helper" ? agoraData.helperToken : agoraData.customerToken);

    return (
      <div className="h-screen w-screen bg-gray-900 overflow-hidden">
        <AgoraVideoCall
          appId={agoraData.appId}
          channelName={channelOverride || agoraData.channelName}
          token={token}
          uid={uid}
          displayName={displayName}
          userType={userType}
          onCallEnd={handleCallEnd}
        />
      </div>
    );
  }

  // JITSI: Show landing page with join options
  if (!useEmbedded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-gray-900 to-purple-900">
        <div className="max-w-2xl w-full mx-4">
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-white/20">
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Video className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">
                Ready to Join Call
              </h1>
              <p className="text-gray-300 text-lg">
                Session #{sessionId}
              </p>
              {provider === "agora" && (
                <p className="text-blue-400 text-sm mt-2">
                  Using Agora HD Video
                </p>
              )}
            </div>

            <div className="space-y-4 mb-8">
              <div className="bg-white/5 rounded-lg p-4">
                <p className="text-gray-300 text-sm mb-2">
                  <span className="font-semibold text-white">Customer:</span> {session.user_email || session.user_phone}
                </p>
                <p className="text-gray-300 text-sm">
                  <span className="font-semibold text-white">Helper:</span> {session.helper_email || "Waiting..."}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {provider === "agora" && videoCredentials?.agora ? (
                <Button
                  onClick={() => setUseEmbedded(true)}
                  className="w-full py-6 text-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-lg"
                >
                  <Video className="w-6 h-6 mr-3" />
                  Start HD Video Call
                </Button>
              ) : (
                <Button
                  onClick={joinJitsiDirectly}
                  className="w-full py-6 text-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-lg"
                >
                  <Video className="w-6 h-6 mr-3" />
                  Join Video Call Now
                </Button>
              )}

              <Button
                onClick={handleCallEnd}
                variant="outline"
                className="w-full py-4 border-white/20 text-white hover:bg-white/10"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>

            <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
              <p className="text-yellow-200 text-sm">
                <span className="font-semibold">Tip:</span> Make sure to allow camera and microphone access when prompted by your browser.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Embedded Agora view (after clicking "Start HD Video Call")
  if (provider === "agora" && videoCredentials?.agora) {
    const agoraData = videoCredentials.agora;
    // Backend returns simplified token/uid based on role, or use role-specific fields if available
    const uid = agoraData.uid ?? (userType === "helper" ? agoraData.helperUid : agoraData.customerUid);
    const token = agoraData.token ?? (userType === "helper" ? agoraData.helperToken : agoraData.customerToken);

    return (
      <div className="h-screen w-screen bg-gray-900 overflow-hidden">
        <AgoraVideoCall
          appId={agoraData.appId}
          channelName={channelOverride || agoraData.channelName}
          token={token}
          uid={uid}
          displayName={displayName}
          userType={userType}
          onCallEnd={handleCallEnd}
        />
      </div>
    );
  }

  // Embedded Jitsi view (fallback)
  return (
    <div className="h-screen w-screen bg-gray-900 overflow-hidden">
      <JitsiVideoCall
        roomId={sessionId}
        displayName={displayName}
        userType={userType}
        onCallEnd={handleCallEnd}
      />
    </div>
  );
}
