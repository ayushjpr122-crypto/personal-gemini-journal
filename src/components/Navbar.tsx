import React from 'react';
import { 
  PenLine, 
  History, 
  BarChart3, 
  ShieldCheck, 
  LogOut, 
  Lock
} from 'lucide-react';
import type { UserProfile } from '../types';

interface NavbarProps {
  currentView: 'editor' | 'history' | 'insights' | 'security';
  onViewChange: (view: 'editor' | 'history' | 'insights' | 'security') => void;
  userProfile: UserProfile | null;
  onSignOut: () => void;
  onOpenSecurityModal: () => void;
  totalEntriesCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onViewChange,
  userProfile,
  onSignOut,
  onOpenSecurityModal,
  totalEntriesCount,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-900 text-white border-b border-slate-800 shadow-sm transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            id="brand-home-btn"
            onClick={() => onViewChange('editor')}
            className="flex items-center gap-3 text-left group focus:outline-none cursor-pointer"
          >
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center font-bold text-lg text-white shadow-md shadow-indigo-900/30 group-hover:scale-105 transition-transform">
              G
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-semibold text-white text-base sm:text-lg tracking-tight">
                  Personal Gemini
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 uppercase tracking-wide">
                  <Lock className="w-2.5 h-2.5" /> Isolated
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden md:block font-mono">
                End-to-End User Bound • Cloud Run Active
              </p>
            </div>
          </button>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1.5 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60" aria-label="Main Navigation">
          <button
            type="button"
            id="nav-write-btn"
            onClick={() => onViewChange('editor')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
              currentView === 'editor'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/40 font-semibold'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>Active Session</span>
          </button>

          <button
            type="button"
            id="nav-history-btn"
            onClick={() => onViewChange('history')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
              currentView === 'history'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/40 font-semibold'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History Log</span>
            {totalEntriesCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] bg-slate-700 text-slate-300 font-mono">
                {totalEntriesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            id="nav-insights-btn"
            onClick={() => onViewChange('insights')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
              currentView === 'insights'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/40 font-semibold'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Analytics</span>
          </button>

          <button
            type="button"
            id="nav-security-btn"
            onClick={onOpenSecurityModal}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all cursor-pointer"
            title="View Security & Threat Model Audit"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">Privacy Vault</span>
          </button>
        </nav>

        {/* User Profile & Sign Out */}
        <div className="flex items-center gap-3">
          {userProfile && (
            <div className="flex items-center gap-2.5 p-1 sm:px-2.5 sm:py-1 bg-slate-800/60 rounded-xl border border-slate-700/50">
              {userProfile.photoURL ? (
                <img
                  src={userProfile.photoURL}
                  alt={userProfile.displayName || 'User Avatar'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-lg border border-slate-600 object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-lg bg-indigo-400 flex-shrink-0 flex items-center justify-center font-bold text-slate-950 text-xs">
                  {(userProfile.displayName || userProfile.email || 'AT').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="hidden xl:block text-left leading-tight">
                <p className="text-xs font-semibold text-slate-200 truncate max-w-[120px]">
                  {userProfile.displayName || 'Journaler'}
                </p>
                <p className="text-[10px] text-slate-400 font-mono truncate max-w-[120px]">
                  {userProfile.email ? userProfile.email.split('@')[0] : 'ID: isolated'}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            id="sign-out-btn"
            onClick={onSignOut}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 hover:text-rose-300 border border-slate-700 hover:border-rose-800 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>

      </div>
    </header>
  );
};
