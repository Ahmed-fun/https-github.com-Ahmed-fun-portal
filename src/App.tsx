import React, { useState } from "react";
import { useAuthStore } from "./store";
import LoginScreen from "./components/LoginScreen";
import ChiefDashboard from "./components/ChiefDashboard";
import DepartmentDashboard from "./components/DepartmentDashboard";
import RequestForm from "./components/RequestForm";
import RequestReview from "./components/RequestReview";
import AdminPanel from "./components/AdminPanel";
import AuditorPanel from "./components/AuditorPanel";
import SecurityKeySimulator from "./components/SecurityKeySimulator";
import { Shield, FileText, Cpu, AlertTriangle, ShieldCheck, HeartPulse } from "lucide-react";

export default function App() {
  const { accessToken, currentUser, simulatedInsertedKeyUserId } = useAuthStore();
  const [view, setView] = useState<"LOGIN" | "DASHBOARD" | "NEW_REQUEST" | "REQUEST_REVIEW">("LOGIN");
  const [viewRequestId, setViewRequestId] = useState<string | null>(null);

  const handleLoginSuccess = () => {
    setView("DASHBOARD");
  };

  const handleBackToDashboard = () => {
    setView("DASHBOARD");
    setViewRequestId(null);
  };

  return (
    <div className="min-h-screen bg-[#07111e] text-slate-100 flex flex-col justify-between selection:bg-gold selection:text-navy">
      {/* Premium Navigation Header */}
      <header className="bg-[#0c1624] border-b border-slate-800 p-4 sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#122035] rounded-xl border border-gold/20 shadow-inner">
              <Shield className="w-5 h-5 text-gold" />
            </div>
            <div>
              <span className="text-[9px] font-mono tracking-widest text-slate-400 font-bold block leading-none uppercase">
                Somaliland Armed Forces
              </span>
              <h1 className="text-sm font-sans font-bold text-white tracking-wide uppercase mt-1">
                Executive Command & Approval Portal
              </h1>
            </div>
          </div>

          {/* Integrated Compact Key Simulator Dock */}
          <div className="flex items-center gap-3">
            <SecurityKeySimulator />
          </div>
        </div>
      </header>

      {/* Main Content Body - Full Width Spacious Layout */}
      <main className="max-w-7xl w-full mx-auto p-4 md:p-6 flex-1 space-y-6">
        <div className="w-full">
          {!accessToken ? (
            <LoginScreen onLoginSuccess={handleLoginSuccess} />
          ) : (
            <>
              {view === "DASHBOARD" && (
                <>
                  {currentUser?.role === "CHIEF_OF_STAFF" && (
                    <ChiefDashboard onSelectRequest={(reqId) => {
                      setViewRequestId(reqId);
                      setView("REQUEST_REVIEW");
                    }} />
                  )}
                  {currentUser?.role === "DEPARTMENT_HEAD" && (
                    <DepartmentDashboard onOpenNewRequest={() => setView("NEW_REQUEST")} />
                  )}
                  {currentUser?.role === "SYSTEM_ADMIN" && (
                    <AdminPanel />
                  )}
                  {currentUser?.role === "MOD_AUDITOR" && (
                    <AuditorPanel />
                  )}
                </>
              )}

              {view === "NEW_REQUEST" && currentUser?.role === "DEPARTMENT_HEAD" && (
                <RequestForm
                  onBackToDashboard={handleBackToDashboard}
                  onSubmitSuccess={handleBackToDashboard}
                />
              )}

              {view === "REQUEST_REVIEW" && currentUser?.role === "CHIEF_OF_STAFF" && viewRequestId && (
                <RequestReview
                  requestId={viewRequestId}
                  onBackToDashboard={handleBackToDashboard}
                />
              )}
            </>
          )}
        </div>
      </main>

      {/* Clean, Dignified Administrative Footer */}
      <footer className="bg-[#0a121e] border-t border-slate-900 py-6 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-[11px] text-slate-500 font-mono">
          <div>
            <span>Somaliland National Armed Forces • Executive Command Portal</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-[10px] uppercase text-amber-500/80 font-bold tracking-wider">
              [ RESTRICTED ACCESS • AUTHORIZED PERSONNEL ONLY ]
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
