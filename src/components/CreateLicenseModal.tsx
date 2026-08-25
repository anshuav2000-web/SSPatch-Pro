import React, { useState } from 'react';
import { LicenseType } from '../types/index.js';
import { api } from '../lib/api.js';
import { X, Sparkles, Copy, Check, Download, ShieldCheck, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti';

interface CreateLicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLicenseCreated: () => void;
  onOpenInSimulator?: (licenseKey: string) => void;
}

export const CreateLicenseModal: React.FC<CreateLicenseModalProps> = ({
  isOpen,
  onClose,
  onLicenseCreated,
  onOpenInSimulator,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [licenseType, setLicenseType] = useState<LicenseType>('ANNUAL');
  const [maxActivations, setMaxActivations] = useState<number>(2);
  const [durationDays, setDurationDays] = useState<number | ''>(365);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState<{ rawKey: string; license: any } | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleTypeChange = (type: LicenseType) => {
    setLicenseType(type);
    switch (type) {
      case 'TRIAL':
        setMaxActivations(1);
        setDurationDays(7);
        break;
      case 'MONTHLY':
        setMaxActivations(2);
        setDurationDays(30);
        break;
      case 'ANNUAL':
        setMaxActivations(3);
        setDurationDays(365);
        break;
      case 'PERPETUAL':
        setMaxActivations(5);
        setDurationDays('');
        break;
      case 'STUDIO':
        setMaxActivations(5);
        setDurationDays(365);
        break;
      case 'ENTERPRISE':
        setMaxActivations(10);
        setDurationDays(365);
        break;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerEmail) {
      setErrorMsg('Customer name and email are required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await api.createLicense({
        customerName,
        customerEmail,
        licenseType,
        maxActivations,
        durationDays: durationDays === '' ? null : Number(durationDays),
        notes,
      });

      setCreatedResult(res);
      onLicenseCreated();

      // Trigger celebratory confetti
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create license');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = () => {
    if (createdResult?.rawKey) {
      navigator.clipboard.writeText(createdResult.rawKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadReceipt = () => {
    if (!createdResult) return;
    const text = `SSPATCH PRO — COMMERCIAL LICENSE RECEIPT
--------------------------------------------------
Product:         SSPatch Pro for grandMA3
License Key:     ${createdResult.rawKey}
Customer Name:   ${createdResult.license.customerName}
Customer Email:  ${createdResult.license.customerEmail}
License Type:    ${createdResult.license.licenseType}
Max Activations: ${createdResult.license.maxActivations} Devices
Expiration:      ${createdResult.license.expiresAt ? new Date(createdResult.license.expiresAt).toUTCString() : 'Perpetual (Never)'}
Created Date:    ${new Date().toUTCString()}

INSTALLATION INSTRUCTIONS:
1. Open grandMA3 Console or onPC.
2. Run the SSPatch Pro plugin from the Plugin Pool.
3. When prompted, enter your License Key:
   ${createdResult.rawKey}
4. Click 'Activate Key' to bind your console.

Support: support@sspatchpro.com
`;

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SSPatchPro_License_${createdResult.license.customerName.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetModal = () => {
    setCreatedResult(null);
    setCustomerName('');
    setCustomerEmail('');
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative text-slate-200 animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={handleResetModal}
          className="absolute right-4 top-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* State A: Result Screen */}
        {createdResult ? (
          <div className="text-center py-4 space-y-5" id="modal-license-created-success">
            <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/10">
              <ShieldCheck className="w-8 h-8" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 font-mono">
                LICENSE GENERATED SUCCESSFULLY
              </span>
              <h3 className="text-xl font-bold text-white mt-1">Ready for grandMA3 Activation</h3>
              <p className="text-xs text-slate-400 mt-1">
                Issued for {createdResult.license.customerName} ({createdResult.license.customerEmail})
              </p>
            </div>

            {/* Plaintext Key Box */}
            <div className="bg-slate-950 border-2 border-amber-500/40 rounded-xl p-4 shadow-inner">
              <div className="text-xs text-slate-400 uppercase font-semibold tracking-wider mb-1">
                Plaintext License Key (Displayed Once)
              </div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-amber-300 tracking-wider select-all" id="text-generated-license-key">
                {createdResult.rawKey}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2 justify-center pt-2">
              <button
                onClick={handleCopy}
                id="btn-copy-generated-key"
                className="flex items-center space-x-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium rounded-lg text-xs transition border border-slate-700"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied to Clipboard!' : 'Copy License Key'}</span>
              </button>

              <button
                onClick={handleDownloadReceipt}
                id="btn-download-license-receipt"
                className="flex items-center space-x-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium rounded-lg text-xs transition border border-slate-700"
              >
                <Download className="w-4 h-4 text-amber-400" />
                <span>Download Details TXT</span>
              </button>

              {onOpenInSimulator && (
                <button
                  onClick={() => {
                    const key = createdResult.rawKey;
                    handleResetModal();
                    onOpenInSimulator(key);
                  }}
                  id="btn-test-in-simulator"
                  className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold rounded-lg text-xs transition shadow-md shadow-orange-500/20"
                >
                  <span>Test in MA3 Simulator</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            <p className="text-xs text-slate-500 pt-2 border-t border-slate-800">
              Note: The database stores only a salted SHA-256 hash of this key. Keep your receipt file safe.
            </p>
          </div>
        ) : (
          /* State B: License Creation Form */
          <form onSubmit={handleSubmit} className="space-y-4" id="form-create-license">
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg border border-amber-500/30">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Create New License</h3>
                <p className="text-xs text-slate-400">Generate a cryptographically unique key for grandMA3</p>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {errorMsg}
              </div>
            )}

            {/* Customer Name & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Customer / Organization</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Royal Albert Hall LX"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  id="input-customer-name"
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Customer Email</label>
                <input
                  type="email"
                  required
                  placeholder="lighting@theatre.org"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  id="input-customer-email"
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* License Type Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">License Tier / Type</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {(['ANNUAL', 'PERPETUAL', 'MONTHLY', 'TRIAL', 'STUDIO', 'ENTERPRISE'] as LicenseType[]).map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => handleTypeChange(t)}
                    className={`py-2 px-1 text-xs font-mono font-medium rounded-lg border transition ${
                      licenseType === t
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow-sm'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Max Activations & Duration */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Max Console Activations (Seats)
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={maxActivations}
                  onChange={(e) => setMaxActivations(parseInt(e.target.value, 10) || 1)}
                  id="input-max-activations"
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Duration in Days (Blank = Perpetual)
                </label>
                <input
                  type="number"
                  placeholder="365 (or blank for lifetime)"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                  id="input-duration-days"
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Administrative Notes</label>
              <textarea
                rows={2}
                placeholder="e.g. Tour bundle order #LX-9941, 3 fullsize consoles"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                id="input-license-notes"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={handleResetModal}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-lg text-xs transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                id="btn-submit-create-license"
                className="px-5 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold rounded-lg text-xs transition shadow-md shadow-orange-500/20 active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? 'Generating...' : 'Generate License'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
