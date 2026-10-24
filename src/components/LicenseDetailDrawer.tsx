import React, { useEffect, useState } from 'react';
import { License, Activation, LicenseEvent, LicenseStatus } from '../types/index.js';
import { api } from '../lib/api.js';
import { X, ShieldAlert, Laptop, Activity, RotateCcw, Ban, CheckCircle, Clock, Calendar, Hash, Mail, User, Shield, Edit2, Save } from 'lucide-react';

interface LicenseDetailDrawerProps {
  license: License | null;
  onClose: () => void;
  onRefresh: () => void;
}

export const LicenseDetailDrawer: React.FC<LicenseDetailDrawerProps> = ({
  license,
  onClose,
  onRefresh,
}) => {
  const [activations, setActivations] = useState<Activation[]>([]);
  const [events, setEvents] = useState<LicenseEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'devices' | 'history'>('details');
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editMaxActivations, setEditMaxActivations] = useState(1);
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState<LicenseStatus>('ACTIVE');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    if (license) {
      loadData(license.id);
      setEditName(license.customerName);
      setEditEmail(license.customerEmail);
      setEditMaxActivations(license.maxActivations);
      setEditNotes(license.notes || '');
      setEditStatus(license.status);
      setIsEditing(false);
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

  const handleSaveLicenseEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const updated = await api.updateLicense(license.id, {
        customerName: editName.trim(),
        customerEmail: editEmail.trim(),
        maxActivations: Number(editMaxActivations),
        notes: editNotes.trim() || undefined,
        status: editStatus,
      });
      setActionMessage('License details updated successfully!');
      setIsEditing(false);
      onRefresh();
      loadData(license.id);
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to update license');
    } finally {
      setSavingEdit(false);
    }
  };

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

              {/* Edit License Form or View */}
              {isEditing ? (
                <form onSubmit={handleSaveLicenseEdit} className="p-4 bg-slate-950 rounded-xl border border-amber-500/40 space-y-3 text-xs">
                  <div className="font-bold text-amber-400 flex items-center space-x-1.5 pb-2 border-b border-slate-800">
                    <Edit2 className="w-4 h-4" />
                    <span>Edit License Parameters</span>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Customer / Organization Name</label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Customer Email</label>
                    <input
                      type="email"
                      required
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Max Seats (Consoles)</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        required
                        value={editMaxActivations}
                        onChange={(e) => setEditMaxActivations(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">License Status</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as LicenseStatus)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white"
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                        <option value="REVOKED">REVOKED</option>
                        <option value="EXPIRED">EXPIRED</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Admin Notes</label>
                    <textarea
                      rows={2}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white"
                      placeholder="Add order notes or desk assignment info..."
                    />
                  </div>

                  <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingEdit}
                      className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center space-x-1"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingEdit ? 'Saving...' : 'Save Updates'}</span>
                    </button>
                  </div>
                </form>
              ) : null}

              {/* Controls */}
              <div className="pt-4 border-t border-slate-800 space-y-2">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Management Actions</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setIsEditing(!isEditing)}
                    className="px-3 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-semibold rounded-lg text-xs transition border border-amber-500/40 flex items-center space-x-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>{isEditing ? 'Close Editor' : 'Edit License Details'}</span>
                  </button>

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
