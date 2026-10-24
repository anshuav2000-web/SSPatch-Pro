import React, { useState } from 'react';
import { Shield, Lock, AlertCircle, Sparkles } from 'lucide-react';
import { api } from '../lib/api.js';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdminLoginSuccess: () => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onAdminLoginSuccess,
}) => {
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminKey, setAdminKey] = useState('');
  const [useKeyMode, setUseKeyMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await api.adminLogin({
        email: useKeyMode ? undefined : adminEmail.trim(),
        password: useKeyMode ? undefined : adminPassword,
        adminKey: useKeyMode ? adminKey.trim() : undefined,
      });

      if (res.success) {
        onAdminLoginSuccess();
        onClose();
      } else {
        setError(res.message || 'Invalid administrator credentials.');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication error.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAutoFillDemoAdmin = () => {
    setUseKeyMode(false);
    setAdminEmail('admin@sspatchpro.com');
    setAdminPassword('AdminPass2026!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border-2 border-amber-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Administrator Access</h3>
              <p className="text-[11px] text-slate-400">Restricted to authorized system operators</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {!useKeyMode ? (
            <>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Admin Email *</label>
                <input
                  type="email"
                  required
                  placeholder="admin@sspatchpro.com"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Admin Password *</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Master Admin Secret Key *</label>
              <input
                type="password"
                required
                placeholder="Enter master admin key..."
                value={adminKey}
                onChange={(e) => setAdminKey(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
            <button
              type="button"
              onClick={() => setUseKeyMode(!useKeyMode)}
              className="hover:text-amber-400 underline"
            >
              {useKeyMode ? 'Sign in with Email & Password' : 'Sign in with Master Admin Key'}
            </button>
            <button
              type="button"
              onClick={handleAutoFillDemoAdmin}
              className="text-amber-400 hover:underline font-semibold"
            >
              ⚡ Auto-Fill Demo Admin
            </button>
          </div>

          <div className="flex items-center space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl transition shadow-md disabled:opacity-50 flex items-center justify-center space-x-1.5"
            >
              <Lock className="w-4 h-4" />
              <span>{isLoading ? 'Verifying...' : 'Unlock Admin Console'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
