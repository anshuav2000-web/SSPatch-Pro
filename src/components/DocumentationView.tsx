import React, { useState } from 'react';
import { Download, BookOpen, Code, Terminal, Shield, Check, Copy } from 'lucide-react';

export const DocumentationView: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'install' | 'api' | 'architecture' | 'lua'>('install');
  const [copiedLua, setCopiedLua] = useState(false);

  const sampleLua = `-- SSPatch Pro — Entry Point for grandMA3
local SSPatchPro = {}

function SSPatchPro.Main()
    local license = SSPatchPro.CheckLicense()
    if not license.valid then
        SSPatchPro.ShowActivationDialog()
        return
    end

    local u, a = SSPatchPro.PromptPatchInput()
    if u and a then
        local fids = SSPatchPro.GetSelectedFIDs()
        if #fids > 0 then
            local fidStr = SSPatchPro.BuildSelectionString(fids)
            local cmd = string.format('Patch Fixture %s "%d.%d"', fidStr, u, a)
            Cmd(cmd)
            Printf("[SSPatch Pro] Successfully patched %d fixtures", #fids)
        end
    end
end

return SSPatchPro.Main`;

  const copyLua = () => {
    navigator.clipboard.writeText(sampleLua);
    setCopiedLua(true);
    setTimeout(() => setCopiedLua(false), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header with Direct Downloads */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center space-x-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <h2 className="text-xl font-bold text-white">SSPatch Pro Documentation & Downloads</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">Complete grandMA3 deployment guides, REST API specifications, and source files</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/v1/download/plugin-xml"
            download="SSPatchPro.xml"
            className="flex items-center space-x-2 px-3 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-orange-500/20 transition"
            title="Standard XML for use alongside SSPatchPro.lua"
          >
            <Download className="w-4 h-4" />
            <span>SSPatchPro.xml</span>
          </a>

          <a
            href="/api/v1/download/plugin-lua"
            download="SSPatchPro.lua"
            className="flex items-center space-x-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl border border-slate-700 transition"
            title="External Lua Engine Script"
          >
            <Download className="w-4 h-4 text-amber-400" />
            <span>SSPatchPro.lua</span>
          </a>

          <a
            href="/api/v1/download/plugin-standalone-xml"
            download="SSPatchPro_standalone.xml"
            className="flex items-center space-x-2 px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 font-semibold text-xs rounded-xl border border-emerald-500/40 transition"
            title="Single self-contained XML with embedded Lua engine"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Standalone All-in-One XML</span>
          </a>
        </div>
      </div>

      {/* Navigation Subtabs */}
      <div className="flex border-b border-slate-800 space-x-2">
        {[
          { id: 'install', label: 'grandMA3 Installation' },
          { id: 'api', label: 'REST API Specs' },
          { id: 'architecture', label: 'Security & Token System' },
          { id: 'lua', label: 'Lua Plugin Source' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id as any)}
            className={`pb-3 px-4 text-xs font-semibold border-b-2 transition ${
              activeSubTab === tab.id ? 'border-amber-500 text-amber-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl text-slate-300 text-sm leading-relaxed space-y-4">
        {activeSubTab === 'install' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white">Importing into grandMA3 (Console & onPC)</h3>
            
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-200">
              💡 <strong>Note on grandMA3 XML structure:</strong> grandMA3 supports two installation modes: the standard two-file bundle (<code className="text-white">SSPatchPro.xml</code> + <code className="text-white">SSPatchPro.lua</code>) or the self-contained single file (<code className="text-white">SSPatchPro_standalone.xml</code>).
            </div>

            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Installation Steps:</h4>
            <ol className="list-decimal list-inside space-y-2 text-xs text-slate-300">
              <li>
                Download either <code className="text-amber-400 bg-slate-950 px-1.5 py-0.5 rounded">SSPatchPro.xml</code> + <code className="text-amber-400 bg-slate-950 px-1.5 py-0.5 rounded">SSPatchPro.lua</code> (or the single <code className="text-emerald-400 bg-slate-950 px-1.5 py-0.5 rounded">SSPatchPro_standalone.xml</code>).
              </li>
              <li>
                Copy the files to your USB drive or console path:
                <div className="mt-1 font-mono text-[11px] bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-slate-300">
                  USB:\grandMA3\gma3_library\datapools\plugins\
                </div>
              </li>
              <li>Insert the USB drive into your grandMA3 console (or launch grandMA3 onPC).</li>
              <li>Open an empty tile in the <strong>Plugin Pool</strong> and tap <strong>Edit</strong>.</li>
              <li>Tap <strong>Import</strong> at the bottom left, select your USB drive, choose <strong>SSPatch Pro</strong>, and tap <strong>Import</strong>.</li>
              <li>Tap the newly imported SSPatch Pro tile. Enter your commercial license key <code className="text-amber-400 bg-slate-950 px-1.5 py-0.5 rounded">SSP-XXXX-XXXX-XXXX-XXXX</code> or tap <strong>Start 7-Day Trial</strong>.</li>
            </ol>
          </div>
        )}

        {activeSubTab === 'api' && (
          <div className="space-y-4 text-xs">
            <h3 className="text-base font-bold text-white">Public Console Activation Endpoints</h3>
            <div className="bg-slate-950 p-4 rounded-xl font-mono space-y-3 border border-slate-800">
              <div>
                <span className="text-emerald-400 font-bold">POST</span> <span className="text-white">/api/v1/activate</span>
                <p className="text-slate-400 mt-1 text-[11px]">Payload: <code>{`{ "licenseKey": "SSP-...", "deviceId": "GMA3-...", "deviceName": "FOH GMA3" }`}</code></p>
              </div>
              <div className="pt-2 border-t border-slate-800">
                <span className="text-emerald-400 font-bold">POST</span> <span className="text-white">/api/v1/activate-trial</span>
                <p className="text-slate-400 mt-1 text-[11px]">Payload: <code>{`{ "deviceId": "GMA3-..." }`}</code></p>
              </div>
              <div className="pt-2 border-t border-slate-800">
                <span className="text-blue-400 font-bold">POST</span> <span className="text-white">/api/v1/validate</span>
                <p className="text-slate-400 mt-1 text-[11px]">Payload: <code>{`{ "licenseToken": "...", "deviceId": "GMA3-..." }`}</code></p>
              </div>
            </div>
          </div>
        )}

        {activeSubTab === 'architecture' && (
          <div className="space-y-3 text-xs">
            <h3 className="text-base font-bold text-white">Cryptographic Security Model</h3>
            <p>
              Tokens issued by SSPatch Pro are cryptographically signed using HMAC-SHA256 with hardware device binding. The plugin checks the integrity of the JWT payload, validating expiration, product identity, and device fingerprint.
            </p>
            <p>
              <strong>7-Day Offline Grace Window:</strong> When a console is operating in an isolated lighting network (with no internet access), the plugin performs mathematical verification of the local signed token. The operator receives an unobtrusive notice with the remaining offline days.
            </p>
          </div>
        )}

        {activeSubTab === 'lua' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Lua Embedded Code Structure</h3>
              <button
                onClick={copyLua}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg border border-slate-700 transition"
              >
                {copiedLua ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLua ? 'Copied' : 'Copy Snippet'}</span>
              </button>
            </div>
            <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-amber-300 font-mono text-xs overflow-x-auto">
              {sampleLua}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
