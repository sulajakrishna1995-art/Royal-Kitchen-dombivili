import { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  Circle,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Compass,
  Crosshair,
  ExternalLink,
  MapPin,
  Navigation,
  Radar,
} from 'lucide-react';
import {
  buildGoogleMapsPinUrl,
  loadKitchenGeofence,
  saveKitchenGeofence,
  type KitchenGeofenceConfig,
} from '../data/kitchenConfig';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

const GEOFENCE_RADII = [
  { label: '500 m', meters: 500 },
  { label: '1 km', meters: 1000 },
  { label: '2 km', meters: 2000 },
  { label: '3 km', meters: 3000 },
  { label: '5 km', meters: 5000 },
];

interface CustomerCheckResult {
  lat: number;
  lng: number;
  distanceMeters: number;
  insideGeofence: boolean;
}

function GeofenceMapInner({
  geofence,
  radiusMeters,
  onSaveLocation,
  customerCheck,
}: {
  geofence: KitchenGeofenceConfig | null;
  radiusMeters: number;
  onSaveLocation: (lat: number, lng: number, source: 'gps' | 'map') => void;
  customerCheck: CustomerCheckResult | null;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const status = useApiLoadingStatus();
  const [viewportCenter, setViewportCenter] = useState<google.maps.LatLngLiteral | null>(
    geofence ? { lat: geofence.lat, lng: geofence.lng } : null
  );
  const [mapLookupError, setMapLookupError] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [markerRef, marker] = useAdvancedMarkerRef();
  const lastFetchedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (geofence) {
      setViewportCenter({ lat: geofence.lat, lng: geofence.lng });
      setMapLookupError(false);
    }
  }, [geofence]);

  useEffect(() => {
    if (geofence || viewportCenter || !placesLib) return;
    const requestKey = 'dombivli-west-center';
    if (lastFetchedKeyRef.current === requestKey) return;
    lastFetchedKeyRef.current = requestKey;

    let cancelled = false;
    placesLib.Place.searchByText({
      textQuery: 'Dombivli West, Thane, Maharashtra 421202',
      fields: ['location'],
      maxResultCount: 1,
    })
      .then(({ places }) => {
        if (cancelled) return;
        const loc = places?.[0]?.location;
        if (loc) {
          setViewportCenter({ lat: loc.lat(), lng: loc.lng() });
        } else {
          setMapLookupError(true);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        // Keep lastFetchedKeyRef latched so failed requests never auto-retry
        const msg = err instanceof Error ? err.message : String(err ?? '');
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429') ||
          msg.toLowerCase().includes('quota')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setMapLookupError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [geofence, viewportCenter, placesLib]);

  useEffect(() => {
    if (map && geofence) {
      map.panTo({ lat: geofence.lat, lng: geofence.lng });
    }
  }, [map, geofence]);

  const handleMarkerDragEnd = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      onSaveLocation(e.latLng.lat(), e.latLng.lng(), 'map');
    },
    [onSaveLocation]
  );

  const handleCircleCenterChanged = useCallback(
    (center: google.maps.LatLng | null | undefined) => {
      if (!center || !geofence) return;
      const nextLat = center.lat();
      const nextLng = center.lng();
      if (
        Math.abs(nextLat - geofence.lat) > 0.00001 ||
        Math.abs(nextLng - geofence.lng) > 0.00001
      ) {
        onSaveLocation(nextLat, nextLng, 'map');
      }
    },
    [geofence, onSaveLocation]
  );

  if (
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE ||
    (mapLookupError && !viewportCenter)
  ) {
    return (
      <div className="h-[340px] sm:h-[380px] w-full flex flex-col items-center justify-center bg-[#FAF9F6] border border-[#E6E1D6] rounded-xl p-6 text-center">
        <MapPin className="w-8 h-8 text-[#856F39] mb-2" aria-hidden="true" />
        <p className="text-sm font-semibold text-[#33251D]">
          Unable to load interactive Google Map
        </p>
        <p className="mt-1 text-xs text-[#665B54] max-w-sm">
          You can still capture your current GPS coordinates above and open the location in Google Maps.
        </p>
      </div>
    );
  }

  if (!viewportCenter) {
    return (
      <div className="h-[340px] sm:h-[380px] w-full flex flex-col items-center justify-center bg-[#FAF9F6] border border-[#E6E1D6] rounded-xl p-6 text-center">
        <Radar className="w-7 h-7 text-[#856F39] mb-2 animate-pulse" aria-hidden="true" />
        <p className="text-sm font-medium text-[#33251D]">
          Loading Dombivli West map…
        </p>
        <p className="mt-1 text-xs text-[#665B54]">
          Or click &ldquo;Use My Current Location&rdquo; above to pin Royal Kitchen immediately.
        </p>
      </div>
    );
  }

  return (
    <div className="h-[340px] sm:h-[380px] w-full rounded-xl overflow-hidden border border-[#E6E1D6]">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={viewportCenter}
        defaultZoom={15}
        gestureHandling="greedy"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        onClick={(ev) => {
          if (ev.detail.latLng) {
            onSaveLocation(ev.detail.latLng.lat, ev.detail.latLng.lng, 'map');
          }
        }}
        style={{ width: '100%', height: '100%' }}
      >
        {geofence && (
          <>
            <Circle
              center={{ lat: geofence.lat, lng: geofence.lng }}
              radius={radiusMeters}
              strokeColor="#856F39"
              strokeOpacity={0.9}
              strokeWeight={2}
              fillColor="#9C8955"
              fillOpacity={0.18}
              draggable
              onCenterChanged={handleCircleCenterChanged}
            />
            <AdvancedMarker
              ref={markerRef}
              position={{ lat: geofence.lat, lng: geofence.lng }}
              draggable
              onDragEnd={handleMarkerDragEnd}
              onClick={() => setInfoOpen(true)}
              title="Royal Kitchen Location (Drag to adjust)"
            >
              <Pin
                background="#33251D"
                borderColor="#856F39"
                glyphColor="#FAF9F6"
                scale={1.15}
              />
            </AdvancedMarker>
            {infoOpen && marker && (
              <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)}>
                <div className="p-1 text-xs text-[#33251D]">
                  <p className="font-semibold">Royal Kitchen (Geofence Center)</p>
                  <p className="mt-0.5 text-[#5C5048]">
                    Radius: {radiusMeters >= 1000 ? `${radiusMeters / 1000} km` : `${radiusMeters} m`}
                  </p>
                  <p className="mt-0.5 tabular-nums text-[#665B54]">
                    {geofence.lat.toFixed(5)}, {geofence.lng.toFixed(5)}
                  </p>
                </div>
              </InfoWindow>
            )}
          </>
        )}

        {customerCheck && (
          <AdvancedMarker
            position={{ lat: customerCheck.lat, lng: customerCheck.lng }}
            title="Your Checked Delivery Location"
          >
            <Pin
              background={customerCheck.insideGeofence ? '#256D3F' : '#9E2A2B'}
              borderColor="#FFFFFF"
              glyphColor="#FFFFFF"
              scale={0.95}
            />
          </AdvancedMarker>
        )}
      </GoogleMap>
    </div>
  );
}

