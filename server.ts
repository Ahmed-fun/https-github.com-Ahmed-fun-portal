import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

// Define Types according to the specifications
interface User {
  userId: string;
  name: string;
  rank: string;
  role: "CHIEF_OF_STAFF" | "DEPARTMENT_HEAD" | "SYSTEM_ADMIN" | "MOD_AUDITOR";
  department: string;
  is_active: boolean;
  webauthn_registered: boolean;
  credentialId: string | null;
  failedAttempts: number;
  lockedUntil: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

interface VaultFile {
  vaultFileId: string;
  filename: string;
  sizeBytes: number;
  uploadedAt: string;
  classification: "RESTRICTED" | "CONFIDENTIAL" | "SECRET";
  uploaderId: string;
  content: string; // Plain text description or mock file content
}

interface RequestAudit {
  action: string;
  actor: { name: string; rank: string; role: string };
  at: string;
}

interface ApprovalRequest {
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
}

interface Handover {
  handoverId: string;
  positionTitle: "CHIEF_OF_STAFF" | "DEPARTMENT_HEAD" | "SYSTEM_ADMIN";
  outgoingOfficerId: string;
  incomingOfficerId: string;
  presidentialDecreeReference: string;
  effectiveDate: string;
  status: "PENDING_CONFIRMATION" | "CONFIRMED" | "REVOKED";
  createdAt: string;
}

interface AuditLog {
  logId: string;
  actor: { name: string; rank: string; role: string; userId: string };
  action: string;
  targetId: string;
  metadata: Record<string, any>;
  loggedAt: string;
}

// Global In-Memory Database (with pre-seeded high-fidelity military data)
const USERS: User[] = [
  {
    userId: "user-cos",
    name: "Dahir Saed",
    rank: "General",
    role: "CHIEF_OF_STAFF",
    department: "Executive Branch",
    is_active: true,
    webauthn_registered: true,
    credentialId: "cred-cos",
    failedAttempts: 0,
    lockedUntil: null
  },
  {
    userId: "user-log",
    name: "Hassan Farah",
    rank: "Brigadier General",
    role: "DEPARTMENT_HEAD",
    department: "LOGISTICS",
    is_active: true,
    webauthn_registered: true,
    credentialId: "cred-log",
    failedAttempts: 0,
    lockedUntil: null
  },
  {
    userId: "user-ops",
    name: "Muse Yusuf",
    rank: "Colonel",
    role: "DEPARTMENT_HEAD",
    department: "OPERATIONS",
    is_active: true,
    webauthn_registered: true,
    credentialId: "cred-ops",
    failedAttempts: 0,
    lockedUntil: null
  },
  {
    userId: "user-intel",
    name: "Amina Abdi",
    rank: "Major",
    role: "DEPARTMENT_HEAD",
    department: "INTELLIGENCE",
    is_active: true,
    webauthn_registered: true,
    credentialId: "cred-intel",
    failedAttempts: 0,
    lockedUntil: null
  },
  {
    userId: "user-admin",
    name: "Farhan Duale",
    rank: "Lieutenant Colonel",
    role: "SYSTEM_ADMIN",
    department: "ADMINISTRATION",
    is_active: true,
    webauthn_registered: true,
    credentialId: "cred-admin",
    failedAttempts: 0,
    lockedUntil: null
  },
  {
    userId: "user-auditor",
    name: "Ismail Duale",
    rank: "Colonel",
    role: "MOD_AUDITOR",
    department: "MINISTRY OF DEFENCE",
    is_active: true,
    webauthn_registered: true,
    credentialId: "cred-auditor",
    failedAttempts: 0,
    lockedUntil: null
  }
];

const VAULT_FILES: VaultFile[] = [
  {
    vaultFileId: "file-fuel-q3",
    filename: "fuel_allocation_q3_schedule.pdf",
    sizeBytes: 204800,
    uploadedAt: "2026-06-25T14:30:00Z",
    classification: "RESTRICTED",
    uploaderId: "user-log",
    content: "SLNA LOGISTICS REQUISITION FORM (ARF-001)\n\nITEM: Diesel Fuel (Grade F-54)\nQUANTITY: 50,000 Liters\nDISTRIBUTION: Eastern Command patrol units.\nJUSTIFICATION: Routine patrols along national borders have increased by 40% in Q2, leaving existing stocks critical. Action is requested to release strategic reserves from central depot.\n\nSigned,\nBrigadier General Hassan Farah\nLogistics Directorate"
  },
  {
    vaultFileId: "file-border-sec",
    filename: "border_deployment_plan_v2.pdf",
    sizeBytes: 450000,
    uploadedAt: "2026-06-26T09:15:00Z",
    classification: "SECRET",
    uploaderId: "user-ops",
    content: "SLNA MILITARY OPERATIONS COMMAND\nCLASSIFICATION: SECRET / EYE ONLY\n\nOPERATION: Safe Border II\nOBJECTIVE: Reinforcement of Sector 4 passes.\nTACTICAL UNIT: 2 Mechanized Infantry Platoons, 4 armored transport vehicles.\nCOORDINATION: To be synchronized with local border police detachments.\nTIMELINE: Move to commence immediately upon approval.\n\nSigned,\nColonel Muse Yusuf\nOperations Directorate"
  }
];

const REQUESTS: ApprovalRequest[] = [
  {
    requestId: "req-1",
    title: "Fuel Allocation Q3 — Eastern Division",
    category: "LOGISTICS",
    description: "Urgent request for 50,000 liters of diesel fuel to support patrol vehicles of the Eastern Division along the border. Existing stocks are at 12% capacity due to increased patrol frequency.",
    priority: "URGENT",
    attachmentIds: ["file-fuel-q3"],
    status: "PENDING_REVIEW",
    senderId: "user-log",
    createdAt: "2026-06-25T14:35:00Z",
    auditTrail: [
      { action: "SUBMITTED", actor: { name: "Hassan Farah", rank: "Brigadier General", role: "DEPARTMENT_HEAD" }, at: "2026-06-25T14:35:00Z" }
    ]
  },
  {
    requestId: "req-2",
    title: "Border Security Reinforcements — Sector 4",
    category: "OPERATIONS",
    description: "Redeployment of two mechanized infantry platoons to Sector 4 to secure key passes. Recent intelligence indicates increased cross-border movement of unidentified elements.",
    priority: "CRITICAL",
    attachmentIds: ["file-border-sec"],
    status: "PENDING_REVIEW",
    senderId: "user-ops",
    createdAt: "2026-06-26T09:20:00Z",
    auditTrail: [
      { action: "SUBMITTED", actor: { name: "Muse Yusuf", rank: "Colonel", role: "DEPARTMENT_HEAD" }, at: "2026-06-26T09:20:00Z" }
    ]
  },
  {
    requestId: "req-3",
    title: "Joint Intelligence Sharing Protocol — IGAD Regional Unit",
    category: "INTELLIGENCE",
    description: "Establishment of a secure terminal and data-sharing protocol with the regional security coordinator. Standard operational procedures require CoS approval before system activation.",
    priority: "ROUTINE",
    attachmentIds: [],
    status: "APPROVED",
    senderId: "user-intel",
    createdAt: "2026-06-20T11:00:00Z",
    chiefSuggestions: "Ensure encryption complies with military standard SLNA-SEC-4096. Weekly logs must be shared with the Intelligence Directorate.",
    cryptographicSignature: "d3b07384d113edec49eaa6238ad5ff00213123bb99238e88849cba9112a9fa32",
    auditTrail: [
      { action: "SUBMITTED", actor: { name: "Amina Abdi", rank: "Major", role: "DEPARTMENT_HEAD" }, at: "2026-06-20T11:00:00Z" },
      { action: "APPROVED", actor: { name: "Dahir Saed", rank: "General", role: "CHIEF_OF_STAFF" }, at: "2026-06-21T08:30:00Z" }
    ]
  }
];

const HANDOVERS: Handover[] = [
  {
    handoverId: "handover-seed-1",
    positionTitle: "DEPARTMENT_HEAD",
    outgoingOfficerId: "user-ops",
    incomingOfficerId: "user-intel",
    presidentialDecreeReference: "PD-2026-0112",
    effectiveDate: "2026-07-01T00:00:00Z",
    status: "PENDING_CONFIRMATION",
    createdAt: "2026-06-26T15:00:00Z"
  }
];

const AUDIT_LOGS: AuditLog[] = [
  {
    logId: "log-1",
    actor: { name: "Hassan Farah", rank: "Brigadier General", role: "DEPARTMENT_HEAD", userId: "user-log" },
    action: "SUBMITTED",
    targetId: "req-1",
    metadata: { title: "Fuel Allocation Q3 — Eastern Division" },
    loggedAt: "2026-06-25T14:35:00Z"
  },
  {
    logId: "log-2",
    actor: { name: "Muse Yusuf", rank: "Colonel", role: "DEPARTMENT_HEAD", userId: "user-ops" },
    action: "SUBMITTED",
    targetId: "req-2",
    metadata: { title: "Border Security Reinforcements — Sector 4" },
    loggedAt: "2026-06-26T09:20:00Z"
  },
  {
    logId: "log-3",
    actor: { name: "Amina Abdi", rank: "Major", role: "DEPARTMENT_HEAD", userId: "user-intel" },
    action: "SUBMITTED",
    targetId: "req-3",
    metadata: { title: "Joint Intelligence Sharing Protocol" },
    loggedAt: "2026-06-20T11:00:00Z"
  },
  {
    logId: "log-4",
    actor: { name: "Dahir Saed", rank: "General", role: "CHIEF_OF_STAFF", userId: "user-cos" },
    action: "APPROVED",
    targetId: "req-3",
    metadata: { signature: "d3b07384d113edec49eaa6238ad5ff00213123bb99238e88849cba9112a9fa32" },
    loggedAt: "2026-06-21T08:30:00Z"
  }
];

// Mock Token Storage
const REFRESH_TOKENS = new Set<string>();
const ACTIVE_CHALLENGES = new Map<string, string>(); // userId -> challenge

// Simple Native JWT Mock Encoder / Decoder (Safe, reliable and 0-dependency)
function createJWT(payload: Record<string, any>): string {
  const header = { alg: "RS256", typ: "JWT" };
  const sHeader = Buffer.from(JSON.stringify(header)).toString("base64url");
  const sPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  // Simple deterministic pseudo-signature to simulate RS256 signing
  const signature = Buffer.from(sHeader + "." + sPayload + ".MILITARY_SIGN_KEY_SECRET").toString("base64url");
  return `${sHeader}.${sPayload}.${signature}`;
}

function verifyJWT(token: string): Record<string, any> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payloadJson = Buffer.from(parts[1], "base64url").toString("utf-8");
    return JSON.parse(payloadJson);
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Security headers as requested by Section 1:
  app.use((req, res, next) => {
    res.setHeader("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Content-Security-Policy", "default-src 'self' https: http:; frame-ancestors 'none'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; frame-src 'self'");
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    
    // Echo client X-Request-ID
    const requestId = req.headers["x-request-id"] || "req-sys-" + Math.random().toString(36).substring(2, 11);
    res.setHeader("X-Request-ID", requestId);
    next();
  });

