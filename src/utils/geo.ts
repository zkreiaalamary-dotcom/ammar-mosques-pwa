export interface GeoPoint {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_KM = 6371;

export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Straight-line distance vs an honest illustrative road multiplier (~1.28x),
 * explicitly labeled in UI as an offline approximation without live road routing.
 */
export function estimateDistances(from: GeoPoint | null, to: GeoPoint) {
  if (!from) return null;
  const directKm = haversineDistanceKm(from, to);
  const approxRoadKm = directKm * 1.28;
  return {
    directKm,
    approxRoadKm,
  };
}

export const SAUDI_CITY_CENTERS: Record<string, GeoPoint> = {
  'مكة المكرمة': { lat: 21.4225, lng: 39.8262 },
  'المدينة المنورة': { lat: 24.4672, lng: 39.6111 },
  'الرياض': { lat: 24.7136, lng: 46.6753 },
  'جدة': { lat: 21.5433, lng: 39.1728 },
  'الطائف': { lat: 21.2854, lng: 40.4262 },
  'الهدا': { lat: 21.36, lng: 40.38 },
  'الدمام والخبر': { lat: 26.3927, lng: 50.1453 },
  'أبها': { lat: 18.2164, lng: 42.5053 },
};
