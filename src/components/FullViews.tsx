import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Download, MapPin, Plus, Search } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BudgetItem,
  CrewMember,
  Incident,
  IncidentCategory,
  IncidentPriority,
  IncidentStatus,
  LogEntry,
  Project,
  UserSession,
  WorkFront,
} from '../types/construction';

const formatMXN = (val: number) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(val);

const formatCompactMXN = (val: number) => {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `$${Math.round(val / 1_000)}k`;
  return `$${val}`;
};

/* ==================== BITÁCORA VIEW ==================== */
interface BitacoraViewProps {
  project: Project;
  fronts: WorkFront[];
  logs: LogEntry[];
  session: UserSession;
  onAddLog: (entry: Omit<LogEntry, 'id' | 'folio' | 'date'>) => void;
  onExportCSV: () => void;
}

export function BitacoraView({
  project,
  fronts,
  logs,
  session,
  onAddLog,
  onExportCSV,
}: BitacoraViewProps) {
  const [frontName, setFrontName] = useState(fronts[0]?.name ?? 'Frente General');
  const [weather, setWeather] = useState<LogEntry['weather']>('Despejado');
  const [workersOnSite, setWorkersOnSite] = useState(28);
  const [summary, setSummary] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [frontFilter, setFrontFilter] = useState('Todos');

  useEffect(() => {
    setFrontName(fronts[0]?.name ?? 'Frente General');
    setFrontFilter('Todos');
  }, [project.id, fronts]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      const matchFront = frontFilter === 'Todos' || entry.frontName === frontFilter;
      const matchQuery =
        !q ||
        entry.folio.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.author.toLowerCase().includes(q) ||
        entry.frontName.toLowerCase().includes(q);
      return matchFront && matchQuery;
    });
  }, [logs, searchQuery, frontFilter]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    onAddLog({
      projectId: project.id,
      author: session.name,
      role: session.role,
      weather,
      frontName,
      summary: summary.trim(),
      workersOnSite: Number(workersOnSite) || 0,
    });
    setSummary('');
  };

  return (
    <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Bitácora de obra y mantenimiento</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {project.code} · {project.name} · {logs.length} asientos registrados
          </p>
        </div>
        <button
          type="button"
          onClick={onExportCSV}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Exportar bitácora CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* New Entry Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <h2 className="text-sm font-bold text-slate-900">Nuevo asiento en bitácora</h2>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Frente de trabajo
            </label>
            <select
              value={frontName}
              onChange={(e) => setFrontName(e.target.value)}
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
              <label className="block text-xs font-semibold text-slate-600 mb-1">Clima</label>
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
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Personal en sitio
              </label>
              <input
                type="number"
                min={0}
                value={workersOnSite}
                onChange={(e) => setWorkersOnSite(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Descripción de trabajos y observaciones
            </label>
            <textarea
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              required
              placeholder="Ej. Colado de losa nivel 7, recepción de acero, pruebas de presión..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Registrar asiento</span>
          </button>
        </form>

        {/* Entries Feed + Search */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por folio, autor o descripción..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
              />
            </div>
            <select
              value={frontFilter}
              onChange={(e) => setFrontFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-slate-900 cursor-pointer"
            >
              <option value="Todos">Todos los frentes</option>
              {fronts.map((f) => (
                <option key={f.id} value={f.name}>
                  {f.code} · {f.name}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            {filteredLogs.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No se encontraron asientos en bitácora con ese criterio.
              </div>
            ) : (
              filteredLogs.map((entry) => (
                <div key={entry.id} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900">
                      {entry.folio} · {entry.date}
                    </span>
                    <span className="font-mono tabular-nums">
                      Clima: {entry.weather} · {entry.workersOnSite} trabajadores
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{entry.frontName}</p>
                  <p className="text-sm leading-relaxed text-slate-600">{entry.summary}</p>
                  <p className="text-xs text-slate-500">
                    Firmado por <strong className="text-slate-700">{entry.author}</strong>
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== PRESUPUESTO VIEW ==================== */
interface PresupuestoViewProps {
  project: Project;
  budget: BudgetItem[];
  onAddExecution: (itemId: string, deltaAmount: number) => void;
  onAddBudgetItem: (item: Omit<BudgetItem, 'id'>) => void;
  onExportCSV: () => void;
}

export function PresupuestoView({
  project,
  budget,
  onAddExecution,
  onAddBudgetItem,
  onExportCSV,
}: PresupuestoViewProps) {
  const [activeEditId, setActiveEditId] = useState<string | null>(null);
  const [deltaAmount, setDeltaAmount] = useState('250000');
  const [showAddPartida, setShowAddPartida] = useState(false);

  useEffect(() => {
    setActiveEditId(null);
    setShowAddPartida(false);
  }, [project.id]);

  const [newCode, setNewCode] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newBudgeted, setNewBudgeted] = useState('1500000');
  const [newCommitted, setNewCommitted] = useState('0');

  const totals = useMemo(() => {
    const budgeted = budget.reduce((s, b) => s + b.budgeted, 0);
    const executed = budget.reduce((s, b) => s + b.executed, 0);
    const committed = budget.reduce((s, b) => s + b.committed, 0);
    const available = Math.max(0, budgeted - executed - committed);
    return { budgeted, executed, committed, available };
  }, [budget]);

  const chartData = useMemo(
    () =>
      budget.map((b) => ({
        name: b.code,
        fullTitle: b.category,
        Autorizado: b.budgeted,
        Ejercido: b.executed,
        Comprometido: b.committed,
      })),
    [budget]
  );

  const handleCreatePartida = (e: FormEvent) => {
    e.preventDefault();
    const budgetedVal = Number(newBudgeted);
    if (!newCode.trim() || !newCategory.trim() || budgetedVal <= 0) return;

    onAddBudgetItem({
      projectId: project.id,
      code: newCode.trim().toUpperCase(),
      category: newCategory.trim(),
      description: newDesc.trim() || 'Partida agregada desde control presupuestal',
      budgeted: budgetedVal,
      executed: 0,
      committed: Math.max(0, Number(newCommitted) || 0),
    });

    setNewCode('');
    setNewCategory('');
    setNewDesc('');
    setNewBudgeted('1500000');
    setNewCommitted('0');
    setShowAddPartida(false);
  };

  return (
    <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Control presupuestal por partida</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {project.code} · {project.name} · Cifras en MXN sin IVA
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddPartida((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{showAddPartida ? 'Cerrar' : 'Nueva partida'}</span>
          </button>
          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar estado CSV</span>
          </button>
        </div>
      </div>

      {/* New Budget Item Form */}
      {showAddPartida && (
        <form
          onSubmit={handleCreatePartida}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <h2 className="text-sm font-bold text-slate-900">Registrar nueva partida presupuestal</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Clave</label>
              <input
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="05-URB"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono uppercase outline-none focus:border-slate-900"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nombre de partida
              </label>
              <input
                type="text"
                required
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Ej. Obras exteriores y paisajismo"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Autorizado (MXN)
              </label>
              <input
                type="number"
                min={1}
                required
                value={newBudgeted}
                onChange={(e) => setNewBudgeted(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-right outline-none focus:border-slate-900"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Alcance o descripción
              </label>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Conceptos incluidos en la partida"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Comprometido inicial
              </label>
              <input
                type="number"
                min={0}
                value={newCommitted}
                onChange={(e) => setNewCommitted(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-right outline-none focus:border-slate-900"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddPartida(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              Guardar partida
            </button>
          </div>
        </form>
      )}

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Presupuesto autorizado</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
            {formatMXN(totals.budgeted)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Monto ejercido</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-700">
            {formatMXN(totals.executed)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Comprometido en contratos</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-amber-700">
            {formatMXN(totals.committed)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Saldo por ejercer</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
            {formatMXN(totals.available)}
          </p>
        </div>
      </div>

      {/* Budget Distribution BarChart */}
      {chartData.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Comparativa financiera por partida
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Autorizado vs. Ejercido y Comprometido
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-slate-300" />
                <span>Autorizado</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-[#0a7b58]" />
                <span>Ejercido</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-xs bg-[#d97706]" />
                <span>Comprometido</span>
              </span>
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={chartData} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatCompactMXN}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const row = payload[0]?.payload as (typeof chartData)[number];
                    return (
                      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                        <p className="font-semibold text-slate-900 mb-1">
                          {row.name} · {row.fullTitle}
                        </p>
                        <div className="space-y-0.5 font-mono tabular-nums">
                          <p className="text-slate-600">Autorizado: {formatMXN(row.Autorizado)}</p>
                          <p className="text-emerald-700">Ejercido: {formatMXN(row.Ejercido)}</p>
                          <p className="text-amber-700">
                            Comprometido: {formatMXN(row.Comprometido)}
                          </p>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="Autorizado" fill="#cbd5e1" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Ejercido" fill="#0a7b58" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Comprometido" fill="#d97706" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Budget Ledger Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[740px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">Clave</th>
              <th className="py-3 px-4">Partida y concepto</th>
              <th className="py-3 px-4 text-right">Autorizado</th>
              <th className="py-3 px-4 text-right">Ejercido</th>
              <th className="py-3 px-4 text-right">Avance</th>
              <th className="py-3 px-4 text-right">Estimación</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {budget.map((item) => {
              const pct =
                item.budgeted > 0
                  ? Math.min(100, Math.round((item.executed / item.budgeted) * 100))
                  : 0;

              return (
                <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-700">
                    {item.code}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{item.category}</p>
                    <p className="text-xs text-slate-500">{item.description}</p>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {formatMXN(item.budgeted)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {formatMXN(item.executed)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-20 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-[var(--accent)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 w-9 text-right">
                        {pct}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {activeEditId === item.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          value={deltaAmount}
                          onChange={(e) => setDeltaAmount(e.target.value)}
                          className="w-24 rounded border border-slate-300 px-2 py-1 text-xs font-mono text-right"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = Number(deltaAmount);
                            if (val > 0) onAddExecution(item.id, val);
                            setActiveEditId(null);
                          }}
                          className="rounded bg-slate-900 px-2 py-1 text-xs font-semibold text-white cursor-pointer"
                        >
                          Aplicar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveEditId(item.id)}
                        className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        + Registrar gasto
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ==================== INCIDENCIAS FULL VIEW ==================== */
interface IncidenciasViewProps {
  project: Project;
  incidents: Incident[];
  crew: CrewMember[];
  onUpdateStatus: (incidentId: string, status: IncidentStatus) => void;
  onReassignIncident: (incidentId: string, assignedTo: string) => void;
  onLocateOnMap: (incidentId: string) => void;
  onOpenNewIncident: () => void;
  onExportCSV: () => void;
}

export function IncidenciasView({
  project,
  incidents,
  crew,
  onUpdateStatus,
  onReassignIncident,
  onLocateOnMap,
  onOpenNewIncident,
  onExportCSV,
}: IncidenciasViewProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | IncidentCategory>('Todas');
  const [priorityFilter, setPriorityFilter] = useState<'Todas' | IncidentPriority>('Todas');
  const [statusFilter, setStatusFilter] = useState<'Todas' | IncidentStatus>('Todas');
  const [sortBy, setSortBy] = useState<'prioridad' | 'recientes'>('prioridad');

  const summaryStats = useMemo(() => {
    const open = incidents.filter((i) => i.status === 'Abierta').length;
    const inProgress = incidents.filter((i) => i.status === 'En atención').length;
    const resolved = incidents.filter((i) => i.status === 'Resuelta').length;
    const criticalOpen = incidents.filter(
      (i) => i.status !== 'Resuelta' && (i.priority === 'Crítica' || i.priority === 'Alta')
    ).length;
    return { open, inProgress, resolved, criticalOpen };
  }, [incidents]);

  const priorityCounts = useMemo(() => {
    return {
      Todas: incidents.length,
      Crítica: incidents.filter((i) => i.priority === 'Crítica').length,
      Alta: incidents.filter((i) => i.priority === 'Alta').length,
      Media: incidents.filter((i) => i.priority === 'Media').length,
      Baja: incidents.filter((i) => i.priority === 'Baja').length,
    };
  }, [incidents]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const priorityRank: Record<IncidentPriority, number> = {
      Crítica: 4,
      Alta: 3,
      Media: 2,
      Baja: 1,
    };

    const matches = incidents.filter((inc) => {
      const matchQuery =
        !q ||
        inc.title.toLowerCase().includes(q) ||
        inc.code.toLowerCase().includes(q) ||
        inc.assignedTo.toLowerCase().includes(q) ||
        inc.frontName.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'Todas' || inc.category === categoryFilter;
      const matchPrio = priorityFilter === 'Todas' || inc.priority === priorityFilter;
      const matchStatus = statusFilter === 'Todas' || inc.status === statusFilter;
      return matchQuery && matchCat && matchPrio && matchStatus;
    });

    if (sortBy === 'recientes') return matches;

    return [...matches].sort((a, b) => {
      const aResolved = a.status === 'Resuelta' ? 1 : 0;
      const bResolved = b.status === 'Resuelta' ? 1 : 0;
      if (aResolved !== bResolved) return aResolved - bResolved;
      return priorityRank[b.priority] - priorityRank[a.priority];
    });
  }, [incidents, query, categoryFilter, priorityFilter, statusFilter, sortBy]);

  return (
    <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Incidencias y órdenes de mantenimiento
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {project.code} · {project.name} · {filtered.length} tickets mostrados
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewIncident}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Registrar ticket</span>
          </button>
        </div>
      </div>

      {/* 4 Status Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Tickets abiertos</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-red-700">
            {summaryStats.open}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">En atención</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-amber-700">
            {summaryStats.inProgress}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Críticas / Altas activas</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {summaryStats.criticalOpen}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Resueltas</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {summaryStats.resolved}
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por folio, descripción, frente o responsable..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            role="group"
            aria-label="Filtrar por prioridad"
          >
            {(
              [
                { id: 'Todas', activeTone: 'bg-white text-slate-900' },
                { id: 'Crítica', activeTone: 'bg-red-800 text-white' },
                { id: 'Alta', activeTone: 'bg-red-600 text-white' },
                { id: 'Media', activeTone: 'bg-amber-600 text-white' },
                { id: 'Baja', activeTone: 'bg-white text-slate-900' },
              ] as const
            ).map((prio) => {
              const isActive = priorityFilter === prio.id;
              return (
                <button
                  key={prio.id}
                  type="button"
                  onClick={() => setPriorityFilter(prio.id)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? `${prio.activeTone} shadow-sm`
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{prio.id}</span>
                  <span
                    className={`font-mono tabular-nums text-[10px] ${
                      isActive ? 'opacity-85' : 'text-slate-400'
                    }`}
                  >
                    {priorityCounts[prio.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['Todas', 'Obra', 'Mantenimiento', 'Seguridad'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['Todas', 'Abierta', 'En atención', 'Resuelta'] as const).map((st) => (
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

          <button
            type="button"
            onClick={() => setSortBy((prev) => (prev === 'prioridad' ? 'recientes' : 'prioridad'))}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            Orden: {sortBy === 'prioridad' ? 'Prioridad ↓' : 'Recientes'}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">Folio</th>
              <th className="py-3 px-4">Incidencia y frente</th>
              <th className="py-3 px-4">Categoría</th>
              <th className="py-3 px-4">Prioridad</th>
              <th className="py-3 px-4">Responsable</th>
              <th className="py-3 px-4">Estado</th>
              <th className="py-3 px-4 text-right">Mapa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
                  No se encontraron incidencias con los filtros actuales.
                </td>
              </tr>
            ) : (
              filtered.map((inc) => {
                const prioClass =
                  inc.priority === 'Crítica' || inc.priority === 'Alta'
                    ? 'text-red-700 font-semibold'
                    : inc.priority === 'Media'
                      ? 'text-amber-700 font-medium'
                      : 'text-slate-600';

                return (
                  <tr key={inc.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-700">
                      {inc.code}
                    </td>
                    <td className="py-3.5 px-4 max-w-sm">
                      <p className="font-semibold text-slate-900">{inc.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {inc.frontName} · {inc.reportedAt}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{inc.category}</td>
                    <td className={`py-3.5 px-4 ${prioClass}`}>{inc.priority}</td>
                    <td className="py-3.5 px-4">
                      <select
                        value={inc.assignedTo}
                        onChange={(e) => onReassignIncident(inc.id, e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 outline-none focus:border-slate-900 cursor-pointer max-w-[165px]"
                      >
                        {!crew.some((c) => c.name === inc.assignedTo) && (
                          <option value={inc.assignedTo}>{inc.assignedTo}</option>
                        )}
                        {crew.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={inc.status}
                        onChange={(e) =>
                          onUpdateStatus(inc.id, e.target.value as IncidentStatus)
                        }
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-slate-900 cursor-pointer"
                      >
                        <option value="Abierta">Abierta</option>
                        <option value="En atención">En atención</option>
                        <option value="Resuelta">Resuelta</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onLocateOnMap(inc.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Ver</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
