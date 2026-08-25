import React, { useState } from 'react';
import { LicenseEvent, EventType } from '../types/index.js';
import { Activity, Shield, Laptop, Key, RefreshCw, Filter } from 'lucide-react';

interface AuditEventsViewProps {
  events: LicenseEvent[];
  onRefresh: () => void;
}

export const AuditEventsView: React.FC<AuditEventsViewProps> = ({ events, onRefresh }) => {
  const [selectedEvent, setSelectedEvent] = useState<string>('ALL');

  const filtered = events.filter((e) => selectedEvent === 'ALL' || e.event === selectedEvent);

  const getEventBadge = (type: EventType) => {
    switch (type) {
      case 'ACTIVATION_SUCCESS':
        return <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">ACTIVATION_SUCCESS</span>;
      case 'ACTIVATION_FAILED':
        return <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">ACTIVATION_FAILED</span>;
      case 'LICENSE_CREATED':
        return <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30">LICENSE_CREATED</span>;
      case 'LICENSE_REVOKED':
        return <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-red-500/20 text-red-300 border border-red-500/40">LICENSE_REVOKED</span>;
      case 'LICENSE_SUSPENDED':
        return <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">LICENSE_SUSPENDED</span>;
      case 'VALIDATION_SUCCESS':
        return <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">VALIDATION_SUCCESS</span>;
      case 'VALIDATION_FAILED':
        return <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-purple-500/10 text-purple-400 border border-purple-500/30">VALIDATION_FAILED</span>;
      case 'DEACTIVATED':
        return <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-slate-700 text-slate-300">DEACTIVATED</span>;
      case 'DEVICE_RESET':
        return <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-orange-500/10 text-orange-400 border border-orange-500/30">DEVICE_RESET</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-800 text-slate-400">{type}</span>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-900 p-4 rounded-xl border border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg border border-amber-500/30">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-white text-sm">Security & Audit Event Trail</h3>
            <p className="text-xs text-slate-400">Chronological ledger of all cryptographic license transactions</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg text-xs font-medium text-slate-200 px-3 py-2 focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">All Event Types</option>
            <option value="ACTIVATION_SUCCESS">ACTIVATION_SUCCESS</option>
            <option value="ACTIVATION_FAILED">ACTIVATION_FAILED</option>
            <option value="LICENSE_CREATED">LICENSE_CREATED</option>
            <option value="VALIDATION_SUCCESS">VALIDATION_SUCCESS</option>
            <option value="VALIDATION_FAILED">VALIDATION_FAILED</option>
            <option value="DEACTIVATED">DEACTIVATED</option>
            <option value="LICENSE_REVOKED">LICENSE_REVOKED</option>
            <option value="DEVICE_RESET">DEVICE_RESET</option>
          </select>

          <button
            onClick={onRefresh}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Events List */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 divide-y divide-slate-800 overflow-hidden shadow-lg">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">No audit events match current criteria.</div>
        ) : (
          filtered.map((evt) => (
            <div key={evt.id} className="p-4 hover:bg-slate-800/40 transition text-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center space-x-2.5">
                  {getEventBadge(evt.event)}
                  {evt.licenseId && (
                    <span className="font-mono text-xs text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {evt.licenseId}
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-3 text-xs text-slate-400">
                  <span>IP: {evt.ip || '127.0.0.1'}</span>
                  <span>•</span>
                  <span>{new Date(evt.timestamp).toLocaleString()}</span>
                </div>
              </div>

              {evt.metadata && Object.keys(evt.metadata).length > 0 && (
                <div className="mt-2 text-xs bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 font-mono text-slate-300 overflow-x-auto">
                  {JSON.stringify(evt.metadata)}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
