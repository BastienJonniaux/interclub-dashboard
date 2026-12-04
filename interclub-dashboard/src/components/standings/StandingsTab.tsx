import React, { useState, useMemo } from 'react';
import { ClubFrbe } from '../../modelsFRBE';
import { DivisionStandingTable, getDivisionBadgeStyle } from '../../domain/standings';
import { DivisionProjections } from '../../domain/projections';
import { LatestTeamMatch } from '../../domain/matches';
import { PlayerStats } from '../../domain/performance';
import {
  extractGiantKillers,
  extractTopScorers,
  extractClubRoundSummary,
  formatChessScore,
} from '../../domain/clubHub';
import { LatestMatchesSection } from './LatestMatchesSection';
import { DivisionProjectionsView } from './DivisionProjectionsView';
import { TeamHoverCard } from '../common/TeamHoverCard';
import { PlayerHoverCard } from '../common/PlayerHoverCard';
import { TabType } from '../layout/Navbar';
import {
  Trophy,
  ChevronDown,
  ChevronUp,
  Award,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  ChevronRight,
  Flame,
  ArrowRight,
} from 'lucide-react';

interface Props {
  standings: DivisionStandingTable[];
  clubName: string;
  club?: ClubFrbe;
  playerStats?: PlayerStats[];
  latestMatches?: LatestTeamMatch[];
  projections?: DivisionProjections[];
  autoOpenProjections?: boolean;
  onProjectionsOpened?: () => void;
  onNavigateTab?: (tab: TabType) => void;
}

