import { FormEvent, useState } from 'react';
import { Building2, Eye, EyeOff, HardHat, Loader2, ShieldCheck, Wrench } from 'lucide-react';
import { UserRole, UserSession } from '../types/construction';

interface LoginScreenProps {
  onLogin: (session: UserSession) => void;
}

const ROLE_PRESETS: Record<
  UserRole,
  { label: string; subtitle: string; name: string; email: string; code: string }
> = {
  obra: {
    label: 'Dirección de Obra',
    subtitle: 'Control de frentes, avance físico y cuadrillas',
    name: 'Ing. Alejandro Mendoza',
    email: 'direccion@constructorapro.mx',
    code: 'OBRA-2026',
  },
  mantenimiento: {
    label: 'Mantenimiento',
    subtitle: 'Atención a tickets técnicos e instalaciones',
    name: 'Ing. Diego Luna',
    email: 'mantenimiento@constructorapro.mx',
    code: 'MANT-2026',
  },
  residente: {
    label: 'Cliente / Residente',
    subtitle: 'Supervisión de hitos, presupuesto y bitácora',
    name: 'Arq. Sofía Navarro',
    email: 'residente@constructorapro.mx',
    code: 'RESI-2026',
  },
};

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [role, setRole] = useState<UserRole>('obra');
  const [email, setEmail] = useState(ROLE_PRESETS.obra.email);
  const [password, setPassword] = useState('••••••••');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSelectRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setEmail(ROLE_PRESETS[nextRole].email);
    setPassword('constructora2026');
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Ingresa un correo corporativo válido.');
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }
    if (password.trim().length < 4) {
      setError('La contraseña debe tener al menos 4 caracteres.');
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }

    setError('');
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      onLogin({
        name: ROLE_PRESETS[role].name,
        email: trimmedEmail,
        role,
        remember,
      });
    }, 320);
  };

  return (
    <div className="min-h-screen w-full bg-[#f5f7fa] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[980px] grid grid-cols-1 lg:grid-cols-2 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-lg items-stretch">
        {/* Brand Column */}
        <div className="bg-[#0b1f3a] text-slate-100 p-8 sm:p-11 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center">
                <Building2 className="h-5 w-5 text-white" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                Constructora Pro
              </span>
            </div>

            <h1 className="mt-8 text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight text-balance">
              Control integral de obra civil y mantenimiento técnico en campo.
            </h1>
            <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-slate-300 max-w-md">
              Coordina frentes de trabajo georreferenciados, asignación de cuadrillas, presupuesto por partida y bitácora diaria desde una sola consola operativa.
            </p>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 space-y-3 text-xs sm:text-sm text-slate-300">
            <div className="flex items-center justify-between">
              <span>Seguimiento de frentes en mapa</span>
              <span className="font-mono text-slate-400">Leaflet GIS</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Control presupuestal y bitácora</span>
              <span className="font-mono text-slate-400">Exportación CSV</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Seguridad industrial y tickets</span>
              <span className="font-mono text-slate-400">Multi-rol</span>
            </div>
          </div>
        </div>

        {/* Form Column */}
        <div className="p-8 sm:p-11 flex flex-col justify-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Acceso al panel operativo
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Selecciona tu perfil operativo o ingresa con tus credenciales de obra.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Perfil de acceso">
            {(
              [
                { id: 'obra', label: 'Obra', icon: HardHat },
                { id: 'mantenimiento', label: 'Mantenimiento', icon: Wrench },
                { id: 'residente', label: 'Residente', icon: ShieldCheck },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = role === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectRole(item.id)}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border px-2 py-3 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{ROLE_PRESETS[role].label}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{ROLE_PRESETS[role].subtitle}</span>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Correo corporativo
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@constructorapro.mx"
                className={`w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-slate-900 ${
                  shake ? 'animate-shake border-red-500' : ''
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Contraseña de acceso
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  className={`w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none transition-colors focus:border-slate-900 ${
                    shake ? 'animate-shake border-red-500' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <label className="flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-slate-900"
              />
              <span>Mantener sesión activa en este equipo</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#0b1f3a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14325c] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Validando acceso...</span>
                </>
              ) : (
                <span>Ingresar al panel</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
