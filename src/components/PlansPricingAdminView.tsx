import React, { useState, useEffect } from 'react';
import { api } from '../lib/api.js';
import { Plan, LicenseType } from '../types/index.js';
import {
  DollarSign,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Tag,
  Laptop,
  Check,
  X,
  RefreshCw,
  Eye,
  Sliders,
} from 'lucide-react';

export const PlansPricingAdminView: React.FC = () => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Razorpay Gateway Settings
  const [gatewaySettings, setGatewaySettings] = useState<{
    razorpayKeyId: string;
    razorpayKeySecret: string;
    razorpayKeySecretMasked?: string;
    razorpayMode: 'test' | 'live';
    currency: 'USD' | 'INR';
  }>({
    razorpayKeyId: 'rzp_test_SSPatchPro2026',
    razorpayKeySecret: '',
    razorpayMode: 'live',
    currency: 'USD',
  });
  const [showSecretInput, setShowSecretInput] = useState(false);
  const [savingGateway, setSavingGateway] = useState(false);
  const [gatewayFeedback, setGatewayFeedback] = useState<string | null>(null);

  // Form state for edit/create
  const [formData, setFormData] = useState<{
    id: string;
    name: string;
    price: number;
    inrPrice: number;
    currency: string;
    billing: string;
    duration: string;
    maxActivations: number;
    licenseType: LicenseType;
    popular: boolean;
    badge: string;
    description: string;
    features: string[];
    newFeatureText: string;
  }>({
    id: '',
    name: '',
    price: 49,
    inrPrice: 4100,
    currency: 'USD',
    billing: 'per year',
    duration: '1 Year',
    maxActivations: 1,
    licenseType: 'ANNUAL',
    popular: false,
    badge: '',
    description: '',
    features: [],
    newFeatureText: '',
  });

  const loadPlans = async () => {
    setLoading(true);
    try {
      const data = await api.adminGetPlans();
      setPlans(data);
    } catch (err: any) {
      setFeedback({ type: 'error', message: 'Failed to load plans: ' + (err.message || 'Unknown error') });
    } finally {
      setLoading(false);
    }
  };

  const loadGatewaySettings = async () => {
    try {
      const res = await api.adminGetSettings();
      if (res.success && res.settings) {
        setGatewaySettings({
          razorpayKeyId: res.settings.razorpayKeyId || '',
          razorpayKeySecret: '',
          razorpayKeySecretMasked: res.settings.razorpayKeySecretMasked || '',
          razorpayMode: res.settings.razorpayMode || 'live',
          currency: res.settings.currency || 'USD',
        });
      }
    } catch (_) {}
  };

  useEffect(() => {
    loadPlans();
    loadGatewaySettings();
  }, []);

  const handleSaveGatewaySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGateway(true);
    setGatewayFeedback(null);
    try {
      const payload: any = {
        razorpayKeyId: gatewaySettings.razorpayKeyId.trim(),
        razorpayMode: gatewaySettings.razorpayMode,
        currency: gatewaySettings.currency,
      };
      if (gatewaySettings.razorpayKeySecret.trim()) {
        payload.razorpayKeySecret = gatewaySettings.razorpayKeySecret.trim();
      }
      const res = await api.adminUpdateSettings(payload);
      if (res.success) {
        setGatewayFeedback('Razorpay configuration updated! Live checkout will now accept payments through this account.');
        setTimeout(() => setGatewayFeedback(null), 5000);
        await loadGatewaySettings();
      } else {
        setGatewayFeedback(res.message || 'Failed to update gateway settings');
      }
    } catch (err: any) {
      setGatewayFeedback('Error updating settings: ' + err.message);
    } finally {
      setSavingGateway(false);
    }
  };

  const openCreateModal = () => {
    setIsCreating(true);
    setEditingPlan(null);
    setFormData({
      id: `plan-${Date.now().toString().slice(-4)}`,
      name: 'New Custom Tier',
      price: 79,
      inrPrice: 6500,
      currency: 'USD',
      billing: 'per year',
      duration: '1 Year',
      maxActivations: 2,
      licenseType: 'ANNUAL',
      popular: false,
      badge: '',
      description: 'Custom lighting programmer tier for multi-desk setups.',
      features: [
        '2 grandMA3 Console / onPC seats',
        'Auto-patching engine with offset control',
        'Full customer support & updates',
      ],
      newFeatureText: '',
    });
  };

  const openEditModal = (plan: Plan) => {
    setIsCreating(false);
    setEditingPlan(plan);
    setFormData({
      id: plan.id,
      name: plan.name,
      price: plan.price,
      inrPrice: plan.inrPrice !== undefined ? plan.inrPrice : Math.round(plan.price * 83),
      currency: plan.currency || 'USD',
      billing: plan.billing || 'per year',
      duration: plan.duration || '1 Year',
      maxActivations: plan.maxActivations || 1,
      licenseType: plan.licenseType || 'ANNUAL',
      popular: Boolean(plan.popular),
      badge: plan.badge || '',
      description: plan.description || '',
      features: [...(plan.features || [])],
      newFeatureText: '',
    });
  };

  const handleAddFeature = () => {
    if (!formData.newFeatureText.trim()) return;
    setFormData({
      ...formData,
      features: [...formData.features, formData.newFeatureText.trim()],
      newFeatureText: '',
    });
  };

  const handleRemoveFeature = (index: number) => {
    setFormData({
      ...formData,
      features: formData.features.filter((_, i) => i !== index),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      if (isCreating) {
        const payload = {
          id: formData.id.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
          name: formData.name,
          price: Number(formData.price),
          inrPrice: Number(formData.inrPrice),
          currency: formData.currency,
          billing: formData.billing,
          duration: formData.duration,
          maxActivations: Number(formData.maxActivations),
          licenseType: formData.licenseType,
          popular: formData.popular,
          badge: formData.badge || undefined,
          description: formData.description,
          features: formData.features,
        };
        const res = await api.adminCreatePlan(payload);
        if (res.success) {
          setFeedback({ type: 'success', message: `Plan '${res.plan.name}' created successfully! Live in store.` });
          setIsCreating(false);
          await loadPlans();
        } else {
          setFeedback({ type: 'error', message: res.message || 'Failed to create plan' });
        }
      } else if (editingPlan) {
        const updates = {
          name: formData.name,
          price: Number(formData.price),
          inrPrice: Number(formData.inrPrice),
          currency: formData.currency,
          billing: formData.billing,
          duration: formData.duration,
          maxActivations: Number(formData.maxActivations),
          licenseType: formData.licenseType,
          popular: formData.popular,
          badge: formData.badge || undefined,
          description: formData.description,
          features: formData.features,
        };
        const res = await api.adminUpdatePlan(editingPlan.id, updates);
        if (res.success) {
          setFeedback({ type: 'success', message: `Plan '${res.plan.name}' updated! Changes deployed live immediately.` });
          setEditingPlan(null);
          await loadPlans();
        } else {
          setFeedback({ type: 'error', message: res.message || 'Failed to update plan' });
        }
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Operation failed' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (plan: Plan) => {
    if (!window.confirm(`Are you sure you want to delete the plan '${plan.name}'? Existing issued licenses will remain active, but customers cannot purchase this plan anymore.`)) {
      return;
    }

    try {
      const res = await api.adminDeletePlan(plan.id);
      if (res.success) {
        setFeedback({ type: 'success', message: `Plan '${plan.name}' deleted from store.` });
        await loadPlans();
      } else {
        setFeedback({ type: 'error', message: res.message || 'Failed to delete plan' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete plan' });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl">
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <DollarSign className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">Commercial Pricing & Plans Manager</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Edit live pricing (USD & INR), hardware seat allocations, license duration, and features. Changes sync immediately with the User Portal and Razorpay gateway.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={loadPlans}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs flex items-center space-x-1.5 transition"
            title="Refresh Plans"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={openCreateModal}
            className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold rounded-xl text-xs shadow-lg shadow-orange-500/20 transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Plan</span>
          </button>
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
            {feedback.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Razorpay Gateway Configuration Card */}
      <div className="bg-slate-900 border border-blue-500/30 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-800 gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Razorpay Payment Gateway Settings</h3>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${
                  gatewaySettings.razorpayMode === 'live'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                }`}>
                  {gatewaySettings.razorpayMode} Mode
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Configure your Razorpay merchant credentials to accept payments via UPI, Cards, and NetBanking across INR & USD.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-400">Status:</span>
            <span className="flex items-center space-x-1 text-emerald-400 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Checkout Live & Connected</span>
            </span>
          </div>
        </div>

        {gatewayFeedback && (
          <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs text-blue-300 flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-blue-400 shrink-0" />
            <span>{gatewayFeedback}</span>
          </div>
        )}

        <form onSubmit={handleSaveGatewaySettings} className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Razorpay Key ID</label>
            <input
              type="text"
              required
              value={gatewaySettings.razorpayKeyId}
              onChange={(e) => setGatewaySettings({ ...gatewaySettings, razorpayKeyId: e.target.value })}
              placeholder="rzp_live_... or rzp_test_..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-slate-300 font-semibold">Razorpay Key Secret</label>
              <button
                type="button"
                onClick={() => setShowSecretInput(!showSecretInput)}
                className="text-[10px] text-blue-400 hover:underline"
              >
                {showSecretInput ? 'Hide' : 'Change Secret'}
              </button>
            </div>
            {showSecretInput ? (
              <input
                type="password"
                value={gatewaySettings.razorpayKeySecret}
                onChange={(e) => setGatewaySettings({ ...gatewaySettings, razorpayKeySecret: e.target.value })}
                placeholder="Enter new Razorpay Secret"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
              />
            ) : (
              <input
                type="text"
                disabled
                value={gatewaySettings.razorpayKeySecretMasked || '••••••••••••••••'}
                className="w-full bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2 text-slate-500 font-mono"
              />
            )}
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Operating Mode</label>
            <select
              value={gatewaySettings.razorpayMode}
              onChange={(e) => setGatewaySettings({ ...gatewaySettings, razorpayMode: e.target.value as any })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            >
              <option value="live">Live Production (Real Payment Capture)</option>
              <option value="test">Test Sandbox</option>
            </select>
          </div>

          <div className="flex items-end space-x-2">
            <button
              type="submit"
              disabled={savingGateway}
              className="w-full py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition disabled:opacity-50 flex items-center justify-center space-x-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              <span>{savingGateway ? 'Saving...' : 'Save Razorpay Settings'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Plans Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-slate-900 border border-slate-800 animate-pulse p-6" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => {
            const isFree = plan.price === 0;
            return (
              <div
                key={plan.id}
                className={`relative rounded-2xl border transition-all duration-200 flex flex-col justify-between bg-slate-900/90 backdrop-blur ${
                  plan.popular
                    ? 'border-amber-500/50 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/30'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Top Badge */}
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold text-[10px] tracking-wider uppercase shadow-md flex items-center space-x-1">
                    <Sparkles className="w-3 h-3" />
                    <span>{plan.badge || 'POPULAR'}</span>
                  </div>
                )}

                <div className="p-6">
                  {/* Plan Identifier & Seats */}
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span className="font-mono text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-300">
                      ID: {plan.id}
                    </span>
                    <span className="flex items-center space-x-1 text-amber-400/90 font-medium">
                      <Laptop className="w-3.5 h-3.5" />
                      <span>{plan.maxActivations} {plan.maxActivations === 1 ? 'Console' : 'Consoles'}</span>
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white tracking-tight">{plan.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 min-h-[36px] line-clamp-2">{plan.description}</p>

                  {/* Price Block */}
                  <div className="mt-4 p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
                    <div className="flex items-baseline space-x-2">
                      <span className="text-3xl font-extrabold text-white">
                        {isFree ? 'Free' : `$${plan.price}`}
                      </span>
                      {!isFree && (
                        <span className="text-xs text-slate-400 font-medium">/ {plan.billing}</span>
                      )}
                    </div>
                    {!isFree && plan.inrPrice && (
                      <div className="text-[11px] text-amber-400/80 font-mono mt-0.5">
                        Razorpay INR: ₹{plan.inrPrice.toLocaleString('en-IN')}
                      </div>
                    )}
                    <div className="text-[10px] text-slate-500 mt-1">
                      Type: <span className="text-slate-300 font-semibold">{plan.licenseType}</span> • Duration: <span className="text-slate-300">{plan.duration}</span>
                    </div>
                  </div>

                  {/* Features List */}
                  <div className="mt-4 space-y-2">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Features ({plan.features?.length || 0}):</div>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {(plan.features || []).slice(0, 4).map((feat, idx) => (
                        <li key={idx} className="flex items-start space-x-2">
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span className="text-[11px] leading-tight text-slate-300">{feat}</span>
                        </li>
                      ))}
                      {(plan.features?.length || 0) > 4 && (
                        <li className="text-[10px] text-slate-500 pl-5">
                          + {plan.features.length - 4} more features
                        </li>
                      )}
                    </ul>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="p-4 bg-slate-950/60 border-t border-slate-800/80 flex items-center justify-between gap-2 rounded-b-2xl">
                  <button
                    onClick={() => openEditModal(plan)}
                    className="flex-1 flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-semibold transition"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Price & Tier</span>
                  </button>

                  <button
                    onClick={() => handleDelete(plan)}
                    className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition"
                    title="Delete Plan"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit / Create Plan Modal */}
      {(isCreating || editingPlan) && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-6 sm:p-8 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {isCreating ? 'Create Commercial Plan' : `Edit Plan: ${editingPlan?.name}`}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Set prices, Razorpay conversion, seats, and features displayed to users.
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsCreating(false);
                  setEditingPlan(null);
                }}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 mt-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Plan ID */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Plan Slug / Identifier ID
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!isCreating}
                    value={formData.id}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500 disabled:opacity-50"
                    placeholder="e.g. touring-pro"
                  />
                  <span className="text-[10px] text-slate-500">Unique alphanumeric key used in checkout</span>
                </div>

                {/* Display Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Plan Display Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    placeholder="e.g. Touring Pro Perpetual"
                  />
                </div>
              </div>

              {/* Pricing Row: USD & INR */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
                <div>
                  <label className="block text-xs font-semibold text-amber-400 mb-1">USD Price ($)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-slate-400 text-xs">$</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={formData.price}
                      onChange={(e) => {
                        const usd = Number(e.target.value);
                        setFormData({
                          ...formData,
                          price: usd,
                          inrPrice: Math.round(usd * 83),
                        });
                      }}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-7 pr-3 py-2 text-xs text-white font-bold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Razorpay INR Price (₹)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-slate-400 text-xs">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={formData.inrPrice}
                      onChange={(e) => setFormData({ ...formData, inrPrice: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-7 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Billing Interval</label>
                  <input
                    type="text"
                    required
                    value={formData.billing}
                    onChange={(e) => setFormData({ ...formData, billing: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    placeholder="e.g. per year, lifetime, one-time"
                  />
                </div>
              </div>

              {/* Technical Limits Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Max Console Seats
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={formData.maxActivations}
                    onChange={(e) => setFormData({ ...formData, maxActivations: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                  <span className="text-[10px] text-slate-500">Allowed simultaneous grandMA3 hardware binding</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">License Type</label>
                  <select
                    value={formData.licenseType}
                    onChange={(e) => setFormData({ ...formData, licenseType: e.target.value as LicenseType })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="ANNUAL">ANNUAL (Subscription)</option>
                    <option value="PERPETUAL">PERPETUAL (Lifetime)</option>
                    <option value="STUDIO">STUDIO (Studio/Rental)</option>
                    <option value="ENTERPRISE">ENTERPRISE (Fleet)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Duration Label</label>
                  <input
                    type="text"
                    required
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    placeholder="e.g. 1 Year, Perpetual, 30 Days"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Plan Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  placeholder="Short tagline explaining target users and main value proposition"
                />
              </div>

              {/* Badges & Highlight */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center space-x-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <input
                    type="checkbox"
                    id="popularCheck"
                    checked={formData.popular}
                    onChange={(e) => setFormData({ ...formData, popular: e.target.checked })}
                    className="rounded border-slate-700 text-amber-500 focus:ring-amber-500 w-4 h-4 bg-slate-900"
                  />
                  <label htmlFor="popularCheck" className="text-xs font-medium text-slate-300 cursor-pointer">
                    Highlight as &quot;Popular&quot; card in Store
                  </label>
                </div>

                <div>
                  <input
                    type="text"
                    value={formData.badge}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                    placeholder="Custom Badge Tag (e.g. BEST VALUE)"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Features List Builder */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Feature Bullet Points ({formData.features.length})
                </label>
                <div className="flex items-center space-x-2 mb-2">
                  <input
                    type="text"
                    value={formData.newFeatureText}
                    onChange={(e) => setFormData({ ...formData, newFeatureText: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFeature();
                      }
                    }}
                    placeholder="Type a feature and press Enter or Add..."
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddFeature}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 font-semibold text-xs border border-slate-700"
                  >
                    Add Feature
                  </button>
                </div>

                <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 rounded-xl bg-slate-950/60 border border-slate-800">
                  {formData.features.length === 0 ? (
                    <div className="text-xs text-slate-500 italic p-2">No features added yet.</div>
                  ) : (
                    formData.features.map((feat, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200"
                      >
                        <div className="flex items-center space-x-2">
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{feat}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFeature(index)}
                          className="text-slate-500 hover:text-rose-400 p-1"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setEditingPlan(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold text-xs shadow-lg shadow-orange-500/20 disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      <span>{isCreating ? 'Create Plan Now' : 'Save & Publish Live'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
