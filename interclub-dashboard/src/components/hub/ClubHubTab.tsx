import React from 'react';
import { ClubFrbe } from '../../modelsFRBE';
import { PlayerStats } from '../../domain/performance';
import { DivisionStandingTable } from '../../domain/standings';
import { LatestTeamMatch } from '../../domain/matches';
import { NextMatchScout } from '../../domain/scouting';
import {
  extractGiantKillers,
  extractTopScorers,
  extractTopPerformers,
  extractClubRoundSummary,
  formatChessScore,
} from '../../domain/clubHub';
import { ROUND_DATES } from '../../season';
import { getFrenchClash } from '../../domain/calendar';
import { useClubGenerations } from '../../hooks/useClubGenerations';
import { PlayerHoverCard } from '../common/PlayerHoverCard';
import { TabType } from '../layout/Navbar';
import {
  ArrowRight,
  Building2,
  Home,
  Plane,
  Loader2,
  Calendar,
  AlertTriangle,
  Trophy,
  Award,
  Users,
} from 'lucide-react';

interface Props {
  club: ClubFrbe;
  standings: DivisionStandingTable[];
  latestMatches: LatestTeamMatch[];
  scouting: NextMatchScout[];
  playerStats: PlayerStats[];
  onNavigateTab: (tab: TabType) => void;
  onOpenClubSelector: () => void;
  onOpenSchedule?: () => void;
}

