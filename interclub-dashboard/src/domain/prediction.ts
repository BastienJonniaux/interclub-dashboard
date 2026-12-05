import { DivisionFrbe, GameFrbe, EncounterFrbe, RoundFrbe } from '../modelsFRBE';
import { calculateDivisionProjections, DivisionProjections, SimulationMode } from './projections';
import { calculateDivisionStandings } from './standings';
import { getBoardCountForDivision } from './scouting';

export type SimulatedMatchResult = 'win' | 'draw' | 'loss';

export interface SimulatedScore {
  homeScore: number;
  awayScore: number;
}

export interface SimulationEntry {
  round: number;
  homePairingNr: number;
  awayPairingNr: number;
  result: SimulatedMatchResult;
  score?: SimulatedScore;
}

export interface SimulationState {
  simulations: SimulationEntry[];
  mode: SimulationMode;
}

export interface PredictionResult {
  division: number;
  index: string;
  divisionLabel: string;
  boardCount: number;
  totalTeams: number;
  playedRounds: number;
  remainingRounds: number;
  isSeasonCompleted: boolean;
  simulationsApplied: number;
  teams: ReturnType<typeof calculateDivisionProjections> extends { teams: infer T } ? T : never;
}

export function getDefaultScore(
  result: SimulatedMatchResult,
  boardCount: number,
  isHome: boolean
): SimulatedScore {
  const half = boardCount / 2;
  const diff = 0.5;

  switch (result) {
    case 'win':
      return isHome
        ? { homeScore: half + diff, awayScore: half - diff }
        : { homeScore: half - diff, awayScore: half + diff };
    case 'loss':
      return isHome
        ? { homeScore: half - diff, awayScore: half + diff }
        : { homeScore: half + diff, awayScore: half - diff };
    case 'draw':
      return { homeScore: half, awayScore: half };
  }
}

function cloneGame(homeId: number | null, visitId: number | null, result: string): GameFrbe {
  return {
    idnumber_home: homeId,
    idnumber_visit: visitId,
    result,
    overruled: 'NOR',
  };
}

export function applySimulationToDivision(
  division: DivisionFrbe,
  simulation: SimulationEntry,
  boardCount: number,
  _ourClubId: number
): DivisionFrbe {
  const { round, homePairingNr, awayPairingNr, result, score } = simulation;

  const { homeScore, awayScore } = score ?? getDefaultScore(result, boardCount, true);

  const homeMatchPoint = homeScore > awayScore ? 2 : homeScore === awayScore ? 1 : 0;
  const visitMatchPoint = awayScore > homeScore ? 2 : awayScore === homeScore ? 1 : 0;

  const homeResultString =
    homeScore > awayScore ? '1-0' : homeScore === awayScore ? '½-½' : '0-1';
  const visitResultString =
    awayScore > homeScore ? '1-0' : awayScore === homeScore ? '½-½' : '0-1';

  const games: GameFrbe[] = [];
  const boardCountForMatch = boardCount;

  for (let b = 0; b < boardCountForMatch; b++) {
    games.push(cloneGame(1, 2, homeResultString));
  }

  const homeTeam = division.teams.find((t) => t.pairingnumber === homePairingNr);
  const awayTeam = division.teams.find((t) => t.pairingnumber === awayPairingNr);

  // Find or create the round
  let roundIdx = division.rounds.findIndex((rd) => rd.round === round);
  let currentRound: RoundFrbe;
  let roundCreated = false;

  if (roundIdx < 0) {
    currentRound = {
      round,
      rdate: '',
      encounters: [],
    };
    roundCreated = true;
  } else {
    currentRound = { ...division.rounds[roundIdx] };
  }

  // Find or create the encounter
  let encIdx = currentRound.encounters.findIndex(
    (e) =>
      (e.pairingnr_home === homePairingNr && e.pairingnr_visit === awayPairingNr) ||
      (e.pairingnr_home === awayPairingNr && e.pairingnr_visit === homePairingNr)
  );
  let encCreated = false;

  if (encIdx < 0) {
    encIdx = currentRound.encounters.length;
    currentRound.encounters.push({
      icclub_home: homeTeam?.idclub ?? 0,
      icclub_visit: awayTeam?.idclub ?? 0,
      pairingnr_home: homePairingNr,
      pairingnr_visit: awayPairingNr,
      matchpoint_home: 0,
      matchpoint_visit: 0,
      boardpoint2_home: 0,
      boardpoint2_visit: 0,
      games: [],
      played: false,
      signhome_idnumber: 0,
      signhome_ts: null,
      signvisit_idnumber: 0,
      signvisit_ts: null,
    });
    encCreated = true;
  }

  const enc = currentRound.encounters[encIdx];
  const isHomeEnc = enc.pairingnr_home === homePairingNr;

  // Ne pas modifier un match déjà joué
  if (!encCreated && enc.played) return division;

  const newEncounters = currentRound.encounters.map((e, i) => {
    if (i !== encIdx) return e;
    return {
      ...e,
      played: true,
      matchpoint_home: isHomeEnc ? homeMatchPoint : visitMatchPoint,
      matchpoint_visit: isHomeEnc ? visitMatchPoint : homeMatchPoint,
      boardpoint2_home: isHomeEnc ? homeScore * 2 : awayScore * 2,
      boardpoint2_visit: isHomeEnc ? awayScore * 2 : homeScore * 2,
      games,
    };
  });

  const newRound = { ...currentRound, encounters: newEncounters };

  const newRounds = roundCreated
    ? [...division.rounds, newRound]
    : division.rounds.map((rd) => (rd.round === round ? newRound : rd));

  return { ...division, rounds: newRounds };
}