function GeometryDistanceBridge({
  onReady,
}: {
  onReady: (lib: google.maps.GeometryLibrary | null) => void;
}) {
  const geometryLib = useMapsLibrary('geometry');
  useEffect(() => {
    onReady(geometryLib);
  }, [geometryLib, onReady]);
  return null;
}

function GeofenceController({
  geofence,
  geometryLib,
  onSaveLocation,
  onCustomerChecked,
  onGeoError,
  isLocatingKitchen,
  setIsLocatingKitchen,
  isCheckingCustomer,
  setIsCheckingCustomer,
}: {
  geofence: KitchenGeofenceConfig | null;
  geometryLib: google.maps.GeometryLibrary | null;
  onSaveLocation: (lat: number, lng: number, source: 'gps' | 'map') => void;
  onCustomerChecked: (result: CustomerCheckResult) => void;
  onGeoError: (msg: string) => void;
  isLocatingKitchen: boolean;
  setIsLocatingKitchen: (val: boolean) => void;
  isCheckingCustomer: boolean;
  setIsCheckingCustomer: (val: boolean) => void;
}) {
  const computeDistance = (
    a: { lat: number; lng: number },
    b: { lat: number; lng: number }
  ): number => {
    if (geometryLib?.spherical && typeof google !== 'undefined') {
      return geometryLib.spherical.computeDistanceBetween(
        new google.maps.LatLng(a.lat, a.lng),
        new google.maps.LatLng(b.lat, b.lng)
      );
    }
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const earthRadius = 6371000;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const sinLat = Math.sin(dLat / 2);
    const sinLng = Math.sin(dLng / 2);
    const h =
      sinLat * sinLat +
      Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
    return 2 * earthRadius * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  };

  const handleCaptureKitchenLocation = () => {
    onGeoError('');
    if (!navigator.geolocation) {
      onGeoError('Geolocation is not supported in this browser.');
      return;
    }

    setIsLocatingKitchen(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocatingKitchen(false);
        onSaveLocation(position.coords.latitude, position.coords.longitude, 'gps');
      },
      (err) => {
        setIsLocatingKitchen(false);
        if (err.code === err.PERMISSION_DENIED) {
          onGeoError('Location permission denied. Please allow location access or click the map to pin Royal Kitchen.');
        } else {
          onGeoError('Could not retrieve current GPS location. You can click directly on the map to place the Royal Kitchen pin.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleCheckCustomerInGeofence = () => {
    onGeoError('');
    if (!geofence) {
      onGeoError('Set Royal Kitchen location first before checking the delivery geofence.');
      return;
    }
    if (!navigator.geolocation) {
      onGeoError('Geolocation is not supported in this browser.');
      return;
    }

    setIsCheckingCustomer(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsCheckingCustomer(false);
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const distanceMeters = Math.round(
          computeDistance({ lat: geofence.lat, lng: geofence.lng }, { lat, lng })
        );
        onCustomerChecked({
          lat,
          lng,
          distanceMeters,
          insideGeofence: distanceMeters <= geofence.radiusMeters,
        });
      },
      () => {
        setIsCheckingCustomer(false);
        onGeoError('Unable to read your current location for geofence check.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={handleCaptureKitchenLocation}
        disabled={isLocatingKitchen}
        className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-[#FAF9F6] bg-[#33251D] rounded-lg hover:bg-[#4A362B] disabled:opacity-60 transition-colors"
      >
        <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
        <span>
          {isLocatingKitchen
            ? 'Detecting GPS Location…'
            : geofence
              ? 'Update to My Current Location'
              : 'Use My Current Location as Royal Kitchen'}
        </span>
      </button>

      {geofence && (
        <button
          type="button"
          onClick={handleCheckCustomerInGeofence}
          disabled={isCheckingCustomer}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-[#33251D] bg-[#FAF9F6] border border-[#D8CFBE] rounded-lg hover:border-[#8C7742] disabled:opacity-60 transition-colors"
        >
          <Compass className="w-3.5 h-3.5 text-[#856F39]" aria-hidden="true" />
          <span>
            {isCheckingCustomer ? 'Checking Geofence…' : 'Check My Location in Geofence'}
          </span>
        </button>
      )}
    </div>
  );
}

export function KitchenGeofenceMap() {
  const [geofence, setGeofence] = useState<KitchenGeofenceConfig | null>(() =>
    loadKitchenGeofence()
  );
  const [radiusMeters, setRadiusMeters] = useState<number>(
    () => loadKitchenGeofence()?.radiusMeters ?? 2000
  );
  const [customerCheck, setCustomerCheck] = useState<CustomerCheckResult | null>(null);
  const [geoError, setGeoError] = useState('');
  const [isLocatingKitchen, setIsLocatingKitchen] = useState(false);
  const [isCheckingCustomer, setIsCheckingCustomer] = useState(false);
  const [geometryLib, setGeometryLib] = useState<google.maps.GeometryLibrary | null>(null);

  useEffect(() => {
    const syncGeofence = () => {
      const latest = loadKitchenGeofence();
      setGeofence(latest);
      if (latest) setRadiusMeters(latest.radiusMeters);
    };
    window.addEventListener('rk-geofence-updated', syncGeofence);
    window.addEventListener('storage', syncGeofence);
    return () => {
      window.removeEventListener('rk-geofence-updated', syncGeofence);
      window.removeEventListener('storage', syncGeofence);
    };
  }, []);

  const handleSaveLocation = useCallback(
    (lat: number, lng: number, source: 'gps' | 'map') => {
      const next: KitchenGeofenceConfig = {
        lat,
        lng,
        radiusMeters,
        updatedAt: new Date().toISOString(),
        source,
      };
      saveKitchenGeofence(next);
      setGeofence(next);
      setGeoError('');
    },
    [radiusMeters]
  );

  const handleRadiusChange = (nextRadius: number) => {
    setRadiusMeters(nextRadius);
    if (geofence) {
      const updated: KitchenGeofenceConfig = {
        ...geofence,
        radiusMeters: nextRadius,
        updatedAt: new Date().toISOString(),
      };
      saveKitchenGeofence(updated);
      setGeofence(updated);
      if (customerCheck) {
        setCustomerCheck({
          ...customerCheck,
          insideGeofence: customerCheck.distanceMeters <= nextRadius,
        });
      }
    }
  };

  const content = (
    <div className="bg-[#FAF9F6]/94 backdrop-blur-md border border-white/30 rounded-xl p-5 sm:p-6 space-y-4 shadow-[0_12px_32px_-16px_rgba(0,0,0,0.5)]">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#856F39]">
            Geofencing &amp; Live Pin
          </p>
          <h3 className="font-display text-xl font-semibold text-[#33251D] mt-0.5">
            Royal Kitchen Geofence Location
          </h3>
          <p className="text-xs text-[#665B54] mt-1 leading-relaxed">
            Pin your current GPS location as Royal Kitchen and set the delivery geofence radius. Customers can verify if they are inside the zone.
          </p>
        </div>

        {geofence && (
          <a
            href={buildGoogleMapsPinUrl(geofence.lat, geofence.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#33251D] bg-[#FAF9F6] border border-[#D8CFBE] rounded-lg hover:border-[#8C7742] transition-colors shrink-0"
          >
            <Navigation className="w-3.5 h-3.5 text-[#856F39]" aria-hidden="true" />
            <span>Open Pin</span>
            <ExternalLink className="w-3 h-3 text-[#7A6D63]" aria-hidden="true" />
          </a>
        )}
      </div>

      {/* Geofence Controls */}
      <div className="space-y-3">
        <GeofenceController
          geofence={geofence}
          geometryLib={geometryLib}
          onSaveLocation={handleSaveLocation}
          onCustomerChecked={setCustomerCheck}
          onGeoError={setGeoError}
          isLocatingKitchen={isLocatingKitchen}
          setIsLocatingKitchen={setIsLocatingKitchen}
          isCheckingCustomer={isCheckingCustomer}
          setIsCheckingCustomer={setIsCheckingCustomer}
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#5C5048]">Geofence Radius:</span>
          {GEOFENCE_RADII.map((opt) => (
            <button
              key={opt.meters}
              type="button"
              onClick={() => handleRadiusChange(opt.meters)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors ${
                radiusMeters === opt.meters
                  ? 'bg-[#33251D] text-[#FAF9F6] border-[#33251D]'
                  : 'bg-[#FAF9F6] text-[#4E4037] border-[#E0D9CA] hover:border-[#8C7742]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {geoError && (
        <p className="text-xs font-medium text-[#9E2A2B]" role="alert">
          {geoError}
        </p>
      )}

      {geofence && (
        <div className="bg-[#FAF9F6] border border-[#EFECE4] rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#33251D]">
            <MapPin className="w-3.5 h-3.5 text-[#856F39] shrink-0" aria-hidden="true" />
            <span>
              <span className="font-semibold">Kitchen Pin Set:</span>{' '}
              <span className="tabular-nums">
                {geofence.lat.toFixed(5)}, {geofence.lng.toFixed(5)}
              </span>
            </span>
          </div>
          <span className="text-[#665B54]">
            Geofence:{' '}
            <span className="font-semibold text-[#33251D]">
              {radiusMeters >= 1000 ? `${radiusMeters / 1000} km` : `${radiusMeters} m`}
            </span>
          </span>
        </div>
      )}

      {customerCheck && (
        <div
          className={`rounded-lg px-3.5 py-2.5 text-xs font-medium border ${
            customerCheck.insideGeofence
              ? 'bg-[#EDF7F0] border-[#B7DFC2] text-[#1E5933]'
              : 'bg-[#FDF3F2] border-[#F2C9C6] text-[#8E2424]'
          }`}
        >
          {customerCheck.insideGeofence
            ? `Inside Royal Kitchen Home Delivery geofence (${customerCheck.distanceMeters} m away). Delivery charges are excluded and billed separately as actuals, or choose Take-Away.`
            : `Outside Home Delivery geofence (${(customerCheck.distanceMeters / 1000).toFixed(2)} km away). Take-Away is available, or contact Royal Kitchen on WhatsApp to confirm delivery.`}
        </div>
      )}

      {MAPS_API_KEY ? (
        <GeofenceMapInner
          geofence={geofence}
          radiusMeters={radiusMeters}
          onSaveLocation={handleSaveLocation}
          customerCheck={customerCheck}
        />
      ) : (
        <div className="h-[220px] w-full flex flex-col items-center justify-center bg-[#FAF9F6] border border-[#E6E1D6] rounded-xl p-6 text-center">
          <MapPin className="w-7 h-7 text-[#856F39] mb-2" aria-hidden="true" />
          <p className="text-sm font-medium text-[#33251D]">
            Google Maps API key not configured
          </p>
          <p className="mt-1 text-xs text-[#665B54] max-w-sm">
            You can still capture your current GPS coordinates above to link Royal Kitchen&apos;s location.
          </p>
        </div>
      )}
    </div>
  );

  if (!MAPS_API_KEY) {
    return content;
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      language="en"
      region="IN"
      libraries={['marker', 'places', 'geometry']}
    >
      <GeometryDistanceBridge onReady={setGeometryLib} />
      {content}
    </APIProvider>
  );
}