export const StandingsTab: React.FC<Props> = ({
  standings,
  clubName,
  club,
  playerStats = [],
  latestMatches = [],
  projections = [],
  autoOpenProjections,
  onProjectionsOpened,
  onNavigateTab,
}) => {
  const [expandedDiv, setExpandedDiv] = useState<string | null>(null);
  const [divViewModes, setDivViewModes] = useState<Record<string, 'standings' | 'projections'>>({});
  const [highlightedDiv, setHighlightedDiv] = useState<string | null>(null);
  const [logoError, setLogoError] = useState(false);

  // Domain extractions for club summary & honors
  const roundSummary = useMemo(() => extractClubRoundSummary(latestMatches), [latestMatches]);
  const giantKillers = useMemo(() => extractGiantKillers(playerStats), [playerStats]);
  const topScorers = useMemo(() => extractTopScorers(playerStats), [playerStats]);

  const openDivisionProjections = (key: string) => {
    setExpandedDiv(key);
    setDivViewModes((prev) => ({ ...prev, [key]: 'projections' }));
    setHighlightedDiv(key);
    setTimeout(() => {
      setHighlightedDiv(null);
    }, 2500);

    setTimeout(() => {
      const el = document.getElementById(`details-${key}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 120);
  };

  const openDivisionStandings = (key: string) => {
    setExpandedDiv(key);
    setDivViewModes((prev) => ({ ...prev, [key]: 'standings' }));
    setHighlightedDiv(key);
    setTimeout(() => {
      setHighlightedDiv(null);
    }, 2000);

    setTimeout(() => {
      const el = document.getElementById(`details-${key}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  React.useEffect(() => {
    if (autoOpenProjections && standings.length > 0) {
      const target =
        standings.find((s) =>
          projections.some((p) => p.division === s.division && p.index === s.index)
        ) || standings[0];
      const key = `${target.division}${target.index}`;
      openDivisionProjections(key);
      onProjectionsOpened?.();
    }
  }, [autoOpenProjections, standings, projections, onProjectionsOpened]);

  if (standings.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-slate-300 p-10 sm:p-12 text-center bg-white shadow-xs">
        <Trophy className="mx-auto h-12 w-12 text-amber-700" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-bold text-slate-900 tracking-tight">
          Aucun classement disponible
        </h2>
        <p className="mt-1.5 text-sm text-slate-700 max-w-md mx-auto">
          Les résultats de la première ronde ne sont pas encore publiés ou aucune équipe n'est trouvée pour ce club.
        </p>
      </div>
    );
  }

  const toggleExpand = (key: string) => {
    const willExpand = expandedDiv !== key;
    setExpandedDiv(willExpand ? key : null);

    if (willExpand) {
      setTimeout(() => {
        const el = document.getElementById(`details-${key}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }
  };

  const renderRankDiffBadge = (diff?: number) => {
    if (diff === undefined) return null;
    if (diff > 0) {
      return (
        <span
          className="inline-flex items-center gap-0.5 px-2 py-0.5 text-xs font-mono font-bold text-emerald-900 bg-emerald-50 border border-emerald-300 rounded-md tabular-nums"
          title={`+${diff} place${diff > 1 ? 's' : ''} gagnée${diff > 1 ? 's' : ''}`}
        >
          <TrendingUp className="h-3 w-3" aria-hidden="true" />
          +{diff}
        </span>
      );
    }
    if (diff < 0) {
      return (
        <span
          className="inline-flex items-center gap-0.5 px-2 py-0.5 text-xs font-mono font-bold text-red-900 bg-red-50 border border-red-300 rounded-md tabular-nums"
          title={`${diff} place${Math.abs(diff) > 1 ? 's' : ''} perdue${Math.abs(diff) > 1 ? 's' : ''}`}
        >
          <TrendingDown className="h-3 w-3" aria-hidden="true" />
          {diff}
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center gap-0.5 px-2 py-0.5 text-xs font-mono font-bold text-slate-700 bg-slate-100 border border-slate-300 rounded-md tabular-nums"
        title="Position inchangée"
      >
        <Minus className="h-3 w-3" aria-hidden="true" />
      </span>
    );
  };

  const renderFormPills = (
    history: {
      round: number;
      matchOutcome: 'win' | 'draw' | 'loss';
      teamScore: number;
      oppScore: number;
      opponentTeamName: string;
    }[]
  ) => {
    if (!history || history.length === 0) {
      return <span className="text-xs text-slate-600 font-mono">-</span>;
    }

    const recent = history.slice(-5);
    return (
      <div className="flex items-center gap-1.5">
        {recent.map((m, idx) => {
          let style = 'bg-amber-100 text-amber-900 border border-amber-300';
          let letter = 'N';
          if (m.matchOutcome === 'win') {
            style = 'bg-emerald-100 text-emerald-900 border border-emerald-300';
            letter = 'V';
          } else if (m.matchOutcome === 'loss') {
            style = 'bg-red-100 text-red-900 border border-red-300';
            letter = 'D';
          }

          return (
            <span
              key={idx}
              className={`inline-flex w-5 h-5 items-center justify-center rounded-full text-[11px] font-mono font-bold shrink-0 ${style}`}
              title={`Ronde ${m.round} : ${
                letter === 'V' ? 'Victoire' : letter === 'N' ? 'Nul' : 'Défaite'
              } (${m.teamScore} - ${m.oppScore}) contre ${m.opponentTeamName}`}
            >
              {letter}
            </span>
          );
        })}
      </div>
    );
  };

  const activePlayersCount = playerStats.filter((p) => p.gamesPlayed > 0).length;

  return (
    <div className="space-y-8 text-slate-900">
      {/* =========================================================================
          1. BANDEAU DU CLUB (VERT TOURNOI + INDICATEURS CHAUDS)
         ========================================================================= */}
      <section
        aria-label="Résumé du club"
        className="rounded-2xl overflow-hidden border border-emerald-900/20 shadow-sm bg-white"
      >
        {/* Top Banner in Tournament Felt Green */}
        <div className="bg-emerald-900 text-white px-5 py-6 sm:px-8 sm:py-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-center gap-4 sm:gap-5 min-w-0">
              <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl bg-white border-2 border-emerald-200/80 flex items-center justify-center shrink-0 overflow-hidden p-2 shadow-xs">
                {!logoError && club ? (
                  <img
                    src={`/clubs/${club.idclub}.png`}
                    alt={`Logo du club ${clubName}`}
                    width={80}
                    height={80}
                    fetchPriority="high"
                    className="h-full w-full object-contain"
                    onError={() => setLogoError(true)}
                  />
                ) : (
                  <Trophy className="h-8 w-8 text-amber-700" aria-hidden="true" />
                )}
              </div>

              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-emerald-100">
                  Club FRBE {club?.idclub || ''} • Interclubs Nationaux 2026-2027
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-0.5 break-words">
                  {clubName}
                </h1>
                <p className="text-sm text-emerald-100 mt-1 max-w-2xl leading-relaxed">
                  Classements en direct, forme des équipes et projections de fin de saison.
                </p>
              </div>
            </div>

            {projections && projections.length > 0 && (
              <div className="flex items-center gap-3 shrink-0 self-start lg:self-center">
                <button
                  type="button"
                  onClick={() => {
                    const target =
                      standings.find((s) =>
                        projections.some((p) => p.division === s.division && p.index === s.index)
                      ) || standings[0];
                    if (target) {
                      openDivisionProjections(`${target.division}${target.index}`);
                    }
                  }}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-emerald-950 bg-amber-100 hover:bg-amber-200 active:bg-amber-300 border border-amber-300 shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-emerald-900 focus-visible:ring-amber-300"
                  title="Ouvrir les simulations de fin de saison"
                >
                  <BarChart3 className="h-4 w-4 text-emerald-900 shrink-0" aria-hidden="true" />
                  <span>Voir les projections</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Warm KPI Strip */}
        {roundSummary && (
          <div className="bg-[#FFFDF9] px-5 py-5 sm:px-8 border-t border-amber-200/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            <div className="p-3.5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                Dernière ronde jouée
              </div>
              <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1 tabular-nums">
                Ronde {roundSummary.round}
              </div>
              <div className="text-sm text-slate-700 mt-0.5">
                {roundSummary.teamsCount} équipe{roundSummary.teamsCount > 1 ? 's' : ''} engagée{roundSummary.teamsCount > 1 ? 's' : ''}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                Bilan ronde {roundSummary.round}
              </div>
              <div className="text-2xl font-extrabold font-mono mt-1 tabular-nums flex items-center gap-2">
                <span className="text-emerald-800">{roundSummary.wins}V</span>
                <span className="text-amber-800">{roundSummary.draws}N</span>
                <span className="text-red-800">{roundSummary.losses}D</span>
              </div>
              <div className="text-sm text-slate-700 mt-0.5">
                {roundSummary.wins >= roundSummary.losses ? 'Week-end positif' : 'Week-end difficile'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                Points d'échiquiers
              </div>
              <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1 tabular-nums">
                {formatChessScore(roundSummary.boardPointsWon)}{' '}
                <span className="text-base font-semibold text-slate-600">
                  / {roundSummary.totalBoardPointsPossible}
                </span>
              </div>
              <div className="text-sm font-semibold text-emerald-800 mt-0.5">
                {roundSummary.totalBoardPointsPossible > 0
                  ? `${Math.round((roundSummary.boardPointsWon / roundSummary.totalBoardPointsPossible) * 100)}% de réussite`
                  : 'En attente'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-slate-200">
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                Joueurs actifs
              </div>
              <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1 tabular-nums">
                {activePlayersCount}{' '}
                <span className="text-base font-semibold text-slate-600">
                  / {playerStats.length}
                </span>
              </div>
              <div className="text-sm text-slate-700 mt-0.5">
                Membres alignés cette saison
              </div>
            </div>
          </div>
        )}
      </section>

      {/* =========================================================================
          2. VUE SYNTHÉTIQUE DES ÉQUIPES DU CLUB
         ========================================================================= */}
      <section aria-labelledby="heading-club-teams">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b-2 border-emerald-900/15 gap-2">
          <div>
            <h2 id="heading-club-teams" className="text-xl font-bold tracking-tight text-slate-900">
              Les Équipes du Club
            </h2>
            <p className="text-sm text-slate-700 mt-0.5">
              Classement actuel, derniers résultats et chances de montée ou maintien.
            </p>
          </div>
          <span className="text-sm font-mono font-semibold text-slate-700">
            {standings.length} équipe{standings.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-5">
          {standings.map((divTable) => {
            const our = divTable.ourTeam;
            const rank = our?.rank || '-';
            const totalTeams = divTable.teams.length;
            const isLeader = rank === 1;

            const maxMatchPoints = (our?.played || 0) * 2;
            const matchPoints = our?.matchPoints ?? 0;

            const divKey = `${divTable.division}${divTable.index}`;
            const divProj = projections?.find(
              (p) => p.division === divTable.division && p.index === divTable.index
            );
            const ourProj = divProj?.ourTeam;

            return (
              <article
                key={divKey}
                className={`bg-white border rounded-2xl p-5 shadow-xs flex flex-col justify-between transition-colors ${
                  isLeader
                    ? 'border-amber-300 ring-1 ring-amber-200'
                    : 'border-slate-300/80'
                }`}
              >
                <div>
                  {/* Card Top: Division badge, recent form, rank */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-2 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 text-xs font-mono font-bold tracking-wide uppercase rounded-md ${getDivisionBadgeStyle(
                            divTable.division
                          )}`}
                        >
                          {divTable.divisionLabel}
                        </span>

                        {our && our.matchHistory && our.matchHistory.length > 0 && (
                          <div className="inline-flex items-center">
                            {renderFormPills(our.matchHistory)}
                          </div>
                        )}
                      </div>

                      <h3 className="text-base font-bold tracking-tight text-slate-900 break-words">
                        {our?.teamName || `Équipe ${divTable.divisionLabel}`}
                      </h3>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <div
                        className={`flex h-10 w-10 items-center justify-center font-mono font-extrabold text-base rounded-xl border ${
                          isLeader
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : 'bg-slate-100 text-slate-900 border-slate-300'
                        }`}
                        title={isLeader ? 'Premier de la division' : `Classé ${rank}e`}
                      >
                        {isLeader ? <Award className="h-5 w-5 text-amber-800" aria-hidden="true" /> : rank}
                      </div>
                      {renderRankDiffBadge(our?.rankDiff)}
                    </div>
                  </div>

                  {/* Horizontal Metrics Banner: Rang, Pts Match, Départage */}
                  <div className="mt-4 grid grid-cols-3 divide-x divide-slate-300/70 bg-[#FAF8F5] border border-slate-200 rounded-xl py-2.5 px-1 text-center font-mono tabular-nums">
                    <div className="px-1">
                      <span className="block text-[11px] font-sans font-semibold text-slate-600 uppercase">
                        Rang
                      </span>
                      <span className="font-bold text-slate-900 text-sm sm:text-base">
                        {rank === 1 ? '1er' : `${rank}e`}
                        <span className="text-xs font-normal text-slate-600">/{totalTeams}</span>
                      </span>
                    </div>

                    <div className="px-1">
                      <span className="block text-[11px] font-sans font-semibold text-slate-600 uppercase">
                        Pts Match
                      </span>
                      <span className="font-bold text-emerald-800 text-sm sm:text-base">
                        {matchPoints}
                        <span className="text-xs font-normal text-slate-600">/{maxMatchPoints}</span>
                      </span>
                    </div>

                    <div className="px-1">
                      <span className="block text-[11px] font-sans font-semibold text-slate-600 uppercase">
                        Échiq.
                      </span>
                      <span className="font-bold text-slate-900 text-sm sm:text-base">
                        {our?.boardPoints ?? 0}
                      </span>
                    </div>
                  </div>

                  {/* Projections Section */}
                  {ourProj && (
                    <div className="mt-4 pt-3 border-t border-slate-200 flex flex-col gap-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        {/* 1. Titre / Montée */}
                        <div
                          className={`rounded-xl p-2.5 border flex flex-col justify-between ${
                            ourProj.isGuaranteedPromotion || ourProj.isGuaranteedChampion
                              ? 'bg-amber-100 border-amber-300 text-amber-950'
                              : ourProj.promotionProbability >= 40
                              ? 'bg-amber-50 border-amber-300 text-amber-950'
                              : 'bg-slate-50 border-slate-200 text-slate-800'
                          }`}
                        >
                          <span className="text-xs font-bold uppercase text-slate-700">
                            {divProj?.rules.hasTitle ? 'Titre' : 'Montée'}
                          </span>
                          <span className="font-mono font-extrabold text-sm mt-0.5 tabular-nums">
                            {ourProj.isGuaranteedPromotion || ourProj.isGuaranteedChampion
                              ? '100% garanti'
                              : `${ourProj.promotionProbability.toFixed(1)}%`}
                          </span>
                        </div>

                        {/* 2. Maintien */}
                        {divProj && divProj.rules.relegationSpots > 0 ? (
                          <div
                            className={`rounded-xl p-2.5 border flex flex-col justify-between ${
                              ourProj.isGuaranteedSafe || ourProj.safeProbability >= 99.9
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                                : ourProj.safeProbability < 50
                                ? 'bg-red-50 border-red-300 text-red-950'
                                : 'bg-amber-50 border-amber-300 text-amber-950'
                            }`}
                          >
                            <span className="text-xs font-bold uppercase text-slate-700">
                              Maintien
                            </span>
                            <span
                              className={`font-mono font-extrabold text-sm mt-0.5 tabular-nums ${
                                ourProj.safeProbability < 50 ? 'text-red-800' : ''
                              }`}
                            >
                              {ourProj.isGuaranteedSafe || ourProj.safeProbability >= 99.9
                                ? '100% garanti'
                                : `${ourProj.safeProbability.toFixed(1)}%`}
                            </span>
                          </div>
                        ) : (
                          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5 flex flex-col justify-between text-emerald-950">
                            <span className="text-xs font-bold uppercase text-slate-700">
                              Maintien
                            </span>
                            <span className="font-mono text-xs font-bold text-emerald-900 mt-1">
                              Assuré (Div 6)
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="text-xs font-mono text-slate-700 flex items-center justify-between px-0.5">
                        <span>Rang attendu en fin de saison :</span>
                        <strong className="text-slate-900 font-bold tabular-nums">
                          {ourProj.expectedRank.toFixed(1)}e
                        </strong>
                      </div>
                    </div>
                  )}
                </div>

                {/* Accessible Card Action Buttons (44px+ touch targets) */}
                <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openDivisionStandings(divKey)}
                    className="min-h-[44px] px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                  >
                    Classement
                  </button>
                  {ourProj ? (
                    <button
                      type="button"
                      onClick={() => openDivisionProjections(divKey)}
                      className="min-h-[44px] px-2.5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 transition-colors inline-flex items-center justify-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                    >
                      <span>Projections</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openDivisionStandings(divKey)}
                      className="min-h-[44px] px-2.5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                    >
                      Détails
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* =========================================================================
          3. ACCORDÉONS DÉTAILLÉS DES DIVISIONS (CLASSEMENT OU PROJECTIONS)
         ========================================================================= */}
      <section aria-labelledby="heading-divisions-detail" className="space-y-4 pt-4 border-t border-slate-300/70">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 id="heading-divisions-detail" className="text-xl font-bold tracking-tight text-slate-900">
              Détail des Divisions
            </h2>
            <p className="text-sm text-slate-700 mt-0.5">
              Cliquez sur une équipe pour afficher le classement officiel complet ou les projections.
            </p>
          </div>
        </div>

        {standings.map((divTable) => {
          const key = `${divTable.division}${divTable.index}`;
          const isExpanded = expandedDiv === key;
          const divProj = projections?.find(
            (p) => p.division === divTable.division && p.index === divTable.index
          );
          const currentMode = divViewModes[key] || 'standings';

          return (
            <div
              key={key}
              id={`details-${key}`}
              className={`bg-white border rounded-2xl shadow-xs overflow-hidden transition-all ${
                highlightedDiv === key
                  ? 'border-emerald-700 ring-4 ring-emerald-700/20 shadow-md'
                  : 'border-slate-300/80'
              }`}
            >
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => toggleExpand(key)}
                className="min-h-[56px] flex w-full items-center justify-between p-4 sm:p-5 text-left bg-white hover:bg-[#FAF8F5] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-800"
              >
                <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                  <span
                    className={`px-2.5 py-1 text-xs font-mono font-bold tracking-wide uppercase rounded-md ${getDivisionBadgeStyle(
                      divTable.division
                    )}`}
                  >
                    {divTable.divisionLabel}
                  </span>
                  <span className="text-base font-bold text-slate-900">
                    {divTable.ourTeam?.teamName || divTable.divisionLabel}
                  </span>
                  <span className="text-sm text-slate-700">
                    ({divTable.teams.length} équipes)
                  </span>
                </div>
                {isExpanded ? (
                  <ChevronUp className="h-5 w-5 text-slate-900 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-slate-700 shrink-0" aria-hidden="true" />
                )}
              </button>

              {isExpanded && (
                <div>
                  {/* Mode Switcher Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#FAF8F5] border-t border-b border-slate-200">
                    <div className="inline-flex items-center gap-1.5 p-1 bg-slate-200/80 rounded-xl text-xs sm:text-sm font-semibold">
                      <button
                        type="button"
                        onClick={() => setDivViewModes((prev) => ({ ...prev, [key]: 'standings' }))}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-lg transition-colors ${
                          currentMode === 'standings'
                            ? 'bg-white text-slate-900 shadow-xs font-bold'
                            : 'text-slate-700 hover:text-slate-900'
                        }`}
                      >
                        Classement Officiel
                      </button>
                      <button
                        type="button"
                        onClick={() => setDivViewModes((prev) => ({ ...prev, [key]: 'projections' }))}
                        className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-colors ${
                          currentMode === 'projections'
                            ? 'bg-emerald-800 text-white shadow-xs font-bold'
                            : 'text-slate-700 hover:text-slate-900'
                        }`}
                      >
                        <BarChart3 className="h-4 w-4" aria-hidden="true" />
                        <span>Projections & Cotes</span>
                      </button>
                    </div>

                    {divProj && (
                      <span className="text-slate-700 font-mono text-xs font-semibold">
                        {divProj.remainingRounds} ronde{divProj.remainingRounds > 1 ? 's' : ''} restante{divProj.remainingRounds > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  {currentMode === 'projections' && divProj ? (
                    <div className="p-3 sm:p-5 bg-[#FAF8F5]">
                      <DivisionProjectionsView
                        projections={divProj}
                        standingTable={divTable}
                      />
                    </div>
                  ) : (
                    <>
                      {/* Mobile Standings Cards (Zero horizontal scroll) */}
                      <div className="md:hidden divide-y divide-slate-200 bg-white">
                        {divTable.teams.map((t) => {
                          const isOur = t.isOurClub;
                          return (
                            <div
                              key={t.pairingNumber}
                              className={`p-4 space-y-2.5 ${isOur ? 'bg-emerald-50/70' : 'bg-white'}`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className={`inline-flex items-center justify-center h-8 w-8 rounded-full text-xs font-extrabold font-mono shrink-0 ${
                                      t.rank === 1
                                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                        : isOur
                                        ? 'bg-emerald-800 text-white'
                                        : 'bg-slate-100 text-slate-900 border border-slate-300'
                                    }`}
                                  >
                                    {t.rank}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className={`text-sm font-bold ${isOur ? 'text-emerald-950' : 'text-slate-900'}`}>
                                        {t.teamName}
                                      </span>
                                      {isOur && (
                                        <span className="bg-emerald-800 text-white px-1.5 py-0.5 text-[10px] font-bold uppercase rounded">
                                          Notre club
                                        </span>
                                      )}
                                    </div>
                                    <div className="mt-1 flex items-center gap-2">
                                      {renderFormPills(t.matchHistory)}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex flex-col items-end shrink-0">
                                  {renderRankDiffBadge(t.rankDiff)}
                                </div>
                              </div>

                              <div className="grid grid-cols-3 gap-2 bg-[#FAF8F5] border border-slate-200 rounded-xl p-2 text-center font-mono tabular-nums text-xs">
                                <div>
                                  <span className="block text-[11px] font-sans font-semibold text-slate-600">Pts Match</span>
                                  <span className="font-extrabold text-sm text-emerald-900">{t.matchPoints}</span>
                                </div>
                                <div>
                                  <span className="block text-[11px] font-sans font-semibold text-slate-600">Échiq.</span>
                                  <span className="font-bold text-sm text-slate-900">{t.boardPoints}</span>
                                </div>
                                <div>
                                  <span className="block text-[11px] font-sans font-semibold text-slate-600">G / N / P</span>
                                  <span className="font-bold text-xs text-slate-800">
                                    {t.won}/{t.drawn}/{t.lost}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Desktop Standings Table */}
                      <div className="hidden md:block overflow-x-auto bg-white">
                        <table className="w-full text-left text-sm text-slate-900">
                          <thead className="bg-slate-100 text-xs uppercase tracking-wide font-bold text-slate-700 border-b border-slate-200">
                            <tr>
                              <th className="px-4 sm:px-6 py-3.5 text-center border-r border-slate-200 w-24">Rang</th>
                              <th className="px-4 sm:px-6 py-3.5 border-r border-slate-200">Équipe</th>
                              <th className="px-4 py-3.5 text-center border-r border-slate-200 hidden md:table-cell">Forme</th>
                              <th className="px-3 py-3.5 text-center border-r border-slate-200" title="Joués">J</th>
                              <th className="px-3 py-3.5 text-center border-r border-slate-200" title="Gagnés">G</th>
                              <th className="px-3 py-3.5 text-center border-r border-slate-200" title="Nuls">N</th>
                              <th className="px-3 py-3.5 text-center border-r border-slate-200" title="Perdus">P</th>
                              <th className="px-4 sm:px-5 py-3.5 text-center font-bold text-slate-900 border-r border-slate-200">
                                Pts Match
                              </th>
                              <th className="px-4 sm:px-5 py-3.5 text-center font-bold text-slate-900">Pts Échiq.</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {divTable.teams.map((t) => {
                              const isOur = t.isOurClub;
                              return (
                                <tr
                                  key={t.pairingNumber}
                                  className={`transition-colors ${
                                    isOur ? 'bg-emerald-50 font-semibold' : 'hover:bg-[#FAF8F5]'
                                  }`}
                                >
                                  <td className="px-4 sm:px-6 py-3.5 text-center border-r border-slate-200 font-mono tabular-nums">
                                    <div className="flex items-center justify-center gap-1.5">
                                      <span
                                        className={`inline-flex items-center justify-center h-7 w-7 rounded-full text-xs font-bold ${
                                          t.rank === 1
                                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                            : isOur
                                            ? 'bg-emerald-800 text-white'
                                            : 'text-slate-800'
                                        }`}
                                      >
                                        {t.rank}
                                      </span>
                                      {renderRankDiffBadge(t.rankDiff)}
                                    </div>
                                  </td>
                                  <td className="px-4 sm:px-6 py-3.5 border-r border-slate-200">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <TeamHoverCard team={t} divisionLabel={divTable.divisionLabel}>
                                        <span
                                          className={`hover:underline ${
                                            isOur ? 'text-emerald-950 font-bold' : 'text-slate-900 font-medium'
                                          }`}
                                        >
                                          {t.teamName}
                                        </span>
                                      </TeamHoverCard>
                                      {isOur && (
                                        <span className="bg-emerald-800 text-white px-2 py-0.5 text-[11px] font-bold uppercase rounded">
                                          Notre club
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3.5 text-center border-r border-slate-200 hidden md:table-cell">
                                    {renderFormPills(t.matchHistory)}
                                  </td>
                                  <td className="px-3 py-3.5 text-center border-r border-slate-200 text-slate-700 font-mono tabular-nums">{t.played}</td>
                                  <td className="px-3 py-3.5 text-center font-bold text-emerald-800 border-r border-slate-200 font-mono tabular-nums">{t.won}</td>
                                  <td className="px-3 py-3.5 text-center border-r border-slate-200 text-slate-700 font-mono tabular-nums">{t.drawn}</td>
                                  <td className="px-3 py-3.5 text-center font-bold text-red-800 border-r border-slate-200 font-mono tabular-nums">{t.lost}</td>
                                  <td className="px-4 sm:px-5 py-3.5 text-center font-bold text-slate-900 border-r border-slate-200 font-mono tabular-nums text-base">
                                    {t.matchPoints}
                                  </td>
                                  <td className="px-4 sm:px-5 py-3.5 text-center font-bold text-slate-900 font-mono tabular-nums text-base">
                                    {t.boardPoints}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* =========================================================================
          4. BILAN DE LA DERNIÈRE RONDE (MATCHS PAR ÉQUIPE ET ÉCHIQUIER)
         ========================================================================= */}
      {latestMatches && latestMatches.length > 0 && (
        <LatestMatchesSection matches={latestMatches} clubName={clubName} />
      )}

      {/* =========================================================================
          5. TABLEAU D'HONNEUR & EXPLOITS DU CLUB (FOND CRÈME CHAUD)
         ========================================================================= */}
      {playerStats && playerStats.length > 0 && (giantKillers.length > 0 || topScorers.length > 0) && (
        <section
          aria-labelledby="heading-club-honors"
          className="bg-[#FFFDF9] border border-amber-300/80 rounded-2xl shadow-xs p-5 sm:p-7 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-amber-200/80 gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <Flame className="h-5 w-5 text-amber-700 shrink-0" aria-hidden="true" />
                <h2 id="heading-club-honors" className="text-xl font-bold tracking-tight text-slate-900">
                  Tableau d'Honneur du Club
                </h2>
              </div>
              <p className="text-sm text-slate-700 mt-1">
                Exploits contre des adversaires mieux classés et meilleurs marqueurs de la saison.
              </p>
            </div>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('players')}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-xl transition-colors shrink-0 self-start sm:self-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700"
              >
                <span>Stats de tous les joueurs</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Tombeurs de Géants */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3.5">
                  <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Award className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
                    <span>Tombeurs de Géants</span>
                  </span>
                  <span className="text-xs font-mono font-semibold text-slate-700">Écart ≥ +50 Elo</span>
                </div>

                {giantKillers.length === 0 ? (
                  <p className="text-sm text-slate-700 py-6 text-center">Aucun exploit enregistré pour le moment.</p>
                ) : (
                  <div className="space-y-2.5">
                    {giantKillers.slice(0, 4).map((exploit, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF8F5] border border-slate-200 text-sm"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <PlayerHoverCard playerName={exploit.playerName} expectedElo={exploit.playerRating}>
                              <span className="font-bold text-slate-900 hover:underline">
                                {exploit.playerName}
                              </span>
                            </PlayerHoverCard>
                            <span className="text-slate-700 text-xs font-mono">({exploit.playerRating})</span>
                          </div>
                          <div className="text-xs text-slate-700 mt-0.5">
                            contre {exploit.opponentName} ({exploit.opponentRating}) • Éch. {exploit.board} (R{exploit.round})
                          </div>
                        </div>

                        <div className="shrink-0 text-right font-mono">
                          <span className="inline-block text-xs font-bold px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-900 border border-emerald-300">
                            +{exploit.ratingDiff} Elo
                          </span>
                          <span className="block text-xs font-semibold text-slate-700 mt-0.5">
                            {exploit.isWin ? 'Victoire (1 pt)' : 'Nulle (½ pt)'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Top Scoreurs */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3.5">
                  <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-emerald-800 shrink-0" aria-hidden="true" />
                    <span>Top Marqueurs de la Saison</span>
                  </span>
                  <span className="text-xs font-mono font-semibold text-slate-700">Points bruts</span>
                </div>

                {topScorers.length === 0 ? (
                  <p className="text-sm text-slate-700 py-6 text-center">Aucune partie enregistrée.</p>
                ) : (
                  <ol className="space-y-2.5">
                    {topScorers.slice(0, 4).map((p, idx) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF8F5] border border-slate-200 text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`font-mono text-xs font-extrabold w-6 h-6 rounded-md flex items-center justify-center shrink-0 tabular-nums ${
                              idx === 0
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-white text-slate-800 border border-slate-300'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <PlayerHoverCard playerName={p.fullName} expectedElo={p.rating}>
                              <span className="font-bold text-slate-900 hover:underline truncate block leading-snug">
                                {p.fullName}
                              </span>
                            </PlayerHoverCard>
                            <span className="text-slate-700 text-xs font-mono block mt-1.5">
                              Elo {p.rating || 'NC'} • {p.gamesPlayed} ronde{p.gamesPlayed > 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>

                        <div className="shrink-0 text-right font-mono font-bold text-emerald-800 tabular-nums">
                          {formatChessScore(p.score)} / {p.gamesPlayed} pts
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
