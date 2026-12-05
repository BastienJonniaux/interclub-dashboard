import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  getDefaultScore,
  applySimulationToDivision,
  applySimulationsToDivision,
  runPrediction,
  saveSimulationsToStorage,
  loadSimulationsFromStorage,
  clearSimulationsFromStorage,
  SimulationEntry,
} from '../prediction';
import { DivisionFrbe, TeamFrbe, RoundFrbe, EncounterFrbe, GameFrbe } from '../../modelsFRBE';

// Mock localStorage for Node test environment
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value; },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { store = {}; },
  };
})();
Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, writable: true });

function makeGame(homeId: number | null, visitId: number | null, result: string): GameFrbe {
  return { idnumber_home: homeId, idnumber_visit: visitId, result, overruled: 'NOR' };
}

function makeEncounter(
  homeNr: number,
  awayNr: number,
  played: boolean,
  homeMp: number = 0,
  visitMp: number = 0,
  homeBp: number = 0,
  visitBp: number = 0,
  games: GameFrbe[] = []
): EncounterFrbe {
  return {
    icclub_home: 541,
    icclub_visit: 542,
    pairingnr_home: homeNr,
    pairingnr_visit: awayNr,
    matchpoint_home: homeMp,
    matchpoint_visit: visitMp,
    boardpoint2_home: homeBp,
    boardpoint2_visit: visitBp,
    games,
    played,
    signhome_idnumber: null,
    signhome_ts: null,
    signvisit_idnumber: null,
    signvisit_ts: null,
  };
}

function makeRound(round: number, encounters: EncounterFrbe[]): RoundFrbe {
  return { round, rdate: '2026-10-01', encounters };
}

function makeTeam(pairingnumber: number, idclub: number, name: string, division: number): TeamFrbe {
  return {
    division,
    titular: [],
    idclub,
    index: 'A',
    name,
    pairingnumber,
    playersplayed: [],
  };
}

function makeDivision(
  division: number,
  teams: TeamFrbe[],
  rounds: RoundFrbe[]
): DivisionFrbe {
  return { division, index: 'A', teams, rounds };
}

