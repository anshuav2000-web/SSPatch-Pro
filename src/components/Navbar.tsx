import React from 'react';
import {
  Shield,
  Sparkles,
  Sliders,
  Key,
  Laptop,
  Activity,
  ShoppingBag,
  Terminal,
  Download,
  Lock,
  LogOut,
  DollarSign,
  FileCode,
  Users,
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenCreateModal: () => void;
  isAdmin: boolean;
  onOpenAdminLogin: () => void;
  onLogoutAdmin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenCreateModal,
  isAdmin,
  onOpenAdminLogin,
  onLogoutAdmin,
}) => {
  const isUserPortal = activeTab === 'portal';
  const isAdminSection = ['dashboard', 'plans', 'files', 'users', 'licenses', 'activations', 'events'].includes(activeTab);

  const adminTabs = [
    { id: 'dashboard', label: 'Dashboard', icon: Sliders },
    { id: 'plans', label: 'Pricing & Plans', icon: DollarSign },
    { id: 'files', label: 'Release Files', icon: FileCode },
    { id: 'users', label: 'Users & Customers', icon: Users },
    { id: 'licenses', label: 'Licenses', icon: Key },
    { id: 'activations', label: 'Activations', icon: Laptop },
    { id: 'events', label: 'Audit Logs', icon: Activity },
  ];

  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Product */}
          <div
            className="flex items-center space-x-3 cursor-pointer"
            onClick={() => setActiveTab('portal')}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-orange-500/20 shrink-0">
              <Shield className="w-5 h-5 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg text-white tracking-tight">SSPatch</span>
                <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-semibold px-2 py-0.5 rounded">PRO</span>
                <span className="text-slate-400 text-xs font-mono">v1.0.1</span>
              </div>
              <p className="text-xs text-slate-400 font-medium">grandMA3 Licensing & Patching System</p>
            </div>
          </div>

          {/* Center Navigation: Main Hubs */}
          <div className="hidden lg:flex items-center space-x-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {/* User Portal & Store */}
            <button
              id="nav-tab-portal"
              onClick={() => setActiveTab('portal')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
                isUserPortal
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>User Portal & Store</span>
              <span className={`px-1.5 py-0.2 rounded text-[10px] uppercase tracking-wider ${
                isUserPortal ? 'bg-slate-950 text-amber-300' : 'bg-amber-500/20 text-amber-400'
              }`}>
                Customer
              </span>
            </button>

            {/* Admin Console Switcher (HIDDEN UNLESS AUTHENTICATED AS ADMIN) */}
            {isAdmin && (
              <button
                id="nav-tab-admin"
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                  isAdminSection
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 shadow-sm font-bold'
                    : 'text-amber-400/80 hover:text-amber-300 hover:bg-slate-900'
                }`}
              >
                <Sliders className="w-4 h-4" />
                <span>Admin Console</span>
                <span className="bg-amber-500 text-slate-950 text-[9px] px-1 py-0.2 rounded font-bold">
                  ADMIN
                </span>
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2.5">
            {isAdmin ? (
              <div className="flex items-center space-x-2">
                <button
                  onClick={onOpenCreateModal}
                  id="btn-create-license-nav"
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold text-xs shadow-md shadow-orange-500/20 transition active:scale-95"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Issue Key</span>
                </button>

                <button
                  onClick={onLogoutAdmin}
                  className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold transition"
                  title="Exit Administrator Mode"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Exit Admin</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setActiveTab('portal')}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition active:scale-95"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Buy License</span>
                </button>

                {/* Discreet Admin Lock Button */}
                <button
                  onClick={onOpenAdminLogin}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-amber-400 border border-slate-700 transition text-xs flex items-center space-x-1"
                  title="Administrator login gate"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span className="text-[10px] hidden sm:inline font-mono">Admin</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sub-bar for Admin Navigation (shown only when authenticated as Admin and in Admin Section) */}
        {isAdmin && isAdminSection && (
          <div className="flex items-center space-x-1 py-2 border-t border-slate-800 text-xs overflow-x-auto scrollbar-none">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider mr-2 shrink-0 flex items-center space-x-1">
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Management:</span>
            </span>
            {adminTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1 rounded-md text-xs font-medium transition shrink-0 ${
                    isActive
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Mobile Navigation Row */}
        <div className="lg:hidden flex overflow-x-auto py-2 space-x-1 border-t border-slate-800 scrollbar-none text-xs">
          <button
            onClick={() => setActiveTab('portal')}
            className={`flex items-center space-x-1 px-3 py-1.5 rounded-md font-bold whitespace-nowrap ${
              isUserPortal ? 'bg-amber-500 text-slate-950' : 'text-slate-300 bg-slate-800'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>User Portal & Store</span>
          </button>

          {isAdmin ? (
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center space-x-1 px-3 py-1.5 rounded-md font-bold whitespace-nowrap ${
                isAdminSection ? 'bg-amber-500 text-slate-950' : 'text-amber-400 bg-slate-800'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Admin Console</span>
            </button>
          ) : (
            <button
              onClick={onOpenAdminLogin}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-md text-slate-400 bg-slate-900 border border-slate-800 whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

