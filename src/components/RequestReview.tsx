import React, { useEffect, useState } from "react";
import { api, useAuthStore } from "../store";
import { ApprovalRequest } from "../types";
import { ShieldCheck, AlertCircle, Clock, Calendar, CheckSquare, XSquare, ChevronLeft, Eye, RefreshCw, Key, FileText } from "lucide-react";

interface RequestReviewProps {
  requestId: string;
  onBackToDashboard: () => void;
}

export default function RequestReview({ requestId, onBackToDashboard }: RequestReviewProps) {
  const { simulatedInsertedKeyUserId } = useAuthStore();
  const [request, setRequest] = useState<ApprovalRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form input suggestions
  const [chiefSuggestions, setChiefSuggestions] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // WebAuthn Assertion Modal State
  const [showAssertModal, setShowAssertModal] = useState(false);
  const [assertStatus, setAssertStatus] = useState<"idle" | "verifying" | "success" | "error">("idle");
  const [assertError, setAssertError] = useState("");

  // Document Viewer State
  const [documentUrl, setDocumentUrl] = useState<string | null>(null);
  const [viewLoading, setViewLoading] = useState(false);

  const fetchRequestDetail = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/requests/${requestId}`);
      if (res.data?.success) {
        setRequest(res.data.data);
        if (res.data.data.attachmentIds && res.data.data.attachmentIds.length > 0) {
          fetchViewUrl(res.data.data.attachmentIds[0]);
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || "Failed to retrieve requisition record.");
    } finally {
      setLoading(false);
    }
  };

  const fetchViewUrl = async (fileId: string) => {
    try {
      setViewLoading(true);
      const res = await api.get(`/vault/${fileId}/view`);
      if (res.data?.success) {
        setDocumentUrl(res.data.data.viewUrl);
      }
    } catch (err) {
      console.error("View URL retrieve failed:", err);
    } finally {
      setViewLoading(false);
    }
  };

  useEffect(() => {
    fetchRequestDetail();
  }, [requestId]);

  const handleAction = async (action: "hold" | "reject" | "defer") => {
    if (action !== "defer" && chiefSuggestions.length < 20) {
      setError("Strategic directives must contain at least 20 characters before activating Hold/Reject.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      let res;
      if (action === "hold") {
        res = await api.patch(`/requests/${requestId}/hold`, { chiefSuggestions });
      } else if (action === "reject") {
        res = await api.patch(`/requests/${requestId}/reject`, { chiefSuggestions });
      } else if (action === "defer") {
        const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        res = await api.patch(`/requests/${requestId}/defer`, { deferUntil: nextWeek });
      }

      if (res?.data?.success) {
        fetchRequestDetail();
        setChiefSuggestions("");
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || "Failed to process decision.");
    } finally {
      setSubmitting(false);
    }
  };

  const triggerApproveModal = () => {
    setAssertError("");
    setAssertStatus("idle");
    setShowAssertModal(true);
  };

  const handleApproveSignatureComplete = async () => {
    setAssertStatus("verifying");
    setAssertError("");

    setTimeout(async () => {
      try {
        if (simulatedInsertedKeyUserId !== "user-cos") {
          throw new Error("Mismatched security token. General Dahir Saed's hardware key is required to sign off on executive approvals.");
        }

        const beginRes = await api.post("/auth/login/begin", { userId: "user-cos" });
        const challenge = beginRes.data.data.challenge;

        const res = await api.patch(
          `/requests/${requestId}/approve`,
          {
            chiefSuggestions,
            webauthnAssertion: { challenge, credentialId: "cred-cos" }
          },
          {
            headers: {
              "X-MFA-Token": challenge
            }
          }
        );

        if (res.data?.success) {
          setAssertStatus("success");
          setTimeout(() => {
            setShowAssertModal(false);
            fetchRequestDetail();
            setChiefSuggestions("");
          }, 1500);
        }
      } catch (err: any) {
        setAssertStatus("error");
        setAssertError(err.response?.data?.error?.message || err.message || "Cryptographic signature verification failed.");
      }
    }, 1500);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-gold/20 border-t-gold rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="p-6 text-center text-rose-400 border border-rose-500/20 bg-rose-500/10 rounded-2xl font-sans">
        <AlertCircle className="w-8 h-8 mx-auto mb-2" />
        Record unretrievable. Row-Level Security blocked access or the requisition is invalid.
      </div>
    );
  }

  const isHoldRejectDisabled = chiefSuggestions.length < 20;

  return (
    <div className="space-y-6">
      {/* Header Navigation */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBackToDashboard}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-800 bg-[#0c1624] hover:bg-[#122035] text-slate-300 hover:text-white transition-all font-sans text-xs uppercase font-bold"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Queue
        </button>
        <span className="text-xs text-slate-400 font-sans">
          Requisition ID: <strong className="text-white font-mono font-normal">{request.requestId}</strong> • Status: <strong className="text-gold font-mono font-normal">{request.status}</strong>
        </span>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl text-rose-400 text-xs font-sans flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* Main Grid: Three-Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Request Details (4 cols) */}
        <div className="lg:col-span-4 bg-[#0c1624] border border-slate-800 rounded-2xl p-6 space-y-5 shadow h-[600px] overflow-y-auto">
          <div>
            <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block mb-1">Originating Director</span>
            <span className="text-sm font-sans font-bold text-white block">{request.sender?.rank} {request.sender?.name}</span>
            <span className="text-[10px] text-slate-400 uppercase font-mono block mt-0.5">{request.sender?.department} Directorate</span>
          </div>

          <div className="border-t border-slate-850 pt-4">
            <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block mb-1">Priority Rating</span>
            <span className={`inline-block px-2.5 py-0.5 rounded text-[9px] font-bold text-white uppercase ${
              request.priority === "CRITICAL" ? "bg-rose-600" : request.priority === "URGENT" ? "bg-amber-600" : "bg-sky-600"
            }`}>
              {request.priority}
            </span>
          </div>

          <div className="border-t border-slate-850 pt-4">
            <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block mb-1">Requisition Statement</span>
            <h1 className="text-base font-sans font-bold text-white tracking-tight leading-snug">{request.title}</h1>
            <span className="text-[10px] text-slate-500 font-sans block mt-1">Submitted: {new Date(request.createdAt).toLocaleString()}</span>
          </div>

          <div className="border-t border-slate-850 pt-4">
            <span className="text-[10px] text-gold font-mono uppercase tracking-wider block mb-1.5">Justification Narrative</span>
            <p className="text-xs font-sans text-slate-300 leading-relaxed bg-[#07111e] p-3.5 rounded-xl border border-slate-850 whitespace-pre-wrap max-h-[220px] overflow-y-auto">
              {request.description}
            </p>
          </div>
        </div>

        {/* Centre Panel: Sandboxed Document Viewer (5 cols) */}
        <div className="lg:col-span-5 bg-[#0c1624] border border-slate-800 rounded-2xl p-4 shadow h-[600px] flex flex-col">
          <div className="border-b border-slate-850 pb-2.5 mb-3 flex justify-between items-center">
            <span className="text-[10px] text-gold font-mono uppercase tracking-wider font-bold">Secure Vault Viewer</span>
            <span className="text-[9px] text-slate-500 font-mono uppercase bg-slate-900 px-2.5 py-0.5 rounded-lg border border-slate-850">READ-ONLY</span>
          </div>

          <div className="flex-1 bg-slate-950 rounded-xl border border-slate-900 relative overflow-hidden flex items-center justify-center">
            {viewLoading ? (
              <div className="text-center space-y-2">
                <RefreshCw className="w-6 h-6 text-gold mx-auto animate-spin" />
                <span className="text-[10px] text-slate-500 font-sans block">Decrypting secure file from MinIO storage...</span>
              </div>
            ) : documentUrl ? (
              <iframe
                src={documentUrl}
                className="w-full h-full border-0"
                title="Classified Document"
                sandbox="allow-scripts allow-same-origin"
              />
            ) : (
              <div className="text-center text-slate-500 font-sans text-xs p-6">
                No attachments uploaded for this requisition.
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Decision Action Panel (3 cols) */}
        <div className="lg:col-span-3 bg-[#0c1624] border border-slate-800 rounded-2xl p-6 space-y-4 shadow h-[600px] flex flex-col justify-between">
          <div className="space-y-4">
            <div className="border-b border-slate-850 pb-2">
              <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider font-bold block">Command Decisions</span>
              <p className="text-[9px] text-slate-500 font-sans mt-0.5">Approval actions require active security key signature</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block">
                Executive Directive Suggestions
              </label>
              <textarea
                rows={6}
                value={chiefSuggestions}
                onChange={(e) => setChiefSuggestions(e.target.value)}
                placeholder="Required for Hold/Reject (min 20 chars). Optional for approvals..."
                className="w-full bg-[#07111e] border border-slate-850 rounded-xl p-3 text-white font-sans focus:outline-none focus:border-gold/60 text-xs leading-relaxed placeholder-slate-600"
              />
              <span className="text-[10px] text-slate-500 font-sans block text-right">
                Characters: {chiefSuggestions.length} / 20 min
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-slate-850">
            {request.status !== "APPROVED" && request.status !== "REJECTED" ? (
              <>
                <button
                  onClick={triggerApproveModal}
                  className="w-full bg-gold hover:bg-gold-light text-navy font-bold py-3 rounded-lg font-mono tracking-wider uppercase transition-all text-[11px] shadow-md shadow-gold/15 flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Approve Requisition
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleAction("hold")}
                    disabled={isHoldRejectDisabled}
                    className="py-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-amber-950 hover:text-amber-400 transition-all text-[10px] uppercase tracking-wider font-sans font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Comments must be min 20 chars"
                  >
                    Hold
                  </button>
                  <button
                    onClick={() => handleAction("reject")}
                    disabled={isHoldRejectDisabled}
                    className="py-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-rose-950 hover:text-rose-400 transition-all text-[10px] uppercase tracking-wider font-sans font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Comments must be min 20 chars"
                  >
                    Reject
                  </button>
                </div>
                <button
                  onClick={() => handleAction("defer")}
                  className="w-full py-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-sky-950 hover:text-sky-400 transition-all text-[10px] font-sans font-bold uppercase tracking-wider block text-center"
                >
                  Defer (+7 days)
                </button>
              </>
            ) : (
              <div className="text-center p-4 bg-slate-900 border border-slate-800 rounded-xl font-sans text-xs text-slate-400">
                Decision Permanently Finalized.<br />
                <span className="text-gold font-bold uppercase mt-1 inline-block text-[11px] font-mono">
                  STATUS: {request.status}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Audit Timeline */}
      <div className="bg-[#0c1624] border border-slate-800 rounded-2xl overflow-hidden shadow">
        <div className="border-b border-slate-800 bg-[#08101a] p-4">
          <h4 className="font-sans text-xs text-slate-300 uppercase font-bold tracking-wide">
            Historic Requisition Audit Timeline Trail
          </h4>
        </div>
        <div className="p-5 bg-[#0c1624]">
          <div className="space-y-4 relative before:absolute before:top-2 before:bottom-2 before:left-3 before:w-0.5 before:bg-slate-800">
            {request.auditTrail.map((log, index) => (
              <div key={index} className="flex gap-4 items-start relative pl-8 py-0.5">
                <div className="absolute left-1.5 w-3.5 h-3.5 rounded-full border border-slate-700 bg-[#0c1624] flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-gold rounded-full"></div>
                </div>
                <div>
                  <span className="font-bold text-white text-xs uppercase block">{log.action}</span>
                  <span className="text-[11px] text-slate-400 block mt-0.5">By {log.actor.rank} {log.actor.name} ({log.actor.role})</span>
                  <span className="text-[10px] text-slate-500 font-mono block mt-0.5">{new Date(log.at).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FIDO2 WebAuthn Signature Re-assertion Modal */}
      {showAssertModal && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c1624] border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative text-center">
            <div className="space-y-4">
              <Key className="w-12 h-12 text-gold mx-auto" />
              <div>
                <h3 className="text-white font-sans font-bold uppercase tracking-wider text-sm">Hardware Token Authorization</h3>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">FIDO2 SECURE CHALLENGE-RESPONSE PROTOCOL</p>
              </div>

              <div className="bg-[#07111e] p-3.5 border border-slate-850 rounded-xl text-left">
                <span className="text-[10px] text-slate-500 uppercase block mb-1">Target Requisition Action</span>
                <span className="text-white font-bold block text-xs font-sans mb-1">{request.title}</span>
                <span className="text-[10px] text-gold uppercase block mt-1">Action: CRYPTOGRAPHIC SIGN-OFF APPROVAL</span>
              </div>

              {assertStatus === "idle" && (
                <div className="space-y-4">
                  <p className="text-[11px] font-sans text-slate-300 leading-relaxed">
                    Ensure General Dahir Saed's cryptographic security token is selected in the <strong className="text-gold">Key Dock in the top header</strong>, then confirm to authorize approval.
                  </p>
                  <div className="flex gap-2 justify-end pt-2">
                    <button
                      onClick={() => setShowAssertModal(false)}
                      className="px-4 py-2 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all font-bold uppercase tracking-wider text-[10px]"
                    >
                      Abort Action
                    </button>
                    <button
                      onClick={handleApproveSignatureComplete}
                      className="px-4 py-2 rounded-lg bg-gold hover:bg-gold-light text-navy font-bold uppercase tracking-wider text-[10px]"
                    >
                      Sign & Authorize
                    </button>
                  </div>
                </div>
              )}

              {assertStatus === "verifying" && (
                <div className="space-y-2 py-4">
                  <RefreshCw className="w-8 h-8 text-gold mx-auto animate-spin" />
                  <span className="text-gold uppercase tracking-wider block font-bold text-xs animate-pulse">Exchanging WebAuthn Handshake...</span>
                </div>
              )}

              {assertStatus === "success" && (
                <div className="space-y-2 py-4 text-green-500">
                  <ShieldCheck className="w-10 h-10 mx-auto" />
                  <span className="uppercase tracking-wider block font-bold text-xs">Signature Verified</span>
                  <p className="text-[11px] font-sans text-slate-400">Requisition approved. SHA-256 block hash bound to Ledger.</p>
                </div>
              )}

              {assertStatus === "error" && (
                <div className="space-y-4 py-2">
                  <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3.5 text-rose-400 text-xs leading-relaxed text-left flex gap-2 items-start">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{assertError}</span>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setShowAssertModal(false)}
                      className="px-4 py-2 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all font-bold uppercase tracking-wider text-[10px]"
                    >
                      Close
                    </button>
                    <button
                      onClick={handleApproveSignatureComplete}
                      className="px-4 py-2 rounded-lg bg-gold text-navy font-bold uppercase tracking-wider text-[10px]"
                    >
                      Retry Signature
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
