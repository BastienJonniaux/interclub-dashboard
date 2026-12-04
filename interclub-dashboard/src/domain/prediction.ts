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

  const newRounds: RoundFrbe[] = division.rounds.map((rd) => {
    if (rd.round !== round) return rd;

    const newEncounters: EncounterFrbe[] = rd.encounters.map((enc) => {
      const isMatch =
        (enc.pairingnr_home === homePairingNr && enc.pairingnr_visit === awayPairingNr) ||
        (enc.pairingnr_home === awayPairingNr && enc.pairingnr_visit === homePairingNr);

      if (!isMatch || enc.played) return enc;

      const isHome = enc.pairingnr_home === homePairingNr;

      const games: GameFrbe[] = [];
      const boardCountForMatch = boardCount;

      for (let b = 0; b < boardCountForMatch; b++) {
        const homeResult = isHome ? homeResultString : visitResultString;
        const visitResult = isHome ? visitResultString : homeResultString;

        games.push(cloneGame(isHome ? 1 : 2, isHome ? 2 : 1, isHome ? homeResult : visitResult));
      }

      return {
        ...enc,
        played: true,
        matchpoint_home: isHome ? homeMatchPoint : visitMatchPoint,
        matchpoint_visit: isHome ? visitMatchPoint : homeMatchPoint,
        boardpoint2_home: isHome ? homeScore * 2 : awayScore * 2,
        boardpoint2_visit: isHome ? awayScore * 2 : homeScore * 2,
        games,
      };
    });

    return { ...rd, encounters: newEncounters };
  });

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
