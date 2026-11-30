"use client";

import React, { useEffect, useRef, useState } from "react";
import type * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  Compass,
  Crosshair,
  Layers,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  buildDishesGeoJson,
  getDishCategory,
  mergeProvincesWithGeoJson,
  type CulinaryDishItem,
  type ProvinceRecord,
} from "@/lib/culinary-map-data";
import { useAdminStore } from "@/lib/admin-store";
import { useToast } from "@/components/ui/ToastProvider";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPopover } from "@/components/ui/GlassPopover";

export type MapStyleMode = "standard" | "satellite" | "terrain";
export type MapLoadStatus = "loading" | "ready" | "error";

function isWebGLAvailable(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

function geoJsonGeometryToSvgPath(geometry: GeoJSON.Geometry): string {
  const ringToPath = (ring: GeoJSON.Position[]) =>
    ring
      .map(
        ([lng, lat], idx) =>
          `${idx === 0 ? "M" : "L"}${lng.toFixed(3)},${(-lat).toFixed(3)}`
      )
      .join(" ") + " Z";

  if (geometry.type === "Polygon") {
    return geometry.coordinates.map(ringToPath).join(" ");
  }
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates
      .map((poly) => poly.map(ringToPath).join(" "))
      .join(" ");
  }
  return "";
}

export interface MapLayerVisibility {
  provinces: boolean;
  dishes: boolean;
  surplusHeatmap: boolean;
}

interface CulinaryMapCanvasProps {
  provinces: ProvinceRecord[];
  dishes: CulinaryDishItem[];
  selectedProvinceSlug: string;
  hoveredDishId: string | null;
  pickMode: boolean;
  flyToBounds: [number, number, number, number] | null;
  onSelectProvince: (slug: string) => void;
  onSelectDish: (dish: CulinaryDishItem) => void;
  onEditDish?: (dish: CulinaryDishItem) => void;
  onHoverDish: (dishId: string | null) => void;
  onPickCoordinates: (coords: [number, number]) => void;
}

function getMapStyle(
  mode: MapStyleMode,
  isDark: boolean,
  useOsmFallback: boolean
): string | maplibregl.StyleSpecification {
  if (mode === "standard" && !useOsmFallback) {
    return isDark
      ? "https://tiles.openfreemap.org/styles/dark"
      : "https://tiles.openfreemap.org/styles/liberty";
  }

  const tileUrl =
    mode === "satellite"
      ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
      : mode === "terrain"
      ? "https://tile.opentopomap.org/{z}/{x}/{y}.png"
      : "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

  const attribution =
    mode === "satellite"
      ? "Tiles © Esri"
      : mode === "terrain"
      ? "© OpenTopoMap (CC-BY-SA) © OpenStreetMap contributors"
      : "© OpenStreetMap contributors";

  return {
    version: 8,
    sources: {
      "base-tiles": {
        type: "raster",
        tiles: [tileUrl],
        tileSize: 256,
        attribution,
      },
    },
    layers: [
      {
        id: "base-tiles-layer",
        type: "raster",
        source: "base-tiles",
        minzoom: 0,
        maxzoom: 19,
      },
    ],
  };
}

