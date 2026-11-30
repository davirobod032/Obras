import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { ConfirmModal } from './components/ConfirmModal';
import { BitacoraView, IncidenciasView, PresupuestoView } from './components/FullViews';
import { LoginScreen } from './components/LoginScreen';
import { NewProjectModal } from './components/NewProjectModal';
import { ReportModal, ReportModalMode } from './components/ReportModal';
import { SidebarPanel } from './components/SidebarPanel';
import { SelectedMapTarget, SiteMap } from './components/SiteMap';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { WorkersDirectoryView } from './components/WorkersDirectoryView';
import {
  INITIAL_BUDGET,
  INITIAL_CHECKLIST,
  INITIAL_CREW,
  INITIAL_FRONTS,
  INITIAL_INCIDENTS,
  INITIAL_LOGS,
  INITIAL_PROJECTS,
} from './data/initialData';
import {
  BudgetItem,
  CrewMember,
  CrewStatus,
  Incident,
  IncidentCategory,
  IncidentPriority,
  IncidentStatus,
  LogEntry,
  MilestoneStatus,
  Project,
  SafetyCheckItem,
  SidebarTab,
  ToastMessage,
  UserRole,
  UserSession,
  WorkFront,
  WorkspaceSection,
} from './types/construction';

const STORAGE_KEY = 'constructora_pro_state_v1';
const SESSION_KEY = 'constructora_pro_session_v1';

interface PersistedState {
  projects: Project[];
  fronts: WorkFront[];
  crew: CrewMember[];
  incidents: Incident[];
  budget: BudgetItem[];
  logs: LogEntry[];
  checklist: SafetyCheckItem[];
  activeProjectId: string;
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      const normalizedCrew = (parsed.crew ?? INITIAL_CREW).map((member, index) => {
        const seedMatch = INITIAL_CREW.find((s) => s.id === member.id);
        return {
          ...member,
          employeeCode:
            member.employeeCode ??
            seedMatch?.employeeCode ??
            `TRB-${String(index + 10).padStart(3, '0')}`,
          whatsapp: member.whatsapp ?? seedMatch?.whatsapp ?? '+52 55 0000 0000',
          nss: member.nss ?? seedMatch?.nss ?? 'Por asignar',
          hireDate: member.hireDate ?? seedMatch?.hireDate ?? '15 Ene 2026',
          emergencyContact:
            member.emergencyContact ?? seedMatch?.emergencyContact ?? 'Pendiente de registro',
          certifications:
            member.certifications ?? seedMatch?.certifications ?? 'Inducción de seguridad',
          notes: member.notes ?? seedMatch?.notes,
        };
      });
      return {
        ...parsed,
        crew: normalizedCrew,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    projects: INITIAL_PROJECTS,
    fronts: INITIAL_FRONTS,
    crew: INITIAL_CREW,
    incidents: INITIAL_INCIDENTS,
    budget: INITIAL_BUDGET,
    logs: INITIAL_LOGS,
    checklist: INITIAL_CHECKLIST,
    activeProjectId: INITIAL_PROJECTS[0].id,
  };
}

function loadSavedSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw) as UserSession;
  } catch {
    // Ignore
  }
  return null;
}

