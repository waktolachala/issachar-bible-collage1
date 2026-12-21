import jsQR from 'jsqr';
import type { CurrencyCode, PaymentMethod } from './ibcService';

export interface ParsedTransactionQr {
  rawPayload: string;
  verificationUrl?: string;
  reference?: string;
  detectedMethod?: PaymentMethod;
  detectedAmount?: string;
  detectedCurrency?: CurrencyCode;
  detectedDate?: string;
}

interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
}

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike;

function getBarcodeDetectorCtor(): BarcodeDetectorCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { BarcodeDetector?: BarcodeDetectorCtor };
  return typeof w.BarcodeDetector === 'function' ? w.BarcodeDetector : null;
}

function normalizeMethodFromText(text: string): PaymentMethod | undefined {
  const lower = text.toLowerCase();
  if (lower.includes('cbe.com') || lower.includes('commercial bank') || /\bft[0-9a-z]{6,}/i.test(text)) {
    return 'CBE Bank Transfer';
  }
  if (lower.includes('telebirr') || lower.includes('ethiotelecom')) {
    return 'Telebirr';
  }
  if (lower.includes('berhan') || lower.includes('113363320917')) {
    return 'Berhan Bank';
  }
  if (lower.includes('oromia') || lower.includes('coopbank') || lower.includes('1905846400001')) {
    return 'Oromia Bank';
  }
  if (lower.includes('abyssinia') || lower.includes('boa')) {
    return 'Abyssinia Bank';
  }
  if (lower.includes('awash')) {
    return 'Awash Bank';
  }
  return undefined;
}

