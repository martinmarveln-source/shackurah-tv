'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Card from '../../../components/Card';
import { getFavs } from '../../../lib/store';

export default function AllChannels({ q }) {
  const [cc, setCc] = useState('');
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
    setFavIds(new Set(getFavs().map((f) => f.id)));
  }, [favOnly]);

  useEffect(() => {
    setItems([]);
    setPage(0);
    setMore(false);
  }, [q, cc]);

  useEffect(() => {
    let dead = false;
    const ctrl = new AbortController();
    setBusy(true);
    setErr('');
    const t = setTimeout(
      () => {
        fetch(`/api/channels?${new URLSearchParams({ cat: 'all', q, cc, page })}`, { signal: ctrl.signal })
          .then((r) => {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
          })
          .then((d) => {
            if (dead) return;
            setItems((p) => (page === 0 ? d.channels : [...p, ...d.channels]));
            setMeta({ total: d.total, all: d.all });
            if (d.countries) setCountries(d.countries);
            setMore((page + 1) * 60 < d.total);
            setBusy(false);
          })
          .catch((e) => {
            if (!dead && e?.name !== 'AbortError') {
              setErr('Could not load the full list. Try again in a moment.');
              setBusy(false);
            }
          });
      },
      page === 0 ? 250 : 0
    );
    return () => {
      dead = true;
      ctrl.abort();
      clearTimeout(t);
    };
  }, [q, cc, page]);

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
    if (!favOnly) return items;
    const term = q.trim().toLowerCase();
    const favList = getFavs();
    return favList.filter(
      (c) => (!cc || c.cc === cc) && (!term || c.name.toLowerCase().includes(term))
    );
  }, [favOnly, items, q, cc, favIds]);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select
          value={cc}
          onChange={(e) => setCc(e.target.value)}
          className="rounded-lg border border-line bg-panel px-3 py-2 text-sm text-white outline-none focus:border-accent"
        >
          <option value="">All countries</option>
          {countries.map(([k, name, n]) => (
            <option key={k} value={k}>
              {name} ({n})
            </option>
          ))}
        </select>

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

        <p className="text-sm text-white/60">
          {favOnly
            ? `${visibleItems.length} favorite channels`
            : meta.all
              ? `${meta.total} of ${meta.all} channels`
              : 'Loading all channels...'}
        </p>
      </div>

      {err && <p className="rounded-lg bg-panel p-4 text-sm text-red-300">{err}</p>}

      {visibleItems.length === 0 && !busy ? (
        <div className="rounded-xl border border-line bg-panel p-8 text-center text-sm text-white/60">
          {favOnly ? 'No favorite channels match your filter.' : 'No channels found.'}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
          {visibleItems.map((c) => (
            <Card key={c.id} c={c} />
          ))}
        </div>
      )}

      {busy && !favOnly && (
        <div className="mx-auto my-10 h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-accent" />
      )}
      <div ref={sentinel} className="h-10" />
    </>
  );
}
