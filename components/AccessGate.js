'use client';
import { useEffect, useState } from 'react';

const OWNER_KEY = process.env.NEXT_PUBLIC_OWNER_KEY || 'shackurah2026';
const OWNER_STORAGE = 'stv_owner_bypass';
const COMPLETED_HISTORY_KEY = 'stv_completed_history';
const SESSION_UNLOCK_KEY = 'stv_session_unlocked';
const SESSION_TASKS_KEY = 'stv_session_tasks';
const SESSION_DONE_KEY = 'stv_session_done';

const ALL_TASKS = [
  {
    id: 'fb-loveroom',
    platform: 'Facebook Page',
    name: 'The Love Room Official',
    url: 'https://www.facebook.com/TheLoveRoomOfficial/',
    prompts: [
      'Follow the page & comment on the latest post',
      'Follow the page & drop a comment on any post',
    ],
  },
  {
    id: 'fb-futurebet',
    platform: 'Facebook Page',
    name: 'FutureBet Prediction',
    url: 'https://www.facebook.com/futurebetprediction/',
    prompts: [
      'Follow the page & comment on today’s post',
      'Follow the page & leave a comment',
    ],
  },
  {
    id: 'fb-aiexplained',
    platform: 'Facebook Page',
    name: 'AI Explained HQ',
    url: 'https://www.facebook.com/AIExplainedHQ/',
    prompts: [
      'Follow the page & comment your thoughts on a post',
      'Follow the page & leave a comment',
    ],
  },
  {
    id: 'fb-shackurah',
    platform: 'Facebook Profile',
    name: 'Shackurah',
    url: 'https://www.facebook.com/shackurah/',
    prompts: [
      'Follow profile & comment on a recent post',
      'Follow profile & say hi in the comments',
    ],
  },
  {
    id: 'yt-shackurah',
    platform: 'YouTube',
    name: '@shackurah',
    url: 'https://www.youtube.com/@shackurah',
    prompts: [
      'Subscribe & comment on the latest video',
      'Subscribe & drop a comment on any video',
    ],
  },
  {
    id: 'yt-futurebet',
    platform: 'YouTube',
    name: '@FUTUERBET',
    url: 'https://www.youtube.com/@FUTUERBET',
    prompts: [
      'Subscribe & comment on the latest video',
      'Subscribe & leave a comment on any video',
    ],
  },
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getHistory() {
  try {
    const raw = localStorage.getItem(COMPLETED_HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function addToHistory(id) {
  try {
    const prev = getHistory();
    if (!prev.includes(id)) {
      localStorage.setItem(COMPLETED_HISTORY_KEY, JSON.stringify([...prev, id]));
    }
  } catch {}
}

function buildSessionTasks(history) {
  const remaining = ALL_TASKS.filter((t) => !history.includes(t.id));
  if (remaining.length === 0) return [];
  return shuffle(remaining)
    .slice(0, 2)
    .map((t) => ({
      ...t,
      prompt: t.prompts[Math.floor(Math.random() * t.prompts.length)],
    }));
}

export default function AccessGate({ children }) {
  const [ready, setReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [doneIds, setDoneIds] = useState([]);
  const [visitedAt, setVisitedAt] = useState({});
  const [now, setNow] = useState(Date.now());
  const [showOwnerBox, setShowOwnerBox] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [ownerErr, setOwnerErr] = useState('');

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('owner') === OWNER_KEY) {
        localStorage.setItem(OWNER_STORAGE, '1');
        setUnlocked(true);
        setReady(true);
        return;
      }
      if (localStorage.getItem(OWNER_STORAGE) === '1') {
        setUnlocked(true);
        setReady(true);
        return;
      }
      if (sessionStorage.getItem(SESSION_UNLOCK_KEY) === '1') {
        setUnlocked(true);
        setReady(true);
        return;
      }

      const history = getHistory();
      const savedTasks = sessionStorage.getItem(SESSION_TASKS_KEY);
      const sessionTasks = savedTasks ? JSON.parse(savedTasks) : buildSessionTasks(history);

      // User already completed all 6 tasks in previous sessions -> auto-unlock
      if (sessionTasks.length === 0) {
        sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
        setUnlocked(true);
        setReady(true);
        return;
      }

      if (!savedTasks) {
        sessionStorage.setItem(SESSION_TASKS_KEY, JSON.stringify(sessionTasks));
      }
      const savedDone = sessionStorage.getItem(SESSION_DONE_KEY);
      setTasks(sessionTasks);
      setDoneIds(savedDone ? JSON.parse(savedDone) : []);
    } catch {
      setTasks(buildSessionTasks([]));
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (unlocked || Object.keys(visitedAt).length === 0) return;
    const iv = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(iv);
  }, [unlocked, visitedAt]);

  const handleOpenTask = (id) => {
    setVisitedAt((prev) => ({ ...prev, [id]: prev[id] || Date.now() }));
  };

  const handleConfirmTask = (id) => {
    if (doneIds.includes(id)) return;
    const next = [...doneIds, id];
    setDoneIds(next);
    addToHistory(id);
    try {
      sessionStorage.setItem(SESSION_DONE_KEY, JSON.stringify(next));
      if (next.length >= tasks.length) {
        sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
        setUnlocked(true);
      }
    } catch {}
  };

  const handleOwnerSubmit = (e) => {
    e.preventDefault();
    if (passcode.trim() === OWNER_KEY) {
      try {
        localStorage.setItem(OWNER_STORAGE, '1');
      } catch {}
      setOwnerErr('');
      setUnlocked(true);
    } else {
      setOwnerErr('Invalid owner passcode.');
    }
  };

  if (!ready) return <div className="min-h-screen bg-ink" />;
  if (unlocked) return children;

  const completedCount = doneIds.length;
  const totalCount = tasks.length;
  const pct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4 py-8 text-white">
      <div className="w-full max-w-xl rounded-2xl border border-line bg-panel p-5 shadow-2xl sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded bg-accent px-2 py-0.5 text-sm font-black tracking-wider text-white">S</span>
            <span className="text-lg font-extrabold">
              Shackurah <span className="text-accent">TV</span>
            </span>
          </div>
          <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
            {completedCount} / {totalCount} Completed
          </span>
        </div>

        <h1 className="text-xl font-bold text-white sm:text-2xl">Unlock Free Live TV Access</h1>
        <p className="mt-1.5 text-sm text-white/70">
          Complete {totalCount} quick random {totalCount === 1 ? 'task' : 'tasks'} for this session to start watching.
          Once you’ve completed all 6 pages across visits, you’ll unlock automatically.
        </p>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-ink">
          <div className="h-full bg-accent transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>

        <div className="mt-5 space-y-3">
          {tasks.map((t, idx) => {
            const isDone = doneIds.includes(t.id);
            const openedAt = visitedAt[t.id];
            const elapsed = openedAt ? Math.floor((now - openedAt) / 1000) : 0;
            const waitLeft = Math.max(0, 5 - elapsed);
            const canConfirm = Boolean(openedAt) && waitLeft === 0;

            return (
              <div
                key={t.id}
                className={`flex flex-col gap-3 rounded-xl border p-3.5 transition sm:flex-row sm:items-center sm:justify-between ${
                  isDone ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-line bg-ink/60'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-accent">#{idx + 1}</span>
                    <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/80">
                      {t.platform}
                    </span>
                    <span className="truncate text-sm font-bold text-white">{t.name}</span>
                  </div>
                  <p className="mt-1 text-xs text-white/65">{t.prompt}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {isDone ? (
                    <span className="rounded-full bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-300">
                      ✓ Done
                    </span>
                  ) : (
                    <>
                      <a
                        href={t.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleOpenTask(t.id)}
                        className="rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-600"
                      >
                        Open
                      </a>
                      <button
                        type="button"
                        disabled={!canConfirm}
                        onClick={() => handleConfirmTask(t.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          canConfirm
                            ? 'border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-500'
                            : 'cursor-not-allowed border-line bg-panel text-white/40'
                        }`}
                      >
                        {!openedAt ? 'Verify' : waitLeft > 0 ? `Wait ${waitLeft}s` : 'Confirm Done'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 border-t border-line pt-4 text-center">
          {!showOwnerBox ? (
            <button
              type="button"
              onClick={() => setShowOwnerBox(true)}
              className="text-xs text-white/45 underline hover:text-white/80"
            >
              Site Owner? Bypass Gate
            </button>
          ) : (
            <form onSubmit={handleOwnerSubmit} className="mx-auto flex max-w-xs flex-col gap-2">
              <div className="flex gap-2">
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter owner passcode"
                  className="min-w-0 flex-1 rounded-lg border border-line bg-ink px-3 py-1.5 text-xs text-white outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-white hover:bg-red-600"
                >
                  Unlock
                </button>
              </div>
              {ownerErr && <p className="text-xs text-red-400">{ownerErr}</p>}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
