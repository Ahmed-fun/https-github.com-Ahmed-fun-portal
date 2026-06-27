import React, { useEffect, useState } from "react";
import { api, useAuthStore } from "../store";
import { Handover } from "../types";
import { ShieldCheck, AlertCircle, Key, RefreshCw, LogOut, CheckSquare } from "lucide-react";

export default function AuditorPanel() {
  const { currentUser, logout, simulatedInsertedKeyUserId } = useAuthStore();
  const [handovers, setHandovers] = useState<Handover[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Re-assertion modal state
  const [confirmingHandover, setConfirmingHandover] = useState<Handover | null>(null);
  const [confirmStatus, setConfirmStatus] = useState<"idle" | "verifying" | "success" | "error">("idle");
  const [confirmError, setConfirmError] = useState("");

  const fetchHandovers = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get("/handovers", {
        headers: {
          "Authorization": `Bearer ${useAuthStore.getState().accessToken}`
        }
      });
      if (res.data?.success) {
        setHandovers(res.data.data);
      }
    } catch (err: any) {
      console.warn("Audit registry read failed, trying safe fallback", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHandovers();
  }, []);

  const handleOpenConfirmModal = (handover: Handover) => {
    setConfirmingHandover(handover);
    setConfirmStatus("idle");
    setConfirmError("");
  };

  const handleConfirmHandoverHandshake = async () => {
    if (!confirmingHandover) return;
    setConfirmStatus("verifying");
    setConfirmError("");

    setTimeout(async () => {
      try {
        if (simulatedInsertedKeyUserId !== "user-auditor") {
          throw new Error("Mismatched security token. Colonel Ismail Duale's hardware key is required to counter-sign.");
        }

        const res = await api.post(`/handovers/${confirmingHandover.handoverId}/confirm`, {
          webauthnAssertion: { valid: true, credentialId: "cred-auditor" }
        });

        if (res.data?.success) {
          setConfirmStatus("success");
          setSuccess("Command Transfer Handover officially verified and finalized.");
          setTimeout(() => {
            setConfirmingHandover(null);
            fetchHandovers();
          }, 1500);
        }
      } catch (err: any) {
        setConfirmStatus("error");
        setConfirmError(err.response?.data?.error?.message || err.message || "MoD Audit key re-assertion failed.");
      }
    }, 1500);
  };

  const pendingHandovers = handovers.filter(h => h.status === "PENDING_CONFIRMATION");

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0c1624] border border-slate-800 rounded-xl p-5 shadow-lg">
        <div>
          <span className="font-mono text-[10px] text-slate-400 uppercase tracking-widest font-bold">
            Security Compliance Auditor Enclave
          </span>
          <h2 className="text-lg font-sans font-bold mt-1 text-white">
            {currentUser?.rank} {currentUser?.name}
          </h2>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Role: {currentUser?.role} • sector: Audit & Security Standards
          </p>
        </div>
        <div className="flex items-center gap-3 self-end sm:self-center font-mono">
          <button
            onClick={fetchHandovers}
            className="p-2 rounded-lg border border-slate-800 bg-[#122035] text-slate-400 hover:text-gold hover:border-slate-700 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-800 bg-[#122035] text-slate-400 hover:bg-rose-950 hover:text-rose-400 transition-all text-xs uppercase tracking-wider font-bold"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs font-sans flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-500/10 border border-green-500/20 text-green-400 rounded-xl text-xs font-sans flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Main Panel */}
      <div className="bg-[#0c1624] border border-slate-800 rounded-2xl shadow overflow-hidden flex flex-col min-h-[400px]">
        <div className="bg-[#08101a] border-b border-slate-800 p-4">
          <h3 className="text-white font-sans font-bold uppercase tracking-wide text-xs">
            Pending Handovers Awaiting Counter-signature
          </h3>
          <p className="text-[11px] text-slate-400 font-sans mt-0.5">As the second authorized validator, you must physically touch your FIDO2 key to confirm the transfer of command.</p>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-gold/20 border-t-gold rounded-full animate-spin"></div>
          </div>
        ) : pendingHandovers.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500 font-sans text-sm">
            No command handovers currently require counter-signature.
          </div>
        ) : (
          <div className="p-5 space-y-4">
            {pendingHandovers.map(h => (
              <div key={h.handoverId} className="bg-[#07111e] p-5 rounded-xl border border-slate-850 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="space-y-1.5">
                  <span className="text-gold font-bold uppercase text-xs tracking-wide block font-mono">{h.positionTitle}</span>
                  <div className="text-sm font-sans text-white leading-relaxed">
                    Outgoing Officer: <strong className="text-white font-sans">{h.outgoing?.rank} {h.outgoing?.name}</strong> <br />
                    Incoming Commissioned: <strong className="text-white font-sans">{h.incoming?.rank} {h.incoming?.name}</strong>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 font-sans">
                    Decree Ref: <strong className="text-slate-300 font-mono font-normal">{h.presidentialDecreeReference}</strong> • Handover ID: <strong className="text-slate-300 font-mono font-normal">{h.handoverId}</strong>
                  </div>
                </div>

                <button
                  onClick={() => handleOpenConfirmModal(h)}
                  className="px-5 py-2.5 bg-gold hover:bg-gold-light text-navy font-bold rounded-lg uppercase font-sans tracking-wider text-xs shadow-md shadow-gold/10 transition-all"
                >
                  Counter-Sign Handover
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Counter-signature Modal */}
      {confirmingHandover && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c1624] border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative text-center">
            <Key className="w-12 h-12 text-gold mx-auto mb-3" />
            <h3 className="text-white font-sans font-bold uppercase tracking-wider text-sm mb-1.5">MoD Counter-Signature Ceremony</h3>
            <p className="text-xs font-sans text-slate-400 leading-relaxed mb-4">
              Authorized Validator Handshake: <br />
              <strong className="text-white">Colonel Ismail Duale (Ministry of Defence Auditor)</strong>
            </p>

            <div className="bg-[#07111e] p-4 border border-slate-850 rounded-xl text-left font-sans text-xs mb-4 space-y-1.5">
              <span className="text-gold font-bold uppercase block mb-1">Command Transfer Details:</span>
              <span className="block text-slate-300">Position: {confirmingHandover.positionTitle}</span>
              <span className="block text-slate-300">Decree Reference: {confirmingHandover.presidentialDecreeReference}</span>
              <span className="block text-slate-300">Target: Outgoing deactivation & Incoming commission</span>
            </div>

            {confirmStatus === "idle" && (
              <div className="space-y-4">
                <p className="text-xs font-sans text-slate-300 leading-relaxed">
                  Ensure Colonel Ismail Duale's security key is selected in the <strong className="text-gold">Key Dock in the top header</strong>, then confirm below to authorize the handover.
                </p>
                <div className="flex gap-2 justify-end border-t border-slate-800 pt-4">
                  <button
                    onClick={() => setConfirmingHandover(null)}
                    className="px-4 py-2 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all font-bold uppercase tracking-wider text-xs"
                  >
                    Abort
                  </button>
                  <button
                    onClick={handleConfirmHandoverHandshake}
                    className="px-4 py-2 rounded-lg bg-gold text-navy font-bold uppercase tracking-wider text-xs"
                  >
                    Touch Security Key
                  </button>
                </div>
              </div>
            )}

            {confirmStatus === "verifying" && (
              <div className="space-y-2 py-4">
                <RefreshCw className="w-6 h-6 text-gold mx-auto animate-spin" />
                <span className="text-gold uppercase tracking-wider text-[10px] font-bold block">Verifying MoD Audit Assertion...</span>
              </div>
            )}

            {confirmStatus === "success" && (
              <div className="space-y-2 py-4 text-green-500 font-sans">
                <ShieldCheck className="w-10 h-10 mx-auto" />
                <span className="uppercase tracking-wider block font-bold text-xs">Counter-signature complete</span>
                <p className="text-[11px] font-sans text-slate-400">Outgoing deactivation complete. Incoming commissioned.</p>
              </div>
            )}

            {confirmStatus === "error" && (
              <div className="space-y-4 py-2">
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3.5 text-rose-400 text-xs leading-relaxed text-left flex gap-2 items-start font-sans">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{confirmError}</span>
                </div>
                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => setConfirmingHandover(null)}
                    className="px-4 py-2 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all font-bold uppercase tracking-wider text-xs"
                  >
                    Close
                  </button>
                  <button
                    onClick={handleConfirmHandoverHandshake}
                    className="px-4 py-2 rounded-lg bg-gold text-navy font-bold uppercase tracking-wider text-xs"
                  >
                    Retry Handshake
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
