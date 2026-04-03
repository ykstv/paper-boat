/**
 * riverUtils.js
 *
 * Handles everything related to the river dataset:
 *   - Loading rivers.json
 *   - Building a spatial index so we can find the nearest river to a click
 *   - Tracing the downstream path from any river segment to the sea
 *   - Calculating total path distance
 */

import RBush from "rbush";

let rivers = null;
let spatialIndex = null;

/**
 * Load rivers.json and build the spatial index.
 * Call this once when the app starts.
 */
export async function loadRivers(onProgress) {
  if (rivers) return;

  onProgress?.("Loading river data...");
  const res = await fetch("/rivers.json");
  const raw = await res.json();

  onProgress?.("Building spatial index...");

  rivers = new Map();
  for (const [id, data] of Object.entries(raw)) {
    rivers.set(parseInt(id), data);
  }

  const items = [];
  for (const [id, { c }] of rivers) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [lng, lat] of c) {
      if (lng < minX) minX = lng;
      if (lat < minY) minY = lat;
      if (lng > maxX) maxX = lng;
      if (lat > maxY) maxY = lat;
    }
    items.push({ minX, minY, maxX, maxY, id });
  }

  spatialIndex = new RBush();
  spatialIndex.load(items);

  onProgress?.(null);
}

/**
 * Given a clicked [lng, lat], find the nearest river segment ID.
 */
export function findNearestRiver(lng, lat) {
  if (!spatialIndex) return null;

  let delta = 0.5;
  let candidates = [];

  while (candidates.length === 0 && delta < 10) {
    candidates = spatialIndex.search({
      minX: lng - delta,
      minY: lat - delta,
      maxX: lng + delta,
      maxY: lat + delta,
    });
    delta *= 2;
  }

  if (candidates.length === 0) return null;

  let bestId = null;
  let bestDist = Infinity;

  for (const { id } of candidates) {
    const { c } = rivers.get(id);
    const dist = minDistanceToPolyline(lng, lat, c);
    if (dist < bestDist) {
      bestDist = dist;
      bestId = id;
    }
  }

  return bestId;
}

/**
 * Get the first coordinate of a river segment (its upstream end).
 * Used to draw the connector line from click → river start.
 */
export function getRiverStartCoord(id) {
  const segment = rivers.get(id);
  if (!segment || segment.c.length === 0) return null;
  return segment.c[0]; // [lng, lat]
}

/**
 * Follow the downstream chain from startId to the sea.
 *
 * Returns:
 *   {
 *     segments: [ { coords: [[lng,lat],...], order: number }, ... ],
 *     distanceKm: number
 *   }
 */
export function traceDownstream(startId) {
  const segments = [];
  const visited = new Set();
  let totalDistance = 0;
  let currentId = startId;

  while (currentId && currentId !== 0) {
    if (visited.has(currentId)) break;
    visited.add(currentId);

    const segment = rivers.get(currentId);
    if (!segment) break;

    totalDistance += polylineDistanceKm(segment.c);
    segments.push({ coords: segment.c, order: segment.o ?? 2 });

    currentId = segment.nd;
  }

  return { segments, distanceKm: Math.round(totalDistance) };
}

// --- Distance helpers ---

/**
 * Sum of haversine distances along a polyline (coords in [lng, lat]).
 */
function polylineDistanceKm(coords) {
  let total = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    total += haversineKm(coords[i], coords[i + 1]);
  }
  return total;
}

/**
 * Haversine formula: great-circle distance between two [lng, lat] points, in km.
 */
function haversineKm([lng1, lat1], [lng2, lat2]) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

// --- Spatial helpers ---

function minDistanceToPolyline(px, py, points) {
  let minDist = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const d = pointToSegmentDistSq(px, py, points[i], points[i + 1]);
    if (d < minDist) minDist = d;
  }
  if (points.length > 0) {
    const [lx, ly] = points[points.length - 1];
    const d = (px - lx) ** 2 + (py - ly) ** 2;
    if (d < minDist) minDist = d;
  }
  return minDist;
}

function pointToSegmentDistSq(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return (px - ax) ** 2 + (py - ay) ** 2;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cx = ax + t * dx, cy = ay + t * dy;
  return (px - cx) ** 2 + (py - cy) ** 2;
}
