import React, { useEffect, useState } from "react";
import { api, useAuthStore } from "../store";
import { User, Handover } from "../types";
import { ShieldAlert, UserCheck, Key, RefreshCw, LogOut, ChevronRight, UserMinus, Unlock, Trash2 } from "lucide-react";

export default function AdminPanel() {
  const { currentUser, logout, simulatedInsertedKeyUserId } = useAuthStore();
  const [officers, setOfficers] = useState<User[]>([]);
  const [handovers, setHandovers] = useState<Handover[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Handover form state
  const [positionTitle, setPositionTitle] = useState<"CHIEF_OF_STAFF" | "DEPARTMENT_HEAD" | "SYSTEM_ADMIN">("CHIEF_OF_STAFF");
  const [outgoingId, setOutgoingId] = useState("");
  const [incomingId, setIncomingId] = useState("");
  const [decreeRef, setDecreeRef] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [submittingHandover, setSubmittingHandover] = useState(false);

  // Register Key Modal State
  const [registeringOfficer, setRegisteringOfficer] = useState<User | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  const fetchRegistryData = async () => {
    try {
      setLoading(true);
      setError(null);
      // Fetch users
      const usersRes = await api.get("/users");
      if (usersRes.data?.success) {
        setOfficers(usersRes.data.data);
      }
      // Fetch handovers
      const handoversRes = await api.get("/handovers");
      if (handoversRes.data?.success) {
        setHandovers(handoversRes.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || "Failed to load registry ledger.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistryData();
  }, []);

  const handleUnlockOfficer = async (userId: string) => {
    setError(null);
    setSuccess(null);
    try {
      const res = await api.post(`/users/${userId}/unlock`);
      if (res.data?.success) {
        setSuccess(`Account unlocked successfully. Failed attempt counts cleared.`);
        fetchRegistryData();
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || "Failed to unlock account.");
    }
  };

  const handleRevokeKey = async (userId: string) => {
    setError(null);
    setSuccess(null);
    try {
      const res = await api.post("/auth/webauthn/register/complete", {
        userId,
        credential: { credentialId: "revoked-cleared" }
      });
      if (res.data?.success) {
        setSuccess("Hardware security key revoked successfully.");
        fetchRegistryData();
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || "Revoke failed.");
    }
  };

  const handleBeginKeyRegister = (user: User) => {
    setRegisteringOfficer(user);
    setIsRegistering(false);
    setError(null);
  };

  const handleCompleteKeyRegister = async () => {
    if (!registeringOfficer) return;
    setIsRegistering(true);
    try {
      const beginRes = await api.post("/auth/webauthn/register/begin", {
        userId: registeringOfficer.userId,
        officerName: registeringOfficer.name
      });
      
      const { challenge } = beginRes.data.data;
      const credentialId = "cred-admin-bound-" + Math.random().toString(36).substring(2, 9);

      const completeRes = await api.post("/auth/webauthn/register/complete", {
        userId: registeringOfficer.userId,
        credential: { challenge, credentialId }
      });

      if (completeRes.data?.success) {
        setSuccess(`FIDO2 Security Key bound successfully for {registeringOfficer.rank} {registeringOfficer.name}`);
        setRegisteringOfficer(null);
        fetchRegistryData();
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || "Key binding rejected.");
    } finally {
      setIsRegistering(false);
    }
  };

  const handleInitiateHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outgoingId || !incomingId || !decreeRef) {
      setError("Please specify outgoing/incoming parameters and decree references.");
      return;
    }

    setSubmittingHandover(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await api.post("/handovers/initiate", {
        positionTitle,
        outgoingOfficerId: outgoingId,
        incomingOfficerId: incomingId,
        presidentialDecreeReference: decreeRef,
        effectiveDate: effectiveDate || undefined
      });

      if (res.data?.success) {
        setSuccess(`Command handover protocol initiated.`);
        setDecreeRef("");
        setOutgoingId("");
        setIncomingId("");
        fetchRegistryData();
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || "Handover failed to initialize.");
    } finally {
      setSubmittingHandover(false);
    }
  };

  const handleRevokeHandover = async (handoverId: string) => {
    setError(null);
    setSuccess(null);
    try {
      const res = await api.post(`/handovers/${handoverId}/revoke`);
      if (res.data?.success) {
        setSuccess("Handover process revoked successfully.");
        fetchRegistryData();
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || "Failed to revoke handover.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0c1624] border border-slate-800 rounded-xl p-5 shadow-lg">
        <div>
          <span className="font-mono text-[10px] text-slate-400 uppercase tracking-widest font-bold">
            Administrative Registry Active
          </span>
          <h2 className="text-lg font-sans font-bold mt-1 text-white">
            {currentUser?.rank} {currentUser?.name}
          </h2>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Role: {currentUser?.role} • sector: Local Administration Enclave
          </p>
        </div>
        <div className="flex items-center gap-3 self-end sm:self-center font-mono">
          <button
            onClick={fetchRegistryData}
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
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-500/10 border border-green-500/20 text-green-400 rounded-xl text-xs font-sans flex items-center gap-2">
          <UserCheck className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Main Grid: Officer Registry and Handover Management */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Officer Registry Table (7 cols) */}
        <div className="lg:col-span-7 bg-[#0c1624] border border-slate-800 rounded-2xl shadow overflow-hidden flex flex-col h-[550px]">
          <div className="bg-[#08101a] border-b border-slate-800 p-4">
            <h3 className="text-white font-sans font-bold uppercase tracking-wide text-xs">
              Staff Registry & Token Mapping
            </h3>
            <p className="text-[11px] text-slate-400 font-sans mt-0.5">Note: Request contents and private attachments are locked from administration views.</p>
          </div>

          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#08101a] text-[10px] uppercase font-mono tracking-wider text-slate-400">
                  <th className="py-3 px-4 font-bold">Officer Name</th>
                  <th className="py-3 px-4 font-bold">Role / Dept</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 text-right font-bold">Key Operations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-xs">
                {officers.map((off) => {
                  const isLocked = off.lockedUntil && new Date(off.lockedUntil) > new Date();
                  return (
                    <tr key={off.userId} className="hover:bg-slate-800/10">
                      <td className="py-3.5 px-4 font-sans">
                        <span className="font-bold text-white block">{off.rank} {off.name}</span>
                        <span className="text-[10px] text-slate-500 font-mono block mt-0.5">{off.userId}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-gold block font-mono text-[10px]">{off.role}</span>
                        <span className="text-slate-400 text-[10px] uppercase font-sans">{off.department}</span>
                      </td>
                      <td className="py-3.5 px-4 font-sans">
                        <div className="space-y-1">
                          <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold ${
                            off.is_active ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                          }`}>
                            {off.is_active ? "ACTIVE" : "RETIRED"}
                          </span>
                          {isLocked && (
                            <span className="inline-block px-2 py-0.5 rounded text-[9px] font-bold bg-rose-600 text-white ml-1">
                              LOCKED
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1.5 font-sans">
                        {isLocked && (
                          <button
                            onClick={() => handleUnlockOfficer(off.userId)}
                            className="px-2.5 py-1 rounded-lg bg-green-600 text-white hover:bg-green-500 font-bold text-[10px] uppercase tracking-wider inline-flex items-center gap-1"
                          >
                            <Unlock className="w-3 h-3" /> Unlock
                          </button>
                        )}
                        <button
                          onClick={() => handleBeginKeyRegister(off)}
                          className="px-2.5 py-1 rounded-lg border border-slate-700 hover:border-gold/40 hover:bg-gold/10 text-slate-300 hover:text-gold font-bold text-[10px] uppercase tracking-wider"
                        >
                          Register Key
                        </button>
                        {off.webauthn_registered && (
                          <button
                            onClick={() => handleRevokeKey(off.userId)}
                            className="px-2.5 py-1 rounded-lg border border-rose-500/20 hover:bg-rose-950/40 text-rose-400 font-bold text-[10px] uppercase tracking-wider"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Handover and Decree Management (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Initiate Handover Form */}
          <div className="bg-[#0c1624] border border-slate-800 rounded-2xl shadow p-5 font-sans">
            <h3 className="text-white font-sans font-bold uppercase tracking-wide text-xs border-b border-slate-800 pb-3 mb-4">
              Initiate Command Handover
            </h3>

            <form onSubmit={handleInitiateHandover} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 block text-[10px] uppercase font-bold">Position Title</label>
                  <select
                    value={positionTitle}
                    onChange={(e) => setPositionTitle(e.target.value as any)}
                    className="w-full bg-[#07111e] border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-gold/60"
                  >
                    <option value="CHIEF_OF_STAFF">CHIEF OF STAFF</option>
                    <option value="DEPARTMENT_HEAD">DEPARTMENT HEAD</option>
                    <option value="SYSTEM_ADMIN">SYSTEM ADMIN</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400 block text-[10px] uppercase font-bold">Decree Reference</label>
                  <input
                    type="text"
                    value={decreeRef}
                    onChange={(e) => setDecreeRef(e.target.value)}
                    placeholder="e.g., PD-2026-0042"
                    className="w-full bg-[#07111e] border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-gold/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-400 block text-[10px] uppercase font-bold">Outgoing Officer</label>
                  <select
                    value={outgoingId}
                    onChange={(e) => setOutgoingId(e.target.value)}
                    className="w-full bg-[#07111e] border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-gold/60"
                  >
                    <option value="">-- Select --</option>
                    {officers.filter(o => o.is_active).map(o => (
                      <option key={o.userId} value={o.userId}>{o.rank} {o.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400 block text-[10px] uppercase font-bold">Incoming Officer</label>
                  <select
                    value={incomingId}
                    onChange={(e) => setIncomingId(e.target.value)}
                    className="w-full bg-[#07111e] border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-gold/60"
                  >
                    <option value="">-- Select --</option>
                    {officers.map(o => (
                      <option key={o.userId} value={o.userId}>{o.rank} {o.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 block text-[10px] uppercase font-bold">Effective Date</label>
                <input
                  type="datetime-local"
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className="w-full bg-[#07111e] border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-gold/60"
                />
              </div>

              <button
                type="submit"
                disabled={submittingHandover}
                className="w-full py-2.5 bg-gold hover:bg-gold-light text-navy font-bold uppercase rounded-xl tracking-wider text-xs shadow-md shadow-gold/10 disabled:opacity-40 transition-all"
              >
                {submittingHandover ? "Initiating Handover Ledger..." : "Initiate Transfer Handover"}
              </button>
            </form>
          </div>

          {/* Pending / Active Handover List */}
          <div className="bg-[#0c1624] border border-slate-800 rounded-2xl shadow p-5 font-sans flex-1 overflow-y-auto max-h-[220px]">
            <h4 className="text-white font-sans font-bold uppercase tracking-wide text-xs border-b border-slate-800 pb-2.5 mb-3">
              Handover Logs Ledger
            </h4>

            {handovers.length === 0 ? (
              <p className="text-center py-6 text-slate-500 font-sans text-xs">No command handovers logged.</p>
            ) : (
              <div className="space-y-2 text-xs font-sans">
                {handovers.map((h) => (
                  <div key={h.handoverId} className="bg-[#07111e] p-3 rounded-xl border border-slate-850 flex justify-between items-center">
                    <div>
                      <span className="text-gold font-bold block">{h.positionTitle}</span>
                      <span className="text-slate-200 block mt-0.5">
                        Out: {h.outgoing?.rank} {h.outgoing?.name} → In: {h.incoming?.rank} {h.incoming?.name}
                      </span>
                      <span className="text-slate-400 block mt-0.5 text-[10px]">Decree: {h.presidentialDecreeReference} • Status: {h.status}</span>
                    </div>
                    {h.status === "PENDING_CONFIRMATION" && (
                      <button
                        onClick={() => handleRevokeHandover(h.handoverId)}
                        className="px-2 py-1 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white transition-all uppercase font-bold text-[9px]"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Register Key Handshake Dialog Modal */}
      {registeringOfficer && (
        <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c1624] border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative text-center">
            <Key className="w-12 h-12 text-gold mx-auto mb-3" />
            <h3 className="text-white font-sans font-bold uppercase tracking-wider text-sm mb-1.5">Hardware Key Mapping</h3>
            <p className="text-xs font-sans text-slate-400 leading-relaxed mb-4">
              Binding a simulated physical security key to: <br />
              <strong className="text-white">{registeringOfficer.rank} {registeringOfficer.name} ({registeringOfficer.role})</strong>
            </p>

            {isRegistering ? (
              <div className="space-y-2 py-4">
                <RefreshCw className="w-6 h-6 text-gold mx-auto animate-spin" />
                <span className="text-gold uppercase tracking-wider text-[10px] font-bold block">Executing Key Handshake...</span>
              </div>
            ) : (
              <div className="flex gap-2 justify-end border-t border-slate-800 pt-4">
                <button
                  onClick={() => setRegisteringOfficer(null)}
                  className="px-4 py-2 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all font-bold uppercase tracking-wider text-xs"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCompleteKeyRegister}
                  className="px-4 py-2 rounded-lg bg-gold text-navy font-bold uppercase tracking-wider text-xs"
                >
                  Confirm Mapping
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
