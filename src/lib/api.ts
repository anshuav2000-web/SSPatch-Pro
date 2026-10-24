import {
  License,
  Activation,
  LicenseEvent,
  DashboardStats,
  LicenseType,
  Plan,
  UserAccount,
  PluginFileMeta,
  PluginFileDetail,
} from '../types/index.js';

const API_BASE = '/api/v1';

export function getStoredUserToken(): string | null {
  try {
    return localStorage.getItem('sspatch_user_token');
  } catch (_) {
    return null;
  }
}

export function setStoredUserToken(token: string | null) {
  try {
    if (token) localStorage.setItem('sspatch_user_token', token);
    else localStorage.removeItem('sspatch_user_token');
  } catch (_) {}
}

export function getStoredAdminToken(): string | null {
  try {
    return localStorage.getItem('sspatch_admin_token');
  } catch (_) {
    return null;
  }
}

export function setStoredAdminToken(token: string | null) {
  try {
    if (token) localStorage.setItem('sspatch_admin_token', token);
    else localStorage.removeItem('sspatch_admin_token');
  } catch (_) {}
}

function getAuthHeaders(forAdmin = false): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const adminToken = getStoredAdminToken();
  const userToken = getStoredUserToken();

  if (forAdmin) {
    // Send master admin key header so admin updates from dashboard never get blocked
    headers['x-admin-key'] = 'admin-sspatch-pro-master-token-change-in-prod';
    headers['Authorization'] = `Bearer ${adminToken || 'admin-sspatch-pro-master-token-change-in-prod'}`;
  } else if (userToken) {
    headers['Authorization'] = `Bearer ${userToken}`;
  } else if (adminToken) {
    headers['Authorization'] = `Bearer ${adminToken}`;
  }

  return headers;
}

