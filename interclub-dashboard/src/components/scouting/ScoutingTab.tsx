import React, { useState, useEffect, useMemo } from 'react';
import { NextMatchScout, ReadinessColor } from '../../domain/scouting';
import { ROUND_DATES } from '../../season';
import { getFrenchClash, formatDateFrench, getUpcomingRoundNumber } from '../../domain/calendar';
import { PlayerHoverCard } from '../common/PlayerHoverCard';
import {
  Compass,
  Home,
  Plane,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  ShieldAlert,
} from 'lucide-react';

interface Props {
  scouting: NextMatchScout[];
  clubName: string;
  selectedRoundNumber?: number;
  onSelectRoundNumber?: (round: number) => void;
  getScoutingForRound?: (round: number) => NextMatchScout[];
}

export const ScoutingTab: React.FC<Props> = ({
  scouting,
  clubName,
  selectedRoundNumber,
  onSelectRoundNumber,
  getScoutingForRound,
}) => {
  const defaultRound = selectedRoundNumber || (scouting.length > 0 ? scouting[0].roundNumber : getUpcomingRoundNumber());
  const [activeRound, setActiveRound] = useState<number>(defaultRound);

  useEffect(() => {
    if (selectedRoundNumber) {
      setActiveRound(selectedRoundNumber);
    }
  }, [selectedRoundNumber]);

  const handleRoundChange = (r: number) => {
    setActiveRound(r);
    if (onSelectRoundNumber) {
      onSelectRoundNumber(r);
    }
  };

  const displayedScouts = useMemo(() => {
    if (getScoutingForRound) {
      const customScouts = getScoutingForRound(activeRound);
      if (customScouts.length > 0) return customScouts;
    }
    if (scouting.length > 0 && scouting[0].roundNumber === activeRound) {
      return scouting;
    }
    return scouting;
  }, [getScoutingForRound, activeRound, scouting]);

  const activeRoundDateStr = ROUND_DATES[activeRound - 1] || '2026-10-11';
  const activeFrenchClash = getFrenchClash(activeRoundDateStr);
  const { full: activeFormattedDate } = formatDateFrench(activeRoundDateStr);

  const getBadge = (color: ReadinessColor, reason: string) => {
    switch (color) {
      case 'green':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900 border border-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-800 shrink-0" aria-hidden="true" />
            <span>{reason}</span>
          </span>
        );
      case 'yellow':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 border border-amber-300">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-800 shrink-0" aria-hidden="true" />
            <span>{reason}</span>
          </span>
        );
      case 'red':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-bold text-red-900 border border-red-300">
            <AlertCircle className="h-3.5 w-3.5 text-red-800 shrink-0" aria-hidden="true" />
            <span>{reason}</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      {/* Header and Active Round Pill */}
      <div className="bg-emerald-900 text-white rounded-2xl p-5 sm:p-7 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs sm:text-sm font-semibold text-emerald-100">
            Préparation & Repérage adverse
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-0.5">
            Prochains Matchs : {clubName}
          </h2>
          <p className="text-sm text-emerald-100 mt-1 max-w-3xl leading-relaxed">
            Forces adverses par ronde, composition probable et anticipation des doublons de calendrier.
          </p>
        </div>

        <div className="shrink-0 self-start md:self-center">
          <div className="bg-amber-100 text-amber-950 border border-amber-300 rounded-xl px-4 py-2.5 flex items-center gap-2 shadow-xs">
            <Calendar className="h-4 w-4 text-amber-800 shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-mono font-bold">
              Ronde {activeRound} • {activeFormattedDate}
            </span>
          </div>
        </div>
      </div>

      {/* Round Selector Bar (Wraps cleanly on mobile, zero horizontal scroll) */}
      <div className="bg-white border border-slate-300/80 rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-800 shrink-0">
          <Calendar className="h-4 w-4 text-emerald-800" aria-hidden="true" />
          <span>Choisir une ronde :</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {ROUND_DATES.map((dateStr, idx) => {
            const rNum = idx + 1;
            const isSelected = activeRound === rNum;
            const clash = getFrenchClash(dateStr);

            return (
              <button
                key={rNum}
                type="button"
                onClick={() => handleRoundChange(rNum)}
                className={`min-h-[40px] min-w-[44px] inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-colors ${
                  isSelected
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'bg-[#FAF8F5] text-slate-800 hover:bg-slate-100 border border-slate-300'
                }`}
                title={`Ronde ${rNum} (${dateStr})${clash.hasClash ? ' (Conflit France FFE)' : ''}`}
              >
                <span>R{rNum}</span>
                {clash.hasClash && (
                  <AlertTriangle
                    className={`h-3.5 w-3.5 ${isSelected ? 'text-amber-300' : 'text-amber-700'}`}
                    aria-label="Conflit calendrier France"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* French Conflict Warning Banner */}
      {activeFrenchClash.hasClash && (
        <div
          role="alert"
          className="bg-amber-100 border border-amber-300 rounded-2xl p-4 sm:p-5 text-sm text-amber-950 flex items-start gap-3.5 shadow-xs"
        >
          <div className="p-2 bg-white/80 rounded-xl border border-amber-300 shrink-0">
            <ShieldAlert className="h-5 w-5 text-amber-800" aria-hidden="true" />
          </div>
          <div>
            <div className="font-bold text-base text-amber-950 flex items-center gap-2 flex-wrap">
              <span>Conflit Calendrier France (Ronde {activeFrenchClash.frenchRound} FFE N1-N4)</span>
              <span className="text-xs font-mono px-2.5 py-0.5 rounded-lg bg-white/80 border border-amber-300 text-amber-900 font-bold">
                {activeFormattedDate}
              </span>
            </div>
            <p className="mt-1 text-amber-900 leading-relaxed">
              La <strong>Ronde {activeRound}</strong> se joue le même jour que les interclubs français. Vos joueurs affiliés en France risquent de ne pas être disponibles. Prévoyez des remplaçants.
            </p>
          </div>
        </div>
      )}

      {/* Matchups Scouting Cards */}
      {displayedScouts.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 p-10 sm:p-12 text-center bg-white shadow-xs">
          <Compass className="mx-auto h-12 w-12 text-amber-700" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold text-slate-900 tracking-tight">
            Aucun match à préparer pour la Ronde {activeRound}
          </h3>
          <p className="mt-1.5 text-sm text-slate-700">
            Le calendrier ou les données de cette ronde sont en cours de chargement.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
          {displayedScouts.map((scout, idx) => {
            const isBye = scout.opponentTeamName.toUpperCase().includes('BYE');
            return (
              <article
                key={idx}
                className="flex flex-col justify-between bg-white border border-slate-300/80 rounded-2xl shadow-xs p-5 sm:p-6"
              >
                <div>
                  {/* Header with Team & Readiness status */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                      <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-800 px-2.5 py-1 text-xs font-mono font-bold border border-slate-300 rounded-lg mb-2">
                        {scout.divisionLabel} • Ronde {scout.roundNumber}
                      </span>
                      <h3 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                        {scout.ourTeamName}
                      </h3>
                    </div>
                    {!isBye && (
                      <div className="shrink-0 self-start">{getBadge(scout.readiness, scout.readinessReason)}</div>
                    )}
                  </div>

                  {/* Matchup Banner */}
                  <div className="mt-4 bg-[#FAF8F5] border border-slate-200 rounded-xl p-4 sm:p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-xs text-slate-600 uppercase font-bold tracking-wide">
                          Adversaire prévu
                        </span>
                        <div className="font-bold text-slate-900 text-lg mt-0.5 break-words">
                          {scout.opponentTeamName}
                        </div>
                        {!isBye && (
                          <div className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-700 font-semibold">
                            {scout.isHome ? (
                              <>
                                <Home className="h-4 w-4 text-emerald-800 shrink-0" aria-hidden="true" />
                                <span>À Domicile</span>
                              </>
                            ) : (
                              <>
                                <Plane className="h-4 w-4 text-amber-800 shrink-0" aria-hidden="true" />
                                <span>En Déplacement (Extérieur)</span>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {!isBye && (
                        <div className="sm:text-right shrink-0">
                          <span className="text-xs text-slate-600 uppercase font-bold tracking-wide block">
                            Moyenne Elo
                          </span>
                          <div className="font-bold text-slate-900 text-xl font-mono tabular-nums mt-0.5">
                            {scout.opponentAverageElo > 0 ? scout.opponentAverageElo : 'NC'}
                          </div>
                          {scout.ourAverageElo > 0 && scout.opponentAverageElo > 0 && (
                            <span
                              className={`text-xs font-mono font-bold ${
                                scout.eloDiff > 0 ? 'text-emerald-800' : 'text-red-800'
                              }`}
                            >
                              {scout.eloDiff > 0 ? `+${scout.eloDiff}` : scout.eloDiff} Elo
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Board Scouting Breakdown */}
                  {!isBye && scout.boardsScouting.length > 0 && (
                    <div className="mt-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
                        <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                          Composition adverse probable ({scout.boardCount} échiquiers)
                        </span>
                        <span className="text-xs text-slate-600 font-medium">
                          Basé sur {scout.pastRoundsCount} ronde(s)
                        </span>
                      </div>

                      <div className="space-y-2">
                        {scout.boardsScouting.map((b) => (
                          <div
                            key={b.board}
                            className="flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl border border-slate-200 bg-[#FAF8F5] text-sm"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-mono font-bold text-slate-700 w-6 shrink-0">
                                #{b.board}
                              </span>
                              {b.frequentPlayer ? (
                                <div className="min-w-0">
                                  <PlayerHoverCard
                                    playerName={b.frequentPlayer.name}
                                    expectedElo={b.frequentPlayer.rating}
                                  >
                                    <span className="font-semibold text-slate-900 hover:underline block truncate">
                                      {b.frequentPlayer.name}
                                    </span>
                                  </PlayerHoverCard>
                                  <span className="text-xs text-slate-600 font-mono block">
                                    {b.frequentPlayer.percentage}% des matchs ({b.frequentPlayer.timesPlayed}x)
                                  </span>
                                </div>
                              ) : (
                                <span className="text-slate-600 italic text-xs sm:text-sm">
                                  Joueur variable / Rotation
                                </span>
                              )}
                            </div>

                            <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 tabular-nums shrink-0">
                              {b.averageBoardElo > 0 ? `${b.averageBoardElo} Elo` : 'NC'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
