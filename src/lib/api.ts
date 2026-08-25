import { License, Activation, LicenseEvent, DashboardStats, LicenseType } from '../types/index.js';

const API_BASE = '/api/v1';

const defaultHeaders = {
  'Content-Type': 'application/json',
  'X-Requested-By': 'sspatch-dashboard',
};

export const api = {
  // Admin stats
  async getStats(): Promise<DashboardStats> {
    const res = await fetch(`${API_BASE}/admin/stats`, { headers: defaultHeaders });
    const data = await res.json();
    return data.stats;
  },

  // Licenses
  async getLicenses(search?: string, status?: string, type?: string): Promise<License[]> {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (status && status !== 'ALL') params.append('status', status);
    if (type && type !== 'ALL') params.append('type', type);

    const res = await fetch(`${API_BASE}/admin/licenses?${params.toString()}`, { headers: defaultHeaders });
    const data = await res.json();
    return data.licenses || [];
  },

  async getLicenseDetails(id: string): Promise<{ license: License; activations: Activation[]; events: LicenseEvent[] }> {
    const res = await fetch(`${API_BASE}/admin/licenses/${id}`, { headers: defaultHeaders });
    const data = await res.json();
    return data;
  },

  async createLicense(input: {
    customerName: string;
    customerEmail: string;
    licenseType: LicenseType;
    maxActivations: number;
    durationDays?: number | null;
    notes?: string;
    expiresAt?: string;
  }): Promise<{ license: License; rawKey: string }> {
    const res = await fetch(`${API_BASE}/admin/licenses`, {
      method: 'POST',
      headers: defaultHeaders,
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to create license');
    }
    return data;
  },

  async updateLicense(id: string, updates: Partial<License>): Promise<License> {
    const res = await fetch(`${API_BASE}/admin/licenses/${id}`, {
      method: 'PATCH',
      headers: defaultHeaders,
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    return data.license;
  },

  async revokeLicense(id: string, reason?: string): Promise<License> {
    const res = await fetch(`${API_BASE}/admin/licenses/${id}/revoke`, {
      method: 'POST',
      headers: defaultHeaders,
      body: JSON.stringify({ reason }),
    });
    const data = await res.json();
    return data.license;
  },

  async toggleSuspend(id: string, newStatus: 'ACTIVE' | 'SUSPENDED'): Promise<License> {
    const res = await fetch(`${API_BASE}/admin/licenses/${id}/suspend`, {
      method: 'POST',
      headers: defaultHeaders,
      body: JSON.stringify({ status: newStatus }),
    });
    const data = await res.json();
    return data.license;
  },

  async resetDevices(id: string): Promise<{ success: boolean; message: string; license: License }> {
    const res = await fetch(`${API_BASE}/admin/licenses/${id}/reset-device`, {
      method: 'POST',
      headers: defaultHeaders,
      body: JSON.stringify({}),
    });
    const data = await res.json();
    return data;
  },

  // Activations & Audit Events
  async getAllActivations(): Promise<Activation[]> {
    const res = await fetch(`${API_BASE}/admin/activations`, { headers: defaultHeaders });
    const data = await res.json();
    return data.activations || [];
  },

  async getAuditEvents(limit = 100): Promise<LicenseEvent[]> {
    const res = await fetch(`${API_BASE}/admin/events?limit=${limit}`, { headers: defaultHeaders });
    const data = await res.json();
    return data.events || [];
  },

  // Console Activation API
  async activateConsole(payload: {
    licenseKey: string;
    deviceId: string;
    deviceName?: string;
    pluginVersion?: string;
    grandMA3Version?: string;
  }) {
    const res = await fetch(`${API_BASE}/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async activateTrial(payload: {
    deviceId: string;
    deviceName?: string;
    pluginVersion?: string;
    grandMA3Version?: string;
  }) {
    const res = await fetch(`${API_BASE}/activate-trial`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async validateConsole(payload: { licenseToken: string; deviceId: string; pluginVersion?: string }) {
    const res = await fetch(`${API_BASE}/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async deactivateConsole(payload: { licenseToken?: string; licenseKey?: string; deviceId: string }) {
    const res = await fetch(`${API_BASE}/deactivate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  // Customer Portal
  async portalLookup(query: string) {
    const res = await fetch(`${API_BASE}/portal/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    return res.json();
  },

  async portalDeactivate(licenseId: string, deviceId: string) {
    const res = await fetch(`${API_BASE}/portal/deactivate-device`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseId, deviceId }),
    });
    return res.json();
  },
};
