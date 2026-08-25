import React, { useEffect, useState } from 'react';
import { License, Activation, LicenseEvent } from '../types/index.js';
import { api } from '../lib/api.js';
import { X, ShieldAlert, Laptop, Activity, RotateCcw, Ban, CheckCircle, Clock, Calendar, Hash, Mail, User, Shield } from 'lucide-react';

interface LicenseDetailDrawerProps {
  license: License | null;
  onClose: () => void;
  onRefresh: () => void;
  onOpenInSimulator?: (licenseKey: string) => void;
}

export const LicenseDetailDrawer: React.FC<LicenseDetailDrawerProps> = ({
  license,
  onClose,
  onRefresh,
  onOpenInSimulator,
}) => {
  const [activations, setActivations] = useState<Activation[]>([]);
  const [events, setEvents] = useState<LicenseEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'devices' | 'history'>('details');
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    if (license) {
      loadData(license.id);
    }
  }, [license]);

  const loadData = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await api.getLicenseDetails(id);
      setActivations(res.activations || []);
      setEvents(res.events || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!license) return null;

  const handleResetDevices = async () => {
    if (!confirm('Are you sure you want to reset all device activations for this license? All active consoles will need to re-authenticate.')) return;
    try {
      const res = await api.resetDevices(license.id);
      setActionMessage(res.message);
      loadData(license.id);
      onRefresh();
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to reset devices');
    }
  };

  const handleRevoke = async () => {
    const reason = prompt('Enter revocation reason (optional):', 'Administrative revocation');
    if (reason === null) return;
    try {
      await api.revokeLicense(license.id, reason);
      setActionMessage('License has been revoked.');
      loadData(license.id);
      onRefresh();
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to revoke license');
    }
  };

  const handleToggleSuspend = async () => {
    const newStatus = license.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    try {
      await api.toggleSuspend(license.id, newStatus);
      setActionMessage(`License status changed to ${newStatus}`);
      loadData(license.id);
      onRefresh();
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to change status');
    }
  };

  const displayKey = license._rawKey || `SSP-••••-••••-••••-${license.licenseKeyLast4}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-slate-900 border-l border-slate-800 w-full max-w-2xl h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
                {license.licenseType}
              </span>
              <span className={`text-xs px-2 py-0.5 rounded font-semibold ${
                license.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
              }`}>
                {license.status}
              </span>
            </div>
            <h2 className="text-lg font-bold text-white mt-1">{license.customerName}</h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Flash Banner */}
        {actionMessage && (
          <div className="px-5 py-2.5 bg-amber-500/10 border-b border-amber-500/30 text-amber-300 text-xs flex items-center justify-between">
            <span>{actionMessage}</span>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </div>
        )}

        {/* Sub Navigation */}
        <div className="flex border-b border-slate-800 px-5 bg-slate-900/50">
          <button
            onClick={() => setActiveTab('details')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition ${
              activeTab === 'details' ? 'border-amber-500 text-amber-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            License Info
          </button>
          <button
            onClick={() => setActiveTab('devices')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition flex items-center space-x-1.5 ${
              activeTab === 'devices' ? 'border-amber-500 text-amber-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Active Consoles</span>
            <span className="bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded-full font-mono text-[10px]">
              {activations.filter((a) => a.status === 'ACTIVE').length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`py-3 px-4 text-xs font-semibold border-b-2 transition ${
              activeTab === 'history' ? 'border-amber-500 text-amber-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Audit Log
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm text-slate-300">
          {activeTab === 'details' && (
            <div className="space-y-4">
              {/* Key Card */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-xs text-slate-400 font-semibold uppercase mb-1">License Key</div>
                <div className="flex items-center justify-between">
                  <code className="font-mono text-base font-bold text-amber-300">{displayKey}</code>
                  {license._rawKey && (
                    <button
                      onClick={() => navigator.clipboard.writeText(license._rawKey!)}
                      className="text-xs text-slate-400 hover:text-white px-2 py-1 bg-slate-800 rounded border border-slate-700"
                    >
                      Copy
                    </button>
                  )}
                </div>
              </div>

              {/* Grid Properties */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-800/60 rounded-lg border border-slate-700/60">
                  <span className="text-slate-400 block mb-0.5">Customer Email</span>
                  <span className="font-medium text-white break-all">{license.customerEmail}</span>
                </div>

                <div className="p-3 bg-slate-800/60 rounded-lg border border-slate-700/60">
                  <span className="text-slate-400 block mb-0.5">Seats (Activations)</span>
                  <span className="font-medium text-white font-mono">{license.activationCount} / {license.maxActivations} Devices</span>
                </div>

                <div className="p-3 bg-slate-800/60 rounded-lg border border-slate-700/60">
                  <span className="text-slate-400 block mb-0.5">Created Date</span>
                  <span className="font-medium text-white">{new Date(license.createdAt).toLocaleDateString()}</span>
                </div>

                <div className="p-3 bg-slate-800/60 rounded-lg border border-slate-700/60">
                  <span className="text-slate-400 block mb-0.5">Expires</span>
                  <span className="font-medium text-white">
                    {license.expiresAt ? new Date(license.expiresAt).toLocaleDateString() : 'Never (Perpetual)'}
                  </span>
                </div>
              </div>

              {/* Notes */}
              {license.notes && (
                <div className="p-3 bg-slate-800/40 rounded-lg border border-slate-800">
                  <div className="text-xs font-semibold text-slate-400 mb-1">Administrative Notes</div>
                  <p className="text-xs text-slate-200">{license.notes}</p>
                </div>
              )}

              {/* Controls */}
              <div className="pt-4 border-t border-slate-800 space-y-2">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Management Actions</div>
                <div className="flex flex-wrap gap-2">
                  {onOpenInSimulator && license._rawKey && (
                    <button
                      onClick={() => onOpenInSimulator(license._rawKey!)}
                      className="px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs transition"
                    >
                      Test in Simulator
                    </button>
                  )}

                  <button
                    onClick={handleResetDevices}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-lg text-xs transition border border-slate-700 flex items-center space-x-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Device Activations</span>
                  </button>

                  {license.status !== 'REVOKED' && (
                    <button
                      onClick={handleToggleSuspend}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 font-medium rounded-lg text-xs transition border border-slate-700"
                    >
                      {license.status === 'SUSPENDED' ? 'Reactivate License' : 'Suspend License'}
                    </button>
                  )}

                  {license.status !== 'REVOKED' && (
                    <button
                      onClick={handleRevoke}
                      className="px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-medium rounded-lg text-xs transition border border-rose-500/30"
                    >
                      Revoke Key
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'devices' && (
            <div className="space-y-3">
              {activations.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  No consoles or devices have activated this license yet.
                </div>
              ) : (
                activations.map((act) => (
                  <div
                    key={act.id}
                    className={`p-3.5 rounded-xl border ${
                      act.status === 'ACTIVE' ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-900/50 border-slate-800 opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center space-x-2">
                          <Laptop className="w-4 h-4 text-amber-400" />
                          <span className="font-semibold text-white text-xs">{act.deviceName || 'grandMA3 Console'}</span>
                          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                            act.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700 text-slate-400'
                          }`}>
                            {act.status}
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-slate-400 mt-1">ID: {act.deviceId}</div>
                      </div>

                      <div className="text-right text-[11px] text-slate-400">
                        <div>gMA3 v{act.grandmaVersion || '2.3.2'}</div>
                        <div>Plugin v{act.pluginVersion || '1.0.0'}</div>
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-700/50 flex items-center justify-between text-[11px] text-slate-400">
                      <span>Activated: {new Date(act.activatedAt).toLocaleDateString()}</span>
                      <span>Last Seen: {new Date(act.lastSeenAt).toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-2">
              {events.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">No audit events recorded yet.</div>
              ) : (
                events.map((evt) => (
                  <div key={evt.id} className="p-3 bg-slate-800/40 rounded-lg border border-slate-800 text-xs">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-bold text-amber-400">{evt.event}</span>
                      <span className="text-slate-500">{new Date(evt.timestamp).toLocaleTimeString()}</span>
                    </div>
                    {evt.metadata && (
                      <pre className="mt-1 text-[10px] text-slate-400 bg-slate-950 p-1.5 rounded overflow-x-auto">
                        {JSON.stringify(evt.metadata, null, 2)}
                      </pre>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
