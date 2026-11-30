import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CrewMember,
  IncidentCategory,
  IncidentPriority,
  LogEntry,
  Project,
  UserSession,
  WorkFront,
} from '../types/construction';

export type ReportModalMode = 'frente' | 'incidencia' | 'bitacora';

interface ReportModalProps {
  open: boolean;
  initialMode?: ReportModalMode;
  initialCategory?: IncidentCategory;
  initialCoords?: [number, number] | null;
  project: Project;
  fronts: WorkFront[];
  crew: CrewMember[];
  session: UserSession;
  onClose: () => void;
  onCreateFront: (data: {
    name: string;
    phase: string;
    supervisor: string;
    crewCount: number;
    lat: number;
    lng: number;
  }) => void;
  onCreateIncident: (data: {
    title: string;
    category: IncidentCategory;
    priority: IncidentPriority;
    frontName: string;
    assignedTo: string;
    description: string;
    lat: number;
    lng: number;
  }) => void;
  onCreateLog: (entry: Omit<LogEntry, 'id' | 'folio' | 'date'>) => void;
}

export function ReportModal({
  open,
  initialMode = 'incidencia',
  initialCategory = 'Mantenimiento',
  initialCoords,
  project,
  fronts,
  crew,
  session,
  onClose,
  onCreateFront,
  onCreateIncident,
  onCreateLog,
}: ReportModalProps) {
  const [mode, setMode] = useState<ReportModalMode>(initialMode);

  // Front form
  const [frontName, setFrontName] = useState('');
  const [frontPhase, setFrontPhase] = useState('');
  const [supervisor, setSupervisor] = useState(project.director);
  const [crewCount, setCrewCount] = useState(10);

  // Incident form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<IncidentCategory>(initialCategory);
  const [priority, setPriority] = useState<IncidentPriority>('Alta');
  const [assignedTo, setAssignedTo] = useState(crew[0]?.name ?? 'Jorge Salinas');
  const [selectedFrontName, setSelectedFrontName] = useState(
    fronts[0]?.name ?? 'Frente General'
  );
  const [description, setDescription] = useState('');

  // Bitacora form
  const [weather, setWeather] = useState<LogEntry['weather']>('Despejado');
  const [workersOnSite, setWorkersOnSite] = useState(
    crew.filter((c) => c.status === 'En sitio').length || 24
  );
  const [logSummary, setLogSummary] = useState('');

  // Shared coords
  const [lat, setLat] = useState(project.center[0]);
  const [lng, setLng] = useState(project.center[1]);

  useEffect(() => {
    setMode(initialMode);
    setCategory(initialCategory);
  }, [initialMode, initialCategory, open]);

  useEffect(() => {
    setSupervisor(project.director);
    setSelectedFrontName(fronts[0]?.name ?? 'Frente General');
    setAssignedTo(crew[0]?.name ?? 'Jorge Salinas');
  }, [project.id, project.director, fronts, crew, open]);

  useEffect(() => {
    if (initialCoords) {
      setLat(initialCoords[0]);
      setLng(initialCoords[1]);
    } else {
      setLat(project.center[0]);
      setLng(project.center[1]);
    }
  }, [initialCoords, project.center, open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'frente') {
      if (!frontName.trim() || !frontPhase.trim()) return;
      onCreateFront({
        name: frontName.trim(),
        phase: frontPhase.trim(),
        supervisor: supervisor.trim() || project.director,
        crewCount: Number(crewCount) || 1,
        lat: Number(lat),
        lng: Number(lng),
      });
      setFrontName('');
      setFrontPhase('');
    } else if (mode === 'incidencia') {
      if (!title.trim()) return;
      onCreateIncident({
        title: title.trim(),
        category,
        priority,
        frontName: selectedFrontName,
        assignedTo: assignedTo.trim() || 'Sin asignar',
        description: description.trim() || 'Registro generado desde consola operativa.',
        lat: Number(lat),
        lng: Number(lng),
      });
      setTitle('');
      setDescription('');
    } else {
      if (!logSummary.trim()) return;
      onCreateLog({
        projectId: project.id,
        author: session.name,
        role: session.role,
        weather,
        frontName: selectedFrontName,
        summary: logSummary.trim(),
        workersOnSite: Number(workersOnSite) || 0,
      });
      setLogSummary('');
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[9997] flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 id="report-modal-title" className="text-base font-bold text-slate-900">
              Nuevo registro operativo
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {project.code} · {project.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3-Mode Switcher */}
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode('incidencia')}
            className={`rounded-md py-1.5 px-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'incidencia'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Incidencia
          </button>
          <button
            type="button"
            onClick={() => setMode('frente')}
            className={`rounded-md py-1.5 px-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'frente'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Frente en mapa
          </button>
          <button
            type="button"
            onClick={() => setMode('bitacora')}
            className={`rounded-md py-1.5 px-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'bitacora'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bitácora
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'frente' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre del frente
                </label>
                <input
                  type="text"
                  required
                  value={frontName}
                  onChange={(e) => setFrontName(e.target.value)}
                  placeholder="Ej. Cisterna Pluvial Sector Oriente"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Actividad o fase actual
                </label>
                <input
                  type="text"
                  required
                  value={frontPhase}
                  onChange={(e) => setFrontPhase(e.target.value)}
                  placeholder="Ej. Impermeabilización y prueba hidráulica"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Supervisor responsable
                  </label>
                  <input
                    type="text"
                    value={supervisor}
                    onChange={(e) => setSupervisor(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Personal asignado
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={crewCount}
                    onChange={(e) => setCrewCount(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 outline-none focus:border-slate-900"
                  />
                </div>
              </div>
            </>
          ) : mode === 'incidencia' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Título de la incidencia o ticket
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Falla en válvula reguladora de presión piso 4"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Categoría
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as IncidentCategory)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                  >
                    <option value="Obra">Obra</option>
                    <option value="Mantenimiento">Mantenimiento</option>
                    <option value="Seguridad">Seguridad</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Prioridad
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as IncidentPriority)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                  >
                    <option value="Crítica">Crítica</option>
                    <option value="Alta">Alta</option>
                    <option value="Media">Media</option>
                    <option value="Baja">Baja</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Frente asociado
                  </label>
                  <select
                    value={selectedFrontName}
                    onChange={(e) => setSelectedFrontName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                  >
                    {fronts.map((f) => (
                      <option key={f.id} value={f.name}>
                        {f.name}
                      </option>
                    ))}
                    <option value="Frente General">Frente General</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asignado a
                  </label>
                  <input
                    type="text"
                    list="crew-suggestions"
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                  />
                  <datalist id="crew-suggestions">
                    {crew.map((c) => (
                      <option key={c.id} value={c.name} />
                    ))}
                  </datalist>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Detalle técnico
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe la falla, riesgo o acción inmediata requerida..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Frente de trabajo
                </label>
                <select
                  value={selectedFrontName}
                  onChange={(e) => setSelectedFrontName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                >
                  {fronts.map((f) => (
                    <option key={f.id} value={f.name}>
                      {f.code} · {f.name}
                    </option>
                  ))}
                  <option value="Frente General">Frente General</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Clima</label>
                  <select
                    value={weather}
                    onChange={(e) => setWeather(e.target.value as LogEntry['weather'])}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                  >
                    <option value="Despejado">Despejado</option>
                    <option value="Nublado">Nublado</option>
                    <option value="Lluvia ligera">Lluvia ligera</option>
                    <option value="Viento fuerte">Viento fuerte</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Personal en sitio
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={workersOnSite}
                    onChange={(e) => setWorkersOnSite(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 outline-none focus:border-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Descripción del asiento
                </label>
                <textarea
                  rows={3}
                  required
                  value={logSummary}
                  onChange={(e) => setLogSummary(e.target.value)}
                  placeholder="Describe avances del día, recepción de materiales o liberaciones..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
            </>
          )}

          {mode !== 'bitacora' && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Latitud</label>
                <input
                  type="number"
                  step="0.00001"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-mono text-slate-800 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Longitud</label>
                <input
                  type="number"
                  step="0.00001"
                  value={lng}
                  onChange={(e) => setLng(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-mono text-slate-800 outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              Guardar registro
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