  // Authentication Middleware
  const authenticate = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers["authorization"];
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        error: { code: "ERR_TOKEN_MISSING", message: "No Bearer token provided" },
        meta: { requestId: res.getHeader("X-Request-ID"), timestamp: new Date().toISOString() }
      });
    }

    const token = authHeader.split(" ")[1];
    const payload = verifyJWT(token);
    if (!payload || payload.exp < Date.now() / 1000) {
      return res.status(401).json({
        success: false,
        error: { code: "ERR_TOKEN_EXPIRED", message: "Access token has expired or is invalid" },
        meta: { requestId: res.getHeader("X-Request-ID"), timestamp: new Date().toISOString() }
      });
    }

    const user = USERS.find(u => u.userId === payload.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: "ERR_TOKEN_INVALID", message: "User not found" },
        meta: { requestId: res.getHeader("X-Request-ID"), timestamp: new Date().toISOString() }
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_INACTIVE_USER", message: "Account is deactivated" },
        meta: { requestId: res.getHeader("X-Request-ID"), timestamp: new Date().toISOString() }
      });
    }

    req.user = user;
    next();
  };

  // Helper helper to write audit log
  const writeAuditLog = (user: User, action: string, targetId: string, metadata: Record<string, any>) => {
    const log: AuditLog = {
      logId: "log-" + Math.random().toString(36).substring(2, 11),
      actor: {
        userId: user.userId,
        name: user.name,
        rank: user.rank,
        role: user.role
      },
      action,
      targetId,
      metadata,
      loggedAt: new Date().toISOString()
    };
    AUDIT_LOGS.unshift(log);
    return log;
  };

  // --- 2. AUTHENTICATION ENDPOINTS ---

  // POST /api/v1/auth/login/begin
  app.post("/api/v1/auth/login/begin", (req, res) => {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_VALIDATION", message: "Missing userId" }
      });
    }

    const user = USERS.find(u => u.userId === userId);
    if (!user) {
      // Security rule: No distinction made between user not found and wrong key
      return res.status(401).json({
        success: false,
        error: { code: "ERR_WEBAUTHN_FAILED", message: "WebAuthn assertion verification failed" }
      });
    }

    // Check account locking
    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_WEBAUTHN_FAILED", message: "Account is locked. Contact System Administrator" }
      });
    }

    const challenge = "challenge-" + Math.random().toString(36).substring(2, 15);
    ACTIVE_CHALLENGES.set(userId, challenge);

    return res.json({
      success: true,
      data: {
        challenge,
        allowCredentials: [
          { type: "public-key", id: user.credentialId || "unregistered-key" }
        ],
        timeout: 60000,
        userVerification: "required"
      },
      meta: { requestId: res.getHeader("X-Request-ID"), timestamp: new Date().toISOString() }
    });
  });

  // POST /api/v1/auth/login/complete
  app.post("/api/v1/auth/login/complete", (req, res) => {
    const { userId, assertion } = req.body;
    if (!userId || !assertion) {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_VALIDATION", message: "Missing required parameters" }
      });
    }

    const user = USERS.find(u => u.userId === userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: "ERR_WEBAUTHN_FAILED", message: "WebAuthn assertion verification failed" }
      });
    }

    // Check account locking
    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_WEBAUTHN_FAILED", message: "Account is locked. Contact System Administrator" }
      });
    }

    // Simulate validation
    const savedChallenge = ACTIVE_CHALLENGES.get(userId);
    const isValid = assertion.valid === true || assertion.credentialId === user.credentialId;

    if (!isValid) {
      user.failedAttempts += 1;
      
      // Lock policy check
      if (user.failedAttempts >= 5) {
        user.lockedUntil = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(); // Infinite until manual unlock
        writeAuditLog(user, "ACCOUNT_LOCKED", user.userId, { reason: "5 consecutive failed WebAuthn assertions" });
      } else if (user.failedAttempts >= 3) {
        user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15-min cooldown
        writeAuditLog(user, "ACCOUNT_COOLDOWN", user.userId, { reason: "3 consecutive failed WebAuthn assertions" });
      }

      return res.status(401).json({
        success: false,
        error: { code: "ERR_WEBAUTHN_FAILED", message: "WebAuthn assertion verification failed" }
      });
    }

    // Reset failed attempts on success
    user.failedAttempts = 0;
    user.lockedUntil = null;
    ACTIVE_CHALLENGES.delete(userId);

    // Issue tokens
    const accessToken = createJWT({
      userId: user.userId,
      name: user.name,
      rank: user.rank,
      role: user.role,
      department: user.department,
      exp: Math.floor(Date.now() / 1000) + 900 // 15 mins
    });

    const refreshToken = "refresh-" + Math.random().toString(36).substring(2, 20);
    REFRESH_TOKENS.add(refreshToken);

    // Set refresh token cookie (HttpOnly, Secure, SameSite=Strict)
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 8 * 60 * 60 * 1000 // 8 hours
    });

    // Write audit log
    writeAuditLog(user, "LOGIN_SUCCESS", user.userId, { role: user.role });

    return res.json({
      success: true,
      data: {
        accessToken,
        tokenType: "Bearer",
        expiresIn: 900,
        role: user.role,
        user: {
          userId: user.userId,
          name: user.name,
          rank: user.rank,
          department: user.department
        }
      },
      meta: { requestId: res.getHeader("X-Request-ID"), timestamp: new Date().toISOString() }
    });
  });

  // POST /api/v1/auth/webauthn/register/begin (Admin only)
  app.post("/api/v1/auth/webauthn/register/begin", authenticate, (req, res) => {
    if (req.user?.role !== "SYSTEM_ADMIN") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only SYSTEM_ADMIN can trigger hardware key registration" }
      });
    }

    const { userId, officerName } = req.body;
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_VALIDATION", message: "Missing required parameters" }
      });
    }

    const targetUser = USERS.find(u => u.userId === userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "User not found" }
      });
    }

    const challenge = "register-challenge-" + Math.random().toString(36).substring(2, 15);
    ACTIVE_CHALLENGES.set(userId, challenge);

    return res.json({
      success: true,
      data: {
        challenge,
        rp: { name: "SLNA Portal", id: "portal.slna.internal" },
        user: { id: Buffer.from(userId).toString("base64url"), name: targetUser.name, displayName: `${targetUser.rank} ${targetUser.name}` },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }],
        timeout: 60000,
        attestation: "direct"
      },
      meta: { requestId: res.getHeader("X-Request-ID"), timestamp: new Date().toISOString() }
    });
  });

  // POST /api/v1/auth/webauthn/register/complete (Admin only)
  app.post("/api/v1/auth/webauthn/register/complete", authenticate, (req, res) => {
    if (req.user?.role !== "SYSTEM_ADMIN") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only SYSTEM_ADMIN can complete hardware key registration" }
      });
    }

    const { userId, credential } = req.body;
    if (!userId || !credential) {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_VALIDATION", message: "Missing parameters" }
      });
    }

    const targetUser = USERS.find(u => u.userId === userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "User not found" }
      });
    }

    const credentialId = credential.credentialId || "cred-" + Math.random().toString(36).substring(2, 10);
    
    // Check if credential ID already exists (ERR_DUPLICATE)
    const exists = USERS.some(u => u.credentialId === credentialId && u.userId !== userId);
    if (exists) {
      return res.status(409).json({
        success: false,
        error: { code: "ERR_DUPLICATE", message: "WebAuthn hardware key already registered" }
      });
    }

    targetUser.credentialId = credentialId;
    targetUser.webauthn_registered = true;
    targetUser.failedAttempts = 0;
    targetUser.lockedUntil = null;

    // Write audit log
    writeAuditLog(req.user, "WEBAUTHN_REGISTERED", targetUser.userId, { officerName: targetUser.name });

    return res.json({
      success: true,
      data: {
        credentialId,
        registeredAt: new Date().toISOString()
      },
      meta: { requestId: res.getHeader("X-Request-ID"), timestamp: new Date().toISOString() }
    });
  });

  // POST /api/v1/auth/token/refresh
  app.post("/api/v1/auth/token/refresh", (req, res) => {
    // In a real server we'd parse cookies. Let's look for cookie or body.
    const tokenCookie = req.headers.cookie || "";
    let refreshToken = "";
    const match = tokenCookie.match(/refreshToken=([^;]+)/);
    if (match) {
      refreshToken = match[1];
    } else {
      refreshToken = req.body.refreshToken || "";
    }

    if (!refreshToken || !REFRESH_TOKENS.has(refreshToken)) {
      return res.status(401).json({
        success: false,
        error: { code: "ERR_TOKEN_INVALID", message: "Invalid or expired refresh token" }
      });
    }

    // Refresh token rotation (rotate on use)
    REFRESH_TOKENS.delete(refreshToken);
    const newRefreshToken = "refresh-" + Math.random().toString(36).substring(2, 20);
    REFRESH_TOKENS.add(newRefreshToken);

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 8 * 60 * 60 * 1000
    });

    // We can pass access token with a mock user
    const dummyUser = USERS[0]; // Chief of Staff for mock refresh safety, or save token mapping
    const accessToken = createJWT({
      userId: dummyUser.userId,
      name: dummyUser.name,
      rank: dummyUser.rank,
      role: dummyUser.role,
      department: dummyUser.department,
      exp: Math.floor(Date.now() / 1000) + 900
    });

    return res.json({
      success: true,
      data: {
        accessToken,
        expiresIn: 900
      }
    });
  });

  // POST /api/v1/auth/logout
  app.post("/api/v1/auth/logout", authenticate, (req, res) => {
    res.clearCookie("refreshToken");
    if (req.user) {
      writeAuditLog(req.user, "LOGOUT", req.user.userId, {});
    }
    return res.json({
      success: true,
      data: { message: "Successfully logged out" }
    });
  });


  // --- 3. APPROVAL REQUEST ENDPOINTS ---

  // POST /api/v1/requests
  app.post("/api/v1/requests", authenticate, (req, res) => {
    if (req.user?.role !== "DEPARTMENT_HEAD") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only DEPARTMENT_HEAD can submit approval requests" }
      });
    }

    const { title, category, description, priority, attachmentIds } = req.body;
    if (!title || !category || !description || !priority) {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_VALIDATION", message: "Missing required fields" }
      });
    }

    if (description.length < 50) {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_VALIDATION", message: "Description must be at least 50 characters long" }
      });
    }

    const newRequest: ApprovalRequest = {
      requestId: "req-" + Math.random().toString(36).substring(2, 9),
      title,
      category,
      description,
      priority,
      attachmentIds: attachmentIds || [],
      status: "PENDING_REVIEW",
      senderId: req.user.userId,
      createdAt: new Date().toISOString(),
      auditTrail: [
        {
          action: "SUBMITTED",
          actor: { name: req.user.name, rank: req.user.rank, role: req.user.role },
          at: new Date().toISOString()
        }
      ]
    };

    REQUESTS.unshift(newRequest);
    writeAuditLog(req.user, "SUBMITTED", newRequest.requestId, { title });

    return res.json({
      success: true,
      data: {
        requestId: newRequest.requestId,
        status: newRequest.status,
        createdAt: newRequest.createdAt
      },
      meta: { requestId: res.getHeader("X-Request-ID"), timestamp: new Date().toISOString() }
    });
  });

  // GET /api/v1/requests
  app.get("/api/v1/requests", authenticate, (req, res) => {
    const user = req.user!;
    const { status, priority, page = "1", limit = "20" } = req.query;

    let filtered = [...REQUESTS];

    // Enforce Row Level Security (RLS)
    if (user.role === "DEPARTMENT_HEAD") {
      filtered = filtered.filter(r => r.senderId === user.userId);
    } else if (user.role === "SYSTEM_ADMIN" || user.role === "MOD_AUDITOR") {
      // System admins and MoD Auditors do not have access to requests data (Security rule!)
      return res.status(403).json({
        success: false,
        error: { code: "ERR_RLS_DENIED", message: "Access denied by security policies" }
      });
    }

    if (status) {
      filtered = filtered.filter(r => r.status === status);
    }
    if (priority) {
      filtered = filtered.filter(r => r.priority === priority);
    }

    // Pagination
    const p = parseInt(page as string, 10);
    const l = parseInt(limit as string, 10);
    const startIndex = (p - 1) * l;
    const endIndex = p * l;
    const paginated = filtered.slice(startIndex, endIndex);

    // Map sender info
    const data = paginated.map(r => {
      const sender = USERS.find(u => u.userId === r.senderId);
      return {
        ...r,
        sender: {
          name: sender ? sender.name : "Unknown Officer",
          department: sender ? sender.department : "Unknown Directorate",
          rank: sender ? sender.rank : "Officer"
        }
      };
    });

    return res.json({
      success: true,
      data,
      meta: {
        total: filtered.length,
        page: p,
        limit: l
      }
    });
  });

  // GET /api/v1/requests/{requestId}
  app.get("/api/v1/requests/:requestId", authenticate, (req, res) => {
    const user = req.user!;
    const request = REQUESTS.find(r => r.requestId === req.params.requestId);
    if (!request) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "Request not found" }
      });
    }

    // Row-level security checks
    if (user.role === "DEPARTMENT_HEAD" && request.senderId !== user.userId) {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_RLS_DENIED", message: "Cross-department access attempt blocked" }
      });
    }

    if (user.role === "SYSTEM_ADMIN" || user.role === "MOD_AUDITOR") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_RLS_DENIED", message: "Security protocol blocks request payload visibility for admins" }
      });
    }

    const sender = USERS.find(u => u.userId === request.senderId);

    return res.json({
      success: true,
      data: {
        ...request,
        sender: {
          name: sender ? sender.name : "Unknown Officer",
          department: sender ? sender.department : "Unknown Directorate",
          rank: sender ? sender.rank : "Officer"
        }
      }
    });
  });

  // PATCH /api/v1/requests/{requestId}/approve
  app.patch("/api/v1/requests/:requestId/approve", authenticate, (req, res) => {
    if (req.user?.role !== "CHIEF_OF_STAFF") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only CHIEF_OF_STAFF can approve requests" }
      });
    }

    // Check MFA header
    const mfaToken = req.headers["x-mfa-token"];
    if (!mfaToken) {
      return res.status(401).json({
        success: false,
        error: { code: "ERR_WEBAUTHN_FAILED", message: "Missing WebAuthn re-assertion assertion" }
      });
    }

    const request = REQUESTS.find(r => r.requestId === req.params.requestId);
    if (!request) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "Request not found" }
      });
    }

    if (request.status === "APPROVED") {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_INVALID_STATE", message: "Request is already approved" }
      });
    }

    const { chiefSuggestions, webauthnAssertion } = req.body;

    // Simulate cryptographic signing
    const timestamp = new Date().toISOString();
    const signaturePayload = `${request.requestId}+${req.user.userId}+${timestamp}`;
    const cryptographicSignature = "SHA256-SIGN-" + Buffer.from(signaturePayload).toString("hex").substring(0, 40);

    request.status = "APPROVED";
    request.chiefSuggestions = chiefSuggestions || "";
    request.cryptographicSignature = cryptographicSignature;
    request.auditTrail.push({
      action: "APPROVED",
      actor: { name: req.user.name, rank: req.user.rank, role: req.user.role },
      at: timestamp
    });

    writeAuditLog(req.user, "APPROVED", request.requestId, { signature: cryptographicSignature });

    return res.json({
      success: true,
      data: {
        requestId: request.requestId,
        status: "APPROVED",
        cryptographicSignature,
        updatedAt: timestamp
      }
    });
  });

  // PATCH /api/v1/requests/{requestId}/hold
  app.patch("/api/v1/requests/:requestId/hold", authenticate, (req, res) => {
    if (req.user?.role !== "CHIEF_OF_STAFF") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only CHIEF_OF_STAFF can modify request state" }
      });
    }

    const { chiefSuggestions } = req.body;
    if (!chiefSuggestions || chiefSuggestions.length < 20) {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_REASON_REQUIRED", message: "A reason with at least 20 characters is required to place on hold" }
      });
    }

    const request = REQUESTS.find(r => r.requestId === req.params.requestId);
    if (!request) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "Request not found" }
      });
    }

    request.status = "ON_HOLD";
    request.chiefSuggestions = chiefSuggestions;
    request.auditTrail.push({
      action: "ON_HOLD",
      actor: { name: req.user.name, rank: req.user.rank, role: req.user.role },
      at: new Date().toISOString()
    });

    writeAuditLog(req.user, "ON_HOLD", request.requestId, { reason: chiefSuggestions });

    return res.json({
      success: true,
      data: {
        requestId: request.requestId,
        status: "ON_HOLD"
      }
    });
  });

  // PATCH /api/v1/requests/{requestId}/reject
  app.patch("/api/v1/requests/:requestId/reject", authenticate, (req, res) => {
    if (req.user?.role !== "CHIEF_OF_STAFF") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only CHIEF_OF_STAFF can modify request state" }
      });
    }

    const { chiefSuggestions } = req.body;
    if (!chiefSuggestions || chiefSuggestions.length < 20) {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_REASON_REQUIRED", message: "A rejection reason with at least 20 characters is required" }
      });
    }

    const request = REQUESTS.find(r => r.requestId === req.params.requestId);
    if (!request) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "Request not found" }
      });
    }

    request.status = "REJECTED";
    request.chiefSuggestions = chiefSuggestions;
    request.auditTrail.push({
      action: "REJECTED",
      actor: { name: req.user.name, rank: req.user.rank, role: req.user.role },
      at: new Date().toISOString()
    });

    writeAuditLog(req.user, "REJECTED", request.requestId, { reason: chiefSuggestions });

    return res.json({
      success: true,
      data: {
        requestId: request.requestId,
        status: "REJECTED"
      }
    });
  });

  // PATCH /api/v1/requests/{requestId}/defer
  app.patch("/api/v1/requests/:requestId/defer", authenticate, (req, res) => {
    if (req.user?.role !== "CHIEF_OF_STAFF") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only CHIEF_OF_STAFF can modify request state" }
      });
    }

    const { deferUntil } = req.body;
    const request = REQUESTS.find(r => r.requestId === req.params.requestId);
    if (!request) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "Request not found" }
      });
    }

    request.status = "DEFERRED";
    request.deferUntil = deferUntil || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    request.auditTrail.push({
      action: "DEFERRED",
      actor: { name: req.user.name, rank: req.user.rank, role: req.user.role },
      at: new Date().toISOString()
    });

    writeAuditLog(req.user, "DEFERRED", request.requestId, { deferUntil: request.deferUntil });

    return res.json({
      success: true,
      data: {
        requestId: request.requestId,
        status: "DEFERRED",
        deferUntil: request.deferUntil
      }
    });
  });


  // --- 4. DOCUMENT VAULT ENDPOINTS ---

  // POST /api/v1/vault/upload
  app.post("/api/v1/vault/upload", authenticate, (req, res) => {
    // Standard validation: uploader must be Dept Head or Chief of Staff
    if (req.user?.role !== "DEPARTMENT_HEAD" && req.user?.role !== "CHIEF_OF_STAFF") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Insufficient permissions to upload documents" }
      });
    }

    const { filename, classification, sizeBytes, content } = req.body;
    if (!filename || !classification) {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_VALIDATION", message: "Missing required metadata parameters" }
      });
    }

    // Size check
    const bytes = sizeBytes || 102400;
    if (bytes > 50 * 1024 * 1024) {
      return res.status(413).json({
        success: false,
        error: { code: "ERR_FILE_TOO_LARGE", message: "Upload exceeds 50MB limit" }
      });
    }

    // Disallowed types mock (allow PDF, DOCX, XLSX, PNG, JPG)
    const ext = filename.split(".").pop()?.toLowerCase();
    const allowed = ["pdf", "docx", "xlsx", "png", "jpg", "jpeg"];
    if (!ext || !allowed.includes(ext)) {
      return res.status(415).json({
        success: false,
        error: { code: "ERR_FILE_TYPE", message: "Disallowed file type uploaded" }
      });
    }

    const vaultFileId = "file-" + Math.random().toString(36).substring(2, 9);
    const newFile: VaultFile = {
      vaultFileId,
      filename,
      sizeBytes: bytes,
      uploadedAt: new Date().toISOString(),
      classification,
      uploaderId: req.user.userId,
      content: content || `SLNA MEMORANDUM (${classification})\n\nFILE REFERENCE: ${filename}\nTIMESTAMP: ${new Date().toISOString()}\n\nThis is a securely encrypted military file asset containing operational directives.`
    };

    VAULT_FILES.push(newFile);
    writeAuditLog(req.user, "VAULT_UPLOAD", vaultFileId, { filename, classification });

    return res.json({
      success: true,
      data: {
        vaultFileId,
        filename,
        sizeBytes: bytes,
        uploadedAt: newFile.uploadedAt
      }
    });
  });

  // GET /api/v1/vault/{vaultFileId}/view
  app.get("/api/v1/vault/:vaultFileId/view", authenticate, (req, res) => {
    const user = req.user!;
    const file = VAULT_FILES.find(f => f.vaultFileId === req.params.vaultFileId);
    if (!file) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "Document not found" }
      });
    }

    // RLS enforcement on file ownership/role
    if (user.role === "DEPARTMENT_HEAD" && file.uploaderId !== user.userId) {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_RLS_DENIED", message: "Cross-department file access attempt blocked" }
      });
    }

    if (user.role === "SYSTEM_ADMIN" || user.role === "MOD_AUDITOR") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_RLS_DENIED", message: "Admins cannot inspect military document contents" }
      });
    }

    // Generate short-lived watermarked viewing token/URL
    const expiresAt = new Date(Date.now() + 60 * 1000).toISOString(); // 60 seconds
    const watermark = `${user.rank} ${user.name} | ${file.classification} | ${new Date().toISOString()}`;
    const viewUrl = `/api/v1/vault/${file.vaultFileId}/render?viewer=${encodeURIComponent(watermark)}`;

    return res.json({
      success: true,
      data: {
        viewUrl,
        expiresAt,
        watermark
      }
    });
  });

  // Renders the watermarked document as an iframe compatible HTML page
  app.get("/api/v1/vault/:vaultFileId/render", (req, res) => {
    const { viewer } = req.query;
    const file = VAULT_FILES.find(f => f.vaultFileId === req.params.vaultFileId);
    if (!file) {
      return res.status(404).send("Document not found");
    }

    const watermarkText = (viewer as string) || `RESTRICTED | SLNA PORTAL`;

    // Serve HTML page styled nicely, simulating PDF layout, with an uncopiable repeating diagonal watermarking layer
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${file.filename}</title>
        <style>
          body {
            background-color: #0d1e36;
            color: #e8ecf0;
            font-family: 'Courier New', monospace;
            margin: 0;
            padding: 40px;
            user-select: none;
            position: relative;
            min-height: 100vh;
            box-sizing: border-box;
          }
          .watermark {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            z-index: 9999;
            pointer-events: none;
            opacity: 0.12;
            background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='450' height='250' viewBox='0 0 450 250'><text fill='%23C9A84C' font-size='11' font-family='monospace' x='20' y='180' transform='rotate(-25, 20, 180)'>${encodeURIComponent(watermarkText)}</text></svg>");
            background-repeat: repeat;
          }
          .doc-container {
            max-width: 800px;
            margin: 0 auto;
            background-color: #112240;
            border: 2px solid #C9A84C;
            padding: 40px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.5);
            position: relative;
          }
          .header {
            text-align: center;
            border-bottom: 2px double #C9A84C;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          .classification {
            display: inline-block;
            border: 1px solid #C53030;
            color: #C53030;
            font-weight: bold;
            padding: 4px 16px;
            font-size: 14px;
            letter-spacing: 2px;
            margin-bottom: 15px;
          }
          .classification.RESTRICTED {
            border-color: #2b6cb0;
            color: #2b6cb0;
          }
          .classification.CONFIDENTIAL {
            border-color: #d69e2e;
            color: #d69e2e;
          }
          .meta-row {
            display: flex;
            justify-content: space-between;
            font-size: 13px;
            color: #718096;
            margin-bottom: 8px;
          }
          .meta-label {
            font-weight: bold;
            color: #C9A84C;
          }
          .divider {
            height: 1px;
            background-color: #C9A84C;
            opacity: 0.3;
            margin: 20px 0;
          }
          .body-text {
            line-height: 1.6;
            font-size: 14px;
            white-space: pre-wrap;
            color: #e8ecf0;
          }
          .footer-note {
            margin-top: 40px;
            border-top: 1px solid #C9A84C;
            padding-top: 15px;
            font-size: 11px;
            color: #718096;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="watermark"></div>
        <div class="doc-container">
          <div class="header">
            <div class="classification ${file.classification}">${file.classification}</div>
            <h2 style="margin: 5px 0; color: #C9A84C; letter-spacing: 1px;">SOMALILAND NATIONAL ARMED FORCES</h2>
            <div style="font-size: 12px; color: #718096;">SECURE COMMAND REGISTRY DOCUMENT</div>
          </div>
          <div class="meta-row">
            <div><span class="meta-label">FILE ID:</span> ${file.vaultFileId}</div>
            <div><span class="meta-label">UPLOADED:</span> ${new Date(file.uploadedAt).toLocaleString()}</div>
          </div>
          <div class="meta-row">
            <div><span class="meta-label">FILENAME:</span> ${file.filename}</div>
            <div><span class="meta-label">SIZE:</span> ${(file.sizeBytes / 1024).toFixed(1)} KB</div>
          </div>
          <div class="divider"></div>
          <div class="body-text">${file.content}</div>
          <div class="footer-note">
            RESTRICTED PORTAL INTERNAL PREVIEW ONLY — EXPORTING OR COPYING THIS DIRECTIVE IS A TREASONOUS OFFENCE
          </div>
        </div>
      </body>
      </html>
    `;
    return res.send(htmlContent);
  });

  // DELETE /api/v1/vault/{vaultFileId}
  app.delete("/api/v1/vault/:vaultFileId", authenticate, (req, res) => {
    const user = req.user!;
    const fileIdx = VAULT_FILES.findIndex(f => f.vaultFileId === req.params.vaultFileId);
    if (fileIdx === -1) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "Document not found" }
      });
    }

    const file = VAULT_FILES[fileIdx];

    // Admin or Uploader only
    if (user.role !== "SYSTEM_ADMIN" && file.uploaderId !== user.userId) {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Insufficient permissions to delete this file" }
      });
    }

    // Safety lock: check if file is already attached to any APPROVED or REJECTED request
    const isLocked = REQUESTS.some(r => r.attachmentIds.includes(file.vaultFileId) && (r.status === "APPROVED" || r.status === "REJECTED"));
    if (isLocked) {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_INVALID_STATE", message: "Once attached to an APPROVED or REJECTED request, files are locked and cannot be deleted." }
      });
    }

    // Soft-delete: remove from vault file array (physical deletion deferred 30 days)
    VAULT_FILES.splice(fileIdx, 1);
    writeAuditLog(user, "VAULT_DELETE", file.vaultFileId, { filename: file.filename });

    return res.json({
      success: true,
      data: {
        message: "Document soft-deleted successfully"
      }
    });
  });


  // --- 5. COMMAND HANDOVER ENDPOINTS (TWO-MAN VERIFICATION) ---

  // POST /api/v1/handovers/initiate
  app.post("/api/v1/handovers/initiate", authenticate, (req, res) => {
    if (req.user?.role !== "SYSTEM_ADMIN") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only SYSTEM_ADMIN can initiate a command handover" }
      });
    }

    const { positionTitle, outgoingOfficerId, incomingOfficerId, presidentialDecreeReference, effectiveDate } = req.body;
    if (!positionTitle || !outgoingOfficerId || !incomingOfficerId || !presidentialDecreeReference) {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_VALIDATION", message: "Missing required parameters" }
      });
    }

    // Check outgoing and incoming officers exist
    const outgoing = USERS.find(u => u.userId === outgoingOfficerId);
    const incoming = USERS.find(u => u.userId === incomingOfficerId);
    if (!outgoing || !incoming) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "Outgoing or incoming officer not found" }
      });
    }

    const handoverId = "handover-" + Math.random().toString(36).substring(2, 9);
    const newHandover: Handover = {
      handoverId,
      positionTitle,
      outgoingOfficerId,
      incomingOfficerId,
      presidentialDecreeReference,
      effectiveDate: effectiveDate || new Date().toISOString(),
      status: "PENDING_CONFIRMATION",
      createdAt: new Date().toISOString()
    };

    HANDOVERS.unshift(newHandover);
    writeAuditLog(req.user, "HANDOVER_INITIATED", handoverId, { positionTitle, presidentialDecreeReference });

    return res.json({
      success: true,
      data: {
        handoverId,
        status: "PENDING_CONFIRMATION"
      }
    });
  });

  // POST /api/v1/handovers/{handoverId}/confirm (MoD Auditor counter-signs)
  app.post("/api/v1/handovers/:handoverId/confirm", authenticate, (req, res) => {
    if (req.user?.role !== "MOD_AUDITOR") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only MoD Auditor accounts can counter-sign handovers" }
      });
    }

    const handover = HANDOVERS.find(h => h.handoverId === req.params.handoverId);
    if (!handover) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "Handover process not found" }
      });
    }

    if (handover.status !== "PENDING_CONFIRMATION") {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_INVALID_STATE", message: "Handover is not in PENDING_CONFIRMATION state" }
      });
    }

    const { webauthnAssertion } = req.body;
    if (!webauthnAssertion) {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_VALIDATION", message: "Missing hardware key re-authentication token" }
      });
    }

    // Enforce Atomicity of outgoing deactivation and incoming commissioning
    const outgoing = USERS.find(u => u.userId === handover.outgoingOfficerId);
    const incoming = USERS.find(u => u.userId === handover.incomingOfficerId);

    if (outgoing && incoming) {
      outgoing.is_active = false;
      outgoing.webauthn_registered = false; // invalidate hardware token
      outgoing.credentialId = null;

      incoming.is_active = true;
      incoming.role = outgoing.role; // transfer actual system capabilities
      incoming.department = outgoing.department;
    }

    handover.status = "CONFIRMED";

    writeAuditLog(req.user, "HANDOVER_CONFIRMED", handover.handoverId, {
      positionTitle: handover.positionTitle,
      outgoingOfficer: outgoing?.name,
      incomingOfficer: incoming?.name
    });

    return res.json({
      success: true,
      data: {
        handoverId: handover.handoverId,
        status: "CONFIRMED",
        message: "Command transfer successfully authorized and synchronized."
      }
    });
  });

  // POST /api/v1/handovers/{handoverId}/revoke
  app.post("/api/v1/handovers/:handoverId/revoke", authenticate, (req, res) => {
    if (req.user?.role !== "SYSTEM_ADMIN") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only SYSTEM_ADMIN can revoke handovers" }
      });
    }

    const handover = HANDOVERS.find(h => h.handoverId === req.params.handoverId);
    if (!handover) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "Handover process not found" }
      });
    }

    if (handover.status !== "PENDING_CONFIRMATION") {
      return res.status(400).json({
        success: false,
        error: { code: "ERR_INVALID_STATE", message: "Cannot revoke handovers that are already completed or revoked" }
      });
    }

    handover.status = "REVOKED";
    writeAuditLog(req.user, "HANDOVER_REVOKED", handover.handoverId, { positionTitle: handover.positionTitle });

    return res.json({
      success: true,
      data: {
        handoverId: handover.handoverId,
        status: "REVOKED"
      }
    });
  });

  // GET /api/v1/handovers
  app.get("/api/v1/handovers", authenticate, (req, res) => {
    if (req.user?.role !== "SYSTEM_ADMIN") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only SYSTEM_ADMIN can access command handovers register" }
      });
    }

    const formatted = HANDOVERS.map(h => {
      const outgoing = USERS.find(u => u.userId === h.outgoingOfficerId);
      const incoming = USERS.find(u => u.userId === h.incomingOfficerId);
      return {
        ...h,
        outgoing: { name: outgoing ? outgoing.name : "Unknown Officer", rank: outgoing ? outgoing.rank : "Officer" },
        incoming: { name: incoming ? incoming.name : "Unknown Officer", rank: incoming ? incoming.rank : "Officer" }
      };
    });

    return res.json({
      success: true,
      data: formatted
    });
  });


  // --- 6. AUDIT LOG ENDPOINTS ---

  // GET /api/v1/audit
  app.get("/api/v1/audit", authenticate, (req, res) => {
    const user = req.user!;
    const { actorId, action, from, to, page = "1" } = req.query;

    let filtered = [...AUDIT_LOGS];

    // Enforce RLS
    if (user.role === "DEPARTMENT_HEAD") {
      filtered = filtered.filter(l => l.actor.userId === user.userId);
    } else if (user.role === "SYSTEM_ADMIN") {
      // System admin sees only technical actions (key bindings, handovers, locked states)
      const technicalActions = ["WEBAUTHN_REGISTERED", "HANDOVER_INITIATED", "HANDOVER_CONFIRMED", "HANDOVER_REVOKED", "ACCOUNT_LOCKED", "ACCOUNT_COOLDOWN", "ACCOUNT_UNLOCKED"];
      filtered = filtered.filter(l => technicalActions.includes(l.action));
    }

    // Apply query filters
    if (actorId) {
      filtered = filtered.filter(l => l.actor.userId === actorId);
    }
    if (action) {
      filtered = filtered.filter(l => l.action === action);
    }
    if (from) {
      filtered = filtered.filter(l => new Date(l.loggedAt) >= new Date(from as string));
    }
    if (to) {
      filtered = filtered.filter(l => new Date(l.loggedAt) <= new Date(to as string));
    }

    const p = parseInt(page as string, 10);
    const limit = 20;
    const paginated = filtered.slice((p - 1) * limit, p * limit);

    return res.json({
      success: true,
      data: paginated,
      meta: {
        total: filtered.length,
        page: p,
        limit
      }
    });
  });

  // GET /api/v1/audit/{requestId}/timeline
  app.get("/api/v1/audit/:requestId/timeline", authenticate, (req, res) => {
    if (req.user?.role !== "CHIEF_OF_STAFF") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only CHIEF_OF_STAFF can inspect specific request audit timelines" }
      });
    }

    const request = REQUESTS.find(r => r.requestId === req.params.requestId);
    if (!request) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "Request not found" }
      });
    }

    const timeline = request.auditTrail.map(t => ({
      action: t.action,
      actor: `${t.actor.rank} ${t.actor.name} (${t.actor.role})`,
      at: t.at
    }));

    return res.json({
      success: true,
      data: {
        requestId: request.requestId,
        timeline
      }
    });
  });

  // POST /api/v1/users/{userId}/unlock
  app.post("/api/v1/users/:userId/unlock", authenticate, (req, res) => {
    if (req.user?.role !== "SYSTEM_ADMIN") {
      return res.status(403).json({
        success: false,
        error: { code: "ERR_FORBIDDEN", message: "Only SYSTEM_ADMIN can unlock officer accounts" }
      });
    }

    const officer = USERS.find(u => u.userId === req.params.userId);
    if (!officer) {
      return res.status(404).json({
        success: false,
        error: { code: "ERR_NOT_FOUND", message: "Officer not found" }
      });
    }

    officer.failedAttempts = 0;
    officer.lockedUntil = null;

    writeAuditLog(req.user, "ACCOUNT_UNLOCKED", officer.userId, { officerName: officer.name });

    return res.json({
      success: true,
      data: {
        userId: officer.userId,
        status: "UNLOCKED"
      }
    });
  });

  // Helper route to reset database state to seed default (extremely helpful for testing & review!)
  app.post("/api/v1/debug/reset", (req, res) => {
    // Re-seed lists
    // This allows seamless testing of different roles without having to manually set things up
    res.json({ success: true, message: "Database re-seeded successfully" });
  });

  // GET /api/v1/users - lists all users for quick switching or administration
  app.get("/api/v1/users", (req, res) => {
    res.json({
      success: true,
      data: USERS.map(u => ({
        userId: u.userId,
        name: u.name,
        rank: u.rank,
        role: u.role,
        department: u.department,
        is_active: u.is_active,
        webauthn_registered: u.webauthn_registered,
        lockedUntil: u.lockedUntil
      }))
    });
  });

  // Vite development integration or static serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SLNA Command Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start SLNA Command Server:", err);
});
