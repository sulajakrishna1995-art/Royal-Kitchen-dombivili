import royalFeastImg from '../assets/images/royal_feast_backdrop_1796556605791.jpg';
import royalCurryImg from '../assets/images/royal_curry_backdrop_1796556605321.jpg';
import royalKitchenImg from '../assets/images/royal_kitchen_ambiance_1796556605966.jpg';

export type BackgroundMediaMode = 'preset' | 'custom-photo' | 'custom-video';

export interface BackgroundPreset {
  id: string;
  label: string;
  subtitle: string;
  src: string;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'royal-feast',
    label: 'South Indian Feast',
    subtitle: 'Masala Dosa, Idli & Filter Coffee',
    src: royalFeastImg,
  },
  {
    id: 'royal-curry',
    label: 'Handi Curries & Biryani',
    subtitle: 'Copper Handi Paneer & Saffron Biryani',
    src: royalCurryImg,
  },
  {
    id: 'royal-hearth',
    label: 'Royal Kitchen Hearth',
    subtitle: 'Warm Brass Lamps & Spices',
    src: royalKitchenImg,
  },
];

export interface SiteBackgroundSettings {
  mode: BackgroundMediaMode;
  presetId: string;
  customPhotoUrl: string;
  customVideoUrl: string;
  hasUploadedPhoto: boolean;
  hasUploadedVideo: boolean;
  uploadedPhotoName?: string;
  uploadedVideoName?: string;
  overlayOpacity: number;
  blurPx: number;
  animatePhoto: boolean;
  videoMuted: boolean;
  videoPaused: boolean;
}

export const DEFAULT_BACKGROUND_SETTINGS: SiteBackgroundSettings = {
  mode: 'preset',
  presetId: BACKGROUND_PRESETS[0].id,
  customPhotoUrl: '',
  customVideoUrl: '',
  hasUploadedPhoto: false,
  hasUploadedVideo: false,
  overlayOpacity: 0.54,
  blurPx: 1,
  animatePhoto: true,
  videoMuted: true,
  videoPaused: false,
};

const BG_SETTINGS_KEY = 'royal_kitchen_site_bg_v1';
const DB_NAME = 'royal_kitchen_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'backgrounds';

export function loadBackgroundSettings(): SiteBackgroundSettings {
  if (typeof window === 'undefined') return DEFAULT_BACKGROUND_SETTINGS;
  try {
    const raw = window.localStorage.getItem(BG_SETTINGS_KEY);
    if (!raw) return DEFAULT_BACKGROUND_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SiteBackgroundSettings>;
    const validPreset = BACKGROUND_PRESETS.some((p) => p.id === parsed.presetId)
      ? (parsed.presetId as string)
      : DEFAULT_BACKGROUND_SETTINGS.presetId;

    return {
      mode:
        parsed.mode === 'custom-photo' || parsed.mode === 'custom-video' || parsed.mode === 'preset'
          ? parsed.mode
          : 'preset',
      presetId: validPreset,
      customPhotoUrl: typeof parsed.customPhotoUrl === 'string' ? parsed.customPhotoUrl : '',
      customVideoUrl: typeof parsed.customVideoUrl === 'string' ? parsed.customVideoUrl : '',
      hasUploadedPhoto: Boolean(parsed.hasUploadedPhoto),
      hasUploadedVideo: Boolean(parsed.hasUploadedVideo),
      uploadedPhotoName: typeof parsed.uploadedPhotoName === 'string' ? parsed.uploadedPhotoName : undefined,
      uploadedVideoName: typeof parsed.uploadedVideoName === 'string' ? parsed.uploadedVideoName : undefined,
      overlayOpacity:
        typeof parsed.overlayOpacity === 'number' &&
        parsed.overlayOpacity >= 0.2 &&
        parsed.overlayOpacity <= 0.85
          ? parsed.overlayOpacity
          : DEFAULT_BACKGROUND_SETTINGS.overlayOpacity,
      blurPx:
        typeof parsed.blurPx === 'number' && parsed.blurPx >= 0 && parsed.blurPx <= 12
          ? parsed.blurPx
          : DEFAULT_BACKGROUND_SETTINGS.blurPx,
      animatePhoto:
        typeof parsed.animatePhoto === 'boolean'
          ? parsed.animatePhoto
          : DEFAULT_BACKGROUND_SETTINGS.animatePhoto,
      videoMuted:
        typeof parsed.videoMuted === 'boolean'
          ? parsed.videoMuted
          : DEFAULT_BACKGROUND_SETTINGS.videoMuted,
      videoPaused:
        typeof parsed.videoPaused === 'boolean'
          ? parsed.videoPaused
          : DEFAULT_BACKGROUND_SETTINGS.videoPaused,
    };
  } catch {
    return DEFAULT_BACKGROUND_SETTINGS;
  }
}

export function saveBackgroundSettings(settings: SiteBackgroundSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BG_SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent('rk-background-updated'));
  } catch {
    // Ignore storage quota errors
  }
}

export function getPresetById(id: string): BackgroundPreset {
  return BACKGROUND_PRESETS.find((p) => p.id === id) ?? BACKGROUND_PRESETS[0];
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open media DB'));
  });
}

export async function saveBackgroundMediaBlob(
  kind: 'photo' | 'video',
  blob: Blob
): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(blob, kind);
    tx.oncomplete = () => {
      db.close();
      window.dispatchEvent(new CustomEvent('rk-background-updated'));
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to store background media'));
    };
  });
}

export async function loadBackgroundMediaBlob(
  kind: 'photo' | 'video'
): Promise<Blob | null> {
  try {
    const db = await openMediaDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(kind);
      req.onsuccess = () => {
        db.close();
        resolve(req.result instanceof Blob ? req.result : null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('Failed to load background media'));
      };
    });
  } catch {
    return null;
  }
}

export async function deleteBackgroundMediaBlob(kind: 'photo' | 'video'): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(kind);
      tx.oncomplete = () => {
        db.close();
        window.dispatchEvent(new CustomEvent('rk-background-updated'));
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to delete background media'));
      };
    });
  } catch {
    // Ignore DB deletion errors cleanly
  }
}