function normalizeIsoDate(rawDate: string): string | undefined {
  const trimmed = rawDate.trim();
  const isoMatch = trimmed.match(/(\d{4})[-/](\d{2})[-/](\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }
  const dmyMatch = trimmed.match(/(\d{2})[-/](\d{2})[-/](\d{4})/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
  }
  return undefined;
}

export function parseTransactionQrPayload(raw: string): ParsedTransactionQr {
  const rawPayload = raw.trim();
  const result: ParsedTransactionQr = {
    rawPayload: rawPayload.slice(0, 1000),
  };

  if (!rawPayload) return result;

  result.detectedMethod = normalizeMethodFromText(rawPayload);

  // 1. Direct URL receipt QR (e.g. CBE apps.cbe.com.et:100/?id=FT..., Telebirr transactioninfo)
  if (/^https?:\/\/\S+$/i.test(rawPayload)) {
    result.verificationUrl = rawPayload.slice(0, 500);
    try {
      const url = new URL(rawPayload);
      const paramKeys = ['id', 'ref', 'reference', 'trx', 'txid', 'txn', 'receipt', 'transactionId', 'ft'];
      for (const key of paramKeys) {
        const val = url.searchParams.get(key) || url.searchParams.get(key.toUpperCase());
        if (val && val.trim().length >= 2) {
          result.reference = val.trim().slice(0, 80);
          break;
        }
      }
      if (!result.reference) {
        const pathParts = url.pathname.split('/').filter(Boolean);
        const last = pathParts[pathParts.length - 1];
        if (last && last.length >= 4 && !/^(receipt|verify|transaction|check)$/i.test(last)) {
          result.reference = last.slice(0, 80);
        }
      }
      const amtParam =
        url.searchParams.get('amount') ||
        url.searchParams.get('amt') ||
        url.searchParams.get('total');
      if (amtParam) {
        const parsedAmt = Number(amtParam.replace(/,/g, '').trim());
        if (Number.isFinite(parsedAmt) && parsedAmt > 0 && parsedAmt <= 10000000) {
          result.detectedAmount = String(parsedAmt);
        }
      }
      const currParam = (url.searchParams.get('currency') || url.searchParams.get('curr') || '').toUpperCase();
      if (currParam === 'USD' || currParam === 'ETB') {
        result.detectedCurrency = currParam;
      }
      const dateParam = url.searchParams.get('date') || url.searchParams.get('paymentDate');
      if (dateParam) {
        result.detectedDate = normalizeIsoDate(dateParam);
      }
    } catch {
      // ignore URL parse error
    }
  }

  // 2. JSON QR payload
  if (rawPayload.startsWith('{') && rawPayload.endsWith('}')) {
    try {
      const parsed = JSON.parse(rawPayload) as Record<string, unknown>;
      const refCandidate =
        parsed.reference ??
        parsed.ref ??
        parsed.transactionId ??
        parsed.txId ??
        parsed.trx ??
        parsed.id ??
        parsed.ft ??
        parsed.receiptNumber;
      if (typeof refCandidate === 'string' && refCandidate.trim().length >= 2) {
        result.reference = refCandidate.trim().slice(0, 80);
      }
      const amtCandidate = parsed.amount ?? parsed.total ?? parsed.value;
      if (typeof amtCandidate === 'number' && Number.isFinite(amtCandidate) && amtCandidate > 0) {
        result.detectedAmount = String(amtCandidate);
      } else if (typeof amtCandidate === 'string') {
        const n = Number(amtCandidate.replace(/,/g, '').trim());
        if (Number.isFinite(n) && n > 0) result.detectedAmount = String(n);
      }
      const currCandidate = typeof parsed.currency === 'string' ? parsed.currency.toUpperCase() : '';
      if (currCandidate === 'USD' || currCandidate === 'ETB') {
        result.detectedCurrency = currCandidate;
      }
      const dateCandidate = parsed.date ?? parsed.paymentDate ?? parsed.timestamp;
      if (typeof dateCandidate === 'string') {
        result.detectedDate = normalizeIsoDate(dateCandidate);
      }
      const bankCandidate = parsed.bank ?? parsed.method ?? parsed.provider;
      if (typeof bankCandidate === 'string' && !result.detectedMethod) {
        result.detectedMethod = normalizeMethodFromText(bankCandidate);
      }
      const urlCandidate = parsed.url ?? parsed.verificationUrl ?? parsed.receiptUrl;
      if (typeof urlCandidate === 'string' && /^https?:\/\/.+$/i.test(urlCandidate.trim())) {
        result.verificationUrl = urlCandidate.trim().slice(0, 500);
      }
    } catch {
      // ignore invalid JSON
    }
  }

  // 3. Fallback regex extraction for CBE FT numbers, Telebirr IDs, key-value lines, or plain reference codes
  if (!result.reference) {
    const ftMatch = rawPayload.match(/\b(FT[A-Z0-9]{6,30})\b/i);
    if (ftMatch) {
      result.reference = ftMatch[1].toUpperCase().slice(0, 80);
    } else {
      const kvRef = rawPayload.match(/(?:ref(?:erence)?|tx(?:n|id)?|receipt|id)\s*[:=#-]\s*([A-Z0-9_/-]{4,64})/i);
      if (kvRef) {
        result.reference = kvRef[1].trim().slice(0, 80);
      } else if (/^[A-Z0-9_/-]{4,64}$/i.test(rawPayload)) {
        result.reference = rawPayload.slice(0, 80);
      }
    }
  }

  if (!result.detectedAmount) {
    const amtMatch = rawPayload.match(/(?:amount|total|etb|usd|birr)\s*[:=]?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i);
    if (amtMatch) {
      const n = Number(amtMatch[1].replace(/,/g, ''));
      if (Number.isFinite(n) && n > 0 && n <= 10000000) {
        result.detectedAmount = String(n);
      }
    }
  }

  if (!result.detectedCurrency) {
    if (/\bUSD\b|\$/i.test(rawPayload)) result.detectedCurrency = 'USD';
    else if (/\bETB\b|\bBIRR\b/i.test(rawPayload)) result.detectedCurrency = 'ETB';
  }

  if (!result.detectedDate) {
    result.detectedDate = normalizeIsoDate(rawPayload);
  }

  return result;
}

function tryJsQrOnRegion(
  source: HTMLImageElement | HTMLVideoElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  targetMaxDim: number,
  inversionAttempts: 'dontInvert' | 'attemptBoth' = 'attemptBoth'
): string | null {
  if (sw <= 8 || sh <= 8) return null;
  const scale = Math.min(1, targetMaxDim / Math.max(sw, sh));
  const w = Math.max(16, Math.round(sw * scale));
  const h = Math.max(16, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const decoded = jsQR(imageData.data, w, h, { inversionAttempts });
  return decoded?.data?.trim() || null;
}

export function decodeQrFromVideoFrame(
  video: HTMLVideoElement,
  scratchCanvas: HTMLCanvasElement
): string | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const maxDim = 720;
  const scale = Math.min(1, maxDim / Math.max(vw, vh));
  const w = Math.round(vw * scale);
  const h = Math.round(vh * scale);

  if (scratchCanvas.width !== w || scratchCanvas.height !== h) {
    scratchCanvas.width = w;
    scratchCanvas.height = h;
  }

  const ctx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const result = jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' });
  return result?.data?.trim() || null;
}

export async function decodeQrFromImageFile(file: File): Promise<string | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to load image file.'));
      el.src = objectUrl;
    });

    // 1. Try native BarcodeDetector first when supported
    const Detector = getBarcodeDetectorCtor();
    if (Detector) {
      try {
        const detector = new Detector({ formats: ['qr_code'] });
        const hits = await detector.detect(img);
        const val = hits.find((h) => h.rawValue && h.rawValue.trim().length > 0)?.rawValue?.trim();
        if (val) return val;
      } catch {
        // Fall through to jsQR canvas passes
      }
    }

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;

    // 2. Full-image passes at multiple resolutions
    for (const dim of [1400, 900, 600]) {
      const hit = tryJsQrOnRegion(img, 0, 0, w, h, dim, 'attemptBoth');
      if (hit) return hit;
    }

    // 3. Cropped sub-region passes (bottom half, center, top half) for tall phone banking screenshots
    const regions: Array<[number, number, number, number]> = [
      [0, Math.round(h * 0.45), w, Math.round(h * 0.55)],
      [Math.round(w * 0.15), Math.round(h * 0.2), Math.round(w * 0.7), Math.round(h * 0.6)],
      [0, 0, w, Math.round(h * 0.55)],
      [Math.round(w * 0.35), Math.round(h * 0.45), Math.round(w * 0.65), Math.round(h * 0.55)],
    ];

    for (const [sx, sy, sw, sh] of regions) {
      const hit = tryJsQrOnRegion(img, sx, sy, sw, sh, 900, 'attemptBoth');
      if (hit) return hit;
    }

    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
