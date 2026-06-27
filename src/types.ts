export interface User {
  userId: string;
  name: string;
  rank: string;
  role: "CHIEF_OF_STAFF" | "DEPARTMENT_HEAD" | "SYSTEM_ADMIN" | "MOD_AUDITOR";
  department: string;
  is_active: boolean;
  webauthn_registered: boolean;
  lockedUntil: string | null;
}

export interface VaultFile {
  vaultFileId: string;
  filename: string;
  sizeBytes: number;
  uploadedAt: string;
  classification: "RESTRICTED" | "CONFIDENTIAL" | "SECRET";
}

export interface RequestAudit {
  action: string;
  actor: { name: string; rank: string; role: string };
  at: string;
}

export interface ApprovalRequest {
  requestId: string;
  title: string;
  category: "LOGISTICS" | "OPERATIONS" | "INTELLIGENCE" | "FINANCE" | "OTHER";
  description: string;
  priority: "ROUTINE" | "URGENT" | "CRITICAL";
  attachmentIds: string[];
  status: "PENDING_REVIEW" | "ON_HOLD" | "APPROVED" | "REJECTED" | "DEFERRED";
  senderId: string;
  createdAt: string;
  chiefSuggestions?: string;
  cryptographicSignature?: string;
  deferUntil?: string;
  auditTrail: RequestAudit[];
  sender?: {
    name: string;
    department: string;
    rank: string;
  };
}

export interface Handover {
  handoverId: string;
  positionTitle: "CHIEF_OF_STAFF" | "DEPARTMENT_HEAD" | "SYSTEM_ADMIN";
  outgoingOfficerId: string;
  incomingOfficerId: string;
  presidentialDecreeReference: string;
  effectiveDate: string;
  status: "PENDING_CONFIRMATION" | "CONFIRMED" | "REVOKED";
  createdAt: string;
  outgoing?: { name: string; rank: string };
  incoming?: { name: string; rank: string };
}

export interface AuditLog {
  logId: string;
  actor: { name: string; rank: string; role: string; userId: string };
  action: string;
  targetId: string;
  metadata: Record<string, any>;
  loggedAt: string;
}
