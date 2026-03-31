import { useCallback, useEffect, useRef, useState } from "react";
import { loginOrRegisterWithGoogle, resolveGoogleAccount } from "@/api/authApi";

const GOOGLE_SCRIPT_ID = "google-identity-service";
const GOOGLE_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

export const useGoogleIdentity = ({ role, onSuccess, onNewUser, mode = "auto" }) => {
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const buttonRef = useRef(null);
  const initializedRef = useRef(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const handleCredential = useCallback(
    async (credential) => {
      if (!credential) return;
      setIsLoading(true);
      setError("");
      try {
        if (mode === "resolve") {
          const resolution = await resolveGoogleAccount({ idToken: credential, role });

          if (resolution?.exists) {
            const data = await loginOrRegisterWithGoogle({ idToken: credential, role });
            if (onSuccess) {
              await onSuccess(data);
            }
          } else if (onNewUser) {
            await onNewUser({
              googleProfile: resolution?.googleProfile,
              idToken: credential,
            });
          } else {
            setError("No account found for this Google email. Please sign up first.");
          }
        } else {
          const data = await loginOrRegisterWithGoogle({ idToken: credential, role });
          if (onSuccess) {
            await onSuccess(data);
          }
        }
      } catch (err) {
        setError(err?.message || "Google sign-in failed. Please try another method.");
      } finally {
        setIsLoading(false);
      }
    },
    [mode, onNewUser, onSuccess, role]
  );

  const renderButton = useCallback(() => {
    if (initializedRef.current || !buttonRef.current) return;
    if (!window.google?.accounts?.id) return;

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => handleCredential(response?.credential),
      ux_mode: "popup",
      auto_select: false,
    });

    window.google.accounts.id.renderButton(buttonRef.current, {
      theme: "outline",
      size: "large",
      shape: "pill",
      width: 320,
      text: "continue_with",
    });
    initializedRef.current = true;
  }, [clientId, handleCredential]);

  useEffect(() => {
    if (!clientId) {
      setError("Google sign-in is not configured.");
      return;
    }

    if (window.google?.accounts?.id) {
      renderButton();
      return;
    }

    let script = document.getElementById(GOOGLE_SCRIPT_ID);
    if (!script) {
      script = document.createElement("script");
      script.src = GOOGLE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.id = GOOGLE_SCRIPT_ID;
      script.onload = renderButton;
      document.head.appendChild(script);
    } else {
      script.onload = renderButton;
    }
  }, [clientId, renderButton]);

  return { buttonRef, error, setError, isLoading };
};

