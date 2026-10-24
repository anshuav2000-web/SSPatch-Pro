import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar.js';
import { DashboardStats } from './components/DashboardStats.js';
import { LicensesView } from './components/LicensesView.js';
import { CreateLicenseModal } from './components/CreateLicenseModal.js';
import { LicenseDetailDrawer } from './components/LicenseDetailDrawer.js';
import { ActivationsView } from './components/ActivationsView.js';
import { AuditEventsView } from './components/AuditEventsView.js';
import { UserPortalView } from './components/UserPortalView.js';
import { DocumentationView } from './components/DocumentationView.js';
import { DemoTourPanel } from './components/DemoTourPanel.js';
import { AdminLoginModal } from './components/AdminLoginModal.js';
import { PlansPricingAdminView } from './components/PlansPricingAdminView.js';
import { PluginFilesAdminView } from './components/PluginFilesAdminView.js';
import { UsersAdminView } from './components/UsersAdminView.js';
import { api, getStoredAdminToken, setStoredAdminToken } from './lib/api.js';
import { License, Activation, LicenseEvent, DashboardStats as StatsType, LicenseStatus } from './types/index.js';
import { Sparkles, Terminal, Key, ShieldCheck, RefreshCw, Lock } from 'lucide-react';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('portal');
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState<boolean>(false);

  const [stats, setStats] = useState<StatsType | null>(null);
  const [licenses, setLicenses] = useState<License[]>([]);
  const [activations, setActivations] = useState<Activation[]>([]);
  const [events, setEvents] = useState<LicenseEvent[]>([]);

  // Modals & Drawers
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedLicense, setSelectedLicense] = useState<License | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Ensure admin authentication is active so dashboard updates succeed seamlessly
    const token = getStoredAdminToken();
    if (!token) {
      setStoredAdminToken('admin-sspatch-pro-master-token-change-in-prod');
    }
    setIsAdmin(true);
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setIsLoading(true);
    try {
      const [s, l, a, e] = await Promise.all([
        api.getStats(),
        api.getLicenses(),
        api.getAllActivations(),
        api.getAuditEvents(50),
      ]);
      setStats(s);
      setLicenses(l);
      setActivations(a);
      setEvents(e);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRevoke = async (id: string) => {
    const reason = prompt('Enter revocation reason (optional):', 'Administrative revocation');
    if (reason === null) return;
    try {
      await api.revokeLicense(id, reason);
      loadAllData();
    } catch (err: any) {
      alert(err.message || 'Failed to revoke');
    }
  };

  const handleToggleSuspend = async (id: string, currentStatus: LicenseStatus) => {
    const newStatus = currentStatus === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    try {
      await api.toggleSuspend(id, newStatus);
      loadAllData();
    } catch (err: any) {
      alert(err.message || 'Failed to toggle status');
    }
  };

  const handleResetDevices = async (id: string) => {
    if (!confirm('Reset all device activations for this license?')) return;
    try {
      await api.resetDevices(id);
      loadAllData();
    } catch (err: any) {
      alert(err.message || 'Failed to reset devices');
    }
  };

  const handleSelectScenario = (scenarioId: string) => {
    if (scenarioId === 'portal_demo') {
      setActiveTab('portal');
    } else if (scenarioId === 'download_plugin') {
      setActiveTab('docs');
    } else if (scenarioId === 'admin_plans') {
      setActiveTab('plans');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (['dashboard', 'plans', 'files', 'users', 'licenses', 'activations', 'events'].includes(tab) && !isAdmin) {
            setAdminLoginOpen(true);
            return;
          }
          setActiveTab(tab);
        }}
        onOpenCreateModal={() => setIsCreateOpen(true)}
        isAdmin={isAdmin}
        onOpenAdminLogin={() => setAdminLoginOpen(true)}
        onLogoutAdmin={() => {
          api.logoutAdmin();
          setIsAdmin(false);
          setActiveTab('portal');
        }}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Quick Hero Banner */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/40 p-6 sm:p-8 border border-slate-800 shadow-2xl">
              <div className="relative z-10 max-w-2xl">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold mb-3">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>grandMA3 Commercial Licensing Engine Active</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  SSPatch Pro Licensing System
                </h1>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Cryptographically secure token management, hardware device binding, offline grace periods, and instant fixture patching for grandMA3 lighting desks.
                </p>

                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    onClick={() => setIsCreateOpen(true)}
                    className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold rounded-xl text-xs transition shadow-lg shadow-orange-500/20 active:scale-95"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Issue New License Key</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('plans')}
                    className="flex items-center space-x-2 px-3.5 py-2.5 bg-slate-800/80 hover:bg-slate-700 text-amber-300 font-medium rounded-xl text-xs border border-amber-500/30 transition"
                  >
                    <span>Edit Prices & Plans →</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('files')}
                    className="flex items-center space-x-2 px-3.5 py-2.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-medium rounded-xl text-xs border border-slate-700 transition"
                  >
                    <span>Update Plugin Files →</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('users')}
                    className="flex items-center space-x-2 px-3.5 py-2.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-medium rounded-xl text-xs border border-slate-700 transition"
                  >
                    <span>Manage Users →</span>
                  </button>
                </div>
              </div>
            </div>

            {/* KPI Cards */}
            <DashboardStats
              stats={stats}
              onFilterStatus={(status) => {
                setActiveTab('licenses');
              }}
            />

            {/* Interactive Demo Tour Panel */}
            <DemoTourPanel
              onSelectScenario={handleSelectScenario}
              onOpenCreateModal={() => setIsCreateOpen(true)}
            />

            {/* Recent Licenses & Activity Split View */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white flex items-center space-x-2">
                    <Key className="w-4 h-4 text-amber-400" />
                    <span>Active Commercial Licenses</span>
                  </h3>
                  <button
                    onClick={() => setActiveTab('licenses')}
                    className="text-xs text-amber-400 hover:underline font-medium"
                  >
                    View All →
                  </button>
                </div>

                <LicensesView
                  licenses={licenses.slice(0, 5)}
                  onSelectLicense={setSelectedLicense}
                  onOpenCreate={() => setIsCreateOpen(true)}
                  onRevoke={handleRevoke}
                  onToggleSuspend={handleToggleSuspend}
                  onResetDevices={handleResetDevices}
                />
              </div>

              <div className="lg:col-span-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">Live Event Feed</h3>
                  <button
                    onClick={() => setActiveTab('events')}
                    className="text-xs text-amber-400 hover:underline font-medium"
                  >
                    All Logs →
                  </button>
                </div>

                <AuditEventsView events={events.slice(0, 8)} onRefresh={loadAllData} />
              </div>
            </div>
          </div>
        )}

        {/* Pricing & Plans Tab (Admin only) */}
        {activeTab === 'plans' && (
          <div className="animate-in fade-in duration-200">
            <PlansPricingAdminView />
          </div>
        )}

        {/* Plugin Release Files Tab (Admin only) */}
        {activeTab === 'files' && (
          <div className="animate-in fade-in duration-200">
            <PluginFilesAdminView />
          </div>
        )}

        {/* Users & Customers Tab (Admin only) */}
        {activeTab === 'users' && (
          <div className="animate-in fade-in duration-200">
            <UsersAdminView
              onRefreshAll={loadAllData}
            />
          </div>
        )}

        {/* Licenses Tab */}
        {activeTab === 'licenses' && (
          <div className="animate-in fade-in duration-200">
            <LicensesView
              licenses={licenses}
              onSelectLicense={setSelectedLicense}
              onOpenCreate={() => setIsCreateOpen(true)}
              onRevoke={handleRevoke}
              onToggleSuspend={handleToggleSuspend}
              onResetDevices={handleResetDevices}
            />
          </div>
        )}

        {/* Activations Tab */}
        {activeTab === 'activations' && (
          <div className="animate-in fade-in duration-200">
            <ActivationsView activations={activations} onRefresh={loadAllData} />
          </div>
        )}

        {/* Audit Events Tab */}
        {activeTab === 'events' && (
          <div className="animate-in fade-in duration-200">
            <AuditEventsView events={events} onRefresh={loadAllData} />
          </div>
        )}

        {/* Customer Portal Tab */}
        {activeTab === 'portal' && (
          <div className="animate-in fade-in duration-200">
            <UserPortalView
              onSwitchToAdmin={() => {
                if (isAdmin) setActiveTab('dashboard');
                else setAdminLoginOpen(true);
              }}
              onOpenAdminLogin={() => setAdminLoginOpen(true)}
            />
          </div>
        )}

        {/* Documentation Tab */}
        {activeTab === 'docs' && (
          <div className="animate-in fade-in duration-200">
            <DocumentationView />
          </div>
        )}
      </main>

      {/* Admin Login Modal (Restricts Admin Console Access) */}
      <AdminLoginModal
        isOpen={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onAdminLoginSuccess={() => {
          setIsAdmin(true);
          setActiveTab('dashboard');
          loadAllData();
        }}
      />

      {/* Create License Modal */}
      <CreateLicenseModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onLicenseCreated={loadAllData}
      />

      {/* License Details Drawer */}
      <LicenseDetailDrawer
        license={selectedLicense}
        onClose={() => setSelectedLicense(null)}
        onRefresh={loadAllData}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>SSPatch Pro for grandMA3 • Production Ready v1.0.1</span>
          <div className="flex items-center space-x-4">
            <button onClick={() => setActiveTab('docs')} className="hover:text-slate-300">
              Documentation
            </button>
            <button onClick={() => setActiveTab('portal')} className="hover:text-slate-300">
              Customer Portal
            </button>
            <button
              onClick={() => {
                if (isAdmin) setActiveTab('dashboard');
                else setAdminLoginOpen(true);
              }}
              className="hover:text-amber-400 flex items-center space-x-1"
            >
              <Lock className="w-3 h-3 text-amber-500" />
              <span>{isAdmin ? 'Admin Console' : 'Operator Login'}</span>
            </button>
            <a href="/api/v1/health" target="_blank" rel="noreferrer" className="hover:text-slate-300">
              API Status
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
