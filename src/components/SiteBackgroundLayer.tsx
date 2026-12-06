import { useEffect, useRef, useState } from 'react';
import {
  getPresetById,
  loadBackgroundMediaBlob,
  loadBackgroundSettings,
  type SiteBackgroundSettings,
} from '../data/backgroundConfig';

export function SiteBackgroundLayer() {
  const [settings, setSettings] = useState<SiteBackgroundSettings>(() => loadBackgroundSettings());
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string>('');
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string>('');
  const [mediaLoadError, setMediaLoadError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let active = true;
    let photoObjUrl = '';
    let videoObjUrl = '';

    const refreshAll = async () => {
      const latest = loadBackgroundSettings();
      if (!active) return;
      setSettings(latest);
      setMediaLoadError(false);

      if (latest.hasUploadedPhoto) {
        const photoBlob = await loadBackgroundMediaBlob('photo');
        if (active && photoBlob) {
          if (photoObjUrl) URL.revokeObjectURL(photoObjUrl);
          photoObjUrl = URL.createObjectURL(photoBlob);
          setUploadedPhotoUrl(photoObjUrl);
        }
      } else {
        setUploadedPhotoUrl('');
      }

      if (latest.hasUploadedVideo) {
        const videoBlob = await loadBackgroundMediaBlob('video');
        if (active && videoBlob) {
          if (videoObjUrl) URL.revokeObjectURL(videoObjUrl);
          videoObjUrl = URL.createObjectURL(videoBlob);
          setUploadedVideoUrl(videoObjUrl);
        }
      } else {
        setUploadedVideoUrl('');
      }
    };

    refreshAll();
    window.addEventListener('rk-background-updated', refreshAll);
    window.addEventListener('storage', refreshAll);

    return () => {
      active = false;
      window.removeEventListener('rk-background-updated', refreshAll);
      window.removeEventListener('storage', refreshAll);
      if (photoObjUrl) URL.revokeObjectURL(photoObjUrl);
      if (videoObjUrl) URL.revokeObjectURL(videoObjUrl);
    };
  }, []);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = settings.videoMuted;
    if (settings.videoPaused) {
      vid.pause();
    } else {
      vid.play().catch(() => {
        // Ignore browser autoplay restrictions when unmuted
      });
    }
  }, [settings.videoMuted, settings.videoPaused, settings.mode, uploadedVideoUrl, settings.customVideoUrl]);

  const fallbackPreset = getPresetById(settings.presetId);
  const activeVideoSrc =
    settings.mode === 'custom-video' && !mediaLoadError
      ? uploadedVideoUrl || settings.customVideoUrl.trim()
      : '';
  const activePhotoSrc =
    settings.mode === 'custom-photo' && !mediaLoadError
      ? uploadedPhotoUrl || settings.customPhotoUrl.trim() || fallbackPreset.src
      : fallbackPreset.src;

  const mediaStyle = {
    filter: settings.blurPx > 0 ? `blur(${settings.blurPx}px)` : undefined,
  };

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none bg-[#16100C]"
    >
      {activeVideoSrc ? (
        <video
          ref={videoRef}
          key={activeVideoSrc}
          src={activeVideoSrc}
          poster={fallbackPreset.src}
          autoPlay={!settings.videoPaused}
          loop
          muted={settings.videoMuted}
          playsInline
          onError={() => setMediaLoadError(true)}
          style={mediaStyle}
          className="w-full h-full object-cover scale-[1.03] transition-opacity duration-300"
        />
      ) : (
        <img
          src={activePhotoSrc}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setMediaLoadError(true)}
          style={mediaStyle}
          className={`w-full h-full object-cover scale-[1.04] transition-opacity duration-300 ${
            settings.animatePhoto ? 'rk-bg-motion' : ''
          }`}
        />
      )}

      {/* Measured contrast scrim so foreground typography & frosted surfaces stay crisp */}
      <div
        className="absolute inset-0 transition-colors duration-200"
        style={{
          background: `linear-gradient(180deg, rgba(18, 12, 9, ${Math.min(
            0.9,
            settings.overlayOpacity + 0.14
          ).toFixed(2)}) 0%, rgba(22, 15, 11, ${settings.overlayOpacity.toFixed(
            2
          )}) 45%, rgba(16, 11, 8, ${Math.min(0.92, settings.overlayOpacity + 0.16).toFixed(
            2
          )}) 100%)`,
        }}
      />
    </div>
  );
}
