import { MapContainer, TileLayer, useMapEvents, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { findNearestRiver, traceDownstream, getRiverStartCoord } from "../utils/riverUtils";

// #3 — Europe bounding box: prevents panning/zooming outside Europe.
// Coordinates: [[southLat, westLng], [northLat, eastLng]]
const EUROPE_BOUNDS = [
  [34, -25],  // SW: southern Mediterranean, west of Portugal
  [72, 45],   // NE: northern Norway, boundary before Russia
];

// #2 — Map Strahler stream order (2–9) to line thickness in pixels.
function orderToWeight(order) {
  if (order >= 8) return 9;
  if (order >= 7) return 6;
  if (order >= 6) return 4;
  if (order >= 5) return 3;
  if (order >= 4) return 2;
  if (order >= 3) return 1.5;
  return 1;
}

/**
 * Listens for map clicks and fires onResult with path + metadata.
 */
function ClickHandler({ onResult }) {
  useMapEvents({
    click(e) {
      const { lng, lat } = e.latlng;
      const nearestId = findNearestRiver(lng, lat);
      if (!nearestId) return;

      const { segments, distanceKm } = traceDownstream(nearestId);
      const riverStart = getRiverStartCoord(nearestId); // [lng, lat]

      onResult({ segments, distanceKm, clickPoint: [lng, lat], riverStart });
    },
  });
  return null;
}

/**
 * Main map component.
 *
 * Props:
 *   result     — { segments, distanceKm, clickPoint, riverStart } | null
 *   onResult   — callback to update result state in parent
 */
export default function Map({ result, onResult }) {
  const segments = result?.segments ?? [];
  const clickPoint = result?.clickPoint;   // [lng, lat]
  const riverStart = result?.riverStart;   // [lng, lat]

  return (
    <MapContainer
      center={[54, 15]}
      zoom={5}
      minZoom={4}
      maxZoom={18}
      maxBounds={EUROPE_BOUNDS}
      maxBoundsViscosity={1.0}
      style={{ height: "100vh", width: "100%" }}
    >
      {/* #1 — CartoDB Positron: white background, black borders/labels, no terrain colors */}
      <TileLayer
        attribution='&copy; <a href="https://carto.com/">CARTO</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
      />

      <ClickHandler onResult={onResult} />

      {/* #5 — Dashed connector: straight line from click point to river start */}
      {clickPoint && riverStart && (
        <Polyline
          positions={[
            [clickPoint[1], clickPoint[0]],
            [riverStart[1], riverStart[0]],
          ]}
          pathOptions={{
            color: "#2979ff",
            weight: 1.5,
            opacity: 0.6,
            dashArray: "6 6",
          }}
        />
      )}

      {/* #2 — River path: each segment thickness scaled by stream order */}
      {segments.map(({ coords, order }, i) => (
        <Polyline
          key={i}
          positions={coords.map(([lng, lat]) => [lat, lng])}
          pathOptions={{
            color: "#2979ff",
            weight: orderToWeight(order),
            opacity: 0.85,
          }}
        />
      ))}
    </MapContainer>
  );
}
