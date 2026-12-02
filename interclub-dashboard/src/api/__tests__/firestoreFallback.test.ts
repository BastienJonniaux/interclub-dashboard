import { afterEach, describe, expect, it, vi } from 'vitest';
import { extractPlayersFromFirestoreRounds } from '../firestoreFallback';

function mapValue(fields: Record<string, unknown>) {
  return { mapValue: { fields } };
}

function arrayValue(values: unknown[]) {
  return { arrayValue: { values } };
}

function playerValue(id: number, rating: number) {
  return mapValue({
    id: { integerValue: String(id) },
    firstName: { stringValue: 'Alex' },
    name: { stringValue: 'Example' },
    rating: { integerValue: String(rating) },
  });
}

function roundDocument(rating: number) {
  return {
    fields: {
      divisions: arrayValue([
        mapValue({
          matches: arrayValue([
            mapValue({
              games: arrayValue([
                mapValue({
                  playerHome: playerValue(123, rating),
                  playerAway: playerValue(456, 1500),
                }),
              ]),
            }),
          ]),
        }),
      ]),
    },
  };
}

describe('Firestore player directory', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('uses ratings from later rounds and keeps them when a later record has no Elo', async () => {
    globalThis.fetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes('/roundOverview/1')) {
        return { ok: true, json: async () => roundDocument(0) } as Response;
      }
      if (url.includes('/roundOverview/2')) {
        return { ok: true, json: async () => roundDocument(1680) } as Response;
      }
      if (url.includes('/roundOverview/3')) {
        return { ok: true, json: async () => roundDocument(0) } as Response;
      }
      return {
        ok: true,
        json: async () => ({ fields: { players: arrayValue([]) } }),
      } as Response;
    }) as typeof fetch;

    const directory = await extractPlayersFromFirestoreRounds([1, 2, 3]);

    expect(directory.get(123)).toMatchObject({ name: 'Alex Example', rating: 1680 });
    expect(directory.get(456)).toMatchObject({ name: 'Alex Example', rating: 1500 });
  });
});
