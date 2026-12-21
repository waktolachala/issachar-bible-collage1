import 'dotenv/config';
import http from 'http';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { isIP } from 'net';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = 3000;
const app = express();
const httpServer = http.createServer(app);

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  try {
    const raw = fs.readFileSync(cfgPath, 'utf-8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    return {
      projectId: parsed.projectId || '',
      firestoreDatabaseId: parsed.firestoreDatabaseId || '(default)',
    };
  } catch {
    return { projectId: '', firestoreDatabaseId: '(default)' };
  }
}

const FIREBASE_CFG = loadFirebaseAppletConfig();
const BOOTSTRAPPED_SUPERADMIN_EMAIL = 'waktolachala22@gmail.com';

// --- Smart Security & Device Strike Store (Persisted safely inside ./data) ---
export interface DeviceSecurityRecord {
  deviceFingerprint: string;
  ipAddress: string;
  userAgent: string;
  strikeCount: number;
  isWarningIssued: boolean;
  isPermanentlyBlocked: boolean;
  blockReason: string;
  lastAttemptUtc: string;
  blockedAtUtc: string | null;
  unlockedBySuperAdmin: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const SECURITY_STORE_FILE = path.resolve(DATA_DIR, 'security-devices.json');
if (!SECURITY_STORE_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid security store path');
}

function loadSecurityRecords(): Map<string, DeviceSecurityRecord> {
  const map = new Map<string, DeviceSecurityRecord>();
  try {
    if (fs.existsSync(SECURITY_STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SECURITY_STORE_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item.deviceFingerprint === 'string') {
            map.set(item.deviceFingerprint, item as DeviceSecurityRecord);
          }
        }
      }
    }
  } catch {
    // start with clean store if unreadable
  }
  return map;
}

const securityRecords = loadSecurityRecords();

function saveSecurityRecords() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const list = Array.from(securityRecords.values()).slice(0, 2000);
    fs.writeFileSync(SECURITY_STORE_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch (err) {
    console.error('Security store save error:', err);
  }
}

const MALICIOUS_PATTERN =
  /(\b(union\s+select|drop\s+table|insert\s+into|delete\s+from|xp_cmdshell|exec\s*\()\b|<script\b|javascript:|onerror=|onload=|\.\.\/\.\.\/)/i;

function getClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  let ip = '';
  if (typeof xff === 'string' && xff.trim()) {
    ip = xff.split(',')[0].trim();
  } else if (Array.isArray(xff) && xff[0]) {
    ip = xff[0].trim();
  } else {
    ip = req.ip || req.socket.remoteAddress || 'unknown';
  }
  return ip.replace(/^::ffff:/, '').slice(0, 45) || 'unknown';
}

function getUserAgent(req: Request): string {
  return String(req.headers['user-agent'] || 'unknown').slice(0, 255);
}

function computeDeviceFingerprint(ip: string, userAgent: string): string {
  return crypto.createHash('sha256').update(`${ip}|${userAgent}`).digest('hex').toUpperCase();
}

function findDeviceRecord(fingerprint: string, ip: string): DeviceSecurityRecord | undefined {
  const direct = securityRecords.get(fingerprint);
  if (direct) return direct;
  if (ip && ip !== 'unknown') {
    for (const rec of securityRecords.values()) {
      if (rec.ipAddress === ip && rec.isPermanentlyBlocked) {
        return rec;
      }
    }
  }
  return undefined;
}

function registerStrike(
  ip: string,
  userAgent: string,
  fingerprint: string,
  reason: string
): DeviceSecurityRecord {
  const now = new Date().toISOString();
  const cleanReason = reason.trim().slice(0, 255) || 'Security Policy Violation';
  let record = securityRecords.get(fingerprint);

  if (!record) {
    record = {
      deviceFingerprint: fingerprint,
      ipAddress: ip,
      userAgent: userAgent.slice(0, 250),
      strikeCount: 1,
      isWarningIssued: false,
      isPermanentlyBlocked: false,
      blockReason: cleanReason,
      lastAttemptUtc: now,
      blockedAtUtc: null,
      unlockedBySuperAdmin: null,
    };
    securityRecords.set(fingerprint, record);
  } else {
    record.strikeCount += 1;
    record.lastAttemptUtc = now;
    record.blockReason = cleanReason;
    record.ipAddress = ip;
    record.userAgent = userAgent.slice(0, 250);
  }

  if (record.strikeCount === 3) {
    record.isWarningIssued = true;
  } else if (record.strikeCount >= 4) {
    record.isWarningIssued = true;
    record.isPermanentlyBlocked = true;
    if (!record.blockedAtUtc) {
      record.blockedAtUtc = now;
    }
  }

  saveSecurityRecords();
  return record;
}

// --- Verify Firebase Auth ID Token & Super Admin RBAC without IAM Admin SDK ---
let cachedCerts: Record<string, string> = {};
let cachedCertsExpiry = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < cachedCertsExpiry && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Firebase verification certificates');
  }
  const cc = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cc.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = (await resp.json()) as Record<string, string>;
  cachedCertsExpiry = now + Math.max(300, maxAgeSec) * 1000;
  return cachedCerts;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  token: string;
}

