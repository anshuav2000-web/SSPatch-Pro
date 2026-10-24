import React from 'react';
import { DashboardStats as StatsType } from '../types/index.js';
import { Key, ShieldCheck, AlertTriangle, Ban, Laptop, Clock, ShieldAlert } from 'lucide-react';

interface DashboardStatsProps {
  stats: StatsType | null;
  onFilterStatus: (status: string) => void;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({ stats, onFilterStatus }) => {
  if (!stats) return null;

  const statCards = [
    {
      id: 'total',
      label: 'Total Licenses',
      value: stats.totalLicenses,
      icon: Key,
      color: 'from-blue-500/20 to-blue-600/10 border-blue-500/30 text-blue-400',
      actionStatus: 'ALL',
      subtitle: `${stats.perpetualLicenses} Perpetual, ${Math.max(0, stats.totalLicenses - stats.perpetualLicenses)} Subscriptions`,
    },
    {
      id: 'active',
      label: 'Active Licenses',
      value: stats.activeLicenses,
      icon: ShieldCheck,
      color: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30 text-emerald-400',
      actionStatus: 'ACTIVE',
      subtitle: `${Math.round((stats.activeLicenses / (stats.totalLicenses || 1)) * 100)}% Operational`,
    },
    {
      id: 'devices',
      label: 'Active Consoles',
      value: stats.activeDevices,
      icon: Laptop,
      color: 'from-amber-500/20 to-amber-600/10 border-amber-500/30 text-amber-400',
      actionStatus: 'ACTIVE',
      subtitle: 'Online grandMA3 Nodes',
    },
    {
      id: 'expired',
      label: 'Expired',
      value: stats.expiredLicenses,
      icon: Clock,
      color: 'from-rose-500/20 to-rose-600/10 border-rose-500/30 text-rose-400',
      actionStatus: 'EXPIRED',
      subtitle: 'Renewal required',
    },
    {
      id: 'revoked',
      label: 'Revoked / Suspended',
      value: stats.revokedLicenses + stats.suspendedLicenses,
      icon: Ban,
      color: 'from-purple-500/20 to-purple-600/10 border-purple-500/30 text-purple-400',
      actionStatus: 'REVOKED',
      subtitle: `${stats.revokedLicenses} Revoked, ${stats.suspendedLicenses} Suspended`,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {statCards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            id={`stat-card-${card.id}`}
            onClick={() => onFilterStatus(card.actionStatus)}
            className={`p-4 rounded-xl bg-gradient-to-br ${card.color} border bg-slate-900/80 cursor-pointer hover:scale-[1.02] transition-transform shadow-sm`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{card.label}</span>
              <Icon className="w-4 h-4" />
            </div>
            <div className="mt-2 text-2xl font-bold text-white tracking-tight">{card.value}</div>
            <div className="mt-1 text-xs text-slate-400">{card.subtitle}</div>
          </div>
        );
      })}
    </div>
  );
};
