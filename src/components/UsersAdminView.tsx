import React, { useState, useEffect } from 'react';
import { api } from '../lib/api.js';
import { UserAccount, LicenseType, License } from '../types/index.js';
import {
  Users,
  UserCheck,
  Shield,
  Plus,
  Search,
  Key,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Lock,
  Mail,
  Building,
  RefreshCw,
  X,
  Copy,
  Laptop,
  Calendar,
  ExternalLink,
} from 'lucide-react';

interface UsersAdminViewProps {
  onRefreshAll?: () => void;
}

export const UsersAdminView: React.FC<UsersAdminViewProps> = ({
  onRefreshAll,
}) => {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'USER' | 'ADMIN'>('ALL');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [grantingUser, setGrantingUser] = useState<UserAccount | null>(null);
  const [viewingUser, setViewingUser] = useState<UserAccount | null>(null);

  // Create form state
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    company: '',
    role: 'USER' as 'USER' | 'ADMIN',
  });

  // Edit form state
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    company: '',
    role: 'USER' as 'USER' | 'ADMIN',
    newPassword: '',
  });

  // Grant License form state
  const [grantForm, setGrantForm] = useState<{
    licenseType: LicenseType;
    maxActivations: number;
    durationDays: number | null;
    notes: string;
  }>({
    licenseType: 'PERPETUAL',
    maxActivations: 3,
    durationDays: null,
    notes: '',
  });
  const [grantedKeyReceipt, setGrantedKeyReceipt] = useState<{ key: string; user: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await api.adminGetUsers();
      setUsers(data);
    } catch (err: any) {
      setFeedback({ type: 'error', message: 'Failed to load users: ' + (err.message || 'Unknown error') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = u.name?.toLowerCase().includes(q);
      const matchEmail = u.email?.toLowerCase().includes(q);
      const matchCompany = u.company?.toLowerCase().includes(q);
      return matchName || matchEmail || matchCompany;
    }
    return true;
  });

  const totalUsers = users.length;
  const adminCount = users.filter((u) => u.role === 'ADMIN').length;
  const customerCount = users.filter((u) => u.role === 'USER').length;
  const licensedUsers = users.filter((u) => u.activeLicensesCount > 0).length;

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await api.adminCreateUser(createForm);
      if (res.success) {
        setFeedback({ type: 'success', message: `User '${createForm.name}' (${createForm.email}) created successfully!` });
        setIsCreateOpen(false);
        setCreateForm({ name: '', email: '', password: '', company: '', role: 'USER' });
        await loadUsers();
      } else {
        setFeedback({ type: 'error', message: res.message || 'Failed to create user' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Operation failed' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const updates: any = {
        name: editForm.name,
        email: editForm.email,
        company: editForm.company,
        role: editForm.role,
      };
      if (editForm.newPassword.trim()) {
        updates.password = editForm.newPassword.trim();
      }
      const res = await api.adminUpdateUser(editingUser.id, updates);
      if (res.success) {
        setFeedback({ type: 'success', message: `User '${editForm.name}' updated successfully!` });
        setEditingUser(null);
        await loadUsers();
      } else {
        setFeedback({ type: 'error', message: res.message || 'Failed to update user' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Operation failed' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = async (user: UserAccount) => {
    if (!window.confirm(`Are you sure you want to delete user '${user.name}' (${user.email})?`)) {
      return;
    }
    try {
      const res = await api.adminDeleteUser(user.id);
      if (res.success) {
        setFeedback({ type: 'success', message: `User '${user.email}' deleted.` });
        await loadUsers();
      } else {
        setFeedback({ type: 'error', message: res.message || 'Failed to delete user' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete user' });
    }
  };

  const handleGrantLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantingUser) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await api.adminGrantUserLicense(grantingUser.id, {
        licenseType: grantForm.licenseType,
        maxActivations: Number(grantForm.maxActivations),
        durationDays: grantForm.durationDays,
        notes: grantForm.notes || `Granted by admin to ${grantingUser.name}`,
      });
      if (res.success && res.rawKey) {
        setGrantedKeyReceipt({ key: res.rawKey, user: grantingUser.name });
        setFeedback({
          type: 'success',
          message: `Commercial license successfully issued and assigned to ${grantingUser.name}!`,
        });
        setGrantingUser(null);
        await loadUsers();
        if (onRefreshAll) onRefreshAll();
      } else {
        setFeedback({ type: 'error', message: res.message || 'Failed to grant license' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to grant license' });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl">
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">User & Customer Accounts Manager</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Complete administration of registered lighting programmers, rental houses, and administrators. Grant licenses, reset credentials, and audit client profiles.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={loadUsers}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs flex items-center space-x-1.5 transition"
            title="Refresh Users"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold rounded-xl text-xs shadow-lg shadow-orange-500/20 transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add User Account</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400 font-medium">Total Registered</div>
          <div className="text-2xl font-extrabold text-white mt-1">{totalUsers}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Database user records</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-emerald-400 font-medium">Licensed Customers</div>
          <div className="text-2xl font-extrabold text-white mt-1">{licensedUsers}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Have active license keys</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-blue-400 font-medium">Standard Users</div>
          <div className="text-2xl font-extrabold text-white mt-1">{customerCount}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Customer portal accounts</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-xs text-amber-400 font-medium">System Admins</div>
          <div className="text-2xl font-extrabold text-white mt-1">{adminCount}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Full console privileges</div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs flex items-center justify-between border ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <div className="flex items-center space-x-2">
            {feedback.type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Instant License Receipt Notice */}
      {grantedKeyReceipt && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/80 to-slate-900 border border-emerald-500/40 shadow-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Commercial License Granted to {grantedKeyReceipt.user}!</span>
            </div>
            <p className="text-xs text-slate-300">
              Provide this key to the operator or copy it directly into grandMA3.
            </p>
            <div className="mt-2 font-mono font-bold text-amber-300 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800 inline-block text-xs select-all">
              {grantedKeyReceipt.key}
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                navigator.clipboard.writeText(grantedKeyReceipt.key);
                setCopiedKey(true);
                setTimeout(() => setCopiedKey(false), 2000);
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold flex items-center space-x-1.5 transition"
            >
              {copiedKey ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey ? 'Copied Key!' : 'Copy Key'}</span>
            </button>

            <button
              onClick={() => setGrantedKeyReceipt(null)}
              className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by name, email, or company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <span className="text-xs text-slate-400">Role:</span>
          {(['ALL', 'USER', 'ADMIN'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                roleFilter === r
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">User / Account</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Commercial Licenses</th>
                <th className="py-3.5 px-4">Last Activity</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto text-amber-500 mb-2" />
                    Loading user records...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    No users matching criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isAdminRole = u.role === 'ADMIN';
                  return (
                    <tr key={u.id} className="hover:bg-slate-800/40 transition">
                      {/* Name / Email */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs uppercase shrink-0 ${
                            isAdminRole
                              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                              : 'bg-slate-800 text-slate-300 border border-slate-700'
                          }`}>
                            {u.name?.charAt(0) || 'U'}
                          </div>
                          <div>
                            <div className="font-bold text-white flex items-center space-x-1.5">
                              <span>{u.name}</span>
                              {u.company && (
                                <span className="text-[10px] text-slate-400 font-normal">
                                  • {u.company}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5">{u.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase ${
                          isAdminRole
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}>
                          {isAdminRole ? <Shield className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                          <span>{u.role}</span>
                        </span>
                      </td>

                      {/* Licenses */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            u.activeLicensesCount > 0
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                              : 'bg-slate-800 text-slate-500'
                          }`}>
                            {u.activeLicensesCount} Active Key{u.activeLicensesCount === 1 ? '' : 's'}
                          </span>

                          {u.licensesCount > 0 && (
                            <button
                              onClick={() => setViewingUser(u)}
                              className="text-[10px] text-amber-400 hover:underline"
                            >
                              View ({u.licensesCount})
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Activity */}
                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        <div>Created: {new Date(u.createdAt).toLocaleDateString()}</div>
                        <div className="text-[10px] text-slate-500">
                          Login: {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : 'Never'}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center space-x-1.5">
                          <button
                            onClick={() => {
                              setGrantingUser(u);
                              setGrantForm({
                                licenseType: 'PERPETUAL',
                                maxActivations: 3,
                                durationDays: null,
                                notes: `Granted by admin to ${u.name}`,
                              });
                            }}
                            className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/20 text-xs font-semibold flex items-center space-x-1"
                            title="Issue commercial license to this user"
                          >
                            <Key className="w-3.5 h-3.5" />
                            <span className="hidden md:inline text-[11px]">Grant Key</span>
                          </button>

                          <button
                            onClick={() => {
                              setEditingUser(u);
                              setEditForm({
                                name: u.name,
                                email: u.email,
                                company: u.company || '',
                                role: u.role,
                                newPassword: '',
                              });
                            }}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs"
                            title="Edit user profile & password"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteUser(u)}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs"
                            title="Delete user account"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* Grant License Modal */}
      {grantingUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Issue License Directly</h3>
                  <p className="text-xs text-slate-400">To {grantingUser.name} ({grantingUser.email})</p>
                </div>
              </div>
              <button onClick={() => setGrantingUser(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGrantLicense} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">License Tier / Type</label>
                <select
                  value={grantForm.licenseType}
                  onChange={(e) => {
                    const t = e.target.value as LicenseType;
                    setGrantForm({
                      ...grantForm,
                      licenseType: t,
                      maxActivations: t === 'PERPETUAL' ? 3 : t === 'ENTERPRISE' ? 10 : 1,
                      durationDays: t === 'ANNUAL' ? 365 : null,
                    });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="ANNUAL">ANNUAL Subscription (1 Year, 1 Seat)</option>
                  <option value="PERPETUAL">PERPETUAL Touring Pro (Lifetime, 3 Seats)</option>
                  <option value="ENTERPRISE">ENTERPRISE Master (Fleet, 10 Seats)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Max Console Seats</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={grantForm.maxActivations}
                    onChange={(e) => setGrantForm({ ...grantForm, maxActivations: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Validity Days</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Lifetime (Blank)"
                    value={grantForm.durationDays || ''}
                    onChange={(e) => setGrantForm({ ...grantForm, durationDays: e.target.value ? Number(e.target.value) : null })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Internal Reference Notes</label>
                <input
                  type="text"
                  value={grantForm.notes}
                  onChange={(e) => setGrantForm({ ...grantForm, notes: e.target.value })}
                  placeholder="e.g. VIP festival programmer pass, invoice #904"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setGrantingUser(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition flex items-center space-x-1.5"
                >
                  {actionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Generate & Grant</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Edit User: {editingUser.name}</h3>
              <button onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditUser} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Company / Production Fleet</label>
                <input
                  type="text"
                  value={editForm.company}
                  onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Account Role</label>
                <select
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value as 'USER' | 'ADMIN' })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="USER">Standard User / Customer</option>
                  <option value="ADMIN">System Administrator (Console Access)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Reset Password (Leave blank to keep current)
                </label>
                <input
                  type="password"
                  placeholder="Enter new password (min 6 characters)..."
                  value={editForm.newPassword}
                  onChange={(e) => setEditForm({ ...editForm, newPassword: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition"
                >
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Create New User Account</h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Touring"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. alex@lighting-tour.com"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  placeholder="Minimum 6 characters"
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Company / Organization</label>
                <input
                  type="text"
                  placeholder="e.g. PRG Live Staging"
                  value={createForm.company}
                  onChange={(e) => setCreateForm({ ...createForm, company: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Role</label>
                <select
                  value={createForm.role}
                  onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as 'USER' | 'ADMIN' })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="USER">Customer / Lighting Programmer</option>
                  <option value="ADMIN">System Administrator</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold transition"
                >
                  {actionLoading ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View User Licenses Modal */}
      {viewingUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Licenses for {viewingUser.name}</h3>
                <p className="text-xs text-slate-400">{viewingUser.email}</p>
              </div>
              <button onClick={() => setViewingUser(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {viewingUser.licenses.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  No licenses owned by this account yet. Click &quot;Grant Key&quot; to issue one.
                </div>
              ) : (
                viewingUser.licenses.map((lic) => (
                  <div
                    key={lic.id}
                    className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-white">{lic.licenseType}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          lic.status === 'ACTIVE'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-rose-500/10 text-rose-400'
                        }`}>
                          {lic.status}
                        </span>
                        <span className="text-slate-500">ID: {lic.id}</span>
                      </div>

                      <div className="mt-1 font-mono text-amber-300 text-xs">
                        Key: {lic._rawKey || `••••-••••-••••-${lic.licenseKeyLast4}`}
                      </div>

                      <div className="text-[11px] text-slate-400 mt-1">
                        Seats: {lic.activationCount} / {lic.maxActivations} • Expires: {lic.expiresAt ? new Date(lic.expiresAt).toLocaleDateString() : 'Never'}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      {lic._rawKey && (
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(lic._rawKey!);
                            alert('Copied license key!');
                          }}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                          title="Copy key"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setViewingUser(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
