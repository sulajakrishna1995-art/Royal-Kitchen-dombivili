import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  Film,
  Image as ImageIcon,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BACKGROUND_PRESETS,
  DEFAULT_BACKGROUND_SETTINGS,
  deleteBackgroundMediaBlob,
  loadBackgroundSettings,
  saveBackgroundMediaBlob,
  saveBackgroundSettings,
  type BackgroundMediaMode,
  type SiteBackgroundSettings,
} from '../data/backgroundConfig';

interface BackgroundStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BackgroundStudioModal({ isOpen, onClose }: BackgroundStudioModalProps) {
  const [settings, setSettings] = useState<SiteBackgroundSettings>(() => loadBackgroundSettings());
  const [activeTab, setActiveTab] = useState<BackgroundMediaMode>(() => loadBackgroundSettings().mode);
  const [photoUrlDraft, setPhotoUrlDraft] = useState(settings.customPhotoUrl);
  const [videoUrlDraft, setVideoUrlDraft] = useState(settings.customVideoUrl);
  const [statusError, setStatusError] = useState('');
  const [isSavingMedia, setIsSavingMedia] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const latest = loadBackgroundSettings();
    setSettings(latest);
    setActiveTab(latest.mode);
    setPhotoUrlDraft(latest.customPhotoUrl);
    setVideoUrlDraft(latest.customVideoUrl);
    setStatusError('');
  }, [isOpen]);

  if (!isOpen) return null;

  const updateSettings = (patch: Partial<SiteBackgroundSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveBackgroundSettings(next);
  };

  const handleSelectPreset = (presetId: string) => {
    setStatusError('');
    setActiveTab('preset');
    updateSettings({ mode: 'preset', presetId });
  };

  const handleUploadPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    setStatusError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setStatusError('Please select a valid photo file (JPG, PNG, WebP, or AVIF).');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setStatusError('Please choose a photo smaller than 25 MB.');
      return;
    }

    try {
      setIsSavingMedia(true);
      await saveBackgroundMediaBlob('photo', file);
      setActiveTab('custom-photo');
      updateSettings({
        mode: 'custom-photo',
        hasUploadedPhoto: true,
        uploadedPhotoName: file.name,
      });
    } catch {
      setStatusError('Could not save your chosen photo in browser storage.');
    } finally {
      setIsSavingMedia(false);
      e.target.value = '';
    }
  };

  const handleUploadVideo = async (e: ChangeEvent<HTMLInputElement>) => {
    setStatusError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setStatusError('Please select a valid video file (MP4, WebM, or MOV).');
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setStatusError('Please choose a video smaller than 100 MB for smooth playback.');
      return;
    }

    try {
      setIsSavingMedia(true);
      await saveBackgroundMediaBlob('video', file);
      setActiveTab('custom-video');
      updateSettings({
        mode: 'custom-video',
        hasUploadedVideo: true,
        uploadedVideoName: file.name,
        videoPaused: false,
      });
    } catch {
      setStatusError('Could not save your chosen video in browser storage.');
    } finally {
      setIsSavingMedia(false);
      e.target.value = '';
    }
  };

  const handleApplyPhotoUrl = (e: FormEvent) => {
    e.preventDefault();
    setStatusError('');
    const trimmed = photoUrlDraft.trim();
    if (!trimmed) {
      setStatusError('Please enter a photo URL or upload an image file.');
      return;
    }
    setActiveTab('custom-photo');
    updateSettings({
      mode: 'custom-photo',
      customPhotoUrl: trimmed,
      hasUploadedPhoto: false,
      uploadedPhotoName: undefined,
    });
  };

  const handleApplyVideoUrl = (e: FormEvent) => {
    e.preventDefault();
    setStatusError('');
    const trimmed = videoUrlDraft.trim();
    if (!trimmed) {
      setStatusError('Please enter a direct MP4/WebM video URL or upload a video file.');
      return;
    }
    setActiveTab('custom-video');
    updateSettings({
      mode: 'custom-video',
      customVideoUrl: trimmed,
      hasUploadedVideo: false,
      uploadedVideoName: undefined,
      videoPaused: false,
    });
  };

  const handleClearCustomPhoto = async () => {
    await deleteBackgroundMediaBlob('photo');
    setPhotoUrlDraft('');
    updateSettings({
      mode: 'preset',
      customPhotoUrl: '',
      hasUploadedPhoto: false,
      uploadedPhotoName: undefined,
    });
    setActiveTab('preset');
  };

  const handleClearCustomVideo = async () => {
    await deleteBackgroundMediaBlob('video');
    setVideoUrlDraft('');
    updateSettings({
      mode: 'preset',
      customVideoUrl: '',
      hasUploadedVideo: false,
      uploadedVideoName: undefined,
    });
    setActiveTab('preset');
  };

  const handleResetDefaults = async () => {
    setStatusError('');
    await deleteBackgroundMediaBlob('photo');
    await deleteBackgroundMediaBlob('video');
    setPhotoUrlDraft('');
    setVideoUrlDraft('');
    setSettings(DEFAULT_BACKGROUND_SETTINGS);
    setActiveTab('preset');
    saveBackgroundSettings(DEFAULT_BACKGROUND_SETTINGS);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#120C09]/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Website Photo and Video Background Studio"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FAF9F6] text-[#33251D] border border-[#E0D9CA] rounded-2xl shadow-2xl">
        <div className="sticky top-0 z-10 px-6 py-4 bg-white border-b border-[#E6E1D6] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#856F39]">
              Full Website Backdrop
            </p>
            <h2 className="font-display text-xl font-bold text-[#33251D]">
              Choose Photo or Video Background
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close background studio"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#5C5048] hover:bg-[#F4F1EA] hover:text-[#33251D] transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Source Type Segmented Tabs */}
          <div className="grid grid-cols-3 gap-2 p-1 bg-[#EFECE4] rounded-xl" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'preset'}
              onClick={() => setActiveTab('preset')}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'preset'
                  ? 'bg-white text-[#33251D] shadow-sm'
                  : 'text-[#5C5048] hover:text-[#33251D]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kitchen Photos</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'custom-photo'}
              onClick={() => setActiveTab('custom-photo')}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'custom-photo'
                  ? 'bg-white text-[#33251D] shadow-sm'
                  : 'text-[#5C5048] hover:text-[#33251D]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>My Photo</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'custom-video'}
              onClick={() => setActiveTab('custom-video')}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'custom-video'
                  ? 'bg-white text-[#33251D] shadow-sm'
                  : 'text-[#5C5048] hover:text-[#33251D]'
              }`}
            >
              <Film className="w-3.5 h-3.5" aria-hidden="true" />
              <span>My Video</span>
            </button>
          </div>

          {/* Curated Kitchen Photos */}
          {activeTab === 'preset' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {BACKGROUND_PRESETS.map((preset) => {
                const isSelected = settings.mode === 'preset' && settings.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`group text-left rounded-xl overflow-hidden border transition-all bg-white ${
                      isSelected
                        ? 'border-[#8C7742] ring-2 ring-[#8C7742]/30'
                        : 'border-[#E6E1D6] hover:border-[#8C7742]'
                    }`}
                  >
                    <div className="relative aspect-video bg-[#1E140E] overflow-hidden">
                      <img
                        src={preset.src}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {isSelected && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#33251D] text-[#FAF9F6] flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-xs font-semibold text-[#33251D] truncate">{preset.label}</p>
                      <p className="text-[11px] text-[#665B54] truncate mt-0.5">{preset.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Custom Photo Upload / URL */}
          {activeTab === 'custom-photo' && (
            <div className="bg-white border border-[#E6E1D6] rounded-xl p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[#33251D]">
                  Upload Your Choice Photo
                </h3>
                <p className="text-xs text-[#665B54] mt-0.5">
                  Select any restaurant photo, dish photography, or banner from your device (saved locally across reloads).
                </p>
              </div>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadPhoto}
                className="hidden"
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={isSavingMedia}
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] disabled:opacity-60 transition-colors"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>{isSavingMedia ? 'Saving Photo...' : 'Choose Photo from Device'}</span>
                </button>

                {(settings.hasUploadedPhoto || settings.customPhotoUrl) && (
                  <button
                    type="button"
                    onClick={handleClearCustomPhoto}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-[#9E2A2B] bg-[#FDF3F2] border border-[#F2C9C6] rounded-lg hover:bg-[#FCE8E6] transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove Custom Photo</span>
                  </button>
                )}
              </div>

              {settings.uploadedPhotoName && settings.mode === 'custom-photo' && (
                <p className="text-xs font-medium text-[#256D3F]">
                  Active uploaded photo: {settings.uploadedPhotoName}
                </p>
              )}

              <form onSubmit={handleApplyPhotoUrl} className="pt-3 border-t border-[#EFECE4] space-y-2">
                <label htmlFor="rk-bg-photo-url" className="block text-xs font-medium text-[#4E4037]">
                  Or Paste a Photo Link (URL)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="rk-bg-photo-url"
                    type="url"
                    value={photoUrlDraft}
                    onChange={(e) => setPhotoUrlDraft(e.target.value)}
                    placeholder="https://example.com/royal-kitchen-backdrop.jpg"
                    className="flex-1 px-3 py-2 text-xs sm:text-sm bg-[#FAF9F6] border border-[#DDD5C5] rounded-lg text-[#33251D] placeholder:text-[#9A8E85] focus:outline-none focus:border-[#8C7742]"
                  />
                  <button
                    type="submit"
                    className="min-h-[38px] px-4 py-2 text-xs font-semibold text-[#33251D] bg-[#FAF9F6] border border-[#D8CFBE] rounded-lg hover:border-[#8C7742] whitespace-nowrap"
                  >
                    Apply Photo URL
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Custom Video Upload / URL */}
          {activeTab === 'custom-video' && (
            <div className="bg-white border border-[#E6E1D6] rounded-xl p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[#33251D]">
                  Upload Your Choice Background Video
                </h3>
                <p className="text-xs text-[#665B54] mt-0.5">
                  Select an MP4, WebM, or MOV video of your kitchen, sizzling dosa, or dining ambiance. It loops full-screen behind the website.
                </p>
              </div>

              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/*"
                onChange={handleUploadVideo}
                className="hidden"
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={isSavingMedia}
                  onClick={() => videoInputRef.current?.click()}
                  className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] disabled:opacity-60 transition-colors"
                >
                  <Film className="w-4 h-4" aria-hidden="true" />
                  <span>{isSavingMedia ? 'Saving Video...' : 'Choose Video from Device'}</span>
                </button>

                {settings.mode === 'custom-video' && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateSettings({ videoPaused: !settings.videoPaused })}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold text-[#33251D] bg-[#FAF9F6] border border-[#D8CFBE] rounded-lg hover:border-[#8C7742]"
                    >
                      {settings.videoPaused ? (
                        <>
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Play Video</span>
                        </>
                      ) : (
                        <>
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pause Video</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSettings({ videoMuted: !settings.videoMuted })}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold text-[#33251D] bg-[#FAF9F6] border border-[#D8CFBE] rounded-lg hover:border-[#8C7742]"
                    >
                      {settings.videoMuted ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Sound Off</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Sound On</span>
                        </>
                      )}
                    </button>
                  </>
                )}

                {(settings.hasUploadedVideo || settings.customVideoUrl) && (
                  <button
                    type="button"
                    onClick={handleClearCustomVideo}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-[#9E2A2B] bg-[#FDF3F2] border border-[#F2C9C6] rounded-lg hover:bg-[#FCE8E6] transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove Custom Video</span>
                  </button>
                )}
              </div>

              {settings.uploadedVideoName && settings.mode === 'custom-video' && (
                <p className="text-xs font-medium text-[#256D3F]">
                  Active uploaded video: {settings.uploadedVideoName}
                </p>
              )}

              <form onSubmit={handleApplyVideoUrl} className="pt-3 border-t border-[#EFECE4] space-y-2">
                <label htmlFor="rk-bg-video-url" className="block text-xs font-medium text-[#4E4037]">
                  Or Paste a Direct Video Link (.mp4 / .webm)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="rk-bg-video-url"
                    type="url"
                    value={videoUrlDraft}
                    onChange={(e) => setVideoUrlDraft(e.target.value)}
                    placeholder="https://example.com/kitchen-ambiance.mp4"
                    className="flex-1 px-3 py-2 text-xs sm:text-sm bg-[#FAF9F6] border border-[#DDD5C5] rounded-lg text-[#33251D] placeholder:text-[#9A8E85] focus:outline-none focus:border-[#8C7742]"
                  />
                  <button
                    type="submit"
                    className="min-h-[38px] px-4 py-2 text-xs font-semibold text-[#33251D] bg-[#FAF9F6] border border-[#D8CFBE] rounded-lg hover:border-[#8C7742] whitespace-nowrap"
                  >
                    Apply Video URL
                  </button>
                </div>
              </form>
            </div>
          )}

          {statusError && (
            <p className="text-xs font-medium text-[#9E2A2B]" role="alert">
              {statusError}
            </p>
          )}

          {/* Readability & Motion Fine-Tuning */}
          <div className="bg-white border border-[#E6E1D6] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#33251D]">
                Backdrop Blend &amp; Readability
              </h3>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#665B54] hover:text-[#33251D]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Default</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs text-[#5C5048] mb-1.5">
                  <label htmlFor="rk-bg-dim">Overlay Darkness</label>
                  <span className="font-semibold tabular-nums text-[#33251D]">
                    {Math.round(settings.overlayOpacity * 100)}%
                  </span>
                </div>
                <input
                  id="rk-bg-dim"
                  type="range"
                  min={20}
                  max={85}
                  value={Math.round(settings.overlayOpacity * 100)}
                  onChange={(e) =>
                    updateSettings({ overlayOpacity: Number(e.target.value) / 100 })
                  }
                  className="w-full accent-[#33251D]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-[#5C5048] mb-1.5">
                  <label htmlFor="rk-bg-blur">Soft Backdrop Blur</label>
                  <span className="font-semibold tabular-nums text-[#33251D]">
                    {settings.blurPx}px
                  </span>
                </div>
                <input
                  id="rk-bg-blur"
                  type="range"
                  min={0}
                  max={12}
                  value={settings.blurPx}
                  onChange={(e) => updateSettings({ blurPx: Number(e.target.value) })}
                  className="w-full accent-[#33251D]"
                />
              </div>
            </div>

            {settings.mode !== 'custom-video' && (
              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#33251D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.animatePhoto}
                  onChange={(e) => updateSettings({ animatePhoto: e.target.checked })}
                  className="w-4 h-4 accent-[#33251D] rounded"
                />
                <span>Gentle cinematic motion on photo background</span>
              </label>
            )}
          </div>
        </div>

        <div className="px-6 py-4 bg-white border-t border-[#E6E1D6] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 text-xs font-semibold text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
