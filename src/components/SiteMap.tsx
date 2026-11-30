import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Crosshair,
  HardHat,
  Layers,
  MapPinPlus,
  MessageCircle,
  Users,
  X,
} from 'lucide-react';
import {
  CrewMember,
  Incident,
  IncidentStatus,
  Project,
  WorkFront,
} from '../types/construction';

export type MapLayerFilter = 'todos' | 'frentes' | 'incidencias' | 'cuadrillas';

export type SelectedMapTarget =
  | { type: 'front'; id: string }
  | { type: 'incident'; id: string }
  | { type: 'crew'; id: string }
  | null;

interface SiteMapProps {
  project: Project;
  fronts: WorkFront[];
  incidents: Incident[];
  crew: CrewMember[];
  selectedTarget: SelectedMapTarget;
  onSelectTarget: (target: SelectedMapTarget) => void;
  onUpdateFrontProgress: (frontId: string, progress: number) => void;
  onUpdateIncidentStatus: (incidentId: string, status: IncidentStatus) => void;
  onMapPickLocation?: (lat: number, lng: number) => void;
  pickMode: boolean;
  onTogglePickMode: () => void;
}

export function SiteMap({
  project,
  fronts,
  incidents,
  crew,
  selectedTarget,
  onSelectTarget,
  onUpdateFrontProgress,
  onUpdateIncidentStatus,
  onMapPickLocation,
  pickMode,
  onTogglePickMode,
}: SiteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [layerFilter, setLayerFilter] = useState<MapLayerFilter>('todos');
  const [cursorCoords, setCursorCoords] = useState<[number, number]>(project.center);
  const [kpisVisible, setKpisVisible] = useState(true);

  const mapKpis = useMemo(() => {
    const activeFronts = fronts.length;
    const avgProgress =
      activeFronts > 0
        ? Math.round(fronts.reduce((acc, f) => acc + f.progress, 0) / activeFronts)
        : 0;
    const frontsOptimal = fronts.filter((f) => f.status === 'Óptimo').length;

    const pendingCritical = incidents.filter(
      (i) => i.status !== 'Resuelta' && i.priority === 'Crítica'
    ).length;
    const pendingHigh = incidents.filter(
      (i) => i.status !== 'Resuelta' && i.priority === 'Alta'
    ).length;
    const totalPendingCriticalOrHigh = pendingCritical + pendingHigh;
    const totalOpenIncidents = incidents.filter((i) => i.status !== 'Resuelta').length;

    const frontCrewTotal = fronts.reduce((acc, f) => acc + f.crewCount, 0);
    const crewOnSite = crew.filter((c) => c.status === 'En sitio').length;
    const crewTotal = crew.length;

    return {
      activeFronts,
      avgProgress,
      frontsOptimal,
      pendingCritical,
      pendingHigh,
      totalPendingCriticalOrHigh,
      totalOpenIncidents,
      frontCrewTotal,
      crewOnSite,
      crewTotal,
    };
  }, [fronts, incidents, crew]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: project.center,
      zoom: project.zoom,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords([e.latlng.lat, e.latlng.lng]);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recalculate Leaflet container dimensions when KPI panel expands/collapses
  useEffect(() => {
    const timer = window.setTimeout(() => {
      mapRef.current?.invalidateSize();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [kpisVisible]);

  // Recenter map when active project changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(project.center, project.zoom, { animate: true });
  }, [project.id, project.center, project.zoom]);

  // Handle pick-location click mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      if (pickMode && onMapPickLocation) {
        onMapPickLocation(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickMode, onMapPickLocation]);

  // Render markers cleanly whenever data or filters change
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;

    group.clearLayers();

    if (layerFilter === 'todos' || layerFilter === 'frentes') {
      fronts.forEach((front) => {
        const isSelected =
          selectedTarget?.type === 'front' && selectedTarget.id === front.id;
        const color =
          front.status === 'Retraso'
            ? '#c62828'
            : front.status === 'Atención'
              ? '#c77700'
              : '#0a7b58';

        const icon = L.divIcon({
          className: 'custom-map-pin',
          html: `
            <div style="
              display:flex;align-items:center;gap:6px;
              background:${isSelected ? '#0f172a' : '#ffffff'};
              color:${isSelected ? '#ffffff' : '#0f172a'};
              border:2px solid ${color};
              border-radius:8px;
              padding:4px 8px;
              box-shadow:0 4px 12px rgba(15,23,42,0.16);
              font-family:'IBM Plex Mono', monospace;
              font-size:11px;font-weight:600;
              white-space:nowrap;
              transform:translate(-50%, -50%);
            ">
              <span style="width:8px;height:8px;border-radius:2px;background:${color};display:inline-block;"></span>
              <span>${front.code}</span>
              <span style="opacity:.75;">${front.progress}%</span>
            </div>
          `,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        const marker = L.marker([front.lat, front.lng], { icon });
        marker.on('click', () => {
          onSelectTarget({ type: 'front', id: front.id });
        });
        marker.addTo(group);
      });
    }

    if (layerFilter === 'todos' || layerFilter === 'incidencias') {
      incidents.forEach((inc) => {
        if (inc.status === 'Resuelta' && layerFilter === 'todos') return;
        const isSelected =
          selectedTarget?.type === 'incident' && selectedTarget.id === inc.id;
        const color =
          inc.status === 'Resuelta'
            ? '#0a7b58'
            : inc.priority === 'Crítica' || inc.priority === 'Alta'
              ? '#c62828'
              : '#c77700';

        const icon = L.divIcon({
          className: 'custom-map-pin',
          html: `
            <div style="
              width:28px;height:28px;
              border-radius:50%;
              background:${isSelected ? '#0f172a' : color};
              color:#fff;
              border:2px solid #ffffff;
              box-shadow:0 4px 10px rgba(15,23,42,0.22);
              display:flex;align-items:center;justify-content:center;
              font-family:'Plus Jakarta Sans', sans-serif;
              font-size:12px;font-weight:800;
              transform:translate(-50%, -50%);
            ">!</div>
          `,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        const marker = L.marker([inc.lat, inc.lng], { icon });
        marker.on('click', () => {
          onSelectTarget({ type: 'incident', id: inc.id });
        });
        marker.addTo(group);
      });
    }

    if (layerFilter === 'todos' || layerFilter === 'cuadrillas') {
      crew.forEach((member) => {
        const isSelected =
          selectedTarget?.type === 'crew' && selectedTarget.id === member.id;
        const initials = member.name
          .split(' ')
          .slice(0, 2)
          .map((p) => p[0])
          .join('');

        const icon = L.divIcon({
          className: 'custom-map-pin',
          html: `
            <div style="
              width:26px;height:26px;
              border-radius:6px;
              background:${isSelected ? '#1e5eff' : '#0b1f3a'};
              color:#ffffff;
              border:1.5px solid #ffffff;
              box-shadow:0 3px 8px rgba(15,23,42,0.2);
              display:flex;align-items:center;justify-content:center;
              font-family:'IBM Plex Mono', monospace;
              font-size:10px;font-weight:600;
              transform:translate(-50%, -50%);
            ">${initials}</div>
          `,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        const marker = L.marker([member.lat, member.lng], { icon });
        marker.on('click', () => {
          onSelectTarget({ type: 'crew', id: member.id });
        });
        marker.addTo(group);
      });
    }
  }, [fronts, incidents, crew, layerFilter, selectedTarget, onSelectTarget]);

  // Pan to selected target automatically
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedTarget) return;

    let coords: [number, number] | null = null;
    if (selectedTarget.type === 'front') {
      const f = fronts.find((x) => x.id === selectedTarget.id);
      if (f) coords = [f.lat, f.lng];
    } else if (selectedTarget.type === 'incident') {
      const i = incidents.find((x) => x.id === selectedTarget.id);
      if (i) coords = [i.lat, i.lng];
    } else if (selectedTarget.type === 'crew') {
      const c = crew.find((x) => x.id === selectedTarget.id);
      if (c) coords = [c.lat, c.lng];
    }

    if (coords) {
      map.panTo(coords, { animate: true });
    }
  }, [selectedTarget, fronts, incidents, crew]);

  const selectedFront =
    selectedTarget?.type === 'front'
      ? fronts.find((f) => f.id === selectedTarget.id)
      : null;
  const selectedIncident =
    selectedTarget?.type === 'incident'
      ? incidents.find((i) => i.id === selectedTarget.id)
      : null;
  const selectedCrew =
    selectedTarget?.type === 'crew'
      ? crew.find((c) => c.id === selectedTarget.id)
      : null;

  const toggleKpiLayer = (targetLayer: MapLayerFilter) => {
    setLayerFilter((prev) => (prev === targetLayer ? 'todos' : targetLayer));
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-[520px] w-full bg-slate-100">
      {/* Summary Statistics Panel atop the Main Map View */}
      <section
        aria-label={`Panel de KPIs de ${project.name}`}
        className="border-b border-slate-200 bg-white shrink-0"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-slate-100">
          <div className="flex items-center gap-2 min-w-0 text-xs text-slate-500">
            <span className="font-semibold text-slate-800 whitespace-nowrap">
              Resumen de campo
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-medium text-slate-700 whitespace-nowrap">
              {project.code}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline truncate">{project.name}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {layerFilter !== 'todos' && (
              <button
                type="button"
                onClick={() => setLayerFilter('todos')}
                className="text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap cursor-pointer"
              >
                Mostrar todas las capas
              </button>
            )}
            <button
              type="button"
              onClick={() => setKpisVisible((v) => !v)}
              aria-expanded={kpisVisible}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{kpisVisible ? 'Ocultar KPIs' : 'Mostrar KPIs'}</span>
              {kpisVisible ? (
                <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              )}
            </button>
          </div>
        </div>

        {kpisVisible && (
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            {/* KPI 1: Frentes activos */}
            <button
              type="button"
              onClick={() => toggleKpiLayer('frentes')}
              aria-pressed={layerFilter === 'frentes'}
              className={`flex items-start gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                layerFilter === 'frentes' ? 'bg-emerald-50/60' : 'hover:bg-slate-50/80'
              }`}
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <HardHat className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  Frentes activos
                </p>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-xl font-bold text-slate-900 leading-none">
                    {mapKpis.activeFronts}
                  </span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-emerald-700 whitespace-nowrap">
                    {mapKpis.avgProgress}% prom.
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 whitespace-nowrap">
                  {mapKpis.frontsOptimal} en ritmo óptimo
                </p>
              </div>
            </button>

            {/* KPI 2: Incidentes críticos */}
            <button
              type="button"
              onClick={() => toggleKpiLayer('incidencias')}
              aria-pressed={layerFilter === 'incidencias'}
              className={`flex items-start gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                layerFilter === 'incidencias' ? 'bg-red-50/50' : 'hover:bg-slate-50/80'
              }`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  mapKpis.totalPendingCriticalOrHigh > 0
                    ? 'bg-red-50 text-red-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  Incidentes críticos
                </p>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span
                    className={`font-mono tabular-nums text-xl font-bold leading-none ${
                      mapKpis.pendingCritical > 0
                        ? 'text-red-700'
                        : mapKpis.pendingHigh > 0
                          ? 'text-amber-700'
                          : 'text-slate-900'
                    }`}
                  >
                    {mapKpis.totalPendingCriticalOrHigh}
                  </span>
                  <span className="font-mono tabular-nums text-xs font-medium text-slate-600 whitespace-nowrap">
                    {mapKpis.pendingCritical} crítica · {mapKpis.pendingHigh} alta
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 whitespace-nowrap">
                  {mapKpis.totalOpenIncidents} abiertos en el proyecto
                </p>
              </div>
            </button>

            {/* KPI 3: Total personal en campo */}
            <button
              type="button"
              onClick={() => toggleKpiLayer('cuadrillas')}
              aria-pressed={layerFilter === 'cuadrillas'}
              className={`flex items-start gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                layerFilter === 'cuadrillas' ? 'bg-slate-100/90' : 'hover:bg-slate-50/80'
              }`}
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  Total personal en campo
                </p>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-xl font-bold text-slate-900 leading-none">
                    {mapKpis.frontCrewTotal}
                  </span>
                  <span className="font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                    en {mapKpis.activeFronts} frentes
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 whitespace-nowrap">
                  {mapKpis.crewOnSite} de {mapKpis.crewTotal} responsables en sitio
                </p>
              </div>
            </button>
          </div>
        )}
      </section>

      {/* Map Canvas Container */}
      <div className="relative flex-1 min-h-[420px] w-full overflow-hidden">
        <div
          ref={containerRef}
          className={`h-full w-full z-0 ${pickMode ? 'cursor-crosshair' : ''}`}
        />

        {/* Floating Layer Controls */}
        <div className="absolute top-3.5 left-3.5 right-3.5 z-[500] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 backdrop-blur-sm p-1 shadow-sm">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 text-xs font-medium text-slate-500">
              <Layers className="h-3.5 w-3.5" />
              Capas
            </span>
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'frentes', label: 'Frentes' },
                { id: 'incidencias', label: 'Incidencias' },
                { id: 'cuadrillas', label: 'Cuadrillas' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLayerFilter(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  layerFilter === item.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePickMode}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold shadow-sm transition-colors whitespace-nowrap cursor-pointer ${
                pickMode
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                  : 'border-slate-200 bg-white/95 text-slate-700 hover:bg-white'
              }`}
            >
              <MapPinPlus className="h-3.5 w-3.5" />
              <span>{pickMode ? 'Haz clic en el mapa...' : 'Ubicar frente en mapa'}</span>
            </button>

            <button
              type="button"
              onClick={() => mapRef.current?.setView(project.center, project.zoom, { animate: true })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>Centrar</span>
            </button>
          </div>
        </div>

      {/* Coordinates & Legend Footer Strip */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-[500] hidden sm:flex items-center gap-3 rounded-lg border border-slate-200 bg-white/95 px-3 py-1.5 text-xs text-slate-600 shadow-sm">
        <span className="font-mono tabular-nums text-slate-700">
          {cursorCoords[0].toFixed(5)}, {cursorCoords[1].toFixed(5)}
        </span>
        <span aria-hidden="true">·</span>
        <span>{fronts.length} frentes</span>
        <span aria-hidden="true">·</span>
        <span>{incidents.filter((i) => i.status !== 'Resuelta').length} incidencias activas</span>
      </div>

      {/* Inspector Drawer for Selected Pin */}
      {(selectedFront || selectedIncident || selectedCrew) && (
        <div className="absolute bottom-14 left-4 right-4 sm:right-auto sm:w-[360px] z-[500] rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div>
              {selectedFront && (
                <>
                  <p className="text-xs font-mono text-slate-500">
                    {selectedFront.code} · {selectedFront.status} · {selectedFront.updatedAt}
                  </p>
                  <h4 className="mt-0.5 text-sm font-bold text-slate-900">
                    {selectedFront.name}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">{selectedFront.phase}</p>
                </>
              )}
              {selectedIncident && (
                <>
                  <p className="text-xs font-mono text-slate-500">
                    {selectedIncident.code} · Prioridad {selectedIncident.priority} · {selectedIncident.category}
                  </p>
                  <h4 className="mt-0.5 text-sm font-bold text-slate-900">
                    {selectedIncident.title}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">{selectedIncident.frontName}</p>
                </>
              )}
              {selectedCrew && (
                <>
                  <p className="text-xs font-mono text-slate-500">
                    {selectedCrew.specialty} · Radio {selectedCrew.radioChannel}
                  </p>
                  <h4 className="mt-0.5 text-sm font-bold text-slate-900">
                    {selectedCrew.name}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">{selectedCrew.roleTitle}</p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSelectTarget(null)}
              aria-label="Cerrar inspector"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {selectedFront && (
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">
                  Responsable: <strong className="text-slate-900">{selectedFront.supervisor}</strong>
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {selectedFront.progress}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={selectedFront.progress}
                onChange={(e) =>
                  onUpdateFrontProgress(selectedFront.id, Number(e.target.value))
                }
                aria-label="Ajustar avance físico del frente"
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Personal asignado: {selectedFront.crewCount}</span>
                <span>Desliza para actualizar avance</span>
              </div>
              {crew.filter((c) => c.assignedFrontId === selectedFront.id).length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-500">
                    Cuadrilla en este frente
                  </p>
                  <div className="space-y-1 max-h-24 overflow-y-auto">
                    {crew
                      .filter((c) => c.assignedFrontId === selectedFront.id)
                      .map((member) => (
                        <div
                          key={member.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-slate-800 font-medium truncate">
                            {member.name}
                          </span>
                          <a
                            href={`https://wa.me/${member.whatsapp.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700 hover:underline shrink-0"
                          >
                            <MessageCircle className="h-3 w-3" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {selectedIncident && (
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-3">
              <p className="text-xs leading-relaxed text-slate-600">
                {selectedIncident.description}
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500">
                  Asignado: <strong className="text-slate-800">{selectedIncident.assignedTo}</strong>
                </span>
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                  {(['Abierta', 'En atención', 'Resuelta'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => onUpdateIncidentStatus(selectedIncident.id, status)}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        selectedIncident.status === status
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {selectedCrew && (
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span>Turno {selectedCrew.shift}</span>
                <span className="font-semibold text-slate-900">{selectedCrew.status}</span>
              </div>
              <a
                href={`https://wa.me/${selectedCrew.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-emerald-700 hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp: {selectedCrew.whatsapp}</span>
              </a>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
}
