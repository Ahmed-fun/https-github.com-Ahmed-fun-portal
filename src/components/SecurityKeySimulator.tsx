import React, { useState, useRef, useEffect } from "react";
import { useAuthStore } from "../store";
import { Key, Cpu, UserCheck, Shield } from "lucide-react";

export default function SecurityKeySimulator() {
  const { simulatedInsertedKeyUserId, insertSecurityKey } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const officers = [
    { id: "user-cos", name: "Dahir Saed", rank: "General", role: "CHIEF_OF_STAFF", dept: "Executive" },
    { id: "user-log", name: "Hassan Farah", rank: "Brigadier Gen.", role: "DEPARTMENT_HEAD", dept: "Logistics" },
    { id: "user-ops", name: "Muse Yusuf", rank: "Colonel", role: "DEPARTMENT_HEAD", dept: "Operations" },
    { id: "user-intel", name: "Amina Abdi", rank: "Major", role: "DEPARTMENT_HEAD", dept: "Intelligence" },
    { id: "user-admin", name: "Farhan Duale", rank: "Lt. Colonel", role: "SYSTEM_ADMIN", dept: "Administration" },
    { id: "user-auditor", name: "Ismail Duale", rank: "Colonel", role: "MOD_AUDITOR", dept: "MoD Audit" }
  ];

  const activeOfficer = officers.find((o) => o.id === simulatedInsertedKeyUserId);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative font-mono" ref={dropdownRef}>
      {/* Dropdown Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
          activeOfficer
            ? "bg-gold/10 border-gold/40 text-gold hover:bg-gold/20"
            : "bg-[#14233c] border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300"
        }`}
        title="Simulate Hardware Token"
      >
        <Key className={`w-3.5 h-3.5 ${activeOfficer ? "animate-pulse" : ""}`} />
        <span className="hidden sm:inline">
          {activeOfficer ? `Key: ${activeOfficer.rank} ${activeOfficer.name}` : "No Hardware Key Inserted"}
        </span>
        <span className="sm:hidden">
          {activeOfficer ? activeOfficer.name.split(" ")[0] : "No Key"}
        </span>
        <span className="text-[9px] opacity-60">▼</span>
      </button>

      {/* Popover Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-[#101d30] border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden py-1 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-3 py-2 border-b border-slate-800 bg-[#0c1624]">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
              Simulate FIDO2 Hardware Key
            </span>
            <span className="text-[9px] text-slate-500 font-sans block mt-0.5 leading-tight">
              Select an officer to simulate inserting their physical security key into the terminal.
            </span>
          </div>

          <div className="divide-y divide-slate-800 max-h-80 overflow-y-auto">
            {officers.map((off) => {
              const isInserted = simulatedInsertedKeyUserId === off.id;
              return (
                <button
                  key={off.id}
                  onClick={() => {
                    insertSecurityKey(off.id);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 transition-all flex items-center justify-between gap-2 hover:bg-[#16273e] ${
                    isInserted ? "bg-gold/5 text-gold" : "text-slate-300"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold tracking-tight text-[11px] truncate">
                        {off.rank} {off.name}
                      </span>
                      {isInserted && <UserCheck className="w-3 h-3 text-gold shrink-0" />}
                    </div>
                    <div className="flex items-center justify-between text-[9px] text-slate-500 font-sans mt-0.5">
                      <span className="uppercase tracking-tight">{off.role}</span>
                      <span>{off.dept}</span>
                    </div>
                  </div>
                  <span
                    className={`text-[8px] px-1.5 py-0.5 rounded font-bold tracking-wider shrink-0 border ${
                      isInserted
                        ? "bg-gold/10 text-gold border-gold/30"
                        : "bg-slate-800/50 text-slate-500 border-transparent"
                    }`}
                  >
                    {isInserted ? "INSERTED" : "OFFLINE"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-[#0c1624] px-3.5 py-2 border-t border-slate-800 flex items-center gap-2 text-[9px] text-slate-400 font-sans">
            <Cpu className="w-3 h-3 text-gold shrink-0" />
            <span className="leading-tight">
              {activeOfficer ? (
                <>Slot 1 active. Signature handshake ready.</>
              ) : (
                <>Terminal slot empty. Waiting for key...</>
              )}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
