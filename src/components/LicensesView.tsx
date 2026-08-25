import React, { useState } from 'react';
import { License, LicenseStatus, LicenseType } from '../types/index.js';
import { Search, Filter, Copy, Check, Eye, MoreVertical, ShieldAlert, RotateCcw, Ban, User, Calendar, Laptop } from 'lucide-react';

interface LicensesViewProps {
  licenses: License[];
  onSelectLicense: (license: License) => void;
  onOpenCreate: () => void;
  onRevoke: (id: string) => void;
  onToggleSuspend: (id: string, currentStatus: LicenseStatus) => void;
  onResetDevices: (id: string) => void;
}

export const LicensesView: React.FC<LicensesViewProps> = ({
  licenses,
  onSelectLicense,
  onOpenCreate,
  onRevoke,
  onToggleSuspend,
  onResetDevices,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (key: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(key);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const filtered = licenses.filter((lic) => {
    const matchesSearch =
      lic.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lic.customerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lic.licenseKeyLast4.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (lic._rawKey && lic._rawKey.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (lic.notes && lic.notes.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === 'ALL' || lic.status === statusFilter;
    const matchesType = typeFilter === 'ALL' || lic.licenseType === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const getStatusBadge = (status: LicenseStatus) => {
    switch (status) {
      case 'ACTIVE':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">Active</span>;
      case 'EXPIRED':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">Expired</span>;
      case 'REVOKED':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-500/20 text-red-300 border border-red-500/40">Revoked</span>;
      case 'SUSPENDED':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">Suspended</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-700 text-slate-300">{status}</span>;
    }
  };

  const getTypeBadge = (type: LicenseType) => {
    switch (type) {
      case 'PERPETUAL':
        return <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20">PERPETUAL</span>;
      case 'ANNUAL':
        return <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">ANNUAL</span>;
      case 'MONTHLY':
        return <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">MONTHLY</span>;
      case 'TRIAL':
        return <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">TRIAL (7D)</span>;
      case 'STUDIO':
        return <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">STUDIO (5)</span>;
      case 'ENTERPRISE':
        return <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-orange-500/10 text-orange-400 border border-orange-500/20">ENTERPRISE</span>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-900/90 p-4 rounded-xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by customer, email, key..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            id="input-search-licenses"
            className="w-full pl-9 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            id="select-status-filter"
            className="bg-slate-800 border border-slate-700 rounded-lg text-xs font-medium text-slate-200 px-3 py-2 focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="EXPIRED">Expired</option>
            <option value="REVOKED">Revoked</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          {/* Type filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            id="select-type-filter"
            className="bg-slate-800 border border-slate-700 rounded-lg text-xs font-medium text-slate-200 px-3 py-2 focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">All License Types</option>
            <option value="ANNUAL">Annual</option>
            <option value="PERPETUAL">Perpetual</option>
            <option value="MONTHLY">Monthly</option>
            <option value="TRIAL">Trial</option>
            <option value="STUDIO">Studio</option>
            <option value="ENTERPRISE">Enterprise</option>
          </select>

          <button
            onClick={onOpenCreate}
            id="btn-create-license-table"
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-lg text-xs transition active:scale-95"
          >
            + New License
          </button>
        </div>
      </div>

      {/* Licenses Table */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300" id="table-licenses">
            <thead className="bg-slate-800/80 text-xs uppercase font-semibold text-slate-400 tracking-wider border-b border-slate-700">
              <tr>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">License Key</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Activations</th>
                <th className="py-3.5 px-4">Expires</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No licenses found matching current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((lic) => {
                  const displayKey = lic._rawKey || `SSP-••••-••••-••••-${lic.licenseKeyLast4}`;
                  const isKeyCopied = copiedKey === (lic._rawKey || displayKey);

                  return (
                    <tr
                      key={lic.id}
                      onClick={() => onSelectLicense(lic)}
                      id={`row-license-${lic.id}`}
                      className="hover:bg-slate-800/50 cursor-pointer transition"
                    >
                      {/* Customer */}
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-100">{lic.customerName}</div>
                        <div className="text-xs text-slate-400">{lic.customerEmail}</div>
                      </td>

                      {/* License Key */}
                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center space-x-2">
                          <code className="font-mono text-xs text-amber-300 bg-slate-950 px-2 py-1 rounded border border-slate-800">
                            {displayKey}
                          </code>
                          <button
                            onClick={(e) => handleCopy(lic._rawKey || displayKey, e)}
                            title="Copy License Key"
                            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition"
                          >
                            {isKeyCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>

                      {/* Type */}
                      <td className="py-3.5 px-4">{getTypeBadge(lic.licenseType)}</td>

                      {/* Status */}
                      <td className="py-3.5 px-4">{getStatusBadge(lic.status)}</td>

                      {/* Activations */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-1.5">
                          <Laptop className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-mono text-xs font-semibold">
                            {lic.activationCount} / {lic.maxActivations}
                          </span>
                        </div>
                      </td>

                      {/* Expires */}
                      <td className="py-3.5 px-4">
                        <div className="text-xs text-slate-300">
                          {lic.expiresAt ? new Date(lic.expiresAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Perpetual (Never)'}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end space-x-1">
                          <button
                            onClick={() => onSelectLicense(lic)}
                            title="View Details"
                            className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {lic.status === 'ACTIVE' && (
                            <button
                              onClick={() => onToggleSuspend(lic.id, lic.status)}
                              title="Suspend License"
                              className="p-1.5 text-amber-400 hover:text-amber-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition"
                            >
                              <ShieldAlert className="w-4 h-4" />
                            </button>
                          )}

                          {lic.status === 'SUSPENDED' && (
                            <button
                              onClick={() => onToggleSuspend(lic.id, lic.status)}
                              title="Reactivate License"
                              className="p-1.5 text-emerald-400 hover:text-emerald-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          )}

                          {lic.status !== 'REVOKED' && (
                            <button
                              onClick={() => onRevoke(lic.id)}
                              title="Revoke License"
                              className="p-1.5 text-rose-400 hover:text-rose-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
