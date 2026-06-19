import React from 'react';
import { Shield, Key, Share2, Palette, Video, Cloud, Accessibility } from 'lucide-react';

interface AboutSectionProps {
  idPrefix: string;
}

export default function AboutSection({ idPrefix }: AboutSectionProps) {
  return (
    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-2xl p-6 border border-slate-200/55 dark:border-slate-800/55 shadow-xl max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl font-sans" id={`${idPrefix}-about-title`}>
          Nexus Collab - Secure Collaboration
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 font-mono">
          High fidelity communication meets airtight data ownership
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Shield */}
        <div className="flex flex-col items-center text-center p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors" id={`${idPrefix}-feature-shield`}>
          <div className="p-3 bg-teal-50 dark:bg-teal-950/40 rounded-lg text-teal-600 dark:text-teal-400 mb-3">
            <Shield className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-white">End-to-End Encrypted Chats</h3>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            All private communications are encrypted inside your browser via AES-GCM before transmitting. No server can analyze your thoughts.
          </p>
        </div>

        {/* Share */}
        <div className="flex flex-col items-center text-center p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors" id={`${idPrefix}-feature-share`}>
          <div className="p-3 bg-sky-50 dark:bg-sky-950/40 rounded-lg text-sky-600 dark:text-sky-400 mb-3">
            <Share2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-white">8-Digit Code File Share</h3>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Upload files & retrieve unique, transient codes. Anyone can download safely using only the key — no sign-up or contact registration required.
          </p>
        </div>

        {/* Video Call */}
        <div className="flex flex-col items-center text-center p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors" id={`${idPrefix}-feature-video`}>
          <div className="p-3 bg-violet-50 dark:bg-violet-950/40 rounded-lg text-violet-600 dark:text-violet-400 mb-3">
            <Video className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-white">WebRTC Media Conferencing</h3>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Hold direct peer-to-peer visual audits and conferences with screen sharing, microphone control, and responsive participants layouts.
          </p>
        </div>

        {/* Pen */}
        <div className="flex flex-col items-center text-center p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors" id={`${idPrefix}-feature-whiteboard`}>
          <div className="p-3 bg-pink-50 dark:bg-pink-950/40 rounded-lg text-pink-600 dark:text-pink-400 mb-3">
            <Palette className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-white">Whiteboard Sync</h3>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Co-design ideas with real-time vector coordinate synchronization. Highlight details, choose pen colors, draw together, and export designs.
          </p>
        </div>

        {/* Backups */}
        <div className="flex flex-col items-center text-center p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors" id={`${idPrefix}-feature-cloud`}>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg text-indigo-600 dark:text-indigo-400 mb-3">
            <Cloud className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-white">Google Drive Integration</h3>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Preserve your conversations safely inside your Google Drive. Seamlessly synchronize, backup, and restore history logs on command.
          </p>
        </div>

        {/* Accessibility */}
        <div className="flex flex-col items-center text-center p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors" id={`${idPrefix}-feature-access`}>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-lg text-amber-600 dark:text-amber-400 mb-3">
            <Accessibility className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-white">Accessible & Universal</h3>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Equipped with screen reader labels, keyboard navigable menus, custom font sizing, reduced motion filters, and high-contrast styling.
          </p>
        </div>
      </div>
    </div>
  );
}
