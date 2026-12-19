import React, { useState, useMemo, useCallback } from 'react';
import {
  Minus,
  RefreshCw,
  Trophy,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import {
  runPrediction,
  getDefaultScore,
  SimulatedMatchResult,
  SimulationEntry,
  saveSimulationsToStorage,
  loadSimulationsFromStorage,
  clearSimulationsFromStorage,
} from '../../domain/prediction';
import { extractRemainingMatches, SimulationMode } from '../../domain/projections';
import { getBoardCountForDivision } from '../../domain/scouting';

interface Props {
  club: any;
  _standings: any[];
  projections: any[];
  allDivisions: any[];
  playerDirectory: any;
  clubId: number;
}

export function PredictionTab({
  club,
  _standings,
  allDivisions,
  clubId,
}: Props) {
  const [selectedTeamIdx, setSelectedTeamIdx] = useState<number | null>(null);
  const [simulationMode, setSimulationMode] = useState<SimulationMode>('elo');
  const [simulations, setSimulations] = useState<SimulationEntry[]>([]);
  const [isCalculating, setIsCalculating] = useState(false);
  const [predictionResult, setPredictionResult] = useState<any>(null);
  const [customScore, setCustomScore] = useState<{ home: string; away: string }>({ home: '', away: '' });
  const [editingRound, setEditingRound] = useState<number | null>(null);
  const [editingHomeNr, setEditingHomeNr] = useState<number | null>(null);

  const ourTeams = useMemo(() => (club?.teams || []).filter((t: any) => t.idclub === clubId), [club?.teams, clubId]);

  const teamDivisions = useMemo(() => {
    if (selectedTeamIdx === null || !ourTeams[selectedTeamIdx]) return null;
    const team = ourTeams[selectedTeamIdx];
    const div = allDivisions.find(
      (d) => d.division === team.division && (d.index || 'A') === (team.index || 'A')
    );
    return { team, division: div || null };
  }, [selectedTeamIdx, ourTeams, allDivisions]);

  const remainingMatches = useMemo(() => {
    if (!teamDivisions?.division) return [];
    return extractRemainingMatches(teamDivisions.division, teamDivisions.division.teams.length);
  }, [teamDivisions]);

  const ourTeamRemaining = useMemo(() => {
    if (!teamDivisions?.team) return [];
    const teamPairingNr = teamDivisions.team.pairingnumber;
    return remainingMatches.filter((m) => m.homePairingNr === teamPairingNr || m.awayPairingNr === teamPairingNr);
  }, [teamDivisions?.team, remainingMatches]);

  const otherRemaining = useMemo(() => {
    if (!teamDivisions?.team) return [];
    const teamPairingNr = teamDivisions.team.pairingnumber;
    return remainingMatches.filter(
      (m) => m.homePairingNr !== teamPairingNr && m.awayPairingNr !== teamPairingNr
    );
  }, [teamDivisions?.team, remainingMatches]);

  const teamNameMap = useMemo(() => {
    const map = new Map<number, string>();
    teamDivisions?.division?.teams.forEach((t: any) => map.set(t.pairingnumber, t.name));
    return map;
  }, [teamDivisions?.division]);

  const handleToggleSimulation = useCallback(
    (round: number, homePairingNr: number, awayPairingNr: number, result: SimulatedMatchResult) => {
      const existingIdx = simulations.findIndex(
        (s) => s.round === round && s.homePairingNr === homePairingNr && s.awayPairingNr === awayPairingNr
      );

      if (existingIdx >= 0) {
        const updated = [...simulations];
        updated[existingIdx] = { ...updated[existingIdx], result };
        setSimulations(updated);
        saveSimulationsToStorage(clubId, updated);
        return;
      }

      const boardCount = teamDivisions?.team ? getBoardCountForDivision(teamDivisions.team.division) : 8;
      const isHome = homePairingNr === teamDivisions?.team?.pairingnumber;
      const score = getDefaultScore(result, boardCount, isHome);

      const newEntry: SimulationEntry = { round, homePairingNr, awayPairingNr, result, score };
      setSimulations([...simulations, newEntry]);
      saveSimulationsToStorage(clubId, [...simulations, newEntry]);
    },
    [simulations, clubId, teamDivisions]
  );

  const handleSetCustomScore = useCallback(
    (round: number, homePairingNr: number, awayPairingNr: number) => {
      const home = parseFloat(customScore.home);
      const away = parseFloat(customScore.away);
      if (isNaN(home) || isNaN(away)) return;

      const existingIdx = simulations.findIndex(
        (s) => s.round === round && s.homePairingNr === homePairingNr && s.awayPairingNr === awayPairingNr
      );

      const entry: SimulationEntry = {
        round,
        homePairingNr,
        awayPairingNr,
        result: home > away ? 'win' : home === away ? 'draw' : 'loss',
        score: { homeScore: home, awayScore: away },
      };

      const toSave = existingIdx >= 0 ? simulations.map((s) =>
        (s.round === round && s.homePairingNr === homePairingNr && s.awayPairingNr === awayPairingNr) ? entry : s
      ) : [...simulations, entry];
      setSimulations(toSave);
      saveSimulationsToStorage(clubId, toSave);
      setEditingRound(null);
      setEditingHomeNr(null);
      setCustomScore({ home: '', away: '' });
    },
    [simulations, customScore, clubId, teamDivisions]
  );

  const handleRemoveSimulation = useCallback(
    (round: number, homePairingNr: number, awayPairingNr: number) => {
      const updated = simulations.filter(
        (s) => !(s.round === round && s.homePairingNr === homePairingNr && s.awayPairingNr === awayPairingNr)
      );
      setSimulations(updated);
      saveSimulationsToStorage(clubId, updated);
    },
    [simulations, clubId]
  );

  const handleClearAll = useCallback(() => {
    setSimulations([]);
    clearSimulationsFromStorage(clubId);
  }, [clubId]);

  React.useEffect(() => {
    if (!teamDivisions?.division || !teamDivisions?.team) {
      setPredictionResult(null);
      return;
    }
    setIsCalculating(true);
    const result = runPrediction(
      teamDivisions.division,
      clubId,
      simulations,
      simulationMode,
      2000
    );
    setPredictionResult(result);
    setIsCalculating(false);
  }, [teamDivisions, clubId, simulations, simulationMode]);

  React.useEffect(() => {
    const saved = loadSimulationsFromStorage(clubId);
    if (saved.length > 0) setSimulations(saved);
  }, [clubId]);

  if (!club) return null;

  // Aucun équipement sélectionné : afficher le sélecteur d'équipe
  if (selectedTeamIdx === null) {
    if (ourTeams.length === 0) {
      return (
        <div className="p-6 text-center text-slate-600">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-500 mb-3" aria-hidden="true" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">Aucune équipe trouvée</h3>
          <p className="text-sm">Ce club ne dispose d'aucune équipe enregistrée pour la saison en cours.</p>
        </div>
      );
    }

    return (
      <div className="p-6 space-y-5 max-w-3xl mx-auto">
        <div className="flex items-center gap-3">
          <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0" aria-hidden="true" />
          <div>
            <h3 className="text-lg font-bold text-slate-900 mb-0.5">Sélectionnez une équipe</h3>
            <p className="text-sm text-slate-500">Choisissez une équipe pour commencer la prédiction.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ourTeams.map((t: any, idx: number) => {
            const div = allDivisions.find(
              (d) => d.division === t.division && (d.index || 'A') === (t.index || 'A')
            );
            const divisionLabel = `Division ${t.division}${div?.index || 'A'}`;
            const boardCount = getBoardCountForDivision(t.division);
            const isHome = t.division <= 2;

            return (
              <button
                key={idx}
                onClick={() => setSelectedTeamIdx(idx)}
                className={`flex flex-col gap-2 p-3 rounded-xl border transition-all duration-200 hover:shadow-md ${
                  'bg-white border-slate-200 text-slate-700 hover:border-emerald-200 hover:shadow-emerald-200/50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                      {divisionLabel}
                    </span>
                    <h4 className="font-semibold text-slate-900 mt-0.5">{t.name}</h4>
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                    isHome
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}>
                    Matr. #{t.pairingnumber}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-50">
                  <span className="text-xs text-slate-500">
                    {boardCount} échiquiers{' '}
                    <span className="font-mono text-slate-400">•</span>{' '}
                    Saison 2026-2027
                  </span>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    className="text-slate-300 shrink-0"
                    aria-hidden="true"
                  >
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const { team, division } = teamDivisions!;
  const boardCount = getBoardCountForDivision(team.division);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Prédiction Montée / Descente</h2>
          <p className="text-sm text-slate-600 mt-1">
            Simulez les résultats des rondes restantes et visualisez les probabilités de fin de saison.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleClearAll}
            disabled={simulations.length === 0}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-50 disabled:pointer-events-none transition-colors"
          >
            <RefreshCw className="h-3 w-3 mr-1" aria-hidden="true" /> Réinitialiser
          </button>
          <button
            onClick={() => setSimulationMode(simulationMode === 'elo' ? 'neutral' : 'elo')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold ${
              simulationMode === 'elo'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-slate-100 text-slate-700 border border-slate-200'
            } transition-colors`}
          >
            {simulationMode === 'elo' ? 'Mode Élo' : 'Mode Neutre (50/50)'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-4">
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
            <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Trophy className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Équipe sélectionnée
            </h3>
            <div className="space-y-2">
              {ourTeams.map((t: any, idx: number) => {
                const div = allDivisions.find(
                  (d) => d.division === t.division && (d.index || 'A') === (t.index || 'A')
                );
                const isSelected = selectedTeamIdx === idx;
                const divisionLabel = `D${t.division}${div?.index || 'A'}`;
                const boardCount = getBoardCountForDivision(t.division);

                return (
                  <button
                    key={idx}
                    onClick={() => setSelectedTeamIdx(idx)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all border ${
                      isSelected
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${
                      isSelected
                        ? 'bg-emerald-200 text-emerald-800'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}>
                      #{t.pairingnumber}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="font-medium">{t.name}</span>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <span>{divisionLabel}</span>
                        <span className="px-0.5">•</span>
                        <span>{boardCount} échiquiers</span>
                      </span>
                    </div>
                    {isSelected && (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        className="text-emerald-600 shrink-0"
                        aria-hidden="true"
                      >
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {team && (
            <div className="border border-slate-200 rounded-xl p-4 bg-white">
              <h3 className="font-bold text-slate-900 mb-3">Matchs à simuler — {team.name}</h3>
              <p className="text-xs text-slate-500 mb-3">
                {division.division === 6 && division.index === 'J' ? 'Série 6J' : 'Division 6'} • {boardCount} échiquiers
              </p>

              <div className="space-y-2">
                <div className="flex items-center justify-between px-2 py-2 bg-slate-50 rounded border border-slate-100 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  <span>Ronde</span>
                  <span>Adversaire</span>
                  <span className="text-right">Lieu</span>
                  <span className="text-right">Action</span>
                </div>

                {ourTeamRemaining.length === 0 ? (
                  <div className="text-center py-4 text-slate-500 text-sm">
                    Aucun match restant pour cette équipe.
                  </div>
                ) : (
                  ourTeamRemaining.map((m) => {
                    const oppName = teamNameMap.get(m.awayPairingNr === team.pairingnumber ? m.homePairingNr : m.awayPairingNr) || `Équipe #${m.awayPairingNr === team.pairingNr ? m.homePairingNr : m.awayPairingNr}`;
                    const isHome = m.homePairingNr === team.pairingnumber;
                    const alreadySimulated = simulations.some(
                      (s) => s.round === m.round && s.homePairingNr === m.homePairingNr && s.awayPairingNr === m.awayPairingNr
                    );
                    const sim = simulations.find(
                      (s) => s.round === m.round && s.homePairingNr === m.homePairingNr && s.awayPairingNr === m.awayPairingNr
                    );

                    return (
                      <div key={`${m.round}-${m.homePairingNr}-${m.awayPairingNr}`} className="flex items-center gap-2 px-3 py-2.5 border border-slate-200 rounded-lg bg-white">
                        <span className="text-xs font-mono text-slate-600 w-12">R{String(m.round).padStart(2, '0')}</span>
                        <span className="text-sm text-slate-800 flex-1">{oppName}</span>
                        <span className="text-xs text-slate-500 w-16 text-right">
                          {isHome ? 'Domicile' : 'Déplacement'}
                        </span>
                        <div className="flex items-center gap-1 ml-2">
                          {alreadySimulated ? (
                            <div className="flex items-center gap-1 bg-emerald-50 border border-emerald-100 rounded px-2 py-1">
                              <span className="text-[10px] font-bold text-emerald-800">
                                {sim!.result === 'win' ? 'Victoire' : sim!.result === 'draw' ? 'Nul' : 'Défaite'}
                              </span>
                              <button
                                onClick={() => handleRemoveSimulation(m.round, m.homePairingNr, m.awayPairingNr)}
                                className="ml-1 p-1 text-emerald-500 hover:text-emerald-700"
                                aria-label="Supprimer la simulation"
                              >
                                <Minus className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex gap-0.5">
                              <button
                                onClick={() => handleToggleSimulation(m.round, m.homePairingNr, m.awayPairingNr, 'win')}
                                className="px-2 py-1 rounded text-xs font-bold bg-green-50 text-green-700 border border-green-100 hover:bg-green-100"
                                title="Victoire"
                              >
                                V
                              </button>
                              <button
                                onClick={() => handleToggleSimulation(m.round, m.homePairingNr, m.awayPairingNr, 'draw')}
                                className="px-2 py-1 rounded text-xs font-bold bg-amber-50 text-amber-700 border border-amber-100 hover:bg-amber-100"
                                title="Nul"
                              >
                                N
                              </button>
                              <button
                                onClick={() => handleToggleSimulation(m.round, m.homePairingNr, m.awayPairingNr, 'loss')}
                                className="px-2 py-1 rounded text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100 hover:bg-rose-100"
                                title="Défaite"
                              >
                                D
                              </button>
                              {editingRound === m.round && editingHomeNr === m.homePairingNr ? (
                                <div className="flex items-end gap-1 ml-1">
                                  <input
                                    type="number"
                                    step="0.5"
                                    min="0"
                                    max={boardCount}
                                    value={customScore.home}
                                    onChange={(e) => setCustomScore({ ...customScore, home: e.target.value })}
                                    className="w-8 text-xs text-center border border-slate-300 rounded px-1 py-0.5 focus:ring-0 focus:border-emerald-500"
                                    placeholder="0"
                                  />
                                  <span className="text-xs text-slate-400">–</span>
                                  <input
                                    type="number"
                                    step="0.5"
                                    min="0"
                                    max={boardCount}
                                    value={customScore.away}
                                    onChange={(e) => setCustomScore({ ...customScore, away: e.target.value })}
                                    className="w-8 text-xs text-center border border-slate-300 rounded px-1 py-0.5 focus:ring-0 focus:border-emerald-500"
                                    placeholder="0"
                                  />
                                  <button
                                    onClick={() => handleSetCustomScore(m.round, m.homePairingNr, m.awayPairingNr)}
                                    className="px-2 py-1 rounded text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700"
                                    title="Appliquer le score"
                                  >
                                    OK
                                  </button>
                                  <button
                                    onClick={() => { setEditingRound(null); setEditingHomeNr(null); setCustomScore({ home: '', away: '' }); }}
                                    className="px-1 py-1 rounded text-slate-400 hover:text-slate-600"
                                    title="Annuler"
                                  >
                                    <Minus className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => { setEditingRound(m.round); setEditingHomeNr(m.homePairingNr); setCustomScore({ home: '', away: '' }); }}
                                  className="ml-0.5 p-1 text-slate-400 hover:text-slate-600"
                                  title="Score personnalisé"
                                >
                                  <span className="text-[10px] font-mono">⚙</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}

                {otherRemaining.length > 0 && (
                  <details className="mt-4 border border-slate-200 rounded-lg">
                    <summary className="flex items-center justify-between px-3 py-2 cursor-pointer list-none font-semibold text-slate-700 bg-slate-50 border-b border-slate-100">
                      <span className="text-xs uppercase tracking-wider text-slate-500">Autres matchs de la division</span>
                      <span className="text-xs text-slate-400">{otherRemaining.length} matchs</span>
                    </summary>
                    <div className="p-3 space-y-2">
                      {otherRemaining.map((m) => {
                        const homeName = teamNameMap.get(m.homePairingNr) || `#${m.homePairingNr}`;
                        const awayName = teamNameMap.get(m.awayPairingNr) || `#${m.awayPairingNr}`;
                        const alreadySimulated = simulations.some(
                          (s) => s.round === m.round && s.homePairingNr === m.homePairingNr && s.awayPairingNr === m.awayPairingNr
                        );
                        return (
                          <div key={`${m.round}-${m.homePairingNr}-${m.awayPairingNr}`} className="flex items-center justify-between px-2 py-1.5 text-xs border-b border-slate-100 last:border-0">
                            <span className="text-slate-600">{homeName} vs {awayName}</span>
                            <span className="text-slate-400">R{m.round}</span>
                            {alreadySimulated ? (
                              <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">Simulé</span>
                            ) : (
                              <div className="flex gap-0.5">
                                <button
                                  onClick={() => handleToggleSimulation(m.round, m.homePairingNr, m.awayPairingNr, 'win')}
                                  className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-50 text-green-700 border border-green-100"
                                  title="Victoire domicile"
                                >
                                  V
                                </button>
                                <button
                                  onClick={() => handleToggleSimulation(m.round, m.homePairingNr, m.awayPairingNr, 'draw')}
                                  className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100"
                                  title="Nul"
                                >
                                  N
                                </button>
                                <button
                                  onClick={() => handleToggleSimulation(m.round, m.homePairingNr, m.awayPairingNr, 'loss')}
                                  className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-100"
                                  title="Victoire extérieur"
                                >
                                  D
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </details>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-8">
          <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-lg">Projections de fin de saison</h3>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">Mode :</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  simulationMode === 'elo' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                }`}>
                  {simulationMode === 'elo' ? 'Élo' : 'Neutre'}
                </span>
                <span className="text-slate-500">• {simulations.length} simulation(s) appliquée(s)</span>
                {isCalculating && (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin text-emerald-600 mr-1" aria-hidden="true" />
                    <span className="text-[10px] text-emerald-600 font-semibold">Calcul en cours...</span>
                  </>
                )}
              </div>
            </div>

            {predictionResult ? (
              <div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50">
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Rang</th>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Équipe</th>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Pts Match</th>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Pts Tableau</th>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Joués</th>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Restant</th>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Distrib. des rangs</th>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Montée</th>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Maintien</th>
                        <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Descente</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {predictionResult.teams.map((t: any) => {
                        const isOurClub = t.isOurClub;
                        const promoColor =
                          t.promotionProbability >= 75 ? 'text-emerald-700 bg-emerald-50' :
                          t.promotionProbability >= 40 ? 'text-amber-700 bg-amber-50' :
                          'text-slate-500 bg-slate-50';
                        const relegColor =
                          t.relegationProbability >= 75 ? 'text-rose-700 bg-rose-50' :
                          t.relegationProbability >= 40 ? 'text-amber-700 bg-amber-50' :
                          'text-slate-500 bg-slate-50';
                        const safeColor =
                          t.safeProbability >= 75 ? 'text-emerald-700 bg-emerald-50' :
                          t.safeProbability >= 40 ? 'text-amber-700 bg-amber-50' :
                          'text-slate-500 bg-slate-50';

                        const rankBars = t.integerRankProbabilities.map((p: number, rIdx: number) => ({
                          rank: rIdx + 1,
                          pct: p,
                        }));

                        return (
                          <tr key={`${t.rank}-${t.pairingNumber}`} className={`${isOurClub ? 'bg-emerald-50/50 border-l-2 border-l-emerald-600' : ''} hover:bg-slate-50/50 transition-colors`}>
                            <td className="px-4 py-3 text-sm font-semibold text-slate-900">
                              {t.rank}{isOurClub && <span className="ml-1 text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-full">NOUS</span>}
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-800 font-medium">
                              {t.teamName}
                              <span className="ml-1 text-xs font-mono text-slate-400">#{t.pairingNumber}</span>
                            </td>
                            <td className="px-4 py-3 text-sm text-right text-slate-600 font-mono">{t.matchPoints}</td>
                            <td className="px-4 py-3 text-sm text-right text-slate-600 font-mono">{t.boardPoints}</td>
                            <td className="px-4 py-3 text-sm text-right text-slate-600">{t.played}</td>
                            <td className="px-4 py-3 text-sm text-right text-slate-600">{t.remaining}</td>
                            <td className="px-4 py-3">
                              <div className="flex gap-1">
                                {rankBars.map((rb: { rank: number; pct: number }) => (
                                  <div
                                    key={rb.rank}
                                    className="flex flex-col items-center gap-0.5"
                                    title={`Rang ${rb.rank}: ${rb.pct}%`}
                                  >
                                    <div className="w-3 bg-slate-200 rounded-t" style={{ height: `${Math.max(rb.pct, 2)}%` }} />
                                    <span className="text-[10px] text-slate-500 font-mono">{rb.pct}</span>
                                  </div>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className={`px-2 py-1 rounded text-xs font-bold ${promoColor}`}>{t.promotionProbability}%</span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className={`px-2 py-1 rounded text-xs font-bold ${safeColor}`}>{t.safeProbability}%</span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className={`px-2 py-1 rounded text-xs font-bold ${relegColor}`}>{t.relegationProbability}%</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-4 rounded-lg border border-slate-200">
                      <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Rang attendu</p>
                      <p className="text-2xl font-bold text-slate-900">{predictionResult.teams.find((t: any) => t.isOurClub)?.expectedRank || '–'}</p>
                    </div>
                    <div className="bg-white p-4 rounded-lg border border-slate-200">
                      <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Prob. montée</p>
                      <p className="text-2xl font-bold text-emerald-700">{predictionResult.teams.find((t: any) => t.isOurClub)?.promotionProbability || 0}%</p>
                    </div>
                    <div className="bg-white p-4 rounded-lg border border-slate-200">
                      <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Prob. descente</p>
                      <p className="text-2xl font-bold text-rose-700">{predictionResult.teams.find((t: any) => t.isOurClub)?.relegationProbability || 0}%</p>
                    </div>
                  </div>
                  {predictionResult.rules && (
                    <div className="mt-4 p-3 rounded bg-amber-50 border border-amber-100">
                      <p className="text-xs text-amber-800 font-semibold mb-1 flex items-center gap-1">
                        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                        Règles division {predictionResult.division}
                      </p>
                      <p className="text-xs text-amber-700">{predictionResult.rules.promotionLabel} • {predictionResult.rules.relegationSpots} relégation(s) • Rang sûr : ≤ {predictionResult.rules.safeRankMax}</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="px-6 py-12 text-center text-slate-500">
                <Loader2 className="mx-auto h-6 w-6 animate-spin mb-3" aria-hidden="true" />
                <p>Calcul des projections…</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
