import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

/**
 * Custom Jitsi Video Call Component
 * - Uses jitsi.riot.im (Element's Jitsi instance, no lobby/moderator requirement)
 * - One-to-one video call
 * - Completely isolated from Base44
 */
export default function JitsiVideoCall({ roomId, displayName, userType, onCallEnd }) {
  const jitsiContainerRef = useRef(null);
  const jitsiApiRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Load Jitsi Meet External API script
    const loadJitsiScript = () => {
      return new Promise((resolve, reject) => {
        if (window.JitsiMeetExternalAPI) {
          resolve();
          return;
        }

        const script = document.createElement("script");
        // Use jitsi.riot.im - works without moderator/lobby requirement
        script.src = "https://jitsi.riot.im/external_api.js";
        script.async = true;
        script.onload = resolve;
        script.onerror = reject;
        document.body.appendChild(script);
      });
    };

    const generateRoomName = (id) => {
      const normalizedId = String(id || "").replace(/[^a-zA-Z0-9]/g, "");
      const hash = btoa(normalizedId || "techmate")
        .replace(/[^a-zA-Z0-9]/g, "")
        .slice(0, 8)
        .toLowerCase();
      return `techmate-${normalizedId || "session"}-${hash}`;
    };

    const initializeJitsi = async () => {
      try {
        await loadJitsiScript();

        if (!jitsiContainerRef.current) return;

        // Clear any existing Jitsi instance
        if (jitsiApiRef.current) {
          jitsiApiRef.current.dispose();
        }

        // Configure Jitsi options for one-to-one call
        // Use a consistent but unique room name
        // Both customer and helper must generate the SAME room name
        const uniqueRoomName = generateRoomName(roomId);
        
        console.log("🔗 Joining Jitsi room:", uniqueRoomName); // Debug log
        
        const options = {
          roomName: uniqueRoomName,
          width: "100%",
          height: "100%",
          parentNode: jitsiContainerRef.current,
          userInfo: {
            displayName: displayName || "User",
          },
          configOverwrite: {
            startWithAudioMuted: false,
            startWithVideoMuted: false,
            enableWelcomePage: false,
            prejoinPageEnabled: false, // Disable prejoin page
            disableProfile: true,
            subject: `Session #${roomId}`,
            enableInsecureRoomNameWarning: false,
            enableNoisyMicDetection: false,
            disableLocalVideoFlip: false,
            // Permissions
            constraints: {
              video: {
                height: {
                  ideal: 720,
                  max: 1080,
                  min: 240
                },
                width: {
                  ideal: 1280,
                  max: 1920,
                  min: 320
                }
              }
            },
          },
          interfaceConfigOverwrite: {
            TOOLBAR_BUTTONS: [
              "microphone",
              "camera",
              "closedcaptions",
              "desktop",
              "fullscreen",
              "fodeviceselection",
              "hangup",
              "chat",
              "settings",
              "videoquality",
              "filmstrip",
              "tileview",
            ],
            SHOW_JITSI_WATERMARK: false,
            SHOW_BRAND_WATERMARK: false,
            SHOW_WATERMARK_FOR_GUESTS: false,
            DEFAULT_REMOTE_DISPLAY_NAME: userType === "customer" ? "Helper" : "Customer",
            DEFAULT_LOCAL_DISPLAY_NAME: "You",
            MOBILE_APP_PROMO: false,
            HIDE_INVITE_MORE_HEADER: true,
          },
        };

        // Create Jitsi instance using jitsi.riot.im (no moderator/lobby requirement)
        const api = new window.JitsiMeetExternalAPI("jitsi.riot.im", options);
        jitsiApiRef.current = api;

        // Handle events
        api.addEventListener("videoConferenceJoined", () => {
          console.log("✅ Video conference joined successfully!");
          setIsLoading(false);
        });

        api.addEventListener("videoConferenceLeft", () => {
          console.log("📞 Video conference left");
          if (onCallEnd) {
            onCallEnd();
          }
        });

        api.addEventListener("readyToClose", () => {
          console.log("🚪 Ready to close");
          if (onCallEnd) {
            onCallEnd();
          }
        });

        api.addEventListener("errorOccurred", (event) => {
          console.error("❌ Jitsi error:", event);
          // Don't set error state for lobby/members-only errors as they might resolve
          if (event.error && event.error.name !== "conference.connectionError.membersOnly") {
            setError("An error occurred during the call. Please try refreshing the page.");
          }
        });

        // Additional event for when the iframe is ready
        api.addEventListener("participantJoined", (participant) => {
          console.log("👤 Participant joined:", participant);
        });

        // Handle the case where prejoin page might appear despite config
        // Hide loading after a timeout if prejoin page is shown
        const timeout = setTimeout(() => {
          if (isLoading) {
            console.log("⏰ Timeout reached, hiding loading state");
            setIsLoading(false);
          }
        }, 3000);

        // Cleanup timeout
        return () => clearTimeout(timeout);

      } catch (err) {
        console.error("Failed to initialize Jitsi:", err);
        setError("Failed to load video call. Please refresh the page.");
        setIsLoading(false);
      }
    };

    initializeJitsi();

    // Cleanup
    return () => {
      if (jitsiApiRef.current) {
        jitsiApiRef.current.dispose();
        jitsiApiRef.current = null;
      }
    };
  }, [roomId, displayName, userType, onCallEnd]);

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900 text-white">
        <div className="text-center p-8">
          <h2 className="text-2xl font-bold mb-4">Call Error</h2>
          <p className="text-gray-300">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-gray-900">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center z-10 bg-gray-900">
          <div className="text-center text-white">
            <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" />
            <p className="text-lg">Connecting to video call...</p>
          </div>
        </div>
      )}
      <div ref={jitsiContainerRef} className="w-full h-full" />
    </div>
  );
}

