import React, { useState, useMemo } from 'react';
import { ClubProvider, useClub } from './context/ClubContext';
import { SimulatorProvider } from './context/SimulatorContext';
import { useClubData } from './hooks/useClubData';
import { Navbar, TabType } from './components/layout/Navbar';
import { StandingsTab } from './components/standings/StandingsTab';
import { PlayerPerformanceTab } from './components/players/PlayerPerformanceTab';
import { ScoutingTab } from './components/scouting/ScoutingTab';
import { SimulatorTab } from './components/simulator/SimulatorTab';
import { ExportsTab } from './components/exports/ExportsTab';
import { PredictionTab } from './components/prediction/PredictionTab';
import { AttendanceTab } from './components/players/AttendanceTab';
import { DirectorAuthModal } from './components/common/DirectorAuthModal';
import { ClubSelectorModal } from './components/layout/ClubSelectorModal';
import { CalendarScheduleModal } from './components/layout/CalendarScheduleModal';
import { WhatsNewModal } from './components/layout/WhatsNewModal';
import { extractFullSeasonSchedule, getUpcomingRoundNumber } from './domain/calendar';
import { checkServerHealth, fetchRoundDrafts } from './api/backendClient';
import { Loader2, AlertCircle, RotateCcw } from 'lucide-react';