export default function App() {
  const [session, setSession] = useState<UserSession | null>(() => loadSavedSession());
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('mapa');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('resumen');
  const [selectedMapTarget, setSelectedMapTarget] = useState<SelectedMapTarget>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Map pick mode & Report Modal
  const [pickMode, setPickMode] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportModalMode, setReportModalMode] = useState<ReportModalMode>('incidencia');
  const [reportModalCategory, setReportModalCategory] =
    useState<IncidentCategory>('Mantenimiento');
  const [pickedCoords, setPickedCoords] = useState<[number, number] | null>(null);
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false);

  // Confirm modals
  const [crewToDelete, setCrewToDelete] = useState<CrewMember | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Persist operational state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Apply role theme attribute on root document
  useEffect(() => {
    if (session?.role) {
      document.documentElement.setAttribute('data-role', session.role);
    } else {
      document.documentElement.removeAttribute('data-role');
    }
  }, [session?.role]);

  const addToast = useCallback(
    (message: string, variant: ToastMessage['variant'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleLogin = (newSession: UserSession) => {
    setSession(newSession);
    if (newSession.remember) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
    addToast(`Bienvenido, ${newSession.name}`, 'success');
  };

  const handleLogout = () => {
    setSession(null);
    localStorage.removeItem(SESSION_KEY);
    setSelectedMapTarget(null);
  };

  const handleRoleSwitch = (nextRole: UserRole) => {
    if (!session) return;
    const updated = { ...session, role: nextRole };
    setSession(updated);
    if (updated.remember) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
    }
    const label =
      nextRole === 'obra'
        ? 'Dirección de Obra'
        : nextRole === 'mantenimiento'
          ? 'Mantenimiento'
          : 'Cliente / Residente';
    addToast(`Vista cambiada a ${label}`, 'info');
  };

  const activeProject = useMemo(
    () =>
      state.projects.find((p) => p.id === state.activeProjectId) ?? state.projects[0],
    [state.projects, state.activeProjectId]
  );

  const projectFronts = useMemo(
    () => state.fronts.filter((f) => f.projectId === activeProject.id),
    [state.fronts, activeProject.id]
  );

  const projectCrew = useMemo(
    () => state.crew.filter((c) => c.projectId === activeProject.id),
    [state.crew, activeProject.id]
  );

  const projectIncidents = useMemo(
    () => state.incidents.filter((i) => i.projectId === activeProject.id),
    [state.incidents, activeProject.id]
  );

  const projectBudget = useMemo(
    () => state.budget.filter((b) => b.projectId === activeProject.id),
    [state.budget, activeProject.id]
  );

  const projectLogs = useMemo(
    () => state.logs.filter((l) => l.projectId === activeProject.id),
    [state.logs, activeProject.id]
  );

  const projectChecklist = useMemo(
    () => state.checklist.filter((c) => c.projectId === activeProject.id),
    [state.checklist, activeProject.id]
  );

  // Handlers
  const handleUpdateFrontProgress = (frontId: string, progress: number) => {
    setState((prev) => ({
      ...prev,
      fronts: prev.fronts.map((f) =>
        f.id === frontId
          ? {
              ...f,
              progress,
              status: progress >= 75 ? 'Óptimo' : progress >= 45 ? 'Atención' : 'Retraso',
              updatedAt: 'Ahora',
            }
          : f
      ),
    }));
  };

  const handleUpdateIncidentStatus = (incidentId: string, status: IncidentStatus) => {
    setState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((inc) =>
        inc.id === incidentId ? { ...inc, status } : inc
      ),
    }));
    addToast(`Incidencia actualizada a "${status}"`, 'success');
  };

  const handleCycleMilestoneStatus = (milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((proj) => {
        if (proj.id !== activeProject.id) return proj;
        return {
          ...proj,
          milestones: proj.milestones.map((ms) => {
            if (ms.id !== milestoneId) return ms;
            const next: MilestoneStatus =
              ms.status === 'pendiente'
                ? 'en_curso'
                : ms.status === 'en_curso'
                  ? 'completado'
                  : 'pendiente';
            return { ...ms, status: next };
          }),
        };
      }),
    }));
    addToast('Estado del hito actualizado', 'success');
  };

  const handleAddCrewMember = (member: Omit<CrewMember, 'id' | 'lat' | 'lng'>) => {
    const front = state.fronts.find((f) => f.id === member.assignedFrontId);
    const proj = state.projects.find((p) => p.id === member.projectId) ?? activeProject;
    const baseLat = front?.lat ?? proj.center[0];
    const baseLng = front?.lng ?? proj.center[1];
    const offsetLat = (Math.random() - 0.5) * 0.0008;
    const offsetLng = (Math.random() - 0.5) * 0.0008;

    const created: CrewMember = {
      ...member,
      id: `cr-${Date.now()}`,
      lat: Number((baseLat + offsetLat).toFixed(5)),
      lng: Number((baseLng + offsetLng).toFixed(5)),
    };

    setState((prev) => ({
      ...prev,
      crew: [created, ...prev.crew],
    }));
    addToast(`${created.name} incorporado al directorio`, 'success');
  };

  const handleUpdateCrewMember = (updatedMember: CrewMember) => {
    setState((prev) => ({
      ...prev,
      crew: prev.crew.map((c) => (c.id === updatedMember.id ? updatedMember : c)),
    }));
    addToast(`Ficha de ${updatedMember.name} actualizada`, 'success');
  };

  const handleCycleCrewStatus = (crewId: string) => {
    setState((prev) => ({
      ...prev,
      crew: prev.crew.map((member) => {
        if (member.id !== crewId) return member;
        const next: CrewStatus =
          member.status === 'En sitio'
            ? 'En ruta'
            : member.status === 'En ruta'
              ? 'Descanso'
              : 'En sitio';
        return { ...member, status: next };
      }),
    }));
  };

  const handleConfirmDeleteCrew = () => {
    if (!crewToDelete) return;
    setState((prev) => ({
      ...prev,
      crew: prev.crew.filter((c) => c.id !== crewToDelete.id),
    }));
    addToast(`${crewToDelete.name} dado de baja del proyecto`, 'warn');
    setCrewToDelete(null);
  };

  const handleToggleChecklist = (itemId: string) => {
    setState((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) =>
        item.id === itemId
          ? {
              ...item,
              checked: !item.checked,
              verifiedBy: !item.checked ? session?.name : undefined,
            }
          : item
      ),
    }));
  };

  const handleAddChecklistItem = (label: string, area: string) => {
    const item: SafetyCheckItem = {
      id: `chk-${Date.now()}`,
      projectId: activeProject.id,
      label,
      area,
      checked: false,
    };
    setState((prev) => ({
      ...prev,
      checklist: [...prev.checklist, item],
    }));
    addToast('Punto de inspección EHS agregado', 'success');
  };

  const handleDeleteChecklistItem = (itemId: string) => {
    setState((prev) => ({
      ...prev,
      checklist: prev.checklist.filter((c) => c.id !== itemId),
    }));
    addToast('Punto de inspección eliminado', 'info');
  };

  const handleAddLog = (entry: Omit<LogEntry, 'id' | 'folio' | 'date'>) => {
    const nextFolio = `BIT-${String(state.logs.length + 90).padStart(3, '0')}`;
    const now = new Date();
    const formattedDate = `${now.toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })} · ${now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}`;

    const newEntry: LogEntry = {
      ...entry,
      id: `log-${Date.now()}`,
      folio: nextFolio,
      date: formattedDate,
    };
    setState((prev) => ({
      ...prev,
      logs: [newEntry, ...prev.logs],
    }));
    addToast(`Asiento ${nextFolio} guardado en bitácora`, 'success');
  };

  const handleAddBudgetExecution = (itemId: string, deltaAmount: number) => {
    setState((prev) => ({
      ...prev,
      budget: prev.budget.map((b) =>
        b.id === itemId ? { ...b, executed: b.executed + deltaAmount } : b
      ),
    }));
    addToast('Estimación aplicada al presupuesto ejercido', 'success');
  };

  const handleAddBudgetItem = (item: Omit<BudgetItem, 'id'>) => {
    const created: BudgetItem = {
      ...item,
      id: `bd-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      budget: [...prev.budget, created],
    }));
    addToast(`Partida ${created.code} registrada`, 'success');
  };

  const handleReassignIncident = (incidentId: string, assignedTo: string) => {
    setState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((inc) =>
        inc.id === incidentId ? { ...inc, assignedTo } : inc
      ),
    }));
    addToast(`Ticket reasignado a ${assignedTo}`, 'info');
  };

  const handleCreateProject = (data: {
    code: string;
    name: string;
    location: string;
    client: string;
    director: string;
    deliveryDate: string;
  }) => {
    const id = `proj-${Date.now()}`;
    const lat = 19.42 + (Math.random() - 0.5) * 0.04;
    const lng = -99.16 + (Math.random() - 0.5) * 0.04;

    const newProject: Project = {
      id,
      code: data.code,
      name: data.name,
      location: data.location,
      client: data.client,
      director: data.director,
      startDate: new Date().toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      deliveryDate: data.deliveryDate,
      center: [Number(lat.toFixed(4)), Number(lng.toFixed(4))],
      zoom: 16,
      milestones: [
        {
          id: `ms-${Date.now()}-1`,
          name: 'Preliminares y trazo inicial',
          dueDate: '30 Ene 2027',
          status: 'en_curso',
          responsible: data.director,
          weight: 30,
        },
        {
          id: `ms-${Date.now()}-2`,
          name: 'Ejecución de obra / sistemas principales',
          dueDate: '15 Abr 2027',
          status: 'pendiente',
          responsible: data.director,
          weight: 45,
        },
        {
          id: `ms-${Date.now()}-3`,
          name: 'Pruebas finales y entrega',
          dueDate: data.deliveryDate,
          status: 'pendiente',
          responsible: data.director,
          weight: 25,
        },
      ],
    };

    const initialFront: WorkFront = {
      id: `fr-${Date.now()}`,
      projectId: id,
      code: 'FR-01',
      name: 'Frente Inicial de Arranque',
      phase: 'Trazo, nivelación e instalaciones provisionales',
      progress: 15,
      supervisor: data.director,
      crewCount: 6,
      lat: newProject.center[0],
      lng: newProject.center[1],
      status: 'Óptimo',
      updatedAt: 'Ahora',
    };

    const initialBudget: BudgetItem = {
      id: `bd-${Date.now()}`,
      projectId: id,
      code: '01-PRE',
      category: 'Preliminares y Arranque',
      description: 'Movilización, trazo, seguridad perimetral y oficinas de campo',
      budgeted: 3500000,
      executed: 450000,
      committed: 600000,
    };

    setState((prev) => ({
      ...prev,
      projects: [...prev.projects, newProject],
      fronts: [...prev.fronts, initialFront],
      budget: [...prev.budget, initialBudget],
      activeProjectId: id,
    }));
    setSelectedMapTarget(null);
    addToast(`Proyecto ${data.code} creado y seleccionado`, 'success');
  };

  const handleCreateFront = (data: {
    name: string;
    phase: string;
    supervisor: string;
    crewCount: number;
    lat: number;
    lng: number;
  }) => {
    const code = `FR-${projectFronts.length + 1}${Math.floor(Math.random() * 9)}`;
    const newFront: WorkFront = {
      id: `fr-${Date.now()}`,
      projectId: activeProject.id,
      code,
      name: data.name,
      phase: data.phase,
      progress: 10,
      supervisor: data.supervisor,
      crewCount: data.crewCount,
      lat: data.lat,
      lng: data.lng,
      status: 'Óptimo',
      updatedAt: 'Ahora',
    };
    setState((prev) => ({
      ...prev,
      fronts: [newFront, ...prev.fronts],
    }));
    setSelectedMapTarget({ type: 'front', id: newFront.id });
    setActiveSection('mapa');
    addToast(`Frente ${code} georreferenciado en mapa`, 'success');
  };

  const handleCreateIncident = (data: {
    title: string;
    category: IncidentCategory;
    priority: IncidentPriority;
    frontName: string;
    assignedTo: string;
    description: string;
    lat: number;
    lng: number;
  }) => {
    const code = `INC-${state.incidents.length + 106}`;
    const newIncident: Incident = {
      id: `inc-${Date.now()}`,
      projectId: activeProject.id,
      code,
      title: data.title,
      category: data.category,
      priority: data.priority,
      status: 'Abierta',
      frontName: data.frontName,
      assignedTo: data.assignedTo,
      reportedAt: 'Ahora',
      description: data.description,
      lat: data.lat,
      lng: data.lng,
    };
    setState((prev) => ({
      ...prev,
      incidents: [newIncident, ...prev.incidents],
    }));
    setSelectedMapTarget({ type: 'incident', id: newIncident.id });
    addToast(`Ticket ${code} registrado`, 'warn');
  };

  const downloadCSV = (filename: string, rows: string[][], toastMsg: string) => {
    const csvContent = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    addToast(toastMsg, 'success');
  };

  const handleExportCSV = () => {
    downloadCSV(
      `${activeProject.code.toLowerCase()}-frentes.csv`,
      [
        ['Proyecto', 'Clave', 'Frente', 'Fase', 'Avance (%)', 'Estado', 'Supervisor', 'Personal'],
        ...projectFronts.map((f) => [
          activeProject.name,
          f.code,
          f.name,
          f.phase,
          String(f.progress),
          f.status,
          f.supervisor,
          String(f.crewCount),
        ]),
      ],
      `Reporte CSV de ${activeProject.code} descargado`
    );
  };

  const handleExportBitacoraCSV = () => {
    downloadCSV(
      `${activeProject.code.toLowerCase()}-bitacora.csv`,
      [
        ['Folio', 'Fecha', 'Frente', 'Clima', 'Personal en sitio', 'Autor', 'Resumen'],
        ...projectLogs.map((l) => [
          l.folio,
          l.date,
          l.frontName,
          l.weather,
          String(l.workersOnSite),
          l.author,
          l.summary,
        ]),
      ],
      `Bitácora CSV de ${activeProject.code} descargada`
    );
  };

  const handleExportBudgetCSV = () => {
    downloadCSV(
      `${activeProject.code.toLowerCase()}-presupuesto.csv`,
      [
        ['Clave', 'Partida', 'Descripción', 'Autorizado', 'Comprometido', 'Ejercido', 'Avance %'],
        ...projectBudget.map((b) => [
          b.code,
          b.category,
          b.description,
          String(b.budgeted),
          String(b.committed),
          String(b.executed),
          b.budgeted > 0 ? String(Math.round((b.executed / b.budgeted) * 100)) : '0',
        ]),
      ],
      `Presupuesto CSV de ${activeProject.code} descargado`
    );
  };

  const handleExportIncidentsCSV = () => {
    downloadCSV(
      `${activeProject.code.toLowerCase()}-incidencias.csv`,
      [
        ['Folio', 'Título', 'Categoría', 'Prioridad', 'Estado', 'Frente', 'Responsable', 'Fecha'],
        ...projectIncidents.map((i) => [
          i.code,
          i.title,
          i.category,
          i.priority,
          i.status,
          i.frontName,
          i.assignedTo,
          i.reportedAt,
        ]),
      ],
      `Incidencias CSV de ${activeProject.code} descargadas`
    );
  };

  const handleResetDemoData = () => {
    const fresh: PersistedState = {
      projects: INITIAL_PROJECTS,
      fronts: INITIAL_FRONTS,
      crew: INITIAL_CREW,
      incidents: INITIAL_INCIDENTS,
      budget: INITIAL_BUDGET,
      logs: INITIAL_LOGS,
      checklist: INITIAL_CHECKLIST,
      activeProjectId: INITIAL_PROJECTS[0].id,
    };
    setState(fresh);
    setSelectedMapTarget(null);
    setResetConfirmOpen(false);
    addToast('Datos operativos restaurados a valores iniciales', 'info');
  };

  if (!session) {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <LoginScreen onLogin={handleLogin} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7fa]">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <TopBar
        session={session}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onOpenReportModal={() => {
          setPickedCoords(null);
          setReportModalMode('incidencia');
          setReportModalOpen(true);
        }}
        onResetDemoData={() => setResetConfirmOpen(true)}
        onLogout={handleLogout}
      />

      {/* Workspace Control Strip (Role Switcher + Project Selector + Export) */}
      <div className="border-b border-slate-200 bg-white/80 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="project-select" className="text-xs font-semibold text-slate-500">
            Proyecto activo
          </label>
          <select
            id="project-select"
            value={activeProject.id}
            onChange={(e) => {
              setState((prev) => ({ ...prev, activeProjectId: e.target.value }));
              setSelectedMapTarget(null);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 outline-none focus:border-slate-900 cursor-pointer"
          >
            {state.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setNewProjectModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Proyecto</span>
          </button>
          <span className="hidden md:inline text-xs text-slate-500">
            {activeProject.location}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            role="group"
            aria-label="Cambiar rol operativo"
          >
            {(
              [
                { id: 'obra', label: 'Obra' },
                { id: 'mantenimiento', label: 'Mantenimiento' },
                { id: 'residente', label: 'Residente' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleRoleSwitch(r.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  session.role === r.id
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {activeSection === 'mapa' ? (
        <main className="flex-1 flex flex-col lg:flex-row min-h-0">
          <SidebarPanel
            project={activeProject}
            fronts={projectFronts}
            crew={projectCrew}
            incidents={projectIncidents}
            budget={projectBudget}
            checklist={projectChecklist}
            activeTab={sidebarTab}
            onChangeTab={setSidebarTab}
            onSelectMapTarget={(target) => setSelectedMapTarget(target)}
            onCycleMilestoneStatus={handleCycleMilestoneStatus}
            onAddCrewMember={handleAddCrewMember}
            onCycleCrewStatus={handleCycleCrewStatus}
            onRequestDeleteCrew={(member) => setCrewToDelete(member)}
            onUpdateIncidentStatus={handleUpdateIncidentStatus}
            onToggleChecklist={handleToggleChecklist}
            onAddChecklistItem={handleAddChecklistItem}
            onDeleteChecklistItem={handleDeleteChecklistItem}
            onOpenSafetyReport={() => {
              setPickedCoords(null);
              setReportModalMode('incidencia');
              setReportModalCategory('Seguridad');
              setReportModalOpen(true);
            }}
            onOpenFullDirectory={() => setActiveSection('personal')}
          />
          <section className="flex-1 min-h-[500px] flex flex-col">
            <SiteMap
              project={activeProject}
              fronts={projectFronts}
              incidents={projectIncidents}
              crew={projectCrew}
              selectedTarget={selectedMapTarget}
              onSelectTarget={setSelectedMapTarget}
              onUpdateFrontProgress={handleUpdateFrontProgress}
              onUpdateIncidentStatus={handleUpdateIncidentStatus}
              pickMode={pickMode}
              onTogglePickMode={() => setPickMode((v) => !v)}
              onMapPickLocation={(lat, lng) => {
                setPickMode(false);
                setPickedCoords([lat, lng]);
                setReportModalMode('frente');
                setReportModalOpen(true);
              }}
            />
          </section>
        </main>
      ) : activeSection === 'personal' ? (
        <main className="flex-1 overflow-y-auto">
          <WorkersDirectoryView
            activeProject={activeProject}
            projects={state.projects}
            fronts={state.fronts}
            crew={state.crew}
            onAddCrewMember={handleAddCrewMember}
            onUpdateCrewMember={handleUpdateCrewMember}
            onCycleCrewStatus={handleCycleCrewStatus}
            onRequestDeleteCrew={(member) => setCrewToDelete(member)}
            onLocateOnMap={(member) => {
              setState((prev) => ({ ...prev, activeProjectId: member.projectId }));
              setActiveSection('mapa');
              setSelectedMapTarget({ type: 'crew', id: member.id });
            }}
            onNotify={addToast}
          />
        </main>
      ) : activeSection === 'bitacora' ? (
        <main className="flex-1 overflow-y-auto">
          <BitacoraView
            project={activeProject}
            fronts={projectFronts}
            logs={projectLogs}
            session={session}
            onAddLog={handleAddLog}
            onExportCSV={handleExportBitacoraCSV}
          />
        </main>
      ) : activeSection === 'presupuesto' ? (
        <main className="flex-1 overflow-y-auto">
          <PresupuestoView
            project={activeProject}
            budget={projectBudget}
            onAddExecution={handleAddBudgetExecution}
            onAddBudgetItem={handleAddBudgetItem}
            onExportCSV={handleExportBudgetCSV}
          />
        </main>
      ) : (
        <main className="flex-1 overflow-y-auto">
          <IncidenciasView
            project={activeProject}
            incidents={projectIncidents}
            crew={projectCrew}
            onUpdateStatus={handleUpdateIncidentStatus}
            onReassignIncident={handleReassignIncident}
            onLocateOnMap={(incidentId) => {
              setActiveSection('mapa');
              setSelectedMapTarget({ type: 'incident', id: incidentId });
            }}
            onOpenNewIncident={() => {
              setPickedCoords(null);
              setReportModalMode('incidencia');
              setReportModalCategory(
                session.role === 'mantenimiento' ? 'Mantenimiento' : 'Obra'
              );
              setReportModalOpen(true);
            }}
            onExportCSV={handleExportIncidentsCSV}
          />
        </main>
      )}

      {/* Modals */}
      <ReportModal
        open={reportModalOpen}
        initialMode={reportModalMode}
        initialCategory={reportModalCategory}
        initialCoords={pickedCoords}
        project={activeProject}
        fronts={projectFronts}
        crew={projectCrew}
        session={session}
        onClose={() => setReportModalOpen(false)}
        onCreateFront={handleCreateFront}
        onCreateIncident={handleCreateIncident}
        onCreateLog={handleAddLog}
      />

      <NewProjectModal
        open={newProjectModalOpen}
        onClose={() => setNewProjectModalOpen(false)}
        onCreateProject={handleCreateProject}
      />

      <ConfirmModal
        open={Boolean(crewToDelete)}
        title="Dar de baja al colaborador"
        description={
          crewToDelete
            ? `¿Confirmas retirar a ${crewToDelete.name} (${crewToDelete.roleTitle}) de la cuadrilla asignada a ${activeProject.name}?`
            : ''
        }
        confirmLabel="Dar de baja"
        destructive
        onConfirm={handleConfirmDeleteCrew}
        onCancel={() => setCrewToDelete(null)}
      />

      <ConfirmModal
        open={resetConfirmOpen}
        title="Restaurar datos iniciales"
        description="Se restablecerán los frentes, cuadrillas, incidencias, bitácora y presupuestos de demostración a su estado original."
        confirmLabel="Restaurar"
        onConfirm={handleResetDemoData}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
