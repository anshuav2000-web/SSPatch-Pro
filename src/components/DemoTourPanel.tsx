import React from 'react';
import { ShieldCheck, Key, Laptop, Download, User, DollarSign, FileCode, Play, ExternalLink } from 'lucide-react';

interface DemoTourPanelProps {
  onSelectScenario: (scenarioId: string) => void;
  onOpenCreateModal: () => void;
}

export const DemoTourPanel: React.FC<DemoTourPanelProps> = ({
  onSelectScenario,
  onOpenCreateModal,
}) => {
  const demoScenarios = [
    {
      id: 'issue_key',
      badge: 'Step 1 • License Generator',
      title: 'Issue Commercial Key',
      description: 'Generate fresh 24-character cryptographic keys (SSP-XXXX-XXXX-XXXX-XXXX) with configurable console seat limits and duration.',
      icon: <Key className="w-4 h-4 text-amber-400" />,
      actionLabel: 'Issue New Key',
      action: onOpenCreateModal,
      color: 'border-amber-500/30 hover:border-amber-500/60 bg-amber-500/5',
    },
    {
      id: 'customer_portal',
      badge: 'Step 2 • Storefront',
      title: 'Customer Store & Checkout',
      description: 'Visit the live customer portal with Razorpay payment acceptance, order fulfillment, and automated key generation.',
      icon: <User className="w-4 h-4 text-cyan-400" />,
      actionLabel: 'Open Customer Portal',
      action: () => onSelectScenario('portal_demo'),
      color: 'border-cyan-500/30 hover:border-cyan-500/60 bg-cyan-500/5',
    },
    {
      id: 'admin_pricing',
      badge: 'Step 3 • Pricing Control',
      title: 'Manage Prices & Tiers',
      description: 'Dynamically configure commercial prices (USD & INR), console limits, and feature bullet points with instant live store sync.',
      icon: <DollarSign className="w-4 h-4 text-emerald-400" />,
      actionLabel: 'Edit Pricing Plans',
      action: () => onSelectScenario('admin_plans'),
      color: 'border-emerald-500/30 hover:border-emerald-500/60 bg-emerald-500/5',
    },
    {
      id: 'download_plugin',
      badge: 'Step 4 • Release Deployment',
      title: 'Release Files & Documentation',
      description: 'Review standalone XML and Lua scripts, view installation instructions, and deploy code updates live.',
      icon: <Download className="w-4 h-4 text-blue-400" />,
      actionLabel: 'View Release Guide',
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
