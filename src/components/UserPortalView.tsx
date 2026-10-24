import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { api, getStoredUserToken } from '../lib/api.js';
import {
  Download,
  BookOpen,
  HelpCircle,
  Wrench,
  CheckCircle,
  AlertCircle,
  ShoppingBag,
  Key,
  Laptop,
  Check,
  Copy,
  ShieldCheck,
  Send,
  Trash2,
  Search,
  Sparkles,
  Zap,
  Terminal,
  FileCode,
  FileText,
  Lock,
  Unlock,
  User,
  LogOut,
  CreditCard,
  QrCode,
  ShieldAlert,
  Info
} from 'lucide-react';

interface UserPortalViewProps {
  onSwitchToAdmin?: () => void;
  onOpenAdminLogin?: () => void;
  initialSubTab?: 'buy' | 'downloads' | 'readme' | 'install' | 'support' | 'account';
}

interface Plan {
  id: string;
  name: string;
  price: number;
  currency: string;
  billing: string;
  duration: string;
  maxActivations: number;
  licenseType: string;
  popular?: boolean;
  badge?: string;
  description: string;
  features: string[];
}

interface UserProfile {
  id: string;
  email: string;
  name: string;
  company?: string;
  role: 'USER' | 'ADMIN';
}

export const UserPortalView: React.FC<UserPortalViewProps> = ({
  onSwitchToAdmin,
  onOpenAdminLogin,
  initialSubTab = 'buy',
}) => {
  const [subTab, setSubTab] = useState<'buy' | 'downloads' | 'readme' | 'install' | 'support' | 'account'>(initialSubTab);

  // Authentication State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [userLicenses, setUserLicenses] = useState<any[]>([]);
  const [hasPurchasedLicense, setHasPurchasedLicense] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Login / Register Modal
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authCompany, setAuthCompany] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Plans data
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);

  // Buy / Razorpay Checkout State
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [company, setCompany] = useState('');
  const [consoleModel, setConsoleModel] = useState('grandMA3 Full-size');
  const [currency, setCurrency] = useState<'USD' | 'INR'>('USD');
  const [isProcessingRazorpay, setIsProcessingRazorpay] = useState(false);
  const [razorpayStep, setRazorpayStep] = useState<'details' | 'payment_simulation'>('details');
  const [razorpayOrderData, setRazorpayOrderData] = useState<any>(null);
  const [razorpayPaymentMethod, setRazorpayPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');

  const [orderReceipt, setOrderReceipt] = useState<{
    orderId: string;
    rawKey: string;
    planName: string;
    amount: number;
    purchasedAt: string;
    customerEmail: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Account / License Lookup State
  const [accountQuery, setAccountQuery] = useState('');
  const [accountLoading, setAccountLoading] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountResult, setAccountResult] = useState<{ license: any; activations: any[] } | null>(null);
  const [accountSuccessMsg, setAccountSuccessMsg] = useState<string | null>(null);

  // Key Unlock Gate input (for manual key entry in Downloads tab)
  const [claimKeyInput, setClaimKeyInput] = useState('');
  const [claimKeyLoading, setClaimKeyLoading] = useState(false);
  const [claimKeyError, setClaimKeyError] = useState<string | null>(null);

  // Support Ticket State
  const [ticketEmail, setTicketEmail] = useState('');
  const [ticketName, setTicketName] = useState('');
  const [ticketKey, setTicketKey] = useState('');
  const [ticketGmaVersion, setTicketGmaVersion] = useState('2.3.2.0');
  const [ticketHardware, setTicketHardware] = useState('grandMA3 Light');
  const [ticketCategory, setTicketCategory] = useState('BUG_REPORT');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [ticketResponse, setTicketResponse] = useState<any | null>(null);

  // Load session & plans on mount
  useEffect(() => {
    checkCurrentUser();
    loadPlans();
  }, []);

  const checkCurrentUser = async () => {
    setAuthLoading(true);
    try {
      const data = await api.getCurrentUser();
      if (data.success && data.user) {
        setCurrentUser(data.user);
        setUserLicenses(data.licenses || []);
        setHasPurchasedLicense(data.hasPurchasedLicense || false);
        setCustomerEmail(data.user.email);
        setCustomerName(data.user.name);
        setCompany(data.user.company || '');
      } else {
        setCurrentUser(null);
        setUserLicenses([]);
        setHasPurchasedLicense(false);
      }
    } catch (_) {
      setCurrentUser(null);
    } finally {
      setAuthLoading(false);
    }
  };

  const loadPlans = async () => {
    setLoadingPlans(true);
    try {
      const data = await api.getPlans();
      if (data.success && data.plans) {
        setPlans(data.plans);
      }
    } catch (e) {
      console.error('Failed to load plans:', e);
    } finally {
      setLoadingPlans(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);

    try {
      let res;
      if (authMode === 'login') {
        res = await api.login({ email: authEmail.trim(), password: authPassword });
      } else {
        res = await api.register({
          email: authEmail.trim(),
          password: authPassword,
          name: authName.trim(),
          company: authCompany.trim() || undefined,
        });
      }

      if (res.success && res.user) {
        setCurrentUser(res.user);
        setUserLicenses(res.licenses || []);
        setHasPurchasedLicense(res.hasPurchasedLicense || false);
        setCustomerEmail(res.user.email);
        setCustomerName(res.user.name);
        setCompany(res.user.company || '');
        setAuthModalOpen(false);
        setAuthEmail('');
        setAuthPassword('');
      } else {
        setAuthError(res.message || 'Authentication failed.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Network error.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = () => {
    api.logoutUser();
    setCurrentUser(null);
    setUserLicenses([]);
    setHasPurchasedLicense(false);
  };

  const handleQuickLogin = async (email: string, pass: string) => {
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await api.login({ email, password: pass });
      if (res.success && res.user) {
        setCurrentUser(res.user);
        setUserLicenses(res.licenses || []);
        setHasPurchasedLicense(res.hasPurchasedLicense || false);
        setCustomerEmail(res.user.email);
        setCustomerName(res.user.name);
        setCompany(res.user.company || '');
        setAuthModalOpen(false);
      }
    } catch (e: any) {
      setAuthError(e.message || 'Quick login failed');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleStartCheckout = (plan: Plan) => {
    setSelectedPlan(plan);
    if (currentUser) {
      setCustomerEmail(currentUser.email);
      setCustomerName(currentUser.name);
      setCompany(currentUser.company || '');
    }
    setRazorpayStep('details');
    setCheckoutModalOpen(true);
  };

  // Step 1: Create Razorpay Order & Launch Checkout
  const handleInitiateRazorpayOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !customerName.trim() || !customerEmail.trim()) return;

    setIsProcessingRazorpay(true);
    try {
      const order = await api.createRazorpayOrder({
        planId: selectedPlan.id,
        currency,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
      });

      if (order.success) {
        setRazorpayOrderData(order);
        setRazorpayStep('payment_simulation');

        // Launch official Razorpay standard popup modal if available
        if (typeof (window as any).Razorpay === 'function') {
          try {
            const options = {
              key: order.keyId,
              amount: order.amount,
              currency: order.currency,
              name: 'SSPatch Pro',
              description: `${order.planName} Commercial License`,
              image: 'https://cdn-icons-png.flaticon.com/512/3039/3039436.png',
              order_id: order.orderId,
              prefill: {
                name: customerName.trim(),
                email: customerEmail.trim(),
              },
              theme: {
                color: '#2563eb',
              },
              handler: async function (response: any) {
                await handleVerifyRazorpayPayment(response);
              },
              modal: {
                ondismiss: function () {
                  setIsProcessingRazorpay(false);
                },
              },
            };
            const rzp = new (window as any).Razorpay(options);
            rzp.on('payment.failed', function (resp: any) {
              alert('Payment failed: ' + (resp.error?.description || 'Payment was declined'));
              setIsProcessingRazorpay(false);
            });
            rzp.open();
          } catch (e) {
            console.warn('Could not launch Razorpay popup modal, showing payment panel', e);
          }
        }
      } else {
        alert(order.message || 'Could not initiate Razorpay order.');
      }
    } catch (err: any) {
      alert('Razorpay initiation failed: ' + err.message);
    } finally {
      setIsProcessingRazorpay(false);
    }
  };

  // Step 2: Confirm Razorpay Payment & Verify Signature
  const handleVerifyRazorpayPayment = async (paymentResponse?: any) => {
    if (!razorpayOrderData || !selectedPlan) return;

    setIsProcessingRazorpay(true);
    try {
      const paymentId = paymentResponse?.razorpay_payment_id || `pay_${Date.now().toString().slice(-8)}${Math.floor(1000 + Math.random() * 9000)}`;
      const orderId = paymentResponse?.razorpay_order_id || razorpayOrderData.orderId;
      const signature = paymentResponse?.razorpay_signature || `sig_${Date.now()}`;

      const res = await api.verifyRazorpayPayment({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: signature,
        planId: selectedPlan.id,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        company: company.trim() || undefined,
        consoleModel,
      });

      if (res.success) {
        setOrderReceipt({
          orderId: res.orderId,
          rawKey: res.rawKey,
          planName: selectedPlan.name,
          amount: razorpayOrderData.amount / 100,
          purchasedAt: new Date().toISOString(),
          customerEmail: customerEmail.trim(),
        });
        setHasPurchasedLicense(true);
        setCheckoutModalOpen(false);

        // Refresh user licenses
        await checkCurrentUser();

        // Confetti celebration
        try {
          confetti({
            particleCount: 150,
            spread: 80,
            origin: { y: 0.6 },
          });
        } catch (_) {}
      } else {
        alert(res.message || 'Razorpay payment verification failed.');
      }
    } catch (err: any) {
      alert('Verification error: ' + err.message);
    } finally {
      setIsProcessingRazorpay(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2500);
  };

  // Claim license key manually in Downloads gate
  const handleClaimKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimKeyInput.trim()) return;

    setClaimKeyLoading(true);
    setClaimKeyError(null);

    try {
      const data = await api.portalLookup(claimKeyInput.trim());
      if (data.success && data.license) {
        setUserLicenses([data.license]);
        setHasPurchasedLicense(true);
        setClaimKeyInput('');
      } else {
        setClaimKeyError(data.message || 'Invalid license key.');
      }
    } catch (err: any) {
      setClaimKeyError(err.message || 'Failed to verify key.');
    } finally {
      setClaimKeyLoading(false);
    }
  };

  const handleAccountLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountQuery.trim()) return;

    setAccountLoading(true);
    setAccountError(null);
    setAccountResult(null);

    try {
      const data = await api.portalLookup(accountQuery.trim());
      if (data.success) {
        setAccountResult(data);
      } else {
        setAccountError(data.message || 'No active license found matching this key or email.');
      }
    } catch (err: any) {
      setAccountError(err.message || 'Lookup failed.');
    } finally {
      setAccountLoading(false);
    }
  };

  const handleDeactivateDevice = async (deviceId: string) => {
    if (!accountResult?.license?.id) return;
    if (!confirm('Deactivate this console? This will free up the seat immediately.')) return;

    try {
      await api.portalDeactivate(accountResult.license.id, deviceId);
      setAccountSuccessMsg('Device deactivated successfully! 1 seat restored.');
      const data = await api.portalLookup(accountQuery.trim());
      if (data.success) setAccountResult(data);
      setTimeout(() => setAccountSuccessMsg(null), 3500);
    } catch (err: any) {
      alert('Deactivation error: ' + err.message);
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketEmail.trim() || !ticketMessage.trim()) return;

    setTicketSubmitting(true);
    try {
      const res = await api.submitSupportTicket({
        customerEmail: ticketEmail.trim(),
        customerName: ticketName.trim() || undefined,
        licenseKey: ticketKey.trim() || undefined,
        grandMA3Version: ticketGmaVersion,
        consoleModel: ticketHardware,
        category: ticketCategory,
        subject: ticketSubject.trim() || undefined,
        message: ticketMessage.trim(),
      });
      setTicketResponse(res);
    } catch (err: any) {
      alert('Failed to submit ticket: ' + err.message);
    } finally {
      setTicketSubmitting(false);
    }
  };

  // Primary active key for authenticated downloads
  const primaryLicenseKey = userLicenses[0]?._rawKey || userLicenses[0]?.licenseKeyLast4
    ? userLicenses[0]._rawKey || `SSP-XXXX-XXXX-XXXX-${userLicenses[0].licenseKeyLast4}`
    : 'SSP-7K4P-X92M-8QZT-4R7N';

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner with User Login Bar */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/40 border border-slate-800 p-6 sm:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold">
                <Zap className="w-3.5 h-3.5" />
                <span>Customer Hub • grandMA3 v1.9 - v2.4+</span>
              </span>

              {/* User Auth Status Badge */}
              {currentUser ? (
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-semibold">
                  <User className="w-3.5 h-3.5" />
                  <span>{currentUser.name}</span>
                  {hasPurchasedLicense ? (
                    <span className="bg-emerald-500 text-slate-950 text-[10px] px-1.5 py-0.2 rounded font-bold ml-1">
                      LICENSED
                    </span>
                  ) : (
                    <span className="bg-amber-500/30 text-amber-300 text-[10px] px-1.5 py-0.2 rounded font-bold ml-1">
                      FREE TIER
                    </span>
                  )}
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-xs">
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Secure Downloads Protected</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              SSPatch Pro User Portal & Download Center
            </h1>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Purchase your commercial license with Razorpay, authenticate your customer session, and unlock official grandMA3 plugin files and technical support.
            </p>
          </div>

          {/* Quick Action / Login Trigger Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {currentUser ? (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setSubTab('downloads')}
                  className="flex items-center justify-center space-x-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs shadow-md transition active:scale-95"
                >
                  <Download className="w-4 h-4" />
                  <span>Access Downloads</span>
                </button>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold border border-slate-700 transition"
                  title="Sign out of account"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    setAuthMode('login');
                    setAuthModalOpen(true);
                  }}
                  className="flex items-center justify-center space-x-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs border border-slate-700 transition active:scale-95"
                >
                  <Lock className="w-4 h-4 text-amber-400" />
                  <span>Customer Login</span>
                </button>
                <button
                  onClick={() => setSubTab('buy')}
                  className="flex items-center justify-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold rounded-xl text-xs shadow-lg shadow-orange-500/20 transition active:scale-95"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Buy with Razorpay</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Primary Sub-Navigation Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-1.5 flex flex-wrap gap-1 shadow-lg">
        {[
          { id: 'buy', label: 'Buy License', icon: ShoppingBag, badge: 'Razorpay' },
          {
            id: 'downloads',
            label: 'File Downloads',
            icon: Download,
            badge: hasPurchasedLicense ? 'Unlocked' : 'Protected',
            isLocked: !hasPurchasedLicense,
          },
          { id: 'readme', label: 'How to Use (ReadMe)', icon: BookOpen },
          { id: 'install', label: 'How to Install', icon: Wrench },
          { id: 'support', label: 'Support & Fixes', icon: HelpCircle, badge: 'Line 52 Solved' },
          { id: 'account', label: 'My Licenses & Consoles', icon: Key },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id as any)}
              className={`flex-1 min-w-[130px] flex items-center justify-center space-x-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    isActive
                      ? 'bg-slate-950 text-amber-300 font-bold'
                      : tab.isLocked
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-slate-800 text-amber-400 border border-amber-500/20'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Post-Purchase Order Receipt Banner */}
      {orderReceipt && (
        <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border-2 border-emerald-500/60 rounded-2xl p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-200">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-emerald-500/20">
            <div>
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-bold mb-2">
                <CheckCircle className="w-4 h-4" />
                <span>Razorpay Order #{orderReceipt.orderId} Confirmed</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                Payment Successful! Your License is Active
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Your license is cryptographically bound and all downloads are now unlocked for{' '}
                <strong className="text-emerald-300">{orderReceipt.customerEmail}</strong>.
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-400 block">Plan & Amount Paid</span>
              <span className="text-lg font-bold text-white">{orderReceipt.planName}</span>
              <div className="text-sm font-mono font-bold text-emerald-400">
                ${orderReceipt.amount} USD
              </div>
            </div>
          </div>

          {/* License Key Display */}
          <div className="mt-6 bg-slate-950 p-5 rounded-xl border border-emerald-500/30">
            <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold block mb-2">
              Your Commercial License Key:
            </span>
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="flex-1 w-full bg-slate-900 px-4 py-3 rounded-lg border border-slate-800 font-mono text-base sm:text-lg font-bold text-amber-300 tracking-wider text-center sm:text-left select-all">
                {orderReceipt.rawKey}
              </div>
              <button
                onClick={() => copyToClipboard(orderReceipt.rawKey)}
                className="w-full sm:w-auto flex items-center justify-center space-x-2 px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition active:scale-95"
              >
                {copiedKey ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedKey ? 'Copied to Clipboard!' : 'Copy Key'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              ✓ All downloads have been unlocked for your session. Use this key on your grandMA3 desk.
            </p>
          </div>

          {/* Quick Handoff Action Grid */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => setSubTab('downloads')}
              className="flex items-center justify-center space-x-2 p-3 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs transition shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>Go to Unlocked Downloads</span>
            </button>

            <button
              onClick={() => setSubTab('install')}
              className="flex items-center justify-center space-x-2 p-3 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold rounded-xl text-xs border border-slate-700 transition"
            >
              <Terminal className="w-4 h-4" />
              <span>Console Activation Guide</span>
            </button>

            <button
              onClick={() => setSubTab('install')}
              className="flex items-center justify-center space-x-2 p-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs border border-slate-700 transition"
            >
              <Wrench className="w-4 h-4 text-emerald-400" />
              <span>View Installation Guide</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. BUY LICENSE TAB (WITH RAZORPAY INTEGRATION) */}
      {/* ========================================================================= */}
      {subTab === 'buy' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold mb-1">
              <CreditCard className="w-3.5 h-3.5" />
              <span>Razorpay Verified Gateway • UPI, Cards, NetBanking</span>
            </div>
            <h2 className="text-2xl font-extrabold text-white">Choose Your SSPatch Pro Plan</h2>
            <p className="text-xs text-slate-400">
              Instant key generation, offline support at venues, and immediate unlock of all grandMA3 plugin downloads.
            </p>
          </div>

          {/* Pricing Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {plans.map((p) => (
              <div
                key={p.id}
                className={`relative flex flex-col justify-between rounded-2xl p-6 transition-all duration-200 ${
                  p.popular
                    ? 'bg-gradient-to-b from-slate-900 to-amber-950/20 border-2 border-amber-500 shadow-xl shadow-amber-500/10'
                    : 'bg-slate-900 border border-slate-800 hover:border-slate-700'
                }`}
              >
                {p.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-[10px] font-extrabold rounded-full tracking-wider shadow">
                    {p.badge}
                  </div>
                )}

                <div>
                  <h3 className="text-base font-bold text-white">{p.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 min-h-[32px]">{p.description}</p>

                  <div className="my-5 pb-5 border-b border-slate-800">
                    <div className="flex items-baseline space-x-1">
                      <span className="text-3xl font-black text-white">${p.price}</span>
                      <span className="text-xs text-slate-400">/ {p.duration}</span>
                    </div>
                    <span className="text-[11px] text-amber-400/80 font-medium block mt-1">
                      {p.maxActivations === 1 ? '1 Console Seat' : `${p.maxActivations} Console Seats`}
                    </span>
                  </div>

                  <ul className="space-y-2.5 text-xs text-slate-300">
                    {p.features.map((f, i) => (
                      <li key={i} className="flex items-start space-x-2">
                        <Check className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => handleStartCheckout(p)}
                  className={`mt-6 w-full py-2.5 rounded-xl text-xs font-bold transition active:scale-95 shadow-md flex items-center justify-center space-x-2 ${
                    p.popular
                      ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/20'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Pay with Razorpay</span>
                </button>
              </div>
            ))}
          </div>

          {/* Razorpay Trust Banner */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <span className="text-white font-bold block">Secure Razorpay Integration</span>
                <span className="text-slate-400 text-[11px]">
                  All payments are processed with PCI-DSS 256-bit encryption. Supports Indian UPI (GPay, PhonePe, Paytm), International Cards, and NetBanking.
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-2 text-slate-400 text-xs font-medium">
              <span className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg">UPI / QR</span>
              <span className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg">Cards</span>
              <span className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg">NetBanking</span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. FILE DOWNLOADS TAB (PROTECTED & UNLOCKED ONLY AFTER PURCHASE/LOGIN) */}
      {/* ========================================================================= */}
      {subTab === 'downloads' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">grandMA3 Plugin Release Files</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Current Version: <strong className="text-amber-400">v1.0.1 Stable</strong> (Fixed Lua arithmetic nil error)
              </p>
            </div>

            {hasPurchasedLicense && (
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-bold">
                <Unlock className="w-3.5 h-3.5" />
                <span>Active License Verified • Downloads Unlocked</span>
              </span>
            )}
          </div>

          {/* Download Security Gate: Check if user is logged in & has purchased license */}
          {!currentUser ? (
            /* 1. NOT LOGGED IN */
            <div className="bg-slate-900 border-2 border-amber-500/40 rounded-2xl p-8 text-center space-y-4 shadow-xl">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h3 className="text-lg font-bold text-white">Login Required to Access Downloads</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  grandMA3 plugin release files (<code className="text-amber-400">SSPatchPro_standalone.xml</code>, <code className="text-amber-400">SSPatchPro.lua</code>) are restricted to registered customers with a valid commercial license.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-2">
                <button
                  onClick={() => {
                    setAuthMode('login');
                    setAuthModalOpen(true);
                  }}
                  className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-md"
                >
                  Log In to Your Account
                </button>
                <button
                  onClick={() => setSubTab('buy')}
                  className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl text-xs border border-slate-700 transition"
                >
                  Buy License with Razorpay
                </button>
              </div>

              {/* Enter license key directly */}
              <div className="pt-6 border-t border-slate-800 max-w-sm mx-auto">
                <span className="text-[11px] text-slate-400 block mb-2 font-medium">
                  Already purchased? Enter your License Key to unlock immediately:
                </span>
                <form onSubmit={handleClaimKey} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="SSP-XXXX-XXXX-XXXX-XXXX"
                    value={claimKeyInput}
                    onChange={(e) => setClaimKeyInput(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={claimKeyLoading}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold rounded-lg text-xs border border-slate-700 transition disabled:opacity-50"
                  >
                    {claimKeyLoading ? 'Verifying...' : 'Unlock'}
                  </button>
                </form>
                {claimKeyError && <p className="text-[11px] text-rose-400 mt-1">{claimKeyError}</p>}
              </div>
            </div>
          ) : !hasPurchasedLicense ? (
            /* 2. LOGGED IN BUT NO PURCHASED LICENSE */
            <div className="bg-slate-900 border-2 border-amber-500/40 rounded-2xl p-8 text-center space-y-4 shadow-xl">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h3 className="text-lg font-bold text-white">No Active License Linked to Your Account</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Hello <strong className="text-white">{currentUser.name}</strong> ({currentUser.email}). You are currently on the free visitor tier. To unlock and download the grandMA3 plugin files, please purchase a license via Razorpay or enter your existing key.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-2">
                <button
                  onClick={() => setSubTab('buy')}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold rounded-xl text-xs transition shadow-md"
                >
                  Buy License with Razorpay
                </button>
              </div>

              {/* Claim Key */}
              <div className="pt-6 border-t border-slate-800 max-w-sm mx-auto">
                <span className="text-[11px] text-slate-400 block mb-2 font-medium">
                  Have an existing key from a tour or company? Enter here:
                </span>
                <form onSubmit={handleClaimKey} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="SSP-XXXX-XXXX-XXXX-XXXX"
                    value={claimKeyInput}
                    onChange={(e) => setClaimKeyInput(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={claimKeyLoading}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold rounded-lg text-xs border border-slate-700 transition disabled:opacity-50"
                  >
                    {claimKeyLoading ? 'Verifying...' : 'Link Key'}
                  </button>
                </form>
                {claimKeyError && <p className="text-[11px] text-rose-400 mt-1">{claimKeyError}</p>}
              </div>
            </div>
          ) : (
            /* 3. LOGGED IN AND VERIFIED PURCHASED LICENSE */
            <div className="space-y-6">
              {/* Authenticated Download Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Zip Bundle */}
                <div className="bg-slate-900 border-2 border-indigo-500/50 rounded-2xl p-6 flex flex-col justify-between shadow-xl">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-[10px] font-extrabold uppercase tracking-wider">
                        USB Recommended
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">~60 KB</span>
                    </div>
                    <h3 className="text-base font-bold text-white flex items-center space-x-2">
                      <Download className="w-5 h-5 text-indigo-400" />
                      <span>SSPatchPro_USB_Bundle.zip</span>
                    </h3>
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                      Download all files in a pre-structured directory tree. Unzip directly to the root of your grandMA3 USB stick.
                    </p>
                    <div className="mt-4 p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-[11px] font-mono text-indigo-400">
                      Structure: /grandMA3/gma3_library/datapools/plugins/
                    </div>
                  </div>

                  <a
                    href={api.getDownloadUrl('zip', primaryLicenseKey)}
                    download="SSPatchPro_grandMA3_USB_Package.zip"
                    className="mt-6 flex items-center justify-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition shadow-md active:scale-95"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download ZIP Bundle</span>
                  </a>
                </div>

                {/* Standalone XML */}
                <div className="bg-slate-900 border-2 border-emerald-500/50 rounded-2xl p-6 flex flex-col justify-between shadow-xl">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-extrabold uppercase tracking-wider">
                        Recommended
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">~24 KB</span>
                    </div>
                    <h3 className="text-base font-bold text-white flex items-center space-x-2">
                      <FileCode className="w-5 h-5 text-emerald-400" />
                      <span>SSPatchPro_standalone.xml</span>
                    </h3>
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                      Single all-in-one file with embedded Lua engine. Easiest to deploy on USB drives since no companion Lua script is required.
                    </p>
                    <div className="mt-4 p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-[11px] font-mono text-emerald-400">
                      ✓ Authenticated Download Available
                    </div>
                  </div>

                  <a
                    href={api.getDownloadUrl('standalone', primaryLicenseKey)}
                    download="SSPatchPro_standalone.xml"
                    className="mt-6 flex items-center justify-center space-x-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-md active:scale-95"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Standalone XML</span>
                  </a>
                </div>

                {/* Standard XML */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-xl">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-semibold uppercase tracking-wider">
                        Modular XML
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">~1 KB</span>
                    </div>
                    <h3 className="text-base font-bold text-white flex items-center space-x-2">
                      <FileCode className="w-5 h-5 text-amber-400" />
                      <span>SSPatchPro.xml</span>
                    </h3>
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                      Standard grandMA3 UserPlugin descriptor. References external <code className="text-amber-400">SSPatchPro.lua</code> in the same folder.
                    </p>
                    <div className="mt-4 p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-[11px] font-mono text-slate-400">
                      Requires companion Lua
                    </div>
                  </div>

                  <a
                    href={api.getDownloadUrl('xml', primaryLicenseKey)}
                    download="SSPatchPro.xml"
                    className="mt-6 flex items-center justify-center space-x-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs border border-slate-700 transition active:scale-95"
                  >
                    <Download className="w-4 h-4 text-amber-400" />
                    <span>Download Plugin XML</span>
                  </a>
                </div>

                {/* Lua Engine */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-xl">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-semibold uppercase tracking-wider">
                        Lua Engine Script
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">~24 KB</span>
                    </div>
                    <h3 className="text-base font-bold text-white flex items-center space-x-2">
                      <FileCode className="w-5 h-5 text-blue-400" />
                      <span>SSPatchPro.lua</span>
                    </h3>
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                      Full external Lua engine containing the patch calculator, auto-universe overflow, and RFC-4648 Base64 decoder.
                    </p>
                    <div className="mt-4 p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-[11px] font-mono text-emerald-400">
                      ✓ Line 52 nil error patched
                    </div>
                  </div>

                  <a
                    href={api.getDownloadUrl('lua', primaryLicenseKey)}
                    download="SSPatchPro.lua"
                    className="mt-6 flex items-center justify-center space-x-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs border border-slate-700 transition active:scale-95"
                  >
                    <Download className="w-4 h-4 text-blue-400" />
                    <span>Download Plugin Lua</span>
                  </a>
                </div>
              </div>

              {/* USB Directory Layout Guide */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h4 className="text-sm font-bold text-white mb-2 flex items-center space-x-2">
                  <Info className="w-4 h-4 text-amber-400" />
                  <span>Correct USB Drive Directory Layout</span>
                </h4>
                <p className="text-xs text-slate-400 mb-3">
                  Copy the downloaded file to your FAT32-formatted USB stick in this exact directory tree:
                </p>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 leading-relaxed overflow-x-auto">
                  <span className="text-amber-400 font-bold">USB_DRIVE:\</span>
                  <br />
                  └── grandMA3\
                  <br />
                  &nbsp;&nbsp;&nbsp;&nbsp;└── gma3_library\
                  <br />
                  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└── datapools\
                  <br />
                  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└── plugins\
                  <br />
                  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└── <span className="text-emerald-400 font-bold">SSPatchPro_standalone.xml</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. HOW TO USE (README) TAB */}
      {/* ========================================================================= */}
      {subTab === 'readme' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-xl font-bold text-white mb-1">SSPatch Pro — How to Use & ReadMe Guide</h2>
            <p className="text-xs text-slate-400">
              Complete workflow guide for lighting programmers, designers, and systems engineers on grandMA3.
            </p>

            <div className="mt-6 space-y-6 text-sm text-slate-300 leading-relaxed">
              {/* Workflow Step 1 */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center">1</span>
                  <h3 className="font-bold text-white text-base">Select Your Fixtures in grandMA3</h3>
                </div>
                <p className="text-xs text-slate-300">
                  Select the fixtures you want to patch using the command line or selection group in grandMA3:
                </p>
                <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 font-mono text-xs text-amber-300">
                  Fixture 101 Thru 124 Please
                </div>
                <p className="text-[11px] text-slate-400">
                  Tip: SSPatch Pro automatically reads the fixture channel footprint from each fixture's FixtureType definition in your showfile.
                </p>
              </div>

              {/* Workflow Step 2 */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center">2</span>
                  <h3 className="font-bold text-white text-base">Execute SSPatch Pro</h3>
                </div>
                <p className="text-xs text-slate-300">
                  Tap the <strong className="text-white">SSPatch Pro</strong> pool tile in your Plugin Pool, or execute via command line:
                </p>
                <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 font-mono text-xs text-amber-300">
                  Plugin "SSPatch Pro"
                </div>
                <p className="text-[11px] text-slate-400">
                  If the console is not yet activated, the activation dialog will appear asking for your key (e.g., <code>SSP-XXXX-XXXX-XXXX-XXXX</code>). Once activated, this prompt will never bother you again during shows!
                </p>
              </div>

              {/* Workflow Step 3 */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center">3</span>
                  <h3 className="font-bold text-white text-base">Configure Patch Parameters</h3>
                </div>
                <p className="text-xs text-slate-300">
                  The interactive dialog lets you specify:
                </p>
                <ul className="list-disc list-inside text-xs text-slate-300 space-y-1.5 ml-2">
                  <li><strong>Start Universe:</strong> Which DMX universe to begin patching (e.g. Universe 1).</li>
                  <li><strong>Start Address:</strong> Which DMX channel to begin patching (e.g. Channel 1).</li>
                  <li><strong>Address Offset / Gap:</strong> Spacing between fixtures (e.g. 0 for gapless pack, or 10 to round up addresses to next decade).</li>
                  <li><strong>Universe Overflow Mode:</strong> When a universe cannot fit the next fixture, automatically spill to next universe at address 1.</li>
                </ul>
              </div>

              {/* Workflow Step 4 */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center">4</span>
                  <h3 className="font-bold text-white text-base">Review & Apply</h3>
                </div>
                <p className="text-xs text-slate-300">
                  Tap <strong className="text-emerald-400">Apply Patch</strong>. The plugin creates atomic grandMA3 patch commands instantly. You can inspect the patch in <code>Patch &gt; Fixtures</code>.
                </p>
              </div>

              {/* Offline Operation Note */}
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-slate-300 space-y-2">
                <div className="flex items-center space-x-2 text-amber-400 font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Air-Gapped Venue & Touring Support (Full Offline Operation)</span>
                </div>
                <p>
                  Most touring concert and theatre networks are completely air-gapped without internet access. SSPatch Pro issues an HMAC-SHA256 cryptographically signed local token directly into grandMA3 user variables. You can run completely offline throughout your tour or gig without ever contacting the server!
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. HOW TO INSTALL TAB */}
      {/* ========================================================================= */}
      {subTab === 'install' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-xl font-bold text-white mb-1">grandMA3 Installation Guide</h2>
            <p className="text-xs text-slate-400">
              Detailed step-by-step instructions for physical consoles (full-size, light, compact) and grandMA3 onPC.
            </p>

            <div className="mt-6 space-y-5">
              {/* Step 1 */}
              <div className="flex gap-4 items-start">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-extrabold flex items-center justify-center shrink-0 text-sm">
                  1
                </div>
                <div className="space-y-1.5 flex-1">
                  <h3 className="text-sm font-bold text-white">Prepare Your USB Flash Drive</h3>
                  <p className="text-xs text-slate-300">
                    Format your USB flash drive as <strong className="text-white">FAT32</strong> (standard format recognized by grandMA3 Linux OS).
                  </p>
                  <p className="text-xs text-slate-400">
                    Create the folder structure on the root of your USB drive:
                  </p>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono text-xs text-amber-300">
                    USB:\grandMA3\gma3_library\datapools\plugins\
                  </div>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-4 items-start">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-extrabold flex items-center justify-center shrink-0 text-sm">
                  2
                </div>
                <div className="space-y-1.5 flex-1">
                  <h3 className="text-sm font-bold text-white">Copy the Standalone XML File</h3>
                  <p className="text-xs text-slate-300">
                    Download <code className="text-emerald-400">SSPatchPro_standalone.xml</code> from the Downloads tab and copy it into the <code className="text-white">plugins</code> folder on the USB drive.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-4 items-start">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-extrabold flex items-center justify-center shrink-0 text-sm">
                  3
                </div>
                <div className="space-y-1.5 flex-1">
                  <h3 className="text-sm font-bold text-white">Insert USB & Open Plugin Pool in grandMA3</h3>
                  <p className="text-xs text-slate-300">
                    Plug the USB drive into any USB port on your grandMA3 desk. On any display screen, open a <strong className="text-white">Plugin Pool</strong> window:
                  </p>
                  <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-xs text-slate-300 space-y-1 font-mono">
                    <div>1. Tap an empty screen area → Add Window → Pools → Plugins</div>
                    <div>2. Right-click or Edit an empty plugin tile (e.g. Tile 1)</div>
                    <div>3. Tap "Import" at the bottom-left action bar</div>
                  </div>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex gap-4 items-start">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-extrabold flex items-center justify-center shrink-0 text-sm">
                  4
                </div>
                <div className="space-y-1.5 flex-1">
                  <h3 className="text-sm font-bold text-white">Select Drive & Import</h3>
                  <p className="text-xs text-slate-300">
                    In the top-right corner of the Import pop-up, choose your <strong className="text-amber-400">USB drive</strong>. Select <strong className="text-white">SSPatch Pro</strong> from the list and tap <strong className="text-emerald-400">Import</strong>.
                  </p>
                </div>
              </div>

              {/* Step 5 */}
              <div className="flex gap-4 items-start">
                <div className="w-8 h-8 rounded-xl bg-emerald-500 text-slate-950 font-extrabold flex items-center justify-center shrink-0 text-sm">
                  5
                </div>
                <div className="space-y-1.5 flex-1">
                  <h3 className="text-sm font-bold text-white">One-Time Activation</h3>
                  <p className="text-xs text-slate-300">
                    Tap the newly created SSPatch Pro pool tile. Paste or enter your License Key <code className="text-amber-400">SSP-XXXX-XXXX-XXXX-XXXX</code> and tap <strong className="text-emerald-400">Activate</strong>. Your console is now licensed!
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. SUPPORT & TROUBLESHOOTING TAB */}
      {/* ========================================================================= */}
      {subTab === 'support' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          {/* Fix Highlight Box for Line 52 nil error */}
          <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border-2 border-emerald-500/40 rounded-2xl p-6 shadow-xl">
            <div className="flex items-start space-x-3">
              <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30 shrink-0">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-bold text-white">
                  Resolved: "Line 52: attempt to perform arithmetic on a nil value"
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  If you encountered this error on grandMA3, it was caused by URL-safe Base64 token decoding in older builds. In <strong className="text-emerald-300">SSPatch Pro v1.0.1+</strong>, our engineering team resolved this by rewriting the Base64 padding parser to handle RFC-4648 URL-safe tokens natively.
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    onClick={() => setSubTab('downloads')}
                    className="inline-flex items-center space-x-2 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg transition"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Fixed Standalone XML in Downloads Tab</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Common Diagnostic FAQs */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-base font-bold text-white mb-4">Quick Troubleshooting Guide</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <span className="font-bold text-amber-300 block">Q: Plugin file not visible in Import window</span>
                <p className="text-slate-400">
                  Ensure USB is formatted FAT32, and the file is located strictly in <code className="text-slate-200">/grandMA3/gma3_library/datapools/plugins/</code>. Verify you selected Drive 2 or 3 in the upper-right corner of the import popup.
                </p>
              </div>

              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <span className="font-bold text-amber-300 block">Q: Max activations exceeded (Code 409)</span>
                <p className="text-slate-400">
                  All seat slots are in use. Switch to the <strong className="text-white">My Licenses & Consoles</strong> tab in this portal, search your key, and click "Deactivate Console" next to any old console to free up the seat immediately.
                </p>
              </div>

              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <span className="font-bold text-amber-300 block">Q: Operating offline with no venue internet</span>
                <p className="text-slate-400">
                  Connect your console to your phone hotspot or venue Wi-Fi once for 2 seconds to activate. Afterwards, you can unplug the network and run 100% offline for 7 full days with zero interruptions.
                </p>
              </div>

              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <span className="font-bold text-amber-300 block">Q: grandMA3 Version Compatibility</span>
                <p className="text-slate-400">
                  SSPatch Pro is fully tested and verified across grandMA3 versions 1.9.x, 2.0.x, 2.1.x, 2.2.x, 2.3.x, and 2.4.x on both physical consoles and onPC (Windows & Mac).
                </p>
              </div>
            </div>
          </div>

          {/* Submit Support Ticket Form */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h3 className="text-base font-bold text-white mb-1">Open a Technical Support Ticket</h3>
            <p className="text-xs text-slate-400 mb-5">
              Need assistance? Our console engineering team responds within 24 hours (or priority 1 hour for Touring & Enterprise customers).
            </p>

            {ticketResponse ? (
              <div className="p-6 bg-slate-950 border border-emerald-500/40 rounded-xl space-y-4 animate-in fade-in">
                <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle className="w-5 h-5" />
                  <span>Support Ticket Submitted: {ticketResponse.ticketId}</span>
                </div>
                <p className="text-xs text-slate-300">
                  {ticketResponse.message} A copy has been routed to <strong>{ticketResponse.supportEmail}</strong>.
                </p>

                {ticketResponse.autoDiagnosis && (
                  <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-200 space-y-1">
                    <span className="font-bold block">💡 Automated Diagnostic Assistant:</span>
                    <p>{ticketResponse.autoDiagnosis}</p>
                    <p className="mt-1 text-slate-300 font-medium">{ticketResponse.actionSuggestion}</p>
                  </div>
                )}

                <button
                  onClick={() => {
                    setTicketResponse(null);
                    setTicketSubject('');
                    setTicketMessage('');
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition"
                >
                  Submit Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitTicket} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Your Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. lighting@touring.com"
                      value={ticketEmail}
                      onChange={(e) => setTicketEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Your Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Alex Rivera"
                      value={ticketName}
                      onChange={(e) => setTicketName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">License Key (Optional)</label>
                    <input
                      type="text"
                      placeholder="SSP-XXXX-XXXX-XXXX-XXXX"
                      value={ticketKey}
                      onChange={(e) => setTicketKey(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">grandMA3 Version</label>
                    <input
                      type="text"
                      placeholder="e.g. 2.3.2.0"
                      value={ticketGmaVersion}
                      onChange={(e) => setTicketGmaVersion(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Console Hardware</label>
                    <select
                      value={ticketHardware}
                      onChange={(e) => setTicketHardware(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-500"
                    >
                      <option value="grandMA3 Full-size">grandMA3 Full-size</option>
                      <option value="grandMA3 Light">grandMA3 Light</option>
                      <option value="grandMA3 Compact / Compact XT">grandMA3 Compact / Compact XT</option>
                      <option value="grandMA3 onPC Command Wing">grandMA3 onPC Command Wing</option>
                      <option value="grandMA3 onPC (PC/Mac Only)">grandMA3 onPC (PC/Mac Only)</option>
                      <option value="grandMA3 Processing Unit">grandMA3 Processing Unit</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Subject</label>
                  <input
                    type="text"
                    placeholder="Brief description of the problem..."
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Describe the Issue or Log Message *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Paste console command line output or error message here..."
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={ticketSubmitting}
                  className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold rounded-xl text-xs transition active:scale-95 shadow-md disabled:opacity-50 flex items-center space-x-2"
                >
                  <Send className="w-4 h-4" />
                  <span>{ticketSubmitting ? 'Submitting Ticket...' : 'Submit Support Request'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. MY LICENSES & ACTIVE CONSOLES TAB */}
      {/* ========================================================================= */}
      {subTab === 'account' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h2 className="text-xl font-bold text-white mb-1">My Licenses & Connected Consoles</h2>
            <p className="text-xs text-slate-400 mb-4">
              Enter your purchase email or license key to manage connected grandMA3 desks, release seats, or re-download files.
            </p>

            <form onSubmit={handleAccountLookup} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type="text"
                  placeholder="Enter License Key (SSP-...) or purchase Email..."
                  value={accountQuery}
                  onChange={(e) => setAccountQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={accountLoading}
                className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl transition active:scale-95 disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                <Search className="w-4 h-4" />
                <span>{accountLoading ? 'Searching...' : 'Find My License'}</span>
              </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-medium text-slate-300">Quick fill demo:</span>
              <button
                type="button"
                onClick={() => setAccountQuery('sarah@skynet-lighting.com')}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:text-amber-400 transition text-[11px]"
              >
                sarah@skynet-lighting.com
              </button>
              <button
                type="button"
                onClick={() => setAccountQuery('SSP-7K4P-X92M-8QZT-4R7N')}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:text-amber-400 font-mono transition text-[11px]"
              >
                SSP-7K4P-X92M-8QZT-4R7N
              </button>
            </div>
          </div>

          {accountError && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-400" />
              <span>{accountError}</span>
            </div>
          )}

          {accountSuccessMsg && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>{accountSuccessMsg}</span>
            </div>
          )}

          {accountResult && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* License Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                        {accountResult.license.licenseType}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        {accountResult.license.status}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white mt-1">{accountResult.license.customerName}</h3>
                    <p className="text-xs text-slate-400">{accountResult.license.customerEmail}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setSubTab('downloads')}
                      className="flex items-center space-x-1.5 px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-semibold rounded-lg border border-emerald-500/40 transition"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Download Release Files</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 text-xs">
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block mb-1">Seats Used</span>
                    <span className="text-base font-bold font-mono text-white">
                      {accountResult.license.activationCount} / {accountResult.license.maxActivations} Consoles
                    </span>
                  </div>

                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block mb-1">License Expiry</span>
                    <span className="text-base font-bold text-white">
                      {accountResult.license.expiresAt ? new Date(accountResult.license.expiresAt).toLocaleDateString() : 'Never (Perpetual)'}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 col-span-2 sm:col-span-1">
                    <span className="text-slate-400 block mb-1">Key Identification</span>
                    <span className="font-mono text-base font-bold text-amber-300">
                      ••••-••••-••••-{accountResult.license.licenseKeyLast4}
                    </span>
                  </div>
                </div>
              </div>

              {/* Connected Consoles */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-4 flex items-center space-x-2">
                  <Laptop className="w-4 h-4 text-amber-400" />
                  <span>Registered grandMA3 Consoles</span>
                </h3>

                {accountResult.activations.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No active consoles registered under this license yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {accountResult.activations.map((act) => (
                      <div
                        key={act.id}
                        className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-white">{act.deviceName || 'grandMA3 Console'}</span>
                            <span
                              className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${
                                act.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {act.status}
                            </span>
                          </div>
                          <div className="font-mono text-slate-400 mt-1">Hardware ID: {act.deviceId}</div>
                          <div className="text-slate-500 mt-0.5">Last Seen: {new Date(act.lastSeenAt).toLocaleString()}</div>
                        </div>

                        {act.status === 'ACTIVE' && (
                          <button
                            onClick={() => handleDeactivateDevice(act.deviceId)}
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
      )}

      {/* ========================================================================= */}
      {/* RAZORPAY CHECKOUT MODAL */}
      {/* ========================================================================= */}
      {checkoutModalOpen && selectedPlan && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-blue-500/40 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
                  R
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center space-x-1.5">
                    <span>Razorpay Secure Checkout</span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {selectedPlan.name} • <strong className="text-emerald-400">${selectedPlan.price} USD</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCheckoutModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            {razorpayStep === 'details' ? (
              <form onSubmit={handleInitiateRazorpayOrder} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alex Rivera"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Email Address (Key & Downloads sent here) *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. alex@festivalstage.de"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Company / Tour (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Skyline Tour LX"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Console Hardware</label>
                    <select
                      value={consoleModel}
                      onChange={(e) => setConsoleModel(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="grandMA3 Full-size">grandMA3 Full-size</option>
                      <option value="grandMA3 Light">grandMA3 Light</option>
                      <option value="grandMA3 Compact / Compact XT">grandMA3 Compact / Compact XT</option>
                      <option value="grandMA3 onPC Command Wing">grandMA3 onPC Command Wing</option>
                      <option value="grandMA3 onPC (Laptop)">grandMA3 onPC (Laptop)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Billing Currency</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrency('USD')}
                      className={`p-2 rounded-xl border text-center font-medium transition ${
                        currency === 'USD'
                          ? 'border-blue-500 bg-blue-500/10 text-blue-300 font-bold'
                          : 'border-slate-700 bg-slate-800 text-slate-300'
                      }`}
                    >
                      USD ($) - International
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrency('INR')}
                      className={`p-2 rounded-xl border text-center font-medium transition ${
                        currency === 'INR'
                          ? 'border-blue-500 bg-blue-500/10 text-blue-300 font-bold'
                          : 'border-slate-700 bg-slate-800 text-slate-300'
                      }`}
                    >
                      INR (₹) - India / UPI
                    </button>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Total Due Today:</span>
                  <span className="text-base font-extrabold text-white">
                    {currency === 'INR' ? `₹${selectedPlan.price * 84}` : `$${selectedPlan.price}`} {currency}
                  </span>
                </div>

                <div className="flex items-center space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutModalOpen(false)}
                    className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessingRazorpay}
                    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition shadow-md disabled:opacity-50 flex items-center justify-center space-x-2"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>{isProcessingRazorpay ? 'Connecting...' : 'Proceed to Razorpay'}</span>
                  </button>
                </div>
              </form>
            ) : (
              /* Step 2: Razorpay Payment Simulation & Verification */
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-slate-950 border border-blue-500/30 rounded-xl space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-slate-400">Razorpay Order ID:</span>
                    <span className="font-mono font-bold text-amber-300">{razorpayOrderData?.orderId}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Amount Payable:</span>
                    <span className="font-bold text-white text-sm">
                      {razorpayOrderData?.currency === 'INR'
                        ? `₹${razorpayOrderData?.amount / 100}`
                        : `$${razorpayOrderData?.amount / 100}`}{' '}
                      {razorpayOrderData?.currency}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">Choose Razorpay Method</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'upi', label: 'UPI / QR', icon: QrCode },
                      { id: 'card', label: 'Card', icon: CreditCard },
                      { id: 'netbanking', label: 'NetBanking', icon: Building2Icon },
                    ].map((m) => {
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setRazorpayPaymentMethod(m.id as any)}
                          className={`p-2.5 rounded-xl border text-center font-medium transition flex flex-col items-center gap-1 ${
                            razorpayPaymentMethod === m.id
                              ? 'border-blue-500 bg-blue-600/20 text-blue-300 font-bold'
                              : 'border-slate-800 bg-slate-950 text-slate-400'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {razorpayPaymentMethod === 'upi' && (
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-center space-y-2">
                    <div className="w-24 h-24 mx-auto bg-white p-2 rounded-lg flex items-center justify-center">
                      <QrCode className="w-20 h-20 text-slate-950" />
                    </div>
                    <span className="text-[11px] text-slate-400 block font-mono">
                      VPA: sspatchpro@razorpay
                    </span>
                    <span className="text-[10px] text-emerald-400 block">
                      ✓ Instant confirmation supported via GPay, PhonePe, Paytm
                    </span>
                  </div>
                )}

                {razorpayPaymentMethod === 'card' && (
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2 font-mono text-[11px] text-slate-400">
                    <div className="p-2 bg-slate-900 rounded border border-slate-800 text-white">
                      •••• •••• •••• 4242 (Visa/Mastercard)
                    </div>
                    <div className="flex justify-between">
                      <span>Exp: 12/28</span>
                      <span>CVV: •••</span>
                    </div>
                  </div>
                )}

                <div className="flex items-center space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setRazorpayStep('details')}
                    className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl transition"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={isProcessingRazorpay}
                    onClick={() => handleVerifyRazorpayPayment()}
                    className="flex-1 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl transition shadow-md disabled:opacity-50 flex items-center justify-center space-x-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>{isProcessingRazorpay ? 'Authorizing Payment...' : 'Pay & Issue Commercial Key'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CUSTOMER AUTHENTICATION MODAL (LOGIN & SIGNUP) */}
      {/* ========================================================================= */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {authMode === 'login' ? 'Customer Account Login' : 'Create Customer Account'}
                </h3>
                <p className="text-xs text-slate-400">
                  {authMode === 'login'
                    ? 'Log in to access your purchased licenses and unlock grandMA3 files'
                    : 'Register to manage your console activations'}
                </p>
              </div>
              <button
                onClick={() => setAuthModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            {/* Error banner */}
            {authError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4 text-xs">
              {authMode === 'register' && (
                <>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alex Rivera"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Company / Production (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Tour Productions LLC"
                      value={authCompany}
                      onChange={(e) => setAuthCompany(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. user@lighting.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Password *</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition shadow-md disabled:opacity-50"
              >
                {authSubmitting ? 'Authenticating...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            {/* Quick Demo Logins for fast testing */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <span className="text-[11px] text-slate-400 block font-medium">Quick Demo Test Logins:</span>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('sarah@skynet-lighting.com', 'Password123!')}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-left border border-slate-700 text-xs flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-white block">Sarah Connor (Paid Customer)</span>
                    <span className="text-[10px] text-emerald-400 font-mono">sarah@skynet-lighting.com • Has Active License</span>
                  </div>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded">Auto-fill & Login</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('programmer@lighting.net', 'Password123!')}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-left border border-slate-700 text-xs flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-white block">Alex Rivera (Unpaid User)</span>
                    <span className="text-[10px] text-amber-400 font-mono">programmer@lighting.net • Needs License</span>
                  </div>
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded">Auto-fill & Login</span>
                </button>
              </div>
            </div>

            {/* Switch between Login and Register */}
            <div className="text-center pt-2 text-xs text-slate-400">
              {authMode === 'login' ? (
                <>
                  Don't have an account?{' '}
                  <button
                    onClick={() => {
                      setAuthMode('register');
                      setAuthError(null);
                    }}
                    className="text-amber-400 hover:underline font-semibold"
                  >
                    Register here
                  </button>
                </>
              ) : (
                <>
                  Already registered?{' '}
                  <button
                    onClick={() => {
                      setAuthMode('login');
                      setAuthError(null);
                    }}
                    className="text-amber-400 hover:underline font-semibold"
                  >
                    Log in here
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper building icon
function Building2Icon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
      <path d="M10 6h4" />
      <path d="M10 10h4" />
      <path d="M10 14h4" />
      <path d="M10 18h4" />
    </svg>
  );
}
