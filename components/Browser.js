'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Card, { SkeletonCard } from './Card';
import Logo from './Logo';
import AllChannels from '../app/api/channels/AllChannels';
import {
  getFastMode,
  getFavs,
  getProgressMap,
  getRecent,
  getReportedSet,
  href,
  isNigerianChannel,
  isPremiumChannel,
  isRecentlyWorking,
  markWorking,
  removeFav,
  setFastModeStorage,
} from '../lib/store';

const TABS = [
  ['home', 'Home'],
  ['news', 'News'],
  ['sports', 'Sports'],
  ['series', 'Series'],
  ['movies', 'Movies'],
  ['kids', 'Kids'],
  ['nigerian', 'Nigerian'],
  ['all', 'All Channels'],
];

const BOTTOM_NAV = [
  ['home', 'Home'],
  ['news', 'News'],
  ['sports', 'Sports'],
  ['movies', 'Movies'],
  ['favorites', 'Favorites'],
];

const SEARCH_GROUPS = [
  ['news', 'News'],
  ['sports', 'Sports'],
  ['series', 'Series'],
  ['movies', 'Movies'],
  ['kids', 'Kids'],
  ['nigerian', 'Nigerian'],
  ['all', 'All Channels'],
];

export default function Browser() {
  const [tab, setTab] = useState('home');
  const [data, setData] = useState({});
  const [counts, setCounts] = useState({});
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(30);
  const [fav, setFav] = useState([]);
  const [recent, setRecent] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [err, setErr] = useState('');
  const [sub, setSub] = useState('All');
  const [heroIdx, setHeroIdx] = useState(0);
  const [fastMode, setFastMode] = useState(true);
  const [workingVersion, setWorkingVersion] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isIos, setIsIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [showIosTip, setShowIosTip] = useState(false);

  const sentinel = useRef(null);
  const searchInput = useRef(null);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
    setInstalled(standalone);
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
    setIsIos(ios);
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    const updateNet = () => setIsOffline(!navigator.onLine);
    updateNet();
    window.addEventListener('online', updateNet);
    window.addEventListener('offline', updateNet);
    try {
      const cached = localStorage.getItem('stv_offline_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.data) setData((p) => ({ ...parsed.data, ...p }));
        if (parsed?.counts) setCounts((p) => ({ ...parsed.counts, ...p }));
      }
    } catch {}
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', updateNet);
      window.removeEventListener('offline', updateNet);
    };
  }, []);

  const handleInstall = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const res = await installPrompt.userChoice.catch(() => null);
      if (res?.outcome === 'accepted') setInstallPrompt(null);
      return;
    }
    if (isIos) {
      setShowIosTip(true);
    }
  };

  useEffect(() => {
    setFav(getFavs());
    setRecent(getRecent());
    setProgressMap(getProgressMap());
    setFastMode(getFastMode());
  }, [tab]);

  useEffect(() => {
    setShown(30);
  }, [tab, q, sub]);

  // Lazy load active tab
  useEffect(() => {
    if (tab === 'favorites' || tab === 'search' || tab === 'all' || data[tab]) return;
    setErr('');
    fetch(`/api/channels?cat=${tab}`)
      .then((r) => r.json())
      .then((d) => {
        setData((p) => {
          const next = { ...p, [tab]: d.channels };
          try {
            localStorage.setItem('stv_offline_cache', JSON.stringify({ data: next, counts: { ...counts, ...d.counts } }));
          } catch {}
          return next;
        });
        setCounts((p) => ({ ...p, ...d.counts }));
      })
      .catch(() => setErr('Could not load channels. Check your network and tap the tab again.'));
  }, [tab, data]);

  // Preload core searchable categories when opening Search page
  useEffect(() => {
    if (tab !== 'search') return;
    ['news', 'sports', 'series', 'movies'].forEach((cat) => {
      if (data[cat]) return;
      fetch(`/api/channels?cat=${cat}`)
        .then((r) => r.json())
        .then((d) => {
          setData((p) => ({ ...p, [cat]: d.channels }));
          setCounts((p) => ({ ...p, ...d.counts }));
        })
        .catch(() => {});
    });
    setTimeout(() => searchInput.current?.focus(), 60);
  }, [tab, data]);

  // Build Hero slides: BBC News, Channels TV, and a top Series channel
  const heroSlides = useMemo(() => {
    const homeNews = data.home?.news || data.news || [];
    const homeSeries = data.home?.series || data.series || [];
    const bbc = homeNews.find((c) => /\bbbc\b/i.test(c.name)) || homeNews[0];
    const channelsTv = homeNews.find((c) => /channels/i.test(c.name)) || homeNews[1];
    const topSeries = homeSeries[0];
    return [bbc, channelsTv, topSeries].filter(Boolean);
  }, [data]);

  // Auto-rotate Hero every 8 seconds
  useEffect(() => {
    if (tab !== 'home' || heroSlides.length <= 1) return;
    const id = setInterval(() => {
      setHeroIdx((i) => (i + 1) % heroSlides.length);
    }, 8000);
    return () => clearInterval(id);
  }, [tab, heroSlides.length]);

  const toggleFastMode = () => {
    const next = !fastMode;
    setFastMode(next);
    setFastModeStorage(next);
    if (next) {
      // Probe first few visible channels in background so Fast Mode has immediate verified results
      const pool = (tab === 'home' ? Object.values(data.home || {}).flat() : data[tab] || []).slice(0, 12);
      pool.forEach((c) => {
        if (isRecentlyWorking(c.id, 5000)) return;
        try {
          const decoded = atob(c.id.replace(/-/g, '+').replace(/_/g, '/'));
          if (!decoded.startsWith('https://')) return;
          fetch(decoded, { method: 'HEAD', mode: 'no-cors', signal: AbortSignal.timeout(5000) })
            .then(() => {
              markWorking(c.id);
              setWorkingVersion((v) => v + 1);
            })
            .catch(() => {});
        } catch {}
      });
    }
  };

  const list = useMemo(() => {
    if (tab === 'favorites') return fav;
    if (tab === 'home') return Object.values(data.home || {}).flat();
    return data[tab] || [];
  }, [tab, fav, data]);

  const subs = useMemo(() => {
    const m = {};
    if (tab !== 'home' && tab !== 'favorites' && tab !== 'search') {
      list.forEach((c) => {
        if (c.sub) m[c.sub] = (m[c.sub] || 0) + 1;
      });
    }
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [list, tab]);

  const filtered = useMemo(() => {
    const reported = getReportedSet();
    return list.filter((c) => {
      if (reported.has(c.id)) return false;
      if (sub !== 'All' && c.sub !== sub) return false;
      if (q && !c.name.toLowerCase().includes(q.toLowerCase())) return false;
      if (fastMode && workingVersion >= 0 && !isRecentlyWorking(c.id, 5000)) return true;
      return true;
    });
  }, [list, q, sub, fastMode, workingVersion]);

  // Search results grouped by News, Sports, Series, Movies (and Kids/Nigerian)
  const searchGroups = useMemo(() => {
    if (tab !== 'search') return [];
    const term = q.trim().toLowerCase();
    return SEARCH_GROUPS.map(([k, label]) => {
      const pool = data[k] || data.home?.[k] || [];
      const matches = term ? pool.filter((c) => c.name.toLowerCase().includes(term)) : pool.slice(0, 12);
      return { key: k, label, items: matches };
    }).filter((g) => g.items.length > 0);
  }, [tab, q, data]);

  // Infinite scroll: 30 at a time
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (e) => {
        if (e[0].isIntersecting) setShown((s) => s + 30);
      },
      { rootMargin: '400px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [tab, q, filtered.length]);

  const go = (t) => {
    setTab(t);
    setDrawerOpen(false);
    if (t !== 'search') setQ('');
    setSub('All');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRemoveFav = (id) => {
    setFav(removeFav(id));
  };

  const loading = tab !== 'favorites' && tab !== 'search' && tab !== 'all' && !data[tab] && !err;
  const activeHero = heroSlides[heroIdx % Math.max(heroSlides.length, 1)];
  const latestWatched = recent[0];
  const latestProgress = latestWatched ? progressMap[latestWatched.id]?.percent || 35 : 0;

  return (
    <div className="min-h-screen w-full bg-ink pb-24 text-white md:pb-10">
      {/* Standout Slide-Out Side Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-line bg-gradient-to-b from-[#161b26] via-ink to-ink p-5 shadow-2xl">
            <div className="mb-6 flex items-center justify-between border-b border-line pb-4">
              <div className="flex items-center gap-2">
                <span className="rounded bg-accent px-2 py-0.5 text-sm font-black tracking-wider text-white shadow shadow-accent/40">
                  S
                </span>
                <span className="text-lg font-extrabold tracking-tight text-white">
                  Shackurah <span className="text-accent">TV</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-sm text-white hover:bg-accent"
              >
                ✕
              </button>
            </div>

            <div className="no-sb flex-1 space-y-6 overflow-y-auto pr-1">
              <div>
                <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-white/40">Browse TV</p>
                <div className="space-y-1">
                  {TABS.map(([k, l]) => (
                    <button
                      key={k}
                      onClick={() => go(k)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        tab === k
                          ? 'border-l-4 border-accent bg-accent/15 text-white'
                          : 'text-white/75 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span>
                        {k === 'nigerian' ? '🇳🇬 ' : k === 'all' ? '🌐 ' : ''}
                        {l}
                      </span>
                      {counts[k] != null && k !== 'home' && (
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/70">
                          {counts[k]}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-white/40">Library</p>
                <div className="space-y-1">
                  <button
                    onClick={() => go('search')}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                      tab === 'search'
                        ? 'border-l-4 border-accent bg-accent/15 text-white'
                        : 'text-white/75 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span>🔍 Search</span>
                  </button>
                  <button
                    onClick={() => go('favorites')}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                      tab === 'favorites'
                        ? 'border-l-4 border-accent bg-accent/15 text-white'
                        : 'text-white/75 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span>❤️ Favorites</span>
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-white">
                      {fav.length}
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-white/40">Controls</p>
                <button
                  type="button"
                  onClick={toggleFastMode}
                  className="flex w-full items-center justify-between rounded-xl border border-line bg-panel px-3 py-2.5 text-sm font-semibold text-white"
                >
                  <span>⚡ Fast Mode</span>
                  <span className={`text-xs font-bold ${fastMode ? 'text-accent' : 'text-white/40'}`}>
                    {fastMode ? 'ON' : 'OFF'}
                  </span>
                </button>
                <div className="mt-2 flex items-center justify-between rounded-xl border border-line bg-panel/60 px-3 py-2 text-xs">
                  <span className="text-white/70">Network Status</span>
                  <span className={`font-bold ${isOffline ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {isOffline ? '● Offline' : '● Online'}
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-white/40">
                  Community
                </p>
                <div className="space-y-1.5 text-xs">
                  <a
                    href="https://www.facebook.com/shackurah/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-line bg-panel/60 px-3 py-2 font-medium text-white/85 transition hover:border-accent hover:text-white"
                  >
                    <span>📘 Follow Shackurah on Facebook</span>
                    <span className="text-white/40">↗</span>
                  </a>
                  <a
                    href="https://www.youtube.com/@shackurah"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-line bg-panel/60 px-3 py-2 font-medium text-white/85 transition hover:border-accent hover:text-white"
                  >
                    <span>▶️ Subscribe on YouTube</span>
                    <span className="text-white/40">↗</span>
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Top Netflix-style Header */}
      <header className="sticky top-0 z-30 border-b border-line/80 bg-ink/95 backdrop-blur-md">
        <div className="flex w-full items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open side menu"
              className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-panel text-white/90 transition hover:border-accent hover:text-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
              </svg>
            </button>
            <button onClick={() => go('home')} className="flex items-center gap-2 text-left">
              <span className="rounded bg-accent px-2 py-0.5 text-sm font-black tracking-wider text-white">S</span>
              <span className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                Shackurah <span className="text-accent">TV</span>
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {!installed && (installPrompt || isIos) && (
              <button
                type="button"
                onClick={handleInstall}
                className="flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-white shadow transition hover:bg-red-600"
              >
                <span>📲</span>
                <span>Install</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleFastMode}
              title="Fast Mode: prioritize & auto-skip to channels verified working in last 5s"
              className={`flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition ${
                fastMode
                  ? 'border-accent bg-accent/20 text-white'
                  : 'border-line bg-panel text-white/70 hover:text-white'
              }`}
            >
              <span>⚡</span>
              <span className="hidden sm:inline">Fast Mode</span>
              <span className={`text-[10px] ${fastMode ? 'text-accent' : 'text-white/40'}`}>
                {fastMode ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => go('search')}
              aria-label="Search channels"
              className={`grid h-9 w-9 place-items-center rounded-full border transition ${
                tab === 'search'
                  ? 'border-accent bg-accent text-white'
                  : 'border-line bg-panel text-white/80 hover:border-white/30 hover:text-white'
              }`}
            >
              <SearchIcon />
            </button>

            <button
              type="button"
              onClick={() => go('favorites')}
              aria-label="Favorites"
              className={`relative grid h-9 w-9 place-items-center rounded-full border transition ${
                tab === 'favorites'
                  ? 'border-accent bg-accent text-white'
                  : 'border-line bg-panel text-white/80 hover:border-white/30 hover:text-white'
              }`}
            >
              <HeartIcon filled={tab === 'favorites'} />
              {fav.length > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 min-w-[1rem] place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                  {fav.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <nav className="no-sb flex w-full gap-2 overflow-x-auto px-4 pb-3 sm:px-6 lg:px-8">
          {TABS.map(([k, l]) => (
            <button
              key={k}
              onClick={() => go(k)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                tab === k
                  ? 'bg-accent font-semibold text-white shadow-sm'
                  : 'bg-panel text-white/75 hover:bg-panel/80 hover:text-white'
              }`}
            >
              {k === 'nigerian' ? '🇳🇬 ' : ''}
              {l}
              {counts[k] != null && k !== 'home' ? ` ${counts[k]}` : ''}
            </button>
          ))}
        </nav>
      </header>

      <main className="w-full px-4 pt-4 sm:px-6 lg:px-8">
        {showIosTip && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-accent/50 bg-panel p-3.5 text-xs text-white shadow-lg sm:text-sm">
            <span>
              📲 To install <strong>Shackurah TV</strong> on iPhone/iPad: tap the <strong>Share</strong> button in Safari, then tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
            </span>
            <button
              type="button"
              onClick={() => setShowIosTip(false)}
              className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-white hover:bg-accent"
            >
              Got it
            </button>
          </div>
        )}
        {isOffline && (
          <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-200 sm:text-sm">
            Offline Mode — Browsing cached channels &amp; favorites. Live TV video streams require an internet connection.
          </div>
        )}
        {err && (
          <div className="mb-4 rounded-xl border border-accent/40 bg-accent/10 p-4 text-sm text-red-200">{err}</div>
        )}

        {/* Skeleton Loading State */}
        {loading && (
          <div className="space-y-6">
            {tab === 'home' && <div className="h-64 w-full animate-pulse rounded-2xl bg-panel sm:h-80" />}
            {[1, 2, 3].map((row) => (
              <div key={row}>
                <div className="mb-3 h-5 w-36 animate-pulse rounded bg-panel" />
                <div className="flex gap-3 overflow-hidden">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <SkeletonCard key={n} row />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* HOME VIEW */}
        {tab === 'home' && !loading && data.home && (
          <>
            {/* BIG HERO BANNER */}
            {activeHero && (
              <section className="relative mb-6 overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-[#1b1f2c] via-panel to-ink p-5 shadow-2xl sm:p-8">
                <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent/15 blur-3xl" />

                <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4 sm:gap-6">
                    <div className="h-24 w-36 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black/40 p-2 shadow-lg sm:h-32 sm:w-48">
                      <Logo src={activeHero.logo} name={activeHero.name} />
                    </div>

                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                          #1 Trending Live
                        </span>
                        <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-medium capitalize text-white/90">
                          {activeHero.cat}
                        </span>
                        {isNigerianChannel(activeHero) && (
                          <span className="rounded bg-accent/90 px-2 py-0.5 text-[11px] font-bold text-white">
                            🇳🇬 Nigeria
                          </span>
                        )}
                      </div>

                      <h2 className="line-clamp-2 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                        {activeHero.name}
                      </h2>
                      <p className="mt-1 text-xs text-white/60 sm:text-sm">
                        Streaming live now on Shackurah TV
                      </p>

                      <div className="mt-4 flex items-center gap-3">
                        <Link
                          href={href(activeHero)}
                          className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-accent/30 transition hover:bg-red-600 active:scale-95"
                        >
                          <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                          PLAY
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Hero Rotation Dots */}
                {heroSlides.length > 1 && (
                  <div className="mt-5 flex items-center gap-2">
                    {heroSlides.map((s, i) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setHeroIdx(i)}
                        aria-label={`Show hero ${s.name}`}
                        className={`h-1.5 rounded-full transition-all ${
                          i === heroIdx % heroSlides.length ? 'w-7 bg-accent' : 'w-2 bg-white/30 hover:bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* CONTINUE WATCHING BAR */}
            {latestWatched && (
              <section className="mb-6 rounded-xl border border-line bg-panel/90 p-3.5 shadow-md">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-accent">Continue Watching</span>
                  <span className="text-xs text-white/50">{latestProgress}% watched</span>
                </div>
                <Link href={href(latestWatched)} className="flex items-center gap-3">
                  <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-line bg-black/50">
                    <Logo src={latestWatched.logo} name={latestWatched.name} />
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                      <div className="h-full bg-accent" style={{ width: `${latestProgress}%` }} />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-semibold text-white">{latestWatched.name}</p>
                    <p className="text-xs capitalize text-white/60">{latestWatched.cat}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-accent px-4 py-1.5 text-xs font-bold text-white">
                    Resume
                  </span>
                </Link>
              </section>
            )}

            {/* RECENTLY WATCHED ROW */}
            {recent.length > 0 && (
              <Row title="Recently Watched" items={recent} progressMap={progressMap} />
            )}

            {/* CATEGORY ROWS */}
            {TABS.slice(1).map(([k, l]) =>
              data.home[k]?.length > 0 ? (
                <Row
                  key={k}
                  title={k === 'nigerian' ? '🇳🇬 Nigerian' : l}
                  count={counts[k]}
                  items={data.home[k]}
                  progressMap={progressMap}
                  onMore={() => go(k)}
                />
              ) : null
            )}
          </>
        )}

        {/* SEARCH PAGE VIEW */}
        {tab === 'search' && (
          <section>
            <div className="mb-5">
              <div className="relative">
                <input
                  ref={searchInput}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search News, Sports, Series, Movies..."
                  className="w-full rounded-xl border border-line bg-panel px-4 py-3 pl-11 text-sm text-white placeholder-white/40 outline-none focus:border-accent"
                />
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/50">
                  <SearchIcon />
                </span>
                {q && (
                  <button
                    type="button"
                    onClick={() => setQ('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/80 hover:bg-white/20"
                  >
                    Clear
                  </button>
                )}
              </div>
              <p className="mt-2 text-xs text-white/50">
                Searching loaded categories instantly (News, Sports, Series, Movies).
              </p>
            </div>

            {searchGroups.length === 0 ? (
              <p className="rounded-xl border border-line bg-panel p-6 text-center text-sm text-white/60">
                No matching channels found for &ldquo;{q}&rdquo;.
              </p>
            ) : (
              <div className="space-y-7">
                {searchGroups.map((g) => (
                  <div key={g.key}>
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="text-lg font-bold text-white">
                        {g.label}{' '}
                        <span className="ml-1 text-sm font-normal text-white/50">{g.items.length}</span>
                      </h2>
                      <button onClick={() => go(g.key)} className="text-xs font-semibold text-accent">
                        View all &gt;
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                      {g.items.slice(0, 15).map((c) => (
                        <Card key={c.id} c={c} progress={progressMap[c.id]?.percent} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ALL CHANNELS LAZY VIEW */}
        {tab === 'all' && (
          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-white">All Channels</h2>
            </div>
            <AllChannels
              q={q}
              fastMode={fastMode}
              onToggleFast={toggleFastMode}
              onCount={(n) => setCounts((p) => (p.all === n ? p : { ...p, all: n }))}
            />
          </section>
        )}

        {/* CATEGORY / FAVORITES / NIGERIAN GRID VIEW */}
        {tab !== 'home' && tab !== 'search' && tab !== 'all' && !loading && (
          <section>
            {subs.length > 1 && (
              <div className="no-sb mb-4 flex gap-2 overflow-x-auto pb-1">
                {[['All', list.length], ...subs].map(([s, n]) => (
                  <button
                    key={s}
                    onClick={() => setSub(s)}
                    className={`shrink-0 rounded-full border px-3.5 py-1 text-xs font-medium transition ${
                      sub === s
                        ? 'border-accent bg-accent text-white'
                        : 'border-line bg-panel text-white/70 hover:text-white'
                    }`}
                  >
                    {s} {n}
                  </button>
                ))}
              </div>
            )}

            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold capitalize text-white">
                {tab === 'nigerian' ? '🇳🇬 Nigerian Channels' : tab === 'favorites' ? 'My Favorites' : tab}{' '}
                <span className="ml-1 text-sm font-normal text-white/50">{filtered.length}</span>
              </h2>
              {tab !== 'favorites' && (
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={`Filter ${tab}...`}
                  className="w-40 rounded-lg border border-line bg-panel px-3 py-1.5 text-xs text-white placeholder-white/40 outline-none focus:border-accent sm:w-56"
                />
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-xl border border-line bg-panel p-8 text-center text-sm text-white/60">
                {tab === 'favorites'
                  ? 'No favorites yet. Open any channel and tap Favorite ❤️ to save it here.'
                  : 'No channels found.'}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
                {filtered.slice(0, shown).map((c) => (
                  <Card
                    key={c.id}
                    c={c}
                    progress={progressMap[c.id]?.percent}
                    onRemove={tab === 'favorites' ? handleRemoveFav : undefined}
                  />
                ))}
              </div>
            )}

            <div ref={sentinel} className="h-12" />
          </section>
        )}
      </main>

      {/* YouTube-style Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-ink/95 backdrop-blur-md md:hidden">
        {BOTTOM_NAV.map(([k, l]) => {
          const active = tab === k;
          return (
            <button
              key={k}
              onClick={() => go(k)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] transition ${
                active ? 'font-bold text-accent' : 'text-white/60 hover:text-white'
              }`}
            >
              <NavIcon name={k} active={active} />
              <span>{l}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function Row({ title, items, count, onMore, progressMap }) {
  return (
    <section className="mb-7">
      <div className="mb-2.5 flex items-center justify-between gap-2 pr-1">
        <h2 className="text-lg font-bold text-white">
          {title}
          {count != null && <span className="ml-2 text-sm font-normal text-white/50">{count}</span>}
        </h2>
        {onMore && (
          <button
            type="button"
            onClick={onMore}
            className="shrink-0 whitespace-nowrap pl-2 text-sm font-semibold text-accent hover:underline"
          >
            See all &gt;
          </button>
        )}
      </div>

      <div className="relative">
        <div className="no-sb flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-smooth pr-8">
          {items.map((c) => (
            <Card key={c.id} c={c} row progress={progressMap?.[c.id]?.percent} />
          ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-ink to-transparent" />
      </div>
    </section>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}

function HeartIcon({ filled }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      className="h-4 w-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 21s-7-4.35-9.33-8.36C.7 9.26 2.4 5 6.4 5c2.1 0 3.74 1.07 4.6 2.44C11.86 6.07 13.5 5 15.6 5c4 0 5.7 4.26 3.73 7.64C19 16.65 12 21 12 21z"
      />
    </svg>
  );
}

function NavIcon({ name, active }) {
  const cls = 'h-5 w-5';
  if (name === 'home') {
    return (
      <svg viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" className={cls}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" />
      </svg>
    );
  }
  if (name === 'news') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={cls}>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 9h6M7 13h10M7 17h6" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === 'sports') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={cls}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3a14 14 0 0 1 0 18M3 12h18" />
      </svg>
    );
  }
  if (name === 'movies') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={cls}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m10 9 5 3-5 3V9z" fill={active ? 'currentColor' : 'none'} />
      </svg>
    );
  }
  return <HeartIcon filled={active} />;
}
