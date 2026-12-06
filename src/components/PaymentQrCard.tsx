import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  ExternalLink,
  LocateFixed,
  MapPin,
  MessageCircle,
  QrCode,
  Settings2,
  Upload,
  X,
} from 'lucide-react';
import {
  KITCHEN_DISPLAY_PHONE,
  buildGoogleMapsPinUrl,
  buildUpiPayUrl,
  buildWhatsAppUrl,
  loadPaymentConfig,
  savePaymentConfig,
  type KitchenPaymentConfig,
  type OrderMode,
} from '../data/kitchenConfig';

interface PaymentQrCardProps {
  amount?: number;
  orderNote?: string;
  compact?: boolean;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  fulfillment?: OrderMode;
  orderNumber?: string;
}

export function PaymentQrCard({
  amount,
  orderNote,
  compact = false,
  customerName = '',
  customerPhone = '',
  customerAddress = '',
  fulfillment = 'delivery',
  orderNumber,
}: PaymentQrCardProps) {
  const [config, setConfig] = useState<KitchenPaymentConfig>(() => loadPaymentConfig());
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isEditing, setIsEditing] = useState(false);
  const [upiInput, setUpiInput] = useState(config.upiId);
  const [qrImageDraft, setQrImageDraft] = useState(config.qrImageDataUrl);
  const [uploadError, setUploadError] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [nameInput, setNameInput] = useState(customerName);
  const [phoneInput, setPhoneInput] = useState(customerPhone);
  const [addressInput, setAddressInput] = useState(customerAddress);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'error'>('idle');
  const [gpsError, setGpsError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setNameInput(customerName);
  }, [customerName]);

  useEffect(() => {
    setPhoneInput(customerPhone);
  }, [customerPhone]);

  useEffect(() => {
    setAddressInput(customerAddress);
  }, [customerAddress]);

  useEffect(() => {
    const syncConfig = () => {
      const latest = loadPaymentConfig();
      setConfig(latest);
      setUpiInput(latest.upiId);
      setQrImageDraft(latest.qrImageDataUrl);
    };

    window.addEventListener('rk-payment-config-updated', syncConfig);
    window.addEventListener('storage', syncConfig);
    return () => {
      window.removeEventListener('rk-payment-config-updated', syncConfig);
      window.removeEventListener('storage', syncConfig);
    };
  }, []);

  useEffect(() => {
    let active = true;

    if (!config.upiId) {
      setQrDataUrl('');
      return;
    }

    const upiUrl = buildUpiPayUrl(config.upiId, amount, orderNote);
    QRCode.toDataURL(upiUrl, {
      width: compact ? 200 : 240,
      margin: 2,
      color: {
        dark: '#33251D',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [config.upiId, amount, orderNote, compact]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a PNG, JPG, or WebP QR code image.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setUploadError('Please choose an image smaller than 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setQrImageDraft(reader.result);
      }
    };
    reader.onerror = () => {
      setUploadError('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setUploadError('');
    const nextConfig: KitchenPaymentConfig = {
      upiId: upiInput.trim(),
      qrImageDataUrl: qrImageDraft.trim(),
    };
    savePaymentConfig(nextConfig);
    setConfig(nextConfig);
    setIsEditing(false);
  };

  const handleCopyUpi = async () => {
    if (!config.upiId) return;
    try {
      await navigator.clipboard.writeText(config.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleAttachCurrentGps = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsStatus('error');
      setGpsError('Location is not supported by this browser. Please type your full address above.');
      return;
    }

    setGpsStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setGpsStatus('idle');
      },
      () => {
        setGpsStatus('error');
        setGpsError('Could not fetch GPS pin. Please type your full Dombivli West address.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const buildPostPaymentAddressWhatsAppUrl = () => {
    const trimmedName = nameInput.trim();
    const trimmedPhone = phoneInput.trim();
    const trimmedAddress = addressInput.trim();

    const lines = [
      'Royal Kitchen (Dombivli West) — Payment & Delivery Address',
      orderNumber ? `Order: #${orderNumber}` : '',
      amount && amount > 0
        ? `Payment Status: Paid ₹${amount} via Google Pay / UPI`
        : 'Payment Status: Paid via Google Pay / UPI',
      trimmedName || trimmedPhone
        ? `Customer: ${[trimmedName, trimmedPhone].filter(Boolean).join(' · ')}`
        : '',
      fulfillment === 'takeaway'
        ? 'Order Mode: Take-Away (Royal Kitchen Counter, Dombivli West)'
        : trimmedAddress
          ? `Order Mode: Home Delivery\nProper Delivery Address: ${trimmedAddress}`
          : 'Order Mode: Home Delivery\nProper Delivery Address: [Please enter Flat / Wing, Building, Road & Landmark]',
      gpsCoords && fulfillment !== 'takeaway'
        ? `Live Location Pin: ${buildGoogleMapsPinUrl(gpsCoords.lat, gpsCoords.lng)}`
        : '',
      '',
      'Sharing my payment screenshot along with this address.',
    ].filter((line, idx, arr) => {
      if (line !== '') return true;
      return idx > 0 && arr[idx - 1] !== '';
    });

    return buildWhatsAppUrl(lines.join('\n'));
  };

  const displayQrSrc = config.qrImageDataUrl || qrDataUrl;
  const hasPaymentMethod = Boolean(displayQrSrc || config.upiId);
  const upiDeepLink = config.upiId ? buildUpiPayUrl(config.upiId, amount, orderNote) : '';
  const whatsappPaymentHelpUrl = buildWhatsAppUrl(
    amount && amount > 0
      ? `Hi Royal Kitchen, I would like to pay ₹${amount} via Google Pay / UPI for my order. Please share your payment QR / UPI ID.`
      : 'Hi Royal Kitchen, please share your Google Pay QR code / UPI ID for payment.'
  );
  const postPaymentWhatsAppUrl = buildPostPaymentAddressWhatsAppUrl();

  return (
    <div
      className={`${
        compact
          ? 'bg-white border border-[#E6E1D6] p-4'
          : 'bg-[#FAF9F6]/94 backdrop-blur-md border border-white/30 p-6 sm:p-8 shadow-[0_12px_32px_-16px_rgba(0,0,0,0.5)]'
      } rounded-xl`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#856F39]">
            Google Pay &amp; UPI
          </p>
          <h3
            className={`font-display font-semibold text-[#33251D] mt-0.5 ${
              compact ? 'text-base' : 'text-xl'
            }`}
          >
            {amount && amount > 0
              ? `Pay ₹${amount} via Google Pay`
              : 'Scan & Pay with Google Pay'}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setUpiInput(config.upiId);
            setQrImageDraft(config.qrImageDataUrl);
            setUploadError('');
            setIsEditing((prev) => !prev);
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#5C5048] bg-[#FAF9F6] border border-[#E0D9CA] rounded-lg hover:border-[#8C7742] hover:text-[#33251D] transition-colors shrink-0"
        >
          {isEditing ? (
            <>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cancel</span>
            </>
          ) : (
            <>
              <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{hasPaymentMethod ? 'Edit QR' : 'Link QR / UPI'}</span>
            </>
          )}
        </button>
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div>
            <label htmlFor="rk-upi-id" className="block text-xs font-medium text-[#4E4037] mb-1">
              Google Pay / UPI ID
            </label>
            <input
              id="rk-upi-id"
              type="text"
              value={upiInput}
              onChange={(e) => setUpiInput(e.target.value)}
              placeholder="e.g. royalkitchen@okicici or 8450959864@okbizaxis"
              className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#DDD5C5] rounded-lg text-[#33251D] placeholder:text-[#9A8E85] focus:outline-none focus:border-[#8C7742]"
            />
            <p className="mt-1 text-[11px] text-[#7A6D63]">
              Generates a scannable UPI QR code &amp; mobile Google Pay button automatically.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4E4037] mb-1.5">
              Or Upload Google Pay QR Code Image
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#33251D] bg-[#FAF9F6] border border-[#DDD5C5] rounded-lg hover:border-[#8C7742]"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{qrImageDraft ? 'Replace QR Image' : 'Upload QR Image'}</span>
              </button>
              {qrImageDraft && (
                <button
                  type="button"
                  onClick={() => setQrImageDraft('')}
                  className="px-2.5 py-2 text-xs font-medium text-[#9E2A2B] hover:underline"
                >
                  Remove Image
                </button>
              )}
            </div>
            {qrImageDraft && (
              <div className="mt-2.5 inline-block p-2 bg-[#FAF9F6] border border-[#E6E1D6] rounded-lg">
                <img
                  src={qrImageDraft}
                  alt="Preview of uploaded Google Pay QR"
                  className="w-24 h-24 object-contain"
                />
              </div>
            )}
          </div>

          {uploadError && (
            <p className="text-xs font-medium text-[#9E2A2B]" role="alert">
              {uploadError}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[40px] px-4 py-2 text-xs font-semibold text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] transition-colors"
          >
            Save Google Pay Details
          </button>
        </form>
      ) : (
        <div className="mt-4 space-y-4">
          {hasPaymentMethod ? (
            <div
              className={`flex ${
                compact ? 'flex-col items-center text-center' : 'flex-col sm:flex-row items-center'
              } gap-5`}
            >
              {displayQrSrc && (
                <div className="p-2.5 bg-white border border-[#E6E1D6] rounded-xl shrink-0 shadow-xs">
                  <img
                    src={displayQrSrc}
                    alt="Royal Kitchen Google Pay UPI QR Code"
                    className={`${compact ? 'w-36 h-36' : 'w-44 h-44'} object-contain`}
                  />
                </div>
              )}

              <div className="flex-1 space-y-3 text-center sm:text-left w-full">
                <p className="text-xs sm:text-sm text-[#5C5048] leading-relaxed">
                  Scan with Google Pay, PhonePe, Paytm, or any UPI app. After payment, send your screenshot &amp; proper address on WhatsApp ({KITCHEN_DISPLAY_PHONE}).
                </p>

                {config.upiId && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#FAF9F6] border border-[#E6E1D6] rounded-lg max-w-full">
                    <span className="text-xs font-medium text-[#33251D] truncate">
                      UPI ID: <span className="font-semibold">{config.upiId}</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      aria-label="Copy UPI ID"
                      className="text-[#665B54] hover:text-[#33251D] shrink-0"
                    >
                      {copiedUpi ? (
                        <Check className="w-3.5 h-3.5 text-[#2E6F40]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
                  {upiDeepLink && (
                    <a
                      href={upiDeepLink}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-2 text-xs font-semibold text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] transition-colors whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {amount && amount > 0 ? `Pay ₹${amount} on GPay / UPI` : 'Open Google Pay / UPI'}
                      </span>
                    </a>
                  )}
                  <a
                    href={postPaymentWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Send payment screenshot and delivery address to Royal Kitchen WhatsApp"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs font-semibold text-white bg-[#256D3F] rounded-lg hover:bg-[#1E5933] transition-colors whitespace-nowrap"
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>WhatsApp Screenshot &amp; Address</span>
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-[#FAF9F6] border border-dashed border-[#D8CFBE] rounded-xl p-4">
              <div className="w-14 h-14 rounded-xl bg-white border border-[#E6E1D6] flex items-center justify-center shrink-0">
                <QrCode className="w-7 h-7 text-[#856F39]" aria-hidden="true" />
              </div>
              <div className="flex-1 text-center sm:text-left">
                <p className="text-sm font-medium text-[#33251D]">
                  Pay via Google Pay / UPI ({KITCHEN_DISPLAY_PHONE})
                </p>
                <p className="text-xs text-[#665B54] mt-0.5 leading-relaxed">
                  Click <span className="font-semibold text-[#33251D]">Link QR / UPI</span> to attach your Google Pay QR screenshot or UPI ID, or request the QR directly on WhatsApp.
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Link Google Pay QR / UPI</span>
                  </button>
                  <a
                    href={whatsappPaymentHelpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#256D3F] rounded-lg hover:bg-[#1E5933] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Request QR on WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Post-Payment Customer Proper Address -> WhatsApp Box */}
          <div className="bg-[#FAF9F6] border border-[#E6E1D6] rounded-xl p-3.5 sm:p-4 space-y-3">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#256D3F]/10 text-[#256D3F] flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-semibold text-[#33251D]">
                    {fulfillment === 'takeaway'
                      ? 'After Payment: Confirm Take-Away on WhatsApp'
                      : 'After Payment: Send Proper Address on WhatsApp'}
                  </h4>
                  <p className="text-[11px] sm:text-xs text-[#665B54] leading-snug mt-0.5">
                    {fulfillment === 'takeaway'
                      ? `Share your payment screenshot on WhatsApp (${KITCHEN_DISPLAY_PHONE}) before collecting your Take-Away order.`
                      : `Share your complete Flat / Building, Road & Landmark directly to ${KITCHEN_DISPLAY_PHONE} for Home Delivery.`}
                  </p>
                </div>
              </div>
              <a
                href={postPaymentWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Send order confirmation on Royal Kitchen WhatsApp"
                title="Send Confirmation on WhatsApp"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#256D3F] text-white hover:bg-[#1E5933] transition-colors shrink-0"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>

            {fulfillment !== 'takeaway' && (
              <div className="space-y-2.5">
                {!compact && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Your Name"
                      aria-label="Customer name for WhatsApp delivery address"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C5] rounded-lg text-[#33251D] placeholder:text-[#9A8E85] focus:outline-none focus:border-[#8C7742]"
                    />
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="Mobile Number"
                      aria-label="Customer mobile number for WhatsApp delivery address"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C5] rounded-lg text-[#33251D] placeholder:text-[#9A8E85] focus:outline-none focus:border-[#8C7742]"
                    />
                  </div>
                )}

                <div>
                  <textarea
                    rows={2}
                    value={addressInput}
                    onChange={(e) => setAddressInput(e.target.value)}
                    placeholder="Flat / Floor, Wing, Building / Society, Road & Near Landmark (Dombivli West)"
                    aria-label="Proper delivery address to send on WhatsApp after payment"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-[#DDD5C5] rounded-lg text-[#33251D] placeholder:text-[#9A8E85] focus:outline-none focus:border-[#8C7742]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleAttachCurrentGps}
                    disabled={gpsStatus === 'locating'}
                    className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 text-xs font-medium text-[#33251D] bg-white border border-[#D8CFBE] rounded-lg hover:border-[#8C7742] disabled:opacity-60 transition-colors"
                  >
                    <LocateFixed className="w-3.5 h-3.5 text-[#856F39]" aria-hidden="true" />
                    <span>
                      {gpsStatus === 'locating'
                        ? 'Getting GPS Pin...'
                        : gpsCoords
                          ? 'GPS Pin Attached ✓'
                          : 'Attach GPS Location Pin'}
                    </span>
                  </button>

                  {gpsCoords && (
                    <button
                      type="button"
                      onClick={() => setGpsCoords(null)}
                      className="text-[11px] font-medium text-[#7A6D63] hover:text-[#33251D] underline"
                    >
                      Clear Pin
                    </button>
                  )}
                </div>

                {gpsStatus === 'error' && gpsError && (
                  <p className="text-[11px] font-medium text-[#9E2A2B]" role="alert">
                    {gpsError}
                  </p>
                )}
              </div>
            )}

            <a
              href={postPaymentWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#256D3F] rounded-lg hover:bg-[#1E5933] transition-colors"
            >
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {fulfillment === 'takeaway'
                  ? 'Send Take-Away Payment Screenshot on WhatsApp'
                  : 'Send Payment & Proper Address on WhatsApp'}
              </span>
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

