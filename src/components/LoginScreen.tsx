import React, { useState, useEffect } from "react";
import { useAuthStore } from "../store";
import CrestLogo from "./CrestLogo";
import { Key, ShieldAlert, CheckCircle, RefreshCw } from "lucide-react";

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const { simulatedInsertedKeyUserId, loginBegin, loginComplete } = useAuthStore();
  const [authStatus, setAuthStatus] = useState<"idle" | "waiting" | "verifying" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Track failed attempts and lock states locally to simulate device-level memory
  const [failedAttempts, setFailedAttempts] = useState<number>(0);
  const [cooldownTime, setCooldownTime] = useState<number>(0); // countdown in seconds
  const [accountLocked, setAccountLocked] = useState<boolean>(false);

  // Cooldown countdown timer effect
  useEffect(() => {
    if (cooldownTime > 0) {
      const timer = setInterval(() => {
        setCooldownTime((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [cooldownTime]);

  const handleAuthenticate = async () => {
    if (accountLocked) return;
    if (cooldownTime > 0) return;

    setErrorMessage(null);
    setAuthStatus("waiting");

    // Phase 1: Wait for 1.2 seconds to simulate the "Touch Key" physical interaction
    setTimeout(async () => {
      try {
        setAuthStatus("verifying");

        // If no security key is inserted (or simulator is cleared)
        if (!simulatedInsertedKeyUserId) {
          throw new Error("No hardware security key detected in terminal slot.");
        }

        const userId = simulatedInsertedKeyUserId;

        // Call begin challenge
        const beginRes = await loginBegin(userId);
        const { challenge, allowCredentials } = beginRes.data;

        // Phase 2: Send challenge completion with mock assertion matching the inserted key
        const completeRes = await loginComplete(userId, {
          challenge,
          credentialId: allowCredentials[0]?.id || "unknown",
          valid: true // Simulator always passes validation if key is matched
        });

        if (completeRes.success) {
          setAuthStatus("success");
          setFailedAttempts(0);
          setTimeout(() => {
            onLoginSuccess();
          }, 1000);
        } else {
          throw new Error("ERR_WEBAUTHN_FAILED");
        }
      } catch (err: any) {
        setAuthStatus("error");
        const nextFail = failedAttempts + 1;
        setFailedAttempts(nextFail);

        const errMsg = err.response?.data?.error?.message || err.message || "WebAuthn assertion verification failed";
        setErrorMessage(errMsg);

        // Fail-safe logic matching specs:
        if (nextFail >= 5) {
          setAccountLocked(true);
        } else if (nextFail >= 3) {
          setCooldownTime(900); // 15-minute cooldown (900 seconds)
        }
      }
    }, 1500);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[75vh] p-4">
      <div className="w-full max-w-md bg-[#0c1624] border border-slate-800 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
        {/* Crest Logo Top Center */}
        <div className="mb-6">
          <CrestLogo size="md" />
        </div>

        {/* Title */}
        <div className="text-center mb-6 border-t border-b border-slate-800/60 py-3">
          <h2 className="text-base font-sans tracking-wider text-white font-bold uppercase">
            Executive Command Portal
          </h2>
          <span className="text-[10px] tracking-wider text-gold font-mono block mt-0.5 uppercase">
            Secure Cryptographic Access
          </span>
        </div>

        {/* Cooldown or Locked UI */}
        {accountLocked ? (
          <div className="bg-danger/10 border border-danger/40 rounded-xl p-4 text-center mb-6">
            <ShieldAlert className="w-8 h-8 text-danger mx-auto mb-2" />
            <h3 className="text-danger font-mono font-bold uppercase text-xs">Account Locked</h3>
            <p className="text-[11px] text-slate-300 font-sans mt-2">
              Maximum authentication failures reached. This terminal has been locked down.<br />
              <strong>Contact System Administrator immediately.</strong>
            </p>
          </div>
        ) : cooldownTime > 0 ? (
          <div className="bg-warning/10 border border-warning/40 rounded-xl p-4 text-center mb-6">
            <ShieldAlert className="w-8 h-8 text-warning mx-auto mb-2" />
            <h3 className="text-warning font-mono font-bold uppercase text-xs">Cooldown Lockout</h3>
            <p className="text-[11px] text-slate-300 font-sans mt-1">
              Too many failed hardware assertions. Cooldown active.
            </p>
            <div className="text-xl font-mono text-warning font-bold mt-3">
              {Math.floor(cooldownTime / 60).toString().padStart(2, "0")}:
              {(cooldownTime % 60).toString().padStart(2, "0")}
            </div>
            <p className="text-[9px] text-slate-500 font-sans mt-2">
              Please wait 15 minutes or contact your department admin to unlock.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Action scanner visual representation */}
            <div className="flex flex-col items-center justify-center p-6 bg-[#07111e] rounded-xl border border-slate-800/80 relative">
              {authStatus === "idle" && (
                <div className="text-center space-y-2">
                  <Key className="w-8 h-8 text-slate-500 mx-auto" />
                  <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
                    No Key Detected
                  </span>
                </div>
              )}

              {authStatus === "waiting" && (
                <div className="text-center space-y-3">
                  <div className="w-10 h-10 border-2 border-gold/20 border-t-gold rounded-full animate-spin mx-auto"></div>
                  <span className="text-[11px] font-mono text-gold animate-pulse uppercase tracking-wider block">
                    Authenticate Token...
                  </span>
                  <span className="text-[10px] font-sans text-slate-400 block">
                    Challenge issued. Verify your identity on the hardware device.
                  </span>
                </div>
              )}

              {authStatus === "verifying" && (
                <div className="text-center space-y-2">
                  <RefreshCw className="w-8 h-8 text-gold mx-auto animate-spin" />
                  <span className="text-[11px] font-mono text-gold uppercase tracking-wider block">
                    Verifying Assertion...
                  </span>
                </div>
              )}

              {authStatus === "success" && (
                <div className="text-center space-y-2">
                  <CheckCircle className="w-8 h-8 text-green-500 mx-auto" />
                  <span className="text-[11px] font-mono text-green-500 uppercase tracking-wider block font-bold">
                    Access Authorized
                  </span>
                  <span className="text-[9px] font-sans text-slate-500">
                    Welcome back. Initializing session...
                  </span>
                </div>
              )}

              {authStatus === "error" && (
                <div className="text-center space-y-2">
                  <ShieldAlert className="w-8 h-8 text-red-500 mx-auto" />
                  <span className="text-[11px] font-mono text-red-500 uppercase tracking-wider block font-bold">
                    Assertion Failed
                  </span>
                  <span className="text-[10px] font-mono text-red-400/80 block max-w-xs">
                    {errorMessage || "ERR_WEBAUTHN_FAILED"}
                  </span>
                </div>
              )}
            </div>

            {/* Main Auth Button */}
            <button
              onClick={handleAuthenticate}
              disabled={authStatus === "waiting" || authStatus === "verifying" || authStatus === "success"}
              className="w-full bg-gold hover:bg-gold-light text-navy font-bold py-3 px-4 rounded-lg font-mono tracking-wider uppercase transition-all shadow-md shadow-gold/10 hover:shadow-gold/20 disabled:opacity-50 disabled:cursor-not-allowed text-xs relative"
            >
              Authenticate with Security Key
            </button>
            
            {/* Secure warning text */}
            <p className="text-[11px] text-slate-500 text-center font-sans leading-relaxed">
              No password required. Secure sign-in is powered by cryptographic keys. Use the <strong className="text-gold">Key Dock in the header</strong> to select your simulated officer token.
            </p>
          </div>
        )}

        {/* Failed attempts helper under lockout conditions */}
        {failedAttempts > 0 && failedAttempts < 3 && !accountLocked && (
          <div className="text-center mt-4">
            <span className="text-[10px] font-mono text-red-500 uppercase font-medium">
              Failed Assertions: {failedAttempts}/3 before cooldown
            </span>
          </div>
        )}
        {failedAttempts >= 3 && failedAttempts < 5 && !accountLocked && (
          <div className="text-center mt-4">
            <span className="text-[10px] font-mono text-red-500 uppercase font-bold animate-pulse">
              Failed Assertions: {failedAttempts}/5 before total lockout
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
