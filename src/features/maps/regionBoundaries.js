import L from "leaflet";
import boundariesData from "./data/regionBoundaries.json";

export const REGION_BOUNDARIES = boundariesData;

export const MAP_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &middot; Batas wilayah: <a href="https://www.geoboundaries.org/">geoBoundaries</a> (BPS, CC BY 3.0 IGO)';

const positionsCache = new Map();
const boundsCache = new Map();

function ringToLatLngs(ring) {
  return ring.map(([lon, lat]) => [lat, lon]);
}

function geometryToLatLngs(geometry) {
  if (!geometry) return null;
  if (geometry.type === "Polygon") {
    return geometry.coordinates.map(ringToLatLngs);
  }
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.map((poly) => poly.map(ringToLatLngs));
  }
  return null;
}

/**
 * Mengembalikan koordinat [lat, lon] siap pakai untuk komponen <Polygon> react-leaflet.
 * Dikonversi sekali lalu di-cache agar tidak mengalokasi ulang saat ganti metrik/lokasi.
 */
export function getRegionPositions(locationId) {
  if (positionsCache.has(locationId)) return positionsCache.get(locationId);
  const entry = REGION_BOUNDARIES.regions?.[locationId];
  const positions = entry ? geometryToLatLngs(entry.geometry) : null;
  positionsCache.set(locationId, positions);
  return positions;
}

/**
 * Mengembalikan L.LatLngBounds dari bounding box poligon wilayah untuk aksi "Perbesar ke <Lokasi>".
 */
export function getRegionLatLngBounds(locationId) {
  if (boundsCache.has(locationId)) return boundsCache.get(locationId);
  const entry = REGION_BOUNDARIES.regions?.[locationId];
  if (!entry?.bbox || entry.bbox.length !== 4) {
    boundsCache.set(locationId, null);
    return null;
  }
  const [minLon, minLat, maxLon, maxLat] = entry.bbox;
  const bounds = L.latLngBounds([
    [minLat, minLon],
    [maxLat, maxLon],
  ]);
  boundsCache.set(locationId, bounds);
  return bounds;
}