async function verifyFirebaseTokenString(token: string): Promise<VerifiedFirebaseUser | null> {
  const cleanToken = token.trim();
  const parts = cleanToken.split('.');
  if (parts.length !== 3 || !FIREBASE_CFG.projectId) return null;

  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf-8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf-8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      user_id?: string;
      email?: string;
      email_verified?: boolean;
      exp?: number;
      iat?: number;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (payload.aud !== FIREBASE_CFG.projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_CFG.projectId}`) return null;

    const uid = payload.sub || payload.user_id || '';
    if (!uid) return null;

    const certs = await getFirebasePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const validSig = verifier.verify(cert, Buffer.from(parts[2], 'base64url'));
    if (!validSig) return null;

    return {
      uid,
      email: (payload.email || '').toLowerCase(),
      emailVerified: Boolean(payload.email_verified),
      token: cleanToken,
    };
  } catch {
    return null;
  }
}

async function verifyFirebaseBearerToken(req: Request): Promise<VerifiedFirebaseUser | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  return verifyFirebaseTokenString(authHeader.slice(7));
}

type VerifiedStaffRole = 'superadmin' | 'admin' | 'staff' | 'cashier' | 'student';

interface ResolvedCallerIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  staffRole: VerifiedStaffRole;
  approved: boolean;
  token: string;
}

async function fetchFirestoreDocRest(
  collectionPath: string,
  docId: string,
  bearerToken: string
): Promise<Record<string, Record<string, unknown>> | null> {
  if (!FIREBASE_CFG.projectId) return null;
  const dbId = encodeURIComponent(FIREBASE_CFG.firestoreDatabaseId || '(default)');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_CFG.projectId
  )}/databases/${dbId}/documents/${collectionPath}/${encodeURIComponent(docId)}`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  if (!resp.ok) return null;
  const data = (await resp.json()) as { fields?: Record<string, Record<string, unknown>> };
  return data.fields || null;
}

async function resolveCallerIdentity(token: string): Promise<ResolvedCallerIdentity | null> {
  const verified = await verifyFirebaseTokenString(token);
  if (!verified) return null;

  let staffRole: VerifiedStaffRole = 'student';
  let displayName = verified.email.split('@')[0] || 'IBC User';
  let approved = false;

  if (verified.emailVerified && verified.email === BOOTSTRAPPED_SUPERADMIN_EMAIL) {
    staffRole = 'superadmin';
    approved = true;
  } else {
    try {
      const adminFields = await fetchFirestoreDocRest('admins', verified.uid, verified.token);
      if (adminFields && verified.emailVerified) {
        const r = String(adminFields.role?.stringValue || 'admin');
        if (r === 'superadmin' || r === 'admin' || r === 'staff' || r === 'cashier') {
          staffRole = r;
        } else {
          staffRole = 'admin';
        }
        if (typeof adminFields.displayName?.stringValue === 'string' && adminFields.displayName.stringValue) {
          displayName = adminFields.displayName.stringValue;
        }
        approved = true;
      }
    } catch {
      // ignore
    }
  }

  try {
    const userFields = await fetchFirestoreDocRest('users', verified.uid, verified.token);
    if (userFields) {
      if (typeof userFields.displayName?.stringValue === 'string' && userFields.displayName.stringValue) {
        displayName = userFields.displayName.stringValue;
      }
      if (userFields.approvalStatus?.stringValue === 'approved') {
        approved = true;
      }
    }
  } catch {
    // ignore
  }

  return {
    uid: verified.uid,
    email: verified.email,
    emailVerified: verified.emailVerified,
    displayName,
    staffRole,
    approved,
    token: verified.token,
  };
}

async function verifySuperAdminCaller(req: Request): Promise<VerifiedFirebaseUser | null> {
  const verified = await verifyFirebaseBearerToken(req);
  if (!verified || !verified.emailVerified) return null;
  if (verified.email === BOOTSTRAPPED_SUPERADMIN_EMAIL) return verified;

  try {
    const fields = await fetchFirestoreDocRest('admins', verified.uid, verified.token);
    if (fields?.role?.stringValue === 'superadmin') {
      return verified;
    }
  } catch {
    return null;
  }
  return null;
}

async function verifyCashierOrAboveCaller(req: Request): Promise<ResolvedCallerIdentity | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const caller = await resolveCallerIdentity(authHeader.slice(7));
  if (!caller || !caller.emailVerified) return null;
  if (caller.staffRole === 'superadmin' || caller.staffRole === 'admin' || caller.staffRole === 'cashier') {
    return caller;
  }
  return null;
}

// --- Smart Security Middleware for /api/* routes ---
function smartSecurityMiddleware(req: Request, res: Response, next: NextFunction) {
  // Always allow health checks, Super Admin security management (checked by token inside route),
  // and passive device status queries
  if (
    req.path === '/api/health' ||
    req.path === '/api/security/status' ||
    req.path === '/api/security/devices' ||
    req.path.startsWith('/api/security/restore/')
  ) {
    next();
    return;
  }

  // Only inspect API traffic so static assets/Vite HMR never trigger false positives
  if (!req.path.startsWith('/api/')) {
    next();
    return;
  }

  const ip = getClientIp(req);
  const ua = getUserAgent(req);
  const fp = computeDeviceFingerprint(ip, ua);
  const existing = findDeviceRecord(fp, ip);

  if (existing?.isPermanentlyBlocked) {
    res.status(403).json({
      blocked: true,
      strikeCount: existing.strikeCount,
      isWarningIssued: true,
      isPermanentlyBlocked: true,
      ipAddress: existing.ipAddress,
      blockReason: existing.blockReason,
      error: 'Device access permanently rejected until Super Admin restores access.',
    });
    return;
  }

  const bodyText =
    req.body && typeof req.body === 'object' ? JSON.stringify(req.body) : String(req.body || '');
  const inspectString = `${req.originalUrl} ${bodyText}`;
  if (MALICIOUS_PATTERN.test(inspectString)) {
    const rec = registerStrike(ip, ua, fp, 'Automated Exploit / Injection Attempt');
    if (rec.isPermanentlyBlocked) {
      res.status(403).json({
        blocked: true,
        ...rec,
        error: 'Device access permanently rejected until Super Admin restores access.',
      });
      return;
    }
    if (rec.strikeCount === 3) {
      res.status(429).json({
        warningAlarm: true,
        ...rec,
        error: 'Security Warning (Strike 3 of 3): One more attempt will permanently lock this device.',
      });
      return;
    }
    res.status(400).json({
      ...rec,
      error: `Suspicious input blocked (Strike ${rec.strikeCount} of 3).`,
    });
    return;
  }

  next();
}

