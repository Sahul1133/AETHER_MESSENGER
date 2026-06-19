import React, { useState, useEffect } from 'react';
import { Upload, Key, Download, FileText, Calendar, Compass, ShieldCheck, AlertCircle, Share2, Trash2 } from 'lucide-react';
import { FileShare, User } from '../types';

interface FileShareCabinetProps {
  currentUser: User;
  onShareInConversation?: (code: string, fileName: string) => void;
  idPrefix: string;
}

export default function FileShareCabinet({ currentUser, onShareInConversation, idPrefix }: FileShareCabinetProps) {
  // Upload States
  const [file, setFile] = useState<File | null>(null);
  const [expiresHours, setExpiresHours] = useState<number>(24);
  const [downloadLimit, setDownloadLimit] = useState<number>(10);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ code: string; expiresAt?: string } | null>(null);
  
  // Retrieval/Download States
  const [retrieveCode, setRetrieveCode] = useState('');
  const [retributing, setRetributing] = useState(false);
  const [retrievedFile, setRetrievedFile] = useState<FileShare | null>(null);

  // Active files managed by current logged user
  const [activeShares, setActiveShares] = useState<FileShare[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Drag and Drop
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    fetchActiveShares();
  }, [currentUser]);

  const fetchActiveShares = async () => {
    try {
      const res = await fetch(`/api/files/active/${currentUser.id}`);
      if (res.ok) {
        const data = await res.json();
        setActiveShares(data);
      }
    } catch (e) {
      console.warn("Could not query active share codes directory", e);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMsg('Choose or drop a local file, document, or archive first.');
      return;
    }

    setUploading(true);
    setErrorMsg('');
    setUploadResult(null);

    try {
      // Base64 serialize content
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = async () => {
        const base64Data = reader.result as string;
        
        const payload = {
          fileName: file.name,
          fileType: file.type || 'application/octet-stream',
          fileSize: (file.size / 1024 / 1024).toFixed(2) + ' MB',
          fileData: base64Data,
          uploadedBy: currentUser.id,
          expiresHours: Number(expiresHours),
          downloadLimit: downloadLimit ? Number(downloadLimit) : undefined
        };

        const res = await fetch('/api/files/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!res.ok) throw new Error('File transmission process failed');

        const data = await res.json();
        setUploadResult({ code: data.code, expiresAt: data.expiresAt });
        setFile(null);
        setSuccessMsg(`Secure Access code successfully pinned: ${data.code}`);
        fetchActiveShares();
      };
    } catch (err: any) {
      setErrorMsg(err.message || 'System fault uploading binary structure');
    } finally {
      setUploading(false);
    }
  };

  const handleRetrieveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!retrieveCode.trim() || retrieveCode.trim().length !== 8) {
      setErrorMsg('PIN must be a valid 8-digit digital security code.');
      return;
    }

    setRetributing(true);
    setErrorMsg('');
    setRetrievedFile(null);

    try {
      const res = await fetch(`/api/files/download/${retrieveCode.trim()}`);
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to sync with file node');
      }

      setRetrievedFile(data);
      setSuccessMsg('Correct 8-digit passcode verified! Ready to fetch.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Code not found or maximum downloads reached');
    } finally {
      setRetributing(false);
    }
  };

  // Triggers prompt download
  const triggerBinaryDownload = () => {
    if (!retrievedFile) return;
    try {
      const link = document.createElement('a');
      link.href = retrievedFile.fileData;
      link.download = retrievedFile.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setSuccessMsg(`Download initiated: ${retrievedFile.fileName}`);
    } catch (e) {
      setErrorMsg('Critical failure restoring binary payload');
    }
  };

  const revokeShare = async (code: string) => {
    if (!window.confirm('Revoking will completely terminate access and delete file contents. Continue?')) {
      return;
    }
    try {
      const res = await fetch(`/api/files/revoke/${code}`, { method: 'DELETE' });
      if (res.ok) {
        setSuccessMsg(`Revoked share code: ${code}`);
        fetchActiveShares();
        if (retrievedFile?.code === code) {
          setRetrievedFile(null);
        }
      }
    } catch (e) {
      setErrorMsg('Error revoking selected share node');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto" id={`${idPrefix}-file-share-hub`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Left Column: Register Upload */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 shadow-2xl flex flex-col justify-between">
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400">HOST & SHARE CODES</span>
              <h2 className="text-base font-bold text-white mt-0.5">Secure 8-Digit File Locker</h2>
              <p className="text-xs text-slate-400">Generate instantly verifiable codes for fast downloads without registrations.</p>
            </div>

            {/* Drag & Drop Canvas */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer relative ${
                isDragOver ? 'border-blue-400 bg-blue-500/10' : 'border-white/15 hover:border-white/25 bg-slate-950/20'
              }`}
            >
              <input
                type="file"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                id="file-element-input"
              />
              <Upload className="w-8 h-8 text-blue-400 mx-auto mb-2 animate-bounce" />
              {file ? (
                <div className="space-y-1">
                  <p className="text-xs font-bold text-white max-w-xs mx-auto truncate">{file.name}</p>
                  <p className="text-[10px] text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-300">Choose or drop any file here</p>
                  <p className="text-[10px] text-slate-500">PDFs, source, packages, audio recordings (up to 40 MB)</p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1" htmlFor="decay-select">
                  Decline Expiry
                </label>
                <select
                  id="decay-select"
                  className="w-full bg-slate-950 text-white border border-white/10 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  value={expiresHours}
                  onChange={(e) => setExpiresHours(Number(e.target.value))}
                >
                  <option value={1}>1 Hour Session</option>
                  <option value={24}>24 Hours Session</option>
                  <option value={168}>7 Days Limit</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1" htmlFor="limit-input">
                  Downloads Cap
                </label>
                <input
                  id="limit-input"
                  type="number"
                  min={1}
                  max={100}
                  className="w-full bg-slate-950 text-white border border-white/10 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  value={downloadLimit}
                  onChange={(e) => setDownloadLimit(Number(e.target.value))}
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-950/40 text-red-400 rounded-xl border border-red-500/10 flex items-start gap-2 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-emerald-950/40 text-emerald-400 rounded-xl border border-emerald-500/15 flex items-start gap-2 text-xs">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={uploading || !file}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-bold rounded-xl text-xs transition-all shadow-xl shadow-blue-900/20 active:scale-[0.98] cursor-pointer"
            >
              {uploading ? 'Transmitting payload stream...' : 'Lock File & Generate 8-Digit PIN'}
            </button>
          </form>

          {uploadResult && (
            <div className="mt-4 p-4 bg-gradient-to-r from-blue-900/40 to-slate-950 border border-blue-500/30 rounded-xl">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">Access Lock Code</span>
                {onShareInConversation && (
                  <button
                    onClick={() => onShareInConversation(uploadResult.code, file?.name || 'Assigned File')}
                    className="text-[10px] text-teal-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Share2 className="w-3 h-3" />
                    Share code to chat
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-slate-950 px-4 py-2.5 rounded-lg border border-white/10 font-mono text-lg font-black tracking-widest text-center flex-1 selection:bg-blue-400/20">
                  {uploadResult.code}
                </div>
              </div>
              <p className="text-[10px] text-slate-500 mt-2">
                Provide this PIN to your target colleague. They can download cleanly from Aether at any time.
              </p>
            </div>
          )}
        </div>

        {/* Right Column: Code Redemption */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 shadow-2xl flex flex-col justify-between">
          <form onSubmit={handleRetrieveSubmit} className="space-y-4">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-blue-400">UNSECURE REDEEM GATE</span>
              <h2 className="text-base font-bold text-white mt-0.5">Retrieve File by Code</h2>
              <p className="text-xs text-slate-400">No account required. Enter an 8-digit key to grab hosted files safely.</p>
            </div>

            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                <Key className="w-4 h-4" />
              </span>
              <input
                type="text"
                maxLength={8}
                placeholder="E.g., 48291039"
                className="w-full pl-10 pr-4 py-3 bg-slate-950/80 border border-white/10 rounded-xl text-center font-mono text-base font-bold tracking-widest focus:ring-2 focus:ring-blue-500 focus:outline-none text-white placeholder:text-slate-600 focus:border-blue-500 transition-colors"
                value={retrieveCode}
                onChange={(e) => setRetrieveCode(e.target.value.replace(/\D/g, ''))}
                required
              />
            </div>

            <button
              type="submit"
              disabled={retributing || !retrieveCode}
              className="w-full py-3 px-4 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-950 text-white font-bold border border-white/5 rounded-xl text-xs transition-all active:scale-[0.98] cursor-pointer"
            >
              {retributing ? 'Syncing Node file locks...' : 'Locate Secure File Payload'}
            </button>
          </form>

          {retrievedFile ? (
            <div className="mt-4 p-4 bg-slate-950 border border-white/10 rounded-xl space-y-3">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-blue-500/10 rounded-lg text-blue-400 mt-0.5 border border-blue-500/20">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-white truncate">{retrievedFile.fileName}</p>
                  <p className="text-[10px] text-slate-400">{retrievedFile.fileSize} // type: {retrievedFile.fileType.split('/')[1]}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 font-mono border-t border-white/5 pt-2">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>Downloads: {retrievedFile.downloadCount} {retrievedFile.downloadLimit ? `/ ${retrievedFile.downloadLimit}` : ''}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Compass className="w-3 h-3" />
                  <span>Node: Live verified</span>
                </div>
              </div>

              <button
                onClick={triggerBinaryDownload}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950/20 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download Content Decrypted
              </button>
            </div>
          ) : (
            <div className="h-28 flex flex-col items-center justify-center border border-dashed border-white/10 rounded-xl bg-slate-950/10">
              <Compass className="w-6 h-6 text-slate-600 mb-1" />
              <p className="text-[10px] text-slate-500 font-medium">Verify your code package node to load metadata</p>
            </div>
          )}
        </div>
      </div>

      {/* Access Dashboard list (Owner directory) */}
      <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-2xl p-4 sm:p-6" id={`${idPrefix}-active-shares`}>
        <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
          <Key className="w-4 h-4 text-emerald-400" />
          Active Files Owned by You
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">Verify, share, or break session codes directly before deadlines.</p>

        {activeShares.length > 0 ? (
          <div className="mt-4 space-y-2 overflow-y-auto max-h-56">
            {activeShares.map((share) => (
              <div
                key={share.code}
                className="flex items-center justify-between p-3 bg-slate-950 border border-white/5 rounded-xl text-xs hover:border-white/10 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-8 h-8 rounded bg-blue-900/20 text-blue-400 flex items-center justify-center border border-blue-500/10">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate text-xs">{share.fileName}</p>
                    <div className="flex flex-wrap gap-2 text-[10px] text-slate-500 mt-0.5 font-mono">
                      <span className="text-teal-400 font-bold whitespace-nowrap bg-teal-500/10 px-1.5 py-0.5 rounded text-[8px]">
                        CODE: {share.code}
                      </span>
                      <span className="whitespace-nowrap">{share.fileSize}</span>
                      <span className="whitespace-nowrap">DL count: {share.downloadCount} {share.downloadLimit ? `/ ${share.downloadLimit}` : ''}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {onShareInConversation && (
                    <button
                      onClick={() => onShareInConversation(share.code, share.fileName)}
                      className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg hover:text-white transition-colors cursor-pointer"
                      title="Transmit code to chat box"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => revokeShare(share.code)}
                    className="p-1.5 bg-red-950/40 hover:bg-red-900 border border-red-500/10 text-red-400 hover:text-red-300 rounded-lg transition-colors cursor-pointer"
                    title="Revoke session key instantly"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="h-20 flex flex-col items-center justify-center text-slate-500 border border-dashed border-white/5 rounded-xl mt-4">
            <p className="text-[10px] text-slate-500">You haven't generated any active code shares in this session yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
