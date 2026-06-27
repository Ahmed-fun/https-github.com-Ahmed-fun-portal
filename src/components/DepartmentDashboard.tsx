import React, { useEffect, useState } from "react";
import { useAuthStore, api } from "../store";
import { ApprovalRequest } from "../types";
import { Plus, Eye, Clock, CheckCircle2, AlertTriangle, XCircle, RefreshCw, LogOut, FileCode, FileText } from "lucide-react";

interface DepartmentDashboardProps {
  onOpenNewRequest: () => void;
}

export default function DepartmentDashboard({ onOpenNewRequest }: DepartmentDashboardProps) {
  const { currentUser, logout } = useAuthStore();
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"ALL" | "PENDING_REVIEW" | "ON_HOLD" | "APPROVED" | "REJECTED">("ALL");
  const [selectedViewRequest, setSelectedViewRequest] = useState<ApprovalRequest | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const recentlyChangedIds = ["req-3"];

  const fetchMyRequests = async () => {
    try {
      setRefreshing(true);
      const res = await api.get("/requests");
      if (res.data?.success) {
        setRequests(res.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch department head requests:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMyRequests();
  }, []);

  const filteredRequests = activeTab === "ALL"
    ? requests
    : requests.filter(r => r.status === activeTab);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "bg-green-500/10 text-green-500 border-green-500/20";
      case "REJECTED":
        return "bg-rose-500/10 text-rose-500 border-rose-500/20";
      case "ON_HOLD":
        return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      case "DEFERRED":
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
      default:
        return "bg-sky-500/10 text-sky-400 border-sky-500/20";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "APPROVED":
        return <CheckCircle2 className="w-3.5 h-3.5 text-green-500 mr-1.5 shrink-0" />;
      case "REJECTED":
        return <XCircle className="w-3.5 h-3.5 text-rose-500 mr-1.5 shrink-0" />;
      case "ON_HOLD":
        return <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mr-1.5 shrink-0" />;
      default:
        return <Clock className="w-3.5 h-3.5 text-sky-400 mr-1.5 shrink-0" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Officer Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0c1624] border border-slate-800 rounded-xl p-5 shadow-lg">
        <div>
          <span className="font-mono text-[10px] text-slate-400 uppercase tracking-widest font-bold">
            Authorized Terminal Node
          </span>
          <h2 className="text-lg font-sans font-bold mt-1 text-white">
            {currentUser?.rank} {currentUser?.name}
          </h2>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Role: {currentUser?.role} • Directorate: {currentUser?.department}
          </p>
        </div>
        <div className="flex items-center gap-3 self-end sm:self-center font-mono">
          <button
            onClick={fetchMyRequests}
            className={`p-2 rounded-lg border border-slate-800 bg-[#122035] text-slate-400 hover:text-gold hover:border-slate-700 transition-all ${refreshing ? "animate-spin" : ""}`}
            title="Refresh Ledger"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={onOpenNewRequest}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gold hover:bg-gold-light text-navy transition-all text-xs uppercase tracking-wider font-bold shadow shadow-gold/10"
          >
            <Plus className="w-4 h-4 stroke-[3px]" />
            New Requisition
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

      {/* Notification Banner */}
      {recentlyChangedIds.length > 0 && (
        <div className="bg-[#121c2c] border-l-4 border-gold rounded-r-xl p-4 shadow flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-gold shrink-0 mt-0.5" />
          <div>
            <h4 className="font-mono text-[11px] text-gold font-bold uppercase tracking-wider">COMMAND DECISION ISSUED</h4>
            <p className="text-[11px] text-slate-300 font-sans mt-1">
              General Dahir Saed has issued action directives on your pending requisition **IGAD Regional protocol**. Re-verify status changes in the Approved registry tab.
            </p>
          </div>
        </div>
      )}

      {/* Requests Tabs */}
      <div className="bg-[#0c1624] border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        <div className="border-b border-slate-800 bg-[#08101a] p-3 flex flex-wrap gap-2">
          {[
            { id: "ALL", label: "All Requisitions" },
            { id: "PENDING_REVIEW", label: "Pending" },
            { id: "ON_HOLD", label: "On Hold" },
            { id: "APPROVED", label: "Approved" },
            { id: "REJECTED", label: "Rejected" }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-lg font-sans text-xs uppercase font-bold tracking-wide transition-all ${
                activeTab === tab.id
                  ? "bg-gold text-navy"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center p-12">
            <div className="w-8 h-8 border-2 border-gold/20 border-t-gold rounded-full animate-spin"></div>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-12 text-center text-slate-500 font-sans text-sm">
            No active military requisitions match the selected classification tab.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#08101a] text-[10px] uppercase font-mono tracking-wider text-slate-400">
                  <th className="py-3 px-4 font-bold">Title / ID</th>
                  <th className="py-3 px-4 font-bold">Category</th>
                  <th className="py-3 px-4 font-bold">Priority</th>
                  <th className="py-3 px-4 font-bold">Submitted Date</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 text-right font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-xs">
                {filteredRequests.map((req) => {
                  return (
                    <tr
                      key={req.requestId}
                      className="transition-all hover:bg-slate-800/30"
                    >
                      <td className="py-4 px-4 font-sans">
                        <span className="font-bold text-white block text-sm">{req.title}</span>
                        <span className="text-[10px] text-slate-400 font-mono block mt-0.5">{req.requestId}</span>
                      </td>
                      <td className="py-4 px-4 font-mono uppercase text-[10px] text-slate-300">
                        {req.category}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-block px-2.5 py-0.5 rounded text-[9px] font-bold ${
                          req.priority === "CRITICAL" ? "bg-rose-500/20 text-rose-400" : req.priority === "URGENT" ? "bg-amber-500/20 text-amber-400" : "bg-sky-500/20 text-sky-400"
                        }`}>
                          {req.priority}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-slate-400 font-sans">
                        {new Date(req.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center">
                          {getStatusIcon(req.status)}
                          <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${getStatusStyle(req.status)}`}>
                            {req.status === "PENDING_REVIEW" ? "PENDING REVIEW" : req.status}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={() => setSelectedViewRequest(req)}
                          className="px-3 py-1.5 bg-[#122035] hover:bg-gold/10 border border-slate-700 hover:border-gold/30 rounded-lg text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-gold inline-flex items-center gap-1.5 transition-all"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect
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

      {/* Inspect Single Requisition Side Drawer */}
      {selectedViewRequest && (
        <div className="fixed inset-0 bg-black/70 z-50 flex justify-end">
          <div className="w-full max-w-xl bg-[#0c1624] border-l border-slate-800 h-full p-6 shadow-2xl overflow-y-auto relative text-slate-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">Requisition Log</span>
                <h3 className="text-base font-sans font-bold text-white mt-0.5">{selectedViewRequest.title}</h3>
              </div>
              <button
                onClick={() => setSelectedViewRequest(null)}
                className="text-slate-400 hover:text-white text-xs font-bold bg-slate-800 hover:bg-slate-750 px-3 py-1.5 rounded-lg border border-slate-700 transition-all"
              >
                Close View
              </button>
            </div>

            <div className="space-y-6">
              {/* Status Badge Block */}
              <div className="bg-[#122035] rounded-xl p-4 border border-slate-800 flex justify-between items-center">
                <span className="text-xs text-slate-400 font-sans">Current Ledger Status:</span>
                <span className={`inline-block px-3 py-1 rounded-lg text-xs font-bold uppercase border ${getStatusStyle(selectedViewRequest.status)}`}>
                  {selectedViewRequest.status}
                </span>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <span className="text-slate-400 uppercase text-[10px] font-mono font-bold tracking-wider block">Requisition Narrative</span>
                <div className="bg-[#07111e] p-4 rounded-xl border border-slate-800 text-slate-300 font-sans leading-relaxed whitespace-pre-wrap text-[13px]">
                  {selectedViewRequest.description}
                </div>
              </div>

              {/* Attachments */}
              {selectedViewRequest.attachmentIds && selectedViewRequest.attachmentIds.length > 0 && (
                <div className="space-y-2">
                  <span className="text-slate-400 uppercase text-[10px] font-mono font-bold tracking-wider block">Classified Attachments</span>
                  <div className="space-y-1.5">
                    {selectedViewRequest.attachmentIds.map(attId => (
                      <div key={attId} className="bg-[#07111e] p-3 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 text-slate-300">
                          <FileText className="w-4 h-4 text-gold shrink-0" />
                          <span className="font-sans font-medium">{attId === "file-fuel-q3" ? "fuel_allocation_q3_schedule.pdf" : "border_deployment_plan_v2.pdf"}</span>
                        </div>
                        <span className="text-gold uppercase text-[9px] font-bold font-mono tracking-wider">Encrypted AES-256</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Chief of Staff Directives */}
              {selectedViewRequest.chiefSuggestions && (
                <div className="bg-gold/5 border border-gold/20 rounded-xl p-5">
                  <div className="flex items-center gap-1.5 text-gold mb-2">
                    <FileCode className="w-4 h-4" />
                    <span className="font-mono font-bold uppercase text-[10px] tracking-wider">Executive Directives</span>
                  </div>
                  <p className="text-slate-200 font-sans leading-relaxed italic text-[12px]">
                    "{selectedViewRequest.chiefSuggestions}"
                  </p>
                  {selectedViewRequest.cryptographicSignature && (
                    <div className="mt-4 pt-3 border-t border-slate-800/60 font-mono text-[9px] text-slate-400 overflow-x-auto">
                      <span className="text-gold font-bold uppercase block">Cryptographic Signature Hash:</span>
                      <span className="block mt-1 bg-[#07111e] p-2 rounded border border-slate-850">{selectedViewRequest.cryptographicSignature}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Audit Timeline */}
              <div className="space-y-3">
                <span className="text-slate-400 uppercase text-[10px] font-mono font-bold tracking-wider block">Action Log Timeline</span>
                <div className="space-y-4 relative before:absolute before:top-2 before:bottom-2 before:left-3 before:w-0.5 before:bg-slate-800">
                  {selectedViewRequest.auditTrail.map((audit, idx) => (
                    <div key={idx} className="flex gap-4 items-start relative pl-8">
                      <div className="absolute left-1.5 w-3.5 h-3.5 rounded-full border border-slate-700 bg-[#0c1624] flex items-center justify-center">
                        <div className="w-1.5 h-1.5 bg-gold rounded-full"></div>
                      </div>
                      <div>
                        <span className="text-white font-bold text-xs block">{audit.action}</span>
                        <span className="text-[11px] text-slate-400 block mt-0.5">By {audit.actor.rank} {audit.actor.name} ({audit.actor.role})</span>
                        <span className="text-[10px] text-slate-500 font-mono block mt-0.5">{new Date(audit.at).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
