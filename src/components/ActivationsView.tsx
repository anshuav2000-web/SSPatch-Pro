import React, { useState } from 'react';
import { Activation } from '../types/index.js';
import { Search, Laptop, Globe, Calendar, Clock, RotateCcw } from 'lucide-react';
import { api } from '../lib/api.js';

interface ActivationsViewProps {
  activations: Activation[];
  onRefresh: () => void;
}

export const ActivationsView: React.FC<ActivationsViewProps> = ({ activations, onRefresh }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = activations.filter((a) =>
    a.deviceId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (a.deviceName && a.deviceName.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (a.ipAddress && a.ipAddress.includes(searchTerm)) ||
    a.licenseId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDeactivate = async (act: Activation) => {
    if (!confirm(`Deactivate console ${act.deviceName || act.deviceId}? This will free up the activation slot immediately.`)) return;
    try {
      await api.deactivateConsole({ deviceId: act.deviceId });
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Deactivation failed');
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Header */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-900 p-4 rounded-xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by Device ID, Name, IP..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500"
          />
        </div>

        <button
          onClick={onRefresh}
          className="flex items-center space-x-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-lg text-xs transition border border-slate-700"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Refresh Activations</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-800/80 text-xs uppercase font-semibold text-slate-400 tracking-wider border-b border-slate-700">
              <tr>
                <th className="py-3.5 px-4">Device Name & Identifier</th>
                <th className="py-3.5 px-4">License ID</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">grandMA3 Version</th>
                <th className="py-3.5 px-4">IP Address</th>
                <th className="py-3.5 px-4">Last Seen</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No active or registered consoles found.
                  </td>
                </tr>
              ) : (
                filtered.map((act) => (
                  <tr key={act.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-2.5">
                        <div className="p-2 bg-slate-800 rounded-lg text-amber-400">
                          <Laptop className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-white text-xs">{act.deviceName || 'grandMA3 Console'}</div>
                          <div className="font-mono text-[11px] text-slate-400">{act.deviceId}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs text-amber-300">
                      {act.licenseId}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                        act.status === 'ACTIVE'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                        {act.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs">
                      v{act.grandmaVersion || '2.3.2.0'}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs text-slate-400">
                      {act.ipAddress || '127.0.0.1'}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-400">
                      {new Date(act.lastSeenAt).toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {act.status === 'ACTIVE' ? (
                        <button
                          onClick={() => handleDeactivate(act)}
                          className="px-2.5 py-1 text-xs font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-md transition"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">Released</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
