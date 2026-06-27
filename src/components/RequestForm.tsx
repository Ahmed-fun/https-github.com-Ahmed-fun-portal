import React, { useState } from "react";
import { api } from "../store";
import { AlertCircle, ShieldCheck, UploadCloud, File, RefreshCw, ChevronLeft } from "lucide-react";

interface RequestFormProps {
  onBackToDashboard: () => void;
  onSubmitSuccess: () => void;
}

export default function RequestForm({ onBackToDashboard, onSubmitSuccess }: RequestFormProps) {
  // Form fields state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"LOGISTICS" | "OPERATIONS" | "INTELLIGENCE" | "FINANCE" | "OTHER">("LOGISTICS");
  const [priority, setPriority] = useState<"ROUTINE" | "URGENT" | "CRITICAL">("ROUTINE");
  const [description, setDescription] = useState("");
  
  // Attachments simulation state
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number } | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState<"idle" | "encrypting" | "scanning" | "completed">("idle");
  const [vaultFileId, setVaultFileId] = useState<string | null>(null);

  // Validation state
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile({ name: file.name, size: file.size });
    setUploadProgress(0);
    setUploadStage("encrypting");

    // Simulate progress bar and scanning steps
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setUploadProgress(progress);
      
      if (progress === 40) {
        setUploadStage("scanning");
      }

      if (progress >= 100) {
        clearInterval(interval);
        setUploadStage("completed");
        // Create a simulated secure vault file on backend
        api.post("/vault/upload", {
          filename: file.name,
          classification: "RESTRICTED",
          sizeBytes: file.size,
          content: `SLNA MEMORANDUM\n\nATTACHMENT FILE: ${file.name}\nDECRYPTED CONTENT RECONSTRUCTED FOR CHIEF REVIEW.`
        }).then((res) => {
          if (res.data?.success) {
            setVaultFileId(res.data.data.vaultFileId);
          }
        }).catch(err => {
          console.error("Vault simulated upload error:", err);
        });
      }
    }, 120);
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!title.trim()) {
      errors.title = "A requisition title is required.";
    } else if (title.length > 255) {
      errors.title = "Title must not exceed 255 characters.";
    }

    if (!description.trim()) {
      errors.description = "Requisition justification narrative is mandatory.";
    } else if (description.length < 50) {
      errors.description = `Narrative is too short (${description.length}/50 minimum chars required).`;
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        title,
        category,
        priority,
        description,
        attachmentIds: vaultFileId ? [vaultFileId] : []
      };

      const res = await api.post("/requests", payload);
      if (res.data?.success) {
        onSubmitSuccess();
      }
    } catch (err: any) {
      const apiErr = err.response?.data?.error?.message || "Tactical submission failed.";
      setValidationErrors({ api: apiErr });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBackToDashboard}
          className="flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-800 bg-[#0c1624] hover:bg-[#122035] text-slate-300 hover:text-white transition-all font-sans text-xs uppercase font-bold"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Dashboard
        </button>
      </div>

      {/* Main Form Card */}
      <div className="bg-[#0c1624] border border-slate-800 rounded-2xl p-6 md:p-8 shadow-2xl relative">
        <div className="border-b border-slate-800 pb-5 mb-6">
          <h2 className="text-base font-sans font-bold uppercase text-white tracking-wide">
            New Command Requisition Request
          </h2>
          <p className="text-xs text-slate-400 font-sans mt-1">
            Specify all operational fields with justification narrative. Your authorized cryptographic token signature will be automatically embedded.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-slate-300 font-sans font-bold uppercase text-xs block">
              Requisition Subject / Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Eastern Border Fuel Allocation Schedule — Q3"
              className="w-full bg-[#07111e] border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-gold/60 font-sans text-sm placeholder-slate-600"
            />
            {validationErrors.title && (
              <span className="text-rose-400 text-xs flex items-center gap-1 font-sans mt-1">
                <AlertCircle className="w-3.5 h-3.5" /> {validationErrors.title}
              </span>
            )}
          </div>

          {/* Category & Priority Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Category */}
            <div className="space-y-1.5">
              <label className="text-slate-300 font-sans font-bold uppercase text-xs block">
                Command Category classification
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full bg-[#07111e] border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-gold/60 text-sm font-sans"
              >
                <option value="LOGISTICS">LOGISTICS</option>
                <option value="OPERATIONS">OPERATIONS</option>
                <option value="INTELLIGENCE">INTELLIGENCE</option>
                <option value="FINANCE">FINANCE</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>

            {/* Priority */}
            <div className="space-y-1.5">
              <label className="text-slate-300 font-sans font-bold uppercase text-xs block">
                Operational Priority
              </label>
              <div className="flex gap-4 bg-[#07111e] p-3 border border-slate-800 rounded-xl text-sm font-sans h-[46px] items-center">
                {[
                  { id: "ROUTINE", label: "Routine" },
                  { id: "URGENT", label: "Urgent" },
                  { id: "CRITICAL", label: "Critical" }
                ].map((p) => (
                  <label key={p.id} className="flex items-center gap-1.5 cursor-pointer text-xs">
                    <input
                      type="radio"
                      name="priority"
                      value={p.id}
                      checked={priority === p.id}
                      onChange={() => setPriority(p.id as any)}
                      className="accent-gold h-4 w-4"
                    />
                    <span className={priority === p.id ? "text-gold font-bold" : "text-slate-400"}>
                      {p.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-slate-300 font-sans font-bold uppercase text-xs block">
              Narrative Justification & Directive Description (Min 50 chars)
            </label>
            <textarea
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide a detailed administrative background, resource dependencies, and tactical reasons for this requisition authorization request (minimum 50 characters)..."
              className="w-full bg-[#07111e] border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-gold/60 font-sans placeholder-slate-600 leading-relaxed text-sm"
            />
            <div className="flex justify-between text-[11px] text-slate-500 font-sans mt-1">
              <span>Characters: {description.length} (minimum 50 required)</span>
            </div>
            {validationErrors.description && (
              <span className="text-rose-400 text-xs flex items-center gap-1 font-sans mt-1">
                <AlertCircle className="w-3.5 h-3.5" /> {validationErrors.description}
              </span>
            )}
          </div>

          {/* Secure Document Vault Upload Section */}
          <div className="space-y-3 border-t border-slate-800 pt-5">
            <label className="text-slate-300 font-sans font-bold uppercase text-xs block">
              Document Vault Attachment
            </label>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Drag/Drop and Manual Selection */}
              <div className="border border-slate-800 border-dashed rounded-xl bg-[#07111e]/40 p-5 flex flex-col items-center justify-center text-center relative hover:bg-[#07111e]/70 transition-all">
                <UploadCloud className="w-8 h-8 text-slate-500 mb-2" />
                <span className="text-xs font-sans font-bold text-slate-300 mb-1">
                  Classified File Attachment
                </span>
                <span className="text-[11px] font-sans text-slate-500 mb-3 block">
                  PDF, DOCX, or XLSX formats up to 5MB
                </span>
                
                <input
                  type="file"
                  id="vault-file-picker"
                  onChange={handleFileSelect}
                  className="hidden"
                  accept=".pdf,.docx,.xlsx"
                />
                <label
                  htmlFor="vault-file-picker"
                  className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs uppercase rounded-lg cursor-pointer font-sans shadow-sm"
                >
                  Choose File
                </label>
              </div>

              {/* Secure Scanning Output */}
              <div className="bg-[#07111e] p-5 rounded-xl border border-slate-850 flex flex-col justify-center">
                {selectedFile ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <File className="w-5 h-5 text-gold" />
                      <div className="min-w-0 flex-1">
                        <span className="text-white font-bold font-sans text-xs truncate block">
                          {selectedFile.name}
                        </span>
                        <span className="text-[10px] text-slate-500 block font-mono">
                          {(selectedFile.size / 1024).toFixed(1)} KB
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[10px] font-mono">
                        <span className="text-gold uppercase font-bold">
                          {uploadStage === "encrypting" && "Encrypting Document..."}
                          {uploadStage === "scanning" && "Scanning For Threats..."}
                          {uploadStage === "completed" && "Secured in Crypt-Vault"}
                        </span>
                        <span className="text-gold font-bold">{uploadProgress}%</span>
                      </div>
                      <div className="w-full bg-slate-900 h-2 rounded-lg border border-slate-800 overflow-hidden">
                        <div
                          className="bg-gold h-full transition-all duration-300 rounded-lg"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Scan complete alert */}
                    {uploadStage === "completed" && (
                      <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-2.5 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-green-500 shrink-0" />
                        <div className="text-[11px] text-slate-300 leading-tight font-sans">
                          <span className="font-bold text-green-500 uppercase block">Scan Complete: Secure</span>
                          <span className="block mt-0.5 text-slate-400">
                            Document cryptographically sealed.
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-6 text-slate-500 font-sans text-xs">
                    No attachments currently bound. Document uploads are optional but recommended.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Row */}
          {validationErrors.api && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-lg text-xs font-sans">
              {validationErrors.api}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-800 pt-5">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="px-5 py-2.5 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all font-bold uppercase tracking-wider text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || (selectedFile !== null && uploadStage !== "completed")}
              className="px-6 py-2.5 rounded-lg bg-gold hover:bg-gold-light text-navy font-bold uppercase tracking-wider transition-all text-xs shadow shadow-gold/10 disabled:opacity-40"
            >
              {submitting ? "Signing Request..." : "Submit Requisition"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
