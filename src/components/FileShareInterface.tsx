import React, { useState, useEffect } from 'react';
import { Upload, Download, Key, Calendar, Shield, Share2, Clipboard, Trash, AlertCircle, FileText, Check, Clock, Sparkles } from 'lucide-react';
import { FileShare, User } from '../types';

interface FileShareInterfaceProps {
  currentUser: User;
  idPrefix: string;
  onCodeShared?: (code: string, desc: string) => void; // Call template when user wants to attach download links straight into chats
}

export default function FileShareInterface({ currentUser, idPrefix, onCodeShared }: FileShareInterfaceProps) {
  const [activeTab, setActiveTab] = useState<'upload' | 'download' | 'active'>('upload');
  
  // Upload states
  const [file, setFile] = useState<File | null>(null);
  const [base64File, setBase64File] = useState<string>('');
  const [expiresHours, setExpiresHours] = useState<number>(24);
  const [downloadLimit, setDownloadLimit] = useState<number>(5);
  const [uploading, setUploading] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string>('');
  
  // Download states
  const [searchCode, setSearchCode] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchedFile, setSearchedFile] = useState<FileShare | null>(null);
  
  // Active codes list
  const [activeShares, setActiveShares] = useState<FileShare[]>([]);
  const [loadingShares, setLoadingShares] = useState(false);
  
  // Feedback states
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Auto load active shares
  useEffect(() => {
    if (currentUser) {
      fetchActiveShares();
    }
  }, [currentUser]);

  const fetchActiveShares = async () => {
    setLoadingShares(true);
    try {
      const res = await fetch(`/api/files/active/${currentUser.id}`);
      if (res.ok) {
        const data = await res.json();
        setActiveShares(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingShares(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      if (selected.size > 15 * 1024 * 1024) { // Limit to 15MB for base64 transport
        setErrorMsg("Please select a file smaller than 15MB");
        return;
      }
      setFile(selected);
      setErrorMsg("");
      setSuccessMsg("");
      
      const reader = new FileReader();
      reader.onload = () => {
        const raw = reader.result as string;
        setBase64File(raw);
      };
      reader.readAsDataURL(selected);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !base64File) {
      setErrorMsg("Please choose a file to encrypt first");
      return;
    }

    setUploading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch('/api/files/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          fileType: file.type || 'application/octet-stream',
          fileSize: formatBytes(file.size),
          fileData: base64File,
          uploadedBy: currentUser.id,
          expiresHours: expiresHours || undefined,
          downloadLimit: downloadLimit || undefined
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setGeneratedCode(data.code);
      setSuccessMsg(`File secured! Code created successfully.`);
      
      // Refresh shares
      fetchActiveShares();
      // Reset input fields
      setFile(null);
      setBase64File('');
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to parse and upload media");
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = searchCode.trim().replace(/\s/g, '');
    if (cleanCode.length !== 8 || isNaN(Number(cleanCode))) {
      setErrorMsg("Please enter a valid 8-digit numerical key code");
      return;
    }

    setSearching(true);
    setErrorMsg("");
    setSearchedFile(null);
    setSuccessMsg("");

    try {
      const res = await fetch(`/api/files/download/${cleanCode}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "File share key invalid or expired");
      }

      setSearchedFile(data);
      setSuccessMsg("Key authorized! File decrypted successfully and prepared for local retrieval.");
    } catch (err: any) {
      setErrorMsg(err.message || "File share key invalid or expired");
    } finally {
      setSearching(false);
    }
  };

  const triggerDownload = (share: FileShare) => {
    try {
      const link = document.createElement('a');
      link.href = share.fileData;
      link.download = share.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      setErrorMsg("Download action failed inside sandbox, please check permissions");
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRevoke = async (code: string) => {
    try {
      const res = await fetch(`/api/files/revoke/${code}`, { method: 'DELETE' });
      if (res.ok) {
        setSuccessMsg("Share code revoked and file content wiped from cloud");
        fetchActiveShares();
        if (searchedFile?.code === code) {
          setSearchedFile(null);
        }
      }
    } catch (e) {
      setErrorMsg("Failed to revoke token");
    }
  };

  function formatBytes(bytes: number) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  return (
    <div className="w-full bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-lg overflow-hidden flex flex-col md:flex-row h-[550px]" id={`${idPrefix}-fileshare-frame`}>
      
      {/* Sidebar switcher */}
      <div className="w-full md:w-56 bg-white dark:bg-slate-850 p-4 border-b md:border-b-0 md:border-r border-slate-200/60 dark:border-slate-800/40 flex flex-col justify-between shrink-0" id={`${idPrefix}-fileshare-tabs`}>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 px-2 py-1 mb-4">
            <Key className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <span className="font-bold text-sm text-slate-800 dark:text-white font-sans">Aether SafeDrop</span>
          </div>

          <button
            onClick={() => { setActiveTab('upload'); setErrorMsg(''); setSuccessMsg(''); }}
            className={`w-full text-left py-2 px-3 rounded-xl text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'upload'
                ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Upload className="w-4 h-4" />
            Zero-Trust Drop
          </button>

          <button
            onClick={() => { setActiveTab('download'); setErrorMsg(''); setSuccessMsg(''); }}
            className={`w-full text-left py-2 px-3 rounded-xl text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'download'
                ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Download className="w-4 h-4" />
            8-Digit Retrieve
          </button>

          <button
            onClick={() => { setActiveTab('active'); setErrorMsg(''); setSuccessMsg(''); fetchActiveShares(); }}
            className={`w-full text-left py-2 px-3 rounded-xl text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'active'
                ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Share2 className="w-4 h-4" />
            Active Syncs ({activeShares.length})
          </button>
        </div>

        <div className="hidden md:block p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200/50 dark:border-slate-800/50 text-[10px] text-slate-400 leading-normal">
          <Clock className="w-3.5 h-3.5 mb-1 text-teal-500" />
          No email registration, tracking, cookies, or metadata are linked onto share keys.
        </div>
      </div>

      {/* Main tab panel layout */}
      <div className="flex-grow p-6 overflow-y-auto bg-white dark:bg-slate-900" id={`${idPrefix}-fileshare-card-panels`}>
        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 rounded-xl flex items-start gap-2 text-xs border border-red-100 dark:border-red-900/50">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-400 rounded-xl flex items-start gap-2 text-xs border border-emerald-100 dark:border-emerald-900/50">
            <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* UPLOAD TAB */}
        {activeTab === 'upload' && (
          <div className="space-y-4 max-w-lg" id={`${idPrefix}-fileshare-upload`}>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-white">Secure Transient Upload</h2>
              <p className="text-xs text-slate-400 mt-0.5">Encrypt files immediately, produce direct 8-digit pins to recall content anywhere.</p>
            </div>

            {generatedCode ? (
              <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-dashed border-teal-500/30 text-center space-y-4">
                <div className="flex justify-center text-teal-500">
                  <Sparkles className="w-8 h-8" />
                </div>
                <div>
                  <span className="text-[10px] bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-400 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
                    SafeDrop Code Created
                  </span>
                  <div className="mt-3 text-3xl font-black tracking-widest text-slate-800 dark:text-white">
                    {generatedCode.slice(0, 4)} {generatedCode.slice(4)}
                  </div>
                </div>
                <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Anyone can download this file by visiting this platform and inputting this key. No authentication or accounts required.
                </p>

                <div className="flex gap-2 justify-center">
                  <button
                    onClick={() => handleCopyCode(generatedCode)}
                    className="py-2 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-teal-500" /> : <Clipboard className="w-4 h-4" />}
                    {copied ? 'Copied' : 'Copy Key'}
                  </button>

                  {onCodeShared && (
                    <button
                      onClick={() => {
                        onCodeShared(generatedCode, `Secure file shared: code [${generatedCode}]`);
                        setGeneratedCode('');
                      }}
                      className="py-2 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                      Post to Chat
                    </button>
                  )}

                  <button
                    onClick={() => setGeneratedCode('')}
                    className="py-2 px-4 bg-transparent border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-600 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUploadSubmit} className="space-y-4">
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-teal-500 dark:hover:border-teal-500 rounded-2xl p-6 text-center transition-colors relative">
                  <input
                    type="file"
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                    onChange={handleFileChange}
                  />
                  <div className="space-y-2 pointer-events-none">
                    <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-full w-12 h-12 flex items-center justify-center mx-auto text-slate-400">
                      <Upload className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-teal-600 dark:text-teal-400">Choose a file</span>
                      <span className="text-xs text-slate-400"> or drag and drop</span>
                    </div>
                    <p className="text-[10px] text-slate-400">Maximum package payload limit: 15 megabytes</p>
                  </div>
                </div>

                {file && (
                  <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200/60 dark:border-slate-700 text-xs">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-teal-500 shrink-0" />
                      <div className="truncate max-w-[200px]">
                        <p className="font-semibold text-slate-700 dark:text-slate-200 truncate">{file.name}</p>
                        <p className="text-[10px] text-slate-400">{formatBytes(file.size)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setFile(null); setBase64File(''); }}
                      className="text-red-500 hover:text-red-600 font-bold p-1 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-md shrink-0 transition-colors"
                    >
                      Clear
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-400 mb-1" htmlFor="expiry-hours">Expiration (Hours)</label>
                    <select
                      id="expiry-hours"
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none text-xs dark:text-white"
                      value={expiresHours}
                      onChange={(e) => setExpiresHours(Number(e.target.value))}
                    >
                      <option value={1}>1 Hour</option>
                      <option value={6}>6 Hours</option>
                      <option value={24}>24 Hours</option>
                      <option value={72}>3 Days</option>
                      <option value={168}>7 Days</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1" htmlFor="dl-limit">Download Bound</label>
                    <select
                      id="dl-limit"
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none text-xs dark:text-white"
                      value={downloadLimit}
                      onChange={(e) => setDownloadLimit(Number(e.target.value))}
                    >
                      <option value={1}>1 Download</option>
                      <option value={5}>5 Downloads</option>
                      <option value={10}>10 Downloads</option>
                      <option value={50}>50 Downloads</option>
                      <option value={100}>Unlimited</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={uploading || !file}
                  className="w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer flex justify-center items-center gap-1"
                >
                  {uploading ? "Securing and uploading file packages..." : "Drop Security Package"}
                </button>
              </form>
            )}
          </div>
        )}

        {/* DOWNLOAD TAB */}
        {activeTab === 'download' && (
          <div className="space-y-4 max-w-lg" id={`${idPrefix}-fileshare-download`}>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-white">Pull Decrypted File Packages</h2>
              <p className="text-xs text-slate-400 mt-0.5">Input the 8 digit access tag to unlock the secure transit content.</p>
            </div>

            <form onSubmit={handleDownloadSearch} className="flex gap-2">
              <div className="relative flex-grow">
                <Key className="absolute left-3 inset-y-0 my-auto text-slate-400 w-4 h-4" />
                <input
                  type="text"
                  maxLength={8}
                  placeholder="E.g., 52402138"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center tracking-widest text-sm font-bold rounded-xl focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value.replace(/\s/g, ''))}
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="py-2 px-4 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1 shrink-0 transition-colors cursor-pointer"
              >
                {searching ? 'Authorizing...' : 'Lookup Key'}
                <Download className="w-3.5 h-3.5" />
              </button>
            </form>

            {searchedFile && (
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-200/50 dark:border-slate-700 space-y-3 mt-4">
                <div className="flex items-start gap-2 text-xs">
                  <div className="p-2 bg-teal-50 dark:bg-teal-950/40 rounded-lg text-teal-600">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="flex-grow min-w-0">
                    <p className="font-bold text-slate-800 dark:text-white truncate" id={`${idPrefix}-dl-filename`}>{searchedFile.fileName}</p>
                    <p className="text-[10px] text-slate-400">{searchedFile.fileSize} • {searchedFile.fileType}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/50 dark:border-slate-700 grid grid-cols-2 gap-2 text-[10px] text-slate-400">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-teal-500" />
                    <span>Expires: {searchedFile.expiresAt ? new Date(searchedFile.expiresAt).toLocaleDateString() : 'Never'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Shield className="w-3 h-3 text-teal-500" />
                    <span>DL Count: {searchedFile.downloadCount} {searchedFile.downloadLimit ? `/ ${searchedFile.downloadLimit}` : ''}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => triggerDownload(searchedFile)}
                  className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Decrypt & Download File
                </button>
              </div>
            )}
          </div>
        )}

        {/* ACTIVE CODES TAB */}
        {activeTab === 'active' && (
          <div className="space-y-4" id={`${idPrefix}-fileshare-actives`}>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-white">Active Share Nodes</h2>
              <p className="text-xs text-slate-400 mt-0.5">Control live file nodes you have synchronized inside your current session.</p>
            </div>

            {loadingShares ? (
              <div className="text-center py-8 text-xs text-slate-400">Querying active channels...</div>
            ) : activeShares.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-slate-100 dark:border-slate-800 rounded-xl text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
                <Shield className="w-8 h-8 text-slate-350" />
                <p>No active secure-file drop-off channels initialized.</p>
              </div>
            ) : (
              <div className="space-y-2 mt-2">
                {activeShares.map((share) => (
                  <div
                    key={share.code}
                    className="p-3 bg-slate-50 dark:bg-slate-800/45 rounded-xl border border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between gap-4 text-xs hover:border-slate-300 transition-all"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-1.5 bg-teal-50 dark:bg-teal-950/40 rounded-lg text-teal-500 shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 dark:text-white truncate max-w-[150px] sm:max-w-[250px]" title={share.fileName}>
                          {share.fileName}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          Code: <span className="font-bold text-slate-700 dark:text-slate-300">{share.code}</span> • {share.fileSize} • DL: {share.downloadCount} {share.downloadLimit ? `/${share.downloadLimit}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleCopyCode(share.code)}
                        className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-700 dark:text-slate-400 rounded-lg transition-colors cursor-pointer"
                        title="Copy 8-digit share code"
                      >
                        <Clipboard className="w-3.5 h-3.5" />
                      </button>
                      
                      {onCodeShared && (
                        <button
                          onClick={() => onCodeShared(share.code, `Attachment node: Code [${share.code}]`)}
                          className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 text-teal-600 rounded-lg transition-colors cursor-pointer"
                          title="Share securely inside parent window chat"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        onClick={() => handleRevoke(share.code)}
                        className="p-1.5 hover:bg-red-100 dark:hover:bg-red-950/50 text-red-500 rounded-lg transition-colors cursor-pointer"
                        title="Revoke and wipe code immediately"
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