app.use(smartSecurityMiddleware);

// --- Security & Firewall API Endpoints ---
app.get('/api/security/status', (req, res) => {
  const ip = getClientIp(req);
  const ua = getUserAgent(req);
  const fp = computeDeviceFingerprint(ip, ua);
  const rec = findDeviceRecord(fp, ip);

  res.json({
    deviceFingerprint: fp,
    ipAddress: ip,
    strikeCount: rec?.strikeCount ?? 0,
    isWarningIssued: rec?.isWarningIssued ?? false,
    isPermanentlyBlocked: rec?.isPermanentlyBlocked ?? false,
    blockReason: rec?.blockReason ?? '',
    blockedAtUtc: rec?.blockedAtUtc ?? null,
  });
});

app.post('/api/security/strike', (req, res) => {
  const ip = getClientIp(req);
  const ua = getUserAgent(req);
  const fp = computeDeviceFingerprint(ip, ua);
  const rawReason = typeof req.body?.reason === 'string' ? req.body.reason : 'Failed Login Attempt';
  const rec = registerStrike(ip, ua, fp, rawReason);

  if (rec.isPermanentlyBlocked) {
    res.status(403).json({ ...rec, blocked: true });
    return;
  }
  if (rec.strikeCount === 3) {
    res.status(429).json({ ...rec, warningAlarm: true });
    return;
  }
  res.json(rec);
});

app.get('/api/security/devices', async (req, res) => {
  const adminUser = await verifySuperAdminCaller(req);
  if (!adminUser) {
    res.status(403).json({ error: 'Super Admin authentication required.' });
    return;
  }
  const devices = Array.from(securityRecords.values()).sort((a, b) => {
    if (a.isPermanentlyBlocked !== b.isPermanentlyBlocked) {
      return a.isPermanentlyBlocked ? -1 : 1;
    }
    return b.lastAttemptUtc.localeCompare(a.lastAttemptUtc);
  });
  res.json({ devices });
});

app.post('/api/security/restore/:fingerprint', async (req, res) => {
  const adminUser = await verifySuperAdminCaller(req);
  if (!adminUser) {
    res.status(403).json({ error: 'Super Admin authentication required.' });
    return;
  }

  const targetFp = String(req.params.fingerprint || '').trim().toUpperCase();
  if (!/^[A-F0-9]{16,128}$/.test(targetFp)) {
    res.status(400).json({ error: 'Invalid device fingerprint.' });
    return;
  }

  const rec = securityRecords.get(targetFp);
  if (!rec) {
    res.status(404).json({ error: 'Device record not found.' });
    return;
  }

  rec.isPermanentlyBlocked = false;
  rec.isWarningIssued = false;
  rec.strikeCount = 0;
  rec.blockedAtUtc = null;
  rec.unlockedBySuperAdmin = adminUser.email || adminUser.uid;
  rec.lastAttemptUtc = new Date().toISOString();
  saveSecurityRecords();

  res.json({ ok: true, device: rec });
});

// --- Automated 3-Day Tuition Payment Reminder Worker + API Trigger ---
let cachedAdminBearerForWorker = '';
let cachedAdminBearerExpMs = 0;

function readFirestoreNum(field: Record<string, unknown> | undefined): number {
  if (!field) return 0;
  if (typeof field.doubleValue === 'number') return field.doubleValue;
  if (typeof field.integerValue === 'string') return Number(field.integerValue) || 0;
  if (typeof field.integerValue === 'number') return field.integerValue;
  return 0;
}

