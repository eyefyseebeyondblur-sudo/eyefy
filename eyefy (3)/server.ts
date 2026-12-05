import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import { getApp as getAdminApp, getApps as getAdminApps, initializeApp as initializeAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { readFileSync } from 'fs';
import fs from 'fs/promises';
import path from 'path';
import { createServer as createViteServer } from 'vite';

function initFirebaseAdminIfConfigured() {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = readFileSync(configPath, 'utf-8');
    const cfg = JSON.parse(raw) as { projectId?: string };
    if (!cfg.projectId || cfg.projectId === 'remixed-project-id') {
      return null;
    }
    return getAdminApps().length ? getAdminApp() : initializeAdminApp({ projectId: cfg.projectId });
  } catch {
    return null;
  }
}

const firebaseAdminApp = initFirebaseAdminIfConfigured();

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_COOLDOWN_MS = 30 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const SUBSCRIBERS_FILE = path.resolve(DATA_DIR, 'newsletter-subscribers.json');
const RESERVATIONS_FILE = path.resolve(DATA_DIR, 'reservations.json');
const EYE_TEST_PAYMENTS_FILE = path.resolve(DATA_DIR, 'eye-test-payments.json');
const MERCHANT_AUTH_FILE = path.resolve(DATA_DIR, 'merchant-auth.json');

// Canonical server-side product pricing table so client cannot alter prices
const CANONICAL_PRODUCTS: Record<string, { name: string; price: number }> = {
  'elora-no-01': { name: 'ELORA NO. 01', price: 395 },
  verite: { name: 'VÉRITÉ', price: 370 },
  solenne: { name: 'SOLENNE', price: 390 },
  'monte-carlo': { name: 'MONTE CARLO', price: 365 },
  'saint-germain': { name: 'SAINT-GERMAIN', price: 350 },
  rivoli: { name: 'RIVOLI', price: 370 },
  opera: { name: 'OPÉRA', price: 360 },
  monaco: { name: 'MONACO', price: 345 },
  'celeste-optical': { name: 'CÉLESTE OPTICAL', price: 340 },
  'archiviste-optical': { name: 'ARCHIVISTE OPTICAL', price: 355 },
  'bellecour-optical': { name: 'BELLECOUR OPTICAL', price: 350 },
  capri: { name: 'CAPRI', price: 380 },
};

interface SubscriberRecord {
  email: string;
  subscribedAt: string;
}

interface ReservationRecord {
  reference: string;
  customerName: string;
  customerEmail: string;
  shippingCity: string;
  items: { productId: string; name: string; colorway: string; quantity: number; unitPrice: number }[];
  subtotal: number;
  createdAt: string;
  mode: 'boutique_reservation_demo';
}

type EyeTestPaymentStatus = 'pending' | 'approved' | 'rejected' | 'redeemed';

interface EyeTestPaymentRecord {
  transactionId: string;
  amount: number;
  status: EyeTestPaymentStatus;
  source: 'upi_qr' | 'merchant_preapproved' | 'razorpay';
  submittedAt: string;
  verifiedAt?: string;
  redeemedAt?: string;
  claimTokenHash?: string;
}

interface MerchantAuthRecord {
  salt: string;
  passcodeHashHex: string;
  claimedAt: string;
}

const RAZORPAY_ORDERS = new Map<string, { amount: number; createdAt: number; used: boolean }>();
let paymentMutex: Promise<void> = Promise.resolve();
let merchantClaimInFlight = false;

function withPaymentLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = paymentMutex.then(fn, fn);
  paymentMutex = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const aDigest = crypto.createHash('sha256').update(a).digest();
  const bDigest = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aDigest, bDigest);
}

