export type UserRole = 'obra' | 'mantenimiento' | 'residente';

export type WorkspaceSection = 'mapa' | 'personal' | 'bitacora' | 'presupuesto' | 'incidencias';

export type SidebarTab = 'resumen' | 'personal' | 'incidencias' | 'checklist';

export type MilestoneStatus = 'completado' | 'en_curso' | 'pendiente';

export type CrewSpecialty = 'Estructura' | 'Instalaciones' | 'Mantenimiento' | 'Seguridad' | 'Acabados';

export type CrewStatus = 'En sitio' | 'En ruta' | 'Descanso';

export type IncidentPriority = 'Crítica' | 'Alta' | 'Media' | 'Baja';

export type IncidentStatus = 'Abierta' | 'En atención' | 'Resuelta';

export type IncidentCategory = 'Obra' | 'Mantenimiento' | 'Seguridad';

export interface UserSession {
  name: string;
  email: string;
  role: UserRole;
  remember: boolean;
}

export interface Milestone {
  id: string;
  name: string;
  dueDate: string;
  status: MilestoneStatus;
  responsible: string;
  weight: number;
}

export interface WorkFront {
  id: string;
  projectId: string;
  code: string;
  name: string;
  phase: string;
  progress: number;
  supervisor: string;
  crewCount: number;
  lat: number;
  lng: number;
  status: 'Óptimo' | 'Atención' | 'Retraso';
  updatedAt: string;
}

export interface CrewMember {
  id: string;
  projectId: string;
  employeeCode: string;
  name: string;
  roleTitle: string;
  specialty: CrewSpecialty;
  shift: 'Matutino' | 'Vespertino' | 'Nocturno';
  assignedFrontId: string;
  status: CrewStatus;
  radioChannel: string;
  whatsapp: string;
  nss: string;
  hireDate: string;
  emergencyContact: string;
  certifications: string;
  notes?: string;
  lat: number;
  lng: number;
}

export interface Incident {
  id: string;
  projectId: string;
  code: string;
  title: string;
  category: IncidentCategory;
  priority: IncidentPriority;
  status: IncidentStatus;
  frontName: string;
  assignedTo: string;
  reportedAt: string;
  description: string;
  lat: number;
  lng: number;
}

export interface BudgetItem {
  id: string;
  projectId: string;
  code: string;
  category: string;
  description: string;
  budgeted: number;
  executed: number;
  committed: number;
}

export interface LogEntry {
  id: string;
  projectId: string;
  folio: string;
  date: string;
  author: string;
  role: UserRole;
  weather: 'Despejado' | 'Nublado' | 'Lluvia ligera' | 'Viento fuerte';
  frontName: string;
  summary: string;
  workersOnSite: number;
}

export interface SafetyCheckItem {
  id: string;
  projectId: string;
  label: string;
  area: string;
  checked: boolean;
  verifiedBy?: string;
}

export interface Project {
  id: string;
  code: string;
  name: string;
  location: string;
  client: string;
  director: string;
  startDate: string;
  deliveryDate: string;
  center: [number, number];
  zoom: number;
  milestones: Milestone[];
}

export interface ToastMessage {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'warn' | 'info';
}

export interface WeeklyTrendPoint {
  week: string;
  progressPct: number;
  budgetPct: number;
}

