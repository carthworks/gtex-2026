"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import worldAtlas from "world-atlas/countries-110m.json";
import {
  Compass,
  Globe,
  Loader2,
  MapPin,
  Maximize2,
  MessageSquare,
  Search,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { apiUrl } from "@/lib/api-url";
import type { MapCompanyDot } from "@/lib/data-store";
import { STATUS_META } from "@/lib/outreach-templates";
import type { FacetItem, OutreachStatus } from "@/types/company";

interface WorldMapViewProps {
  initialDots: MapCompanyDot[];
  queryString: string;
  hasActiveFilters: boolean;
  sectors: FacetItem[];
  onSelectCompanyId: (companyId: string) => void;
  onJumpToCountry: (country: string) => void;
  refreshKey?: number;
}

const WIDTH = 1000;
const HEIGHT = 500;

const STATUS_DOT_COLOR: Record<OutreachStatus, string> = {
  new: "#60a5fa",
  shortlisted: "#fbbf24",
  contacted: "#38bdf8",
  replied: "#c084fc",
  meeting_booked: "#34d399",
  not_interested: "#fb7185",
};

const REGION_DOT_COLOR: Record<string, string> = {
  "Middle East": "#f59e0b",
  Europe: "#60a5fa",
  "Asia-Pacific": "#34d399",
  "North America": "#a78bfa",
  Africa: "#fb7185",
  "Latin America": "#2dd4bf",
  Other: "#94a3b8",
};

const VIEW_PRESETS: Array<{
  label: string;
  zoom: number;
  x: number;
  y: number;
}> = [
  { label: "World", zoom: 1, x: 0, y: 0 },
  { label: "Middle East", zoom: 4.2, x: -165, y: -10 },
  { label: "Europe", zoom: 3.6, x: -55, y: 115 },
  { label: "Asia-Pacific", zoom: 2.6, x: -245, y: 5 },
  { label: "North America", zoom: 2.5, x: 245, y: 65 },
  { label: "Africa", zoom: 2.6, x: -45, y: -75 },
];

export function WorldMapView({
  initialDots,
  queryString,
  hasActiveFilters,
  sectors,
  onSelectCompanyId,
  onJumpToCountry,
  refreshKey = 0,
}: WorldMapViewProps) {
  const [dots, setDots] = useState<MapCompanyDot[]>(initialDots);
  const [loading, setLoading] = useState(false);
  const [colorMode, setColorMode] = useState<"status" | "region">("region");
  const [localSector, setLocalSector] = useState("");
  const [localSearch, setLocalSearch] = useState("");

  // Interactive zoom/pan state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  // Hover tooltip state
  const [hovered, setHovered] = useState<{
    dot: MapCompanyDot;
    clientX: number;
    clientY: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Build Natural Earth projection & country vector paths once
  const { projection, landPaths } = useMemo(() => {
    const topo = worldAtlas as unknown as Topology<{
      countries: GeometryCollection;
    }>;
    const countriesGeo = feature(topo, topo.objects.countries);
    const proj = geoNaturalEarth1().fitExtent(
      [
        [16, 16],
        [WIDTH - 16, HEIGHT - 16],
      ],
      countriesGeo
    );
    const pathGen = geoPath(proj);
    const paths = countriesGeo.features.map((f, idx) => ({
      id: String(f.id ?? idx),
      d: pathGen(f) || "",
    }));
    return { projection: proj, landPaths: paths };
  }, []);

  // Fetch filtered/updated dots only when directory filters or outreach status change
  useEffect(() => {
    if (!hasActiveFilters && refreshKey === 0) {
      setDots(initialDots);
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(apiUrl(`/api/companies?mode=map&${queryString}`), {
          cache: "no-store",
        });
        if (res.ok && !cancelled) {
          const json = await res.json();
          if (Array.isArray(json.dots)) {
            setDots(json.dots);
          }
        }
      } catch {
        // keep current dots on transient error
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [queryString, hasActiveFilters, refreshKey, initialDots]);

  // Local map-level quick filter (search + sector) + SVG projection
  const projectedDots = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    const filtered = dots.filter((d) => {
      if (localSector && d.primarySector !== localSector) return false;
      if (
        q &&
        !d.name.toLowerCase().includes(q) &&
        !d.country.toLowerCase().includes(q) &&
        !d.primarySector.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return filtered
      .map((d) => {
        const xy = projection([d.lng, d.lat]);
        if (!xy) return null;
        return { ...d, x: xy[0], y: xy[1] };
      })
      .filter(Boolean) as Array<MapCompanyDot & { x: number; y: number }>;
  }, [dots, localSearch, localSector, projection]);

  const topCountriesOnMap = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of projectedDots) {
      counts.set(d.country, (counts.get(d.country) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [projectedDots]);

  function handleWheel(e: React.WheelEvent) {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.2 : 0.84;
    setZoom((z) => Math.max(1, Math.min(8, Number((z * factor).toFixed(2)))));
  }

  function handlePointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).dataset.dot === "true") return;
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragging) return;
    const dx = (e.clientX - dragStartRef.current.x) / zoom;
    const dy = (e.clientY - dragStartRef.current.y) / zoom;
    setPan({
      x: Math.max(-450, Math.min(450, dragStartRef.current.panX + dx)),
      y: Math.max(-260, Math.min(260, dragStartRef.current.panY + dy)),
    });
  }

  function handlePointerUp() {
    setDragging(false);
  }

  function applyPreset(preset: (typeof VIEW_PRESETS)[number]) {
    setZoom(preset.zoom);
    setPan({ x: preset.x, y: preset.y });
  }

  const dotRadius = Math.max(1.3, 3.1 / Math.pow(zoom, 0.55));

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0b1220] text-slate-100 shadow-xl">
      {/* Top Map Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-900/80 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400">
            <Globe className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">
              Global Company Dot Map
            </h2>
            <p className="text-[11px] text-slate-400">
              {loading
                ? "Plotting worldwide companies..."
                : `${projectedDots.length.toLocaleString("en-US")} companies plotted · Hover any dot to inspect, click to pitch`}
            </p>
          </div>
        </div>

        {/* Map Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Find dot on map..."
              className="w-40 rounded-lg border border-slate-700 bg-slate-800/90 py-1.5 pr-2.5 pl-8 text-xs text-slate-100 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none sm:w-48"
            />
          </div>

          <select
            value={localSector}
            onChange={(e) => setLocalSector(e.target.value)}
            className="max-w-[180px] rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-xs text-slate-200 focus:border-indigo-400 focus:outline-none"
          >
            <option value="">All Primary Sectors</option>
            {sectors.map((s) => (
              <option key={s.value} value={s.value}>
                {s.value} ({s.count})
              </option>
            ))}
          </select>

          {/* Color Mode Switch */}
          <div className="flex items-center rounded-lg border border-slate-700 bg-slate-800 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setColorMode("region")}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                colorMode === "region"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              By Region
            </button>
            <button
              type="button"
              onClick={() => setColorMode("status")}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                colorMode === "status"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              By Outreach
            </button>
          </div>
        </div>
      </div>

      {/* Region Zoom Presets Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/50 px-5 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <Compass className="h-3.5 w-3.5" /> Focus:
          </span>
          {VIEW_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="rounded-md border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:border-indigo-400 hover:text-white"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(8, Number((z * 1.35).toFixed(2))))
            }
            className="rounded-md border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:border-indigo-400 hover:text-white"
            title="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(1, Number((z / 1.35).toFixed(2))))
            }
            className="rounded-md border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:border-indigo-400 hover:text-white"
            title="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => applyPreset(VIEW_PRESETS[0])}
            className="rounded-md border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:border-indigo-400 hover:text-white"
            title="Reset zoom"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <span className="ml-1 text-[11px] text-slate-400 tabular-nums">
            {zoom.toFixed(1)}x
          </span>
        </div>
      </div>

      {/* Interactive SVG Map Canvas */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          handlePointerUp();
          setHovered(null);
        }}
        className={`relative aspect-[2/1] max-h-[580px] w-full select-none overflow-hidden bg-[radial-gradient(ellipse_at_center,_#132038_0%,_#090f1d_75%)] ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {loading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs">
            <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-200">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
              Plotting all companies on the world map...
            </div>
          </div>
        )}

        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-full w-full"
          role="img"
          aria-label="World map with all companies plotted as dots"
        >
          <g
            transform={`translate(${WIDTH / 2}, ${HEIGHT / 2}) scale(${zoom}) translate(${
              -WIDTH / 2 + pan.x
            }, ${-HEIGHT / 2 + pan.y})`}
          >
            {/* World Country Polygons */}
            <g>
              {landPaths.map((p) => (
                <path
                  key={p.id}
                  d={p.d}
                  fill="#1b2942"
                  stroke="#33486b"
                  strokeWidth={0.55 / Math.sqrt(zoom)}
                  className="transition-colors duration-150 hover:fill-[#243757]"
                />
              ))}
            </g>

            {/* All Plotted Company Dots */}
            <g>
              {projectedDots.map((dot) => {
                const fill =
                  colorMode === "status"
                    ? STATUS_DOT_COLOR[dot.status] || "#60a5fa"
                    : REGION_DOT_COLOR[dot.region] || "#60a5fa";
                const isHovered = hovered?.dot.id === dot.id;
                return (
                  <circle
                    key={dot.id}
                    data-dot="true"
                    cx={dot.x}
                    cy={dot.y}
                    r={isHovered ? dotRadius * 2.1 : dotRadius}
                    fill={fill}
                    fillOpacity={isHovered ? 1 : 0.85}
                    stroke={isHovered ? "#ffffff" : "#0b1220"}
                    strokeWidth={
                      isHovered ? 1.2 / Math.sqrt(zoom) : 0.35 / Math.sqrt(zoom)
                    }
                    className="cursor-pointer transition-all duration-100"
                    onMouseEnter={(e) =>
                      setHovered({
                        dot,
                        clientX: e.clientX,
                        clientY: e.clientY,
                      })
                    }
                    onMouseMove={(e) =>
                      setHovered({
                        dot,
                        clientX: e.clientX,
                        clientY: e.clientY,
                      })
                    }
                    onMouseLeave={() => setHovered(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCompanyId(dot.id);
                    }}
                  />
                );
              })}
            </g>
          </g>
        </svg>

        {/* Hover Floating Tooltip */}
        {hovered && containerRef.current && (
          <div
            style={{
              left: Math.min(
                containerRef.current.clientWidth - 260,
                Math.max(
                  12,
                  hovered.clientX -
                    containerRef.current.getBoundingClientRect().left +
                    14
                )
              ),
              top: Math.max(
                12,
                hovered.clientY -
                  containerRef.current.getBoundingClientRect().top -
                  12
              ),
            }}
            className="pointer-events-none absolute z-30 w-60 rounded-xl border border-slate-700/90 bg-slate-900/95 p-3 shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-bold text-white">
                {hovered.dot.name}
              </span>
              <span
                className="mt-0.5 h-2 w-2 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    colorMode === "status"
                      ? STATUS_DOT_COLOR[hovered.dot.status]
                      : REGION_DOT_COLOR[hovered.dot.region],
                }}
              />
            </div>
            <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-300">
              <MapPin className="h-3 w-3 text-indigo-400" />
              {hovered.dot.country} · {hovered.dot.region}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              {hovered.dot.primarySector}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-slate-800 pt-2 text-[10px]">
              <span className="font-medium text-slate-300">
                Status: {STATUS_META[hovered.dot.status]?.label || "New"}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-indigo-400">
                <MessageSquare className="h-3 w-3" /> Click to pitch
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Legend & Top Hotspots Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/90 px-5 py-3 text-[11px]">
        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3">
          {colorMode === "region"
            ? Object.entries(REGION_DOT_COLOR).map(([region, color]) => (
                <span
                  key={region}
                  className="inline-flex items-center gap-1.5 text-slate-300"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  {region}
                </span>
              ))
            : (Object.keys(STATUS_DOT_COLOR) as OutreachStatus[]).map((st) => (
                <span
                  key={st}
                  className="inline-flex items-center gap-1.5 text-slate-300"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: STATUS_DOT_COLOR[st] }}
                  />
                  {STATUS_META[st].label}
                </span>
              ))}
        </div>

        {/* Quick-filter top hotspots */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-500">Top hubs:</span>
          {topCountriesOnMap.slice(0, 5).map(([country, count]) => (
            <button
              key={country}
              type="button"
              onClick={() => onJumpToCountry(country)}
              className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300 hover:border-indigo-400 hover:text-white"
            >
              {country} ({count})
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
