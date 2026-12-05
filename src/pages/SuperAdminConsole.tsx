import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Building2, CalendarPlus, LogOut, Palette, ShieldCheck, Truck } from 'lucide-react';
import { BrandLogo } from '../components/fleet/BrandLogo';
import { BrandingSettingsView } from '../components/fleet/BrandingSettingsView';
import { daysUntil, formatShortDate } from '../lib/formatters';
import { useFleetStore } from '../store/useFleetStore';
import type { TenantStatus } from '../types/fleet';

const TENANT_STATUS_LABEL: Record<TenantStatus, { label: string; cls: string }> = {
  TRIAL: { label: 'Prueba 14 días', cls: 'text-sky-700 bg-sky-50 border-sky-200' },
  ACTIVE: { label: 'Activo', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  SUSPENDED: { label: 'Suspendido', cls: 'text-red-700 bg-red-50 border-red-200' },
  EXPIRED: { label: 'Trial Expirado', cls: 'text-amber-700 bg-amber-50 border-amber-200' },
};

interface SuperAdminConsoleProps {
  initialTab?: 'tenants' | 'branding';
}

export const SuperAdminConsole: React.FC<SuperAdminConsoleProps> = ({ initialTab = 'tenants' }) => {
  const { user, platformTenants, logout, updateTenantGovernance } = useFleetStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTab] = useState<'tenants' | 'branding'>(initialTab);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (location.pathname === '/settings/branding') {
      setTab('branding');
    } else {
      setTab(initialTab);
    }
  }, [location.pathname, initialTab]);

  const switchTab = (next: 'tenants' | 'branding') => {
    setTab(next);
    if (next === 'branding') {
      if (location.pathname !== '/settings/branding') navigate('/settings/branding');
    } else if (location.pathname !== '/super-admin') {
      navigate('/super-admin');
    }
  };

  const handleAction = async (tenantId: string, patch: { status?: TenantStatus; extendTrialDays?: number }) => {
    setBusyId(tenantId);
    try {
      await updateTenantGovernance(tenantId, patch);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-6">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
            <Truck className="w-4 h-4 text-white" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight">FleetCore OS</span>
        </div>

        <nav className="flex items-center gap-2 text-sm font-medium">
          <button
            type="button"
            onClick={() => switchTab('tenants')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              tab === 'tenants' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Empresas y Trial</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('branding')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              tab === 'branding' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Marca Blanca</span>
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs text-slate-500 hidden sm:inline">{user?.name}</span>
          <button
            type="button"
            onClick={logout}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {tab === 'branding' ? (
          <BrandingSettingsView />
        ) : (
          <>
            <div className="grid sm:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-medium text-slate-500">Empresas (Tenants)</div>
                <div className="font-mono-tabular text-2xl font-bold text-slate-900 mt-1">{platformTenants.length}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-medium text-slate-500">En Prueba (Trial 14d)</div>
                <div className="font-mono-tabular text-2xl font-bold text-sky-700 mt-1">
                  {platformTenants.filter((t) => t.status === 'TRIAL').length}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-medium text-slate-500">Suscripciones Activas</div>
                <div className="font-mono-tabular text-2xl font-bold text-emerald-700 mt-1">
                  {platformTenants.filter((t) => t.status === 'ACTIVE').length}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-medium text-slate-500">Vehículos Totales</div>
                <div className="font-mono-tabular text-2xl font-bold text-slate-900 mt-1">
                  {platformTenants.reduce((s, t) => s + t.vehiclesCount, 0)}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-slate-600" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Directorio de Empresas y Control de Trial
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="text-left py-3 px-4">Empresa / Marca</th>
                      <th className="text-left py-3 px-4">Plan & Colores</th>
                      <th className="text-right py-3 px-4">Flota / Usuarios</th>
                      <th className="text-left py-3 px-4">Estado & Trial</th>
                      <th className="text-right py-3 px-4">Acciones de Gobernanza</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {platformTenants.map((t) => {
                      const st = TENANT_STATUS_LABEL[t.status];
                      const remaining = daysUntil(t.trialEndsAt);
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <BrandLogo logoUrl={t.logoUrl} brandName={t.brandName} size="sm" />
                              <div>
                                <div className="font-semibold text-slate-900">{t.brandName}</div>
                                <div className="text-xs text-slate-500 font-mono-tabular">
                                  {t.slug} · {t.contactEmail}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="uppercase text-xs font-semibold text-slate-700">{t.plan}</div>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span
                                className="w-3.5 h-3.5 rounded border border-slate-200"
                                style={{ backgroundColor: t.primaryColor }}
                                title={`Primario: ${t.primaryColor}`}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded border border-slate-200"
                                style={{ backgroundColor: t.secondaryColor }}
                                title={`Secundario: ${t.secondaryColor}`}
                              />
                              <span className="text-[11px] font-mono-tabular text-slate-500">{t.primaryColor}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-tabular text-slate-700">
                            {t.vehiclesCount} veh. · {t.usersCount} usr.
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded border ${st.cls}`}>
                              {st.label}
                            </span>
                            <div className="text-xs text-slate-500 mt-1">
                              {t.status === 'TRIAL'
                                ? `${Math.max(0, remaining)} días restantes (vence ${formatShortDate(t.trialEndsAt)})`
                                : `Vencimiento ref: ${formatShortDate(t.trialEndsAt)}`}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyId === t.id}
                                onClick={() => void handleAction(t.id, { status: 'TRIAL', extendTrialDays: 14 })}
                                className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md inline-flex items-center gap-1"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                                <span>+14d Trial</span>
                              </button>
                              {t.status !== 'ACTIVE' ? (
                                <button
                                  type="button"
                                  disabled={busyId === t.id}
                                  onClick={() => void handleAction(t.id, { status: 'ACTIVE' })}
                                  className="px-2.5 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-md inline-flex items-center gap-1"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  <span>Activar</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busyId === t.id}
                                  onClick={() => void handleAction(t.id, { status: 'SUSPENDED' })}
                                  className="px-2.5 py-1.5 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-md"
                                >
                                  Suspender
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