const DashboardContent: React.FC = () => {
  // Default to standings tab with all tabs accessible
  const [activeTab, setActiveTab] = useState<TabType>('standings');
  const [isDirectorMode, setIsDirectorMode] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isClubSelectorOpen, setIsClubSelectorOpen] = useState<boolean>(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState<boolean>(false);
  const [selectedScoutingRound, setSelectedScoutingRound] = useState<number>(() => getUpcomingRoundNumber());

  // What's New / Nouveautés modal state
  const [isWhatsNewOpen, setIsWhatsNewOpen] = useState<boolean>(false);
  const [autoOpenProjections, setAutoOpenProjections] = useState<boolean>(false);
  const [hasUnseenWhatsNew, setHasUnseenWhatsNew] = useState<boolean>(() => {
    try {
      return localStorage.getItem('interclub_whats_new_seen_v2_4') !== 'true';
    } catch {
      return true;
    }
  });

  const handleOpenWhatsNew = () => {
    setIsWhatsNewOpen(true);
    setHasUnseenWhatsNew(false);
    try {
      localStorage.setItem('interclub_whats_new_seen_v2_4', 'true');
    } catch {}
  };

  const handleNavigateFromWhatsNew = (action: {
    tab?: TabType;
    openSchedule?: boolean;
    openProjections?: boolean;
  }) => {
    setIsWhatsNewOpen(false);
    setHasUnseenWhatsNew(false);
    try {
      localStorage.setItem('interclub_whats_new_seen_v2_4', 'true');
    } catch {}

    if (action.tab) {
      setActiveTab(action.tab);
    }
    if (action.openSchedule) {
      setIsScheduleModalOpen(true);
    }
    if (action.openProjections) {
      setAutoOpenProjections(true);
    }
  };

  React.useEffect(() => {
    // Wake up Neon & backend in background on load (only if a backend URL is configured)
    if (import.meta.env?.VITE_API_URL && import.meta.env.VITE_API_URL.trim() !== '') {
      checkServerHealth().catch(() => {});
    }
  }, []);

  const { clubId } = useClub();
  const {
    loading,
    error,
    club,
    venues,
    playerStats,
    standings,
    projections,
    scouting,
    latestMatches,
    allDivisions,
    playerDirectory,
    isFallback,
    refresh,
    getScoutingForRound,
  } = useClubData();

  const fullSchedule = useMemo(() => {
    return extractFullSeasonSchedule(allDivisions, clubId, standings, playerDirectory);
  }, [allDivisions, clubId, standings, playerDirectory]);

  const handleSelectRoundFromSchedule = (roundNumber: number) => {
    setSelectedScoutingRound(roundNumber);
    setActiveTab('scouting');
    setIsScheduleModalOpen(false);
  };

  const handleDirectorAuthSuccess = () => {
    setIsDirectorMode(true);
    setIsAuthModalOpen(false);

    // Wake up Neon & backend in background
    checkServerHealth().catch(() => {});
    fetchRoundDrafts(1, undefined, clubId).catch(() => {});
  };

  const handleLockDirectorMode = () => {
    setIsDirectorMode(false);
    if (activeTab === 'simulator' || activeTab === 'exports') {
      setActiveTab('standings');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-50">
        <Loader2 className="h-10 w-10 text-emerald-600 animate-spin" />
        <h3 className="mt-4 text-lg font-bold text-slate-900 tracking-tight">
          Chargement de l'Échiquier...
        </h3>
        <p className="mt-1 text-sm font-mono text-slate-500">
          Synchronisation FRBE pour le matricule {clubId}
        </p>
      </div>
    );
  }

  if (error || !club) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center bg-slate-50">
        <div className="h-16 w-16 bg-white border border-rose-200 rounded-2xl flex items-center justify-center text-rose-600 mb-4 shadow-xs">
          <AlertCircle className="h-8 w-8" />
        </div>
        <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Erreur de connexion</h3>
        <p className="mt-2 max-w-md text-base text-slate-600">
          {error || 'Impossible de charger les données du club.'}
        </p>
        <button
          onClick={refresh}
          className="mt-6 chess-button inline-flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onRefresh={refresh}
        isLoading={loading}
        onOpenClubSelector={() => setIsClubSelectorOpen(true)}
        isDirectorMode={isDirectorMode}
        onOpenDirectorAuth={() => setIsAuthModalOpen(true)}
        onLockDirectorMode={handleLockDirectorMode}
        onOpenSchedule={() => setIsScheduleModalOpen(true)}
        onOpenWhatsNew={handleOpenWhatsNew}
        hasUnseenWhatsNew={hasUnseenWhatsNew}
      />

      {isFallback && (
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pt-3">
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-center text-sm font-semibold text-amber-800">
            Le serveur principal FRBE est indisponible. Utilisation des archives de sauvegarde.
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-10 py-5 sm:py-8 relative">
        {/* Unified Équipes & Classements Tab (Club Hub + Divisions + Projections) */}
        {activeTab === 'standings' && (
          <div className="animate-in fade-in duration-300">
            <StandingsTab
              standings={standings}
              projections={projections}
              club={club}
              clubName={club.name}
              playerStats={playerStats}
              latestMatches={latestMatches}
              autoOpenProjections={autoOpenProjections}
              onProjectionsOpened={() => setAutoOpenProjections(false)}
              onNavigateTab={setActiveTab}
            />
          </div>
        )}

        {/* Players Tab */}
        {activeTab === 'players' && (
          <div className="animate-in fade-in duration-300">
            <PlayerPerformanceTab players={playerStats} clubName={club.name} />
          </div>
        )}

        {/* Next Matches / Scouting Tab */}
        {activeTab === 'scouting' && (
          <div className="animate-in fade-in duration-300">
            <ScoutingTab
              scouting={scouting}
              clubName={club.name}
              selectedRoundNumber={selectedScoutingRound}
              onSelectRoundNumber={setSelectedScoutingRound}
              getScoutingForRound={getScoutingForRound}
            />
          </div>
        )}

        {/* Simulator Tab */}
        {activeTab === 'simulator' && (
          <div className="animate-in fade-in duration-300">
            <SimulatorTab
              players={club.players || []}
              teams={club.teams || []}
              clubName={club.name}
              clubId={clubId}
              scouting={scouting}
              schedule={fullSchedule}
              venues={venues}
            />
          </div>
        )}

        {/* Exports Tab */}
        {activeTab === 'exports' && (
          <div className="animate-in fade-in duration-300">
            <ExportsTab
              club={club}
              divisions={allDivisions}
              playerDirectory={playerDirectory}
              scouting={scouting}
            />
          </div>
        )}

        {/* Attendance Tab */}
        {activeTab === 'attendances' && (
          <div className="animate-in fade-in duration-300">
            <AttendanceTab clubName={club.name} />
          </div>
        )}

        {/* Prediction Tab */}
        {activeTab === 'prediction' && (
          <div className="animate-in fade-in duration-300">
            <PredictionTab
              club={club}
              _standings={standings}
              projections={projections}
              allDivisions={allDivisions}
              playerDirectory={playerDirectory}
              clubId={clubId}
            />
          </div>
        )}
      </main>

      <footer className="mt-auto border-t border-slate-200 bg-white pt-6 pb-24 md:pb-6 text-center text-sm text-slate-700">
        <div className="font-bold text-slate-900 tracking-tight mb-1">INTERCLUBS FRBE</div>
        Tableau de bord officiel &bull; Fédération Royale Belge des Échecs
      </footer>

      {/* Club Selector Modal */}
      <ClubSelectorModal
        isOpen={isClubSelectorOpen}
        onClose={() => setIsClubSelectorOpen(false)}
      />

      {/* Interclub Full Schedule & France Clash Modal */}
      <CalendarScheduleModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        schedule={fullSchedule}
        onSelectRound={handleSelectRoundFromSchedule}
      />

      {/* Director Password / Unlock Modal */}
      <DirectorAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={handleDirectorAuthSuccess}
      />

      {/* What's New / Dernières Mises à Jour Modal */}
      <WhatsNewModal
        isOpen={isWhatsNewOpen}
        onClose={() => setIsWhatsNewOpen(false)}
        onNavigate={handleNavigateFromWhatsNew}
      />
    </div>
  );
};

export function App() {
  return (
    <ClubProvider>
      <SimulatorProvider>
        <DashboardContent />
      </SimulatorProvider>
    </ClubProvider>
  );
}

export default App;
