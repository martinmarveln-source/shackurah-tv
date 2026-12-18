'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const CONSENT_KEY = 'shackurah_cookie_consent';

/*
 * Consent Flow:
 * 1) First visit: no 'shackurah_cookie_consent' in localStorage -> banner shows, MonetagPopunder returns null (no script in Network tab).
 * 2) Click Accept: saves 'accepted', hides banner, dispatches 'cookie-consent-accepted' -> MonetagPopunder loads tag.min.js.
 * 3) Click Decline: saves 'declined', hides banner -> MonetagPopunder stays null and NEVER loads ads.
 * 4) Refresh page: localStorage has 'accepted' or 'declined' -> banner does not show again.
 */
export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_KEY);
      if (saved !== 'accepted' && saved !== 'declined') {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }

    const onReset = () => setVisible(true);
    window.addEventListener('cookie-consent-reset', onReset);
    return () => window.removeEventListener('cookie-consent-reset', onReset);
  }, []);

  const handleAccept = () => {
    try {
      localStorage.setItem(CONSENT_KEY, 'accepted');
    } catch {}
    setVisible(false);
    window.dispatchEvent(new Event('cookie-consent-accepted'));
  };

  const handleDecline = () => {
    try {
      localStorage.setItem(CONSENT_KEY, 'declined');
    } catch {}
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-16 z-20 mx-auto max-w-4xl px-3 sm:bottom-4 sm:px-6 md:bottom-4"
    >
      <div className="rounded-2xl border border-white/15 bg-[#111827]/95 p-4 text-white shadow-2xl backdrop-blur-md sm:flex sm:items-center sm:justify-between sm:gap-5 sm:p-5">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-white sm:text-base">
            We value your privacy 🍪
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-white/75">
            Shackurah TV uses cookies and third-party ads (Monetag, Adsterra) that may store
            cookies on your device to show personalized ads and remember your favorites. By clicking
            Accept, you agree to our Privacy Policy. You can change your choice anytime.{' '}
            <Link href="/privacy" className="font-semibold text-[#E50914] underline">
              Read Privacy Policy
            </Link>
          </p>
        </div>

        <div className="mt-3 flex shrink-0 items-center gap-2.5 sm:mt-0">
          <button
            type="button"
            onClick={handleDecline}
            className="rounded-lg border border-white/30 bg-transparent px-4 py-2 text-xs font-semibold text-white/85 transition hover:border-white/60 hover:text-white"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={handleAccept}
            className="rounded-lg bg-[#E50914] px-4 py-2 text-xs font-bold text-white shadow transition hover:bg-red-600"
          >
            Accept
          </button>
        </div>
      </div>
    </aside>
  );
}

export function CookieSettingsButton() {
  const handleReset = () => {
    try {
      localStorage.removeItem(CONSENT_KEY);
    } catch {}
    window.dispatchEvent(new Event('cookie-consent-reset'));
    window.location.reload();
  };

  return (
    <button
      type="button"
      onClick={handleReset}
      className="hover:text-white hover:underline"
    >
      Cookie Settings
    </button>
  );
}
