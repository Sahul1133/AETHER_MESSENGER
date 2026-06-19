import React from 'react';
import { Eye, Type, Play, Volume2, Check, Settings, Accessibility } from 'lucide-react';
import { AccessibilitySettings } from '../types';

interface AccessibilityControlProps {
  settings: AccessibilitySettings;
  onChange: (updates: Partial<AccessibilitySettings>) => void;
  idPrefix: string;
}

export default function AccessibilityControl({ settings, onChange, idPrefix }: AccessibilityControlProps) {
  return (
    <div className="bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-white/10 p-5 space-y-4 shadow-2xl" id={`${idPrefix}-accessibility-settings-plate`}>
      <div className="flex items-center gap-2 border-b border-white/5 pb-3">
        <Accessibility className="w-5 h-5 text-teal-400" />
        <div>
          <h3 className="text-sm font-bold text-white tracking-tight">Accessibility & UI Settings</h3>
          <p className="text-[10px] text-slate-400">Configure visual contrast and font preferences</p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Font Scaling */}
        <div className="space-y-1.5">
          <label className="text-[11px] uppercase tracking-wider text-slate-500 font-bold block">
            Font Scaling Selection
          </label>
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-950/60 rounded-xl border border-white/5">
            {(['small', 'medium', 'large', 'extra-large'] as const).map((sz) => (
              <button
                key={sz}
                onClick={() => onChange({ fontScale: sz })}
                className={`py-1.5 text-[10px] font-semibold rounded-lg capitalize transition-all ${
                  settings.fontScale === sz
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {sz.replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* High Contrast Mode */}
        <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/20 border border-white/5 hover:border-white/10 transition-colors">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400 border border-blue-500/20">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">High Contrast UI Layout</p>
              <p className="text-[10px] text-slate-500">Sharpen container borders and color spectrum weights</p>
            </div>
          </div>
          <button
            onClick={() => onChange({ highContrast: !settings.highContrast })}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
              settings.highContrast ? 'bg-teal-500' : 'bg-slate-800'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-all transform ${
                settings.highContrast ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Reduced Motion Toggle */}
        <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/20 border border-white/5 hover:border-white/10 transition-colors">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400 border border-blue-500/20">
              <Play className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Reduced Motion Loops</p>
              <p className="text-[10px] text-slate-500">Fades and overrides animations with instant transitions</p>
            </div>
          </div>
          <button
            onClick={() => onChange({ reducedMotion: !settings.reducedMotion })}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
              settings.reducedMotion ? 'bg-teal-500' : 'bg-slate-800'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-all transform ${
                settings.reducedMotion ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Screen Reader Cues */}
        <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/20 border border-white/5 hover:border-white/10 transition-colors">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400 border border-blue-500/20">
              <Volume2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Integrated Screen Reader labels</p>
              <p className="text-[10px] text-slate-500">Inject active screen markers and aria descriptions</p>
            </div>
          </div>
          <button
            onClick={() => onChange({ screenReaderCues: !settings.screenReaderCues })}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
              settings.screenReaderCues ? 'bg-teal-500' : 'bg-slate-800'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-all transform ${
                settings.screenReaderCues ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Accent / Themes note */}
        <div className="p-3 bg-blue-900/15 border border-blue-500/20 rounded-xl">
          <p className="text-[10px] text-blue-300 leading-normal">
            <strong>Frosted Glass Config:</strong> Standard light/dark styles are coordinated programmatically to preserve accessible color contrasts at all visual ratios.
          </p>
        </div>
      </div>
    </div>
  );
}