describe('prediction domain', () => {
  const clubId = 541;

  const teams = [
    makeTeam(1, clubId, 'Leuze 1', 3),
    makeTeam(2, 542, 'Adv A', 3),
    makeTeam(3, 543, 'Adv B', 3),
    makeTeam(4, 544, 'Adv C', 3),
  ];

  const playedRound = makeRound(1, [
    makeEncounter(1, 2, true, 2, 0, 8, 0, [makeGame(1, 2, '1-0')]),
    makeEncounter(3, 4, true, 1, 1, 4, 4, [makeGame(3, 4, '½-½')]),
  ]);

  const unplayedRound = makeRound(2, [
    makeEncounter(1, 3, false),
    makeEncounter(2, 4, false),
  ]);

  const division = makeDivision(3, teams, [playedRound, unplayedRound]);

  describe('getDefaultScore', () => {
    it('returns 4-3 for home win on 8 boards', () => {
      const s = getDefaultScore('win', 8, true);
      expect(s.homeScore).toBe(4.5);
      expect(s.awayScore).toBe(3.5);
    });

    it('returns 3.5-4.5 for home loss on 8 boards', () => {
      const s = getDefaultScore('loss', 8, true);
      expect(s.homeScore).toBe(3.5);
      expect(s.awayScore).toBe(4.5);
    });

    it('returns 4-4 for draw on 8 boards', () => {
      const s = getDefaultScore('draw', 8, true);
      expect(s.homeScore).toBe(4);
      expect(s.awayScore).toBe(4);
    });

    it('returns 2-1 for home win on 4 boards', () => {
      const s = getDefaultScore('win', 4, true);
      expect(s.homeScore).toBe(2.5);
      expect(s.awayScore).toBe(1.5);
    });
  });

  describe('applySimulationToDivision', () => {
    it('marks an unplayed match as played with win result', () => {
      const sim: SimulationEntry = {
        round: 2,
        homePairingNr: 1,
        awayPairingNr: 3,
        result: 'win',
      };

      const updated = applySimulationToDivision(division, sim, 8, clubId);

      const round2 = updated.rounds.find((r) => r.round === 2)!;
      const enc = round2.encounters.find(
        (e) => e.pairingnr_home === 1 && e.pairingnr_visit === 3
      )!;

      expect(enc.played).toBe(true);
      expect(enc.matchpoint_home).toBe(2);
      expect(enc.matchpoint_visit).toBe(0);
      expect(enc.boardpoint2_home).toBe(9); // 4.5 * 2
      expect(enc.boardpoint2_visit).toBe(7); // 3.5 * 2
    });

    it('marks an unplayed match as played with draw result', () => {
      const sim: SimulationEntry = {
        round: 2,
        homePairingNr: 1,
        awayPairingNr: 3,
        result: 'draw',
      };

      const updated = applySimulationToDivision(division, sim, 8, clubId);

      const round2 = updated.rounds.find((r) => r.round === 2)!;
      const enc = round2.encounters.find(
        (e) => e.pairingnr_home === 1 && e.pairingnr_visit === 3
      )!;

      expect(enc.played).toBe(true);
      expect(enc.matchpoint_home).toBe(1);
      expect(enc.matchpoint_visit).toBe(1);
      expect(enc.boardpoint2_home).toBe(8);
      expect(enc.boardpoint2_visit).toBe(8);
    });

    it('does not modify already played matches', () => {
      const sim: SimulationEntry = {
        round: 1,
        homePairingNr: 1,
        awayPairingNr: 2,
        result: 'win',
      };

      const updated = applySimulationToDivision(division, sim, 8, clubId);

      const round1 = updated.rounds.find((r) => r.round === 1)!;
      const enc = round1.encounters.find(
        (e) => e.pairingnr_home === 1 && e.pairingnr_visit === 2
      )!;

      expect(enc.matchpoint_home).toBe(2); // unchanged
      expect(enc.boardpoint2_home).toBe(8); // unchanged
    });
  });

  describe('applySimulationsToDivision', () => {
    it('applies multiple simulations sequentially', () => {
      const sims: SimulationEntry[] = [
        { round: 2, homePairingNr: 1, awayPairingNr: 3, result: 'win' },
        { round: 2, homePairingNr: 2, awayPairingNr: 4, result: 'draw' },
      ];

      const updated = applySimulationsToDivision(division, sims, 8, clubId);

      const round2 = updated.rounds.find((r) => r.round === 2)!;
      const enc1 = round2.encounters.find((e) => e.pairingnr_home === 1 && e.pairingnr_visit === 3)!;
      const enc2 = round2.encounters.find((e) => e.pairingnr_home === 2 && e.pairingnr_visit === 4)!;

      expect(enc1.played).toBe(true);
      expect(enc1.matchpoint_home).toBe(2);
      expect(enc2.played).toBe(true);
      expect(enc2.matchpoint_home).toBe(1);
      expect(enc2.matchpoint_visit).toBe(1);
    });
  });

  describe('runPrediction', () => {
    it('returns projections with teams sorted', () => {
      const sims: SimulationEntry[] = [
        { round: 2, homePairingNr: 1, awayPairingNr: 3, result: 'win' },
      ];

      const result = runPrediction(division, clubId, sims, 'elo', 200);

      expect(result.division).toBe(3);
      expect(result.index).toBe('A');
      expect(result.boardCount).toBe(6); // Division 3 = 6 boards
      expect(result.simulationsApplied).toBe(1);
      expect(result.teams.length).toBe(4);
      expect(result.teams[0].teamName).toBeDefined();
      expect(result.teams[0].matchPoints).toBeDefined();
      expect(result.teams[0].promotionProbability).toBeDefined();
      expect(result.teams[0].relegationProbability).toBeDefined();
      expect(result.teams[0].safeProbability).toBeDefined();
    });

    it('marks our club team correctly', () => {
      const result = runPrediction(division, clubId, [], 'elo', 200);

      const ourTeam = result.teams.find((t) => t.isOurClub);
      expect(ourTeam).toBeDefined();
      expect(ourTeam!.teamName).toBe('Leuze 1');
    });
  });

  describe('localStorage helpers', () => {
    const key = `interclub_predictions_${clubId}`;

    beforeEach(() => {
      localStorage.removeItem(key);
    });

    afterEach(() => {
      localStorage.removeItem(key);
    });

    it('saves and loads simulations', () => {
      const sims: SimulationEntry[] = [
        { round: 2, homePairingNr: 1, awayPairingNr: 3, result: 'win' },
      ];

      saveSimulationsToStorage(clubId, sims);
      const loaded = loadSimulationsFromStorage(clubId);

      expect(loaded).toEqual(sims);
    });

    it('returns empty array when nothing saved', () => {
      expect(loadSimulationsFromStorage(clubId)).toEqual([]);
    });

    it('clears simulations', () => {
      saveSimulationsToStorage(clubId, [
        { round: 2, homePairingNr: 1, awayPairingNr: 3, result: 'win' },
      ]);
      clearSimulationsFromStorage(clubId);
      expect(loadSimulationsFromStorage(clubId)).toEqual([]);
    });
  });
});
