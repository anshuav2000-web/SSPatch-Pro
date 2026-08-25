import React from 'react';
import { Shield, Sparkles, Sliders, Key, Laptop, Activity, User, BookOpen, Download, Terminal } from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenCreateModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, onOpenCreateModal }) => {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: Sliders },
    { id: 'licenses', label: 'Licenses', icon: Key },
    { id: 'simulator', label: 'grandMA3 Simulator', icon: Terminal, highlight: true },
    { id: 'activations', label: 'Activations', icon: Laptop },
    { id: 'events', label: 'Audit Logs', icon: Activity },
    { id: 'portal', label: 'Customer Portal', icon: User },
    { id: 'docs', label: 'Documentation', icon: BookOpen },
  ];

  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Product */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-orange-500/20">
              <Shield className="w-5 h-5 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg text-white tracking-tight">SSPatch</span>
                <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-semibold px-2 py-0.5 rounded">PRO</span>
                <span className="text-slate-400 text-xs font-mono">v1.0.0</span>
              </div>
              <p className="text-xs text-slate-400 font-medium">grandMA3 Licensing & Patching System</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden lg:flex items-center space-x-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`nav-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-slate-800 text-amber-400 shadow-sm border border-slate-700'
                      : tab.highlight
                      ? 'text-orange-400 hover:bg-orange-500/10'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : ''}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Action Buttons */}
          <div className="flex items-center space-x-3">
            <a
              href="/api/v1/download/plugin-xml"
              download="SSPatchPro.xml"
              id="btn-download-xml-nav"
              className="hidden sm:inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>SSPatchPro.xml</span>
            </a>

            <button
              onClick={onOpenCreateModal}
              id="btn-create-license-nav"
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-semibold text-sm shadow-md shadow-orange-500/20 transition active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Create License</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Row */}
        <div className="lg:hidden flex overflow-x-auto py-2 space-x-1 border-t border-slate-800 scrollbar-none">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs whitespace-nowrap font-medium transition ${
                  isActive ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
