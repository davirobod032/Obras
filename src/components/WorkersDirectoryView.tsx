import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CrewMember,
  CrewSpecialty,
  CrewStatus,
  Project,
  WorkFront,
} from '../types/construction';

interface WorkersDirectoryViewProps {
  activeProject: Project;
  projects: Project[];
  fronts: WorkFront[];
  crew: CrewMember[];
  onAddCrewMember: (member: Omit<CrewMember, 'id' | 'lat' | 'lng'>) => void;
  onUpdateCrewMember: (member: CrewMember) => void;
  onCycleCrewStatus: (crewId: string) => void;
  onRequestDeleteCrew: (member: CrewMember) => void;
  onLocateOnMap: (crewMember: CrewMember) => void;
  onNotify: (message: string, variant?: 'success' | 'error' | 'warn' | 'info') => void;
}

const SPECIALTIES: ('Todas' | CrewSpecialty)[] = [
  'Todas',
  'Estructura',
  'Instalaciones',
  'Mantenimiento',
  'Seguridad',
  'Acabados',
];

function sanitizePhoneForWhatsApp(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function WorkersDirectoryView({
  activeProject,
  projects,
  fronts,
  crew,
  onAddCrewMember,
  onUpdateCrewMember,
  onCycleCrewStatus,
  onRequestDeleteCrew,
  onLocateOnMap,
  onNotify,
}: WorkersDirectoryViewProps) {
  const [scope, setScope] = useState<'project' | 'all'>('all');
  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState<'Todas' | CrewSpecialty>('Todas');
  const [statusFilter, setStatusFilter] = useState<'Todos' | CrewStatus>('Todos');
  const [selectedId, setSelectedId] = useState<string>(crew[0]?.id ?? '');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Add / Edit states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [quickMessage, setQuickMessage] = useState('');

  // Create form fields
  const [cName, setCName] = useState('');
  const [cRoleTitle, setCRoleTitle] = useState('');
  const [cSpecialty, setCSpecialty] = useState<CrewSpecialty>('Estructura');
  const [cShift, setCShift] = useState<'Matutino' | 'Vespertino' | 'Nocturno'>('Matutino');
  const [cProjectId, setCProjectId] = useState(activeProject.id);
  const [cFrontId, setCFrontId] = useState(
    fronts.find((f) => f.projectId === activeProject.id)?.id ?? fronts[0]?.id ?? ''
  );
  const [cWhatsapp, setCWhatsapp] = useState('+52 55 ');
  const [cRadio, setCRadio] = useState('CH-02');
  const [cNss, setCNss] = useState('');
  const [cEmergency, setCEmergency] = useState('');
  const [cCerts, setCCerts] = useState('');
  const [cNotes, setCNotes] = useState('');

  // Edit form fields
  const [editDraft, setEditDraft] = useState<CrewMember | null>(null);

  const scopedCrew = useMemo(() => {
    const base =
      scope === 'project'
        ? crew.filter((m) => m.projectId === activeProject.id)
        : crew;

    const q = search.trim().toLowerCase();
    return base.filter((m) => {
      const matchSpec = specialtyFilter === 'Todas' || m.specialty === specialtyFilter;
      const matchStatus = statusFilter === 'Todos' || m.status === statusFilter;
      const matchQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.roleTitle.toLowerCase().includes(q) ||
        m.employeeCode.toLowerCase().includes(q) ||
        m.whatsapp.toLowerCase().includes(q) ||
        m.certifications.toLowerCase().includes(q) ||
        m.nss.toLowerCase().includes(q);
      return matchSpec && matchStatus && matchQuery;
    });
  }, [crew, scope, activeProject.id, search, specialtyFilter, statusFilter]);

  const selectedWorker = useMemo(() => {
    return (
      scopedCrew.find((m) => m.id === selectedId) ??
      crew.find((m) => m.id === selectedId) ??
      scopedCrew[0] ??
      null
    );
  }, [scopedCrew, crew, selectedId]);

  useEffect(() => {
    if (selectedWorker) {
      setIsEditing(false);
      setEditDraft(selectedWorker);
      const frontName =
        fronts.find((f) => f.id === selectedWorker.assignedFrontId)?.name ?? 'su frente asignado';
      setQuickMessage(
        `Hola ${selectedWorker.name.split(' ')[0]}, favor de confirmar avance y presencia en ${frontName}.`
      );
    } else {
      setEditDraft(null);
    }
  }, [selectedWorker?.id, fronts]);

  const createProjectFronts = useMemo(
    () => fronts.filter((f) => f.projectId === cProjectId),
    [fronts, cProjectId]
  );

  const stats = useMemo(() => {
    const base = scope === 'project' ? crew.filter((c) => c.projectId === activeProject.id) : crew;
    const onSite = base.filter((c) => c.status === 'En sitio').length;
    const withWhatsapp = base.filter((c) => sanitizePhoneForWhatsApp(c.whatsapp).length >= 10).length;
    const uniqueSpecs = new Set(base.map((c) => c.specialty)).size;
    return { total: base.length, onSite, withWhatsapp, uniqueSpecs };
  }, [crew, scope, activeProject.id]);

  const handleCopyWhatsapp = async (worker: CrewMember) => {
    try {
      await navigator.clipboard.writeText(worker.whatsapp);
      setCopiedId(worker.id);
      onNotify(`WhatsApp de ${worker.name} copiado: ${worker.whatsapp}`, 'success');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      onNotify(`Número WhatsApp: ${worker.whatsapp}`, 'info');
    }
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!cName.trim() || !cRoleTitle.trim() || !cWhatsapp.trim()) return;

    const nextNumber = crew.length + 55;
    onAddCrewMember({
      projectId: cProjectId,
      employeeCode: `TRB-${String(nextNumber).padStart(3, '0')}`,
      name: cName.trim(),
      roleTitle: cRoleTitle.trim(),
      specialty: cSpecialty,
      shift: cShift,
      assignedFrontId: cFrontId || createProjectFronts[0]?.id || '',
      status: 'En sitio',
      radioChannel: cRadio.trim() || 'CH-01',
      whatsapp: cWhatsapp.trim(),
      nss: cNss.trim() || 'Por asignar',
      hireDate: new Date().toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      emergencyContact: cEmergency.trim() || 'Pendiente de registro',
      certifications: cCerts.trim() || 'Inducción básica de seguridad',
      notes: cNotes.trim() || undefined,
    });

    setCName('');
    setCRoleTitle('');
    setCWhatsapp('+52 55 ');
    setCNss('');
    setCEmergency('');
    setCCerts('');
    setCNotes('');
    setShowCreateForm(false);
  };

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!editDraft) return;
    onUpdateCrewMember(editDraft);
    setIsEditing(false);
  };

  const handleExportWorkersCSV = () => {
    const rows = [
      [
        'Clave',
        'Nombre',
        'Puesto',
        'Especialidad',
        'Proyecto',
        'Frente',
        'Turno',
        'Estado',
        'WhatsApp',
        'Radio',
        'NSS',
        'Ingreso',
        'Contacto Emergencia',
        'Certificaciones',
      ],
      ...scopedCrew.map((m) => {
        const proj = projects.find((p) => p.id === m.projectId)?.name ?? '';
        const front = fronts.find((f) => f.id === m.assignedFrontId)?.name ?? '';
        return [
          m.employeeCode,
          m.name,
          m.roleTitle,
          m.specialty,
          proj,
          front,
          m.shift,
          m.status,
          m.whatsapp,
          m.radioChannel,
          m.nss,
          m.hireDate,
          m.emergencyContact,
          m.certifications,
        ];
      }),
    ];
    const csvContent = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `directorio-personal-${scope === 'all' ? 'general' : activeProject.code.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify('Directorio de trabajadores exportado en CSV', 'success');
  };

  return (
    <div className="mx-auto w-full max-w-[1380px] p-4 sm:p-6 space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Directorio completo de trabajadores y WhatsApp
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Consulta fichas técnicas, certificaciones, contactos de emergencia y comunicación directa por WhatsApp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                scope === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todos los proyectos ({crew.length})
            </button>
            <button
              type="button"
              onClick={() => setScope('project')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                scope === 'project'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Solo {activeProject.code}
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportWorkersCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{showCreateForm ? 'Cerrar registro' : 'Nuevo trabajador'}</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Trabajadores registrados</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Activos en sitio</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {stats.onSite}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Con WhatsApp verificado</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.withWhatsapp}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Especialidades en campo</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.uniqueSpecs}
          </p>
        </div>
      </div>

      {/* Inline New Worker Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Alta completa de trabajador
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nombre completo
              </label>
              <input
                type="text"
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Ej. Mario Alberto Reyes"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Puesto u oficio
              </label>
              <input
                type="text"
                required
                value={cRoleTitle}
                onChange={(e) => setCRoleTitle(e.target.value)}
                placeholder="Ej. Oficial Plomero"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                WhatsApp (con lada)
              </label>
              <input
                type="tel"
                required
                value={cWhatsapp}
                onChange={(e) => setCWhatsapp(e.target.value)}
                placeholder="+52 55 1234 5678"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Número de Seguro Social (NSS)
              </label>
              <input
                type="text"
                value={cNss}
                onChange={(e) => setCNss(e.target.value)}
                placeholder="4892-88-1234-5"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Proyecto</label>
              <select
                value={cProjectId}
                onChange={(e) => {
                  const pid = e.target.value;
                  setCProjectId(pid);
                  setCFrontId(fronts.find((f) => f.projectId === pid)?.id ?? '');
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Frente asignado
              </label>
              <select
                value={cFrontId}
                onChange={(e) => setCFrontId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
              >
                {createProjectFronts.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.code} · {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Especialidad
              </label>
              <select
                value={cSpecialty}
                onChange={(e) => setCSpecialty(e.target.value as CrewSpecialty)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
              >
                <option value="Estructura">Estructura</option>
                <option value="Instalaciones">Instalaciones</option>
                <option value="Mantenimiento">Mantenimiento</option>
                <option value="Seguridad">Seguridad</option>
                <option value="Acabados">Acabados</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Turno</label>
                <select
                  value={cShift}
                  onChange={(e) =>
                    setCShift(e.target.value as 'Matutino' | 'Vespertino' | 'Nocturno')
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                >
                  <option value="Matutino">Matutino</option>
                  <option value="Vespertino">Vespertino</option>
                  <option value="Nocturno">Nocturno</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Radio</label>
                <input
                  type="text"
                  value={cRadio}
                  onChange={(e) => setCRadio(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm font-mono text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Contacto de emergencia
              </label>
              <input
                type="text"
                value={cEmergency}
                onChange={(e) => setCEmergency(e.target.value)}
                placeholder="Nombre y teléfono"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Certificaciones DC-3 / Vigentes
              </label>
              <input
                type="text"
                value={cCerts}
                onChange={(e) => setCCerts(e.target.value)}
                placeholder="Ej. Altura NOM-009, LOTO"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Observaciones
              </label>
              <input
                type="text"
                value={cNotes}
                onChange={(e) => setCNotes(e.target.value)}
                placeholder="Notas operativas o médicas"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              Registrar trabajador
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, puesto, clave, WhatsApp, NSS o certificación..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {SPECIALTIES.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setSpecialtyFilter(spec)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  specialtyFilter === spec
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {spec}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['Todos', 'En sitio', 'En ruta', 'Descanso'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Master-Detail Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Table */}
        <div className="xl:col-span-2 rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Clave</th>
                <th className="py-3 px-4">Trabajador</th>
                <th className="py-3 px-4">Frente / Proyecto</th>
                <th className="py-3 px-4">WhatsApp directo</th>
                <th className="py-3 px-4">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {scopedCrew.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No se encontraron trabajadores con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                scopedCrew.map((worker) => {
                  const isSelected = selectedWorker?.id === worker.id;
                  const proj = projects.find((p) => p.id === worker.projectId);
                  const front = fronts.find((f) => f.id === worker.assignedFrontId);
                  const waDigits = sanitizePhoneForWhatsApp(worker.whatsapp);
                  const statusTone =
                    worker.status === 'En sitio'
                      ? 'text-emerald-700'
                      : worker.status === 'En ruta'
                        ? 'text-amber-700'
                        : 'text-slate-500';

                  return (
                    <tr
                      key={worker.id}
                      onClick={() => setSelectedId(worker.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/60'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-700">
                        {worker.employeeCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{worker.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {worker.roleTitle} · {worker.specialty} · Turno {worker.shift}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-medium text-slate-800">
                          {front ? `${front.code} · ${front.name}` : 'Sin frente'}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {proj?.code ?? ''} · Radio {worker.radioChannel}
                        </p>
                      </td>
                      <td
                        className="py-3.5 px-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-2">
                          <a
                            href={`https://wa.me/${waDigits}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap"
                          >
                            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                            <span>{worker.whatsapp}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyWhatsapp(worker)}
                            title="Copiar número WhatsApp"
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                          >
                            {copiedId === worker.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td
                        className="py-3.5 px-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onCycleCrewStatus(worker.id)}
                          className={`text-xs font-semibold hover:underline cursor-pointer whitespace-nowrap ${statusTone}`}
                        >
                          {worker.status}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Detail Card / Ficha del Trabajador */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          {!selectedWorker ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Selecciona un trabajador de la lista para ver su ficha completa y enviar WhatsApp.
            </div>
          ) : isEditing && editDraft ? (
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">
                  Editar ficha · {editDraft.employeeCode}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre</label>
                <input
                  type="text"
                  required
                  value={editDraft.name}
                  onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Puesto</label>
                  <input
                    type="text"
                    required
                    value={editDraft.roleTitle}
                    onChange={(e) => setEditDraft({ ...editDraft, roleTitle: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={editDraft.whatsapp}
                    onChange={(e) => setEditDraft({ ...editDraft, whatsapp: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">NSS</label>
                  <input
                    type="text"
                    value={editDraft.nss}
                    onChange={(e) => setEditDraft({ ...editDraft, nss: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Radio</label>
                  <input
                    type="text"
                    value={editDraft.radioChannel}
                    onChange={(e) =>
                      setEditDraft({ ...editDraft, radioChannel: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Contacto de emergencia
                </label>
                <input
                  type="text"
                  value={editDraft.emergencyContact}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, emergencyContact: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Certificaciones
                </label>
                <input
                  type="text"
                  value={editDraft.certifications}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, certifications: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Notas</label>
                <textarea
                  rows={2}
                  value={editDraft.notes ?? ''}
                  onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-slate-900"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] py-2 text-sm font-semibold text-white cursor-pointer"
              >
                Guardar cambios
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Worker Header */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <p className="text-xs font-mono text-slate-500">
                    {selectedWorker.employeeCode} · {selectedWorker.specialty}
                  </p>
                  <h3 className="mt-0.5 text-base font-bold text-slate-900">
                    {selectedWorker.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">{selectedWorker.roleTitle}</p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    title="Editar ficha"
                    className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onLocateOnMap(selectedWorker)}
                    title="Ver ubicación en mapa"
                    className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  >
                    <MapPin className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDeleteCrew(selectedWorker)}
                    title="Dar de baja"
                    className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* WhatsApp Direct Box */}
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-emerald-900">WhatsApp directo</p>
                    <p className="font-mono text-sm font-bold text-emerald-800 mt-0.5">
                      {selectedWorker.whatsapp}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyWhatsapp(selectedWorker)}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Copiar</span>
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={quickMessage}
                  onChange={(e) => setQuickMessage(e.target.value)}
                  placeholder="Escribe un mensaje rápido para enviar por WhatsApp..."
                  className="w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-600"
                />

                <a
                  href={`https://wa.me/${sanitizePhoneForWhatsApp(
                    selectedWorker.whatsapp
                  )}?text=${encodeURIComponent(quickMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 py-2 text-xs font-semibold text-white transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Enviar mensaje por WhatsApp</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {/* Complete Technical & HR Metadata */}
              <dl className="divide-y divide-slate-100 text-xs">
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Proyecto</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {projects.find((p) => p.id === selectedWorker.projectId)?.name ?? '—'}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Frente asignado</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {fronts.find((f) => f.id === selectedWorker.assignedFrontId)?.name ?? '—'}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Turno y canal</dt>
                  <dd className="font-mono text-slate-900 text-right">
                    {selectedWorker.shift} · {selectedWorker.radioChannel}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">NSS</dt>
                  <dd className="font-mono text-slate-900 text-right">{selectedWorker.nss}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Fecha de ingreso</dt>
                  <dd className="font-mono text-slate-900 text-right">
                    {selectedWorker.hireDate}
                  </dd>
                </div>
                <div className="py-2 space-y-1">
                  <dt className="text-slate-500">Contacto de emergencia</dt>
                  <dd className="font-medium text-slate-900">
                    {selectedWorker.emergencyContact}
                  </dd>
                </div>
                <div className="py-2 space-y-1">
                  <dt className="text-slate-500">Certificaciones vigentes</dt>
                  <dd className="font-medium text-slate-900">
                    {selectedWorker.certifications}
                  </dd>
                </div>
                {selectedWorker.notes && (
                  <div className="py-2 space-y-1">
                    <dt className="text-slate-500">Notas operativas</dt>
                    <dd className="text-slate-700 leading-relaxed">{selectedWorker.notes}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