export const ClubHubTab: React.FC<Props> = ({
  club,
  latestMatches,
  scouting,
  playerStats,
  onNavigateTab,
  onOpenClubSelector,
  onOpenSchedule,
}) => {
  const [logoError, setLogoError] = React.useState(false);

  // Domain extractions
  const giantKillers = React.useMemo(() => extractGiantKillers(playerStats), [playerStats]);
  const topScorers = React.useMemo(() => extractTopScorers(playerStats), [playerStats]);
  const topPerformers = React.useMemo(() => extractTopPerformers(playerStats), [playerStats]);
  const roundSummary = React.useMemo(() => extractClubRoundSummary(latestMatches), [latestMatches]);

  // Asynchronous FIDE birth year & age resolution for active club players
  const { oldestPlayer, youngestPlayer, isLoading: isAgesLoading } = useClubGenerations(playerStats);

  const latestRoundNumber = roundSummary?.round || 1;
  const currentRoundMatches = latestMatches.filter((m) => m.roundNumber === latestRoundNumber);
  const nextRoundDate = ROUND_DATES[latestRoundNumber];
  const frenchClash = nextRoundDate ? getFrenchClash(nextRoundDate) : { hasClash: false, frenchRound: null };
  const activePlayersCount = playerStats.filter((p) => p.gamesPlayed > 0).length;

  return (
    <div className="space-y-8 text-slate-900" data-ui="club-hub">
      {/* =========================================================================
          1. EN-TÊTE DU CLUB : BANDEAU VERT TOURNOI + INDICATEURS CHAUDS
         ========================================================================= */}
      <section
        aria-label="Présentation du club"
        className="rounded-2xl overflow-hidden border border-emerald-900/20 shadow-sm bg-white"
      >
        {/* Top Banner in Tournament Felt Green */}
        <div className="bg-emerald-900 text-white px-5 py-6 sm:px-8 sm:py-7">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4 sm:gap-5 min-w-0">
              <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl bg-white border-2 border-emerald-200/80 flex items-center justify-center shrink-0 overflow-hidden p-2 shadow-xs">
                {!logoError ? (
                  <img
                    src={`/clubs/${club.idclub}.png`}
                    alt={`Logo du club ${club.name}`}
                    width={80}
                    height={80}
                    fetchPriority="high"
                    className="h-full w-full object-contain"
                    onError={() => setLogoError(true)}
                  />
                ) : (
                  <span className="font-mono text-xl font-bold text-emerald-900 tabular-nums">
                    {club.idclub}
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-emerald-100">
                  Club FRBE {club.idclub} • Interclubs Nationaux 2026-2027
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-1 break-words">
                  {club.name}
                </h1>
                <p className="text-sm text-emerald-100 mt-1 max-w-2xl leading-relaxed">
                  Suivez les prochains matchs, les résultats du week-end et les exploits des joueurs du club.
                </p>
              </div>
            </div>

            <div className="shrink-0 self-start md:self-center">
              <button
                type="button"
                onClick={onOpenClubSelector}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-emerald-950 bg-amber-100 hover:bg-amber-200 active:bg-amber-300 border border-amber-300 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-emerald-900 focus-visible:ring-amber-300"
              >
                <Building2 className="h-4 w-4 text-emerald-900 shrink-0" aria-hidden="true" />
                <span>Changer de club</span>
              </button>
            </div>
          </div>
        </div>

        {/* Warm KPI Strip */}
        {roundSummary && (
          <div className="bg-[#FFFDF9] px-5 py-5 sm:px-8 border-t border-amber-200/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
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
                Bilan des matchs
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
              <div className="text-sm text-slate-700 mt-0.5">
                {roundSummary.totalBoardPointsPossible > 0
                  ? `${Math.round((roundSummary.boardPointsWon / roundSummary.totalBoardPointsPossible) * 100)}% de réussite`
                  : 'Score en attente'}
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
          2. PROCHAINE RONDE (MISE EN AVANT PRIORITAIRE POUR LES MEMBRES)
         ========================================================================= */}
      <section
        aria-labelledby="heading-next-round"
        className="bg-white border-2 border-amber-200 rounded-2xl p-5 sm:p-7 shadow-xs"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-amber-100 gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                <Calendar className="h-3.5 w-3.5 text-amber-800" aria-hidden="true" />
                <span>À venir</span>
              </span>
              <h2 id="heading-next-round" className="text-xl font-bold tracking-tight text-slate-900">
                Prochaine Ronde : Ronde {latestRoundNumber + 1}
              </h2>
            </div>
            <p className="text-sm text-slate-700 mt-1.5">
              Adversaires et lieu des rencontres pour chaque équipe du club.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenSchedule && (
              <button
                type="button"
                onClick={onOpenSchedule}
                className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 border border-slate-300 px-4 py-2 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-emerald-700"
              >
                <Calendar className="h-4 w-4 text-emerald-800 shrink-0" aria-hidden="true" />
                <span>Calendrier des 11 rondes</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('scouting')}
              className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-white bg-emerald-800 hover:bg-emerald-900 active:bg-emerald-950 px-4 py-2 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-emerald-700"
            >
              <span>Préparer les équipes</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* French Clash Alert */}
        {frenchClash.hasClash && (
          <div
            role="alert"
            className="mt-4 p-4 bg-amber-100 border border-amber-300 rounded-xl text-sm text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <AlertTriangle className="h-5 w-5 text-amber-800 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <span>
                <strong>Attention doublon calendrier :</strong> La Ronde {latestRoundNumber + 1} tombe le même jour que les interclubs français (Ronde {frenchClash.frenchRound} FFE). Certains joueurs français risquent d'être indisponibles.
              </span>
            </div>
            {onOpenSchedule && (
              <button
                type="button"
                onClick={onOpenSchedule}
                className="min-h-[44px] px-3 py-2 font-bold text-amber-950 underline hover:bg-amber-200/70 rounded-lg shrink-0 self-start sm:self-center"
              >
                Voir le calendrier
              </button>
            )}
          </div>
        )}

        {scouting.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-700">
            Le calendrier de la prochaine ronde est en cours d'actualisation par la Fédération.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {scouting.map((s, idx) => {
              const isBye = s.opponentTeamName.toUpperCase().includes('BYE');

              return (
                <div
                  key={idx}
                  className="bg-[#FAF8F5] border border-slate-300/80 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                      <span className="font-bold text-slate-900 text-base">
                        {s.ourTeamName}
                      </span>
                      <span className="font-mono text-xs font-bold px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-slate-800 tabular-nums shrink-0">
                        {s.divisionLabel}
                      </span>
                    </div>

                    <div className="mt-3">
                      <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                        Adversaire
                      </div>
                      <div className="font-bold text-slate-900 text-base mt-0.5 break-words">
                        {s.opponentTeamName}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border ${
                            isBye
                              ? 'bg-slate-200 text-slate-800 border-slate-300'
                              : s.isHome
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                              : 'bg-amber-100 text-amber-900 border-amber-300'
                          }`}
                        >
                          {isBye ? (
                            <span>Exempt (BYE)</span>
                          ) : s.isHome ? (
                            <>
                              <Home className="h-3.5 w-3.5 text-emerald-800 shrink-0" aria-hidden="true" />
                              <span>À domicile (14h00)</span>
                            </>
                          ) : (
                            <>
                              <Plane className="h-3.5 w-3.5 text-amber-800 shrink-0" aria-hidden="true" />
                              <span>En déplacement</span>
                            </>
                          )}
                        </span>

                        {!isBye && (
                          <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                            {s.boardCount} échiquiers
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateTab('scouting')}
                    className="min-h-[44px] w-full px-3 py-2 rounded-lg bg-white hover:bg-emerald-50 active:bg-emerald-100 border border-slate-300 text-sm font-semibold text-slate-800 hover:text-emerald-900 flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                  >
                    <span>Voir les adversaires</span>
                    <ArrowRight className="h-4 w-4 text-emerald-800 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* =========================================================================
          3. RÉSULTATS DE LA DERNIÈRE RONDE (LISTE ÉDITORIALE CLAIRE)
         ========================================================================= */}
      <section
        aria-labelledby="heading-last-round"
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-3">
          <div>
            <h2 id="heading-last-round" className="text-xl font-bold tracking-tight text-slate-900">
              Résultats de la Ronde {latestRoundNumber}
            </h2>
            <p className="text-sm text-slate-700 mt-1">
              Score final de toutes nos équipes lors du dernier week-end de compétition.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('standings')}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl transition-colors self-start sm:self-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            <span>Classements détaillés</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {currentRoundMatches.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-700">
            Aucun résultat disponible pour la ronde {latestRoundNumber}.
          </div>
        ) : (
          <div className="mt-5 divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {currentRoundMatches.map((m, idx) => {
              const isWin = m.matchOutcome === 'win';
              const isDraw = m.matchOutcome === 'draw';
              const stripeClass = isWin
                ? 'border-l-4 border-l-emerald-700'
                : isDraw
                ? 'border-l-4 border-l-amber-600'
                : 'border-l-4 border-l-red-700';

              return (
                <div
                  key={idx}
                  className={`p-4 sm:px-5 bg-white hover:bg-slate-50/80 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3 ${stripeClass}`}
                >
                  {/* Team + Division + Venue */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-bold text-slate-900 text-base">
                        {m.ourTeamName}
                      </span>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 bg-slate-100 border border-slate-300 rounded text-slate-800 tabular-nums">
                        {m.divisionLabel}
                      </span>
                    </div>

                    <div className="text-sm text-slate-700 flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-slate-800">
                        contre {m.opponentTeamName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        {m.isHome ? (
                          <>
                            <Home className="h-3 w-3 text-emerald-800" aria-hidden="true" />
                            <span>Domicile</span>
                          </>
                        ) : (
                          <>
                            <Plane className="h-3 w-3 text-slate-700" aria-hidden="true" />
                            <span>Déplacement</span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Outcome + Score + Action */}
                  <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                          isWin
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                            : isDraw
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : 'bg-red-50 text-red-900 border-red-300'
                        }`}
                      >
                        {isWin ? 'Victoire' : isDraw ? 'Partage' : 'Défaite'}
                      </span>

                      <span className="font-mono font-extrabold text-lg text-slate-900 tabular-nums min-w-[68px] text-right">
                        {formatChessScore(m.ourScore)} - {formatChessScore(m.oppScore)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigateTab('standings')}
                      className="min-h-[44px] px-3 py-2 text-xs font-semibold text-slate-700 hover:text-emerald-900 hover:bg-emerald-50 border border-slate-300 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                    >
                      Détails
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* =========================================================================
          4. TOMBEURS DE GÉANTS (EXPLOITS CONTRE PLUS FORT ELO)
         ========================================================================= */}
      <section
        aria-labelledby="heading-giant-killers"
        className="bg-[#FFFDF9] border border-amber-200 rounded-2xl p-5 sm:p-7 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-amber-200/70 gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <Trophy className="h-5 w-5 text-amber-700 shrink-0" aria-hidden="true" />
              <h2 id="heading-giant-killers" className="text-xl font-bold tracking-tight text-slate-900">
                Les Tombeurs de Géants
              </h2>
            </div>
            <p className="text-sm text-slate-700 mt-1">
              Membres du club ayant battu ou neutralisé un adversaire mieux classé.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('players')}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-xl transition-colors self-start sm:self-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700"
          >
            <span>Stats individuelles</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {giantKillers.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-700">
            Aucun exploit d'écart Elo enregistré pour le moment cette saison.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {giantKillers.slice(0, 6).map((exploit, idx) => (
              <div
                key={`${exploit.playerId}-${exploit.round}-${idx}`}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3 shadow-2xs"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600 pb-2 border-b border-slate-200">
                    <span>
                      Échiquier {exploit.board} • Ronde {exploit.round} ({exploit.division})
                    </span>
                    <span className="text-slate-800">
                      {exploit.color === 'white' ? 'Blancs' : 'Noirs'}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                        <PlayerHoverCard playerName={exploit.playerName} expectedElo={exploit.playerRating}>
                          <span className="font-bold text-base text-slate-900 hover:underline">
                            {exploit.playerName}
                          </span>
                        </PlayerHoverCard>
                        <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                          ({exploit.playerRating})
                        </span>
                      </div>

                      <span className="shrink-0 font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-300 tabular-nums">
                        +{exploit.ratingDiff} Elo
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-sm text-slate-700">
                      <div className="min-w-0">
                        <span>contre </span>
                        <span className="font-semibold text-slate-900">{exploit.opponentName}</span>{' '}
                        <span className="font-mono text-xs text-slate-600 tabular-nums">
                          ({exploit.opponentRating})
                        </span>
                      </div>

                      <span className="font-mono font-bold text-sm shrink-0 text-slate-900 tabular-nums">
                        {exploit.resultString}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>{exploit.isWin ? 'Victoire nette' : 'Nulle de combat (+150 Elo)'}</span>
                  <span className="font-mono text-emerald-800 font-bold tabular-nums">
                    {exploit.isWin ? '1 pt' : '½ pt'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* =========================================================================
          5. TABLEAU D'HONNEUR & GÉNÉRATIONS DU CLUB
         ========================================================================= */}
      <section
        aria-labelledby="heading-honor-roll"
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs"
      >
        <div className="pb-4 border-b border-slate-200">
          <h2 id="heading-honor-roll" className="text-xl font-bold tracking-tight text-slate-900">
            Tableau d'Honneur & Générations du Club
          </h2>
          <p className="text-sm text-slate-700 mt-1">
            Meilleurs marqueurs, performances tournoi (TPR) et générations réunies sous les mêmes couleurs.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 1. Top Marqueurs */}
          <div className="bg-[#FAF8F5] border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                <span className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                  <Award className="h-4 w-4 text-emerald-800" aria-hidden="true" />
                  <span>Top Marqueurs</span>
                </span>
                <span className="text-xs font-semibold text-slate-600">Points bruts</span>
              </div>

              {topScorers.length === 0 ? (
                <p className="text-sm text-slate-700 py-6 text-center">Aucune partie jouée.</p>
              ) : (
                <ol className="space-y-2.5">
                  {topScorers.map((p, idx) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        <span
                          className={`font-mono text-xs font-extrabold w-6 h-6 rounded-md flex items-center justify-center shrink-0 tabular-nums ${
                            idx === 0
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <PlayerHoverCard playerName={p.fullName} expectedElo={p.rating}>
                            <span className="font-semibold text-slate-900 hover:underline block truncate">
                              {p.fullName}
                            </span>
                          </PlayerHoverCard>
                          <span className="text-xs font-mono text-slate-600 tabular-nums">
                            {p.rating || 'NC'} Elo
                          </span>
                        </div>
                      </div>

                      <div className="text-right font-mono shrink-0 tabular-nums">
                        <span className="font-bold text-emerald-800">
                          {formatChessScore(p.score)} / {p.gamesPlayed}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-600">
              Classement selon le total de points marqués pour le club.
            </div>
          </div>

          {/* 2. Top Performances (TPR) */}
          <div className="bg-[#FAF8F5] border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                <span className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-700" aria-hidden="true" />
                  <span>Top Performances (TPR)</span>
                </span>
                <span className="text-xs font-semibold text-slate-600">2 parties min.</span>
              </div>

              {topPerformers.length === 0 ? (
                <p className="text-sm text-slate-700 py-6 text-center">
                  Pas encore de joueur avec 2 parties et surperformance Elo.
                </p>
              ) : (
                <ol className="space-y-2.5">
                  {topPerformers.map((p, idx) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        <span
                          className={`font-mono text-xs font-extrabold w-6 h-6 rounded-md flex items-center justify-center shrink-0 tabular-nums ${
                            idx === 0
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <PlayerHoverCard playerName={p.fullName} expectedElo={p.rating}>
                            <span className="font-semibold text-slate-900 hover:underline block truncate">
                              {p.fullName}
                            </span>
                          </PlayerHoverCard>
                          <span className="text-xs font-mono text-slate-600 tabular-nums">
                            {p.rating} Elo
                          </span>
                        </div>
                      </div>

                      <div className="text-right font-mono shrink-0 tabular-nums">
                        <div className="font-bold text-slate-900">
                          TPR {p.tpr}
                        </div>
                        <span className="text-xs font-bold text-emerald-800">
                          +{p.diff} pts
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-600">
              Performance tournoi calculée selon la formule officielle FIDE.
            </div>
          </div>

          {/* 3. Les Générations du Club */}
          <div className="bg-[#FAF8F5] border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                <span className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-800" aria-hidden="true" />
                  <span>Les Générations</span>
                </span>
                {isAgesLoading ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-800" aria-hidden="true" />
                    <span>Chargement FIDE...</span>
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-slate-600">Actifs 2026-2027</span>
                )}
              </div>

              <div className="space-y-3">
                {/* Doyen */}
                <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
                  <div className="text-xs font-bold text-amber-900 uppercase tracking-wide mb-1.5">
                    Le Doyen de la Saison
                  </div>
                  {oldestPlayer ? (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <PlayerHoverCard playerName={oldestPlayer.playerName} expectedElo={oldestPlayer.rating}>
                          <span className="font-bold text-sm text-slate-900 hover:underline block truncate">
                            {oldestPlayer.playerName}
                          </span>
                        </PlayerHoverCard>
                        <div className="text-xs font-mono text-slate-600 mt-0.5">
                          {oldestPlayer.rating || 'NC'} Elo • {oldestPlayer.gamesPlayed} ronde{oldestPlayer.gamesPlayed > 1 ? 's' : ''}
                        </div>
                      </div>
                      <div className="text-right font-mono shrink-0 tabular-nums">
                        <div className="text-base font-extrabold text-slate-900">
                          {oldestPlayer.age} ans
                        </div>
                        <span className="text-xs text-slate-600">
                          Né en {oldestPlayer.birthYear}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-slate-700 py-1">
                      {isAgesLoading ? 'Recherche en cours dans la base FIDE...' : 'Profil FIDE non renseigné'}
                    </div>
                  )}
                </div>

                {/* Espoir */}
                <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
                  <div className="text-xs font-bold text-emerald-900 uppercase tracking-wide mb-1.5">
                    L'Espoir du Club
                  </div>
                  {youngestPlayer ? (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <PlayerHoverCard playerName={youngestPlayer.playerName} expectedElo={youngestPlayer.rating}>
                          <span className="font-bold text-sm text-slate-900 hover:underline block truncate">
                            {youngestPlayer.playerName}
                          </span>
                        </PlayerHoverCard>
                        <div className="text-xs font-mono text-slate-600 mt-0.5">
                          {youngestPlayer.rating || 'NC'} Elo • {youngestPlayer.gamesPlayed} ronde{youngestPlayer.gamesPlayed > 1 ? 's' : ''}
                        </div>
                      </div>
                      <div className="text-right font-mono shrink-0 tabular-nums">
                        <div className="text-base font-extrabold text-slate-900">
                          {youngestPlayer.age} ans
                        </div>
                        <span className="text-xs text-slate-600">
                          Né en {youngestPlayer.birthYear}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-slate-700 py-1">
                      {isAgesLoading ? 'Recherche en cours dans la base FIDE...' : 'Profil FIDE non renseigné'}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-600">
              Âge officiel issu de l'annuaire FIDE pour les joueurs actifs cette saison.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
