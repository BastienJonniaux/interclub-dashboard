import React, { useEffect, useMemo, useState } from 'react';
import { useClub } from '../../context/ClubContext';
import {
  SeasonAttendanceResponse,
  fetchSeasonAttendanceStats,
} from '../../api/backendClient';
import {
  Award,
  ChevronDown,
  Check,
  Loader2,
  Search,
  UserCheck,
  UserX,
  AlertCircle,
  CalendarX,
} from 'lucide-react';

interface Props {
  clubName: string;
}

const MAX_ROUNDS = 11;

function parsePlayerName(fullName: string): { firstName: string; lastName: string } {
  const parts = (fullName || '').trim().split(/\s+/);
  if (parts.length === 0) return { firstName: 'Inconnu', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  const lastName = parts.pop()!;
  return { firstName: parts.join(' '), lastName };
}

function roundStatusOf(
  p: SeasonAttendanceResponse['players'][number],
  roundNumber: number
): 'available' | 'tentative' | 'unavailable' | 'none' {
  const entry = p.historyByRound[roundNumber];
  if (!entry) return 'none';
  const status = entry.status;
  if (status === 'available') return 'available';
  if (status === 'tentative') return 'tentative';
  return 'unavailable';
}

function statusMeta(status: string | undefined) {
  if (status === 'available') {
    return { icon: UserCheck, color: 'bg-emerald-50 border-emerald-200 text-emerald-700' };
  }
  if (status === 'tentative') {
    return { icon: ChevronDown, color: 'bg-amber-50 border-amber-200 text-amber-700' };
  }
  if (status === 'unavailable') {
    return { icon: UserX, color: 'bg-rose-50 border-rose-200 text-rose-700' };
  }
  return { icon: CalendarX, color: 'bg-slate-50 border-slate-200 text-slate-400' };
}

export const AttendanceTab: React.FC<Props> = ({ clubName }) => {
  const { clubId } = useClub();
  const [data, setData] = useState<SeasonAttendanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    setLoading(true);
    setError(null);
    fetchSeasonAttendanceStats(undefined, clubId)
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setError(res ? null : 'Impossible de récupérer les statistiques de présence (serveur indisponible).');
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e?.message || 'Erreur réseau.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [clubId]);

  const sortedPlayers = useMemo(() => {
    if (!data) return [];
    return [...data.players].sort((a, b) => {
      const diffPresences = b.availableCount - a.availableCount;
      if (diffPresences !== 0) return diffPresences;
      const diffRounds = b.roundsRecorded - a.roundsRecorded;
      if (diffRounds !== 0) return diffRounds;
      return b.gamesAssigned - a.gamesAssigned;
    });
  }, [data]);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedPlayers;
    return sortedPlayers.filter((p) => {
      const { firstName, lastName } = parsePlayerName(p.playerName);
      return (
        p.playerName.toLowerCase().includes(q) ||
        firstName.toLowerCase().includes(q) ||
        lastName.toLowerCase().includes(q) ||
        String(p.playerId).includes(q)
      );
    });
  }, [sortedPlayers, search]);

  const topPlayers = useMemo(() => {
    return sortedPlayers.slice(0, 5);
  }, [sortedPlayers]);

  const totals = useMemo(() => {
    if (!data) return { players: 0, available: 0, tentative: 0, unavailable: 0, rounds: 0 };
    return {
      players: data.players.length,
      available: data.players.reduce((s, p) => s + p.availableCount, 0),
      tentative: data.players.reduce((s, p) => s + p.tentativeCount, 0),
      unavailable: data.players.reduce((s, p) => s + p.unavailableCount, 0),
      rounds: data.totalRoundsTracked,
    };
  }, [data]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-500">
        <Loader2 className="h-10 w-10 text-emerald-600 animate-spin" aria-hidden="true" />
        <p className="mt-4 text-sm font-medium">Chargement des statistiques de présence...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 text-center text-slate-600">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500 mb-3" aria-hidden="true" />
        <h3 className="text-lg font-bold text-slate-900 mb-2">Statistiques indisponibles</h3>
        <p className="text-sm">{error || 'Les statistiques de présence ne sont pas disponibles pour le moment.'}</p>
        <p className="mt-2 text-xs text-slate-500 max-w-md mx-auto">
          Vérifiez que le backend Express (port 3001) est lancé et que le mode Directeur est activé pour voir les rondes à venir.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-slate-900">
      {/* Header */}
      <div className="bg-emerald-900 text-white rounded-2xl p-5 sm:p-7 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <p className="text-xs sm:text-sm font-semibold text-emerald-100">Historique des présences</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-0.5">
            Présences des Joueurs — {clubName}
          </h2>
          <p className="text-sm text-emerald-100 mt-1 max-w-3xl leading-relaxed">
            Tableau type Excel : chaque ligne est un joueur, chaque colonne une ronde.
            Les présences/absences sont enregistrées par le Directeur des Interclubs.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 font-mono tabular-nums shrink-0">
          <div className="bg-[#FFFDF9] text-slate-900 border border-amber-200 px-4 py-2.5 text-center rounded-xl shadow-xs">
            <span className="text-xs uppercase font-bold text-slate-700 font-sans block">Joueurs enregistrés</span>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">{totals.players}</div>
          </div>
          <div className="bg-[#FFFDF9] text-slate-900 border border-amber-200 px-4 py-2.5 text-center rounded-xl shadow-xs">
            <span className="text-xs uppercase font-bold text-slate-700 font-sans block">Rondes suivies</span>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">{totals.rounds}</div>
          </div>
        </div>
      </div>

      {/* Top presence summary */}
      {topPlayers.length > 0 && (
        <div className="bg-white border border-slate-300/80 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Award className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <h3 className="font-bold text-slate-900">Les plus marqués présents</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {topPlayers.map((p, i) => {
              const { firstName, lastName } = parsePlayerName(p.playerName);
              return (
                <div
                  key={p.playerId}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200"
                >
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 shrink-0">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {firstName} {lastName}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {p.availableCount} présents / {p.roundsRecorded} rondes
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filters and legend */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white border border-slate-300/80 rounded-2xl p-3.5 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="attendance-search-input" className="sr-only">
            Rechercher un joueur
          </label>
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600" aria-hidden="true" />
          <input
            id="attendance-search-input"
            type="text"
            placeholder="Rechercher un joueur (nom ou matricule)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-[#FAF8F5] pl-10 pr-4 py-2 text-sm text-slate-900 placeholder-slate-600 focus:bg-white focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 transition-colors font-medium"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded border border-emerald-200 bg-emerald-50 text-emerald-700">
              <Check className="w-2.5 h-2.5" />
            </span>
            Présent
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded border border-amber-200 bg-amber-50 text-amber-700">
              <ChevronDown className="w-2.5 h-2.5" />
            </span>
            Tentative
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded border border-rose-200 bg-rose-50 text-rose-700">
              <UserX className="w-2.5 h-2.5" />
            </span>
            Absent
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded border border-slate-200 bg-slate-50 text-slate-400">
              <CalendarX className="w-2.5 h-2.5" />
            </span>
            Non enregistré
          </span>
        </div>
      </div>

      {/* Excel-like table */}
      <div className="bg-white border border-slate-300/80 rounded-2xl shadow-xs overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-50">
              <th className="sticky left-0 z-10 bg-slate-100 text-left px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-700 min-w-[220px]">
                Joueur
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-700 min-w-[130px]">
                Présents
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-700 min-w-[130px]">
                Tentative
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-700 min-w-[130px]">
                Absents
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-700 min-w-[130px]">
                Joués
              </th>
              {Array.from({ length: MAX_ROUNDS }, (_, i) => i + 1).map((r) => (
                <th
                  key={r}
                  className="px-2 py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-700 w-[52px]"
                >
                  R{r}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredPlayers.length === 0 && (
              <tr>
                <td colSpan={6 + MAX_ROUNDS} className="px-4 py-12 text-center text-slate-500">
                  Aucun joueur ne correspond à votre recherche.
                </td>
              </tr>
            )}

            {filteredPlayers.map((p) => {
              const { firstName, lastName } = parsePlayerName(p.playerName);
              return (
                <tr key={p.playerId} className="hover:bg-slate-50/50 transition-colors">
                  <td className="sticky left-0 z-0 bg-white px-4 py-2.5 min-w-[220px]">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-semibold text-slate-900">{firstName}</span>
                      {lastName && <span className="text-sm font-semibold text-slate-900">{lastName}</span>}
                      <span className="text-[11px] font-mono text-slate-400">#{p.playerId}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <span className="inline-flex items-center justify-center min-w-[56px] px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-bold font-mono text-sm">
                      {p.availableCount}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <span className="inline-flex items-center justify-center min-w-[56px] px-2 py-1 rounded-lg bg-amber-50 text-amber-800 font-bold font-mono text-sm">
                      {p.tentativeCount}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <span className="inline-flex items-center justify-center min-w-[56px] px-2 py-1 rounded-lg bg-rose-50 text-rose-800 font-bold font-mono text-sm">
                      {p.unavailableCount}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <span className="inline-flex items-center justify-center min-w-[56px] px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold font-mono text-sm">
                      {p.gamesAssigned}
                    </span>
                  </td>
                  {Array.from({ length: MAX_ROUNDS }, (_, i) => i + 1).map((r) => {
                    const status = roundStatusOf(p, r);
                    const meta = statusMeta(status);
                    const Icon = meta.icon;
                    return (
                      <td key={r} className="px-1 py-1.5 text-center">
                        <span
                          className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border text-xs ${meta.color}`}
                          title={`Ronde ${r}: ${status === 'none' ? 'non enregistré' : status}`}
                        >
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
