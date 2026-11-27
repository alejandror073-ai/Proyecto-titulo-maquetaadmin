import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, Plus, Minus, Layers } from 'lucide-react';

interface AppleStyleMapProps {
  lat: number;
  lon: number;
  city: string;
  country: string;
  theme: 'light' | 'dark';
  isDanger: boolean;
  accuracyMeters?: number;
  locationSource?: 'GPS' | 'IP';
}

export const AppleStyleMap: React.FC<AppleStyleMapProps> = ({
  lat,
  lon,
  city,
  country,
  theme,
  isDanger,
  accuracyMeters,
  locationSource = 'IP',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  const [mapMode, setMapMode] = useState<'vector' | 'satellite'>('vector');

  // Inicializar mapa Leaflet sin controles por defecto (usamos UI estilo Apple Maps)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lon],
      zoom: locationSource === 'GPS' ? 15 : 12,
      zoomControl: false,
      attributionControl: false,
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Actualizar capa de tiles según tema (Blanco / Oscuro) o Satélite
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const tilePane = map.getPane('tilePane');
    if (tilePane) {
      tilePane.style.filter =
        mapMode === 'vector' && theme === 'dark'
          ? 'invert(100%) hue-rotate(180deg) brightness(92%) contrast(90%)'
          : '';
    }

    let url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
    if (mapMode === 'satellite') {
      url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    }

    tileLayerRef.current = L.tileLayer(url, { maxZoom: 19 }).addTo(map);
  }, [theme, mapMode]);

  // Actualizar marcador estilo iPhone (punto azul/rojo pulsante + halo de precisión)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const targetZoom = locationSource === 'GPS' ? 15 : 12;
    map.flyTo([lat, lon], targetZoom, { duration: 0.7 });

    if (markerRef.current) map.removeLayer(markerRef.current);
    if (circleRef.current) map.removeLayer(circleRef.current);

    const colorHex = isDanger ? '#ef4444' : '#007aff'; // Apple Blue o Red
    const radius = accuracyMeters || (locationSource === 'GPS' ? 80 : 3500);

    circleRef.current = L.circle([lat, lon], {
      radius,
      color: colorHex,
      weight: 1,
      opacity: 0.35,
      fillColor: colorHex,
      fillOpacity: 0.14,
    }).addTo(map);

    const pulseIcon = L.divIcon({
      className: 'apple-pin-wrapper',
      html: `
        <div style="position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;">
          <span style="position:absolute;width:22px;height:22px;border-radius:9999px;background:${colorHex};opacity:0.28;animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>
          <span style="position:relative;width:14px;height:14px;border-radius:9999px;background:${colorHex};border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></span>
        </div>
      `,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });

    markerRef.current = L.marker([lat, lon], { icon: pulseIcon }).addTo(map);
  }, [lat, lon, isDanger, accuracyMeters, locationSource]);

  const handleRecenter = () => {
    mapRef.current?.flyTo([lat, lon], locationSource === 'GPS' ? 15 : 12, { duration: 0.5 });
  };

  return (
    <div className="relative w-full h-72 sm:h-80 overflow-hidden bg-slate-100 dark:bg-slate-950 select-none">
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Selector Mapa / Satélite estilo iOS */}
      <div className="absolute top-3 right-3 z-[400] flex items-center bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 rounded-xl p-1 shadow-sm">
        <button
          type="button"
          onClick={() => setMapMode('vector')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
            mapMode === 'vector'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Mapa
        </button>
        <button
          type="button"
          onClick={() => setMapMode('satellite')}
          className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
            mapMode === 'satellite'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Layers className="w-3 h-3" />
          <span>Satélite</span>
        </button>
      </div>

      {/* Controles flotantes estilo Apple Maps (Recentrar + Zoom) */}
      <div className="absolute bottom-3 right-3 z-[400] flex flex-col space-y-2">
        <button
          type="button"
          onClick={handleRecenter}
          title="Centrar en ubicación"
          className="w-9 h-9 rounded-xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-cyan-600 dark:hover:text-cyan-400 shadow-sm cursor-pointer transition"
        >
          <LocateFixed className="w-4 h-4" />
        </button>

        <div className="flex flex-col bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 rounded-xl overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            title="Acercar"
            className="w-9 h-8 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 border-b border-slate-200/70 dark:border-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            title="Alejar"
            className="w-9 h-8 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tarjeta flotante inferior izquierda estilo iPhone Maps */}
      <div className="absolute bottom-3 left-3 z-[400] max-w-[260px] bg-white/88 dark:bg-slate-900/88 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 rounded-2xl px-3.5 py-2.5 shadow-sm">
        <div className="flex items-center space-x-2">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isDanger ? 'bg-red-500 animate-pulse' : 'bg-[#007aff]'
            }`}
          />
          <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
            {city}, {country}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
          <span>
            {locationSource === 'GPS'
              ? `GPS / Wi-Fi (±${accuracyMeters || 50} m)`
              : 'Radio aproximado por IP'}
          </span>
          <span className="font-mono ml-2">
            {lat.toFixed(3)}, {lon.toFixed(3)}
          </span>
        </div>
      </div>
    </div>
  );
};