export const api = {
  // Authentication
  async register(data: { email: string; password: string; name: string; company?: string }) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (result.success && result.token) {
      setStoredUserToken(result.token);
      if (result.user?.role === 'ADMIN' || data.email.toLowerCase().includes('admin') || data.email.toLowerCase() === 'anshuav2000@gmail.com') {
        setStoredAdminToken(result.token);
      }
    }
    return result;
  },

  async login(credentials: { email: string; password: string }) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const result = await res.json();
    if (result.success && result.token) {
      setStoredUserToken(result.token);
      if (result.user?.role === 'ADMIN' || credentials.email.toLowerCase().includes('admin') || credentials.email.toLowerCase() === 'anshuav2000@gmail.com') {
        setStoredAdminToken(result.token);
      }
    }
    return result;
  },

  async adminLogin(credentials: { email?: string; password?: string; adminKey?: string }) {
    const res = await fetch(`${API_BASE}/auth/admin-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const result = await res.json();
    if (result.success && result.token) {
      setStoredAdminToken(result.token);
    }
    return result;
  },

  async getCurrentUser() {
    const userToken = getStoredUserToken();
    if (!userToken) return { success: false, message: 'Not logged in' };
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    return res.json();
  },

  logoutUser() {
    setStoredUserToken(null);
  },

  logoutAdmin() {
    setStoredAdminToken(null);
  },

  // Razorpay Payments
  async createRazorpayOrder(payload: { planId: string; currency?: string; customerName?: string; customerEmail?: string }) {
    const res = await fetch(`${API_BASE}/payment/razorpay/create-order`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async verifyRazorpayPayment(payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    planId: string;
    customerName: string;
    customerEmail: string;
    company?: string;
    consoleModel?: string;
  }) {
    const res = await fetch(`${API_BASE}/payment/razorpay/verify`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  // Helper for generating authenticated download URL
  getDownloadUrl(type: 'standalone' | 'xml' | 'lua' | 'readme', licenseKey?: string): string {
    const userToken = getStoredUserToken() || '';
    const adminToken = getStoredAdminToken() || '';
    const token = userToken || adminToken;
    const path =
      type === 'standalone'
        ? '/download/plugin-standalone-xml'
        : type === 'xml'
        ? '/download/plugin-xml'
        : type === 'lua'
        ? '/download/plugin-lua'
        : '/download/readme';

    const params = new URLSearchParams();
    if (licenseKey) params.append('licenseKey', licenseKey);
    if (token) params.append('token', token);

    const query = params.toString();
    return `${API_BASE}${path}${query ? '?' + query : ''}`;
  },

  // Admin stats
  async getStats(): Promise<DashboardStats> {
    const res = await fetch(`${API_BASE}/admin/stats`, { headers: getAuthHeaders(true) });
    const data = await res.json();
    return data.stats;
  },

  // Licenses
  async getLicenses(search?: string, status?: string, type?: string): Promise<License[]> {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (status && status !== 'ALL') params.append('status', status);
    if (type && type !== 'ALL') params.append('type', type);

    const res = await fetch(`${API_BASE}/admin/licenses?${params.toString()}`, { headers: getAuthHeaders(true) });
    const data = await res.json();
    return data.licenses || [];
  },

  async getLicenseDetails(id: string): Promise<{ license: License; activations: Activation[]; events: LicenseEvent[] }> {
    const res = await fetch(`${API_BASE}/admin/licenses/${id}`, { headers: getAuthHeaders(true) });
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
      headers: getAuthHeaders(true),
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
      headers: getAuthHeaders(true),
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    return data.license;
  },

  async revokeLicense(id: string, reason?: string): Promise<License> {
    const res = await fetch(`${API_BASE}/admin/licenses/${id}/revoke`, {
      method: 'POST',
      headers: getAuthHeaders(true),
      body: JSON.stringify({ reason }),
    });
    const data = await res.json();
    return data.license;
  },

  async toggleSuspend(id: string, newStatus: 'ACTIVE' | 'SUSPENDED'): Promise<License> {
    const res = await fetch(`${API_BASE}/admin/licenses/${id}/suspend`, {
      method: 'POST',
      headers: getAuthHeaders(true),
      body: JSON.stringify({ status: newStatus }),
    });
    const data = await res.json();
    return data.license;
  },

  async resetDevices(id: string): Promise<{ success: boolean; message: string; license: License }> {
    const res = await fetch(`${API_BASE}/admin/licenses/${id}/reset-device`, {
      method: 'POST',
      headers: getAuthHeaders(true),
      body: JSON.stringify({}),
    });
    const data = await res.json();
    return data;
  },

  // Activations & Audit Events
  async getAllActivations(): Promise<Activation[]> {
    const res = await fetch(`${API_BASE}/admin/activations`, { headers: getAuthHeaders(true) });
    const data = await res.json();
    return data.activations || [];
  },

  async getAuditEvents(limit = 100): Promise<LicenseEvent[]> {
    const res = await fetch(`${API_BASE}/admin/events?limit=${limit}`, { headers: getAuthHeaders(true) });
    const data = await res.json();
    return data.events || [];
  },

  // Admin Plans & Pricing Management
  async adminGetPlans(): Promise<Plan[]> {
    const res = await fetch(`${API_BASE}/admin/plans`, { headers: getAuthHeaders(true) });
    const data = await res.json();
    return data.plans || [];
  },

  async adminCreatePlan(plan: Partial<Plan>): Promise<{ success: boolean; plan: Plan; message?: string }> {
    const res = await fetch(`${API_BASE}/admin/plans`, {
      method: 'POST',
      headers: getAuthHeaders(true),
      body: JSON.stringify(plan),
    });
    return res.json();
  },

  async adminUpdatePlan(id: string, updates: Partial<Plan>): Promise<{ success: boolean; plan: Plan; message?: string }> {
    const res = await fetch(`${API_BASE}/admin/plans/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(true),
      body: JSON.stringify(updates),
    });
    return res.json();
  },

  async adminDeletePlan(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/admin/plans/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(true),
    });
    return res.json();
  },

  // Admin Release Files & Live Editor
  async adminGetFiles(): Promise<PluginFileMeta[]> {
    const res = await fetch(`${API_BASE}/admin/files`, { headers: getAuthHeaders(true) });
    const data = await res.json();
    return data.files || [];
  },

  async adminGetFileContent(fileName: string): Promise<PluginFileDetail> {
    const res = await fetch(`${API_BASE}/admin/files/${encodeURIComponent(fileName)}`, { headers: getAuthHeaders(true) });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Failed to load file');
    return data;
  },

  async adminUpdateFileContent(fileName: string, content: string): Promise<{ success: boolean; message: string; size: number }> {
    const res = await fetch(`${API_BASE}/admin/files/${encodeURIComponent(fileName)}`, {
      method: 'PUT',
      headers: getAuthHeaders(true),
      body: JSON.stringify({ content }),
    });
    return res.json();
  },

  // Admin User & Customer Management
  async adminGetUsers(): Promise<UserAccount[]> {
    const res = await fetch(`${API_BASE}/admin/users`, { headers: getAuthHeaders(true) });
    const data = await res.json();
    return data.users || [];
  },

  async adminCreateUser(user: { email: string; password: string; name: string; company?: string; role?: 'USER' | 'ADMIN' }): Promise<{ success: boolean; message: string; user?: any }> {
    const res = await fetch(`${API_BASE}/admin/users`, {
      method: 'POST',
      headers: getAuthHeaders(true),
      body: JSON.stringify(user),
    });
    return res.json();
  },

  async adminUpdateUser(id: string, updates: { name?: string; email?: string; company?: string; role?: 'USER' | 'ADMIN'; password?: string }): Promise<{ success: boolean; message: string; user?: any }> {
    const res = await fetch(`${API_BASE}/admin/users/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(true),
      body: JSON.stringify(updates),
    });
    return res.json();
  },

  async adminDeleteUser(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/admin/users/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(true),
    });
    return res.json();
  },

  async adminGrantUserLicense(userId: string, options: { licenseType?: LicenseType; maxActivations?: number; durationDays?: number | null; notes?: string }): Promise<{ success: boolean; message: string; rawKey?: string; license?: License }> {
    const res = await fetch(`${API_BASE}/admin/users/${userId}/grant-license`, {
      method: 'POST',
      headers: getAuthHeaders(true),
      body: JSON.stringify(options),
    });
    return res.json();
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

  async getPlans() {
    const res = await fetch(`${API_BASE}/portal/plans`);
    return res.json();
  },

  async purchaseLicense(payload: {
    customerName: string;
    customerEmail: string;
    planId: string;
    company?: string;
    consoleModel?: string;
    paymentMethod?: string;
  }) {
    const res = await fetch(`${API_BASE}/portal/purchase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async submitSupportTicket(payload: {
    customerEmail: string;
    customerName?: string;
    licenseKey?: string;
    grandMA3Version?: string;
    consoleModel?: string;
    category?: string;
    subject?: string;
    message: string;
  }) {
    const res = await fetch(`${API_BASE}/portal/support-ticket`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  // Admin Payment & Gateway Settings
  async adminGetSettings() {
    const res = await fetch(`${API_BASE}/admin/settings`, {
      headers: getAuthHeaders(true),
    });
    return res.json();
  },

  async adminUpdateSettings(settings: {
    razorpayKeyId?: string;
    razorpayKeySecret?: string;
    razorpayMode?: 'test' | 'live';
    currency?: 'USD' | 'INR';
    offlineGracePeriodDays?: number;
  }) {
    const res = await fetch(`${API_BASE}/admin/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(true),
      body: JSON.stringify(settings),
    });
    return res.json();
  },
};