async function runPaymentReminderSweep(bearerToken: string): Promise<{
  checkedCount: number;
  alarmsSent: number;
  alarmedStudents: string[];
}> {
  if (!FIREBASE_CFG.projectId || !bearerToken) {
    return { checkedCount: 0, alarmsSent: 0, alarmedStudents: [] };
  }
  const dbId = encodeURIComponent(FIREBASE_CFG.firestoreDatabaseId || '(default)');
  const baseDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_CFG.projectId
  )}/databases/${dbId}/documents`;

  const listResp = await fetch(`${baseDocUrl}/graduationRecords?pageSize=200`, {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  if (!listResp.ok) {
    throw new Error('Unable to read student graduation records.');
  }
  const listData = (await listResp.json()) as {
    documents?: { name: string; fields?: Record<string, Record<string, unknown>> }[];
  };

  const docs = Array.isArray(listData.documents) ? listData.documents : [];
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
  let alarmsSent = 0;
  const alarmedStudents: string[] = [];

  for (const d of docs) {
    const f = d.fields || {};
    const studentUid = String(f.studentUserId?.stringValue || '');
    const studentName = String(f.studentFullName?.stringValue || 'Student');
    const programLevel = String(f.programLevel?.stringValue || 'Degree');
    const currency = String(f.tuitionCurrency?.stringValue || 'ETB');
    const totalReq = readFirestoreNum(f.totalTuitionRequired);
    const totalPaid = readFirestoreNum(f.totalAmountPaid);
    const remaining = Math.max(0, totalReq - totalPaid);
    if (!studentUid || remaining <= 0) continue;

    const lastSentIso = String(f.lastPaymentAlarmSentIso?.stringValue || '');
    const lastSentMs = lastSentIso ? Date.parse(lastSentIso) : 0;
    if (lastSentMs && !Number.isNaN(lastSentMs) && nowMs - lastSentMs < threeDaysMs) {
      continue;
    }

    const alarmText =
      `PAYMENT ALARM: Dear ${studentName}, you have an unpaid balance of ` +
      `${remaining.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency} ` +
      `for your ${programLevel} program. Please complete your payment to unlock your official Graduation Certificate.`;

    // 1. Save Official Payment Alarm Message in Student's Portal Inbox (/internalCommunications)
    const commResp = await fetch(`${baseDocUrl}/internalCommunications`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          senderId: { stringValue: 'SYSTEM_FINANCE' },
          senderName: { stringValue: 'IBC Finance & Registrar Office' },
          senderRole: { stringValue: 'system' },
          recipientTarget: { stringValue: studentUid },
          messageType: { stringValue: 'PAYMENT_ALARM' },
          referenceNumber: { stringValue: `IBC/FIN/${new Date().getFullYear()}` },
          subject: { stringValue: 'Tuition Balance Reminder - Graduation Clearance' },
          bodyContent: { stringValue: alarmText },
          attachmentName: { stringValue: '' },
          attachmentDataUrl: { stringValue: '' },
          isRead: { booleanValue: false },
          sentAt: { timestampValue: nowIso },
        },
      }),
    });

    if (commResp.ok) {
      // 2. Stamp lastPaymentAlarmSentIso on /graduationRecords/{studentUid}
      await fetch(
        `${baseDocUrl}/graduationRecords/${encodeURIComponent(
          studentUid
        )}?updateMask.fieldPaths=lastPaymentAlarmSentIso&updateMask.fieldPaths=updatedAt`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${bearerToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fields: {
              lastPaymentAlarmSentIso: { stringValue: nowIso },
              updatedAt: { timestampValue: nowIso },
            },
          }),
        }
      );

      // 3. Push Live Pop-up Alarm if Student is Online on /campusCommHub
      pushWebSocketToUser(studentUid, {
        type: 'ReceivePaymentAlarm',
        message: alarmText,
        studentUserId: studentUid,
        remainingBalance: remaining,
        currency,
        sentAtIso: nowIso,
      });

      alarmsSent += 1;
      alarmedStudents.push(studentName);
    }
  }

  return { checkedCount: docs.length, alarmsSent, alarmedStudents };
}

app.post('/api/finance/send-payment-alarms', async (req, res) => {
  const caller = await verifyCashierOrAboveCaller(req);
  if (!caller) {
    res.status(403).json({ error: 'Cashier, Admin, or Super Admin authentication required.' });
    return;
  }
  cachedAdminBearerForWorker = caller.token;
  cachedAdminBearerExpMs = Date.now() + 45 * 60 * 1000;

  try {
    const result = await runPaymentReminderSweep(caller.token);
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to execute payment reminder sweep.',
    });
  }
});

// --- Post-Registration Fee Link Notification Dispatcher (WhatsApp + Email + Live Portal Push) ---
app.post('/api/applications/fee-link-notify', async (req, res) => {
  const caller = await verifyFirebaseBearerToken(req);
  if (!caller) {
    res.status(401).json({ error: 'Authentication required to generate fee notification links.' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const applicationId = String(body.applicationId || '').trim().slice(0, 128);
  const fullName = String(body.fullName || 'Applicant').trim().slice(0, 120);
  const category = String(body.applicationCategory || 'School Administration').trim().slice(0, 60);
  const program = String(body.program || 'Issachar Bible College').trim().slice(0, 120);
  const whatsapp = String(body.whatsapp || '').trim().slice(0, 40);
  const email = String(body.email || caller.email || '').trim().slice(0, 160);
  const channel = String(body.feeNotificationChannel || 'WhatsApp & Email').trim().slice(0, 40);
  const targetUid = String(body.applicantUid || caller.uid).trim().slice(0, 128);

  if (!applicationId) {
    res.status(400).json({ error: 'Application reference ID is required.' });
    return;
  }

  const originHeader =
    process.env.APP_URL?.trim() ||
    (req.headers.origin ? String(req.headers.origin) : `${req.protocol}://${req.get('host') || 'localhost:3000'}`);
  const cleanOrigin = originHeader.replace(/\/+$/, '');
  const feePaymentLink = `${cleanOrigin}/?payApp=${encodeURIComponent(applicationId)}#dashboard`;
  const nowIso = new Date().toISOString();

  const messageText =
    `Issachar Bible College (IBC) — Registration Fee Payment Link\n` +
    `Applicant: ${fullName}\n` +
    `Category: ${category} (${program})\n` +
    `Application Ref: ${applicationId}\n\n` +
    `Complete your Registration Fee & upload your transfer receipt here:\n${feePaymentLink}\n\n` +
    `Official Bank Accounts:\n` +
    `• Berhan Bank — Issachar Bible College: 113363320917\n` +
    `• Commercial Bank (CBE) — Bekana Debela Gemechu: 1000300672877\n` +
    `• Oromia Bank — Issachor Bible College: 1905846400001`;

  const waDigits = whatsapp.replace(/[^\d]/g, '');
  const whatsappNotifyUrl =
    waDigits.length >= 7
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(messageText)}`
      : null;

  const mailtoSubject = `IBC Registration Fee Payment Link — Ref ${applicationId}`;
  const mailtoNotifyUrl = email.includes('@')
    ? `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(mailtoSubject)}&body=${encodeURIComponent(
        messageText
      )}`
    : null;

  // Push real-time portal alert to the applicant if active on WebSocket
  pushWebSocketToUser(targetUid, {
    type: 'ReceivePaymentAlarm',
    message: `Registration Fee Link ready for ${fullName} (Ref ${applicationId}). Open: ${feePaymentLink}`,
    studentUserId: targetUid,
    feePaymentLink,
    sentAtIso: nowIso,
  });

  // Optional external notification webhook if configured in environment secrets
  let externalWebhookDelivered = false;
  const webhookUrl = process.env.FEE_NOTIFY_WEBHOOK_URL?.trim();
  if (webhookUrl && /^https?:\/\//i.test(webhookUrl)) {
    try {
      const hookResp = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'ibc.application.fee_link',
          applicationId,
          fullName,
          category,
          program,
          whatsapp,
          email,
          channel,
          feePaymentLink,
          dispatchedAtIso: nowIso,
        }),
      });
      externalWebhookDelivered = hookResp.ok;
    } catch {
      externalWebhookDelivered = false;
    }
  }

  res.json({
    ok: true,
    applicationId,
    channel,
    feePaymentLink,
    whatsappNotifyUrl,
    mailtoNotifyUrl,
    dispatchedAtIso: nowIso,
    externalWebhookDelivered,
  });
});

// Run periodic 24-hour background reminder sweep whenever an authorized admin session token is active
setInterval(() => {
  if (cachedAdminBearerForWorker && Date.now() < cachedAdminBearerExpMs) {
    void runPaymentReminderSweep(cachedAdminBearerForWorker).catch(() => undefined);
  }
}, 24 * 60 * 60 * 1000);

const IBC_SYSTEM_INSTRUCTION = `You are the official 24/7 Academic & Admissions Assistant for Issachar Bible College (IBC / ይሳኮር ባይብል ኮሌጅ).

