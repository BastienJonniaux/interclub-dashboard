import React, { useState, useMemo } from 'react';
import { PlayerStats } from '../../domain/performance';
import { Search, Flame, TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  players: PlayerStats[];
  clubName: string;
}

export const PlayerPerformanceTab: React.FC<Props> = ({ players, clubName }) => {
  const [search, setSearch] = useState('');
  const [filterActiveOnly, setFilterActiveOnly] = useState(false);
  const [hoveredPlayerId, setHoveredPlayerId] = useState<number | null>(null);
  const [expandedPlayerId, setExpandedPlayerId] = useState<number | null>(null);

  const filteredPlayers = useMemo(() => {
    return players.filter((p) => {
      const matchSearch =
        p.fullName.toLowerCase().includes(search.toLowerCase()) ||
        p.id.toString().includes(search);
      const matchActive = !filterActiveOnly || p.gamesPlayed > 0;
      return matchSearch && matchActive;
    });
  }, [players, search, filterActiveOnly]);

  const activePlayers = players.filter((p) => p.gamesPlayed > 0);
  const totalGames = players.reduce((s, p) => s + p.gamesPlayed, 0);
  const totalScore = players.reduce((s, p) => s + p.score, 0);

  return (
    <div className="space-y-6 text-slate-900">
      {/* Header and Quick Stats */}
      <div className="bg-emerald-900 text-white rounded-2xl p-5 sm:p-7 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <p className="text-xs sm:text-sm font-semibold text-emerald-100">
            Effectif & Statistiques individuelles
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-0.5">
            Joueurs du Club : {clubName}
          </h2>
          <p className="text-sm text-emerald-100 mt-1 max-w-3xl leading-relaxed">
            Suivi individuel, scores, points et Performance Tournoi (TPR) par division.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 font-mono tabular-nums shrink-0">
          <div className="bg-[#FFFDF9] text-slate-900 border border-amber-200 px-4 py-2.5 text-center rounded-xl shadow-xs">
            <span className="text-xs uppercase font-bold text-slate-700 font-sans block">Joueurs actifs</span>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">
              {activePlayers.length} <span className="text-sm font-semibold text-slate-600">/ {players.length}</span>
            </div>
          </div>
          <div className="bg-[#FFFDF9] text-slate-900 border border-amber-200 px-4 py-2.5 text-center rounded-xl shadow-xs">
            <span className="text-xs uppercase font-bold text-slate-700 font-sans block">Points club</span>
            <div className="text-xl font-extrabold text-emerald-900 mt-0.5">
              {totalScore} <span className="text-sm font-semibold text-slate-600">/ {totalGames}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white border border-slate-300/80 rounded-2xl p-3.5 sm:p-4 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="player-search-input" className="sr-only">
            Rechercher un joueur par nom ou matricule
          </label>
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600" aria-hidden="true" />
          <input
            id="player-search-input"
            type="text"
            placeholder="Rechercher un joueur (nom, matricule)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-[#FAF8F5] pl-10 pr-4 py-2 text-sm text-slate-900 placeholder-slate-600 focus:bg-white focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 transition-colors font-medium"
          />
        </div>

        <label
          htmlFor="active-only-checkbox"
          className="min-h-[44px] inline-flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FAF8F5] text-sm font-semibold text-slate-800 select-none"
        >
          <input
            id="active-only-checkbox"
            type="checkbox"
            checked={filterActiveOnly}
            onChange={(e) => setFilterActiveOnly(e.target.checked)}
            className="h-5 w-5 rounded border-slate-400 text-emerald-800 focus:ring-emerald-800"
          />
          <span>Uniquement les joueurs actifs</span>
        </label>
      </div>

      {/* MOBILE / TABLET VIEW: Stacked Player Cards (Zero horizontal scroll) */}
      <div className="md:hidden space-y-3">
        {filteredPlayers.length === 0 ? (
          <div className="rounded-2xl border border-slate-300 bg-white p-10 text-center text-sm text-slate-700 font-medium">
            Aucun joueur ne correspond à votre recherche.
          </div>
        ) : (
          filteredPlayers.map((p) => {
            const hasPlayed = p.gamesPlayed > 0;
            const isHot = hasPlayed && p.score / p.gamesPlayed >= 0.75;
            const diff = p.diff;
            const isExpanded = expandedPlayerId === p.id;

            return (
              <article
                key={p.id}
                className={`rounded-2xl border p-4 shadow-xs transition-colors ${
                  isHot ? 'bg-emerald-50/40 border-emerald-300' : 'bg-white border-slate-300/80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-base text-slate-900">{p.fullName}</h3>
                      {isHot && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                          <Flame className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                          <span>En forme</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-mono text-slate-600 mt-1">
                      Matricule {p.id} {p.titular ? `• Titulaire ${p.titular}` : ''}
                    </p>
                  </div>

                  <span className="font-mono text-sm font-bold text-slate-900 bg-[#FAF8F5] px-2.5 py-1 rounded-lg border border-slate-300 shrink-0 tabular-nums">
                    {p.rating > 0 ? `${p.rating} Elo` : 'NC'}
                  </span>
                </div>

                {/* Metrics Grid */}
                <div className="mt-3 grid grid-cols-3 gap-2 bg-[#FAF8F5] border border-slate-200 rounded-xl p-2.5 text-center font-mono tabular-nums">
                  <div>
                    <span className="block text-[11px] font-sans font-semibold text-slate-600">Score</span>
                    <span className="font-bold text-sm text-slate-900">
                      {p.score}/{p.gamesPlayed}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-sans font-semibold text-slate-600">TPR</span>
                    <span className="font-bold text-sm text-slate-900">
                      {hasPlayed ? p.tpr : '-'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-sans font-semibold text-slate-600">Écart</span>
                    <span
                      className={`font-bold text-sm ${
                        hasPlayed && diff !== null
                          ? diff > 0
                            ? 'text-emerald-800'
                            : diff < 0
                            ? 'text-red-800'
                            : 'text-slate-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {hasPlayed && diff !== null ? (diff > 0 ? `+${diff}` : diff) : '-'}
                    </span>
                  </div>
                </div>

                {hasPlayed && (
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedPlayerId(isExpanded ? null : p.id)}
                    className="mt-3 min-h-[44px] w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 border border-slate-300 transition-colors"
                  >
                    <span>{isExpanded ? 'Masquer les parties' : `Voir les ${p.games.length} partie(s)`}</span>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                )}

                {isExpanded && hasPlayed && (
                  <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
                    {p.games.map((g, idx) => {
                      const isWin = g.score === 1;
                      const isDraw = g.score === 0.5;
                      return (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl bg-[#FAF8F5] border border-slate-200 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{g.opponentName}</div>
                            <div className="text-slate-700 font-mono mt-0.5">
                              R{g.round} • Div {g.division} • Éch. {g.board} ({g.color === 'white' ? 'Blancs' : 'Noirs'})
                            </div>
                          </div>
                          <span
                            className={`px-2 py-1 rounded-lg font-mono font-bold border shrink-0 ${
                              isWin
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                                : isDraw
                                ? 'bg-amber-100 text-amber-900 border-amber-300'
                                : 'bg-red-50 text-red-900 border-red-300'
                            }`}
                          >
                            {g.resultString || (isWin ? '1-0' : isDraw ? '½-½' : '0-1')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* DESKTOP VIEW: Structured High-Contrast Table */}
      <div className="hidden md:block overflow-hidden bg-white border border-slate-300/80 rounded-2xl shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-900">
            <thead className="bg-slate-100 text-xs uppercase font-bold tracking-wide text-slate-700 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5 border-r border-slate-200">Joueur / Matricule</th>
                <th className="px-3 py-3.5 text-center border-r border-slate-200">Elo FRBE</th>
                <th className="px-3 py-3.5 text-center border-r border-slate-200">Titulaire</th>
                <th className="px-3 py-3.5 text-center border-r border-slate-200">Parties</th>
                <th className="px-5 py-3.5 text-center font-bold text-slate-900 border-r border-slate-200">Score</th>
                <th className="px-3 py-3.5 text-center border-r border-slate-200">Perf. (TPR)</th>
                <th className="px-3 py-3.5 text-center border-r border-slate-200">Diff.</th>
                <th className="px-5 py-3.5">Divisions jouées</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredPlayers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-700 bg-white font-medium">
                    Aucun joueur ne correspond à votre recherche.
                  </td>
                </tr>
              ) : (
                filteredPlayers.map((p) => {
                  const hasPlayed = p.gamesPlayed > 0;
                  const isHot = hasPlayed && p.score / p.gamesPlayed >= 0.75;
                  const diff = p.diff;
                  const isHovered = hoveredPlayerId === p.id;
                  const isExpanded = expandedPlayerId === p.id;

                  return (
                    <React.Fragment key={p.id}>
                      <tr
                        className={`transition-colors h-[52px] ${
                          isExpanded
                            ? 'bg-[#FAF8F5]'
                            : isHot
                            ? 'bg-emerald-50/40 hover:bg-emerald-50/70'
                            : 'bg-white hover:bg-[#FAF8F5]'
                        }`}
                      >
                        <td
                          className="px-5 py-3 border-r border-slate-200 relative"
                          onMouseEnter={() => hasPlayed && setHoveredPlayerId(p.id)}
                          onMouseLeave={() => setHoveredPlayerId(null)}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="font-semibold text-slate-900 flex items-center gap-2">
                                {hasPlayed ? (
                                  <button
                                    type="button"
                                    onClick={() => setExpandedPlayerId(isExpanded ? null : p.id)}
                                    className="text-left font-bold text-slate-900 hover:text-emerald-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded"
                                  >
                                    {p.fullName}
                                  </button>
                                ) : (
                                  <span>{p.fullName}</span>
                                )}
                                {isHot && (
                                  <span
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-emerald-100 text-emerald-900 border border-emerald-300"
                                    title="Excellente performance (≥ 75% des points gagnés)"
                                  >
                                    <Flame className="h-3 w-3 text-emerald-800" aria-hidden="true" />
                                    <span>Top Perf</span>
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-600 font-mono mt-0.5">
                                Matr. {p.id}
                              </div>
                            </div>

                            {hasPlayed && (
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                aria-label={`Voir les matchs détaillés de ${p.fullName}`}
                                onClick={() => setExpandedPlayerId(isExpanded ? null : p.id)}
                                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200/70 transition-colors"
                                title="Voir les matchs détaillés"
                              >
                                {isExpanded ? (
                                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                                )}
                              </button>
                            )}
                          </div>

                          {/* Hover Popover */}
                          {isHovered && !isExpanded && hasPlayed && (
                            <div className="absolute left-6 top-full z-40 mt-1 w-84 rounded-xl bg-white p-4 shadow-xl border border-slate-300 pointer-events-none">
                              <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-3">
                                <div>
                                  <div className="font-bold text-sm text-slate-900">{p.fullName}</div>
                                  <div className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
                                    Matr. {p.id} • {p.rating > 0 ? `${p.rating} Elo` : 'NC'}
                                  </div>
                                </div>
                                <div className="text-right font-mono tabular-nums">
                                  <div className="text-sm font-bold text-slate-900">
                                    {p.score} / {p.gamesPlayed} pt{p.score > 1 ? 's' : ''}
                                  </div>
                                  <div className="text-xs text-slate-600 mt-0.5">TPR : {p.tpr}</div>
                                </div>
                              </div>

                              <div className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-2">
                                Adversaires affrontés ({p.games.length})
                              </div>

                              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                                {p.games.map((g, idx) => {
                                  const isWin = g.score === 1;
                                  const isDraw = g.score === 0.5;

                                  return (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between gap-2 bg-[#FAF8F5] p-2.5 text-xs rounded-xl border border-slate-200"
                                    >
                                      <div className="min-w-0">
                                        <div className="font-semibold text-slate-900 truncate max-w-[140px]">
                                          {g.opponentName}
                                        </div>
                                        <div className="text-[11px] font-mono tabular-nums text-slate-600">
                                          R{g.round} • Éch. {g.board} ({g.opponentRating || 'NC'})
                                        </div>
                                      </div>
                                      <span
                                        className={`px-2 py-0.5 text-xs font-mono tabular-nums font-bold rounded border ${
                                          isWin
                                            ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                                            : isDraw
                                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                                            : 'bg-red-50 text-red-900 border-red-300'
                                        }`}
                                      >
                                        {g.resultString || (isWin ? '1-0' : isDraw ? '½-½' : '0-1')}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-3 text-center border-r border-slate-200 font-mono tabular-nums">
                          {p.rating > 0 ? (
                            <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-300">
                              {p.rating}
                            </span>
                          ) : (
                            <span className="text-slate-600">NC</span>
                          )}
                        </td>

                        <td className="px-3 py-3 text-center border-r border-slate-200 text-xs font-mono">
                          {p.titular ? (
                            <span className="bg-emerald-900 text-white px-2 py-0.5 text-xs font-bold rounded">
                              {p.titular}
                            </span>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>

                        <td className="px-3 py-3 text-center border-r border-slate-200 font-mono tabular-nums text-slate-800 font-semibold">
                          {p.gamesPlayed}
                        </td>

                        <td className="px-5 py-3 text-center font-bold text-slate-900 border-r border-slate-200 font-mono tabular-nums">
                          {isHot ? (
                            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-900 border border-emerald-300 px-2.5 py-0.5 rounded-md font-bold text-xs">
                              {p.score} / {p.gamesPlayed}
                            </span>
                          ) : (
                            <>
                              {p.score} <span className="text-slate-600 font-normal">/ {p.gamesPlayed}</span>
                            </>
                          )}
                        </td>

                        <td className="px-3 py-3 text-center border-r border-slate-200 font-mono tabular-nums">
                          {hasPlayed ? (
                            <span className="font-bold text-slate-900">{p.tpr}</span>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>

                        <td className="px-3 py-3 text-center border-r border-slate-200 font-mono tabular-nums">
                          {hasPlayed && diff !== null ? (
                            <span
                              className={`inline-flex items-center gap-0.5 font-bold px-2 py-0.5 rounded text-xs ${
                                diff > 0
                                  ? 'bg-emerald-50 text-emerald-900'
                                  : diff < 0
                                  ? 'bg-red-50 text-red-900'
                                  : 'text-slate-700'
                              }`}
                            >
                              {diff > 0 ? (
                                <TrendingUp className="h-3 w-3" aria-hidden="true" />
                              ) : diff < 0 ? (
                                <TrendingDown className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <Minus className="h-3 w-3" aria-hidden="true" />
                              )}
                              {diff > 0 ? `+${diff}` : diff}
                            </span>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>

                        <td className="px-5 py-3 bg-[#FAF8F5]">
                          <div className="flex flex-wrap gap-1.5 font-mono tabular-nums text-xs">
                            {Object.entries(p.divisionsPlayed).map(([divKey, count]) => (
                              <span
                                key={divKey}
                                className="bg-white border border-slate-300 px-2 py-0.5 font-bold text-slate-800 rounded"
                              >
                                D{divKey} ({count})
                              </span>
                            ))}
                            {Object.keys(p.divisionsPlayed).length === 0 && (
                              <span className="text-xs text-slate-600">-</span>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Sub-row */}
                      {isExpanded && hasPlayed && (
                        <tr className="bg-white border-b border-slate-200">
                          <td colSpan={8} className="p-5 bg-[#FAF8F5]">
                            <div className="border border-slate-300 bg-white p-5 rounded-xl shadow-xs">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-slate-200 gap-4">
                                <div>
                                  <h4 className="text-base font-bold text-slate-900">
                                    Adversaires affrontés par {p.fullName} ({p.games.length} rencontre{p.games.length > 1 ? 's' : ''})
                                  </h4>
                                  <p className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                                    Matricule {p.id} • Elo officiel FRBE : {p.rating || 'NC'}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 font-mono tabular-nums">
                                  <span className="bg-emerald-900 text-white px-3 py-1.5 text-xs font-bold rounded-lg">
                                    Score : {p.score} / {p.gamesPlayed} pts
                                  </span>
                                  <span className="bg-[#FAF8F5] border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-900 rounded-lg">
                                    TPR : {p.tpr} Elo
                                  </span>
                                </div>
                              </div>

                              <div className="overflow-x-auto border border-slate-200 bg-white rounded-xl">
                                <table className="w-full text-left text-xs text-slate-900">
                                  <thead className="bg-slate-100 text-xs uppercase font-bold text-slate-700 border-b border-slate-200">
                                    <tr>
                                      <th className="px-4 py-2.5 border-r border-slate-200">Ronde / Division</th>
                                      <th className="px-4 py-2.5 text-center border-r border-slate-200 w-16">Éch.</th>
                                      <th className="px-4 py-2.5 text-center border-r border-slate-200 w-24">Couleur</th>
                                      <th className="px-4 py-2.5 border-r border-slate-200">Adversaire</th>
                                      <th className="px-4 py-2.5 text-center border-r border-slate-200 w-28">Elo Adv.</th>
                                      <th className="px-4 py-2.5 text-center">Résultat</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                                    {p.games.map((g, idx) => {
                                      const isWin = g.score === 1;
                                      const isDraw = g.score === 0.5;

                                      return (
                                        <tr key={idx} className="hover:bg-[#FAF8F5] transition-colors h-[40px]">
                                          <td className="px-4 py-2 font-medium text-slate-900 border-r border-slate-200">
                                            Ronde {g.round} • Div {g.division} ({g.isHome ? 'Dom.' : 'Ext.'})
                                          </td>
                                          <td className="px-4 py-2 text-center font-bold text-slate-900 border-r border-slate-200">
                                            {g.board}
                                          </td>
                                          <td className="px-4 py-2 text-center border-r border-slate-200">
                                            <span className="inline-flex items-center justify-center gap-1.5 font-bold text-slate-900 text-xs">
                                              <span
                                                className={`h-3 w-3 rounded-xs border ${
                                                  g.color === 'white'
                                                    ? 'bg-white border-slate-800'
                                                    : 'bg-slate-900 border-slate-900'
                                                }`}
                                                aria-hidden="true"
                                              />
                                              <span>{g.color === 'white' ? 'Blancs' : 'Noirs'}</span>
                                            </span>
                                          </td>
                                          <td className="px-4 py-2 font-bold font-sans text-slate-900 border-r border-slate-200">
                                            {g.opponentName}
                                          </td>
                                          <td className="px-4 py-2 text-center text-slate-700 border-r border-slate-200">
                                            {g.opponentRating > 0 ? (
                                              <span className="font-bold text-slate-900">{g.opponentRating}</span>
                                            ) : (
                                              <span>NC</span>
                                            )}
                                          </td>
                                          <td className="px-4 py-2 text-center">
                                            <span
                                              className={`inline-block px-2 py-0.5 text-xs font-bold rounded border ${
                                                isWin
                                                  ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                                                  : isDraw
                                                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                                                  : 'bg-red-50 text-red-900 border-red-300'
                                              }`}
                                            >
                                              {g.resultString || (isWin ? '1-0' : isDraw ? '½-½' : '0-1')}
                                            </span>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
