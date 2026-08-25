import React, { useState, useEffect } from 'react';
import { api } from '../lib/api.js';
import { Terminal, Shield, Check, AlertTriangle, Play, RefreshCw, Key, Laptop, Wifi, WifiOff } from 'lucide-react';

interface SimulatedFixture {
  fid: number;
  name: string;
  type: string;
  dmxUniverse: number | null;
  dmxAddress: number | null;
  selected: boolean;
}

const INITIAL_FIXTURES: SimulatedFixture[] = [
  { fid: 101, name: 'Megapointe #1', type: 'Robe MegaPointe', dmxUniverse: null, dmxAddress: null, selected: true },
  { fid: 102, name: 'Megapointe #2', type: 'Robe MegaPointe', dmxUniverse: null, dmxAddress: null, selected: true },
  { fid: 103, name: 'Megapointe #3', type: 'Robe MegaPointe', dmxUniverse: null, dmxAddress: null, selected: true },
  { fid: 104, name: 'Diablo #1', type: 'Ayrton Diablo', dmxUniverse: null, dmxAddress: null, selected: true },
  { fid: 105, name: 'Diablo #2', type: 'Ayrton Diablo', dmxUniverse: null, dmxAddress: null, selected: true },
  { fid: 106, name: 'MAC Ultra #1', type: 'Martin MAC Ultra', dmxUniverse: null, dmxAddress: null, selected: false },
  { fid: 107, name: 'MAC Ultra #2', type: 'Martin MAC Ultra', dmxUniverse: null, dmxAddress: null, selected: false },
  { fid: 108, name: 'JDC1 Strobe #1', type: 'GLP JDC1', dmxUniverse: null, dmxAddress: null, selected: false },
  { fid: 109, name: 'JDC1 Strobe #2', type: 'GLP JDC1', dmxUniverse: null, dmxAddress: null, selected: false },
  { fid: 110, name: 'Sharpy Plus', type: 'Clay Paky Sharpy', dmxUniverse: null, dmxAddress: null, selected: false },
];

interface MA3SimulatorViewProps {
  initialKey?: string;
}