Always respond warmly, clearly, and concisely in the exact language the student writes in (English, አማርኛ / Amharic, Afaan Oromoo, Tigrinya, Somali, or any other language).

Institutional Anchor & Motto:
- Inspired by 1 Chronicles 12:32 ("understood the times and knew what Israel should do") and Matthew 28:19–20 (the Great Commission).
- Five Guiding Mottos:
  1. "Equipping the Called for Kingdom Impact"
  2. "Faithful to the Word, Committed to the Work"
  3. "Deepening Knowledge, Transforming Lives"
  4. "Serving Christ Through Learning and Leadership"
  5. "Rooted in Truth, Reaching the World"
- Five Core Values: Biblical Authority, Spiritual Formation, Holistic Education, Global Perspective, Servant Leadership.

Academic Programs:
- Certificate in Biblical & Ministry Training (6 months–1 year, 30 credit hours)
- 4-Year Diploma in Theology (Years 1–4, BSOT001–BSPW036)
- Bachelor of Theology (BTh — 48 courses, BSOT001–GTS048)
- Graduate / Master's Programs:
  • Master of Divinity (MDiv) — Preaching (PR 101–103), Pastoral Ministry (PM 101–103), Mission & Evangelism (ME 101–104), Educational Ministry (EM 101–103)
  • Master of Arts in Christian Counseling (MA — 2 years, 4 semesters, CCC 601–618 + Thesis Paper)
  • Department of Missiology (MI 501–520)
  • Department of Christian Leadership (CL 501–519)
  • Department of Biblical Studies (OT 501–505, NT 501–505, BL 501–506, BI 501–505)
  • Additional Master's tracks: MABS, MACL, ThM, MAM
- Master's Curriculum Development Handbook: 15 chapters covering foundations, principles, course design, teaching strategies, assessments, contextualization, technology, spiritual formation, implementation, evaluation, challenges, case studies, conclusion, Appendices A–E, and a self-check quiz.

10 Statements of Faith:
1. Authority of Scripture (2 Tim. 3:16–17; 2 Pet. 1:20–21)
2. Nature of God (Triune: Matt. 28:19; John 1:1–14)
3. Person & Work of Jesus Christ (John 14:6; Rom. 5:8; 1 Cor. 15:3–4)
4. Salvation by Grace Through Faith (Eph. 2:8–9; John 3:16)
5. Work of the Holy Spirit (John 16:8; Acts 1:8; 1 Cor. 12:4–11)
6. The Church (Matt. 28:18–20; Acts 2:42–47; Eph. 4:11–13)
7. Christian Living (Rom. 12:1–2; Gal. 5:22–23)
8. Second Coming of Christ (Matt. 24:30–31; Rev. 21:1–4)
9. The Great Commission (Matt. 28:18–20; Acts 1:8)
10. Importance of Spiritual Growth (2 Pet. 3:18; Col. 3:16–17)