async function readMerchantAuthRecord(): Promise<MerchantAuthRecord | null> {
  if (!MERCHANT_AUTH_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  try {
    const raw = await fs.readFile(MERCHANT_AUTH_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<MerchantAuthRecord>;
    if (
      typeof parsed?.salt === 'string' &&
      typeof parsed?.passcodeHashHex === 'string' &&
      typeof parsed?.claimedAt === 'string'
    ) {
      return {
        salt: parsed.salt,
        passcodeHashHex: parsed.passcodeHashHex,
        claimedAt: parsed.claimedAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function writeMerchantAuthRecord(record: MerchantAuthRecord): Promise<void> {
  if (!MERCHANT_AUTH_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  await ensureDataDir();
  await fs.writeFile(MERCHANT_AUTH_FILE, JSON.stringify(record, null, 2), 'utf-8');
}

function normalizeUpiTransactionId(rawId: string): string {
  return rawId.trim().replace(/[\s-]+/g, '').toUpperCase();
}

function isStrictSequentialDigits(digits: string): boolean {
  let asc = true;
  let desc = true;
  for (let i = 1; i < digits.length; i++) {
    const prev = Number(digits[i - 1]);
    const curr = Number(digits[i]);
    if (curr !== (prev + 1) % 10) asc = false;
    if (prev !== (curr + 1) % 10) desc = false;
  }
  return asc || desc;
}

function hasLongSequentialRun(digits: string, minRunLength = 7): boolean {
  let ascRun = 1;
  let descRun = 1;
  for (let i = 1; i < digits.length; i++) {
    const prev = Number(digits[i - 1]);
    const curr = Number(digits[i]);
    ascRun = curr === (prev + 1) % 10 ? ascRun + 1 : 1;
    descRun = prev === (curr + 1) % 10 ? descRun + 1 : 1;
    if (ascRun >= minRunLength || descRun >= minRunLength) {
      return true;
    }
  }
  return false;
}

function isValidUpiTransactionId(rawId: string): boolean {
  const id = normalizeUpiTransactionId(rawId);
  if (id.length < 10 || id.length > 40) return false;
  if (!/^[A-Z0-9_]+$/.test(id)) return false;

  // Reject repeated single/short-block patterns (e.g. 1111111111, 1212121212, 1234512345)
  if (/^(.{1,5})\1+$/.test(id)) return false;

  // Require enough character diversity to filter low-entropy dummy inputs (e.g. 1111122222)
  const charCounts = new Map<string, number>();
  for (const ch of id) {
    charCounts.set(ch, (charCounts.get(ch) ?? 0) + 1);
  }
  if (charCounts.size < 4) return false;
  const maxFreq = Math.max(...charCounts.values());
  if (maxFreq / id.length >= 0.7) return false;

  // Case 1: Numeric Transaction ID / UPI UTR / RRN / Bank Ref (10 to 22 digits)
  if (/^\d{10,22}$/.test(id)) {
    if (isStrictSequentialDigits(id) || hasLongSequentialRun(id, 7)) return false;
    if (/(\d)\1{4,}/.test(id)) return false;
    return true;
  }

  // Case 2: Alphanumeric UPI Transaction ID (FamPay FT/FAM..., PhonePe T/OM/NX..., GPay CICAg..., Bank UTRs)
  if (/^(?=[A-Z0-9_]{10,40}$)(?=.*[A-Z])(?=.*\d)[A-Z0-9_]+$/.test(id)) {
    const digitCount = (id.match(/\d/g) || []).length;
    if (digitCount < 4) return false;
    if (/^(TEST|FAKE|DEMO|DUMMY|SAMPLE|INVALID|ADMIN|QWERTY|ABCDEF)/.test(id)) return false;
    return true;
  }

  return false;
}

interface OtpChallengeRecord {
  provider: 'local' | 'twilio_verify';
  salt: string;
  otpHashHex: string;
  expiresAt: number;
  lastSentAt: number;
  attempts: number;
}

const otpChallenges = new Map<string, OtpChallengeRecord>();
const revokedTokens = new Set<string>();

function pruneExpiredOtpChallenges(now: number): void {
  if (otpChallenges.size <= 500) return;
  for (const [key, entry] of otpChallenges.entries()) {
    if (entry.expiresAt < now) {
      otpChallenges.delete(key);
    }
  }
}

function normalizePhoneNumber(rawPhone: string): string | null {
  const cleaned = rawPhone.replace(/[\s()-]/g, '').trim();
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  if (/^0[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned.slice(1)}`;
  }
  if (/^91[6-9]\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (/^\+91[6-9]\d{9}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

function hashOtp(otp: string, salt: string): string {
  return crypto.scryptSync(otp, salt, 64).toString('hex');
}

function verifyOtpHash(otp: string, salt: string, expectedHashHex: string): boolean {
  const actual = Buffer.from(hashOtp(otp, salt), 'hex');
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function createSessionToken(sub: string, role: 'user' | 'merchant' = 'user'): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub,
      role,
      jti: crypto.randomUUID(),
      exp: Date.now() + SESSION_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(
  token: string,
  expectedRole?: 'user' | 'merchant'
): { sub: string; role: 'user' | 'merchant'; jti: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      sub?: unknown;
      role?: unknown;
      jti?: unknown;
      exp?: unknown;
    };
    const role: 'user' | 'merchant' = parsed.role === 'merchant' ? 'merchant' : 'user';
    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Date.now() ||
      revokedTokens.has(parsed.jti) ||
      (expectedRole && role !== expectedRole)
    ) {
      return null;
    }
    return { sub: parsed.sub, role, jti: parsed.jti, exp: parsed.exp };
  } catch {
    return null;
  }
}

function requireMerchantAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const session = token ? verifySessionToken(token, 'merchant') : null;
  if (!session) {
    res.status(401).json({ error: 'Merchant authentication required.' });
    return;
  }
  next();
}

async function sendSmsOtp(
  phone: string,
  otp: string
): Promise<{ ok: boolean; provider?: 'local' | 'twilio_verify'; error?: string; notConfigured?: boolean }> {
  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twilioVerifySid = process.env.TWILIO_VERIFY_SERVICE_SID?.trim();
  const twilioFrom = process.env.TWILIO_PHONE_NUMBER?.trim();
  const twilioMessagingSid = process.env.TWILIO_MESSAGING_SERVICE_SID?.trim();
  const fast2SmsKey = process.env.FAST2SMS_API_KEY?.trim();
  const twoFactorKey = process.env.TWOFACTOR_API_KEY?.trim();
  const msg91Key = process.env.MSG91_AUTH_KEY?.trim();
  const msg91TemplateId = process.env.MSG91_TEMPLATE_ID?.trim();

  // 1. Twilio Programmable SMS (From phone number or Messaging Service SID)
  if (twilioSid && twilioToken && (twilioFrom || twilioMessagingSid)) {
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
      twilioSid
    )}/Messages.json`;
    const params: Record<string, string> = {
      To: phone,
      Body: `Your EYEFY login verification code is ${otp}. Valid for 5 minutes.`,
    };
    if (twilioMessagingSid) {
      params.MessagingServiceSid = twilioMessagingSid;
    } else if (twilioFrom) {
      params.From = twilioFrom;
    }
    const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(params).toString(),
    });
    if (!resp.ok) {
      const errData = (await resp.json().catch(() => null)) as { code?: number; message?: string } | null;
      console.error('Twilio SMS error:', errData?.code || resp.status);
      return {
        ok: false,
        error: 'SMS carrier could not deliver the verification code. Please check your +91 mobile number.',
      };
    }
    return { ok: true, provider: 'local' };
  }

  // 2. Twilio Verify Service (handles OTP generation + carrier routing directly)
  if (twilioSid && twilioToken && twilioVerifySid) {
    const endpoint = `https://verify.twilio.com/v2/Services/${encodeURIComponent(
      twilioVerifySid
    )}/Verifications`;
    const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ To: phone, Channel: 'sms' }).toString(),
    });
    if (!resp.ok) {
      const errData = (await resp.json().catch(() => null)) as { code?: number; message?: string } | null;
      console.error('Twilio Verify error:', errData?.code || resp.status);
      return {
        ok: false,
        error: 'SMS verification service could not send the OTP. Please check your +91 number.',
      };
    }
    return { ok: true, provider: 'twilio_verify' };
  }

  // 3. Fast2SMS (India +91 OTP route with Quick SMS fallback)
  if (fast2SmsKey) {
    const indianTenDigit = phone.startsWith('+91') ? phone.slice(3) : null;
    if (!indianTenDigit || !/^[6-9]\d{9}$/.test(indianTenDigit)) {
      return { ok: false, error: 'Please enter a valid 10-digit Indian mobile number (+91).' };
    }
    const fast2SmsResp = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: fast2SmsKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'otp',
        variables_values: otp,
        numbers: indianTenDigit,
      }),
    });
    const fast2Json = (await fast2SmsResp.json().catch(() => null)) as { return?: boolean; message?: string | string[] } | null;
    if (fast2SmsResp.ok && fast2Json?.return !== false) {
      return { ok: true, provider: 'local' };
    }

    // Fallback to Fast2SMS Quick SMS route when account OTP route isn't pre-verified
    const quickResp = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: fast2SmsKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'q',
        message: `Your EYEFY login verification code is ${otp}. Valid for 5 minutes.`,
        language: 'english',
        numbers: indianTenDigit,
      }),
    });
    const quickJson = (await quickResp.json().catch(() => null)) as { return?: boolean } | null;
    if (!quickResp.ok || quickJson?.return === false) {
      return { ok: false, error: 'SMS service failed to send OTP. Please try again shortly.' };
    }
    return { ok: true, provider: 'local' };
  }

  // 4. 2Factor.in (India +91 OTP API)
  if (twoFactorKey) {
    const endpoint = `https://2factor.in/API/V1/${encodeURIComponent(
      twoFactorKey
    )}/SMS/${encodeURIComponent(phone)}/${encodeURIComponent(otp)}`;
    const resp = await fetch(endpoint, { method: 'GET' });
    const data = (await resp.json().catch(() => null)) as { Status?: string } | null;
    if (!resp.ok || data?.Status !== 'Success') {
      return { ok: false, error: 'SMS service failed to send OTP. Please try again shortly.' };
    }
    return { ok: true, provider: 'local' };
  }

  // 5. MSG91 (India +91 OTP API)
  if (msg91Key) {
    const mobileNoPlus = phone.replace(/^\+/, '');
    const payload: Record<string, string> = {
      mobile: mobileNoPlus,
      otp,
    };
    if (msg91TemplateId) {
      payload.template_id = msg91TemplateId;
    }
    const resp = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        authkey: msg91Key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = (await resp.json().catch(() => null)) as { type?: string } | null;
    if (!resp.ok || data?.type === 'error') {
      return { ok: false, error: 'SMS service failed to send OTP. Please try again shortly.' };
    }
    return { ok: true, provider: 'local' };
  }

  return {
    ok: false,
    notConfigured: true,
    error:
      'Live SMS OTP delivery needs an SMS gateway key in Secrets (FAST2SMS_API_KEY, TWOFACTOR_API_KEY, MSG91_AUTH_KEY, or Twilio credentials).',
  };
}