export const MA3SimulatorView: React.FC<MA3SimulatorViewProps> = ({ initialKey }) => {
  const [fixtures, setFixtures] = useState<SimulatedFixture[]>(INITIAL_FIXTURES);
  const [consoleDeviceId] = useState('GMA3-CONSOLE-DESKTOP-SN9928');
  const [consoleVersion] = useState('2.3.2.0');
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Stored License State in virtual console memory
  const [storedToken, setStoredToken] = useState<string | null>(null);
  const [storedKey, setStoredKey] = useState<string>(initialKey || '');
  const [storedStatus, setStoredStatus] = useState<string>('NOT_ACTIVATED');
  const [storedExpiry, setStoredExpiry] = useState<string | null>(null);
  const [storedType, setStoredType] = useState<string>('ANNUAL');

  // Active grandMA3 UI Dialog State
  const [activeModal, setActiveModal] = useState<
    'NONE' | 'ACTIVATION_REQUIRED' | 'LICENSED_DASHBOARD' | 'PATCH_INPUT' | 'DETAILS' | 'MESSAGE'
  >('NONE');

  // Input states for dialogs
  const [inputLicenseKey, setInputLicenseKey] = useState(initialKey || 'SSP-');
  const [inputUniverse, setInputUniverse] = useState('1');
  const [inputAddress, setInputAddress] = useState('1');
  const [dialogMessage, setDialogMessage] = useState<{ title: string; body: string; type?: 'info' | 'error' | 'success' }>({
    title: '',
    body: '',
  });

  // grandMA3 Command line log history
  const [cmdLogs, setCmdLogs] = useState<string[]>([
    '[grandMA3 OS] System booted. Version: 2.3.2.0',
    '[grandMA3 OS] Fixture Sheet loaded. 10 fixtures in showfile.',
    '[SSPatch Pro] UserPlugin initialized.',
  ]);

  useEffect(() => {
    if (initialKey) {
      setInputLicenseKey(initialKey);
    }
  }, [initialKey]);

  const addLog = (msg: string) => {
    setCmdLogs((prev) => [...prev.slice(-15), msg]);
  };

  // Selection Toggles
  const toggleFixtureSelect = (fid: number) => {
    setFixtures((prev) => prev.map((f) => (f.fid === fid ? { ...f, selected: !f.selected } : f)));
  };

  const selectAll = () => setFixtures((prev) => prev.map((f) => ({ ...f, selected: true })));
  const selectNone = () => setFixtures((prev) => prev.map((f) => ({ ...f, selected: false })));
  const select101Thru105 = () =>
    setFixtures((prev) => prev.map((f) => ({ ...f, selected: f.fid >= 101 && f.fid <= 105 })));

  // Selected FIDs logic matching Section 1
  const getSelectedFIDs = () => {
    const fids = fixtures.filter((f) => f.selected).map((f) => f.fid);
    fids.sort((a, b) => a - b);
    return fids;
  };

  const formatFIDRanges = (fids: number[]) => {
    if (fids.length === 0) return '';
    const parts: string[] = [];
    let i = 0;
    while (i < fids.length) {
      let start = fids[i];
      let end = start;
      while (i + 1 < fids.length && fids[i + 1] === end + 1) {
        i++;
        end = fids[i];
      }
      if (start === end) parts.push(String(start));
      else if (end === start + 1) parts.push(`${start} + ${end}`);
      else parts.push(`${start} Thru ${end}`);
      i++;
    }
    return parts.join(' + ');
  };

  // Launching the Plugin inside grandMA3
  const runPlugin = () => {
    addLog('[grandMA3] Running Plugin: SSPatch Pro...');

    // Step 1: Check if license is active
    if (!storedToken || storedStatus !== 'ACTIVE') {
      addLog('[SSPatch Pro] License check failed. Prompting activation dialog.');
      setActiveModal('ACTIVATION_REQUIRED');
      return;
    }

    // Step 2: If offline, check grace period
    if (isOfflineMode) {
      addLog('[SSPatch Pro] Notice: Running in Offline Grace Mode (Valid for 6 days 23 hours).');
    }

    // Show Licensed Menu or Direct Patch
    setActiveModal('LICENSED_DASHBOARD');
  };

  // Handle License Activation
  const handleActivateKey = async () => {
    if (isOfflineMode) {
      setDialogMessage({
        title: 'Network Error',
        body: 'Console is offline. Initial license activation requires network connection to license server.',
        type: 'error',
      });
      setActiveModal('MESSAGE');
      return;
    }

    addLog(`[SSPatch Pro] Requesting activation for key: ${inputLicenseKey}...`);

    try {
      const res = await api.activateConsole({
        licenseKey: inputLicenseKey.trim(),
        deviceId: consoleDeviceId,
        deviceName: 'grandMA3 Touring Console',
        pluginVersion: '1.0.0',
        grandMA3Version: consoleVersion,
      });

      if (res.success) {
        setStoredToken(res.token);
        setStoredKey(inputLicenseKey.trim());
        setStoredStatus('ACTIVE');
        setStoredType(res.licenseType || 'ANNUAL');
        setStoredExpiry(res.expiresAt);

        addLog(`[SSPatch Pro] Activation success! Status: ACTIVE. Type: ${res.licenseType}`);
        setDialogMessage({
          title: 'Activation Complete',
          body: `SSPatch Pro is now ACTIVE on this console!\n\nType: ${res.licenseType}\nExpires: ${res.expiresAt ? new Date(res.expiresAt).toLocaleDateString() : 'Perpetual'}`,
          type: 'success',
        });
        setActiveModal('MESSAGE');
      } else {
        addLog(`[SSPatch Pro] Activation failed: ${res.message}`);
        setDialogMessage({
          title: 'Activation Failed',
          body: res.message || 'Invalid license key.',
          type: 'error',
        });
        setActiveModal('MESSAGE');
      }
    } catch (err: any) {
      addLog(`[SSPatch Pro] Activation error: ${err.message}`);
      setDialogMessage({
        title: 'Connection Error',
        body: 'Could not communicate with license server.',
        type: 'error',
      });
      setActiveModal('MESSAGE');
    }
  };

  // Handle 7-Day Trial Activation
  const handleActivateTrial = async () => {
    if (isOfflineMode) {
      setDialogMessage({
        title: 'Network Error',
        body: 'Internet required for trial registration.',
        type: 'error',
      });
      setActiveModal('MESSAGE');
      return;
    }

    addLog('[SSPatch Pro] Requesting 7-Day Trial...');
    try {
      const res = await api.activateTrial({
        deviceId: consoleDeviceId,
        deviceName: 'grandMA3 Touring Console',
        pluginVersion: '1.0.0',
        grandMA3Version: consoleVersion,
      });

      if (res.success) {
        setStoredToken(res.token);
        setStoredKey(res.licenseKey || 'TRIAL');
        setStoredStatus('ACTIVE');
        setStoredType('TRIAL (7D)');
        setStoredExpiry(res.expiresAt);

        addLog('[SSPatch Pro] Trial activated successfully!');
        setDialogMessage({
          title: 'Trial Activated',
          body: 'Your 7-day full trial of SSPatch Pro is now active!',
          type: 'success',
        });
        setActiveModal('MESSAGE');
      } else {
        setDialogMessage({
          title: 'Trial Failed',
          body: res.message || 'Could not start trial.',
          type: 'error',
        });
        setActiveModal('MESSAGE');
      }
    } catch (err: any) {
      alert('Error starting trial');
    }
  };

  // Handle Deactivation
  const handleDeactivate = async () => {
    if (storedToken && !isOfflineMode) {
      await api.deactivateConsole({ licenseToken: storedToken, deviceId: consoleDeviceId });
    }
    setStoredToken(null);
    setStoredKey('');
    setStoredStatus('NOT_ACTIVATED');
    addLog('[SSPatch Pro] Console deactivated. UserVars cleared.');
    setDialogMessage({
      title: 'Console Deactivated',
      body: 'License has been released from this console. You may now activate another machine.',
      type: 'info',
    });
    setActiveModal('MESSAGE');
  };

  // Handle Execute Patch Operation (Preserves original algorithm)
  const handleExecutePatch = () => {
    const fids = getSelectedFIDs();
    if (fids.length === 0) {
      setDialogMessage({
        title: 'No Selection',
        body: 'No fixtures are currently selected in Programmer. Please select fixtures first.',
        type: 'error',
      });
      setActiveModal('MESSAGE');
      return;
    }

    const u = parseInt(inputUniverse, 10);
    const a = parseInt(inputAddress, 10);

    if (isNaN(u) || u < 1 || u > 1024) {
      alert('Please enter a valid Universe (1-1024)');
      return;
    }
    if (isNaN(a) || a < 1 || a > 512) {
      alert('Please enter a valid Address (1-512)');
      return;
    }

    const fidString = formatFIDRanges(fids);
    const cmd = `Patch Fixture ${fidString} "${u}.${a}"`;

    addLog(`[grandMA3 CLI] Executing: ${cmd}`);

    // Update simulated fixtures patch
    let currentAddr = a;
    setFixtures((prev) =>
      prev.map((f) => {
        if (f.selected) {
          const patched = { ...f, dmxUniverse: u, dmxAddress: currentAddr };
          currentAddr += 35; // typical multi-channel footprint
          return patched;
        }
        return f;
      })
    );

    addLog(`[SSPatch Pro] Success: Patched ${fids.length} fixture(s) [${fidString}] to DMX ${u}.${a}`);

    setDialogMessage({
      title: 'Patch Fixtures Complete',
      body: `Successfully patched ${fids.length} fixture(s):\n${fidString}\nTarget DMX: Universe ${u} Starting Address ${a}\n\nCommand: ${cmd}`,
      type: 'success',
    });
    setActiveModal('MESSAGE');
  };

  const selectedCount = fixtures.filter((f) => f.selected).length;

  return (
    <div className="space-y-6">
      {/* Console Top Control Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-amber-500/10 text-amber-400 rounded-xl flex items-center justify-center border border-amber-500/30">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center space-x-2">
              <span>grandMA3 Interactive Console & Plugin Simulator</span>
              <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                gMA3 v{consoleVersion}
              </span>
            </h2>
            <p className="text-xs text-slate-400">Test live activation, offline grace periods, and fixture patching logic</p>
          </div>
        </div>

        {/* Status Pills and Action Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Offline Toggle */}
          <button
            onClick={() => setIsOfflineMode(!isOfflineMode)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              isOfflineMode
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            {isOfflineMode ? <WifiOff className="w-3.5 h-3.5 text-amber-400" /> : <Wifi className="w-3.5 h-3.5 text-emerald-400" />}
            <span>{isOfflineMode ? 'Console: Offline' : 'Console: Online (LAN)'}</span>
          </button>

          {/* Stored License Status */}
          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono">
            <span className="text-slate-400">Status:</span>
            <span className={`font-bold ${storedStatus === 'ACTIVE' ? 'text-emerald-400' : 'text-slate-400'}`}>
              {storedStatus}
            </span>
          </div>

          {/* Run Plugin Trigger */}
          <button
            onClick={runPlugin}
            id="btn-run-sspatch-plugin"
            className="flex items-center space-x-2 px-5 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-orange-500/20 transition active:scale-95"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Run SSPatch Pro</span>
          </button>
        </div>
      </div>

      {/* Demo Preset Bar */}
      <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center space-x-2 text-slate-300 font-semibold">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
          <span>Demo Key Presets:</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => {
              setInputLicenseKey('SSP-7K4P-X92M-8QZT-4R7N');
              setActiveModal('ACTIVATION_REQUIRED');
              addLog('[Demo] Loaded Annual License: Sarah Connor');
            }}
            className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded font-mono text-[11px] font-medium transition"
          >
            🔑 Annual Key (Valid)
          </button>
          <button
            onClick={() => {
              setInputLicenseKey('SSP-PERP-MA3P-9921-PRO1');
              setActiveModal('ACTIVATION_REQUIRED');
              addLog('[Demo] Loaded Perpetual Master Key: Marcus Vance');
            }}
            className="px-2.5 py-1 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded font-mono text-[11px] font-medium transition"
          >
            🚀 Perpetual Key
          </button>
          <button
            onClick={() => {
              handleActivateTrial();
            }}
            className="px-2.5 py-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded font-mono text-[11px] font-medium transition"
          >
            ⏱️ 7-Day Free Trial
          </button>
          <button
            onClick={() => {
              setInputLicenseKey('SSP-EXPR-PAST-1002-OLD1');
              setActiveModal('ACTIVATION_REQUIRED');
              addLog('[Demo] Loaded Expired License Key');
            }}
            className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded font-mono text-[11px] font-medium transition"
          >
            ❌ Expired Key
          </button>
          <button
            onClick={() => {
              setInputLicenseKey('SSP-REVK-BLCK-9900-VOID');
              setActiveModal('ACTIVATION_REQUIRED');
              addLog('[Demo] Loaded Revoked License Key');
            }}
            className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 rounded font-mono text-[11px] font-medium transition"
          >
            🚫 Revoked Key
          </button>
        </div>
      </div>

      {/* Main Console Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 Cols: grandMA3 Fixture Sheet & Programmer */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            {/* Fixture Sheet Header */}
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">grandMA3 Fixture Sheet</span>
                <div className="text-xs text-slate-400 mt-0.5">
                  Selected: <span className="text-amber-400 font-bold">{selectedCount}</span> of {fixtures.length} fixtures
                </div>
              </div>

              {/* Programmer Selection Tools */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={select101Thru105}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded font-medium border border-slate-700 transition"
                >
                  101 Thru 105
                </button>
                <button
                  onClick={selectAll}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded font-medium border border-slate-700 transition"
                >
                  All (10)
                </button>
                <button
                  onClick={selectNone}
                  className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 text-xs rounded font-medium border border-slate-700 transition"
                >
                  Clear Selection
                </button>
              </div>
            </div>

            {/* Fixture Grid Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800 uppercase font-semibold">
                  <tr>
                    <th className="py-2.5 px-3 w-12 text-center">Sel</th>
                    <th className="py-2.5 px-3">FID</th>
                    <th className="py-2.5 px-3 font-sans">Fixture Name</th>
                    <th className="py-2.5 px-3 font-sans">Fixture Type</th>
                    <th className="py-2.5 px-3">DMX Patch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {fixtures.map((f) => (
                    <tr
                      key={f.fid}
                      onClick={() => toggleFixtureSelect(f.fid)}
                      className={`cursor-pointer transition ${
                        f.selected ? 'bg-amber-500/15 text-amber-200 font-semibold' : 'hover:bg-slate-800/40 text-slate-300'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={f.selected}
                          onChange={() => toggleFixtureSelect(f.fid)}
                          className="rounded border-slate-700 text-amber-500 focus:ring-0"
                        />
                      </td>
                      <td className="py-2.5 px-3 font-bold text-amber-400">{f.fid}</td>
                      <td className="py-2.5 px-3 font-sans text-white">{f.name}</td>
                      <td className="py-2.5 px-3 font-sans text-slate-400">{f.type}</td>
                      <td className="py-2.5 px-3">
                        {f.dmxUniverse !== null ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                            {f.dmxUniverse}.{f.dmxAddress}
                          </span>
                        ) : (
                          <span className="text-slate-500 italic">Unpatched</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Simulated grandMA3 Command Line Feedback Window */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 shadow-inner">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Command Line Feedback</span>
              <span className="text-slate-500">Live Console Output</span>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto">
              {cmdLogs.map((log, idx) => (
                <div key={idx} className={log.includes('[SSPatch Pro]') ? 'text-amber-300 font-semibold' : 'text-slate-400'}>
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 4 Cols: grandMA3 Native Popup Screen Simulation */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-slate-900 border-2 border-amber-500/40 rounded-2xl overflow-hidden shadow-2xl">
            {/* MA3 Window Title Bar */}
            <div className="bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-2 flex items-center justify-between">
              <span className="text-slate-950 font-black text-xs uppercase tracking-wider font-mono">
                grandMA3 UI Engine
              </span>
              <span className="text-slate-950/80 font-bold text-[10px]">Pop-Up Display</span>
            </div>

            {/* Display Body */}
            <div className="p-5 min-h-[380px] flex flex-col justify-center bg-slate-950/90 text-slate-100">
              {activeModal === 'NONE' && (
                <div className="text-center py-10 space-y-3">
                  <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center mx-auto border border-slate-800 text-slate-500">
                    <Terminal className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-300">Console Ready</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Click <span className="text-amber-400 font-semibold">"Run SSPatch Pro"</span> to launch the plugin in this console simulator.
                  </p>
                </div>
              )}

              {/* MODAL 1: Activation Required Dialog */}
              {activeModal === 'ACTIVATION_REQUIRED' && (
                <div className="space-y-4 text-center">
                  <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg inline-block border border-amber-500/30">
                    <Shield className="w-6 h-6" />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">SSPATCH PRO</h3>
                    <p className="text-xs text-slate-300 mt-1 font-semibold">Commercial License Required</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Enter key or start a free trial:</p>
                  </div>

                  <div>
                    <input
                      type="text"
                      placeholder="SSP-XXXX-XXXX-XXXX-XXXX"
                      value={inputLicenseKey}
                      onChange={(e) => setInputLicenseKey(e.target.value.toUpperCase())}
                      className="w-full text-center font-mono font-bold text-sm tracking-wider py-2 bg-slate-900 border border-amber-500/50 rounded-lg text-amber-300 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      onClick={handleActivateKey}
                      className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-lg transition"
                    >
                      [ ACTIVATE KEY ]
                    </button>
                    <button
                      onClick={handleActivateTrial}
                      className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-lg transition border border-slate-700"
                    >
                      [ START 7-DAY TRIAL ]
                    </button>
                    <button
                      onClick={() => setActiveModal('NONE')}
                      className="text-xs text-slate-500 hover:text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* MODAL 2: Licensed Dashboard */}
              {activeModal === 'LICENSED_DASHBOARD' && (
                <div className="space-y-4">
                  <div className="text-center pb-2 border-b border-slate-800">
                    <span className="text-emerald-400 font-bold text-xs flex items-center justify-center space-x-1">
                      <Check className="w-4 h-4" />
                      <span>License Status: ACTIVE ✓</span>
                    </span>
                    <h3 className="text-sm font-bold text-white mt-1">SSPatch Pro v1.0.0</h3>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                      Type: {storedType} • Expires: {storedExpiry ? new Date(storedExpiry).toLocaleDateString() : 'Perpetual'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      onClick={() => setActiveModal('PATCH_INPUT')}
                      className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-lg transition shadow-md shadow-orange-500/20"
                    >
                      [ START FIXTURE PATCHER ]
                    </button>

                    <button
                      onClick={() => {
                        setDialogMessage({
                          title: 'License Information',
                          body: `Product: SSPatch Pro v1.0.0\nStatus: ACTIVE ✓\nLicense Type: ${storedType}\nDevice ID: ${consoleDeviceId}\nExpiration: ${storedExpiry ? new Date(storedExpiry).toUTCString() : 'Perpetual'}\nOffline Grace: 7 Days Remaining`,
                          type: 'info',
                        });
                        setActiveModal('MESSAGE');
                      }}
                      className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-lg transition border border-slate-700"
                    >
                      [ LICENSE DETAILS ]
                    </button>

                    <button
                      onClick={handleDeactivate}
                      className="w-full py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-semibold text-xs rounded-lg transition border border-rose-500/30"
                    >
                      [ DEACTIVATE THIS CONSOLE ]
                    </button>
                  </div>
                </div>
              )}

              {/* MODAL 3: Patch Inputs (Universe & Address) */}
              {activeModal === 'PATCH_INPUT' && (
                <div className="space-y-4">
                  <div className="text-center pb-2 border-b border-slate-800">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">FIXTURE PATCH</h3>
                    <p className="text-xs text-amber-400 font-semibold mt-0.5">
                      Selected: {selectedCount} Fixtures ({formatFIDRanges(getSelectedFIDs()) || 'None'})
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Target DMX Universe (1-1024):</label>
                      <input
                        type="number"
                        min="1"
                        max="1024"
                        value={inputUniverse}
                        onChange={(e) => setInputUniverse(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white font-mono text-center font-bold focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Starting DMX Address (1-512):</label>
                      <input
                        type="number"
                        min="1"
                        max="512"
                        value={inputAddress}
                        onChange={(e) => setInputAddress(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white font-mono text-center font-bold focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={handleExecutePatch}
                      className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-lg transition"
                    >
                      [ PATCH FIXTURES ]
                    </button>
                    <button
                      onClick={() => setActiveModal('LICENSED_DASHBOARD')}
                      className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-lg"
                    >
                      Back
                    </button>
                  </div>
                </div>
              )}

              {/* MODAL 4: Message Box */}
              {activeModal === 'MESSAGE' && (
                <div className="space-y-4 text-center py-2">
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                    {dialogMessage.title}
                  </h4>
                  <pre className="text-xs text-slate-300 whitespace-pre-wrap font-sans bg-slate-900 p-3 rounded-lg border border-slate-800 text-left">
                    {dialogMessage.body}
                  </pre>
                  <button
                    onClick={() => setActiveModal(storedStatus === 'ACTIVE' ? 'LICENSED_DASHBOARD' : 'NONE')}
                    className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-lg transition"
                  >
                    [ OK ]
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
