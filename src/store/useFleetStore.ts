import { create } from 'zustand';
import type {
  DashboardKPIs,
  FuelLog,
  MaintenancePlanWithStatus,
  MaintenanceRecord,
  SafeUser,
  Tenant,
  TenantStatus,
  Vehicle,
  WorkOrder,
} from '../types/fleet';

export interface TenantWithCounts extends Tenant {
  vehiclesCount: number;
  usersCount: number;
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

interface FleetState {
  accessToken: string | null;
  user: SafeUser | null;
  tenant: Tenant | null;
  authError: string | null;
  loadingAuth: boolean;

  vehicles: Vehicle[];
  maintenancePlans: MaintenancePlanWithStatus[];
  maintenanceRecords: MaintenanceRecord[];
  workOrders: WorkOrder[];
  fuelLogs: FuelLog[];
  teamUsers: SafeUser[];
  dashboard: DashboardKPIs | null;
  platformTenants: TenantWithCounts[];
  loadingData: boolean;

  login: (email: string, password: string) => Promise<boolean>;
  onboardTrial: (payload: {
    brandName: string;
    slug: string;
    adminName: string;
    contactEmail: string;
    adminPassword: string;
    plan: 'starter' | 'pro' | 'enterprise';
  }) => Promise<boolean>;
  logout: () => void;
  clearAuthError: () => void;

  apiRequest: <T>(path: string, init?: RequestInit) => Promise<T>;
  refreshWorkspaceData: () => Promise<void>;
  refreshPlatformTenants: () => Promise<void>;
  updateTenantGovernance: (
    tenantId: string,
    patch: { status?: TenantStatus; extendTrialDays?: number; plan?: string },
  ) => Promise<void>;
  setTenant: (tenant: Tenant | null) => void;
  updateTenantBranding: (payload: {
    targetTenantId?: string;
    brandName?: string;
    primaryColor?: string;
    secondaryColor?: string;
    customDomain?: string | null;
    logoDataUrl?: string;
    faviconDataUrl?: string;
    removeLogo?: boolean;
    removeFavicon?: boolean;
  }) => Promise<Tenant>;
}

export const useFleetStore = create<FleetState>((set, get) => ({
  accessToken: null,
  user: null,
  tenant: null,
  authError: null,
  loadingAuth: false,

  vehicles: [],
  maintenancePlans: [],
  maintenanceRecords: [],
  workOrders: [],
  fuelLogs: [],
  teamUsers: [],
  dashboard: null,
  platformTenants: [],
  loadingData: false,

  clearAuthError: () => set({ authError: null }),

  apiRequest: async <T,>(path: string, init?: RequestInit): Promise<T> => {
    const token = get().accessToken;
    const headers = new Headers(init?.headers || {});
    if (!headers.has('Content-Type') && init?.body && !(init.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const res = await fetch(path, { ...init, headers });
    const json = (await res.json().catch(() => ({}))) as ApiEnvelope<T>;
    if (!res.ok || !json.success) {
      throw new Error(json.message || `Error HTTP ${res.status}`);
    }
    return json.data as T;
  },

  login: async (email, password) => {
    set({ loadingAuth: true, authError: null });
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as ApiEnvelope<{ accessToken: string; user: SafeUser; tenant: Tenant | null }>;
      if (!res.ok || !json.success || !json.data) {
        set({ loadingAuth: false, authError: json.message || 'No se pudo iniciar sesión.' });
        return false;
      }

      set({
        accessToken: json.data.accessToken,
        user: json.data.user,
        tenant: json.data.tenant,
        loadingAuth: false,
        authError: null,
      });

      if (json.data.user.role === 'super_admin') {
        await get().refreshPlatformTenants();
      } else {
        await get().refreshWorkspaceData();
      }
      return true;
    } catch (err) {
      set({
        loadingAuth: false,
        authError: err instanceof Error ? err.message : 'Error de red al autenticar.',
      });
      return false;
    }
  },

  onboardTrial: async (payload) => {
    set({ loadingAuth: true, authError: null });
    try {
      const res = await fetch('/api/auth/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiEnvelope<{ accessToken: string; user: SafeUser; tenant: Tenant }>;
      if (!res.ok || !json.success || !json.data) {
        set({ loadingAuth: false, authError: json.message || 'No se pudo crear la empresa.' });
        return false;
      }

      set({
        accessToken: json.data.accessToken,
        user: json.data.user,
        tenant: json.data.tenant,
        loadingAuth: false,
        authError: null,
      });
      await get().refreshWorkspaceData();
      return true;
    } catch (err) {
      set({
        loadingAuth: false,
        authError: err instanceof Error ? err.message : 'Error creando cuenta.',
      });
      return false;
    }
  },

  logout: () => {
    set({
      accessToken: null,
      user: null,
      tenant: null,
      authError: null,
      vehicles: [],
      maintenancePlans: [],
      maintenanceRecords: [],
      workOrders: [],
      fuelLogs: [],
      teamUsers: [],
      dashboard: null,
      platformTenants: [],
    });
  },

  refreshWorkspaceData: async () => {
    const { user, apiRequest } = get();
    if (!user || user.role === 'super_admin') return;
    set({ loadingData: true });
    try {
      const requests: Array<Promise<void>> = [
        apiRequest<Vehicle[]>('/api/vehicles').then((vehicles) => set({ vehicles })),
        apiRequest<MaintenancePlanWithStatus[]>('/api/maintenance/plans').then((maintenancePlans) =>
          set({ maintenancePlans }),
        ),
        apiRequest<WorkOrder[]>('/api/work-orders').then((workOrders) => set({ workOrders })),
        apiRequest<FuelLog[]>('/api/fuel').then((fuelLogs) => set({ fuelLogs })),
      ];

      if (user.role === 'tenant_admin' || user.role === 'mechanic') {
        requests.push(
          apiRequest<DashboardKPIs>('/api/dashboard').then((dashboard) => set({ dashboard })),
          apiRequest<MaintenanceRecord[]>('/api/maintenance/records').then((maintenanceRecords) =>
            set({ maintenanceRecords }),
          ),
          apiRequest<SafeUser[]>('/api/users').then((teamUsers) => set({ teamUsers })),
        );
      }

      await Promise.all(requests);
    } finally {
      set({ loadingData: false });
    }
  },

  refreshPlatformTenants: async () => {
    const { user, apiRequest } = get();
    if (!user || user.role !== 'super_admin') return;
    set({ loadingData: true });
    try {
      const platformTenants = await apiRequest<TenantWithCounts[]>('/api/tenants');
      set({ platformTenants });
    } finally {
      set({ loadingData: false });
    }
  },

  updateTenantGovernance: async (tenantId, patch) => {
    await get().apiRequest(`/api/tenants/${tenantId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    await get().refreshPlatformTenants();
  },

  setTenant: (tenant) => set({ tenant }),

  updateTenantBranding: async (payload) => {
    const data = await get().apiRequest<{ tenant: Tenant; storageMode: string | null }>('/api/tenant/branding', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const currentUser = get().user;
    if (currentUser?.role === 'super_admin') {
      await get().refreshPlatformTenants();
      if (get().tenant?.id === data.tenant.id) {
        set({ tenant: data.tenant });
      }
    } else {
      set({ tenant: data.tenant });
    }
    return data.tenant;
  },
}));
