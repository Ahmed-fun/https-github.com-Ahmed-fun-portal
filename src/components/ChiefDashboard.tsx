import React, { useEffect, useState } from "react";
import { useAuthStore, api } from "../store";
import { ApprovalRequest } from "../types";
import { FileText, Clock, AlertTriangle, CheckSquare, ChevronRight, LogOut, RefreshCw, Calendar, Eye } from "lucide-react";

interface ChiefDashboardProps {
  onSelectRequest: (requestId: string) => void;
}

export default function ChiefDashboard({ onSelectRequest }: ChiefDashboardProps) {
  const { currentUser, logout } = useAuthStore();
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [pollingActive, setPollingActive] = useState(false);
  const [isDeferredOpen, setIsDeferredOpen] = useState(false);

  // Modal actions states
  const [activeModal, setActiveModal] = useState<{ type: "hold" | "defer" | null; request: ApprovalRequest | null }>({
    type: null,
    request: null
  });
  const [modalInput, setModalInput] = useState("");
  const [modalError, setModalError] = useState("");

  const fetchRequests = async () => {
    try {
      setPollingActive(true);
      const res = await api.get("/requests");
      if (res.data?.success) {
        setRequests(res.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch requests in Chief dashboard:", err);
    } finally {
      setLoading(false);
      setTimeout(() => setPollingActive(false), 500);
    }
  };

  // Initial fetch and 60 seconds polling
  useEffect(() => {
    fetchRequests();
    const interval = setInterval(() => {
      fetchRequests();
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // Compute Metrics
  const activeRequests = requests.filter(r => r.status !== "APPROVED" && r.status !== "REJECTED" && r.status !== "DEFERRED");
  const totalPending = activeRequests.filter(r => r.status === "PENDING_REVIEW").length;
  const urgentPending = activeRequests.filter(r => r.status === "PENDING_REVIEW" && (r.priority === "URGENT" || r.priority === "CRITICAL")).length;
  const onHoldCount = requests.filter(r => r.status === "ON_HOLD").length;
  const approvedThisWeek = requests.filter(r => r.status === "APPROVED").length;

  // Filter and sort primary priority queue
  const priorityOrder = { CRITICAL: 3, URGENT: 2, ROUTINE: 1 };
  const queueRequests = activeRequests
    .filter(r => r.status === "PENDING_REVIEW" || r.status === "ON_HOLD")
    .sort((a, b) => {
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

  const deferredRequests = requests.filter(r => r.status === "DEFERRED");

  const calculateAge = (dateStr: string): string => {
    const hours = Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60));
    if (hours < 1) return "< 1 hr";
    if (hours === 1) return "1 hr";
    return `${hours} hrs`;
  };

  const handleHoldAction = async () => {
    if (!activeModal.request) return;
    if (modalInput.length < 20) {
      setModalError("Command standard requires hold reasoning of at least 20 characters.");
      return;
    }

    try {
      const res = await api.patch(`/requests/${activeModal.request.requestId}/hold`, {
        chiefSuggestions: modalInput
      });
      if (res.data?.success) {
        fetchRequests();
        closeModal();
      }
    } catch (err: any) {
      setModalError(err.response?.data?.error?.message || "Failed to place on hold.");
    }
  };

  const handleDeferAction = async () => {
    if (!activeModal.request) return;
    try {
      const res = await api.patch(`/requests/${activeModal.request.requestId}/defer`, {
        deferUntil: modalInput || undefined
      });
      if (res.data?.success) {
        fetchRequests();
        closeModal();
      }
    } catch (err: any) {
      setModalError(err.response?.data?.error?.message || "Failed to defer.");
    }
  };

  const handleRecallDeferred = async (requestId: string) => {
    try {
      const res = await api.patch(`/requests/${requestId}/hold`, {
        chiefSuggestions: "Recalled from the deferred queue for immediate review."
      });
      if (res.data?.success) {
        fetchRequests();
      }
    } catch (err) {
      console.error("Recall error:", err);
    }
  };

  const openModal = (type: "hold" | "defer", req: ApprovalRequest) => {
    setActiveModal({ type, request: req });
    setModalInput(type === "defer" ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().substring(0, 16) : "");
    setModalError("");
  };

  const closeModal = () => {
    setActiveModal({ type: null, request: null });
    setModalInput("");
    setModalError("");
  };

  if (loading && requests.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-gold/20 border-t-gold rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Officer Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0c1624] border border-slate-800 rounded-xl p-5 shadow-lg">
        <div>
          <span className="font-mono text-[10px] text-slate-400 uppercase tracking-widest font-bold">
            Executive Command Console Active
          </span>
          <h2 className="text-lg font-sans font-bold mt-1 text-white">
            {currentUser?.rank} {currentUser?.name}
          </h2>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Role: {currentUser?.role} • sector: {currentUser?.department}
          </p>
        </div>
        <div className="flex items-center gap-3 self-end sm:self-center font-mono text-xs">
          <button
            onClick={fetchRequests}
            className={`p-2 rounded-lg border border-slate-800 bg-[#122035] text-slate-400 hover:text-gold hover:border-slate-700 transition-all ${pollingActive ? "animate-spin" : ""}`}
            title="Refresh Ledger"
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

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-[#0c1624] border border-slate-800 rounded-xl p-5 shadow flex items-center gap-4">
          <div className="bg-blue-500/10 p-3 rounded-lg">
            <FileText className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-mono">Total Pending</span>
            <span className="text-xl font-mono font-bold text-white">{totalPending}</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-[#0c1624] border border-slate-800 rounded-xl p-5 shadow flex items-center gap-4">
          <div className="bg-rose-500/10 p-3 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-mono">Urgent/Critical</span>
            <span className="text-xl font-mono font-bold text-rose-400">{urgentPending}</span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-[#0c1624] border border-slate-800 rounded-xl p-5 shadow flex items-center gap-4">
          <div className="bg-amber-500/10 p-3 rounded-lg">
            <Clock className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-mono">On Hold</span>
            <span className="text-xl font-mono font-bold text-amber-400">{onHoldCount}</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-[#0c1624] border border-slate-800 rounded-xl p-5 shadow flex items-center gap-4">
          <div className="bg-green-500/10 p-3 rounded-lg">
            <CheckSquare className="w-5 h-5 text-green-400" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-mono">Approved</span>
            <span className="text-xl font-mono font-bold text-green-400">{approvedThisWeek}</span>
          </div>
        </div>
      </div>

      {/* Primary Priority Queue */}
      <div className="bg-[#0c1624] border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <div className="border-b border-slate-800 bg-[#08101a] p-4 flex justify-between items-center">
          <h3 className="font-sans text-xs uppercase font-bold text-white tracking-wide">
            Priority Action Queue
          </h3>
          <span className="text-[9px] text-slate-400 font-mono bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-750">
            AUTO-SORTED: PRIORITY & TIMELINE
          </span>
        </div>

        {queueRequests.length === 0 ? (
          <div className="p-12 text-center text-slate-500 font-sans text-sm">
            All active approval requisitions have been actioned. No pending requests.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#08101a] text-[10px] uppercase font-mono tracking-wider text-slate-400">
                  <th className="py-3 px-4 font-bold">Priority</th>
                  <th className="py-3 px-4 font-bold">Title / ID</th>
                  <th className="py-3 px-4 font-bold">Origin Directorate</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold">Age</th>
                  <th className="py-3 px-4 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-xs">
                {queueRequests.map((req) => {
                  const isCritical = req.priority === "CRITICAL";
                  const isUrgent = req.priority === "URGENT";
                  return (
                    <tr key={req.requestId} className="hover:bg-slate-800/20 transition-all">
                      <td className="py-4 px-4">
                        <span className={`inline-block px-2.5 py-0.5 rounded text-[9px] font-bold tracking-wider text-white ${
                          isCritical ? "bg-rose-600" : isUrgent ? "bg-amber-600" : "bg-sky-600"
                        }`}>
                          {req.priority}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-sans">
                        <span className="font-bold text-white block text-sm">{req.title}</span>
                        <span className="text-[10px] text-slate-400 font-mono block mt-0.5">{req.requestId}</span>
                      </td>
                      <td className="py-4 px-4 font-sans">
                        <span className="text-white block font-medium">{req.sender?.name}</span>
                        <span className="text-[10px] text-slate-400 block uppercase font-mono">{req.sender?.department}</span>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold ${
                          req.status === "ON_HOLD" ? "bg-amber-500/10 text-amber-500 border border-amber-500/20" : "bg-sky-500/10 text-sky-400 border border-sky-500/20"
                        }`}>
                          {req.status === "ON_HOLD" ? "ON HOLD" : "PENDING"}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-slate-400">
                        <span className="flex items-center gap-1 font-sans">
                          <Clock className="w-3.5 h-3.5" />
                          {calculateAge(req.createdAt)}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right space-x-1.5">
                        <button
                          onClick={() => onSelectRequest(req.requestId)}
                          className="px-3 py-1.5 rounded-lg bg-gold hover:bg-gold-light text-navy font-bold text-xs uppercase tracking-wider transition-all inline-flex items-center gap-1 shadow-sm shadow-gold/10"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Review
                        </button>
                        <button
                          onClick={() => openModal("hold", req)}
                          disabled={req.status === "ON_HOLD"}
                          className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-amber-950 hover:text-amber-400 transition-all font-bold text-xs uppercase tracking-wider disabled:opacity-40"
                        >
                          Hold
                        </button>
                        <button
                          onClick={() => openModal("defer", req)}
                          className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-sky-950 hover:text-sky-400 transition-all font-bold text-xs uppercase tracking-wider"
                        >
                          Defer
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Collapsible Deferred Queue Section */}
      <div className="bg-[#0c1624] border border-slate-800 rounded-xl overflow-hidden shadow">
        <button
          onClick={() => setIsDeferredOpen(!isDeferredOpen)}
          className="w-full text-left p-4 bg-[#08101a] hover:bg-slate-850 transition-all flex justify-between items-center border-b border-slate-800"
        >
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <h4 className="font-sans text-xs tracking-wider text-slate-300 uppercase font-bold">
              Deferred Requisition Archive
            </h4>
            <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[10px] text-gold font-mono">
              {deferredRequests.length}
            </span>
          </div>
          <span className="text-gold font-mono text-xs">{isDeferredOpen ? "COLLAPSE" : "EXPAND"}</span>
        </button>

        {isDeferredOpen && (
          <div className="p-4 bg-[#0c1624]">
            {deferredRequests.length === 0 ? (
              <div className="text-center py-6 text-slate-500 font-sans text-xs">
                No deferred military requisitions currently in storage.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-850 text-[10px] uppercase font-mono tracking-wider text-slate-400">
                      <th className="pb-2">Requisition ID</th>
                      <th className="pb-2">Title</th>
                      <th className="pb-2">Deferred Until</th>
                      <th className="pb-2 text-right">Recall</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 text-xs font-mono">
                    {deferredRequests.map(req => (
                      <tr key={req.requestId} className="hover:bg-slate-800/10">
                        <td className="py-2.5 text-gold">{req.requestId}</td>
                        <td className="py-2.5 text-white font-sans font-medium">{req.title}</td>
                        <td className="py-2.5 text-slate-400 font-sans">
                          {req.deferUntil ? new Date(req.deferUntil).toLocaleString() : "TBD"}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            onClick={() => handleRecallDeferred(req.requestId)}
                            className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-green-950 hover:text-green-400 transition-all text-[10px] font-bold uppercase tracking-wider"
                          >
                            Recall Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action Modals */}
      {activeModal.type && activeModal.request && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c1624] border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <h3 className="text-white font-sans font-bold uppercase tracking-wider border-b border-slate-800 pb-3 mb-4 text-sm">
              {activeModal.type === "hold" ? "Place Requisition on Hold" : "Defer Requisition Schedule"}
            </h3>

            <div className="space-y-4">
              <div>
                <span className="text-slate-400 block uppercase text-[10px] font-mono tracking-wider mb-1">Target Requisition</span>
                <span className="text-white block font-sans font-bold text-xs bg-slate-900 p-3 border border-slate-800 rounded-xl">
                  {activeModal.request.title}
                </span>
              </div>

              {activeModal.type === "hold" ? (
                <div className="space-y-1.5">
                  <label className="text-slate-400 block uppercase text-[10px] font-mono tracking-wider mb-1">
                    Command Hold Reasoning (Min 20 chars)
                  </label>
                  <textarea
                    rows={4}
                    value={modalInput}
                    onChange={(e) => setModalInput(e.target.value)}
                    placeholder="Enter command reasoning or required revisions to place this project on hold..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-gold/60 font-sans placeholder-slate-600 text-xs leading-relaxed"
                  />
                  <div className="flex justify-between text-[10px] font-sans mt-1">
                    <span className={modalInput.length < 20 ? "text-rose-400" : "text-green-500"}>
                      Characters: {modalInput.length} / 20 required
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-slate-400 block uppercase text-[10px] font-mono tracking-wider mb-1">
                    Defer Target Timestamp
                  </label>
                  <input
                    type="datetime-local"
                    value={modalInput}
                    onChange={(e) => setModalInput(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-gold/60 text-xs font-sans"
                  />
                  <span className="text-[10px] text-slate-500 block font-sans mt-1">
                    Defaults to +7 days if left blank. Can be recalled anytime.
                  </span>
                </div>
              )}

              {modalError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs font-sans">
                  {modalError}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-800 pt-4 mt-2">
                <button
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all font-bold uppercase tracking-wider text-xs"
                >
                  Cancel
                </button>
                <button
                  onClick={activeModal.type === "hold" ? handleHoldAction : handleDeferAction}
                  className="px-4 py-2 rounded-lg bg-gold hover:bg-gold-light text-navy transition-all font-bold uppercase tracking-wider text-xs"
                >
                  Confirm Action
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
