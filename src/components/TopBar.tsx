import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, Plus, RotateCcw } from 'lucide-react';
import { UserSession, WorkspaceSection } from '../types/construction';

interface TopBarProps {
  session: UserSession;
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  onOpenReportModal: () => void;
  onResetDemoData: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: { id: WorkspaceSection; label: string }[] = [
  { id: 'mapa', label: 'Mapa de Frentes' },
  { id: 'personal', label: 'Personal' },
  { id: 'bitacora', label: 'Bitácora' },
  { id: 'presupuesto', label: 'Presupuesto' },
  { id: 'incidencias', label: 'Incidencias' },
];

const ROLE_LABELS = {
  obra: 'Dirección de Obra',
  mantenimiento: 'Mantenimiento',
  residente: 'Cliente / Residente',
};

export function TopBar({
  session,
  activeSection,
  onSelectSection,
  onOpenReportModal,
  onResetDemoData,
  onLogout,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initials = session.name
    .split(' ')
    .filter((w) => w.length > 2)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'CP';

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-slate-200 bg-white px-4 sm:px-6 flex items-center justify-between gap-8">
      {/* Zone 1: Single-line wordmark */}
      <button
        type="button"
        onClick={() => onSelectSection('mapa')}
        className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
      >
        Constructora Pro
      </button>

      {/* Zone 2: Concise single-line navigation links */}
      <nav className="hidden md:flex items-center gap-6" aria-label="Navegación principal">
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'text-slate-900 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--accent)]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Primary CTA + User menu */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenReportModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Nuevo Reporte</span>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="Menú de usuario"
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-1.5 pr-2.5 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white">
              {initials}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg z-50">
              <div className="px-3 py-2.5 border-b border-slate-100">
                <p className="text-sm font-semibold text-slate-900 truncate">{session.name}</p>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {ROLE_LABELS[session.role]} · {session.email}
                </p>
              </div>
              <div className="md:hidden py-1 border-b border-slate-100">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSection(item.id);
                      setMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors ${
                      activeSection === item.id
                        ? 'bg-slate-100 font-semibold text-slate-900'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onResetDemoData();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4 text-slate-500" />
                  <span>Restaurar datos iniciales</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
