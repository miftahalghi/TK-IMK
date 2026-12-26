import { useEffect, useRef } from "react";
import L from "leaflet";
import { Polygon, Tooltip } from "react-leaflet";
import { getRegionPositions } from "./regionBoundaries.js";
import styles from "./maps.module.css";

function RegionPolygon({ entry, onSelect }) {
  const { location, metric, isSelected, isActive, label } = entry;
  const polygonRef = useRef(null);
  const positions = getRegionPositions(location.id);

  const baseFillOpacity = isSelected ? 0.44 : isActive ? 0.36 : 0.28;
  const hoverFillOpacity = isSelected ? 0.52 : 0.42;

  useEffect(() => {
    const layer = polygonRef.current;
    if (!layer) return;
    const el = layer.getElement?.();
    if (el) {
      el.setAttribute("data-region-id", location.id);
      el.setAttribute("aria-label", `Wilayah ${label}`);
    }
    if (isSelected && typeof layer.bringToFront === "function") {
      layer.bringToFront();
    }
  }, [location.id, label, isSelected]);

  if (!positions) return null;

  const pathOptions = {
    color: isSelected
      ? "var(--color-border-strong)"
      : `var(${metric.info.colorVar})`,
    fillColor: `var(${metric.info.colorVar})`,
    fillOpacity: baseFillOpacity,
    opacity: isSelected ? 0.95 : 0.88,
    weight: isSelected ? 2.5 : isActive ? 2.2 : 1.8,
    className: [styles.regionPolygon, isSelected ? styles.regionPolygonSelected : ""]
      .filter(Boolean)
      .join(" "),
  };

  return (
    <Polygon
      ref={polygonRef}
      positions={positions}
      pathOptions={pathOptions}
      eventHandlers={{
        add: (e) => {
          const el = e.target.getElement?.();
          if (el) {
            el.setAttribute("data-region-id", location.id);
            el.setAttribute("aria-label", `Wilayah ${label}`);
          }
          if (isSelected && typeof e.target.bringToFront === "function") {
            e.target.bringToFront();
          }
        },
        click: () => onSelect(location.id),
        mouseover: (e) => {
          e.target.setStyle({ fillOpacity: hoverFillOpacity });
        },
        mouseout: (e) => {
          e.target.setStyle({ fillOpacity: baseFillOpacity });
        },
      }}
    >
      <Tooltip sticky direction="top" offset={[0, -8]}>
        <strong>{location.name}</strong> · {metric.metricLabel} {metric.displayValue} ({metric.info.label})
      </Tooltip>
    </Polygon>
  );
}

/**
 * Layer poligon batas administratif ADM2 untuk 9 lokasi (CHG-MAPS-001).
 * Dipisah ke komponen tersendiri agar mudah diuji dan mudah di-rollback bila perlu.
 * Warna 100% memakai token CSS var(--...) agar konsisten di mode terang dan gelap (S2).
 */
export default function RegionBoundariesLayer({ entries, onSelect }) {
  // Guard defensif untuk lingkungan tanpa renderer vektor (misalnya jsdom tanpa stub SVG).
  if (!L.Browser.svg && !L.Browser.vml && !L.Browser.canvas) return null;

  return (
    <>
      {entries.map((entry) => (
        <RegionPolygon key={entry.location.id} entry={entry} onSelect={onSelect} />
      ))}
    </>
  );
}
