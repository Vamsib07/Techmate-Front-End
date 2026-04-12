import React, { useEffect, useRef, useState } from "react";
import { Loader2, Mic, MicOff, Video, VideoOff, PhoneOff, Monitor, MonitorOff } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Agora Video Call Component
 * - Uses Agora RTC SDK for video calls
 * - Supports audio/video toggle, screen sharing
 * - One-to-one video call between customer and helper
 */

// Agora RTC SDK will be loaded dynamically
let AgoraRTC = null;

export default function AgoraVideoCall({
  appId,
  channelName,
  token,
  uid,
  displayName,
  userType,
  onCallEnd,
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [remoteUsers, setRemoteUsers] = useState([]);

  const clientRef = useRef(null);
  const localAudioTrackRef = useRef(null);
  const localVideoTrackRef = useRef(null);
  const screenTrackRef = useRef(null);
  const localVideoContainerRef = useRef(null);
  const remoteVideoContainerRef = useRef(null);

  // Load Agora SDK dynamically
  const loadAgoraSDK = () => {
    return new Promise((resolve, reject) => {
      if (AgoraRTC) {
        resolve(AgoraRTC);
        return;
      }

      // Check if already loaded
      if (window.AgoraRTC) {
        AgoraRTC = window.AgoraRTC;
        resolve(AgoraRTC);
        return;
      }

      const script = document.createElement("script");
      script.src = "https://download.agora.io/sdk/release/AgoraRTC_N-4.20.0.js";
      script.async = true;
      script.onload = () => {
        AgoraRTC = window.AgoraRTC;
        resolve(AgoraRTC);
      };
      script.onerror = () => reject(new Error("Failed to load Agora SDK"));
      document.body.appendChild(script);
    });
  };

  useEffect(() => {
    let mounted = true;

    const initializeAgora = async () => {
      try {
        // Load SDK
        await loadAgoraSDK();

        if (!mounted) return;

        // Validate required props
        if (!appId || !channelName) {
          throw new Error("Missing Agora configuration (appId or channelName)");
        }

        console.log("🔗 Initializing Agora with:", {
          appId,
          channelName,
          uid,
          tokenReceived: !!token,
          tokenLength: token?.length,
          tokenPreview: token?.substring(0, 30) + '...'
        });

        // Create Agora client
        const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
        clientRef.current = client;

        // Set up event handlers
        client.on("user-published", async (user, mediaType) => {
          console.log("👤 Remote user published:", user.uid, mediaType);
          await client.subscribe(user, mediaType);

          if (mediaType === "video") {
            setRemoteUsers((prev) => {
              const exists = prev.find((u) => u.uid === user.uid);
              if (exists) return prev;
              return [...prev, user];
            });

            // Play remote video after a short delay to ensure container is ready
            setTimeout(() => {
              if (remoteVideoContainerRef.current) {
                user.videoTrack?.play(remoteVideoContainerRef.current);
              }
            }, 100);
          }

          if (mediaType === "audio") {
            user.audioTrack?.play();
          }
        });

        client.on("user-unpublished", (user, mediaType) => {
          console.log("👤 Remote user unpublished:", user.uid, mediaType);
          if (mediaType === "video") {
            setRemoteUsers((prev) => prev.filter((u) => u.uid !== user.uid));
          }
        });

        client.on("user-left", (user) => {
          console.log("👋 Remote user left:", user.uid);
          setRemoteUsers((prev) => prev.filter((u) => u.uid !== user.uid));
        });

        // Join channel
        const joinUid = await client.join(appId, channelName, token || null, uid || null);
        console.log("✅ Joined channel with UID:", joinUid);

        // Create local tracks
        const [audioTrack, videoTrack] = await AgoraRTC.createMicrophoneAndCameraTracks();
        localAudioTrackRef.current = audioTrack;
        localVideoTrackRef.current = videoTrack;

        // Play local video
        if (localVideoContainerRef.current) {
          videoTrack.play(localVideoContainerRef.current);
        }

        // Publish tracks
        await client.publish([audioTrack, videoTrack]);
        console.log("📤 Published local tracks");

        setIsLoading(false);
      } catch (err) {
        console.error("❌ Agora initialization error:", err);
        if (mounted) {
          setError(err.message || "Failed to connect to video call");
          setIsLoading(false);
        }
      }
    };

    initializeAgora();

    // If the user closes the tab/popup without clicking hang-up, make sure
    // we still release the camera/mic.
    const handleBeforeUnload = () => {
      // Synchronous best-effort release — stop/close tracks without awaiting
      // anything so the browser actually runs this before unload.
      try { localAudioTrackRef.current?.stop(); } catch {}
      try { localAudioTrackRef.current?.close(); } catch {}
      try { localVideoTrackRef.current?.stop(); } catch {}
      try { localVideoTrackRef.current?.close(); } catch {}
      try { screenTrackRef.current?.stop(); } catch {}
      try { screenTrackRef.current?.close(); } catch {}
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handleBeforeUnload);

    // Cleanup
    return () => {
      mounted = false;
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handleBeforeUnload);
      cleanup();
    };
  }, [appId, channelName, token, uid]);

  const cleanup = async () => {
    try {
      // Unpublish local tracks first so other participants see us leave,
      // then stop + close so the OS releases the camera/mic hardware.
      const tracksToUnpublish = [
        localAudioTrackRef.current,
        localVideoTrackRef.current,
        screenTrackRef.current,
      ].filter(Boolean);

      if (clientRef.current && tracksToUnpublish.length > 0) {
        try {
          await clientRef.current.unpublish(tracksToUnpublish);
        } catch (unpubErr) {
          console.warn("Unpublish during cleanup failed:", unpubErr);
        }
      }

      // Stop and close local tracks (releases camera/mic hardware)
      if (localAudioTrackRef.current) {
        try { localAudioTrackRef.current.setEnabled(false); } catch {}
        try { localAudioTrackRef.current.stop(); } catch {}
        try { localAudioTrackRef.current.close(); } catch {}
        localAudioTrackRef.current = null;
      }
      if (localVideoTrackRef.current) {
        try { localVideoTrackRef.current.setEnabled(false); } catch {}
        try { localVideoTrackRef.current.stop(); } catch {}
        try { localVideoTrackRef.current.close(); } catch {}
        localVideoTrackRef.current = null;
      }
      if (screenTrackRef.current) {
        try { screenTrackRef.current.stop(); } catch {}
        try { screenTrackRef.current.close(); } catch {}
        screenTrackRef.current = null;
      }

      // Leave channel
      if (clientRef.current) {
        try {
          await clientRef.current.leave();
        } catch (leaveErr) {
          console.warn("Leave channel during cleanup failed:", leaveErr);
        }
        clientRef.current.removeAllListeners?.();
        clientRef.current = null;
      }
    } catch (err) {
      console.error("Cleanup error:", err);
    }
  };

  const toggleAudio = async () => {
    if (localAudioTrackRef.current) {
      await localAudioTrackRef.current.setEnabled(!isAudioEnabled);
      setIsAudioEnabled(!isAudioEnabled);
    }
  };

  const toggleVideo = async () => {
    if (localVideoTrackRef.current) {
      await localVideoTrackRef.current.setEnabled(!isVideoEnabled);
      setIsVideoEnabled(!isVideoEnabled);
    }
  };

  const toggleScreenShare = async () => {
    try {
      if (isScreenSharing) {
        // Stop screen sharing
        if (screenTrackRef.current) {
          await clientRef.current?.unpublish(screenTrackRef.current);
          screenTrackRef.current.stop();
          screenTrackRef.current.close();
          screenTrackRef.current = null;
        }

        // Re-publish camera
        if (localVideoTrackRef.current && clientRef.current) {
          await clientRef.current.publish(localVideoTrackRef.current);
          if (localVideoContainerRef.current) {
            localVideoTrackRef.current.play(localVideoContainerRef.current);
          }
        }
        setIsScreenSharing(false);
      } else {
        // Start screen sharing
        const screenTrack = await AgoraRTC.createScreenVideoTrack();
        screenTrackRef.current = screenTrack;

        // Unpublish camera and publish screen
        if (localVideoTrackRef.current && clientRef.current) {
          await clientRef.current.unpublish(localVideoTrackRef.current);
        }
        await clientRef.current?.publish(screenTrack);

        // Play screen share in local container
        if (localVideoContainerRef.current) {
          screenTrack.play(localVideoContainerRef.current);
        }

        // Handle screen share stop (user clicks browser's stop button)
        screenTrack.on("track-ended", async () => {
          await toggleScreenShare();
        });

        setIsScreenSharing(true);
      }
    } catch (err) {
      console.error("Screen share error:", err);
      // User cancelled or error
    }
  };

  const endCall = async () => {
    await cleanup();
    if (onCallEnd) {
      onCallEnd();
    }
  };

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900 text-white">
        <div className="text-center p-8">
          <h2 className="text-2xl font-bold mb-4">Connection Error</h2>
          <p className="text-gray-300 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()} variant="outline">
            Refresh Page
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-gray-900 flex flex-col">
      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center z-20 bg-gray-900">
          <div className="text-center text-white">
            <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" />
            <p className="text-lg">Connecting to video call...</p>
            <p className="text-sm text-gray-400 mt-2">Channel: {channelName}</p>
          </div>
        </div>
      )}

      {/* Video container */}
      <div className="flex-1 flex relative">
        {/* Remote video (large) */}
        <div
          ref={remoteVideoContainerRef}
          className="flex-1 bg-gray-800 flex items-center justify-center"
        >
          {remoteUsers.length === 0 && !isLoading && (
            <div className="text-center text-gray-400">
              <p className="text-lg">Waiting for {userType === "customer" ? "helper" : "customer"} to join...</p>
            </div>
          )}
        </div>

        {/* Local video (small, picture-in-picture) */}
        <div
          ref={localVideoContainerRef}
          className="absolute bottom-24 right-4 w-48 h-36 bg-gray-700 rounded-lg overflow-hidden border-2 border-gray-600 shadow-lg"
        />
      </div>

      {/* Controls */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center gap-3 bg-gray-800/90 backdrop-blur px-6 py-3 rounded-full">
        {/* Mic toggle */}
        <Button
          onClick={toggleAudio}
          variant={isAudioEnabled ? "secondary" : "destructive"}
          size="icon"
          className="rounded-full w-12 h-12"
          title={isAudioEnabled ? "Mute" : "Unmute"}
        >
          {isAudioEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </Button>

        {/* Video toggle */}
        <Button
          onClick={toggleVideo}
          variant={isVideoEnabled ? "secondary" : "destructive"}
          size="icon"
          className="rounded-full w-12 h-12"
          title={isVideoEnabled ? "Turn off camera" : "Turn on camera"}
        >
          {isVideoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </Button>

        {/* Screen share toggle */}
        <Button
          onClick={toggleScreenShare}
          variant={isScreenSharing ? "default" : "secondary"}
          size="icon"
          className="rounded-full w-12 h-12"
          title={isScreenSharing ? "Stop sharing" : "Share screen"}
        >
          {isScreenSharing ? <MonitorOff className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
        </Button>

        {/* End call */}
        <Button
          onClick={endCall}
          variant="destructive"
          size="icon"
          className="rounded-full w-12 h-12"
          title="End call"
        >
          <PhoneOff className="w-5 h-5" />
        </Button>
      </div>

      {/* User info */}
      <div className="absolute top-4 left-4 bg-gray-800/80 backdrop-blur px-4 py-2 rounded-lg text-white text-sm">
        <p className="font-medium">{displayName || "You"}</p>
        <p className="text-gray-400 text-xs">{userType === "customer" ? "Customer" : "Helper"}</p>
      </div>
    </div>
  );
}
