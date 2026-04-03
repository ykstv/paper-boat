import { useState, useEffect } from "react";
import Map from "./components/Map";
import { loadRivers } from "./utils/riverUtils";
import "./App.css";

const FONT = "'Plus Jakarta Sans', system-ui, sans-serif";

export default function App() {
  const [status, setStatus] = useState("Loading river data...");
  const [ready, setReady] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    loadRivers((msg) => {
      if (msg === null) {
        setReady(true);
        setStatus(null);
      } else {
        setStatus(msg);
      }
    });
  }, []);

  const hasPath = result && result.segments.length > 0;

  return (
    <div style={{ position: "relative", height: "100vh" }}>

      {/* Title overlay — sits directly on the map */}
      <div style={{
        position: "absolute",
        top: 28,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 1000,
        textAlign: "center",
        pointerEvents: "none",
        fontFamily: FONT,
      }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#2979ff", letterSpacing: "2px", textTransform: "uppercase", marginBottom: 6, opacity: 0.6 }}>
          Paper Boat
        </div>
        <div style={{ fontSize: 32, fontWeight: 700, color: "#2979ff", letterSpacing: "-0.5px", lineHeight: 1.15 }}>
          Where would your paper boat end up?
        </div>
      </div>

      {/* Loading overlay */}
      {!ready && (
        <div style={{
          position: "absolute",
          inset: 0,
          background: "rgba(255,255,255,0.92)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 2000,
          gap: 12,
          fontFamily: FONT,
        }}>
          <div style={{ fontSize: 36 }}>🚢</div>
          <div style={{ fontSize: 15, color: "#555", fontWeight: 500 }}>{status}</div>
        </div>
      )}

      {/* Instruction hint — bottom center, shown before first click */}
      {ready && !hasPath && (
        <div style={{
          position: "absolute",
          bottom: 32,
          left: "50%",
          transform: "translateX(-50%)",
          background: "#2979ff",
          color: "#fff",
          padding: "10px 22px",
          borderRadius: 100,
          fontSize: 13,
          fontWeight: 500,
          fontFamily: FONT,
          letterSpacing: "0.1px",
          zIndex: 1000,
          pointerEvents: "none",
          whiteSpace: "nowrap",
          boxShadow: "0 2px 12px rgba(41,121,255,0.35)",
        }}>
          Click anywhere on the map
        </div>
      )}

      {/* Clear button — bottom center */}
      {hasPath && (
        <button
          onClick={() => setResult(null)}
          style={{
            position: "absolute",
            bottom: 32,
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(10,10,10,0.7)",
            color: "#fff",
            border: "none",
            padding: "10px 26px",
            borderRadius: 100,
            fontSize: 13,
            fontWeight: 600,
            fontFamily: FONT,
            letterSpacing: "0.1px",
            cursor: "pointer",
            zIndex: 1000,
          }}
        >
          Clear path
        </button>
      )}

      {/* Distance badge — bottom right */}
      {hasPath && (
        <div style={{
          position: "absolute",
          bottom: 32,
          right: 16,
          background: "rgba(10,10,10,0.7)",
          color: "#fff",
          padding: "10px 16px",
          borderRadius: 12,
          fontSize: 13,
          fontFamily: FONT,
          zIndex: 1000,
          pointerEvents: "none",
          lineHeight: 1.5,
        }}>
          <div style={{ fontSize: 11, opacity: 0.65, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.5px" }}>
            Total distance
          </div>
          <div style={{ fontWeight: 600, fontSize: 16 }}>
            {result.distanceKm.toLocaleString()} km
          </div>
        </div>
      )}

      <Map result={result} onResult={setResult} />
    </div>
  );
}
