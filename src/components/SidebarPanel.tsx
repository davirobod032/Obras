import { FormEvent, useMemo, useState } from 'react';
import {
  Check,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { WEEKLY_TREND_BASELINES } from '../data/initialData';
import {
  BudgetItem,
  CrewMember,
  CrewSpecialty,
  CrewStatus,
  Incident,
  IncidentPriority,
  IncidentStatus,
  MilestoneStatus,
  Project,
  SafetyCheckItem,
  SidebarTab,
  WorkFront,
} from '../types/construction';
import { SelectedMapTarget } from './SiteMap';

interface SidebarPanelProps {
  project: Project;
  fronts: WorkFront[];
  crew: CrewMember[];
  incidents: Incident[];
  budget: BudgetItem[];
  checklist: SafetyCheckItem[];
  activeTab: SidebarTab;
  onChangeTab: (tab: SidebarTab) => void;
  onSelectMapTarget: (target: SelectedMapTarget) => void;
  onCycleMilestoneStatus: (milestoneId: string) => void;
  onAddCrewMember: (member: Omit<CrewMember, 'id' | 'lat' | 'lng'>) => void;
  onCycleCrewStatus: (crewId: string) => void;
  onRequestDeleteCrew: (member: CrewMember) => void;
  onUpdateIncidentStatus: (incidentId: string, status: IncidentStatus) => void;
  onToggleChecklist: (itemId: string) => void;
  onAddChecklistItem: (label: string, area: string) => void;
  onDeleteChecklistItem: (itemId: string) => void;
  onOpenSafetyReport: () => void;
  onOpenFullDirectory: () => void;
}

const SPECIALTIES: ('Todas' | CrewSpecialty)[] = [
  'Todas',
  'Estructura',
  'Instalaciones',
  'Mantenimiento',
  'Seguridad',
  'Acabados',
];

const formatCurrencyCompact = (amount: number) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(amount);

export function SidebarPanel({
  project,
  fronts,
  crew,
  incidents,
  budget,
  checklist,
  activeTab,
  onChangeTab,
  onSelectMapTarget,
  onCycleMilestoneStatus,
  onAddCrewMember,
  onCycleCrewStatus,
  onRequestDeleteCrew,
  onUpdateIncidentStatus,
  onToggleChecklist,
  onAddChecklistItem,
  onDeleteChecklistItem,
  onOpenSafetyReport,
  onOpenFullDirectory,
}: SidebarPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState<'Todas' | CrewSpecialty>('Todas');
  const [priorityFilter, setPriorityFilter] = useState<'Todas' | IncidentPriority>('Todas');
  const [incidentSearch, setIncidentSearch] = useState('');
  const [onlyOpenIncidents, setOnlyOpenIncidents] = useState(false);
  const [incidentSort, setIncidentSort] = useState<'prioridad' | 'recientes'>('prioridad');
  const [showAddCrew, setShowAddCrew] = useState(false);
  const [chartMode, setChartMode] = useState<'acumulado' | 'semanal'>('acumulado');

  // Add crew form state
  const [newName, setNewName] = useState('');
  const [newRoleTitle, setNewRoleTitle] = useState('');
  const [newWhatsapp, setNewWhatsapp] = useState('+52 55 ');
  const [newSpecialty, setNewSpecialty] = useState<CrewSpecialty>('Estructura');
  const [newShift, setNewShift] = useState<'Matutino' | 'Vespertino' | 'Nocturno'>('Matutino');
  const [newFrontId, setNewFrontId] = useState(fronts[0]?.id ?? '');
  const [newRadio, setNewRadio] = useState('CH-02');

  // Add checklist item
  const [newCheckLabel, setNewCheckLabel] = useState('');
  const [newCheckArea, setNewCheckArea] = useState('Seguridad EHS');

  // Derived KPIs
  const avgProgress = useMemo(() => {
    if (fronts.length === 0) return 0;
    return Math.round(fronts.reduce((acc, f) => acc + f.progress, 0) / fronts.length);
  }, [fronts]);

  const budgetStats = useMemo(() => {
    const budgeted = budget.reduce((s, b) => s + b.budgeted, 0);
    const executed = budget.reduce((s, b) => s + b.executed, 0);
    const pct = budgeted > 0 ? Math.round((executed / budgeted) * 100) : 0;
    return { budgeted, executed, pct };
  }, [budget]);

  const activeWorkersCount = useMemo(
    () => crew.filter((c) => c.status === 'En sitio').length,
    [crew]
  );

  const openIncidentsCount = useMemo(
    () => incidents.filter((i) => i.status !== 'Resuelta').length,
    [incidents]
  );

  const weeklyTrendData = useMemo(() => {
    const base = WEEKLY_TREND_BASELINES[project.id] ?? [
      { week: 'Sem 43', progressPct: Math.round(avgProgress * 0.35), budgetPct: Math.round(budgetStats.pct * 0.32) },
      { week: 'Sem 44', progressPct: Math.round(avgProgress * 0.5), budgetPct: Math.round(budgetStats.pct * 0.48) },
      { week: 'Sem 45', progressPct: Math.round(avgProgress * 0.65), budgetPct: Math.round(budgetStats.pct * 0.62) },
      { week: 'Sem 46', progressPct: Math.round(avgProgress * 0.78), budgetPct: Math.round(budgetStats.pct * 0.76) },
      { week: 'Sem 47', progressPct: Math.round(avgProgress * 0.9), budgetPct: Math.round(budgetStats.pct * 0.88) },
    ];
    return [
      ...base,
      {
        week: 'Actual',
        progressPct: avgProgress,
        budgetPct: Math.min(100, budgetStats.pct),
      },
    ];
  }, [project.id, avgProgress, budgetStats.pct]);

  const weeklyDeltaData = useMemo(() => {
    return weeklyTrendData.map((point, index) => {
      const prev = index > 0 ? weeklyTrendData[index - 1] : null;
      return {
        week: point.week,
        progressDelta: prev ? Math.max(0, point.progressPct - prev.progressPct) : point.progressPct,
        budgetDelta: prev ? Math.max(0, point.budgetPct - prev.budgetPct) : point.budgetPct,
      };
    });
  }, [weeklyTrendData]);

  const progressBudgetDelta = avgProgress - budgetStats.pct;

  const filteredCrew = useMemo(() => {
    return crew.filter((member) => {
      const matchesSearch =
        member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.roleTitle.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSpec =
        specialtyFilter === 'Todas' || member.specialty === specialtyFilter;
      return matchesSearch && matchesSpec;
    });
  }, [crew, searchQuery, specialtyFilter]);

  const incidentPriorityCounts = useMemo(() => {
    const baseList = onlyOpenIncidents
      ? incidents.filter((inc) => inc.status !== 'Resuelta')
      : incidents;
    return {
      Todas: baseList.length,
      Baja: baseList.filter((i) => i.priority === 'Baja').length,
      Media: baseList.filter((i) => i.priority === 'Media').length,
      Alta: baseList.filter((i) => i.priority === 'Alta').length,
      Crítica: baseList.filter((i) => i.priority === 'Crítica').length,
    };
  }, [incidents, onlyOpenIncidents]);

  const filteredIncidents = useMemo(() => {
    const q = incidentSearch.trim().toLowerCase();
    const priorityRank: Record<IncidentPriority, number> = {
      Crítica: 4,
      Alta: 3,
      Media: 2,
      Baja: 1,
    };

    const matches = incidents.filter((inc) => {
      const matchPriority = priorityFilter === 'Todas' || inc.priority === priorityFilter;
      const matchOpen = !onlyOpenIncidents || inc.status !== 'Resuelta';
      const matchQuery =
        !q ||
        inc.title.toLowerCase().includes(q) ||
        inc.code.toLowerCase().includes(q) ||
        inc.frontName.toLowerCase().includes(q) ||
        inc.assignedTo.toLowerCase().includes(q);
      return matchPriority && matchOpen && matchQuery;
    });

    if (incidentSort === 'recientes') return matches;

    return [...matches].sort((a, b) => {
      const aResolved = a.status === 'Resuelta' ? 1 : 0;
      const bResolved = b.status === 'Resuelta' ? 1 : 0;
      if (aResolved !== bResolved) return aResolved - bResolved;
      return priorityRank[b.priority] - priorityRank[a.priority];
    });
  }, [incidents, priorityFilter, onlyOpenIncidents, incidentSearch, incidentSort]);

  const handleCrewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newRoleTitle.trim()) return;
    onAddCrewMember({
      projectId: project.id,
      employeeCode: `TRB-${String(crew.length + 60).padStart(3, '0')}`,
      name: newName.trim(),
      roleTitle: newRoleTitle.trim(),
      specialty: newSpecialty,
      shift: newShift,
      assignedFrontId: newFrontId || fronts[0]?.id || '',
      status: 'En sitio' as CrewStatus,
      radioChannel: newRadio.trim() || 'CH-01',
      whatsapp: newWhatsapp.trim() || '+52 55 0000 0000',
      nss: 'Por asignar',
      hireDate: new Date().toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      emergencyContact: 'Pendiente de registro',
      certifications: 'Inducción básica de obra',
    });
    setNewName('');
    setNewRoleTitle('');
    setNewWhatsapp('+52 55 ');
    setShowAddCrew(false);
  };

  const handleChecklistSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newCheckLabel.trim()) return;
    onAddChecklistItem(newCheckLabel.trim(), newCheckArea.trim() || 'General');
    setNewCheckLabel('');
  };

  const milestoneStatusText = (status: MilestoneStatus) =>
    status === 'completado'
      ? 'Completado'
      : status === 'en_curso'
        ? 'En curso'
        : 'Pendiente';

  const milestoneDotColor = (status: MilestoneStatus) =>
    status === 'completado'
      ? 'bg-emerald-600 border-emerald-600'
      : status === 'en_curso'
        ? 'bg-white border-[var(--accent)] ring-4 ring-[var(--accent-soft)]'
        : 'bg-white border-slate-300';

  return (
    <aside className="w-full lg:w-[420px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white flex flex-col min-h-0 overflow-hidden">
      {/* Segmented Navigation Tabs */}
      <div className="p-4 border-b border-slate-200">
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              { id: 'resumen', label: 'Resumen' },
              { id: 'personal', label: 'Personal' },
              { id: 'incidencias', label: 'Incidencias' },
              { id: 'checklist', label: 'EHS' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`rounded-md py-1.5 px-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {activeTab === 'resumen' && (
          <>
            {/* 4-Metric Tabular KPI Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg bg-[var(--accent)] p-3.5 text-white">
                <p className="text-xs font-medium text-white/80">Avance físico</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums">{avgProgress}%</p>
                <p className="mt-1 text-xs text-white/80">
                  {fronts.length} frentes activos
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-medium text-slate-600">Ejercido</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {budgetStats.pct}%
                </p>
                <p className="mt-1 text-xs font-mono tabular-nums text-slate-500">
                  {formatCurrencyCompact(budgetStats.executed)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                <p className="text-xs font-medium text-slate-600">Personal en sitio</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {activeWorkersCount}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  de {crew.length} registrados
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                <p className="text-xs font-medium text-slate-600">Incidencias</p>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {openIncidentsCount}
                </p>
                <p
                  className={`mt-1 text-xs font-medium ${
                    openIncidentsCount > 0 ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {openIncidentsCount > 0 ? 'Requieren seguimiento' : 'Sin pendientes'}
                </p>
              </div>
            </div>

            {/* Weekly Progress vs Executed Budget Trend (Recharts) */}
            <div className="pt-4 border-t border-slate-200">
              <div className="flex items-start justify-between gap-2 mb-2.5">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900">
                    Tendencia semanal: Avance vs. Presupuesto
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {progressBudgetDelta >= 0
                      ? `Avance +${progressBudgetDelta}% sobre ejercicio`
                      : `Gasto ${Math.abs(progressBudgetDelta)}% sobre avance físico`}
                  </p>
                </div>

                <div
                  className="inline-flex items-center gap-0.5 rounded-md bg-slate-100 p-0.5 shrink-0"
                  role="group"
                  aria-label="Modo de gráfica semanal"
                >
                  <button
                    type="button"
                    onClick={() => setChartMode('acumulado')}
                    className={`rounded px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      chartMode === 'acumulado'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Acum.
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode('semanal')}
                    className={`rounded px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      chartMode === 'semanal'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Semanal
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-600 mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-xs bg-[#0a7b58]"
                  />
                  <span>Avance físico</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-xs bg-[#0b1f3a]"
                  />
                  <span>Presupuesto ejercido</span>
                </span>
              </div>

              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  {chartMode === 'acumulado' ? (
                    <AreaChart
                      data={weeklyTrendData}
                      margin={{ top: 8, right: 6, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="progressFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0a7b58" stopOpacity={0.18} />
                          <stop offset="95%" stopColor="#0a7b58" stopOpacity={0.01} />
                        </linearGradient>
                        <linearGradient id="budgetFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0b1f3a" stopOpacity={0.12} />
                          <stop offset="95%" stopColor="#0b1f3a" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis
                        dataKey="week"
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        width={36}
                        domain={[0, 100]}
                        ticks={[0, 25, 50, 75, 100]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const prog = Number(
                            payload.find((p) => p.dataKey === 'progressPct')?.value ?? 0
                          );
                          const budg = Number(
                            payload.find((p) => p.dataKey === 'budgetPct')?.value ?? 0
                          );
                          const diff = prog - budg;
                          return (
                            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                              <p className="font-semibold text-slate-900 mb-1">{label}</p>
                              <div className="space-y-0.5 font-mono tabular-nums">
                                <p className="text-emerald-700">Avance obra: {prog}%</p>
                                <p className="text-slate-800">Ejercido: {budg}%</p>
                                <p className={diff >= 0 ? 'text-emerald-700' : 'text-amber-700'}>
                                  Desviación: {diff >= 0 ? `+${diff}%` : `${diff}%`}
                                </p>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="budgetPct"
                        name="Presupuesto ejercido"
                        stroke="#0b1f3a"
                        strokeWidth={2}
                        strokeDasharray="4 3"
                        fill="url(#budgetFill)"
                        activeDot={{ r: 4, strokeWidth: 0, fill: '#0b1f3a' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="progressPct"
                        name="Avance físico"
                        stroke="#0a7b58"
                        strokeWidth={2.25}
                        fill="url(#progressFill)"
                        activeDot={{ r: 4, strokeWidth: 0, fill: '#0a7b58' }}
                      />
                    </AreaChart>
                  ) : (
                    <BarChart
                      data={weeklyDeltaData.slice(1)}
                      margin={{ top: 8, right: 6, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis
                        dataKey="week"
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        width={36}
                        tickFormatter={(v) => `+${v}%`}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const prog = Number(
                            payload.find((p) => p.dataKey === 'progressDelta')?.value ?? 0
                          );
                          const budg = Number(
                            payload.find((p) => p.dataKey === 'budgetDelta')?.value ?? 0
                          );
                          return (
                            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                              <p className="font-semibold text-slate-900 mb-1">
                                Incremento {label}
                              </p>
                              <div className="space-y-0.5 font-mono tabular-nums">
                                <p className="text-emerald-700">Avance semana: +{prog}%</p>
                                <p className="text-slate-800">Gasto semana: +{budg}%</p>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        dataKey="progressDelta"
                        name="Avance semanal"
                        fill="#0a7b58"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={18}
                      />
                      <Bar
                        dataKey="budgetDelta"
                        name="Gasto semanal"
                        fill="#0b1f3a"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={18}
                      />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>

              <div className="mt-2.5 grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/70 py-2 text-center">
                <div>
                  <p className="text-[11px] text-slate-500">Avance obra</p>
                  <p className="font-mono tabular-nums text-xs font-bold text-emerald-700">
                    {avgProgress}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Ejercido</p>
                  <p className="font-mono tabular-nums text-xs font-bold text-slate-900">
                    {budgetStats.pct}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Brecha</p>
                  <p
                    className={`font-mono tabular-nums text-xs font-bold ${
                      progressBudgetDelta >= 0 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {progressBudgetDelta >= 0 ? `+${progressBudgetDelta}%` : `${progressBudgetDelta}%`}
                  </p>
                </div>
              </div>
            </div>

            {/* Project Metadata Block (clean rows, no pill boxes) */}
            <div className="pt-2 border-t border-slate-200">
              <h3 className="text-xs font-semibold text-slate-500 mb-3">
                Ficha técnica del proyecto
              </h3>
              <dl className="divide-y divide-slate-100 text-sm">
                <div className="py-2 flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Código</dt>
                  <dd className="font-mono text-xs font-medium text-slate-900">{project.code}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Cliente</dt>
                  <dd className="font-medium text-slate-900 text-right">{project.client}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Director responsable</dt>
                  <dd className="font-medium text-slate-900 text-right">{project.director}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Entrega programada</dt>
                  <dd className="font-mono text-xs font-medium text-slate-900">
                    {project.deliveryDate}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Active Fronts quick list */}
            <div className="pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-slate-500">Frentes en mapa</h3>
                <span className="text-xs text-slate-400">Clic para centrar</span>
              </div>
              <div className="space-y-2.5">
                {fronts.map((front) => (
                  <button
                    key={front.id}
                    type="button"
                    onClick={() => onSelectMapTarget({ type: 'front', id: front.id })}
                    className="w-full text-left rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-slate-300 p-3 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {front.name}
                      </span>
                      <span className="font-mono tabular-nums text-xs font-semibold text-slate-900">
                        {front.progress}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {front.code} · {front.phase} · {front.status}
                    </p>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all"
                        style={{ width: `${front.progress}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Milestone Timeline */}
            <div className="pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-slate-500">Cronograma de hitos</h3>
                <span className="text-xs text-slate-400">Clic para actualizar</span>
              </div>
              <div className="relative pl-5 space-y-4 before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
                {project.milestones.map((ms) => (
                  <button
                    key={ms.id}
                    type="button"
                    onClick={() => onCycleMilestoneStatus(ms.id)}
                    className="relative block w-full text-left group cursor-pointer"
                  >
                    <span
                      className={`absolute -left-5 top-1.5 h-2.5 w-2.5 rounded-full border-2 transition-colors ${milestoneDotColor(
                        ms.status
                      )}`}
                    />
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900 group-hover:text-[var(--accent)] transition-colors">
                        {ms.name}
                      </span>
                      <span className="text-xs font-mono text-slate-500 shrink-0">
                        {ms.weight}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {milestoneStatusText(ms.status)} · {ms.dueDate} · {ms.responsible}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'personal' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onOpenFullDirectory}
                className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                Abrir directorio y WhatsApp →
              </button>
              <button
                type="button"
                onClick={() => setShowAddCrew((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{showAddCrew ? 'Cerrar' : 'Agregar'}</span>
              </button>
            </div>

            {showAddCrew && (
              <form
                onSubmit={handleCrewSubmit}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5"
              >
                <p className="text-xs font-semibold text-slate-900">Alta rápida de colaborador</p>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nombre completo"
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                />
                <input
                  type="text"
                  value={newRoleTitle}
                  onChange={(e) => setNewRoleTitle(e.target.value)}
                  placeholder="Puesto (ej. Oficial Eléctrico)"
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                />
                <input
                  type="tel"
                  value={newWhatsapp}
                  onChange={(e) => setNewWhatsapp(e.target.value)}
                  placeholder="WhatsApp (+52 55 1234 5678)"
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-slate-900"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newSpecialty}
                    onChange={(e) => setNewSpecialty(e.target.value as CrewSpecialty)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                  >
                    <option value="Estructura">Estructura</option>
                    <option value="Instalaciones">Instalaciones</option>
                    <option value="Mantenimiento">Mantenimiento</option>
                    <option value="Seguridad">Seguridad</option>
                    <option value="Acabados">Acabados</option>
                  </select>
                  <select
                    value={newShift}
                    onChange={(e) =>
                      setNewShift(e.target.value as 'Matutino' | 'Vespertino' | 'Nocturno')
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                  >
                    <option value="Matutino">Matutino</option>
                    <option value="Vespertino">Vespertino</option>
                    <option value="Nocturno">Nocturno</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newFrontId}
                    onChange={(e) => setNewFrontId(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                  >
                    {fronts.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.code} · {f.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newRadio}
                    onChange={(e) => setNewRadio(e.target.value)}
                    placeholder="Radio (CH-02)"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Guardar en cuadrilla
                </button>
              </form>
            )}

            {/* Search Input */}
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre o puesto..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
              />
            </div>

            {/* Interactive Specialty Filters */}
            <div className="flex flex-wrap gap-1.5">
              {SPECIALTIES.map((spec) => (
                <button
                  key={spec}
                  type="button"
                  onClick={() => setSpecialtyFilter(spec)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    specialtyFilter === spec
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {spec}
                </button>
              ))}
            </div>

            {/* Crew List */}
            {filteredCrew.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No se encontró personal con ese filtro.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSpecialtyFilter('Todas');
                  }}
                  className="mt-2 text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  Limpiar filtros
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border-t border-slate-200">
                {filteredCrew.map((member) => {
                  const statusTone =
                    member.status === 'En sitio'
                      ? 'text-emerald-700'
                      : member.status === 'En ruta'
                        ? 'text-amber-700'
                        : 'text-slate-500';

                  return (
                    <div
                      key={member.id}
                      className="py-3 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {member.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {member.roleTitle} · {member.specialty} · {member.radioChannel}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          <button
                            type="button"
                            onClick={() => onCycleCrewStatus(member.id)}
                            className={`font-semibold hover:underline cursor-pointer ${statusTone}`}
                          >
                            {member.status}
                          </button>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <a
                            href={`https://wa.me/${member.whatsapp.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-emerald-700 hover:underline"
                          >
                            <MessageCircle className="h-3 w-3" />
                            <span>{member.whatsapp}</span>
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSelectMapTarget({ type: 'crew', id: member.id })}
                          title="Ubicar en mapa"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                        >
                          <MapPin className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteCrew(member)}
                          title="Dar de baja"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'incidencias' && (
          <div className="space-y-3.5">
            {/* Search + Active-Only Toggle */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={incidentSearch}
                  onChange={(e) => setIncidentSearch(e.target.value)}
                  placeholder="Buscar ticket, folio o frente..."
                  className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
              <button
                type="button"
                onClick={() => setOnlyOpenIncidents((v) => !v)}
                aria-pressed={onlyOpenIncidents}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  onlyOpenIncidents
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Solo activas
              </button>
            </div>

            {/* Dynamic Priority Filter Bar */}
            <div
              className="grid grid-cols-5 gap-1 rounded-lg bg-slate-100 p-1"
              role="group"
              aria-label="Filtrar incidencias por prioridad"
            >
              {(
                [
                  { id: 'Todas', label: 'Todas', tone: 'bg-white text-slate-900' },
                  { id: 'Crítica', label: 'Crítica', tone: 'bg-red-800 text-white' },
                  { id: 'Alta', label: 'Alta', tone: 'bg-red-600 text-white' },
                  { id: 'Media', label: 'Media', tone: 'bg-amber-600 text-white' },
                  { id: 'Baja', label: 'Baja', tone: 'bg-white text-slate-900' },
                ] as const
              ).map((prio) => {
                const count = incidentPriorityCounts[prio.id];
                const isActive = priorityFilter === prio.id;
                return (
                  <button
                    key={prio.id}
                    type="button"
                    onClick={() => setPriorityFilter(prio.id)}
                    aria-pressed={isActive}
                    className={`flex items-center justify-center gap-1 rounded-md px-1 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? `${prio.tone} shadow-sm`
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    <span>{prio.label}</span>
                    <span
                      className={`font-mono tabular-nums text-[10px] ${
                        isActive ? 'opacity-85' : 'text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Mostrando <strong className="font-mono tabular-nums text-slate-900">{filteredIncidents.length}</strong> de{' '}
                <span className="font-mono tabular-nums">{incidents.length}</span> tickets
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setIncidentSort((prev) => (prev === 'prioridad' ? 'recientes' : 'prioridad'))
                  }
                  className="font-semibold text-slate-700 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                >
                  Orden: {incidentSort === 'prioridad' ? 'Prioridad ↓' : 'Recientes'}
                </button>
                {(priorityFilter !== 'Todas' || onlyOpenIncidents || incidentSearch) && (
                  <button
                    type="button"
                    onClick={() => {
                      setPriorityFilter('Todas');
                      setOnlyOpenIncidents(false);
                      setIncidentSearch('');
                    }}
                    className="font-semibold text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Restablecer
                  </button>
                )}
              </div>
            </div>

            {filteredIncidents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-600">
                <p>No hay tickets que coincidan con el filtro seleccionado.</p>
                <button
                  type="button"
                  onClick={() => {
                    setPriorityFilter('Todas');
                    setOnlyOpenIncidents(false);
                    setIncidentSearch('');
                  }}
                  className="mt-2 text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  Mostrar todos los tickets
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredIncidents.map((inc) => {
                  const priorityColor =
                    inc.priority === 'Crítica' || inc.priority === 'Alta'
                      ? 'text-red-700'
                      : inc.priority === 'Media'
                        ? 'text-amber-700'
                        : 'text-slate-600';

                  const nextStatus: IncidentStatus =
                    inc.status === 'Abierta'
                      ? 'En atención'
                      : inc.status === 'En atención'
                        ? 'Resuelta'
                        : 'Abierta';

                  return (
                    <div
                      key={inc.id}
                      className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectMapTarget({ type: 'incident', id: inc.id })}
                          className="text-left group cursor-pointer"
                        >
                          <p className="text-xs font-mono text-slate-500">
                            {inc.code} ·{' '}
                            <span className={`font-semibold ${priorityColor}`}>
                              Prioridad {inc.priority}
                            </span>{' '}
                            · {inc.reportedAt}
                          </p>
                          <h4 className="mt-1 text-sm font-semibold text-slate-900 group-hover:text-[var(--accent)] transition-colors">
                            {inc.title}
                          </h4>
                        </button>
                      </div>

                      <p className="text-xs text-slate-600">{inc.description}</p>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500 truncate">{inc.assignedTo}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateIncidentStatus(inc.id, nextStatus)}
                          className={`font-semibold hover:underline cursor-pointer whitespace-nowrap ${
                            inc.status === 'Resuelta'
                              ? 'text-emerald-700'
                              : inc.status === 'En atención'
                                ? 'text-amber-700'
                                : 'text-red-700'
                          }`}
                        >
                          {inc.status} →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'checklist' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Cumplimiento diario EHS</span>
                <span className="font-mono font-semibold text-slate-900">
                  {checklist.filter((c) => c.checked).length}/{checklist.length} (
                  {checklist.length > 0
                    ? Math.round(
                        (checklist.filter((c) => c.checked).length / checklist.length) * 100
                      )
                    : 0}
                  %)
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all"
                  style={{
                    width: `${
                      checklist.length > 0
                        ? Math.round(
                            (checklist.filter((c) => c.checked).length / checklist.length) * 100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 border-y border-slate-200">
              {checklist.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex items-start gap-3 hover:bg-slate-50/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleChecklist(item.id)}
                    className="flex-1 flex items-start gap-3 text-left cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        item.checked
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {item.checked && <Check className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm leading-snug ${
                          item.checked ? 'text-slate-500 line-through' : 'text-slate-900 font-medium'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.area}
                        {item.verifiedBy ? ` · Verificado por ${item.verifiedBy}` : ' · Pendiente'}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteChecklistItem(item.id)}
                    title="Eliminar punto"
                    className="rounded p-1 text-slate-300 hover:bg-red-50 hover:text-red-600 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={onOpenSafetyReport}
                className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
              >
                + Reportar hallazgo de seguridad
              </button>
            </div>

            <form onSubmit={handleChecklistSubmit} className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-slate-700">Agregar punto de inspección</p>
              <input
                type="text"
                value={newCheckLabel}
                onChange={(e) => setNewCheckLabel(e.target.value)}
                placeholder="Descripción del requisito EHS..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCheckArea}
                  onChange={(e) => setNewCheckArea(e.target.value)}
                  placeholder="Área"
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Añadir
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </aside>
  );
}
