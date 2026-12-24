import api from '../config/api';

function getBrowserGeo() {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        altitude: pos.coords.altitude,
        heading: pos.coords.heading,
        speed: pos.coords.speed,
      }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });
}

async function reverseGeocode(lat, lon) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1&extratags=1&namedetails=1`,
      { signal: AbortSignal.timeout(8000), headers: { 'Accept-Language': 'en' } }
    );
    if (!res.ok) return {};
    const data = await res.json();
    const a = data.address || {};
    return {
      country: a.country || '',
      countryCode: a.country_code?.toUpperCase() || '',
      region: a.state || a.region || '',
      city: a.city || a.town || a.village || a.county || '',
      district: a.suburb || a.neighbourhood || a.quarter || '',
      street: a.road || a.pedestrian || '',
      houseNumber: a.house_number || '',
      postcode: a.postcode || '',
      displayName: data.display_name || '',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    };
  } catch {
    return {};
  }
}

async function fetchGeoFromIP() {
  try {
    const data = await api.getGeo();
    if (data && data.lat && data.lon) return data;
  } catch { /* IP geolocation unavailable; fall back to browser geo */ }
  return null;
}

async function getLocationData() {
  const browserGeo = await getBrowserGeo();

  if (browserGeo) {
    const address = await reverseGeocode(browserGeo.lat, browserGeo.lon);
    const ipData = await fetchGeoFromIP();
    return {
      ip: ipData?.ip || '',
      lat: browserGeo.lat,
      lon: browserGeo.lon,
      ...address,
      isp: ipData?.isp || '',
    };
  }

  return await fetchGeoFromIP();
}

let trackedOnce = false;
let lastTrackTime = 0;
const MIN_INTERVAL = 60_000;

export async function trackLocation(force = false) {
  const now = Date.now();
  if (!force && trackedOnce && (now - lastTrackTime) < MIN_INTERVAL) return;

  try {
    const geo = await getLocationData();
    if (geo) {
      await api.trackLocation(geo);
    } else {
      await api.trackLocation();
    }
    trackedOnce = true;
    lastTrackTime = Date.now();
  } catch { /* tracking is best-effort; never block the caller */ }
}

let heartbeatTimer = null;

export function startHeartbeat(intervalMs = 60_000) {
  stopHeartbeat();
  heartbeatTimer = setInterval(() => {
    api.sendHeartbeat().catch(() => {});
  }, intervalMs);
}

export function stopHeartbeat() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
}

export async function deactivateOnUnload() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return;

    const url = `${import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000/api`}/locations/deactivate`;

    // keepalive keeps the request alive while the page is unloading. The token
    // must go in the Authorization header: sendBeacon cannot set headers, and
    // passing it as ?token= was rejected by the auth middleware (always 401)
    // while also leaking the JWT into the server access log.
    await fetch(url, {
      method: 'POST',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: '{}',
    });
  } catch {
    try {
      await api.deactivateLocation();
    } catch { /* already offline; nothing left to do */ }
  }
}
