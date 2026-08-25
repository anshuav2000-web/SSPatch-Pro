import React from 'react';
import { Play, ShieldCheck, Key, Laptop, WifiOff, RefreshCw, Download, Terminal, User, ExternalLink, Zap } from 'lucide-react';

interface DemoTourPanelProps {
  onSelectScenario: (scenarioId: string) => void;
  onOpenCreateModal: () => void;
  onOpenSimulatorWithKey: (key: string) => void;
}

export const DemoTourPanel: React.FC<DemoTourPanelProps> = ({
  onSelectScenario,
  onOpenCreateModal,
  onOpenSimulatorWithKey,
}) => {
  const demoScenarios = [
    {
      id: 'activate_annual',
      badge: 'Step 1 • Activation',
      title: 'Activate Live Console',
      description: 'Pre-load Sarah Connor\'s Annual License (SSP-7K4P-X92M-8QZT-4R7N) into the grandMA3 simulator and verify token issuance.',
      icon: <Key className="w-4 h-4 text-amber-400" />,
      actionLabel: 'Launch & Activate',
      action: () => onOpenSimulatorWithKey('SSP-7K4P-X92M-8QZT-4R7N'),
      color: 'border-amber-500/30 hover:border-amber-500/60 bg-amber-500/5',
    },
    {
      id: 'patch_fixtures',
      badge: 'Step 2 • Algorithm',
      title: 'Run Fixture Patching',
      description: 'Execute the preserved grandMA3 fixture traversal algorithm: Select FIDs 101 Thru 105 and patch to Universe 1 Address 101.',
      icon: <Zap className="w-4 h-4 text-orange-400" />,
      actionLabel: 'Test Patch Algorithm',
      action: () => onSelectScenario('simulator_patch'),
      color: 'border-orange-500/30 hover:border-orange-500/60 bg-orange-500/5',
    },
    {
      id: 'offline_grace',
      badge: 'Step 3 • Offline Tour',
      title: '7-Day Offline Grace Mode',
      description: 'Simulate an arena console disconnected from the internet. Test cryptographic token validation without server network round-trips.',
      icon: <WifiOff className="w-4 h-4 text-purple-400" />,
      actionLabel: 'Simulate Offline Mode',
      action: () => onSelectScenario('simulator_offline'),
      color: 'border-purple-500/30 hover:border-purple-500/60 bg-purple-500/5',
    },
    {
      id: 'customer_portal',
      badge: 'Step 4 • Self-Service',
      title: 'Customer Self-Service Portal',
      description: 'Look up active seats for sarah@skynet-lighting.com, inspect connected consoles, and perform single-click machine deactivation.',
      icon: <User className="w-4 h-4 text-cyan-400" />,
      actionLabel: 'Open Customer Portal',
      action: () => onSelectScenario('portal_demo'),
      color: 'border-cyan-500/30 hover:border-cyan-500/60 bg-cyan-500/5',
    },
    {
      id: 'issue_key',
      badge: 'Step 5 • Admin Hub',
      title: 'Issue Custom License',
      description: 'Generate fresh 24-char cryptographic keys (SSP-XXXX-XXXX-XXXX-XXXX) with configurable seat limits and tiers (Studio, Enterprise, Perpetual).',
      icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
      actionLabel: 'Issue New Key',
      action: onOpenCreateModal,
      color: 'border-emerald-500/30 hover:border-emerald-500/60 bg-emerald-500/5',
    },
    {
      id: 'download_plugin',
      badge: 'Step 6 • Export',
      title: 'Export grandMA3 Plugin',
      description: 'Download the production-ready SSPatchPro.xml import file and SSPatchPro.lua engine directly for USB drive console import.',
      icon: <Download className="w-4 h-4 text-blue-400" />,
      actionLabel: 'Download XML / Lua',
      action: () => onSelectScenario('download_plugin'),
      color: 'border-blue-500/30 hover:border-blue-500/60 bg-blue-500/5',
    },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 bg-amber-500/10 text-amber-400 rounded-lg border border-amber-500/30">
            <Play className="w-4 h-4 fill-amber-400" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span>Interactive Live Demo Guide</span>
              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                Ready to Test
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Click any scenario below to immediately experience the full licensing lifecycle and grandMA3 patching plugin.
            </p>
          </div>
        </div>
      </div>

      {/* Scenario Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {demoScenarios.map((s) => (
          <div
            key={s.id}
            className={`p-4 rounded-xl border transition flex flex-col justify-between space-y-3 ${s.color}`}
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-mono font-semibold text-slate-400 uppercase tracking-wide">
                  {s.badge}
                </span>
                {s.icon}
              </div>
              <h4 className="text-sm font-bold text-white">{s.title}</h4>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{s.description}</p>
            </div>

            <button
              onClick={s.action}
              className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-slate-100 text-xs font-semibold rounded-lg border border-slate-700 hover:border-slate-500 transition flex items-center justify-center space-x-1.5 shadow-sm active:scale-95"
            >
              <span>{s.actionLabel}</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
