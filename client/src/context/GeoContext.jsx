import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../services/api.js';

const GeoContext = createContext(null);

export const KARACHI_DEFAULT = { lat: 24.8607, lng: 67.0011 };

export const KARACHI_PRESETS = [
  { label: 'Gulshan-e-Iqbal', lat: 24.9207, lng: 67.0933 },
  { label: 'Clifton (Teen Talwar)', lat: 24.8224, lng: 67.0285 },
  { label: 'Stadium Road (AKUH)', lat: 24.8919, lng: 67.0747 },
  { label: 'Saddar / Civil Hospital', lat: 24.8588, lng: 67.0099 },
];

export function GeoProvider({ children }) {
  const [coords, setCoords] = useState(KARACHI_DEFAULT);
  const [gpsStatus, setGpsStatus] = useState('locating'); // 'locked' | 'fallback' | 'locating'
  const [address, setAddress] = useState('Karachi, Pakistan');
  const [accuracy, setAccuracy] = useState(null);
  const lastLookupRef = useRef(0);
  const watchIdRef = useRef(null);

  const lookupAddress = useCallback(async (lat, lng, force = false) => {
    const now = Date.now();
    if (!force && now - lastLookupRef.current < 8000) return;
    lastLookupRef.current = now;
    try {
      const data = await apiFetch(`/geo/reverse?lat=${lat}&lng=${lng}`, { timeoutMs: 5000 });
      if (data.address) setAddress(data.address);
    } catch {
      setAddress(`Karachi Area (${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)})`);
    }
  }, []);

  const startLiveWatch = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsStatus('fallback');
      lookupAddress(KARACHI_DEFAULT.lat, KARACHI_DEFAULT.lng, true);
      return;
    }

    setGpsStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(next);
        setAccuracy(Math.round(pos.coords.accuracy));
        setGpsStatus('locked');
        lookupAddress(next.lat, next.lng, true);
      },
      () => {
        setGpsStatus('fallback');
        lookupAddress(KARACHI_DEFAULT.lat, KARACHI_DEFAULT.lng, true);
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 5000 }
    );

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(next);
        setAccuracy(Math.round(pos.coords.accuracy));
        setGpsStatus('locked');
        lookupAddress(next.lat, next.lng, false);
      },
      () => {
        setGpsStatus((prev) => (prev === 'locked' ? prev : 'fallback'));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 3000 }
    );
  }, [lookupAddress]);

  const setManualLocation = useCallback(
    (lat, lng, label) => {
      setCoords({ lat: Number(lat), lng: Number(lng) });
      setAccuracy(25);
      setGpsStatus('fallback');
      if (label) {
        setAddress(label);
      } else {
        lookupAddress(lat, lng, true);
      }
    },
    [lookupAddress]
  );

  useEffect(() => {
    startLiveWatch();
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [startLiveWatch]);

  return (
    <GeoContext.Provider
      value={{
        coords,
        accuracy,
        gpsStatus,
        address,
        refreshGps: startLiveWatch,
        setManualLocation,
        lookupAddress,
      }}
    >
      {children}
    </GeoContext.Provider>
  );
}

export function useGeo() {
  return useContext(GeoContext);
}