export function CulinaryMapCanvas({
  provinces,
  dishes,
  selectedProvinceSlug,
  hoveredDishId,
  pickMode,
  flyToBounds,
  onSelectProvince,
  onSelectDish,
  onEditDish,
  onHoverDish,
  onPickCoordinates,
}: CulinaryMapCanvasProps) {
  const { theme } = useAdminStore();
  const { showToast } = useToast();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const hoveredProvRef = useRef<string | null>(null);
  const prevSelectedRef = useRef<string | null>(null);
  const rawGeoJsonRef = useRef<GeoJSON.FeatureCollection | null>(null);
  const osmFallbackRef = useRef(false);

  const [mapStatus, setMapStatus] = useState<MapLoadStatus>("loading");
  const [errorReason, setErrorReason] = useState<string>("");
  const [retryKey, setRetryKey] = useState(0);
  const [svgGeoJson, setSvgGeoJson] = useState<GeoJSON.FeatureCollection | null>(null);
  const [usingOsmFallback, setUsingOsmFallback] = useState(false);
  const mapReady = mapStatus === "ready";
  const tileError = mapStatus === "error";
  const [styleMode, setStyleMode] = useState<MapStyleMode>("standard");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [ctrlHintVisible, setCtrlHintVisible] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [layersAnchor, setLayersAnchor] = useState<DOMRect | null>(null);
  const [layers, setLayers] = useState<MapLayerVisibility>({
    provinces: true,
    dishes: true,
    surplusHeatmap: false,
  });
  const [hoverInfo, setHoverInfo] = useState<{
    name: string;
    count: number;
    status: string;
  } | null>(null);

  const provincesRef = useRef(provinces);
  const dishesRef = useRef(dishes);
  const pickModeRef = useRef(pickMode);
  const onSelectProvinceRef = useRef(onSelectProvince);
  const onSelectDishRef = useRef(onSelectDish);
  const onEditDishRef = useRef(onEditDish);
  const onHoverDishRef = useRef(onHoverDish);
  const onPickCoordinatesRef = useRef(onPickCoordinates);

  useEffect(() => {
    provincesRef.current = provinces;
    dishesRef.current = dishes;
    pickModeRef.current = pickMode;
    onSelectProvinceRef.current = onSelectProvince;
    onSelectDishRef.current = onSelectDish;
    onEditDishRef.current = onEditDish;
    onHoverDishRef.current = onHoverDish;
    onPickCoordinatesRef.current = onPickCoordinates;
  }, [
    provinces,
    dishes,
    pickMode,
    onSelectProvince,
    onSelectDish,
    onEditDish,
    onHoverDish,
    onPickCoordinates,
  ]);

  const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const attachCustomSourcesAndLayers = (map: maplibregl.Map) => {
    const provGeo = mergeProvincesWithGeoJson(
      provincesRef.current,
      rawGeoJsonRef.current
    );
    const dishGeo = buildDishesGeoJson(dishesRef.current);

    if (!map.getSource("provinces-src")) {
      map.addSource("provinces-src", {
        type: "geojson",
        data: provGeo,
        promoteId: "slug",
      });
    }

    if (!map.getLayer("provinces-fill")) {
      map.addLayer({
        id: "provinces-fill",
        type: "fill",
        source: "provinces-src",
        paint: {
          "fill-color": [
            "case",
            ["boolean", ["feature-state", "selected"], false],
            "#1E6B43",
            ["==", ["get", "status"], "full"],
            "#9BF5A8",
            "#CBD5D0",
          ],
          "fill-opacity": [
            "case",
            ["boolean", ["feature-state", "selected"], false],
            0.55,
            ["boolean", ["feature-state", "hover"], false],
            0.62,
            ["==", ["get", "status"], "full"],
            0.42,
            0.32,
          ],
        },
      });
    }

    if (!map.getLayer("provinces-outline")) {
      map.addLayer({
        id: "provinces-outline",
        type: "line",
        source: "provinces-src",
        paint: {
          "line-color": [
            "case",
            ["boolean", ["feature-state", "selected"], false],
            "#14532D",
            "#2E8B57",
          ],
          "line-width": [
            "case",
            ["boolean", ["feature-state", "selected"], false],
            2.5,
            1,
          ],
          "line-opacity": 0.75,
        },
      });
    }

    if (!map.getSource("dishes-src")) {
      map.addSource("dishes-src", {
        type: "geojson",
        data: dishGeo,
        cluster: true,
        clusterMaxZoom: 9,
        clusterRadius: 42,
      });
    }

    if (!map.getLayer("dishes-heatmap")) {
      map.addLayer({
        id: "dishes-heatmap",
        type: "heatmap",
        source: "dishes-src",
        layout: { visibility: "none" },
        paint: {
          "heatmap-weight": 1,
          "heatmap-intensity": 1.1,
          "heatmap-radius": 28,
          "heatmap-color": [
            "interpolate",
            ["linear"],
            ["heatmap-density"],
            0,
            "rgba(30,107,67,0)",
            0.4,
            "rgba(155,245,168,0.65)",
            1,
            "rgba(30,107,67,0.9)",
          ],
        },
      });
    }

    if (!map.getLayer("dishes-clusters")) {
      map.addLayer({
        id: "dishes-clusters",
        type: "circle",
        source: "dishes-src",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#1E6B43",
          "circle-radius": ["step", ["get", "point_count"], 16, 5, 20, 15, 24],
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#FFFFFF",
        },
      });
    }

    if (!map.getLayer("dishes-cluster-count")) {
      map.addLayer({
        id: "dishes-cluster-count",
        type: "symbol",
        source: "dishes-src",
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-font": ["Noto Sans Bold"],
          "text-size": 12,
        },
        paint: {
          "text-color": "#FFFFFF",
        },
      });
    }

    if (!map.getLayer("dishes-points")) {
      map.addLayer({
        id: "dishes-points",
        type: "circle",
        source: "dishes-src",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-radius": 7.5,
          "circle-color": [
            "match",
            ["get", "category"],
            "Protein & Laut",
            "#0284C7",
            "Umbi & Serealia",
            "#D97706",
            "Roti & Kue",
            "#9333EA",
            "#2E8B57",
          ],
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#FFFFFF",
        },
      });
    }

    if (!map.getLayer("dishes-labels")) {
      map.addLayer({
        id: "dishes-labels",
        type: "symbol",
        source: "dishes-src",
        filter: ["!", ["has", "point_count"]],
        minzoom: 7.5,
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Regular"],
          "text-size": 11,
          "text-offset": [0, 1.3],
          "text-anchor": "top",
        },
        paint: {
          "text-color": "#14532D",
          "text-halo-color": "#FFFFFF",
          "text-halo-width": 1.5,
        },
      });
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;
    let isMounted = true;
    let wheelCleanup: (() => void) | null = null;
    let timeoutId: number | null = null;
    let loadedOnce = false;

    // Muat GeoJSON batas 38 provinsi statis (dipakai juga oleh fallback SVG)
    const loadGeoJson = fetch("/data/indonesia-provinces.geojson")
      .then((res) => (res.ok ? res.json() : null))
      .then((geo) => {
        if (!isMounted || !geo) return;
        const fc = geo as GeoJSON.FeatureCollection;
        rawGeoJsonRef.current = fc;
        setSvgGeoJson(fc);
        const currentMap = mapRef.current;
        if (currentMap) {
          const src = currentMap.getSource("provinces-src") as
            | maplibregl.GeoJSONSource
            | undefined;
          if (src) {
            src.setData(mergeProvincesWithGeoJson(provincesRef.current, fc));
          }
        }
      })
      .catch(() => undefined);

    // Timeout eksplisit 12 detik agar placeholder tidak pernah menggantung
    timeoutId = window.setTimeout(() => {
      if (!isMounted || loadedOnce) return;
      setMapStatus("error");
      setErrorReason("Batas waktu 12 detik terlampaui saat memuat peta.");
    }, 12000);

    const init = async () => {
      if (!isWebGLAvailable()) {
        if (timeoutId !== null) {
          window.clearTimeout(timeoutId);
          timeoutId = null;
        }
        if (isMounted) {
          setMapStatus("error");
          setErrorReason("WebGL tidak tersedia pada perangkat atau browser ini.");
        }
        return;
      }

      const ml = await import("maplibre-gl");
      if (!isMounted || !mapContainerRef.current) return;

      // Pastikan worker MapLibre v6 dimuat dari public/ lokal (fix Turbopack ESM worker)
      ml.setWorkerUrl("/maplibre-gl-worker.mjs");

      const containerEl = mapContainerRef.current;
      if (containerEl.clientHeight <= 0) {
        containerEl.style.minHeight = "360px";
      }

      const map = new ml.Map({
        container: containerEl,
        style: getMapStyle(styleMode, theme === "dark", osmFallbackRef.current),
        center: [118, -2.5],
        zoom: 4.2,
        minZoom: 3.5,
        maxZoom: 17,
        maxBounds: [
          [90, -14],
          [146, 10],
        ],
        scrollZoom: false,
        attributionControl: false,
      });

      mapRef.current = map;

      const markReady = () => {
        if (!isMounted) return;
        loadedOnce = true;
        if (timeoutId !== null) {
          window.clearTimeout(timeoutId);
          timeoutId = null;
        }
        setMapStatus("ready");
        try {
          attachCustomSourcesAndLayers(map);
          if (selectedProvinceSlug && map.getSource("provinces-src")) {
            map.setFeatureState(
              { source: "provinces-src", id: selectedProvinceSlug },
              { selected: true }
            );
            prevSelectedRef.current = selectedProvinceSlug;
          }
        } catch (err) {
          console.error("[CulinaryMapCanvas] Gagal memasang layer GeoJSON:", err);
        }
      };

      map.on("error", (ev) => {
        if (!isMounted) return;
        const msg = ev?.error?.message ?? "Gagal memuat sumber peta.";
        // Jika belum siap dan OpenFreeMap gagal, coba fallback OSM raster sekali
        if (!loadedOnce && styleMode === "standard" && !osmFallbackRef.current) {
          osmFallbackRef.current = true;
          setUsingOsmFallback(true);
          try {
            map.setStyle(getMapStyle("standard", theme === "dark", true));
            map.once("style.load", () => {
              markReady();
            });
          } catch {
            setMapStatus("error");
            setErrorReason(msg);
          }
          return;
        }
        if (!loadedOnce) {
          setMapStatus("error");
          setErrorReason(msg);
        }
      });

      map.on("load", () => {
        markReady();
      });

      // Ctrl + scroll zoom hint
      const canvasEl = containerEl;
      const handleWheel = (e: WheelEvent) => {
        if (e.ctrlKey || e.metaKey) {
          map.scrollZoom.enable();
          setCtrlHintVisible(false);
        } else {
          map.scrollZoom.disable();
          setCtrlHintVisible(true);
          window.setTimeout(() => setCtrlHintVisible(false), 1600);
        }
      };
      canvasEl.addEventListener("wheel", handleWheel, { passive: true });
      wheelCleanup = () => canvasEl.removeEventListener("wheel", handleWheel);

      void loadGeoJson;

      map.on("mousemove", "provinces-fill", (e: maplibregl.MapLayerMouseEvent) => {
        const feat = e.features?.[0];
        if (!feat) return;
        const slug = String(feat.properties?.slug ?? "");
        map.getCanvas().style.cursor = pickModeRef.current
          ? "crosshair"
          : "pointer";

        if (hoveredProvRef.current && hoveredProvRef.current !== slug) {
          map.setFeatureState(
            { source: "provinces-src", id: hoveredProvRef.current },
            { hover: false }
          );
        }
        hoveredProvRef.current = slug;
        map.setFeatureState(
          { source: "provinces-src", id: slug },
          { hover: true }
        );

        const count = dishesRef.current.filter(
          (d) => d.provinceSlug === slug
        ).length;
        setHoverInfo({
          name: String(feat.properties?.name ?? ""),
          count,
          status: String(feat.properties?.status ?? ""),
        });
      });

      map.on("mouseleave", "provinces-fill", () => {
        map.getCanvas().style.cursor = pickModeRef.current ? "crosshair" : "";
        if (hoveredProvRef.current) {
          map.setFeatureState(
            { source: "provinces-src", id: hoveredProvRef.current },
            { hover: false }
          );
          hoveredProvRef.current = null;
        }
        setHoverInfo(null);
      });

      map.on("click", (e: maplibregl.MapMouseEvent) => {
        if (pickModeRef.current) {
          onPickCoordinatesRef.current([
            Number(e.lngLat.lng.toFixed(4)),
            Number(e.lngLat.lat.toFixed(4)),
          ]);
          return;
        }

        const dishFeats = map.queryRenderedFeatures(e.point, {
          layers: ["dishes-points"],
        });
        if (dishFeats.length > 0) {
          const id = String(dishFeats[0].properties?.id ?? "");
          const dish = dishesRef.current.find((d) => d.id === id);
          if (dish) {
            onSelectDishRef.current(dish);
            popupRef.current?.remove();

            const card = document.createElement("div");
            card.style.cssText = "width:220px;overflow:hidden;border-radius:10px;font-family:inherit;";

            const img = document.createElement("img");
            img.src = dish.photoUrl;
            img.alt = dish.name;
            img.style.cssText = "width:100%;height:84px;object-fit:cover;display:block;";
            card.appendChild(img);

            const body = document.createElement("div");
            body.style.cssText = "padding:8px 10px;";

            const cat = document.createElement("div");
            cat.textContent = getDishCategory(dish);
            cat.style.cssText = "font-size:10px;font-weight:700;color:#1E6B43;margin-bottom:2px;";
            body.appendChild(cat);

            const titleEl = document.createElement("div");
            titleEl.textContent = dish.name;
            titleEl.style.cssText = "font-weight:700;font-size:12px;color:#111827;line-height:1.3;";
            body.appendChild(titleEl);

            const metaEl = document.createElement("div");
            metaEl.textContent = `${dish.city} • ${dish.durationMinutes} mnt`;
            metaEl.style.cssText = "font-size:11px;color:#6B7280;margin-top:3px;";
            body.appendChild(metaEl);

            const actions = document.createElement("div");
            actions.style.cssText = "display:flex;gap:6px;margin-top:8px;";

            const btnView = document.createElement("button");
            btnView.type = "button";
            btnView.textContent = "Lihat";
            btnView.style.cssText = "flex:1;height:26px;border-radius:6px;border:1px solid #D1D5DB;background:#FFFFFF;font-size:11px;font-weight:600;color:#111827;cursor:pointer;";
            btnView.addEventListener("click", () => onSelectDishRef.current(dish));
            actions.appendChild(btnView);

            const btnEdit = document.createElement("button");
            btnEdit.type = "button";
            btnEdit.textContent = "Ubah";
            btnEdit.style.cssText = "flex:1;height:26px;border-radius:6px;border:none;background:#1E6B43;font-size:11px;font-weight:600;color:#FFFFFF;cursor:pointer;";
            btnEdit.addEventListener("click", () => {
              popupRef.current?.remove();
              onEditDishRef.current?.(dish);
            });
            actions.appendChild(btnEdit);

            body.appendChild(actions);
            card.appendChild(body);

            popupRef.current = new ml.Popup({ offset: 14, closeButton: true })
              .setLngLat(dish.coordinates)
              .setDOMContent(card)
              .addTo(map);
          }
          return;
        }

        const clusterFeats = map.queryRenderedFeatures(e.point, {
          layers: ["dishes-clusters"],
        });
        if (clusterFeats.length > 0) {
          const coords = (
            clusterFeats[0].geometry as GeoJSON.Point
          ).coordinates as [number, number];
          map.easeTo({
            center: coords,
            zoom: map.getZoom() + 2,
            duration: prefersReducedMotion() ? 0 : 450,
          });
          return;
        }

        const provFeats = map.queryRenderedFeatures(e.point, {
          layers: ["provinces-fill"],
        });
        if (provFeats.length > 0) {
          const slug = String(provFeats[0].properties?.slug ?? "");
          if (slug) onSelectProvinceRef.current(slug);
        }
      });

      map.on("mouseenter", "dishes-points", (e: maplibregl.MapLayerMouseEvent) => {
        map.getCanvas().style.cursor = "pointer";
        const id = String(e.features?.[0]?.properties?.id ?? "");
        if (id) onHoverDishRef.current(id);
      });
      map.on("mouseleave", "dishes-points", () => {
        map.getCanvas().style.cursor = "";
        onHoverDishRef.current(null);
      });

    };

    init();

    return () => {
      isMounted = false;
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      wheelCleanup?.();
      popupRef.current?.remove();
      popupRef.current = null;
      const currentMap = mapRef.current;
      mapRef.current = null;
      if (currentMap) {
        try {
          currentMap.remove();
        } catch {
          // Ignore StrictMode double-dispose race
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryKey]);

  // Update map style on mode or dark theme change (skip initial ready pass)
  const appliedStyleKeyRef = useRef<string>("");
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const nextKey = `${styleMode}:${theme}:${osmFallbackRef.current ? "osm" : "ofm"}`;
    if (!appliedStyleKeyRef.current) {
      appliedStyleKeyRef.current = nextKey;
      return;
    }
    if (appliedStyleKeyRef.current === nextKey) return;
    appliedStyleKeyRef.current = nextKey;
    map.setStyle(getMapStyle(styleMode, theme === "dark", osmFallbackRef.current));
    map.once("style.load", () => {
      attachCustomSourcesAndLayers(map);
      if (prevSelectedRef.current && map.getSource("provinces-src")) {
        map.setFeatureState(
          { source: "provinces-src", id: prevSelectedRef.current },
          { selected: true }
        );
      }
    });
  }, [styleMode, theme, mapReady]);

  // Sync dishes source on CRUD
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource("dishes-src") as
      | maplibregl.GeoJSONSource
      | undefined;
    src?.setData(buildDishesGeoJson(dishes));
  }, [dishes, mapReady]);

  // Sync selected province feature-state
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !map.getSource("provinces-src")) return;

    if (prevSelectedRef.current && prevSelectedRef.current !== selectedProvinceSlug) {
      map.setFeatureState(
        { source: "provinces-src", id: prevSelectedRef.current },
        { selected: false }
      );
    }
    map.setFeatureState(
      { source: "provinces-src", id: selectedProvinceSlug },
      { selected: true }
    );
    prevSelectedRef.current = selectedProvinceSlug;
  }, [selectedProvinceSlug, mapReady]);

  // Sync flyToBounds
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !flyToBounds) return;
    map.fitBounds(
      [
        [flyToBounds[0], flyToBounds[1]],
        [flyToBounds[2], flyToBounds[3]],
      ],
      {
        padding: 40,
        duration: prefersReducedMotion() ? 0 : 900,
        maxZoom: 8.5,
      }
    );
  }, [flyToBounds, mapReady]);

  // Sync layer visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const setVis = (id: string, visible: boolean) => {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
      }
    };
    setVis("provinces-fill", layers.provinces);
    setVis("provinces-outline", layers.provinces);
    setVis("dishes-clusters", layers.dishes);
    setVis("dishes-cluster-count", layers.dishes);
    setVis("dishes-points", layers.dishes);
    setVis("dishes-labels", layers.dishes);
    setVis("dishes-heatmap", layers.surplusHeatmap);
  }, [layers, mapReady]);

  // Highlight hovered dish from right panel
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !map.getLayer("dishes-points")) return;
    map.setPaintProperty("dishes-points", "circle-radius", [
      "case",
      ["==", ["get", "id"], hoveredDishId ?? ""],
      11,
      7,
    ]);
    map.setPaintProperty("dishes-points", "circle-color", [
      "case",
      ["==", ["get", "id"], hoveredDishId ?? ""],
      "#14532D",
      "#2E8B57",
    ]);
  }, [hoveredDishId, mapReady]);

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      showToast({
        message: "Browser tidak mendukung geolokasi.",
        tone: "warning",
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mapRef.current?.flyTo({
          center: [pos.coords.longitude, pos.coords.latitude],
          zoom: 11,
          duration: prefersReducedMotion() ? 0 : 900,
        });
        showToast({ message: "Lokasi Anda ditemukan.", tone: "success" });
      },
      () => {
        showToast({
          message: "Izin lokasi ditolak. Menggunakan pusat Indonesia.",
          tone: "warning",
        });
      }
    );
  };

  const toggleFullscreen = async () => {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      await wrapperRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  return (
    <div
      ref={wrapperRef}
      role="application"
      aria-label="Peta interaktif kuliner nusantara Indonesia"
      className="relative h-[360px] lg:h-[460px] w-full overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--bg-soft)]"
    >
      {/* Loading skeleton shimmer */}
      {!mapReady && !tileError ? (
        <div className="admin-skeleton absolute inset-0 z-10 flex items-center justify-center text-xs font-medium text-muted">
          Memuat peta interaktif Nusantara...
        </div>
      ) : null}

      {/* Tile Error / Offline Interactive SVG Fallback */}
      {tileError ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[var(--bg-soft)] p-4 text-center">
          <p className="text-[13px] font-semibold text-ink">
            Gagal memuat peta tile — Mode SVG Provinsi Interaktif aktif
          </p>
          <p className="mt-1 text-[11px] text-muted">
            {errorReason || "Klik provinsi pada peta SVG di bawah atau coba muat ulang."}
          </p>
          <svg
            viewBox="94 -12 48 18"
            className="mt-3 h-48 w-full max-w-xl"
            aria-label="Peta fallback provinsi Indonesia"
          >
            {svgGeoJson?.features?.length
              ? svgGeoJson.features.map((feat, idx) => {
                  const slug = String(feat.properties?.slug ?? idx);
                  const prov = provinces.find((p) => p.slug === slug);
                  const isSel = slug === selectedProvinceSlug;
                  const d = feat.geometry
                    ? geoJsonGeometryToSvgPath(feat.geometry)
                    : "";
                  if (!d) return null;
                  return (
                    <path
                      key={slug}
                      d={d}
                      fill={
                        isSel
                          ? "#1E6B43"
                          : prov?.status === "full"
                          ? "#9BF5A8"
                          : "#CBD5D0"
                      }
                      fillOpacity={0.82}
                      stroke="#FFFFFF"
                      strokeWidth={0.12}
                      className="cursor-pointer transition-opacity hover:opacity-100"
                      onClick={() => onSelectProvince(slug)}
                    >
                      <title>{prov?.name ?? String(feat.properties?.name ?? slug)}</title>
                    </path>
                  );
                })
              : provinces.map((p) => {
                  const isSel = p.slug === selectedProvinceSlug;
                  const [minLng, minLat, maxLng, maxLat] = p.bounds;
                  return (
                    <rect
                      key={p.slug}
                      x={minLng}
                      y={-maxLat}
                      width={Math.max(0.8, maxLng - minLng)}
                      height={Math.max(0.6, maxLat - minLat)}
                      rx={0.2}
                      fill={
                        isSel
                          ? "#1E6B43"
                          : p.status === "full"
                          ? "#9BF5A8"
                          : "#CBD5D0"
                      }
                      fillOpacity={0.75}
                      stroke="#FFFFFF"
                      strokeWidth={0.12}
                      className="cursor-pointer"
                      onClick={() => onSelectProvince(p.slug)}
                    >
                      <title>{p.name}</title>
                    </rect>
                  );
                })}
          </svg>
          <GlassButton
            variant="outline"
            onClick={() => {
              osmFallbackRef.current = false;
              setUsingOsmFallback(false);
              appliedStyleKeyRef.current = "";
              setMapStatus("loading");
              setErrorReason("");
              setRetryKey((k) => k + 1);
            }}
            className="mt-2 h-[32px] px-3 text-[12px]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba lagi
          </GlassButton>
        </div>
      ) : null}

      <div ref={mapContainerRef} className="h-full w-full" />

      {/* Top-left Style Switcher */}
      <div className="glass-surface-lg absolute top-3 left-3 z-20 inline-flex items-center rounded-full p-0.5">
        {(
          [
            { id: "standard", label: "Standar" },
            { id: "satellite", label: "Satelit" },
            { id: "terrain", label: "Medan" },
          ] as const
        ).map((mode) => (
          <button
            key={mode.id}
            type="button"
            onClick={() => setStyleMode(mode.id)}
            className={`h-[28px] rounded-full px-3 text-[11px] font-semibold cursor-pointer transition-colors ${
              styleMode === mode.id
                ? "bg-[#1E6B43] text-white"
                : "text-ink hover:bg-black/5"
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>

      {/* Pick-coordinates banner */}
      {pickMode ? (
        <div className="glass-surface-lg absolute top-14 left-3 z-20 rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-[#1E6B43]">
          Klik titik pada peta untuk mengambil koordinat kota/daerah
        </div>
      ) : null}

      {/* Hover Tooltip */}
      {hoverInfo ? (
        <div className="glass-surface-lg pointer-events-none absolute bottom-12 left-3 z-20 rounded-[12px] px-3 py-2 text-[11px]">
          <p className="font-bold text-ink">{hoverInfo.name}</p>
          <p className="text-muted">
            {hoverInfo.count} Olahan &bull;{" "}
            {hoverInfo.status === "full"
              ? "Terdata Penuh"
              : hoverInfo.status === "partial"
              ? "Sebagian"
              : "Belum Terdata"}
          </p>
        </div>
      ) : null}

      {/* Ctrl + scroll hint */}
      {ctrlHintVisible ? (
        <div className="glass-surface-lg pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto w-fit z-20 rounded-full px-4 py-1.5 text-[12px] font-semibold text-ink">
          Gunakan Ctrl + scroll untuk zoom
        </div>
      ) : null}

      {/* Top-right Glass Map Controls */}
      <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5">
        <GlassButton
          variant="icon"
          onClick={() => mapRef.current?.zoomIn()}
          aria-label="Perbesar peta"
          className="h-10 w-10 md:h-8 md:w-8 glass-surface-lg"
        >
          <Plus className="h-4 w-4" />
        </GlassButton>
        <GlassButton
          variant="icon"
          onClick={() => mapRef.current?.zoomOut()}
          aria-label="Perkecil peta"
          className="h-10 w-10 md:h-8 md:w-8 glass-surface-lg"
        >
          <Minus className="h-4 w-4" />
        </GlassButton>
        <GlassButton
          variant="icon"
          onClick={() =>
            mapRef.current?.flyTo({
              center: [118, -2.5],
              zoom: 4.2,
              bearing: 0,
              duration: prefersReducedMotion() ? 0 : 750,
            })
          }
          aria-label="Reset peta ke Indonesia"
          className="h-10 w-10 md:h-8 md:w-8 glass-surface-lg"
        >
          <Crosshair className="h-4 w-4" />
        </GlassButton>
        <GlassButton
          variant="icon"
          onClick={handleGeolocate}
          aria-label="Lokasi Saya"
          className="h-10 w-10 md:h-8 md:w-8 glass-surface-lg"
        >
          <LocateFixed className="h-4 w-4" />
        </GlassButton>
        <GlassButton
          variant="icon"
          onClick={() => mapRef.current?.resetNorth()}
          aria-label="Reset kompas utara"
          className="h-10 w-10 md:h-8 md:w-8 glass-surface-lg"
        >
          <Compass className="h-4 w-4" />
        </GlassButton>
        <GlassButton
          variant="icon"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Keluar layar penuh" : "Layar penuh"}
          className="h-10 w-10 md:h-8 md:w-8 glass-surface-lg"
        >
          {isFullscreen ? (
            <Minimize2 className="h-4 w-4" />
          ) : (
            <Maximize2 className="h-4 w-4" />
          )}
        </GlassButton>
        <GlassButton
          variant="icon"
          onClick={(e) => {
            setLayersAnchor(e.currentTarget.getBoundingClientRect());
            setLayersOpen((v) => !v);
          }}
          aria-label="Pengaturan lapisan peta"
          className="h-10 w-10 md:h-8 md:w-8 glass-surface-lg"
        >
          <Layers className="h-4 w-4" />
        </GlassButton>
      </div>

      <GlassPopover
        isOpen={layersOpen}
        onClose={() => setLayersOpen(false)}
        anchorRect={layersAnchor}
        align="right"
        title="Lapisan Peta"
        widthClass="w-56"
      >
        <div className="space-y-2 text-[12px]">
          {[
            { key: "provinces" as const, label: "Batas Provinsi" },
            { key: "dishes" as const, label: "Olahan Khas & Klaster" },
            { key: "surplusHeatmap" as const, label: "Heatmap Sumber Surplus" },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between cursor-pointer py-1"
            >
              <span className="text-ink font-medium">{item.label}</span>
              <input
                type="checkbox"
                checked={layers[item.key]}
                onChange={() =>
                  setLayers((prev) => ({
                    ...prev,
                    [item.key]: !prev[item.key],
                  }))
                }
                className="accent-[#1E6B43] h-4 w-4"
              />
            </label>
          ))}
        </div>
      </GlassPopover>
      {/* Atribusi Peta (Wajib sesuai lisensi OpenStreetMap & OpenFreeMap) */}
      <div className="pointer-events-none absolute bottom-2 right-2 z-10 rounded-full bg-[var(--bg-card)]/90 px-2.5 py-0.5 text-[10px] text-muted border border-[var(--border)]">
        {styleMode === "satellite"
          ? "Tiles © Esri • © OpenStreetMap contributors"
          : usingOsmFallback
          ? "© OpenStreetMap contributors"
          : "© OpenStreetMap contributors • OpenFreeMap"}
      </div>
    </div>
  );
}
