'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Player from './Player';
import Logo from './Logo';
import Card from './Card';
import {
  addRecent,
  getFastMode,
  getFavs,
  href,
  isBrokenChannel,
  isNigerianChannel,
  isPremiumChannel,
  isRecentlyWorking,
  markBroken,
  markWorking,
  saveProgress,
  toggleFav,
} from '../lib/store';

const offline = new Set();

export default function Watch({ id, src, name, logo, cat, sub, cc = '', premium = false }) {
  const router = useRouter();
  const playerRef = useRef(null);
  const relRef = useRef([]);

  const [rel, setRel] = useState([]);
  const [fav, setFav] = useState(false);
  const [toast, setToast] = useState('');
  const [fastMode, setFastMode] = useState(false);
  const [sleepMin, setSleepMin] = useState(0);
  const [sleepLeft, setSleepLeft] = useState(0);
  const [epg, setEpg] = useState(null);
  const [reported, setReported] = useState(false);
  const [adConsent, setAdConsent] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 3500);
  };

  useEffect(() => {
    addRecent({ id, name, logo, cat, sub });
    setFav(getFavs().some((x) => x.id === id));
    setFastMode(getFastMode());
    saveProgress(id, 20);

    // Increment watch progress bar slowly while watching
    let pct = 20;
    const iv = setInterval(() => {
      pct = Math.min(95, pct + 8);
      saveProgress(id, pct);
    }, 15000);
    return () => clearInterval(iv);
  }, [id, name, logo, cat, sub]);

  useEffect(() => {
    setReported(isBrokenChannel(id));
    try {
      setAdConsent(localStorage.getItem('shackurah_cookie_consent') === 'accepted');
    } catch {}
    const onAccept = () => setAdConsent(true);
    window.addEventListener('cookie-consent-accepted', onAccept);
    fetch(`/api/epg?${new URLSearchParams({ name, cat })}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setEpg(d))
      .catch(() => {});
    return () => window.removeEventListener('cookie-consent-accepted', onAccept);
  }, [id, name, cat]);

  useEffect(() => {
    if (!sleepMin) {
      setSleepLeft(0);
      return;
    }
    setSleepLeft(sleepMin * 60);
    const iv = setInterval(() => {
      setSleepLeft((prev) => {
        if (prev <= 1) {
          clearInterval(iv);
          setSleepMin(0);
          playerRef.current?.pauseStream();
          showToast('Sleep timer finished — playback paused.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [sleepMin]);

  useEffect(() => {
    fetch(`/api/channels?cat=${cat}`)
      .then((r) => r.json())
      .then((d) => setRel(Array.isArray(d.channels) ? d.channels : []))
      .catch(() => {});
  }, [cat]);

  const upNext = useMemo(() => {
    const candidates = rel.filter((c) => c.id !== id && !offline.has(c.id) && !isBrokenChannel(c.id));
    if (fastMode) {
      const workingFirst = [
        ...candidates.filter((c) => isRecentlyWorking(c.id)),
        ...candidates.filter((c) => !isRecentlyWorking(c.id)),
      ];
      return workingFirst.slice(0, 10);
    }
    return candidates.slice(0, 10);
  }, [rel, id, fastMode]);

  relRef.current = upNext;

  const isPrem = premium || isPremiumChannel({ name });

  const skip = () => {
    offline.add(id);
    if (isPrem) {
      showToast('This one na Premium, e no dey play free. Try Next >');
    } else {
      showToast('This channel is offline, playing next...');
    }
    const next = relRef.current.find((c) => !isPremiumChannel(c)) || relRef.current[0];
    if (next) {
      setTimeout(() => router.replace(href(next)), 1200);
    }
  };

  const handlePlaying = () => {
    markWorking(id);
  };

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${name} — Shackurah TV`, url });
        return;
      } catch (e) {
        if (e?.name === 'AbortError') return;
      }
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        showToast('Channel link copied!');
        return;
      }
    } catch {}
    try {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Channel link copied!');
    } catch {
      showToast('Could not copy link.');
    }
  };

  const handleWhatsAppShare = () => {
    const url = typeof window !== 'undefined' ? window.location.href : 'https://www.shackurahtv.name.ng';
    const text = `Watch ${name} live free on Shackurah TV: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleReportBroken = () => {
    markBroken(id, name);
    offline.add(id);
    setReported(true);
    showToast('Thanks, this channel will be removed for you. For DMCA, go to DMCA page.');
    const next = relRef.current.find((c) => !isPremiumChannel(c) && !isBrokenChannel(c.id)) || relRef.current[0];
    if (next) {
      setTimeout(() => router.replace(href(next)), 1600);
    }
  };

  const isNg = isNigerianChannel({ id, name, cat, sub });
  const sleepMinsLeft = Math.floor(sleepLeft / 60);
  const sleepSecsLeft = String(sleepLeft % 60).padStart(2, '0');

  return (
    <main className="min-h-screen bg-ink pb-12 text-white">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-accent/60 bg-panel/95 px-5 py-2.5 text-sm font-medium text-white shadow-2xl backdrop-blur">
          {toast}
        </div>
      )}

      {/* Top Full-Width Player Section */}
      <div className="w-full md:px-6 md:pt-4">
        <Player
          ref={playerRef}
          key={id}
          src={src}
          poster={logo}
          name={name}
          onOffline={skip}
          onPlaying={handlePlaying}
          onRecordError={showToast}
        />
      </div>

      {/* Channel Info + Action Buttons */}
      <div className="w-full px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="h-14 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-panel">
              <Logo src={logo} name={name} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="line-clamp-2 text-lg font-bold text-white sm:text-xl">{name}</h1>
                {isNg && (
                  <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-bold text-white">
                    🇳🇬 Nigeria
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs capitalize text-white/60">
                {cat} {sub ? `• ${sub}` : ''} • Shackurah TV
              </p>
              {epg && (
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/80">
                  <span className="inline-flex items-center gap-1 rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">
                    ● Now Playing
                  </span>
                  <span className="font-medium">{epg.program}</span>
                  <span className="text-white/50">({epg.slot})</span>
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons: Favorite ❤️, Share, Record, PiP, Sleep, Report, Fullscreen, Back */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFav(toggleFav({ id, name, logo, cat, sub }))}
              className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                fav
                  ? 'border-accent bg-accent text-white'
                  : 'border-line bg-panel text-white/85 hover:border-white/30'
              }`}
            >
              {fav ? '❤️ Favorited' : '🤍 Favorite'}
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="rounded-full border border-line bg-panel px-4 py-2 text-xs font-semibold text-white/85 transition hover:border-white/30 hover:text-white"
            >
              Share
            </button>

            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="rounded-full border border-emerald-500/40 bg-emerald-600/20 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-600/35 hover:text-white"
            >
              WhatsApp
            </button>

            <button
              type="button"
              onClick={() => playerRef.current?.toggleRecording()}
              className="rounded-full border border-line bg-panel px-4 py-2 text-xs font-semibold text-white/85 transition hover:border-accent hover:text-white"
            >
              ⏺ Record Clip
            </button>

            <button
              type="button"
              onClick={() => playerRef.current?.togglePiP()}
              className="rounded-full border border-line bg-panel px-4 py-2 text-xs font-semibold text-white/85 transition hover:border-accent hover:text-white"
            >
              📺 PiP
            </button>

            <select
              value={sleepMin}
              onChange={(e) => setSleepMin(Number(e.target.value))}
              aria-label="Sleep Timer"
              className="rounded-full border border-line bg-panel px-3.5 py-2 text-xs font-semibold text-white/85 outline-none transition hover:border-accent"
            >
              <option value={0}>⏲️ Sleep: Off</option>
              <option value={15}>⏲️ Sleep: 15m</option>
              <option value={30}>⏲️ Sleep: 30m</option>
              <option value={60}>⏲️ Sleep: 60m</option>
            </select>

            {sleepLeft > 0 && (
              <span className="rounded-full bg-accent/20 px-2.5 py-1 text-[11px] font-bold text-accent">
                ⏲️ {sleepMinsLeft}:{sleepSecsLeft}
              </span>
            )}

            <button
              type="button"
              onClick={handleReportBroken}
              disabled={reported}
              className="rounded-full border border-line bg-panel px-3.5 py-2 text-xs font-semibold text-white/85 transition hover:border-amber-400 hover:text-amber-300 disabled:opacity-50"
            >
              {reported ? '⚠️ Reported' : '⚠️ Report Broken Channel'}
            </button>

            <button
              type="button"
              onClick={() => playerRef.current?.toggleFullscreen()}
              className="rounded-full border border-line bg-panel px-4 py-2 text-xs font-semibold text-white/85 transition hover:border-white/30 hover:text-white"
            >
              Fullscreen
            </button>

            <Link
              href="/"
              className="rounded-full border border-line bg-panel px-4 py-2 text-xs font-semibold text-white/85 transition hover:border-accent hover:text-white"
            >
              ← Back
            </Link>
          </div>
        </div>

        {/* Dedicated Ad Slot Below Player Only (Consent-Gated) */}
        {adConsent && (
          <section
            id="monetag-ad-slot"
            aria-label="Sponsored"
            className="mt-4 flex min-h-[72px] items-center justify-center rounded-xl border border-line/70 bg-panel/60 px-4 py-3 text-center text-xs text-white/40"
          >
            <span>Sponsored • Shackurah TV</span>
          </section>
        )}

        {/* Up Next: 10 channels from same category */}
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-white sm:text-lg">
              Up Next <span className="ml-1 text-xs font-normal capitalize text-white/50">in {cat}</span>
            </h2>
            {fastMode && (
              <span className="rounded-full bg-accent/20 px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                ⚡ Fast Mode
              </span>
            )}
          </div>

          {upNext.length === 0 ? (
            <p className="text-sm text-white/50">Loading more channels in {cat}...</p>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {upNext.map((c) => (
                <Card key={c.id} c={c} />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
