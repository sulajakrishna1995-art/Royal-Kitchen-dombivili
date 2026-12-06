export const KITCHEN_NAME = 'Royal Kitchen';
export const KITCHEN_LOCATION = 'Dombivli West, Thane';
export const KITCHEN_WHATSAPP_NUMBER = '918450959864';
export const KITCHEN_DISPLAY_PHONE = '+91 84509 59864';

// Order charges
export const PACKING_CHARGE = 20;

// Set your permanent UPI ID (e.g. 'royalkitchen@okicici') or QR image path (e.g. '/assets/gpay-qr.png') here
export const KITCHEN_DEFAULT_UPI_ID = '';
export const KITCHEN_DEFAULT_QR_IMAGE = '';

const PAYMENT_STORAGE_KEY = 'royal_kitchen_payment_config_v1';
const GEOFENCE_STORAGE_KEY = 'royal_kitchen_geofence_v1';

export type OrderMode = 'delivery' | 'takeaway';

export interface KitchenPaymentConfig {
  upiId: string;
  qrImageDataUrl: string;
}

export interface KitchenGeofenceConfig {
  lat: number;
  lng: number;
  radiusMeters: number;
  updatedAt: string;
  source: 'gps' | 'map';
}

export function loadPaymentConfig(): KitchenPaymentConfig {
  const fallback: KitchenPaymentConfig = {
    upiId: KITCHEN_DEFAULT_UPI_ID,
    qrImageDataUrl: KITCHEN_DEFAULT_QR_IMAGE,
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(PAYMENT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<KitchenPaymentConfig>;
    return {
      upiId: typeof parsed.upiId === 'string' && parsed.upiId.trim() ? parsed.upiId.trim() : fallback.upiId,
      qrImageDataUrl:
        typeof parsed.qrImageDataUrl === 'string' && parsed.qrImageDataUrl.trim()
          ? parsed.qrImageDataUrl
          : fallback.qrImageDataUrl,
    };
  } catch {
    return fallback;
  }
}

export function savePaymentConfig(config: KitchenPaymentConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PAYMENT_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('rk-payment-config-updated'));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadKitchenGeofence(): KitchenGeofenceConfig | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(GEOFENCE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<KitchenGeofenceConfig>;
    if (
      typeof parsed.lat === 'number' &&
      Number.isFinite(parsed.lat) &&
      typeof parsed.lng === 'number' &&
      Number.isFinite(parsed.lng)
    ) {
      return {
        lat: parsed.lat,
        lng: parsed.lng,
        radiusMeters:
          typeof parsed.radiusMeters === 'number' && parsed.radiusMeters >= 200
            ? parsed.radiusMeters
            : 2000,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        source: parsed.source === 'map' ? 'map' : 'gps',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveKitchenGeofence(config: KitchenGeofenceConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GEOFENCE_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('rk-geofence-updated'));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function buildWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${KITCHEN_WHATSAPP_NUMBER}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function buildUpiPayUrl(upiId: string, amount?: number, note?: string): string {
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: KITCHEN_NAME,
    cu: 'INR',
  });
  if (typeof amount === 'number' && amount > 0) {
    params.set('am', amount.toFixed(2));
  }
  if (note && note.trim()) {
    params.set('tn', note.trim());
  }
  return `upi://pay?${params.toString()}`;
}

export function buildGoogleMapsPinUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
}
