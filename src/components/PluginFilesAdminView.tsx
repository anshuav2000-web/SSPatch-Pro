import React, { useState, useEffect } from 'react';
import { api } from '../lib/api.js';
import { PluginFileMeta, PluginFileDetail } from '../types/index.js';
import {
  FileCode,
  Save,
  Upload,
  Download,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  Clock,
  HardDrive,
  Hash,
  FileText,
  Code,
  Layers,
  Sparkles,
  RefreshCw,
  X,
  Copy,
  ExternalLink,
} from 'lucide-react';

export const PluginFilesAdminView: React.FC = () => {
  const [files, setFiles] = useState<PluginFileMeta[]>([]);
  const [selectedFileName, setSelectedFileName] = useState<string>('SSPatchPro.lua');
  const [fileDetail, setFileDetail] = useState<PluginFileDetail | null>(null);
  const [editorContent, setEditorContent] = useState<string>('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingContent, setLoadingContent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [wordWrap, setWordWrap] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const isDirty = fileDetail ? editorContent !== fileDetail.content : false;

  const loadFileList = async () => {
    setLoadingList(true);
    try {
      const list = await api.adminGetFiles();
      setFiles(list);
      if (list.length > 0 && !selectedFileName) {
        setSelectedFileName(list[0].fileName);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: 'Failed to fetch release files: ' + (err.message || 'Unknown error') });
    } finally {
      setLoadingList(false);
    }
  };

  const loadFileContent = async (fileName: string) => {
    setLoadingContent(true);
    setFeedback(null);
    try {
      const detail = await api.adminGetFileContent(fileName);
      setFileDetail(detail);
      setEditorContent(detail.content);
    } catch (err: any) {
      setFeedback({ type: 'error', message: `Failed to load '${fileName}': ` + (err.message || 'Unknown error') });
    } finally {
      setLoadingContent(false);
    }
  };

  useEffect(() => {
    loadFileList();
  }, []);

  useEffect(() => {
    if (selectedFileName) {
      loadFileContent(selectedFileName);
    }
  }, [selectedFileName]);

  const handleSave = async () => {
    if (!selectedFileName) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await api.adminUpdateFileContent(selectedFileName, editorContent);
      if (res.success) {
        setFeedback({
          type: 'success',
          message: `File '${selectedFileName}' saved & deployed live to server! All customer downloads now serve this version.`,
        });
        await loadFileContent(selectedFileName);
        await loadFileList();
      } else {
        setFeedback({ type: 'error', message: res.message || 'Failed to save file' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: 'Error saving file: ' + err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (typeof text === 'string') {
        setEditorContent(text);
        setFeedback({
          type: 'success',
          message: `Loaded content from '${file.name}' into editor. Click 'Save & Deploy Live' to publish.`,
        });
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // reset input
  };

  const handleRevert = () => {
    if (fileDetail) {
      setEditorContent(fileDetail.content);
      setFeedback({ type: 'success', message: 'Reverted uncommitted changes back to current live version.' });
    }
  };

  const handleCopyContent = () => {
    navigator.clipboard.writeText(editorContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const currentMeta = files.find((f) => f.fileName === selectedFileName);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl">
        <div>
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <FileCode className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">Plugin Release Files & Live Editor</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Directly update grandMA3 Lua script algorithms, XML plugin manifests, and ReadMe guides. Saving writes straight to disk and updates all customer downloads immediately.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <label className="cursor-pointer flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition">
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span>Upload & Replace</span>
            <input
              type="file"
              accept=".lua,.xml,.txt,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          <button
            onClick={handleSave}
            disabled={saving || !isDirty}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-bold text-xs transition shadow-lg ${
              isDirty
                ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 shadow-orange-500/20 active:scale-95'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
            }`}
          >
            {saving ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Deploying Live...</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save & Deploy Live</span>
              </>
            )}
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
            {feedback.type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* File Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {files.map((file) => {
          const isSelected = file.fileName === selectedFileName;
          const isLua = file.fileName.endsWith('.lua');
          const isXml = file.fileName.endsWith('.xml');
          return (
            <button
              key={file.fileName}
              onClick={() => {
                if (isDirty) {
                  if (!window.confirm(`You have unsaved changes in '${selectedFileName}'. Switch anyway?`)) {
                    return;
                  }
                }
                setSelectedFileName(file.fileName);
              }}
              className={`text-left p-4 rounded-xl border transition-all duration-150 relative ${
                isSelected
                  ? 'bg-slate-900 border-amber-500/60 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/40'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`p-1.5 rounded-lg text-xs font-mono font-bold ${
                  isLua
                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                    : isXml
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                }`}>
                  {isLua ? 'LUA' : isXml ? 'XML' : 'TXT'}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">{file.sizeKb} KB</span>
              </div>

              <div className="font-bold text-xs text-white truncate font-mono">{file.fileName}</div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">{file.label}</div>

              <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500">
                <span>{file.lineCount} lines</span>
                <span className="font-mono">{file.sha256}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Editor Main Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
        {/* Editor Toolbar */}
        <div className="bg-slate-950 px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-3">
            <span className="font-mono font-bold text-amber-400 flex items-center space-x-1.5">
              <Code className="w-4 h-4 text-amber-500" />
              <span>{selectedFileName}</span>
            </span>

            {isDirty ? (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-semibold animate-pulse">
                ● Unsaved Changes
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-medium flex items-center space-x-1">
                <CheckCircle className="w-3 h-3" />
                <span>Live on Server (Synced)</span>
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setWordWrap(!wordWrap)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                wordWrap
                  ? 'bg-slate-800 text-amber-300 border-amber-500/30'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              Wrap: {wordWrap ? 'ON' : 'OFF'}
            </button>

            <button
              onClick={handleCopyContent}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs"
              title="Copy to clipboard"
            >
              {copied ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>

            {isDirty && (
              <button
                onClick={handleRevert}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs transition"
                title="Discard edits and revert to disk version"
              >
                <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
                <span>Revert</span>
              </button>
            )}

            <button
              onClick={handleSave}
              disabled={saving || !isDirty}
              className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-bold transition ${
                isDirty
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save & Publish</span>
            </button>
          </div>
        </div>

        {/* Live Code Area */}
        <div className="relative">
          {loadingContent ? (
            <div className="h-[460px] flex items-center justify-center space-x-2 text-slate-400 text-xs bg-slate-950 font-mono">
              <RefreshCw className="w-4 h-4 animate-spin text-amber-500" />
              <span>Reading {selectedFileName} from server disk...</span>
            </div>
          ) : (
            <textarea
              value={editorContent}
              onChange={(e) => setEditorContent(e.target.value)}
              wrap={wordWrap ? 'soft' : 'off'}
              spellCheck={false}
              className="w-full h-[520px] bg-slate-950 text-slate-100 font-mono text-xs p-4 leading-relaxed focus:outline-none resize-y selection:bg-amber-500/30 selection:text-amber-200 border-none scrollbar-thin"
              placeholder="File content..."
            />
          )}
        </div>

        {/* Editor Bottom Meta Bar */}
        <div className="bg-slate-950 px-4 py-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4 text-[11px] text-slate-400">
          <div className="flex items-center space-x-4">
            <span className="flex items-center space-x-1">
              <HardDrive className="w-3.5 h-3.5 text-slate-500" />
              <span>Size: <strong className="text-slate-300 font-mono">{currentMeta?.sizeKb || '0'} KB</strong></span>
            </span>

            <span className="flex items-center space-x-1">
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>Lines: <strong className="text-slate-300 font-mono">{editorContent.split('\n').length}</strong></span>
            </span>

            <span className="flex items-center space-x-1">
              <Hash className="w-3.5 h-3.5 text-slate-500" />
              <span>SHA-256: <strong className="text-slate-300 font-mono">{currentMeta?.sha256}</strong></span>
            </span>
          </div>

          <div className="flex items-center space-x-3">
            {currentMeta?.modifiedAt && (
              <span className="flex items-center space-x-1 text-slate-500">
                <Clock className="w-3.5 h-3.5" />
                <span>Modified: {new Date(currentMeta.modifiedAt).toLocaleString()}</span>
              </span>
            )}

            <a
              href={`/api/v1/download/${
                selectedFileName === 'SSPatchPro_standalone.xml'
                  ? 'plugin-standalone-xml'
                  : selectedFileName === 'SSPatchPro.xml'
                  ? 'plugin-xml'
                  : selectedFileName === 'SSPatchPro.lua'
                  ? 'plugin-lua'
                  : 'readme'
              }`}
              target="_blank"
              rel="noreferrer"
              className="text-amber-400 hover:underline flex items-center space-x-1 font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download File Directly</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