Official Bank Accounts & Tuition Verification:
- Berhan Bank (Addis Ababa · Tuition & General Ministry): Issachar Bible College — 113363320917
- Commercial Bank of Ethiopia (CBE — Direct Transfer & Mobile Banking): Bekana Debela Gemechu — 1000300672877
- Oromia Bank (Local & Regional Registration): Issachor Bible College — 1905846400001
- Telebirr (Mobile Transfer): Issachar Bible College — +251 91 708 9715
- Scholarships: 25% to 50% tuition scholarships and tuition credit approval available inside the Student Portal.

Study Modes & Student Grading:
- All 9 programs support both E-Learning (Online / Distance interactive classroom, protected video lectures, 15-chapter handbook, and direct faculty/AI chat) and Class Learning (On-Campus classroom lectures in Ethiopia).
- End-to-End Student Assessment: Attendance (10%), Assignments (20%), Midterm Exam (30%), and Final Exam (40%) — graded 0–100 with A+ to F letter grades and 4.0 GPA scale inside the Student Portal and Admin/Teacher Portal.
- Portal Sign In: Students can apply and register online; Staff, Teachers, Cashiers, and General Admins sign in using accounts provisioned by the Super Admin.

Contact Details:
- Phones (International): +251 917 089 715 / +251 956 572 400 / +251 921 295 411
- WhatsApp (Admissions): +251 956 572 400 (https://wa.me/251956572400)
- Telegram (Admissions): +251 956 572 400 (https://t.me/+251956572400)
- Email: biblecollegeissachor@gmail.com
- TikTok: @issachorbiblecollegeoffical
- Facebook: Issachor Bible College
- Developer: Pantach (https://panafricabusiness.com/)
- Location: Ethiopia (Online E-Learning & On-Campus Worldwide)

Keep answers helpful, biblically accurate, well-structured, and faithful to the information above.`;

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// --- Verified Community Comment Intelligence (IP Geolocation + AI / Bot Detection) ---
interface CachedGeoInfo {
  countryName: string;
  countryCode: string;
  cityName: string;
  expiresAt: number;
}
const geoCache = new Map<string, CachedGeoInfo>();

function isPrivateOrLoopbackIp(ip: string): boolean {
  if (!ip || ip === 'unknown') return true;
  if (ip === '127.0.0.1' || ip === '::1') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('169.254.')) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
  if (/^(fc|fd|fe80)/i.test(ip)) return true;
  return false;
}

async function resolveGeoFromIp(ip: string): Promise<{
  countryName: string;
  countryCode: string;
  cityName: string;
}> {
  if (!isIP(ip) || isPrivateOrLoopbackIp(ip)) {
    return {
      countryName: 'Campus / Local Network',
      countryCode: 'LOC',
      cityName: 'Addis Ababa',
    };
  }

  const cached = geoCache.get(ip);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      countryName: cached.countryName,
      countryCode: cached.countryCode,
      cityName: cached.cityName,
    };
  }

  try {
    const resp = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: AbortSignal.timeout(2500),
    });
    if (resp.ok) {
      const data = (await resp.json()) as {
        success?: boolean;
        country?: string;
        country_code?: string;
        city?: string;
      };
      if (data.success !== false && (data.country || data.city)) {
        const resolved = {
          countryName: String(data.country || 'International').slice(0, 100),
          countryCode: String(data.country_code || 'INT').toUpperCase().slice(0, 10),
          cityName: String(data.city || 'Verified City').slice(0, 100),
        };
        if (geoCache.size >= 500) {
          const oldest = geoCache.keys().next().value;
          if (oldest) geoCache.delete(oldest);
        }
        geoCache.set(ip, { ...resolved, expiresAt: Date.now() + 60 * 60 * 1000 });
        return resolved;
      }
    }
  } catch {
    // fallback silently on geo provider timeout
  }

  return {
    countryName: 'Verified Network',
    countryCode: 'NET',
    cityName: 'Global Campus',
  };
}

function analyzeCommentIntelligence(
  commentText: string,
  typingDurationSeconds: number
): {
  isSuspectedAiOrBot: boolean;
  aiConfidenceScore: number;
  detectionReason: string;
} {
  const clean = commentText.trim();
  const words = clean.split(/\s+/).filter(Boolean);
  let score = 5;
  const reasons: string[] = [];

  // 1. Typing speed vs text volume check
  if (clean.length >= 60 && typingDurationSeconds > 0 && typingDurationSeconds < 1.5) {
    score += 45;
    reasons.push('Instantaneous bulk paste / automated input speed');
  } else if (clean.length >= 160 && typingDurationSeconds > 0 && typingDurationSeconds < 3.5) {
    score += 30;
    reasons.push('Unusually rapid multi-sentence entry');
  }

  // 2. Link / promotional spam pattern
  const urlMatches = clean.match(/https?:\/\/\S+/gi) || [];
  if (urlMatches.length >= 2) {
    score += 40;
    reasons.push('Multiple external URLs detected');
  } else if (urlMatches.length === 1 && words.length <= 6) {
    score += 30;
    reasons.push('Short link-only promotional pattern');
  }

  // 3. Common LLM / bot phrasing markers
  if (
    /\b(as an ai|language model|delve into|it is important to note|in conclusion,|furthermore,|moreover,|comprehensive overview)\b/i.test(
      clean
    )
  ) {
    score += 40;
    reasons.push('Automated template phrasing pattern');
  }

  // 4. Excessive repetition
  if (/(.)\1{6,}/.test(clean)) {
    score += 25;
    reasons.push('Repetitive character sequence');
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const isSuspectedAiOrBot = clampedScore >= 50;
  const detectionReason =
    reasons.length > 0
      ? reasons.join('; ').slice(0, 200)
      : `Natural human pacing (${typingDurationSeconds.toFixed(1)}s)`;

  return {
    isSuspectedAiOrBot,
    aiConfidenceScore: clampedScore,
    detectionReason,
  };
}

app.post('/api/comments/analyze', async (req, res) => {
  const caller = await verifyFirebaseBearerToken(req);
  if (!caller) {
    res.status(401).json({ error: 'Authentication required to verify comment telemetry.' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const commentText = typeof body.commentText === 'string' ? body.commentText.slice(0, 2000) : '';
  const rawTyping = Number(body.typingDurationSeconds);
  const typingDurationSeconds =
    Number.isFinite(rawTyping) && rawTyping >= 0 && rawTyping <= 36000 ? rawTyping : 5;

  if (!commentText.trim()) {
    res.status(400).json({ error: 'Comment text is required.' });
    return;
  }

  const ipAddress = getClientIp(req);
  const [geo, intel] = await Promise.all([
    resolveGeoFromIp(ipAddress),
    Promise.resolve(analyzeCommentIntelligence(commentText, typingDurationSeconds)),
  ]);

  res.json({
    ipAddress,
    countryName: geo.countryName,
    countryCode: geo.countryCode,
    cityName: geo.cityName,
    isSuspectedAiOrBot: intel.isSuspectedAiOrBot,
    aiConfidenceScore: intel.aiConfidenceScore,
    detectionReason: intel.detectionReason,
  });
});

app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'The academic assistant service is not configured yet. Please contact admissions at +251 917 089 715, WhatsApp/Telegram +251 956 572 400, or biblecollegeissachor@gmail.com.',
    });
    return;
  }

  const rawMessage = req.body?.message;
  const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
  const chatMode = typeof req.body?.mode === 'string' ? req.body.mode : 'general';
  if (typeof rawMessage !== 'string' || rawMessage.trim().length === 0) {
    res.status(400).json({ error: 'Please enter a question before sending.' });
    return;
  }

  const message = rawMessage.trim().slice(0, 2000);
  const recentContext = rawHistory
    .slice(-8)
    .filter(
      (item: unknown): item is { role: string; text: string } =>
        item !== null &&
        typeof item === 'object' &&
        'role' in item &&
        'text' in item &&
        typeof (item as { role: unknown }).role === 'string' &&
        typeof (item as { text: unknown }).text === 'string'
    )
    .map((item: { role: string; text: string }) => {
      const label = item.role === 'user' ? 'Student' : 'Assistant';
      return `${label}: ${item.text.slice(0, 800)}`;
    })
    .join('\n');

  const modeHint =
    chatMode === 'study'
      ? '[Context: Academic Theology & Bible Study Tutoring]\n'
      : chatMode === 'admissions'
      ? '[Context: Admissions, E-Learning/Class Learning, Tuition & Scholarships]\n'
      : '';

  const inputPrompt = recentContext
    ? `${modeHint}Recent conversation:\n${recentContext}\n\nStudent: ${message}`
    : `${modeHint}${message}`;

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: IBC_SYSTEM_INSTRUCTION,
      input: inputPrompt,
      store: false,
    });

    const reply = interaction.output_text || '';
    if (!reply.trim()) {
      res.status(502).json({ error: 'No response was returned. Please try again.' });
      return;
    }

    res.json({ reply });
  } catch (err) {
    console.error('IBC chat error:', err);
    res.status(500).json({
      error: 'Unable to reach the assistant right now. Please try again shortly or reach admissions on +251 917 089 715 / WhatsApp & Telegram +251 956 572 400.',
    });
  }
});

// --- Real-Time WebSocket Hub (/campusCommHub) for Messages, Official Letters, Alarms & WebRTC Audio Calls ---
interface HubClientMeta {
  ws: WebSocket;
  uid: string;
  displayName: string;
  staffRole: VerifiedStaffRole;
  approved: boolean;
}

const hubClients = new Map<WebSocket, HubClientMeta>();
const wss = new WebSocketServer({ server: httpServer, path: '/campusCommHub' });

function isStaffOrAdminRole(role: VerifiedStaffRole): boolean {
  return role === 'superadmin' || role === 'admin' || role === 'staff' || role === 'cashier';
}

function sendWsJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function pushWebSocketToUser(targetUid: string, payload: Record<string, unknown>) {
  for (const meta of hubClients.values()) {
    if (meta.uid === targetUid) {
      sendWsJson(meta.ws, payload);
    }
  }
}

function broadcastPresenceList() {
  const uniqueStaff = new Map<string, { uid: string; displayName: string; staffRole: VerifiedStaffRole }>();
  for (const meta of hubClients.values()) {
    if (isStaffOrAdminRole(meta.staffRole)) {
      uniqueStaff.set(meta.uid, {
        uid: meta.uid,
        displayName: meta.displayName,
        staffRole: meta.staffRole,
      });
    }
  }
  const staffList = Array.from(uniqueStaff.values());
  for (const meta of hubClients.values()) {
    sendWsJson(meta.ws, { type: 'PresenceList', onlineStaff: staffList });
  }
}

wss.on('connection', (ws) => {
  let authedMeta: HubClientMeta | null = null;
  const authTimeout = setTimeout(() => {
    if (!authedMeta && ws.readyState === WebSocket.OPEN) {
      ws.close(4001, 'Authentication timeout');
    }
  }, 10000);

  ws.on('message', async (rawData) => {
    try {
      const msg = JSON.parse(String(rawData)) as Record<string, unknown>;
      const type = String(msg.type || '');

      if (type === 'auth') {
        const token = String(msg.token || '');
        const identity = await resolveCallerIdentity(token);
        if (!identity) {
          sendWsJson(ws, { type: 'AuthError', error: 'Invalid or expired authentication token.' });
          ws.close(4003, 'Unauthorized');
          return;
        }
        authedMeta = {
          ws,
          uid: identity.uid,
          displayName: identity.displayName,
          staffRole: identity.staffRole,
          approved: identity.approved,
        };
        hubClients.set(ws, authedMeta);
        clearTimeout(authTimeout);
        if (identity.staffRole === 'superadmin' || identity.staffRole === 'admin' || identity.staffRole === 'cashier') {
          cachedAdminBearerForWorker = identity.token;
          cachedAdminBearerExpMs = Date.now() + 45 * 60 * 1000;
        }
        sendWsJson(ws, {
          type: 'AuthOk',
          uid: identity.uid,
          displayName: identity.displayName,
          staffRole: identity.staffRole,
        });
        broadcastPresenceList();
        return;
      }

      if (!authedMeta) {
        sendWsJson(ws, { type: 'AuthError', error: 'Authenticate first.' });
        return;
      }

      // 1) Real-Time Chat / Official Letter Relay
      if (type === 'BroadcastCommunication') {
        const target = String(msg.recipientTarget || '');
        const payload = {
          type: 'ReceiveCommunication',
          commId: String(msg.commId || ''),
          senderId: authedMeta.uid,
          senderName: authedMeta.displayName,
          senderRole: authedMeta.staffRole,
          recipientTarget: target,
          messageType: String(msg.messageType || 'CHAT'),
          referenceNumber: String(msg.referenceNumber || ''),
          subject: String(msg.subject || ''),
          bodyContent: String(msg.bodyContent || ''),
          sentAtIso: new Date().toISOString(),
        };

        const callerIsStaff = isStaffOrAdminRole(authedMeta.staffRole);
        if (!callerIsStaff && !authedMeta.approved) return;

        for (const client of hubClients.values()) {
          if (target === 'ALL_USERS' && callerIsStaff) {
            sendWsJson(client.ws, payload);
          } else if (
            callerIsStaff &&
            (target === 'ALL_ADMINS' || target === 'ALL_STAFF' || target === 'ALL_TEACHERS') &&
            isStaffOrAdminRole(client.staffRole)
          ) {
            sendWsJson(client.ws, payload);
          } else if (client.uid === target || client.uid === authedMeta.uid) {
            sendWsJson(client.ws, payload);
          }
        }
        return;
      }

      // 2) WebRTC Audio Call Signaling (Admin <-> Admin / Staff only)
      if (!isStaffOrAdminRole(authedMeta.staffRole)) {
        return;
      }

      if (type === 'StartAudioCall') {
        const targetUserId = String(msg.targetUserId || '');
        if (!targetUserId || !msg.sdpOffer) return;
        for (const client of hubClients.values()) {
          if (client.uid === targetUserId && isStaffOrAdminRole(client.staffRole)) {
            sendWsJson(client.ws, {
              type: 'IncomingAudioCall',
              callerId: authedMeta.uid,
              callerName: authedMeta.displayName,
              callerRole: authedMeta.staffRole,
              sdpOffer: msg.sdpOffer,
            });
          }
        }
        return;
      }

      if (type === 'AnswerAudioCall') {
        const callerId = String(msg.callerId || '');
        if (!callerId || !msg.sdpAnswer) return;
        pushWebSocketToUser(callerId, {
          type: 'AudioCallAnswered',
          responderId: authedMeta.uid,
          responderName: authedMeta.displayName,
          sdpAnswer: msg.sdpAnswer,
        });
        return;
      }

      if (type === 'RejectAudioCall') {
        const callerId = String(msg.callerId || '');
        if (!callerId) return;
        pushWebSocketToUser(callerId, {
          type: 'AudioCallRejected',
          responderId: authedMeta.uid,
          responderName: authedMeta.displayName,
        });
        return;
      }

      if (type === 'SendIceCandidate') {
        const targetUserId = String(msg.targetUserId || '');
        if (!targetUserId || !msg.candidate) return;
        pushWebSocketToUser(targetUserId, {
          type: 'ReceiveIceCandidate',
          fromUserId: authedMeta.uid,
          candidate: msg.candidate,
        });
        return;
      }

      if (type === 'EndAudioCall') {
        const targetUserId = String(msg.targetUserId || '');
        if (!targetUserId) return;
        pushWebSocketToUser(targetUserId, {
          type: 'AudioCallEnded',
          fromUserId: authedMeta.uid,
        });
      }
    } catch {
      // ignore malformed socket packets
    }
  });

  ws.on('close', () => {
    clearTimeout(authTimeout);
    if (hubClients.has(ws)) {
      hubClients.delete(ws);
      broadcastPresenceList();
    }
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Issachar Bible College server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
