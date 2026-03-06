import { useEffect, useMemo } from "react";
import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Polygon, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const toMetrics = (points) => {
  if (points.length < 3) {
    return { areaSqft: 0, perimeterFt: 0 };
  }

  const avgLat = (points.reduce((sum, point) => sum + point.lat, 0) / points.length) * (Math.PI / 180);
  const earthRadius = 6378137;
  const projected = points.map((point) => ({
    x: point.lng * (Math.PI / 180) * earthRadius * Math.cos(avgLat),
    y: point.lat * (Math.PI / 180) * earthRadius,
  }));

  let area = 0;
  let perimeter = 0;
  projected.forEach((point, index) => {
    const next = projected[(index + 1) % projected.length];
    area += point.x * next.y - next.x * point.y;
    perimeter += Math.hypot(point.x - next.x, point.y - next.y);
  });

  return {
    areaSqft: Math.abs(area / 2) * 10.7639,
    perimeterFt: perimeter * 3.28084,
  };
};

const MapEvents = ({ onAddPoint }) => {
  useMapEvents({
    click(event) {
      onAddPoint({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });

  return null;
};

const MapViewport = ({ center }) => {
  const map = useMap();

  useEffect(() => {
    map.setView(center, 19, { animate: true });
  }, [center, map]);

  return null;
};

export const MeasurementWorkspace = ({ center, points, onAddPoint, onUndo, onClear, onMetricsChange }) => {
  const metrics = useMemo(() => toMetrics(points), [points]);

  useEffect(() => {
    onMetricsChange(metrics);
  }, [metrics, onMetricsChange]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
        <Card className="overflow-hidden rounded-[1.75rem] border-slate-800 bg-slate-950 text-white shadow-2xl shadow-slate-900/30">
          <CardContent className="p-0">
            <div className="roof-grid relative h-[520px] w-full overflow-hidden" data-testid="measurement-map-wrapper">
              <MapContainer center={center} zoom={19} scrollWheelZoom className="h-full w-full" data-testid="measurement-map-canvas">
                <MapViewport center={center} />
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapEvents onAddPoint={onAddPoint} />
                {points.length > 2 ? <Polygon positions={points} pathOptions={{ color: "#22c55e", weight: 3 }} /> : null}
                {points.map((point, index) => (
                  <CircleMarker
                    key={`${point.lat}-${point.lng}-${index}`}
                    center={point}
                    radius={6}
                    pathOptions={{ color: "#f97316", fillColor: "#f97316", fillOpacity: 1 }}
                  />
                ))}
              </MapContainer>

              <div className="absolute left-4 top-4 max-w-xs rounded-2xl border border-slate-700 bg-slate-900/90 p-4 backdrop-blur-md">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">How to measure better</p>
                <p className="mt-2 text-sm leading-6 text-slate-100" data-testid="measurement-instructions">
                  Click the roof corners in order. This avoids fragile geolocation-only estimates and gives the user final control.
                </p>
              </div>

              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-3 rounded-full border border-slate-700 bg-slate-900/90 px-4 py-3 backdrop-blur-md">
                <Button variant="secondary" className="rounded-full border-slate-600 bg-slate-800 text-white hover:bg-slate-700" onClick={onUndo} data-testid="measurement-undo-button">
                  <RotateCcw className="mr-2 h-4 w-4" /> Undo
                </Button>
                <Button variant="secondary" className="rounded-full border-slate-600 bg-slate-800 text-white hover:bg-slate-700" onClick={onClear} data-testid="measurement-clear-button">
                  <Trash2 className="mr-2 h-4 w-4" /> Clear
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[1.75rem] border-slate-200 bg-white shadow-sm">
          <CardContent className="space-y-5 p-6">
            <div>
              <p className="eyebrow">Live polygon summary</p>
              <h3 className="text-3xl font-black text-slate-900">User-guided roof estimate</h3>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Points placed</p>
                <p className="mt-2 text-4xl font-black text-slate-900" data-testid="measurement-points-count">{points.length}</p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Area estimate</p>
                <p className="mt-2 text-4xl font-black text-slate-900" data-testid="measurement-area-value">
                  {metrics.areaSqft ? `${metrics.areaSqft.toFixed(0)} sq ft` : "Waiting"}
                </p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Perimeter</p>
                <p className="mt-2 text-4xl font-black text-slate-900" data-testid="measurement-perimeter-value">
                  {metrics.perimeterFt ? `${metrics.perimeterFt.toFixed(0)} ft` : "Waiting"}
                </p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Confidence mode</p>
                <p className="mt-2 text-lg font-semibold text-slate-900" data-testid="measurement-confidence-mode">
                  Manual outline correction beats blind geolocation.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};