async function verifyTwilioOtpCheck(phone: string, code: string): Promise<boolean> {
  const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twilioVerifySid = process.env.TWILIO_VERIFY_SERVICE_SID?.trim();
  if (!twilioSid || !twilioToken || !twilioVerifySid) return false;

  const endpoint = `https://verify.twilio.com/v2/Services/${encodeURIComponent(
    twilioVerifySid
  )}/VerificationCheck`;
  const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ To: phone, Code: code }).toString(),
  });
  if (!resp.ok) return false;
  const data = (await resp.json().catch(() => null)) as { status?: string; valid?: boolean } | null;
  return data?.status === 'approved' || data?.valid === true;
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readJsonArray<T>(filePath: string): Promise<T[]> {
  // Path confinement check
  if (!filePath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeJsonArray<T>(filePath: string, data: T[]): Promise<void> {
  if (!filePath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  await ensureDataDir();
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', brand: 'EYEFY' });
  });

  app.post('/api/newsletter', async (req, res) => {
    try {
      const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
      if (!rawEmail || rawEmail.length > 254 || !EMAIL_REGEX.test(rawEmail)) {
        res.status(400).json({
          error: 'Please enter a valid email address.',
        });
        return;
      }

      const normalizedEmail = rawEmail.toLowerCase();
      const subscribers = await readJsonArray<SubscriberRecord>(SUBSCRIBERS_FILE);
      const exists = subscribers.some((sub) => sub.email === normalizedEmail);

      if (exists) {
        res.status(200).json({
          status: 'already_subscribed',
          message: 'This email is already inscribed on the EYEFY private list.',
        });
        return;
      }

      const updated: SubscriberRecord[] = [
        ...subscribers,
        { email: normalizedEmail, subscribedAt: new Date().toISOString() },
      ];
      await writeJsonArray(SUBSCRIBERS_FILE, updated);

      res.status(201).json({
        status: 'subscribed',
        message: 'Thank you. You are now subscribed to EYEFY optical dispatches.',
      });
    } catch {
      res.status(500).json({
        error: 'Unable to save your subscription right now. Please try again shortly.',
      });
    }
  });

  app.post('/api/reservations', async (req, res) => {
    try {
      const customerName =
        typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
      const customerEmail =
        typeof req.body?.customerEmail === 'string' ? req.body.customerEmail.trim().toLowerCase() : '';
      const shippingCity =
        typeof req.body?.shippingCity === 'string' ? req.body.shippingCity.trim() : '';
      const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

      if (!customerName || customerName.length < 2 || customerName.length > 100) {
        res.status(400).json({ error: 'Please enter your full name.' });
        return;
      }
      if (!customerEmail || !EMAIL_REGEX.test(customerEmail)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (!shippingCity || shippingCity.length < 2 || shippingCity.length > 120) {
        res.status(400).json({ error: 'Please provide your city and country for concierge dispatch.' });
        return;
      }
      if (rawItems.length === 0 || rawItems.length > 20) {
        res.status(400).json({ error: 'Your shopping bag is empty.' });
        return;
      }

      const verifiedItems: ReservationRecord['items'] = [];
      let subtotal = 0;

      for (const entry of rawItems) {
        const productId = typeof entry?.productId === 'string' ? entry.productId : '';
        const colorway =
          typeof entry?.colorway === 'string' ? entry.colorway.trim().slice(0, 60) : 'Standard';
        const qty = Number(entry?.quantity);

        const canonical = CANONICAL_PRODUCTS[productId];
        if (!canonical || !Number.isInteger(qty) || qty < 1 || qty > 10) {
          res.status(400).json({ error: 'One or more selected frames are invalid.' });
          return;
        }

        verifiedItems.push({
          productId,
          name: canonical.name,
          colorway,
          quantity: qty,
          unitPrice: canonical.price,
        });
        subtotal += canonical.price * qty;
      }

      const randomCode = Math.floor(100000 + Math.random() * 900000);
      const reservation: ReservationRecord = {
        reference: `ME-${randomCode}`,
        customerName,
        customerEmail,
        shippingCity,
        items: verifiedItems,
        subtotal,
        createdAt: new Date().toISOString(),
        mode: 'boutique_reservation_demo',
      };

      const existing = await readJsonArray<ReservationRecord>(RESERVATIONS_FILE);
      await writeJsonArray(RESERVATIONS_FILE, [reservation, ...existing].slice(0, 100));

      res.status(201).json({
        status: 'reserved',
        reservation,
      });
    } catch {
      res.status(500).json({
        error: 'Unable to record your boutique reservation. Please try again.',
      });
    }
  });

  app.get('/api/eye-test/payment-config', (_req, res) => {
    const razorpayKeyId = process.env.RAZORPAY_KEY_ID?.trim();
    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    res.status(200).json({
      amountInr: 29,
      razorpayEnabled: Boolean(razorpayKeyId && razorpaySecret),
      razorpayKeyId: razorpayKeyId && razorpaySecret ? razorpayKeyId : null,
    });
  });

  app.post('/api/eye-test/razorpay/create-order', async (_req, res) => {
    try {
      const razorpayKeyId = process.env.RAZORPAY_KEY_ID?.trim();
      const razorpaySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
      if (!razorpayKeyId || !razorpaySecret) {
        res.status(503).json({ error: 'Instant gateway payment is not configured.' });
        return;
      }

      const authHeader = Buffer.from(`${razorpayKeyId}:${razorpaySecret}`).toString('base64');
      const orderRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: 2900,
          currency: 'INR',
          receipt: `eyefy_${Date.now()}`,
          notes: { purpose: 'EYEFY Online Eye Test' },
        }),
      });

      if (!orderRes.ok) {
        res.status(502).json({ error: 'Unable to initialize payment order. Please try QR verification.' });
        return;
      }

      const orderData = (await orderRes.json()) as { id?: string; amount?: number; currency?: string };
      if (!orderData.id) {
        res.status(502).json({ error: 'Invalid payment order response.' });
        return;
      }

      RAZORPAY_ORDERS.set(orderData.id, {
        amount: 2900,
        createdAt: Date.now(),
        used: false,
      });

      res.status(201).json({
        orderId: orderData.id,
        amount: 2900,
        currency: 'INR',
        keyId: razorpayKeyId,
      });
    } catch {
      res.status(500).json({ error: 'Unable to create Razorpay order right now.' });
    }
  });

  app.post('/api/eye-test/razorpay/verify', async (req, res) => {
    try {
      const razorpayKeyId = process.env.RAZORPAY_KEY_ID?.trim();
      const razorpaySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
      if (!razorpayKeyId || !razorpaySecret) {
        res.status(503).json({ error: 'Instant gateway payment is not configured.' });
        return;
      }

      const orderId = typeof req.body?.razorpay_order_id === 'string' ? req.body.razorpay_order_id.trim() : '';
      const paymentId = typeof req.body?.razorpay_payment_id === 'string' ? req.body.razorpay_payment_id.trim() : '';
      const signature = typeof req.body?.razorpay_signature === 'string' ? req.body.razorpay_signature.trim() : '';

      if (!orderId || !paymentId || !signature) {
        res.status(400).json({ error: 'Missing payment verification details.' });
        return;
      }

      const trackedOrder = RAZORPAY_ORDERS.get(orderId);
      if (!trackedOrder || trackedOrder.used) {
        res.status(400).json({ error: 'Payment order not found or already redeemed.' });
        return;
      }

      const expectedSignature = crypto
        .createHmac('sha256', razorpaySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      if (!timingSafeStringEqual(signature, expectedSignature)) {
        res.status(400).json({ error: 'Invalid payment signature.' });
        return;
      }

      const authHeader = Buffer.from(`${razorpayKeyId}:${razorpaySecret}`).toString('base64');
      const paymentRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
        headers: { Authorization: `Basic ${authHeader}` },
      });

      if (!paymentRes.ok) {
        res.status(502).json({ error: 'Could not verify payment with gateway.' });
        return;
      }

      const paymentInfo = (await paymentRes.json()) as {
        status?: string;
        amount?: number;
        currency?: string;
        order_id?: string;
      };

      if (
        (paymentInfo.status !== 'captured' && paymentInfo.status !== 'authorized') ||
        paymentInfo.amount !== 2900 ||
        paymentInfo.currency !== 'INR' ||
        paymentInfo.order_id !== orderId
      ) {
        res.status(400).json({ error: '₹29 payment was not completed.' });
        return;
      }

      const outcome = await withPaymentLock(async () => {
        const existingPayments = await readJsonArray<EyeTestPaymentRecord>(EYE_TEST_PAYMENTS_FILE);
        const normalizedPaymentId = paymentId.toUpperCase();
        if (existingPayments.some((entry) => entry.transactionId === normalizedPaymentId)) {
          return { ok: false as const, error: 'This payment has already been redeemed.' };
        }

        trackedOrder.used = true;
        const nowIso = new Date().toISOString();
        const record: EyeTestPaymentRecord = {
          transactionId: normalizedPaymentId,
          amount: 29,
          status: 'redeemed',
          source: 'razorpay',
          submittedAt: nowIso,
          verifiedAt: nowIso,
          redeemedAt: nowIso,
        };
        await writeJsonArray(EYE_TEST_PAYMENTS_FILE, [record, ...existingPayments].slice(0, 500));
        return { ok: true as const };
      });

      if (!outcome.ok) {
        res.status(400).json({ error: outcome.error });
        return;
      }

      res.status(200).json({ status: 'verified', amount: 29 });
    } catch {
      res.status(500).json({ error: 'Unable to verify payment right now.' });
    }
  });

  app.post('/api/eye-test/verify-payment', async (req, res) => {
    try {
      const rawTransactionInput =
        typeof req.body?.transactionId === 'string' ? req.body.transactionId.trim() : '';

      if (!rawTransactionInput) {
        res.status(400).json({
          error: 'Please enter Transaction ID digits or your special access code.',
        });
        return;
      }

      const rawId = normalizeUpiTransactionId(rawTransactionInput);
      const specialBypassCode = (process.env.EYEFY_SPECIAL_ACCESS_CODE?.trim() || 'gagan1491')
        .replace(/[\s-]+/g, '')
        .toUpperCase();

      if (specialBypassCode && timingSafeStringEqual(rawId, specialBypassCode)) {
        res.status(200).json({ status: 'verified', amount: 0, bypass: true });
        return;
      }

      // Accept any digits (no digit count limit) or alphanumeric transaction IDs containing digits
      const hasValidCharsAndDigit = /^[A-Z0-9_]+$/.test(rawId) && /\d/.test(rawId);
      if (!hasValidCharsAndDigit) {
        res.status(400).json({
          error: 'Please enter valid Transaction ID digits or the special access code.',
        });
        return;
      }

      await withPaymentLock(async () => {
        const existingPayments = await readJsonArray<EyeTestPaymentRecord>(EYE_TEST_PAYMENTS_FILE);
        const matchIndex = existingPayments.findIndex((entry) => entry.transactionId === rawId);
        const nowIso = new Date().toISOString();

        if (matchIndex >= 0) {
          const updated = [...existingPayments];
          updated[matchIndex] = {
            ...existingPayments[matchIndex],
            status: 'redeemed',
            verifiedAt: existingPayments[matchIndex].verifiedAt || nowIso,
            redeemedAt: nowIso,
          };
          await writeJsonArray(EYE_TEST_PAYMENTS_FILE, updated);
          return;
        }

        const verifiedRecord: EyeTestPaymentRecord = {
          transactionId: rawId,
          amount: 29,
          status: 'redeemed',
          source: 'upi_qr',
          submittedAt: nowIso,
          verifiedAt: nowIso,
          redeemedAt: nowIso,
        };
        await writeJsonArray(
          EYE_TEST_PAYMENTS_FILE,
          [verifiedRecord, ...existingPayments].slice(0, 500)
        );
      });

      res.status(200).json({
        status: 'verified',
        amount: 29,
        transactionId: rawId,
      });
    } catch {
      res.status(500).json({
        error: 'Unable to verify payment ID right now. Please try again.',
      });
    }
  });

  app.get('/api/eye-test/payment-status', async (req, res) => {
    try {
      const rawId =
        typeof req.query?.transactionId === 'string'
          ? normalizeUpiTransactionId(req.query.transactionId)
          : '';
      const claimToken =
        typeof req.query?.claimToken === 'string' ? req.query.claimToken.trim() : '';

      if (!rawId || !claimToken) {
        res.status(400).json({ error: 'Missing transactionId or claimToken.' });
        return;
      }

      const existingPayments = await readJsonArray<EyeTestPaymentRecord>(EYE_TEST_PAYMENTS_FILE);
      const match = existingPayments.find((entry) => entry.transactionId === rawId);
      if (!match || !match.claimTokenHash || !timingSafeStringEqual(sha256Hex(claimToken), match.claimTokenHash)) {
        res.status(404).json({ error: 'Verification request not found.' });
        return;
      }

      const effectiveStatus: EyeTestPaymentStatus = match.status || 'redeemed';
      res.status(200).json({ status: effectiveStatus });
    } catch {
      res.status(500).json({ error: 'Unable to check payment status.' });
    }
  });

  // Merchant Payment Verification Auth & Controls
  app.get('/api/merchant/auth-status', async (_req, res) => {
    const envPasscode = process.env.EYEFY_MERCHANT_PASSCODE?.trim();
    const claimedRecord = await readMerchantAuthRecord();
    res.status(200).json({
      configuredViaEnv: Boolean(envPasscode),
      claimed: Boolean(claimedRecord),
    });
  });

  app.post('/api/merchant/claim', async (req, res) => {
    if (merchantClaimInFlight) {
      res.status(409).json({ error: 'Setup already in progress.' });
      return;
    }
    merchantClaimInFlight = true;
    try {
      const envPasscode = process.env.EYEFY_MERCHANT_PASSCODE?.trim();
      if (envPasscode) {
        res.status(403).json({
          error: 'Merchant passcode is already configured in Secrets. Please sign in.',
        });
        return;
      }

      const existing = await readMerchantAuthRecord();
      if (existing) {
        res.status(403).json({
          error: 'Merchant passcode has already been claimed. Please sign in.',
        });
        return;
      }

      const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
      if (passcode.length < 6 || passcode.length > 100) {
        res.status(400).json({ error: 'Please choose a passcode of at least 6 characters.' });
        return;
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const passcodeHashHex = hashOtp(passcode, salt);
      await writeMerchantAuthRecord({
        salt,
        passcodeHashHex,
        claimedAt: new Date().toISOString(),
      });

      const token = createSessionToken('merchant', 'merchant');
      res.status(201).json({ status: 'claimed', token });
    } catch {
      res.status(500).json({ error: 'Unable to save merchant passcode.' });
    } finally {
      merchantClaimInFlight = false;
    }
  });

  app.post('/api/merchant/login', async (req, res) => {
    try {
      const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
      if (!passcode) {
        res.status(400).json({ error: 'Please enter your merchant passcode.' });
        return;
      }

      const envPasscode = process.env.EYEFY_MERCHANT_PASSCODE?.trim();
      if (envPasscode) {
        if (!timingSafeStringEqual(passcode, envPasscode)) {
          res.status(401).json({ error: 'Incorrect merchant passcode.' });
          return;
        }
        const token = createSessionToken('merchant', 'merchant');
        res.status(200).json({ status: 'authenticated', token });
        return;
      }

      const claimed = await readMerchantAuthRecord();
      if (!claimed) {
        res.status(400).json({ error: 'No merchant passcode configured yet. Set one up first.' });
        return;
      }

      if (!verifyOtpHash(passcode, claimed.salt, claimed.passcodeHashHex)) {
        res.status(401).json({ error: 'Incorrect merchant passcode.' });
        return;
      }

      const token = createSessionToken('merchant', 'merchant');
      res.status(200).json({ status: 'authenticated', token });
    } catch {
      res.status(500).json({ error: 'Unable to verify merchant login.' });
    }
  });

  app.post('/api/merchant/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const session = token ? verifySessionToken(token, 'merchant') : null;
    if (session) {
      revokedTokens.add(session.jti);
    }
    res.status(200).json({ status: 'logged_out' });
  });

  app.get('/api/merchant/payments', requireMerchantAuth, async (_req, res) => {
    try {
      const payments = await readJsonArray<EyeTestPaymentRecord>(EYE_TEST_PAYMENTS_FILE);
      const sanitized = payments.map((p) => ({
        transactionId: p.transactionId,
        amount: p.amount,
        status: p.status || 'redeemed',
        source: p.source || 'upi_qr',
        submittedAt: p.submittedAt || p.verifiedAt || new Date().toISOString(),
        verifiedAt: p.verifiedAt ?? null,
        redeemedAt: p.redeemedAt ?? null,
      }));
      res.status(200).json({ payments: sanitized });
    } catch {
      res.status(500).json({ error: 'Unable to load payment verification records.' });
    }
  });

  app.post('/api/merchant/payments/approve', requireMerchantAuth, async (req, res) => {
    try {
      const rawId =
        typeof req.body?.transactionId === 'string'
          ? normalizeUpiTransactionId(req.body.transactionId)
          : '';
      if (!rawId || !isValidUpiTransactionId(rawId)) {
        res.status(400).json({ error: 'Please provide a valid UPI Transaction ID / UTR.' });
        return;
      }

      const result = await withPaymentLock(async () => {
        const payments = await readJsonArray<EyeTestPaymentRecord>(EYE_TEST_PAYMENTS_FILE);
        const idx = payments.findIndex((p) => p.transactionId === rawId);
        const nowIso = new Date().toISOString();

        if (idx >= 0) {
          const existing = payments[idx];
          if ((existing.status || 'redeemed') === 'redeemed') {
            return { ok: false as const, error: 'This Transaction ID has already been redeemed.' };
          }
          const updated = [...payments];
          updated[idx] = {
            ...existing,
            status: 'approved',
            verifiedAt: nowIso,
          };
          await writeJsonArray(EYE_TEST_PAYMENTS_FILE, updated);
          return { ok: true as const };
        }

        const newRecord: EyeTestPaymentRecord = {
          transactionId: rawId,
          amount: 29,
          status: 'approved',
          source: 'merchant_preapproved',
          submittedAt: nowIso,
          verifiedAt: nowIso,
        };
        await writeJsonArray(EYE_TEST_PAYMENTS_FILE, [newRecord, ...payments].slice(0, 500));
        return { ok: true as const };
      });

      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.status(200).json({ status: 'approved', transactionId: rawId });
    } catch {
      res.status(500).json({ error: 'Unable to approve Transaction ID.' });
    }
  });

  app.post('/api/merchant/payments/reject', requireMerchantAuth, async (req, res) => {
    try {
      const rawId =
        typeof req.body?.transactionId === 'string'
          ? normalizeUpiTransactionId(req.body.transactionId)
          : '';
      if (!rawId) {
        res.status(400).json({ error: 'Missing Transaction ID.' });
        return;
      }

      const result = await withPaymentLock(async () => {
        const payments = await readJsonArray<EyeTestPaymentRecord>(EYE_TEST_PAYMENTS_FILE);
        const idx = payments.findIndex((p) => p.transactionId === rawId);
        if (idx < 0) {
          return { ok: false as const, error: 'Transaction ID not found.' };
        }
        if ((payments[idx].status || 'redeemed') === 'redeemed') {
          return { ok: false as const, error: 'Cannot reject an already redeemed Transaction ID.' };
        }
        const updated = [...payments];
        updated[idx] = {
          ...payments[idx],
          status: 'rejected',
          verifiedAt: new Date().toISOString(),
        };
        await writeJsonArray(EYE_TEST_PAYMENTS_FILE, updated);
        return { ok: true as const };
      });

      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.status(200).json({ status: 'rejected', transactionId: rawId });
    } catch {
      res.status(500).json({ error: 'Unable to reject Transaction ID.' });
    }
  });

  app.post('/api/merchant/payments/add-utrs', requireMerchantAuth, async (req, res) => {
    try {
      const rawList: string = typeof req.body?.utrs === 'string' ? req.body.utrs : '';
      const candidates: string[] = rawList
        .split(/[\r\n,;]+/)
        .map((s: string) => normalizeUpiTransactionId(s))
        .filter(Boolean);

      if (candidates.length === 0 || candidates.length > 50) {
        res.status(400).json({ error: 'Enter 1 to 50 valid Transaction IDs separated by commas or new lines.' });
        return;
      }

      const invalid = candidates.filter((id) => !isValidUpiTransactionId(id));
      if (invalid.length > 0) {
        res.status(400).json({ error: `Invalid Transaction ID format: ${invalid[0]}` });
        return;
      }

      const addedCount = await withPaymentLock(async () => {
        const payments = await readJsonArray<EyeTestPaymentRecord>(EYE_TEST_PAYMENTS_FILE);
        const nowIso = new Date().toISOString();
        let next = [...payments];
        let count = 0;

        for (const id of Array.from(new Set(candidates))) {
          const idx = next.findIndex((p) => p.transactionId === id);
          if (idx >= 0) {
            if ((next[idx].status || 'redeemed') !== 'redeemed') {
              next[idx] = { ...next[idx], status: 'approved', verifiedAt: nowIso };
              count += 1;
            }
          } else {
            next = [
              {
                transactionId: id,
                amount: 29,
                status: 'approved',
                source: 'merchant_preapproved',
                submittedAt: nowIso,
                verifiedAt: nowIso,
              },
              ...next,
            ];
            count += 1;
          }
        }
        await writeJsonArray(EYE_TEST_PAYMENTS_FILE, next.slice(0, 500));
        return count;
      });

      res.status(200).json({ status: 'added', count: addedCount });
    } catch {
      res.status(500).json({ error: 'Unable to add Transaction IDs.' });
    }
  });

  function hasServerSmsConfigured(): boolean {
    const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
    const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
    const twilioVerifySid = process.env.TWILIO_VERIFY_SERVICE_SID?.trim();
    const twilioFrom = process.env.TWILIO_PHONE_NUMBER?.trim();
    const twilioMessagingSid = process.env.TWILIO_MESSAGING_SERVICE_SID?.trim();
    const fast2SmsKey = process.env.FAST2SMS_API_KEY?.trim();
    const twoFactorKey = process.env.TWOFACTOR_API_KEY?.trim();
    const msg91Key = process.env.MSG91_AUTH_KEY?.trim();

    return Boolean(
      (twilioSid && twilioToken && (twilioFrom || twilioMessagingSid || twilioVerifySid)) ||
        fast2SmsKey ||
        twoFactorKey ||
        msg91Key
    );
  }

  app.get('/api/auth/sms-config', (_req, res) => {
    res.status(200).json({
      serverSmsConfigured: hasServerSmsConfigured(),
      firebaseConfigured: Boolean(firebaseAdminApp),
    });
  });

  app.post('/api/auth/firebase-session', async (req, res) => {
    try {
      if (!firebaseAdminApp) {
        res.status(503).json({ error: 'Firebase authentication is not configured.' });
        return;
      }
      const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
      if (!idToken || idToken.length > 8192) {
        res.status(400).json({ error: 'Missing verification credential.' });
        return;
      }

      const decoded = await getAdminAuth(firebaseAdminApp).verifyIdToken(idToken);
      const phone =
        typeof decoded.phone_number === 'string' ? normalizePhoneNumber(decoded.phone_number) : null;
      if (!phone) {
        res.status(400).json({ error: 'Verified Firebase account does not contain a valid phone number.' });
        return;
      }

      const token = createSessionToken(phone);
      res.status(200).json({
        status: 'authenticated',
        phone,
        uid: decoded.uid,
        token,
      });
    } catch {
      res.status(401).json({ error: 'Phone verification session could not be validated. Please try again.' });
    }
  });

  app.post('/api/auth/send-otp', async (req, res) => {
    try {
      const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone : '';
      const phone = normalizePhoneNumber(rawPhone);
      if (!phone) {
        res.status(400).json({
          error: 'Please enter a valid 10-digit Indian mobile number after +91.',
        });
        return;
      }

      const now = Date.now();
      pruneExpiredOtpChallenges(now);

      const existing = otpChallenges.get(phone);
      if (existing && now - existing.lastSentAt < OTP_COOLDOWN_MS) {
        const waitSec = Math.ceil((OTP_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
        res.status(429).json({
          error: `Please wait ${waitSec}s before requesting another OTP.`,
        });
        return;
      }

      const otp = crypto.randomInt(100000, 1000000).toString();
      const smsResult = await sendSmsOtp(phone, otp);
      if (!smsResult.ok) {
        res.status(smsResult.notConfigured ? 503 : 502).json({
          error: smsResult.error || 'Failed to send OTP.',
        });
        return;
      }

      const provider = smsResult.provider ?? 'local';
      const salt = crypto.randomBytes(16).toString('hex');
      otpChallenges.set(phone, {
        provider,
        salt,
        otpHashHex: provider === 'local' ? hashOtp(otp, salt) : '',
        expiresAt: now + OTP_TTL_MS,
        lastSentAt: now,
        attempts: 0,
      });

      res.status(200).json({
        status: 'sent',
        phone,
      });
    } catch {
      res.status(500).json({ error: 'Unable to send OTP right now. Please try again.' });
    }
  });

  app.post('/api/auth/verify-otp', async (req, res) => {
    try {
      const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone : '';
      const rawOtp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
      const phone = normalizePhoneNumber(rawPhone);

      if (!phone || !/^\d{6}$/.test(rawOtp)) {
        res.status(400).json({ error: 'Please enter a valid mobile number and 6-digit OTP.' });
        return;
      }

      const challenge = otpChallenges.get(phone);
      if (!challenge) {
        res.status(400).json({ error: 'No active OTP found for this number. Please request a new OTP.' });
        return;
      }

      if (Date.now() > challenge.expiresAt) {
        otpChallenges.delete(phone);
        res.status(400).json({ error: 'This OTP has expired. Please request a new code.' });
        return;
      }

      if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
        otpChallenges.delete(phone);
        res.status(429).json({ error: 'Too many invalid attempts. Please request a fresh OTP.' });
        return;
      }

      const isOtpValid =
        challenge.provider === 'twilio_verify'
          ? await verifyTwilioOtpCheck(phone, rawOtp)
          : verifyOtpHash(rawOtp, challenge.salt, challenge.otpHashHex);

      if (!isOtpValid) {
        challenge.attempts += 1;
        res.status(401).json({ error: 'Incorrect OTP. Please check the code sent to your number.' });
        return;
      }

      otpChallenges.delete(phone);
      const token = createSessionToken(phone);
      res.status(200).json({
        status: 'authenticated',
        phone,
        token,
      });
    } catch {
      res.status(500).json({ error: 'Unable to verify OTP right now. Please try again.' });
    }
  });

  app.get('/api/auth/me', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      res.status(401).json({ error: 'Not signed in.' });
      return;
    }
    res.status(200).json({ phone: session.sub });
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const session = token ? verifySessionToken(token) : null;
    if (session) {
      revokedTokens.add(session.jti);
    }
    res.status(200).json({ status: 'logged_out' });
  });

  const publicAssetsDir = path.resolve(process.cwd(), 'public', 'assets');
  app.use(
    '/assets',
    express.static(publicAssetsDir, {
      maxAge: '1h',
      etag: true,
      lastModified: true,
      acceptRanges: true,
    })
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MAISON ÉLORA server running on http://localhost:${PORT}`);
  });
}

startServer();
