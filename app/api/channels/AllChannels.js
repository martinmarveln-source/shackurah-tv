'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Card, { SkeletonCard } from '../../../components/Card';
import { countryFlag, getFavs, getReportedSet } from '../../../lib/store';

const CATEGORIES = ['All', 'News', 'Sports', 'Movies', 'Series', 'Kids', 'Entertainment', 'Music', 'Documentary'];
const LANGUAGES = ['All Languages', 'English', 'Yoruba', 'Hausa', 'Igbo', 'Spanish', 'French'];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const PAGE_SIZE = 50;

export default function AllChannels({ q: initialQ = '', fastMode = true, onToggleFast, onCount }) {
  const [q, setQ] = useState(initialQ);
  const [cc, setCc] = useState('');
  const [category, setCategory] = useState('All');
  const [lang, setLang] = useState('All Languages');
  const [letter, setLetter] = useState('');
  const [sort, setSort] = useState('popular');
  const [favOnly, setFavOnly] = useState(false);
  const [favIds, setFavIds] = useState(new Set());
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ total: 0, all: 0 });
  const [countries, setCountries] = useState([]);
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(true);
  const [more, setMore] = useState(false);
  const [err, setErr] = useState('');
  const sentinel = useRef(null);

  useEffect(() => {
    setQ(initialQ);
  }, [initialQ]);

  useEffect(() => {
    setFavIds(new Set(getFavs().map((f) => f.id)));
  }, [favOnly]);

  useEffect(() => {
    setItems([]);
    setPage(0);
    setMore(false);
  }, [q, cc, category, lang, letter, sort, fastMode]);

  useEffect(() => {
    let dead = false;
    const ctrl = new AbortController();
    setBusy(true);
    setErr('');
    const t = setTimeout(
      () => {
        const params = new URLSearchParams({
          cat: 'all',
          q,
          cc,
          category,
          lang,
          letter,
          sort,
          fast: fastMode ? '1' : '0',
          page: String(page),
        });
        fetch(`/api/channels?${params}`, { signal: ctrl.signal })
          .then((r) => {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
          })
          .then((d) => {
            if (dead) return;
            setItems((p) => (page === 0 ? d.channels : [...p, ...d.channels]));
            setMeta({ total: d.total, all: d.all });
            if (d.all) onCount?.(d.all);
            if (d.countries) setCountries(d.countries);
            setMore((page + 1) * PAGE_SIZE < d.total);
            setBusy(false);
          })
          .catch((e) => {
            if (!dead && e?.name !== 'AbortError') {
              setErr('Could not load the full list. Try again in a moment.');
              setBusy(false);
            }
          });
      },
      page === 0 ? 150 : 0
    );
    return () => {
      dead = true;
      ctrl.abort();
      clearTimeout(t);
    };
  }, [q, cc, category, lang, letter, sort, fastMode, page]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (e) => e[0].isIntersecting && !busy && more && setPage((p) => p + 1),
      { rootMargin: '400px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [busy, more, items.length]);

  const visibleItems = useMemo(() => {
    const reported = getReportedSet();
    if (!favOnly) return items.filter((c) => !reported.has(c.id));
    const term = q.trim().toLowerCase();
    const favList = getFavs();
    return favList.filter(
      (c) => !reported.has(c.id) && (!cc || c.cc === cc) && (!term || c.name.toLowerCase().includes(term))
    );
  }, [favOnly, items, q, cc, favIds]);

  const handleLetter = (l) => {
    setLetter((cur) => (cur === l ? '' : l));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative">
      {/* Sticky Top Filters */}
      <div className="sticky top-[104px] z-20 -mx-4 mb-4 space-y-2.5 border-b border-line bg-ink/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Instant Search Box */}
          <div className="relative min-w-[200px] flex-1">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search all channels..."
              className="w-full rounded-lg border border-line bg-panel px-3 py-2 pr-14 text-sm text-white placeholder-white/40 outline-none focus:border-accent"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded bg-white/10 px-2 py-0.5 text-[11px] text-white/80 hover:bg-white/20"
              >
                Clear
              </button>
            )}
          </div>

          {/* Country Dropdown (Nigeria First) */}
          <select
            value={cc}
            onChange={(e) => setCc(e.target.value)}
            className="rounded-lg border border-line bg-panel px-3 py-2 text-sm text-white outline-none focus:border-accent"
          >
            <option value="">All countries</option>
            {countries.map(([k, name, n]) => (
              <option key={k} value={k}>
                {countryFlag(k)} {name} ({n})
              </option>
            ))}
          </select>

          {/* Sort Dropdown (Default: Popular First) */}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-lg border border-line bg-panel px-3 py-2 text-sm text-white outline-none focus:border-accent"
          >
            <option value="popular">Popular First (Nigeria/UK/USA first)</option>
            <option value="az">A-Z</option>
            <option value="za">Z-A</option>
          </select>

          {/* Fast Mode Toggle */}
          {onToggleFast && (
            <button
              type="button"
              onClick={onToggleFast}
              title="ON = show only working channels (hide offline/premium). OFF = show ALL channels."
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                fastMode
                  ? 'border-accent bg-accent/20 text-white'
                  : 'border-line bg-panel text-white/75 hover:border-white/30'
              }`}
            >
              <span>⚡ Fast Mode</span>
              <span className={`font-bold ${fastMode ? 'text-accent' : 'text-white/40'}`}>
                {fastMode ? 'ON' : 'OFF'}
              </span>
            </button>
          )}

          {/* Filter Favorites */}
          <button
            type="button"
            onClick={() => setFavOnly((v) => !v)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
              favOnly
                ? 'border-accent bg-accent text-white'
                : 'border-line bg-panel text-white/80 hover:border-white/30'
            }`}
          >
            {favOnly ? '❤️ Showing Favorites' : '🤍 Filter Favorites'}
          </button>
        </div>

        {/* Category Pills */}
        <div className="no-sb flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
                category === c
                  ? 'border-accent bg-accent text-white'
                  : 'border-line bg-panel text-white/75 hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Language Pills + Result Count */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="no-sb flex items-center gap-1.5 overflow-x-auto">
            {LANGUAGES.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                  lang === l
                    ? 'border-white bg-white text-black'
                    : 'border-line bg-panel/70 text-white/70 hover:text-white'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <p className="text-xs font-medium text-white/70">
            {favOnly
              ? `Showing ${visibleItems.length} favorite channels`
              : meta.all
                ? `Showing ${visibleItems.length.toLocaleString()} of ${(meta.total || meta.all).toLocaleString()} channels${
                    more ? ' - scroll for more' : ''
                  }${meta.total !== meta.all ? ` (${meta.all.toLocaleString()} total)` : ''}`
                : 'Loading all channels...'}
          </p>
        </div>
      </div>

      {err && <p className="mb-4 rounded-lg bg-panel p-4 text-sm text-red-300">{err}</p>}

      <div className="flex gap-3">
        {/* Main Grid */}
        <div className="min-w-0 flex-1">
          {visibleItems.length === 0 && busy ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {Array.from({ length: 12 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : visibleItems.length === 0 && !busy ? (
            <div className="rounded-xl border border-line bg-panel p-8 text-center text-sm text-white/60">
              {favOnly ? 'No favorite channels match your filter.' : 'No channels found.'}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {visibleItems.map((c) => (
                <Card key={c.id} c={c} />
              ))}
            </div>
          )}

          {busy && !favOnly && visibleItems.length > 0 && (
            <div className="mx-auto my-10 h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-accent" />
          )}
          <div ref={sentinel} className="h-10" />
        </div>

        {/* Side A-Z Jump Bar */}
        <aside
          aria-label="Jump by letter"
          className="sticky top-[230px] flex h-fit shrink-0 flex-col items-center gap-0.5 rounded-xl border border-line bg-panel/90 p-0.5 sm:p-1"
        >
          <button
            type="button"
            onClick={() => handleLetter('')}
            className={`w-5 rounded py-0.5 text-[9px] font-bold transition sm:w-6 sm:text-[10px] ${
              letter === '' ? 'bg-accent text-white' : 'text-white/60 hover:text-white'
            }`}
          >
            All
          </button>
          {LETTERS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => handleLetter(l)}
              className={`w-5 rounded py-0.5 text-[9px] font-bold transition sm:w-6 sm:text-[10px] ${
                letter === l ? 'bg-accent text-white' : 'text-white/60 hover:bg-white/10 hover:text-white'
              }`}
            >
              {l}
            </button>
          ))}
        </aside>
      </div>
    </div>
  );
}
