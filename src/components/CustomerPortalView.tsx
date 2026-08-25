import React, { useState } from 'react';
import { api } from '../lib/api.js';
import { Search, User, ShieldCheck, Laptop, Download, BookOpen, AlertCircle, Trash2, CheckCircle } from 'lucide-react';

export const CustomerPortalView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ license: any; activations: any[] } | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await api.portalLookup(query.trim());
      if (data.success) {
        setResult(data);
      } else {
        setError(data.message || 'No license found matching this query.');
      }
    } catch (err: any) {
      setError(err.message || 'Lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async (deviceId: string) => {
    if (!result?.license?.id) return;
    if (!confirm('Deactivate this console? This will release the activation seat immediately so you can activate another console.')) return;

    try {
      await api.portalDeactivate(result.license.id, deviceId);
      setActionSuccess('Device successfully deactivated! Seat released.');
      // Refresh lookup
      const data = await api.portalLookup(query.trim());
      if (data.success) setResult(data);
      setTimeout(() => setActionSuccess(null), 3500);
    } catch (err: any) {
      alert('Deactivation error: ' + err.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Card */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div className="flex items-center space-x-3 mb-2">
          <div className="p-2.5 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/30">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">SSPatch Pro Customer License Portal</h2>
            <p className="text-xs text-slate-400">Manage your grandMA3 console activations, download plugins, and check license status</p>
          </div>
        </div>

        {/* Lookup Form */}
        <form onSubmit={handleLookup} className="mt-5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            <input
              type="text"
              placeholder="Enter your License Key (SSP-...) or purchase Email..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl transition active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Find License'}
          </button>
        </form>

        {/* Quick Demo Fillers */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="font-medium text-slate-300">Quick demo fill:</span>
          <button
            type="button"
            onClick={() => { setQuery('sarah@skynet-lighting.com'); }}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:text-amber-400 transition text-[11px]"
          >
            📧 sarah@skynet-lighting.com
          </button>
          <button
            type="button"
            onClick={() => { setQuery('SSP-7K4P-X92M-8QZT-4R7N'); }}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:text-amber-400 font-mono transition text-[11px]"
          >
            🔑 SSP-7K4P-X92M-8QZT-4R7N (Annual)
          </button>
          <button
            type="button"
            onClick={() => { setQuery('marcus.vance@lxproductions.co.uk'); }}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:text-amber-400 transition text-[11px]"
          >
            📧 Marcus Vance (Perpetual)
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Success Notification */}
      {actionSuccess && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Results View */}
      {result && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* License Overview Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                    {result.license.licenseType}
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    {result.license.status}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mt-1">{result.license.customerName}</h3>
                <p className="text-xs text-slate-400">{result.license.customerEmail}</p>
              </div>

              {/* Downloads */}
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="/api/v1/download/plugin-xml"
                  download="SSPatchPro.xml"
                  className="flex items-center space-x-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition"
                  title="Standard grandMA3 UserPlugin XML"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>SSPatchPro.xml</span>
                </a>
                <a
                  href="/api/v1/download/plugin-lua"
                  download="SSPatchPro.lua"
                  className="flex items-center space-x-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition"
                  title="grandMA3 Lua Engine"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>SSPatchPro.lua</span>
                </a>
                <a
                  href="/api/v1/download/plugin-standalone-xml"
                  download="SSPatchPro_standalone.xml"
                  className="flex items-center space-x-1.5 px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-semibold rounded-lg border border-emerald-500/40 transition"
                  title="Self-contained all-in-one XML"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Standalone XML</span>
                </a>
              </div>
            </div>

            {/* Metric grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-slate-400 block mb-1">Seats Used</span>
                <span className="text-base font-bold font-mono text-white">
                  {result.license.activationCount} / {result.license.maxActivations} Consoles
                </span>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-slate-400 block mb-1">License Expiry</span>
                <span className="text-base font-bold text-white">
                  {result.license.expiresAt ? new Date(result.license.expiresAt).toLocaleDateString() : 'Never (Perpetual)'}
                </span>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 col-span-2 sm:col-span-1">
                <span className="text-slate-400 block mb-1">License Key (Last 4)</span>
                <span className="font-mono text-base font-bold text-amber-300">
                  ••••-••••-••••-{result.license.licenseKeyLast4}
                </span>
              </div>
            </div>
          </div>

          {/* Active Devices */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-4 flex items-center space-x-2">
              <Laptop className="w-4 h-4 text-amber-400" />
              <span>Connected grandMA3 Consoles</span>
            </h3>

            {result.activations.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No active consoles registered under this license yet.
              </p>
            ) : (
              <div className="space-y-3">
                {result.activations.map((act) => (
                  <div
                    key={act.id}
                    className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-white">{act.deviceName || 'grandMA3 Console'}</span>
                        <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${
                          act.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {act.status}
                        </span>
                      </div>
                      <div className="font-mono text-slate-400 mt-1">Device ID: {act.deviceId}</div>
                      <div className="text-slate-500 mt-0.5">Last Seen: {new Date(act.lastSeenAt).toLocaleString()}</div>
                    </div>

                    {act.status === 'ACTIVE' && (
                      <button
                        onClick={() => handleDeactivate(act.deviceId)}
                        className="flex items-center space-x-1.5 px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-lg text-xs font-semibold transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Deactivate Console</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
