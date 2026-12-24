import config from '../config/env.js';

export function formatCoords(lat, lng) {
  return `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`;
}

export async function reverseGeocode(lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (Number.isNaN(numLat) || Number.isNaN(numLng)) {
    return { address: 'Karachi, Pakistan', provider: 'fallback' };
  }

  // 1. Try Google Geocoding API proxy if server key is configured
  if (config.hasGoogleMapsKey) {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${numLat},${numLng}&key=${encodeURIComponent(
        config.googleMapsApiKey
      )}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        const first = data?.results?.[0]?.formatted_address;
        if (first) return { address: first, provider: 'google' };
      }
    } catch {
      // gracefully fall through to OSM Nominatim
    }
  }

  // 2. Fallback: OpenStreetMap Nominatim (free, zero-key)
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${numLat}&lon=${numLng}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Pukaar247-Mehfooz-EmergencyApp/1.0' },
    });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      if (data?.display_name) {
        const parts = data.display_name.split(',').slice(0, 4).join(',').trim();
        return { address: parts, provider: 'osm_nominatim' };
      }
    }
  } catch {
    // gracefully fall through to coordinates label
  }

  // 3. Final fallback: formatted coordinates
  return {
    address: `Karachi Area (${formatCoords(numLat, numLng)})`,
    provider: 'coordinates',
  };
}

export async function discoverNearbyPlaces(lat, lng, radius = 4000) {
  if (!config.hasGoogleMapsKey) {
    return { places: [], provider: 'seeded_fallback', message: 'Google API key not set — showing verified Karachi Safe Havens.' };
  }

  const types = [
    { googleType: 'hospital', category: 'hospital' },
    { googleType: 'police', category: 'police' },
    { googleType: 'fire_station', category: 'fire_station' },
  ];

  const discovered = [];
  for (const t of types) {
    try {
      const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radius}&type=${t.googleType}&key=${encodeURIComponent(
        config.googleMapsApiKey
      )}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) continue;
      const data = await res.json();
      const results = (data?.results || []).slice(0, 4);
      for (const r of results) {
        if (!r?.geometry?.location) continue;
        discovered.push({
          name: r.name,
          category: t.category,
          location: {
            type: 'Point',
            coordinates: [r.geometry.location.lng, r.geometry.location.lat],
          },
          address: r.vicinity || 'Karachi, Pakistan',
          phone: t.category === 'police' ? '15' : t.category === 'fire_station' ? '16' : '1122',
          is24x7: true,
          verified: true,
          source: 'google_places',
          services: [t.category.replace('_', ' ').toUpperCase(), 'Google Verified'],
          externalPlaceId: r.place_id,
        });
      }
    } catch {
      // continue to next type
    }
  }

  return {
    places: discovered,
    provider: discovered.length > 0 ? 'google_places' : 'seeded_fallback',
  };
}
