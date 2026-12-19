import React, { useState } from 'react';
import { useClub } from '../../context/ClubContext';
import {
  Trophy,
  Users,
  Compass,
  FileSpreadsheet,
  Share2,
  RotateCw,
  Building2,
  Lock,
  ShieldCheck,
  Bell,
  BarChart3,
} from 'lucide-react';
import { NextRoundBanner } from './NextRoundBanner';

export type TabType = 'standings' | 'scouting' | 'players' | 'simulator' | 'exports' | 'prediction' | 'attendances';

interface Props {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  onRefresh: () => void;
  isLoading: boolean;
  onOpenClubSelector: () => void;
  isDirectorMode: boolean;
  onOpenDirectorAuth: () => void;
  onLockDirectorMode: () => void;
  onOpenSchedule: () => void;
  onOpenWhatsNew?: () => void;
  hasUnseenWhatsNew?: boolean;
}

export const Navbar: React.FC<Props> = ({
  activeTab,
  setActiveTab,
  onRefresh,
  isLoading,
  onOpenClubSelector,
  isDirectorMode,
  onOpenDirectorAuth,
  onLockDirectorMode,
  onOpenSchedule,
  onOpenWhatsNew,
  hasUnseenWhatsNew,
}) => {
  const { clubId, clubName } = useClub();
  const [logoError, setLogoError] = useState(false);

  React.useEffect(() => {
    setLogoError(false);
  }, [clubId]);

  const baseNavItems = [
    { id: 'standings' as const, label: 'Équipes & Classements', mobileLabel: 'Équipes', icon: Trophy },
    { id: 'scouting' as const, label: 'Prochains Matchs', mobileLabel: 'Matchs', icon: Compass },
    { id: 'prediction' as const, label: 'Prédiction Montée/Descente', mobileLabel: 'Prédiction', icon: Compass },
    { id: 'players' as const, label: 'Joueurs du Club', mobileLabel: 'Joueurs', icon: Users },
  ];

  const directorNavItems = [
    { id: 'simulator' as const, label: 'Simulateur & Règles FRBE', mobileLabel: 'Simulateur', icon: FileSpreadsheet },
    { id: 'exports' as const, label: 'Exports & Mails', mobileLabel: 'Exports', icon: Share2 },
    { id: 'attendances' as const, label: 'Présences des Joueurs', mobileLabel: 'Présences', icon: BarChart3 },
  ];

  const navItems = isDirectorMode
    ? [...baseNavItems, ...directorNavItems]
    : baseNavItems;

  return (
    <>
      <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-10 pt-3 sm:pt-5">
        <header className="relative bg-white border border-slate-300/80 rounded-2xl shadow-xs overflow-hidden flex flex-col">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between px-4 py-3.5 sm:px-6 border-b border-slate-200 gap-3.5">
            {/* Brand + Mobile Quick Refresh */}
            <div className="flex items-center justify-between gap-3 w-full lg:w-auto">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-11 w-11 items-center justify-center bg-emerald-900 text-white rounded-xl overflow-hidden shrink-0 shadow-xs border border-emerald-800">
                  {!logoError ? (
                    <img
                      src={`/clubs/${clubId}.png`}
                      alt={`Logo du club ${clubName}`}
                      width={44}
                      height={44}
                      className="h-full w-full object-contain p-1 bg-white"
                      onError={() => setLogoError(true)}
                    />
                  ) : (
                    <Trophy className="h-5 w-5 text-amber-300" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-900 block">
                    Interclubs FRBE 2026-2027
                  </span>
                  <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900 leading-tight truncate">
                    Tableau de Bord
                  </h1>
                </div>
              </div>

              <div className="flex lg:hidden items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={isLoading}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 transition-colors"
                  aria-label="Actualiser les données FRBE"
                  title="Actualiser les données FRBE"
                >
                  <RotateCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Action Controls */}
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:justify-end">
              {/* Interactive Next Round Countdown */}
              <NextRoundBanner onClick={onOpenSchedule} />

              {/* What's New Button */}
              {onOpenWhatsNew && (
                <button
                  type="button"
                  onClick={onOpenWhatsNew}
                  className="min-h-[44px] sm:min-h-[38px] relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 transition-colors"
                  title="Découvrir les dernières nouveautés et mises à jour"
                  aria-label="Nouveautés et mises à jour"
                >
                  <Bell className="h-4 w-4 text-amber-800 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Nouveautés</span>
                  {hasUnseenWhatsNew && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-800 text-white">
                      NEW
                    </span>
                  )}
                </button>
              )}

              {/* Club Selector Button */}
              <button
                type="button"
                onClick={onOpenClubSelector}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-800 bg-[#FAF8F5] hover:bg-slate-100 border border-slate-300 transition-colors"
                title="Changer de club"
              >
                <Building2 className="h-4 w-4 text-emerald-800 shrink-0" aria-hidden="true" />
                <span className="font-mono">
                  Club <strong className="font-bold text-slate-900">{clubId}</strong>
                  <span className="font-sans text-slate-700 hidden xl:inline ml-1">({clubName})</span>
                </span>
              </button>

              {/* Unified Director / Guest Mode Toggle */}
              {isDirectorMode ? (
                <button
                  type="button"
                  onClick={onLockDirectorMode}
                  className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 transition-colors"
                  title="Mode Directeur actif. Cliquez pour passer en Vue Invité"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-800 shrink-0" aria-hidden="true" />
                  <span>Directeur</span>
                  <span className="text-[11px] text-emerald-800 font-sans font-semibold">(quitter)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenDirectorAuth}
                  className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-colors"
                  title="Activer l'Espace Directeur"
                >
                  <Lock className="h-3.5 w-3.5 text-slate-700 shrink-0" aria-hidden="true" />
                  <span>Directeur</span>
                </button>
              )}

              {/* Desktop Refresh Button */}
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                className="hidden lg:inline-flex min-h-[38px] items-center gap-2 bg-emerald-800 hover:bg-emerald-900 text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                title="Actualiser les données FRBE"
              >
                <RotateCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Actualiser</span>
              </button>
            </div>
          </div>

          {/* Desktop & Tablet Tab Navigation (No horizontal scrollbar: wraps cleanly) */}
          <div className="hidden md:block px-6 bg-[#FFFDF9]">
            <nav aria-label="Navigation principale" className="flex flex-wrap items-center gap-x-6 gap-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`min-h-[46px] inline-flex items-center gap-2 whitespace-nowrap py-3 text-sm transition-colors border-b-2 ${
                      isActive
                        ? 'border-emerald-800 font-bold text-emerald-950'
                        : 'border-transparent text-slate-700 hover:text-slate-900 hover:border-slate-300 font-semibold'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${isActive ? 'text-emerald-800' : 'text-slate-600'}`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </header>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (Always reachable without scrolling back to top) */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-300 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] pb-[env(safe-area-inset-bottom)]"
      >
        <div
          className="grid gap-1 px-1.5 py-1"
          style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[54px] flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] transition-colors ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-900 font-bold'
                    : 'text-slate-700 hover:bg-slate-100 font-semibold'
                }`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 ${isActive ? 'text-emerald-800' : 'text-slate-600'}`}
                  aria-hidden="true"
                />
                <span className="truncate max-w-full leading-none">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