export function applySimulationsToDivision(
  division: DivisionFrbe,
  simulations: SimulationEntry[],
  boardCount: number,
  ourClubId: number
): DivisionFrbe {
  let updated = division;
  simulations.forEach((sim) => {
    updated = applySimulationToDivision(updated, sim, boardCount, ourClubId);
  });
  return updated;
}

export function runPrediction(
  division: DivisionFrbe,
  ourClubId: number,
  simulations: SimulationEntry[],
  mode: SimulationMode,
  simulationsCount = 2500
): PredictionResult {
  const boardCount = getBoardCountForDivision(division.division);
  const updatedDivision = applySimulationsToDivision(division, simulations, boardCount, ourClubId);

  const standings = calculateDivisionStandings(updatedDivision, ourClubId);

  const projections = calculateDivisionProjections(updatedDivision, standings, simulationsCount);

  return {
    division: projectionField(projections, 'division'),
    index: projectionField(projections, 'index'),
    divisionLabel: projectionField(projections, 'divisionLabel'),
    boardCount: projections.boardCount,
    totalTeams: projections.totalTeams,
    playedRounds: projections.playedRounds,
    remainingRounds: projections.remainingRounds,
    isSeasonCompleted: projections.isSeasonCompleted,
    simulationsApplied: simulations.length,
    teams: projections.teams,
  };
}

function projectionField<T>(p: DivisionProjections, key: keyof DivisionProjections): T {
  return p[key] as unknown as T;
}

export function getPredictionStorageKey(clubId: number): string {
  return `interclub_predictions_${clubId}`;
}

export function saveSimulationsToStorage(clubId: number, simulations: SimulationEntry[]): void {
  try {
    localStorage.setItem(getPredictionStorageKey(clubId), JSON.stringify(simulations));
  } catch {
    // Ignore storage errors
  }
}

export function loadSimulationsFromStorage(clubId: number): SimulationEntry[] {
  try {
    const raw = localStorage.getItem(getPredictionStorageKey(clubId));
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function clearSimulationsFromStorage(clubId: number): void {
  try {
    localStorage.removeItem(getPredictionStorageKey(clubId));
  } catch {
    // Ignore
  }
}
